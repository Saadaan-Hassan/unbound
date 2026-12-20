import test from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Game } from "../src/game";
import { Vector3 as V } from "three";
import { height } from "../src/terrain";
await R.init();
function valley(x: number, z: number) {
  const g = new Game(true);
  g.body.setTranslation(new V(x, height(x, z) + 0.94, z), true);
  g.world.step();
  const v = g.valley!;
  function run(n: number, keys = "", yaw = 0, pitch = 0.38) {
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
  run(20);
  return { g, run, v };
}
test("physical basket catches a hand-carried berry", () => {
  const { g, v, run } = valley(-30, 27);
  run(45, "interact", 0, 0.7);
  assert.equal(g.hands.held?.id, "berry");
  run(42, "forward");
  run(40);
  run(85, "interact");
  assert.ok(!g.hands.held);
  assert.equal(
    v.fruit,
    1,
    JSON.stringify(
      g.props
        .filter((p) => p.id === "berry" || p.id === "basket")
        .map((p) => p.body.translation()),
    ),
  );
});
test("closed workshop blocks movement and opened workshop allows entry and exit", () => {
  const { v, run, g } = valley(32, 24);
  assert.ok(run(50, "forward").z > 22.9);
  run(50, "interact");
  assert.equal(v.doors[1].slide, 1);
  assert.ok(run(50, "forward").z < 21);
  assert.ok(run(90, "back").z > 24);
});
test("sluice and clutch independently change shaft speed", () => {
  const { v, run, g } = valley(-28, -12);
  run(180, "interact");
  assert.ok(v.flow > 0.98 && v.speed > 1.3, v.prompt);
  g.body.setTranslation(new V(-24, 0.94, -16.8), true);
  g.world.step();
  run(180, "interact");
  assert.ok(v.flow > 0.98 && v.speed < 0.01, v.prompt);
});
test("field note, switch, grounded stones and recovery", () => {
  const note = valley(28, -23.5);
  note.run(1, "interact");
  assert.ok(note.v.journal, note.v.prompt);
  const workshop = valley(34.5, 24.8);
  workshop.run(1, "interact");
  assert.ok(workshop.v.lights, workshop.v.prompt);
  const lab = valley(-2, -41);
  lab.run(150, "interact");
  assert.ok(
    !lab.v.lab && lab.v.rocks[0].body.translation().y < 7.3,
    lab.v.prompt,
  );
  lab.run(200, "interact");
  assert.ok(lab.v.rocks[0].body.translation().y > 8);
});
test("ford, rail collision, cliff climb, observatory steps", () => {
  const ford = valley(42, 8);
  assert.ok(
    ford.run(330, "forward sprint").z < -5,
    JSON.stringify(ford.g.feet),
  );
  const cliff = valley(22, -24);
  cliff.run(95, "forward");
  cliff.run(65, "right");
  assert.ok(cliff.g.feet.x < 24, JSON.stringify(cliff.g.feet));
  cliff.run(30, "left");
  assert.ok(
    cliff.run(230, "forward sprint").y >= 7,
    JSON.stringify(cliff.g.feet),
  );
  const steps = valley(6.2, -38);
  const top = steps.run(192, "forward");
  assert.ok(top.y > 10.9, JSON.stringify(top));
});
test("deep water returns to the last visited bank", () => {
  const { g, v, run } = valley(0, 8);
  assert.equal(v.checkpoint, "Bridge");
  run(60, "forward sprint");
  run(40);
  assert.ok(g.feet.z > 6 && g.grounded, JSON.stringify(g.feet));
});
test("carry a real log, return it from the ridge", () => {
  const { g, run } = valley(-5, 8);
  run(40, "interact", 0, 0.53);
  assert.equal(g.hands.held?.kind, "log");
  run(50, "right");
  run(60, "interact");
  const log = g.props.find((p) => p.id === "log-west")!;
  assert.ok(log.body.translation().x > -4);
  g.body.setTranslation(new V(4, 6.95, 41), true);
  g.world.step();
  run(10, "interact", Math.PI * 0);
  assert.ok(Math.abs(log.body.translation().x + 5) < 0.01);
});
test("corner fruit counts, loaded basket can be carried and released", () => {
  const { g, v, run } = valley(-30, 26);
  const fruit = g.props.find((p) => p.id === "berry")!;
  fruit.body.setTranslation(new V(-29.69, 0.35, 24.29), true);
  run(120);
  assert.equal(v.fruit, 1);
  run(90, "interact", 0, 0.52);
  assert.equal(g.hands.held?.kind, "basket");
  run(40, "interact");
  assert.ok(!g.hands.held, g.hands.prompt);
  assert.equal(v.fruit, 1);
});
test("the ridge bench restores displaced anomaly rocks", () => {
  const { v, run, g } = valley(4, 41);
  const { body, home } = v.rocks[0];
  body.setTranslation(new V(1, 7.3, -47), true);
  run(25, "interact");
  assert.ok(
    home.distanceTo(body.translation()) < 0.01,
    JSON.stringify([body.translation(), home, g.hands.prompt]),
  );
});
test("the player can push the loaded cart without lifting it", () => {
  const { g, run } = valley(-5, 41);
  const cart = g.props.find((p) => p.id === "cart")!;
  run(60, "forward interact");
  assert.ok(
    !g.hands.held && cart.body.translation().z < 37.8,
    JSON.stringify(cart.body.translation()),
  );
});
test("two crates stack with normal pickup, walk and release", () => {
  const { g, run } = valley(29, 26.5);
  const crates = g.props.filter((p) => p.kind === "crate");
  run(50, "interact", 0, 0.48);
  assert.equal(g.hands.held?.id, "crate-b");
  run(42, "forward");
  run(30);
  run(100, "interact");
  assert.ok(
    !g.hands.held && crates[1].body.translation().y > 1,
    JSON.stringify([
      g.feet,
      g.hands.prompt,
      crates.map((p) => p.body.translation()),
    ]),
  );
});
test("closing a gate onto the character reverses it", () => {
  const { g, v, run } = valley(32, 24);
  run(45, "interact");
  run(21, "forward");
  run(12);
  run(65, "interact");
  assert.ok(
    v.doors[1].open && v.doors[1].slide === 1,
    JSON.stringify([g.feet, g.hands.prompt]),
  );
});
test("ripe low branch fruit releases under E", () => {
  const { g, run } = valley(-42.6, 27);
  run(40, "interact", 0, 0.08);
  assert.ok(
    g.hands.held?.onBranch && g.hands.held.body.isDynamic(),
    g.hands.prompt,
  );
  run(50, "interact");
  assert.ok(!g.hands.held);
});

test("looking squarely at the workshop door selects it over the lamp switch", () => {
  const { v, run } = valley(32.1, 24);
  run(50, "interact", 0, 0.19);
  assert.equal(v.doors[1].slide, 1);
  assert.equal(v.lights, false);
});
