// Diagnostic for the pinned Rapier version, outside the production entry.
import R from "@dimforge/rapier3d-compat";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";
import { Game } from "../src/game.ts";

const started = performance.now();
await R.init();
const initMs = performance.now() - started;
const v = (x = 0, y = 0, z = 0) => ({ x, y, z });
const world = new R.World(v(0, -9.81, 0));
world.createCollider(
  R.ColliderDesc.cuboid(50, 0.5, 50).setTranslation(0, -0.5, 0),
);
const dynamic = (x, y, z, mass) => {
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic().setTranslation(x, y, z),
  );
  const collider = world.createCollider(
    R.ColliderDesc.cuboid(0.35, 0.35, 0.35).setMass(mass),
    body,
  );
  return { body, collider };
};
const a = dynamic(-5, 10, 0, 80),
  b = dynamic(-7, 10, 0, 12);
const sample = () => [
  a.body.mass(),
  b.body.mass(),
  a.body.principalInertia().x,
  b.body.principalInertia().x,
];
const before = sample();
function setMass({ body, collider }, mass) {
  collider.setMass(mass);
  body.recomputeMassPropertiesFromColliders();
  body.wakeUp();
}
for (let i = 0; i < 100; i++) {
  setMass(a, 20);
  setMass(b, 72);
  assert.ok(Math.abs(a.body.mass() + b.body.mass() - 92) < 0.001);
  setMass(a, 80);
  setMass(b, 12);
}
assert.deepEqual(sample(), before);
setMass(a, 20);
setMass(b, 72);
const transferred = sample();
assert.ok(transferred[2] < before[2] && transferred[3] > before[3]);
a.body.setGravityScale(-1, true);
b.body.setGravityScale(1, true);
a.body.applyImpulse(v(20), true);
b.body.applyImpulse(v(20), true);
const impulseVelocity = [a.body.linvel().x, b.body.linvel().x];
assert.ok(
  Math.abs(impulseVelocity[0] - 1) < 0.001 &&
    Math.abs(impulseVelocity[1] - 20 / 72) < 0.001,
);

const fixed = world.createRigidBody(
  R.RigidBodyDesc.fixed().setTranslation(0, 5, 0),
);
const load = dynamic(0, 3, 0, 15).body;
world.createImpulseJoint(R.JointData.rope(2, v(), v()), fixed, load, true);
const cloth = world.createSoftBody(
  R.SoftBodyDesc.cloth(
    v(6, 4, 0),
    v(2, 0, 0),
    v(0, 0, 2),
    9,
    9,
  ).setPinnedParticles([0, 8, 72, 80]),
);
const clothStart = cloth.particlePosition(40).y;
for (let i = 0; i < 60; i++) world.step();
const gravityY = [a.body.linvel().y, b.body.linvel().y];
const ropeDistance = 5 - load.translation().y;
const clothY = [
  clothStart,
  cloth.particlePosition(40).y,
  cloth.particlePosition(0).y,
];
assert.ok(gravityY[0] > 9.7 && gravityY[1] < -9.7);
assert.ok(Math.abs(ropeDistance - 2) < 0.06);
assert.ok(clothY[1] < clothStart - 0.04 && Math.abs(clothY[2] - 4) < 0.001);
a.body.setGravityScale(1, true);
for (let i = 0; i < 60; i++) world.step();
assert.ok(Math.abs(a.body.linvel().y) < 0.001);
world.free();

const valley = new Game(true);
const input = { yaw: 0, pitch: 0.2, down: () => false, take: () => false };
const physicsOnly = new R.World(v(0, -9.81, 0));
for (let i = 0; i < 64; i++) {
  const body = physicsOnly.createRigidBody(
    R.RigidBodyDesc.dynamic().setTranslation(i % 8, 12 + Math.floor(i / 8), 2),
  );
  physicsOnly.createCollider(R.ColliderDesc.ball(0.45), body);
}
function timings(step) {
  for (let i = 0; i < 300; i++) step();
  const times = [];
  const start = performance.now();
  for (let i = 0; i < 900; i++) {
    const t = performance.now();
    step();
    times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  return {
    medianMs: times[450],
    p95Ms: times[855],
    totalMs: performance.now() - start,
  };
}
const memory = () => {
  const { rss, heapUsed, arrayBuffers } = process.memoryUsage();
  return {
    rssBytes: rss,
    jsHeapBytes: heapUsed,
    arrayBuffersBytes: arrayBuffers,
  };
};
const valleyCounts = {
  bodies: valley.world.bodies.len(),
  colliders: valley.world.colliders.len(),
};
const memBefore = memory();
const valleyIdle = timings(() => valley.step(input));
const active64FreeFall = timings(() => physicsOnly.step());
const memAfter = memory();
console.log(
  JSON.stringify(
    {
      node: process.version,
      arch: process.arch,
      initMs,
      before,
      transferred,
      impulseVelocity,
      gravityY,
      ropeDistance,
      clothY,
      valleyCounts,
      valleyIdle,
      active64FreeFall,
      memBefore,
      memAfter,
    },
    null,
    2,
  ),
);
valley.world.free();
physicsOnly.free();
