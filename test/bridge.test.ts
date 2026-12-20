import test from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Game } from "../src/game";
import { sockets } from "../src/bridge";

await R.init();

function crossing() {
  const game = new Game(true);
  const bridge = game.bridge!;
  function run(ticks: number, key = "", yaw = 0, pitch = 0.56) {
    for (let i = 0; i < ticks; i++)
      game.step({
        down: (k) => k === key,
        take: (k) => !i && k === key,
        yaw,
        pitch,
      });
  }
  function move(axis: "x" | "z", goal: number) {
    const sign = Math.sign(goal - game.feet[axis]);
    const dir =
      axis === "x"
        ? sign > 0
          ? "right"
          : "left"
        : sign > 0
          ? "back"
          : "forward";
    for (let i = 0; sign * (goal - game.feet[axis]) > 0.16; i++) {
      assert.ok(
        i < 600,
        "blocked " + axis + " → " + goal + ": " + JSON.stringify(game.feet),
      );
      run(1, dir);
    }
    run(30);
  }
  function take(id: string, z: number) {
    const source = bridge.pieces.find((p) => p.id === id)!;
    const receiver = bridge.pieces.find((p) => p.kind === "iron")!;
    move("x", source.home[0]);
    move("z", z);
    run(1, "interact");
    assert.equal(game.hands.focus, source);
    assert.ok(!game.hands.held);
    run(1, "mark");
    const d = new V().copy(receiver.body.translation()).sub(game.eye);
    run(1, "confirm", Math.atan2(d.x, -d.z), Math.asin(-d.y / d.length()));
    assert.equal(
      game.weight.receiver?.id,
      receiver.id,
      JSON.stringify([game.weight.target?.id, game.hands.prompt, game.feet]),
    );
    assert.equal(receiver.mass, 72);
    run(60, "interact");
    assert.equal(game.hands.held?.id, id);
    return source;
  }
  run(20);
  move("z", 12);
  return { game, bridge, run, move, take };
}

test("beam crosses underfoot, restores the pair and resets from the bank", () => {
  const { game, bridge, run, move, take } = crossing();
  const beam = take("bridge-beam", 11.9);
  move("x", 0);
  move("z", 4.25);
  move("x", sockets[0].x);
  assert.equal(
    bridge.preview?.fit,
    "ready",
    JSON.stringify([game.feet, beam.body.translation(), beam.body.rotation()]),
  );
  run(1, "interact");
  assert.ok(beam.body.isFixed());
  assert.equal(beam.mass, 80);
  assert.equal(game.weight.receiver, undefined);
  move("z", 0);
  assert.ok(game.feet.y > 0.41 && game.grounded);
  run(2, "recover");
  assert.ok(beam.body.isFixed());
  move("z", -6.3);
  run(10, "recover");
  assert.ok(
    !bridge.snapshot().beam && beam.body.isDynamic(),
    game.hands.prompt,
  );
  assert.ok(new V(...beam.home).distanceTo(beam.body.translation()) < 0.05);
});

test("three separately lightened blocks support a crossing without the beam", () => {
  const { game, bridge, run, move, take } = crossing();
  for (let i = 0; i < 3; i++) {
    move("z", 11.1);
    const stone = take("bridge-block-" + i, 10.65);
    move("x", sockets[i + 1].x);
    move("z", sockets[i + 1].z + 1.58);
    assert.equal(
      bridge.preview?.fit,
      "ready",
      JSON.stringify([
        game.feet,
        stone.body.translation(),
        stone.body.rotation(),
        bridge.preview,
      ]),
    );
    run(1, "interact");
    assert.ok(stone.body.isFixed());
    assert.equal(bridge.snapshot().stones, i + 1);
    assert.equal(stone.mass, 75);
  }
  assert.equal(bridge.snapshot().beam, false);
  move("z", -1.9);
  assert.ok(game.feet.y > 0.19 && game.grounded);
  move("z", -6.3);
  run(10, "recover");
  assert.equal(bridge.snapshot().stones, 0, game.hands.prompt);
});

test("a prop on the landing blocks seating without consuming the active transfer", () => {
  const { game, bridge, move, run, take } = crossing();
  const beam = take("bridge-beam", 11.9);
  move("x", 0);
  move("z", 4.25);
  move("x", sockets[0].x);
  assert.equal(bridge.preview?.fit, "ready");
  const obstacle = game.props.find((p) => p.id === "crate-mill")!;
  obstacle.body.setTranslation(new V(sockets[0].x, 0.56, -3.2), true);
  game.world.step();
  run(1, "interact");
  assert.equal(bridge.preview?.fit, "blocked");
  assert.equal(bridge.snapshot().beam, false);
  assert.equal(game.hands.held?.id, beam.id);
  assert.equal(beam.mass, 20);
  game.hands.releaseLost(obstacle);
  run(24);
  run(1, "interact");
  assert.ok(bridge.snapshot().beam && beam.body.isFixed());
});
