import test from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Game } from "../src/game";
import { Impacts, surfaceAt } from "../src/acoustics";

await R.init();
const idle = { yaw: 0, pitch: 0, down: () => false, take: () => false };
function run(game: Game, impacts: Impacts, ticks: number) {
  return Array.from({ length: ticks }, () => {
    game.step(idle);
    return impacts.sample();
  }).flat();
}

test("support ray distinguishes terrain, shallow water and solid crossings", () => {
  const g = new Game(true);
  assert.equal(surfaceAt(g, new V(42, -0.4, 0)), "water");
  assert.equal(surfaceAt(g, new V(42, 0, 4.5)), "mud");
  assert.equal(surfaceAt(g, new V(10, 0, 10)), "grass");
  assert.equal(surfaceAt(g, new V(0, 0.22, 4)), "stone");
  assert.equal(surfaceAt(g, new V(-31, 0.23, -12)), "wood");
  assert.equal(surfaceAt(g, new V(-26, 0, -18)), "wood");
  assert.equal(surfaceAt(g, new V(32, 0, 24)), "stone");
  assert.equal(surfaceAt(g, new V(7, 6.1, 38)), "metal");
  g.world.free();
});

test("a dropped parcel has one wood impact, then stays quiet until dropped again", () => {
  const g = new Game();
  const p = g.props[0];
  const impacts = new Impacts(g);
  p.body.setTranslation(new V(0, 2, 7), true);
  const hits = run(g, impacts, 120);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].object, "wood");
  assert.equal(hits[0].surface, "grass");
  assert.equal(hits[0].mass, 12);
  assert.ok(hits[0].strength > 4 && hits[0].strength < 6);
  assert.ok(Math.abs(hits[0].position.y) < 0.1);
  p.body.setLinvel(new V(3, 0, 0), true);
  assert.equal(run(g, impacts, 45).length, 0);
  p.body.setTranslation(new V(0, 1, 7), true);
  const again = run(g, impacts, 60);
  assert.equal(again.length, 1);
  assert.ok(again[0].strength < hits[0].strength);
  g.world.free();
});

test("two moving crates produce one contact at their relative speed", () => {
  const g = new Game();
  for (const [i, s] of [-1, 1].entries()) {
    g.props[i].body.setTranslation(new V(s * 0.65, 3, 7), true);
    g.props[i].body.setLinvel(new V(-s * 3, 0, 0), true);
  }
  const hits = run(g, new Impacts(g), 12);
  assert.equal(hits.length, 1);
  assert.ok(hits[0].strength > 5.5 && hits[0].strength <= 6.01);
  g.world.free();
});

test("simultaneous impacts are capped and include the heavy stone", () => {
  const g = new Game();
  for (const [i, p] of g.props.entries()) {
    const rock = p.id === "boulder";
    p.body.setTranslation(new V(-4 + i * 2, rock ? 0.55 : 0.35, 7), true);
    p.body.setLinvel(new V(0, -2 - i, 0), true);
  }
  const impacts = new Impacts(g);
  const hits = run(g, impacts, 1);
  assert.equal(hits.length, 3);
  assert.equal(hits[0].mass, 80);
  assert.equal(hits[0].object, "stone");
  assert.equal(run(g, impacts, 7).length, 0);
  g.world.free();
});

test("removing a prop retires its motion sample", () => {
  const g = new Game();
  const impacts = new Impacts(g);
  g.world.removeRigidBody(g.props[0].body);
  assert.deepEqual(impacts.sample(), []);
  g.world.free();
});

test("same parcel and fall height preserve wood resonance but excite distinct ground textures", () => {
  for (const [x, y, z, surface] of [
    [2, 2, 7, "grass"],
    [7, 3.5, 5, "stone"],
  ] as const) {
    const g = new Game();
    g.props[0].body.setTranslation(new V(x, y, z), true);
    const [hit] = run(g, new Impacts(g), 70);
    assert.equal(hit.object, "wood");
    assert.equal(hit.surface, surface);
    assert.ok(hit.strength > 5);
    g.world.free();
  }
});
