import assert from "node:assert/strict";
import test from "node:test";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Game } from "../src/game";
import { basketFruit, grate } from "../src/orchard";
await R.init();

function fixture() {
  const game = new Game(true);
  const orchard = game.orchard!;
  game.body.setTranslation(new V(-30, 0.92, 27), true);
  game.world.step();
  function run(n: number, key = "", pitch = 0.7) {
    for (let i = 0; i < n; i++)
      game.step({
        yaw: 0,
        pitch,
        down: (k) => k === key,
        take: (k) => i === 0 && k === key,
      });
  }
  run(30);
  return {
    game,
    orchard,
    run,
    prop: (id: string) => game.props.find((p) => p.id === id)!,
  };
}

test("fruit credited only after a loaded basket settles on the bench, once per ID", () => {
  const { game, orchard, run, prop } = fixture();
  run(45, "interact");
  run(42, "forward");
  run(40);
  run(85, "interact");
  assert.deepEqual(orchard.fruitIds, ["berry"]);
  assert.equal(game.valley?.fruit, 1);
  assert.deepEqual(basketFruit([...game.props, prop("berry")]), ["berry"]);
  assert.deepEqual(basketFruit(game.props, prop("berry").body), []);
  run(60, "interact", 0.92);
  assert.equal(game.hands.held?.id, "basket");
  run(43, "back");
  run(30);
  run(43, "left");
  run(50);
  assert.ok(orchard.ready);
  assert.equal(orchard.delivered, 0);
  run(90, "interact");
  assert.ok(orchard.onBench);
  assert.deepEqual(orchard.snapshot().credited, ["berry"]);
  run(60, "interact", 0.22);
  assert.equal(game.hands.held?.id, "basket");
  run(60, "interact");
  assert.equal(orchard.delivered, 1);
  orchard.reset();
  assert.equal(orchard.delivered, 1);
});

test("inlet refills only after clearing the log and can be blocked by a different prop", () => {
  const { game, orchard, run, prop } = fixture();
  assert.ok(orchard.blocked && !orchard.water);
  const log = prop("log-orchard");
  log.body.setTranslation(new V(-41, 0.24, 25), true);
  game.world.step();
  run(12);
  assert.ok(!orchard.blocked && orchard.flow > 0 && !orchard.water);
  run(40);
  assert.ok(orchard.water);
  const crate = prop("crate-orchard");
  crate.body.setTranslation(new V(grate.x, 0.36, grate.z), true);
  run(20);
  assert.ok(orchard.blocked && !orchard.water);
  game.hands.releaseLost(crate);
  run(55);
  assert.ok(orchard.water);
  game.hands.releaseLost(log);
  run(20);
  assert.ok(orchard.blocked && !orchard.water);
});

test("loaded basket can operate the ridge gear without spending a fruit delivery", () => {
  const { game, orchard, run, prop } = fixture();
  game.body.setTranslation(new V(7, 6.99, 38.93), true);
  prop("basket").body.setTranslation(new V(7, 6.35, 38), true);
  prop("berry").body.setTranslation(new V(7, 6.39, 37.78), true);
  game.world.step();
  run(90);
  const plate = game.mill!.free;
  assert.deepEqual(orchard.fruitIds, ["berry"]);
  assert.equal(plate.mass, 5.8);
  assert.ok(!plate.active);
  for (const [id, action] of [
    ["mill-ridge-stone", "mark"],
    ["berry", "confirm"],
  ]) {
    const aim = new V().copy(prop(id).body.translation()).sub(game.eye);
    game.step({
      yaw: Math.atan2(aim.x, -aim.z),
      pitch: -Math.asin(aim.y / aim.length()),
      down: () => false,
      take: (k) => k === action,
    });
  }
  assert.equal(game.weight.receiver?.id, "berry", game.hands.prompt);
  run(60);
  assert.equal(plate.mass, 65.8);
  assert.ok(plate.active);
  run(45, "cancel");
  assert.equal(plate.mass, 5.8);
  assert.ok(!plate.active);
  assert.equal(orchard.delivered, 0);
  assert.deepEqual(orchard.fruitIds, ["berry"]);
});
