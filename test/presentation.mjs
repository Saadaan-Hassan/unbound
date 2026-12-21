import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { evidence } from "./playtest-env.mjs";
import {
  browser,
  page,
  key,
  errors,
  state,
  wait,
  press,
  start,
  shot,
  pair,
  aim,
} from "./journey.mjs";
const report = { browser: browser.version(), viewport: page.viewportSize() };
async function sample(name) {
  await wait(25);
  const metrics = await page.evaluate(async () => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const frames = [];
    for (let i = 0; i < 91; i++)
      frames.push(await new Promise(requestAnimationFrame));
    return {
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
      fps: 90000 / (frames.at(-1) - frames[0]),
      ...window.court.graphics,
      heap: performance.memory?.usedJSHeapSize,
    };
  });
  report[name] = metrics;
  await shot(name);
}
const audio = async () => (await state()).sound;
async function pause() {
  await key.press("Escape");
  await page.waitForFunction(
    () => window.court.paused && window.court.sound.master === 0,
  );
  await page.waitForTimeout(160);
  assert.equal((await audio()).rms, 0);
}
try {
  await start();
  assert.equal((await audio()).state, "locked");
  await press("h");
  await press("h", 32);
  assert.equal((await audio()).state, "running");
  assert.ok((await audio()).rms > 0);
  await sample("afternoon");
  await pause();
  await page.check("#low");
  await page.check("#reduced");
  await page.uncheck("#sound");
  await key.press("Escape");
  await sample("performance");
  assert.ok(
    report.performance.low && report.performance.calls < report.afternoon.calls,
  );
  assert.equal((await audio()).rms, 0);
  await pause();
  await page.check("#sound");
  await page.uncheck("#low");
  await key.press("Escape");
  await wait(25);
  assert.ok((await audio()).rms > 0);
  await key.down("w");
  await wait(38);
  await press("Space", 55);
  await key.up("w");
  await page.waitForFunction(() => window.court.grounded);
  await wait(28);
  report.trail = await audio();
  assert.ok(report.trail.steps > 0 && report.trail.landings > 0);
  await start("?court");
  await pair("boulder", "parcel");
  await wait(24);
  assert.ok((await audio()).tether > 0);
  await aim("boulder");
  await press("e", 45);
  await shot("carrying");
  await press("e", 65);
  await press("r", 60);
  report.court = await audio();
  assert.ok(
    report.court.tether < 0.0001 &&
      report.court.pickups === 1 &&
      report.court.drops === 1 &&
      report.court.hits > 0 &&
      report.court.live === 0,
  );
  assert.deepEqual(errors, []);
  console.log(report);
  await writeFile(
    evidence("presentation.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
} catch (e) {
  console.error(errors, await audio(), report);
  throw e;
} finally {
  await browser.close();
}
