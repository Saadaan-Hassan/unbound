import assert from "node:assert/strict";
import test from "node:test";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Game } from "../src/game";
import { high, low } from "../src/mill";

await R.init();

function fixture(x = -26, z = -18, y = 0) {
  const game = new Game(true),
    mill = game.mill!;
  game.body.setTranslation(new V(x, y + 0.94, z), true);
  game.world.step();
  function run(n: number, keys = "", yaw = 0, pitch = 0.4) {
    const actions = keys.split(" ");
    for (let i = 0; i < n; i++)
      game.step({
        yaw,
        pitch,
        down: (k) => actions.includes(k),
        take: (k) => !i && actions.includes(k),
      });
    return game.feet;
  }
  run(30);
  return { game, mill, run };
}

test("transfer to the iron basket, push it, walk outside and ride both ways", () => {
  const { game, mill, run } = fixture(-26, -14);
  run(45, "interact");
  run(69, "forward");
  run(10);
  run(5, "mark", -1.86, 0.46);
  run(5, "confirm", 0, 0.5);
  assert.equal(mill.cargo[1].mass, 72);
  assert.equal(mill.plate.active, false);
  run(22, "right");
  run(10);
  run(34, "forward");
  run(10);
  run(70, "left");
  run(40);
  assert.deepEqual(mill.plate.ids, ["mill-iron"]);
  assert.equal(mill.plate.active, true);
  assert.equal(mill.plate.mass, 72);
  assert.ok(mill.plate.top < 0.02);
  run(11, "right");
  run(10);
  run(120, "back");
  run(10);
  run(103, "right");
  run(10);
  run(110, "forward");
  run(10);
  assert.ok(
    mill.hint.includes("Raise"),
    JSON.stringify([mill.hint, game.feet]),
  );
  run(90, "interact");
  assert.ok(game.grounded && game.feet.y > 2 && game.feet.y < 3);
  run(100);
  assert.equal(mill.top, high);
  assert.ok(game.grounded && game.feet.y >= high);
  run(44, "right");
  run(10);
  assert.ok(mill.discovered);
  run(44, "left");
  run(10);
  run(190, "interact");
  assert.equal(mill.top, low);
  assert.ok(game.grounded && game.feet.y > 0.22 && game.feet.y < 0.25);
  run(30, "recover");
  assert.equal(mill.plate.active, false);
  assert.equal(mill.discovered, false);
  assert.equal(mill.cargo[1].mass, 12);
  assert.equal(mill.cargo[0].mass, 80);
  assert.equal(game.weight.source, undefined);
});

test("two separate 22 kg weights power the mill without using transfer", () => {
  const { game, mill, run } = fixture();
  const east = Math.PI / 2,
    west = -east;
  run(20, "right");
  run(10);
  for (const id of ["mill-weight-1", "mill-weight-2"]) {
    run(22, "forward");
    run(10);
    run(60, "interact", east, 0.58);
    assert.equal(game.hands.held?.id, id);
    run(50, "", west);
    run(46, "forward", west);
    run(35, "", west);
    if (id === "mill-weight-1") assert.equal(mill.plate.mass, 0);
    run(55, "interact", west);
    assert.ok(!game.hands.held);
    if (id === "mill-weight-1") {
      assert.equal(mill.plate.mass, 22);
      assert.equal(mill.plate.active, false);
      run(36, "right");
      run(10);
    }
  }
  assert.equal(mill.plate.mass, 44);
  assert.ok(mill.plate.active);
  assert.equal(game.weight.source, undefined);
});

test("the ridge gear responds to a pushed crate and disengages after restore", () => {
  const { mill, run } = fixture(10.5, 38, 6);
  run(5, "mark", -2.13, 0.21);
  run(5, "confirm", -Math.PI / 2, 0.62);
  assert.equal(mill.cargo[5].mass, 72);
  run(75, "left");
  run(45);
  assert.deepEqual(mill.free.ids, ["mill-ridge-crate"]);
  assert.ok(mill.free.active && mill.gear > 0);
  run(5, "cancel");
  assert.equal(mill.free.mass, 12);
  assert.ok(mill.free.active);
  run(30);
  assert.ok(!mill.free.active);
  const angle = mill.gear;
  run(20);
  assert.equal(mill.gear, angle);
  run(45, "recover");
  assert.equal(mill.free.mass, 0);
});

test("an unloaded lever refuses to move, and unloading above a player waits for clearance", () => {
  const { game, mill, run } = fixture(-20, -19.5);
  run(30, "interact");
  assert.equal(mill.top, low);
  assert.ok(!mill.lever);
  mill.cargo[0].body.setTranslation(new V(-28, 0.53, -20), true);
  run(60);
  run(200, "interact");
  assert.equal(mill.top, high);
  game.body.setTranslation(new V(-20, 0.94, -19.5), true);
  game.world.step();
  run(90, "recover");
  assert.ok(mill.blocked && mill.top === high);
  run(60, "back");
  run(190);
  assert.ok(!mill.blocked);
  assert.equal(mill.top, low);
});

test("the rising lift pauses under the lookout lip until the rider steps inward", () => {
  const { game, mill, run } = fixture(-20, -19.5, low);
  mill.cargo[0].body.setTranslation(new V(-28, 0.53, -20), true);
  run(60);
  run(21, "right");
  run(15);
  assert.ok(game.feet.x > -18.9 && game.feet.x < -18.7);
  run(180, "interact");
  assert.ok(mill.blocked && mill.top < high && mill.top > low);
  assert.ok(game.grounded && game.feet.y >= mill.top);
  run(21, "left");
  run(180);
  assert.ok(!mill.blocked && mill.top === high);
  assert.ok(game.grounded && game.feet.y >= high);
});
