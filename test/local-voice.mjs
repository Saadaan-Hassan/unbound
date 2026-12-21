// Optional production check. Exercise a real device voice when available.
import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.lines = [];
    if (!window.speechSynthesis) return;
    const native = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = (u) => {
      const row = {
        text: u.text,
        volume: u.volume,
        local: u.voice.localService,
        events: [],
      };
      window.lines.push(row);
      for (const type of ["start", "end", "error"])
        u.addEventListener(type, (e) => row.events.push(e.error || type));
      native(u);
    };
  });
  await page.goto("http://127.0.0.1:" + server.httpServer.address().port + "/?valley");
  await page.waitForFunction(
    () =>
      document.title.includes("Silent Valley") &&
      document.querySelector("canvas").width > 300,
  );
  assert.equal(await page.evaluate(() => typeof window.court), "undefined");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog[open]");
  await page.waitForTimeout(700);
  const available = await page.isVisible("#voice");
  if (available) await page.check("#voice");
  await page.keyboard.press("Escape");
  await page.mouse.move(390, 330);
  await page.mouse.down();
  await page.mouse.move(819, 288, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await page.keyboard.press("e");
  await page.waitForSelector("#speech", { timeout: 3000 });
  const line = await page.locator("#speech span").innerText();
  await page.waitForSelector("#speech", { state: "hidden", timeout: 10000 });
  const lines = await page.evaluate(() => window.lines);
  console.log({ line, available }, lines);
  assert.deepEqual(errors, []);
  if (available) {
    assert.equal(lines[0].text, line);
    assert.ok(lines[0].local);
    assert.deepEqual(lines[0].events, ["start", "end"]);
  } else assert.equal(lines.length, 0);
} finally {
  await browser.close();
  await server.close();
}
