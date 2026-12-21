import test from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Game } from "../src/game";
import { rail } from "../src/work";

await R.init();
function fixture(x: number, y: number, z: number) {
  const g = new Game(true);
  const work = g.work!;
  g.body.setTranslation(new V(x, y + 0.94, z), true);
  g.world.step();
  function run(n: number, keys = "", pitch = 0.45, yaw = 0) {
    const names = keys.split(" ");
    for (let i = 0; i < n; i++)
      g.step({
        yaw,
        pitch,
        down: (k) => names.includes(k),
        take: (k) => !i && names.includes(k),
      });
  }
  run(30);
  return { g, work, run };
}

for (const [part, start, move] of [
  ["brass", 30.3, "right"],
  ["oak", 33.7, "left"],
] as const) {
  test(
    part +
      " spindle can be carried, aligned and fitted to raise the physical shutter",
    () => {
      const { g, work, run } = fixture(start, 0, 20.5);
      run(30, "interact", 0.6);
      assert.equal(g.hands.held?.id, "work-spindle-" + part);
      run(36, move);
      run(20);
      run(65, "forward");
      run(30);
      assert.equal(work.preview, "ready");
      run(10, "rotate");
      run(30, "rotate");
      assert.equal(work.preview, "align");
      for (let i = 0; i < 10; i++) run(5, "rotate");
      run(45);
      assert.equal(work.preview, "ready");
      run(15, "interact");
      assert.ok(!g.hands.held && work.mounted?.body.isFixed());
      assert.equal(work.cycles, 0);
      assert.ok(!g.hands.sight(g.eye, work.prize));
      run(120, "interact");
      assert.equal(work.cycles, 1);
      assert.ok(work.shutter.translation().y > 2.5);
      run(30, "right");
      run(20);
      assert.ok(g.hands.sight(g.eye, work.prize));
      run(130, "recover");
      assert.ok(!work.mounted && !work.cycles && !work.stroke);
      assert.ok(work.spindles.every((p) => p.body.isDynamic()));
    },
  );
}
test("a loose crate rides inside the cart, then the player unloads it by hand", () => {
  const { g, work, run } = fixture(-7.45, 6, 40.4);
  run(40, "interact", 0.52);
  assert.equal(g.hands.held?.id, "cart-south");
  run(52, "right");
  run(20);
  run(16, "forward");
  run(45);
  assert.deepEqual(work.loaded, []);
  run(70, "interact");
  assert.deepEqual(work.loaded, ["cart-south"]);
  run(14, "back");
  run(12);
  run(12, "interact", 0.56);
  assert.equal(work.grip, 1);
  run(90, "back");
  run(10);
  const pulled = work.cart.body.translation().z;
  assert.ok(pulled > 41.2 && work.crates[1].body.translation().z > 41);
  run(42, "forward");
  run(10);
  assert.ok(work.cart.body.translation().z < pulled - 1);
  assert.deepEqual(work.loaded, ["cart-south"]);
  run(15, "interact");
  run(20);
  assert.equal(work.grip, 0);
  run(50, "interact", 0.145);
  assert.equal(g.hands.held?.id, "cart-south");
  run(60, "right");
  run(60, "interact");
  assert.deepEqual(work.loaded, []);
  assert.ok(!g.hands.held && work.crates[1].body.translation().x > -3);
  run(50, "recover");
  assert.ok(Math.abs(work.cart.body.translation().z - 38) < 0.02);
});
test("the trolley cannot leave the track under a long push", () => {
  const { work, run } = fixture(-5, 6, 40.2);
  run(180, "forward");
  const { x, z } = work.cart.body.translation();
  assert.ok(
    z >= rail.start - 0.1 && z < 37.8 && Math.abs(x - rail.x) < 0.01,
    JSON.stringify({ x, z }),
  );
});

test("reset pauses at an occupied shutter and closes after the player steps clear", () => {
  const { g, work, run } = fixture(30.3, 0, 20.5);
  run(30, "interact", 0.6);
  run(36, "right");
  run(20);
  run(65, "forward");
  run(30);
  run(15, "interact");
  run(120, "interact");
  assert.equal(work.cycles, 1);
  work.prize.body.setTranslation(new V(34.8, 0.4, 20), true);
  g.body.setTranslation(new V(33.7, 0.92, 16.1), true);
  g.world.step();
  run(130, "recover");
  assert.ok(
    work.mounted && work.stroke > 1.8 && work.prize.body.translation().z > 19,
  );
  run(30, "back");
  assert.ok(g.feet.z > 17.3);
  run(20);
  g.body.setTranslation(new V(33.7, 0.92, 17.18), true);
  g.world.step();
  run(130, "recover");
  assert.ok(work.snapshot().blocked && !work.mounted && work.stroke > 1.7);
  run(28, "back");
  run(120);
  assert.ok(!work.snapshot().blocked && !work.stroke && !work.cycles);
});
