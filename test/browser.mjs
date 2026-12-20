import { chromium } from "playwright";
import assert from "node:assert/strict";
import { baseUrl, evidence } from "./playtest-env.mjs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 960, height: 600 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    console.log(m.text().slice(0, 160));
  });
  await page.goto(new URL("?court", baseUrl).href);
  const state = () => page.evaluate(() => window.court);
  const wait = async (n) =>
    page.waitForFunction(
      (t) => window.court.tick >= t,
      (await state()).tick + n,
    );
  const shot = (name) =>
    page.screenshot({ path: evidence("court-" + name + ".png") });
  await page.waitForFunction(() => window.court?.tick > 15);
  await shot("spawn");
  const key = page.keyboard;
  assert.equal((await state()).focus, "parcel");
  await key.press("e");
  await wait(42);
  assert.equal((await state()).held, "parcel");
  await key.press("x");
  await wait(28);
  assert.ok(Math.abs((await state()).props[0].rot.y) > 0.1);
  await key.down("w");
  await wait(160);
  await key.up("w");
  await wait(16);
  const gate = await state();
  console.log("through gate", gate.feet, gate.props[0].pos);
  assert.ok(gate.feet.z < 2.4 && gate.props[0].pos.z < 1.6);
  await shot("carry");
  await key.press("e");
  await wait(36);
  assert.ok(!(await state()).held);
  await key.press("Space");
  await wait(22);
  assert.ok((await state()).feet.y > 1);
  await shot("jump");
  await wait(58);
  assert.ok((await state()).grounded);
  await page.mouse.move(450, 300);
  await page.mouse.down();
  await page.mouse.move(550, 315, { steps: 5 });
  await page.mouse.up();
  await wait(5);
  assert.ok((await state()).yaw > 0.15);
  await page.mouse.click(400, 300);
  await page.waitForFunction(() => document.pointerLockElement);
  await key.down("Shift");
  await key.down("d");
  await wait(8);
  await key.press("Escape");
  await page.waitForFunction(
    () => window.court.paused && !document.pointerLockElement,
  );
  const pause = await state();
  await page.waitForTimeout(300);
  assert.equal((await state()).tick, pause.tick);
  await key.up("Shift");
  await key.up("d");
  await key.press("Escape");
  await wait(25);
  const stopped = await state();
  await wait(20);
  assert.ok(Math.abs(stopped.feet.x - (await state()).feet.x) < 0.01);
  await page.reload();
  await page.waitForFunction(() => window.court?.tick > 10);
  await key.down("s");
  await wait(410);
  await key.up("s");
  const wall = await state();
  console.log("wall", wall.feet, wall.camera);
  assert.ok(wall.feet.z > 14.3 && wall.feet.z < 14.5 && wall.camera.z < 14.8);
  await shot("wall");
  for (let i = 0; i < 6; i++) await key.press("a");
  await key.down("w");
  const cdp = await page.context().newCDPSession(page);
  // Allow real tab focus instead of Playwright's always-focused emulation.
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  const other = await context.newPage();
  await other.bringToFront();
  await page.waitForFunction(() => window.court.paused);
  await page.bringToFront();
  await other.close();
  assert.ok((await state()).paused);
  await key.press("Escape");
  await wait(30);
  assert.ok((await state()).feet.z > 14);
  await key.up("w");
  await key.press("Backquote");
  await page.waitForFunction(
    () => window.court?.feet.z < 10 && window.court?.focus === "parcel",
  );
  await key.press("e");
  await wait(36);
  await page.mouse.click(400, 300);
  await page.waitForFunction(() => document.pointerLockElement);
  await page.mouse.click(400, 300);
  await wait(20);
  assert.ok(!(await state()).held && (await state()).props[0].pos.z < 7);
  console.log("Browser checks passed");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
