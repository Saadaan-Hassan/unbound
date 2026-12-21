import { chromium } from "playwright";
import assert from "node:assert/strict";
import { baseUrl, evidence } from "./playtest-env.mjs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1056, height: 640 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    console.log(m.text().slice(0, 160));
  });
  await page.goto(baseUrl + "?valley");
  await page.waitForFunction(() => window.court?.tick > 12, null, {
    timeout: 8000,
  });
  const state = () => page.evaluate(() => window.court);
  const shot = async (name) => {
    console.log(name, (await state()).feet);
    await page.screenshot({ path: evidence("valley-" + name + ".png") });
  };
  await shot("ridge");
  assert.equal((await state()).sound.state, "locked");
  const key = page.keyboard;
  const wait = async (n) =>
    page.waitForFunction(
      (t) => window.court.tick >= t,
      (await state()).tick + n,
    );
  async function go(axis, goal, retry = 0) {
    assert.ok(retry < 4, "cannot reach " + axis + goal);
    const d = goal - (await state()).feet[axis],
      sign = Math.sign(d);
    if (Math.abs(d) < 0.35) return;
    const k = axis === "x" ? (d > 0 ? "d" : "a") : d > 0 ? "s" : "w";
    const sprint = Math.abs(d) > 6;
    if (sprint) await key.down("Shift");
    await key.down(k);
    try {
      await page.waitForFunction(
        ([a, b, s]) => s * (window.court.feet[a] - b) >= 0,
        [axis, goal - sign * (sprint ? 0.77 : 0.24), sign],
        { timeout: 48000 },
      );
    } catch (e) {
      console.log("stuck", axis, goal, await state());
      throw e;
    }
    await key.up(k);
    await key.up("Shift");
    await wait(15);
    const off = Math.abs(goal - (await state()).feet[axis]);
    if (off > 0.65) await go(axis, goal, retry + 1);
  }
  const x = (n) => go("x", n),
    z = (n) => go("z", n);
  const use = async () => {
    console.log(await page.locator("#hint").textContent());
    await key.press("e");
    await wait(50);
  };
  await z(11);
  await shot("river");
  const near = (await state()).sound.river;
  await x(-26);
  await z(27.6);
  await x(-35);
  await shot("orchard");
  const far = (await state()).sound.river;
  console.log({ near, far });
  assert.ok(near > far * 2 && far > 0);
  await z(24);
  await use();
  assert.ok((await state()).valley.doors[0] > 0.95);
  await z(20);
  await z(27.6);
  await x(-26);
  await z(11);
  await x(18);
  await z(27.65);
  await x(32);
  await z(26);
  await shot("village");
  await z(24);
  await use();
  assert.ok((await state()).valley.doors[1] > 0.95);
  assert.equal((await state()).valley.lights, false);
  await z(19);
  await shot("workshop");
  await z(26);
  await x(34.5);
  await z(24.35);
  await use();
  assert.equal((await state()).valley.lights, true);
  await shot("workshop-lamps");
  await z(27.65);
  await x(43);
  await z(2);
  await shot("ford");
  await z(-12);
  await x(-26);
  await shot("mill");
  await x(-28);
  await use();
  assert.ok((await state()).valley.flow > 0.5);
  await shot("wheel");
  const running = (await state()).sound.axle;
  await use();
  await wait(160);
  const stopped = (await state()).sound.axle;
  console.log({ running, stopped });
  assert.ok(running > 0.001 && stopped < 0.0001);
  await use();
  await x(-26);
  await z(-14);
  await use();
  assert.ok((await state()).valley.doors[2] > 0.95);
  await z(-18.6);
  await shot("maintenance");
  assert.ok((await state()).sound.inside);
  await z(-12);
  await x(22);
  await z(-23);
  await shot("cliff");
  await x(28);
  await shot("archive");
  await use();
  assert.ok((await state()).valley.journal);
  assert.ok(await page.locator("#page").isVisible());
  await shot("sketch");
  await key.press("j");
  await wait(6);
  assert.ok(await page.locator("#page").isHidden());
  await key.press("j");
  await wait(6);
  assert.ok((await state()).valley.reading);
  await x(22);
  await z(-38);
  await x(0);
  await shot("observatory");
  await use();
  await z(-42);
  await x(1.15);
  await shot("inside");
  await x(-2);
  await z(-41);
  const suspended = (await state()).valley.stones[0].y;
  await use();
  assert.equal((await state()).valley.lab, false);
  assert.ok((await state()).valley.stones[0].y < suspended - 0.65);
  await shot("gravity-grounded");
  await use();
  await wait(75);
  assert.equal((await state()).valley.lab, true);
  assert.ok((await state()).valley.stones[0].y > suspended - 0.25);
  await shot("gravity-restored");
  await x(0);
  await z(-38);
  await x(6.2);
  await z(-47);
  await x(3);
  await z(-41);
  assert.ok((await state()).feet.y > 10.95);
  await page.mouse.move(850, 330);
  await page.mouse.down();
  for (let i = 0; i < 2; i++) {
    await page.mouse.move(195, 330, { steps: 10 });
    await page.mouse.up();
    if (i === 0) {
      await page.mouse.move(850, 330);
      await page.mouse.down();
    }
  }
  await wait(10);
  await shot("overlook");
  assert.equal((await state()).valley.checkpoint, "Observatory");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
