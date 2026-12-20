import test from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Game } from "../src/game";
await R.init();
function setup(x = 0, z = 9, y = 0.92) {
  const g = new Game();
  g.body.setTranslation(new V(x, y, z), true);
  g.world.step();
  function run(n: number, keys = "", yaw = 0, pitch = 0.39) {
    const actions = keys.split(" ");
    for (let i = 0; i < n; i++)
      g.step({
        yaw,
        pitch,
        down: (k) => actions.includes(k),
        take: (k) => !i && actions.includes(k),
      });
    return g.feet;
  }
  run(10);
  return { g, run };
}
test("normalized speed and sprint", () => {
  const dist = (k: string) =>
    setup(-5, 12)
      .run(60, k)
      .distanceTo(new V(-5, 0, 12));
  const walk = dist("forward");
  assert.ok(walk > 3 && walk < 3.51);
  assert.ok(Math.abs(dist("forward right") - walk) < 0.03);
  assert.ok(dist("forward sprint") > 5.5);
});
test("five seconds of wall contact, slide, camera obstruction", () => {
  const { g, run } = setup(2, -8);
  const p = run(335, "forward");
  assert.ok(p.z > -9.46 && p.z < -9.35, JSON.stringify(p));
  assert.ok(g.cameraDistance(g.eye, new V(0, 0, -1), 4) < 0.2);
  assert.ok(run(30, "forward right").x > 2.8);
});
test("jump arc and landing", () => {
  const { g, run } = setup();
  assert.ok(run(30, "jump").y > 1.3);
  assert.ok(!g.grounded);
  assert.ok(run(50).y < 0.04 && g.grounded);
});
for (const x of [-7, -12])
  test("climb and stop on " + (x === -7 ? "ramp" : "steps"), () => {
    const { g, run } = setup(x, 8);
    const top = run(145, "forward");
    assert.ok(top.y > 1.55 && top.y < 1.7, JSON.stringify(top));
    assert.ok(run(120).y < 1.7 && g.grounded);
  });
test("step onto deck and ride it", () => {
  const { g, run } = setup(1, -3);
  const top = run(26, "forward");
  assert.ok(top.y > 0.22, JSON.stringify(top));
  run(15);
  const rel = g.feet.x - g.platform.translation().x;
  run(150);
  assert.ok(
    Math.abs(g.feet.x - g.platform.translation().x - rel) < 0.05 &&
      g.feet.y > 0.22,
    JSON.stringify(g.feet),
  );
});
test("mantle marked ledge", () => {
  const { g, run } = setup(7, 6.8);
  const p = run(60, "jump");
  assert.ok(g.grounded && p.y > 1.5 && p.z < 6.25, JSON.stringify(p));
});
test("crouch and stay low under roof", () => {
  const { g, run } = setup(9, 12);
  run(64, "forward crouch");
  run(5, "sprint forward");
  assert.ok(
    g.crouched && g.feet.z < 10.9 && g.speed < 2,
    JSON.stringify(g.feet),
  );
  run(75, "forward");
  assert.ok(!g.crouched && g.feet.z < 8.7);
});
test("carry through gate, moving drop, push, reacquire and toss", () => {
  const { g, run } = setup();
  const box = g.props[0].body;
  run(45, "interact");
  assert.equal(g.hands.held?.id, "parcel");
  const p = run(170, "forward");
  assert.ok(
    p.z < 2 && box.translation().z < p.z - 0.7,
    JSON.stringify([p, box.translation()]),
  );
  run(1, "forward interact");
  assert.ok(!g.hands.held, g.hands.prompt);
  run(40);
  const z = box.translation().z;
  run(25, "forward");
  run(10);
  assert.ok(box.translation().z < z - 0.1);
  run(15, "interact", 0, 0.9);
  assert.ok(
    g.hands.held,
    JSON.stringify([g.feet, box.translation(), g.hands.focus?.id]),
  );
  run(30);
  run(1, "toss");
  assert.ok(!g.hands.held && box.linvel().z < -3);
});
test("heavy rock refuses pickup", () => {
  const { g, run } = setup();
  run(1, "interact", Math.PI / 2);
  assert.equal(g.hands.focus?.id, "boulder");
  assert.ok(!g.hands.held);
});
test("fall and lost prop recovery", () => {
  const { g, run } = setup();
  g.body.setTranslation(new V(1, -6, 1), true);
  g.props[1].body.setTranslation(new V(0, -8, 0), true);
  run(110);
  assert.ok(g.grounded && g.feet.y > 0 && g.feet.y < 0.1);
  assert.ok(g.props[1].body.translation().y > 0.3);
});
test("wall occludes a reachable crate", () => {
  const { g, run } = setup(2, 4);
  g.props[0].body.setTranslation(new V(2, 0.36, 2), true);
  g.world.step();
  run(1, "interact");
  assert.ok(!g.hands.focus && !g.hands.held);
});
test("blocked release retains parcel until player backs away", () => {
  const { g, run } = setup();
  run(40, "interact");
  run(52, "left");
  run(130, "forward");
  run(1, "interact");
  assert.ok(g.hands.held, g.hands.prompt);
  assert.match(g.hands.prompt, /Blocked/);
  run(40, "back");
  run(30);
  run(1, "interact");
  assert.ok(!g.hands.held);
});
test("buffered jump on landing and rapid pickup cycles", () => {
  const { g, run } = setup();
  run(63, "jump");
  run(10, "jump");
  assert.ok(g.velocity.y > 2);
  run(75);
  for (let i = 0; i < 12; i++) run(2, "interact");
  assert.ok(g.props.every((p) => Number.isFinite(p.body.translation().y)));
});
