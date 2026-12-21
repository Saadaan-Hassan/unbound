import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { baseUrl, evidence } from "./playtest-env.mjs";

const browser = await chromium.launch({ channel: "chrome" });
const viewport = { width: 1056, height: 640 };
const page = await browser.newPage({ viewport });
const errors = [];
const report = { browser: browser.version(), viewport, errors, playtest: {} };
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("response", (response) => {
  if (response.status() >= 400)
    errors.push(String(response.status()) + " " + response.url());
});
try {
  await page.goto(baseUrl + "?valley", { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.court?.tick >= 30);
  await page.screenshot({ path: evidence("responsiveness-ridge.png") });
  report.renderer = await page.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    const extension = gl?.getExtension("WEBGL_debug_renderer_info");
    return extension
      ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
      : "Unavailable";
  });
  // The probes observe real events and rendered-frame cadence. They never write gameplay state.
  await page.evaluate(() => {
    const entries = [];
    let start;
    let last;
    const initial = window.court;
    const input = {};
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.code === "KeyW") input.started = performance.now();
      },
      { once: true },
    );
    window.playtestProbe = new Promise((resolve) => {
      function frame(now) {
        start ??= now;
        if (last !== undefined) entries.push(now - last);
        last = now;
        const z = window.court.feet.z;
        if (
          input.started !== undefined &&
          input.latency === undefined &&
          z < initial.feet.z - 0.002
        ) {
          input.latency = performance.now() - input.started;
        }
        if (now - start < 3000) requestAnimationFrame(frame);
        else
          resolve({
            intervals: entries,
            ticks: window.court.tick - initial.tick,
            metres: initial.feet.z - z,
            latencyMs: input.latency,
          });
      }
      requestAnimationFrame(frame);
    });
  });
  await page.keyboard.down("w");
  const measured = await page.evaluate(() => window.playtestProbe);
  await page.keyboard.up("w");
  const sorted = measured.intervals.sort((a, b) => a - b);
  const percentile = (p) => sorted[Math.ceil(p * sorted.length) - 1];
  report.playtest.walk = {
    frames: sorted.length,
    ticks: measured.ticks,
    distanceM: measured.metres,
    medianFrameMs: percentile(0.5),
    p95FrameMs: percentile(0.95),
    longestFrameMs: sorted.at(-1),
    framesAbove33Ms: sorted.filter((n) => n > 33.34).length,
    keyToObservedMotionMs: measured.latencyMs,
  };
  assert.ok(measured.metres > 4, "W did not move the player down the ridge");
  assert.ok(
    Number.isFinite(measured.latencyMs),
    "No motion observed after the key event",
  );
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => window.court.paused);
  const paused = await page.evaluate(() => window.court.tick);
  await page.setViewportSize({ width: 1024, height: 600 });
  const capture = await page.screenshot({
    path: evidence("responsiveness-paused-resize.png"),
  });
  // Sample the sides of the composited frame outside the centered dialog.
  const uniqueColors = await page.evaluate(async (png) => {
    const image = new Image();
    image.src = "data:image/png;base64," + png;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const colors = new Set();
    for (let y = 100; y < image.height - 65; y += 10)
      for (let x = 20; x < 180; x += 10)
        colors.add(ctx.getImageData(x, y, 1, 1).data.join(","));
    return colors.size;
  }, capture.toString("base64"));
  report.playtest.pausedResize = {
    uniqueBackgroundColors: uniqueColors,
    beforeTick: paused,
    afterTick: await page.evaluate(() => window.court.tick),
  };
  assert.equal(report.playtest.pausedResize.afterTick, paused);
  assert.ok(
    uniqueColors > 20,
    "The game view was blank after resizing while paused",
  );
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    (tick) => !window.court.paused && window.court.tick > tick,
    paused,
  );
  assert.deepEqual(errors, []);
  report.status = "passed";
} catch (error) {
  report.status = "failed";
  report.failure = error.message;
  await page
    .screenshot({ path: evidence("responsiveness-failure.png"), timeout: 3000 })
    .catch(() => {});
  throw error;
} finally {
  await writeFile(
    evidence("responsiveness.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
}
