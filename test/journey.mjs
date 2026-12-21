import assert from "node:assert/strict";
import { chromium } from "playwright";
import { baseUrl, evidence } from "./playtest-env.mjs";

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1056, height: 640 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const state = () => page.evaluate(() => window.court);
const wait = async (n) =>
  page.waitForFunction(
    (t) => window.court.tick >= t,
    (await state()).tick + n,
    { timeout: 5000 },
  );
const key = page.keyboard;
async function press(k, n = 8) {
  await key.press(k);
  await wait(n);
}
async function start(path = "?valley") {
  await page.goto(baseUrl + path);
  await page.waitForFunction(() => window.court?.tick > 24);
}
async function shot(id) {
  const { weight, held, mill, bridge, feet } = await state();
  console.log(id, JSON.stringify({ weight, held, mill, bridge, feet }));
  await page.screenshot({ path: evidence(id + ".jpg"), quality: 85 });
}
async function look(yaw = 0, pitch = 0.19) {
  for (let i = 0; i < 4; i++) {
    const s = await state();
    const angle = yaw - s.yaw;
    const dx = Math.round(
      Math.atan2(Math.sin(angle), Math.cos(angle)) / 0.0024,
    );
    const dy = Math.round((pitch - s.pitch) / 0.0024);
    if (Math.abs(dx) + Math.abs(dy) < 4) return;
    const x = Math.max(-900, Math.min(900, dx)),
      y = Math.max(-530, Math.min(530, dy));
    await page.mouse.move(528 - x / 2, 320 - y / 2);
    await page.mouse.down();
    await page.mouse.move(528 + x / 2, 320 + y / 2, { steps: 6 });
    await page.mouse.up();
    await wait(3);
  }
}
async function aim(id) {
  const { props, feet } = await state(),
    { pos } = props.find((p) => p.id === id);
  const x = pos.x - feet.x,
    z = pos.z - feet.z;
  await look(
    Math.atan2(x, -z),
    Math.atan2(feet.y + 1.45 - pos.y, Math.hypot(x, z)),
  );
  await wait(4);
  assert.equal((await state()).weight.target, id);
}
async function pair(a, b) {
  const initial = (await state()).props;
  const massOf = (id) => initial.find((p) => p.id === id).mass;
  await aim(a);
  await press("q");
  assert.equal((await state()).weight.source, a);
  await aim(b);
  assert.equal((await state()).weight.preview, 60);
  await shot(a + "-preview");
  await press("f");
  const s = await state();
  assert.equal(s.weight.receiver, b);
  for (const [id, mass] of [
    [a, massOf(a) - 60],
    [b, massOf(b) + 60],
  ])
    assert.ok(Math.abs(s.props.find((p) => p.id === id).mass - mass) < 0.01);
}
async function go(axis, goal, tol = 0.15) {
  await look();
  for (let i = 0; i < 4; i++) {
    const gap = goal - (await state()).feet[axis],
      sign = Math.sign(gap);
    if (Math.abs(gap) < tol) return;
    const k = axis === "x" ? (sign > 0 ? "d" : "a") : sign > 0 ? "s" : "w";
    const carrying = !!(await state()).held;
    const sprint = !carrying && Math.abs(gap) > 6;
    const stop =
      goal -
      sign *
        Math.min(Math.abs(gap) * 0.6, sprint ? 0.77 : carrying ? 0.16 : 0.24);
    if (sprint) await key.down("Shift");
    await key.down(k);
    await page.waitForFunction(
      ([axis, sign, stop]) => sign * (window.court.feet[axis] - stop) >= 0,
      [axis, sign, stop],
      { timeout: 18000 },
    );
    await key.up(k);
    await key.up("Shift");
    await wait(17);
  }
  assert.ok(
    Math.abs(goal - (await state()).feet[axis]) < tol,
    "missed " + axis + "=" + goal,
  );
}
const x = (goal, tol) => go("x", goal, tol),
  z = (goal, tol) => go("z", goal, tol);
export {
  browser,
  page,
  key,
  errors,
  state,
  wait,
  press,
  start,
  shot,
  look,
  aim,
  go,
  x,
  z,
  pair,
};
