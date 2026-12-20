import test from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Game } from "../src/game";
import { layer, vec } from "../src/physics";
import type { Interactable } from "../src/types";

await R.init();

function setup(valley = false) {
  const game = new Game(valley);
  const prop = (id: string) => game.props.find((p) => p.id === id)!;
  function run(keys = "", aim?: Interactable, steps = 1) {
    const actions = keys.split(" ");
    const dir = aim && vec(aim.body.translation()).sub(game.eye).normalize();
    for (let i = 0; i < steps; i++)
      game.step({
        yaw: dir ? Math.atan2(dir.x, -dir.z) : 0,
        pitch: dir ? -Math.asin(dir.y) : 0.39,
        down: (k) => actions.includes(k),
        take: (k) => i === 0 && actions.includes(k),
      });
  }
  run("", undefined, 15);
  const rock = prop("boulder"),
    box = prop("parcel");
  function transfer() {
    run("mark", rock);
    run("confirm", box);
    assert.equal(game.weight.receiver?.id, box.id, game.hands.prompt);
  }
  return { game, run, transfer, prop, rock, box };
}

function close(actual: number, expected: number, epsilon = 0.001) {
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} != ${expected}`);
}

test("one active pair conserves mass and scales Rapier inertia across repeated cycles", () => {
  const { game, run, rock, box, prop } = setup();
  const { hands, weight } = game;
  const inertia = rock.body.principalInertia().x;
  assert.ok(!hands.canLift(rock));
  for (let i = 0; i < 30; i++) {
    run("mark", rock);
    run("", box);
    assert.equal(weight.preview, 60);
    run("confirm", box);
    assert.equal(rock.mass, 20);
    assert.ok(hands.canLift(rock) && !hands.canLift(box));
    assert.equal(rock.mass + box.mass, 92);
    close(rock.body.mass(), 20);
    close(box.body.mass(), 72);
    close(rock.body.principalInertia().x, inertia / 4);
    run("mark", prop("chest"));
    run("confirm", prop("chest"));
    assert.equal(weight.source?.id, rock.id);
    assert.equal(weight.receiver?.id, box.id);
    run("cancel");
    assert.equal(rock.mass, 80);
    assert.equal(box.mass, 12);
    close(rock.body.principalInertia().x, inertia);
    close(box.body.mass(), 12);
    assert.ok(!weight.source && !weight.receiver && !hands.canLift(rock));
  }
});

test("receiver headroom and donor minimum limit actual transfer", () => {
  const { game, run, transfer, rock, box } = setup();
  box.max = 15;
  transfer();
  assert.deepEqual([rock.mass, box.mass], [77, 15]);
  run("cancel");
  run("mark", box);
  run("confirm", rock);
  assert.deepEqual([rock.mass, box.mass], [87, 5]);
  run("cancel");
  box.max = box.mass;
  run("mark", rock);
  run("confirm", box);
  assert.ok(!game.weight.receiver);
});

test("invalid, same, held, occluded, out-of-range or fixed objects cannot exchange", () => {
  const { game, run, rock, box } = setup();
  run("confirm", box);
  run("mark", rock);
  run("confirm", rock);
  assert.ok(!game.weight.receiver);
  run("interact", box, 30);
  assert.equal(game.hands.held?.id, box.id);
  run("confirm", box);
  run("mark", box);
  assert.equal(game.weight.source?.id, rock.id);
  assert.ok(!game.weight.receiver);
  run("interact", box, 40);
  box.body.setTranslation(new V(2, 0.36, 2), true); // behind the gate
  game.world.step();
  run("confirm", box);
  assert.ok(!game.weight.receiver);
  box.body.setTranslation(new V(-13, 0.36, 9), true);
  game.world.step();
  run("confirm", box);
  assert.ok(!game.weight.receiver);
  box.body.setTranslation(new V(...box.home), true);
  box.body.setBodyType(R.RigidBodyType.Fixed, true);
  game.world.step();
  run("confirm", box);
  assert.ok(!game.weight.receiver);
  box.body.setBodyType(R.RigidBodyType.Dynamic, true);
  rock.body.setTranslation(new V(2, 0.56, 2), true);
  game.world.step();
  run("confirm", box);
  assert.equal(game.weight.target?.id, box.id);
  assert.ok(!game.weight.receiver);
  assert.deepEqual([rock.mass, box.mass], [80, 12]);
});

test("restoring a carried boulder checks clearance before returning player contacts", () => {
  const { game, run, transfer, rock, box } = setup();
  transfer();
  run("interact", rock, 50);
  assert.equal(game.hands.held?.id, rock.id);
  rock.body.setTranslation(game.body.translation(), true);
  game.world.step();
  run("cancel");
  assert.equal(game.hands.held?.id, rock.id);
  assert.equal(rock.mass, 20);
  assert.match(game.hands.prompt, /Blocked/);
  run("", undefined, 50);
  run("cancel");
  assert.ok(!game.hands.held && !game.weight.source);
  assert.equal(rock.collider.collisionGroups(), layer.item);
  assert.deepEqual([rock.mass, box.mass], [80, 12]);
  run("", undefined, 100);
  close(rock.body.translation().y, 0.55, 0.01);
});

test("lightened boulder can travel, drop on a ledge and regain its weight", () => {
  const { game, run, transfer, rock, box } = setup();
  game.body.setTranslation(new V(7, 2.42, 5.8), true);
  rock.body.setTranslation(new V(5.6, 2.06, 5.8), true);
  box.body.setTranslation(new V(8.6, 1.86, 5.8), true);
  game.world.step();
  transfer();
  run("interact", rock, 45);
  assert.equal(game.hands.held?.id, rock.id);
  run("right", undefined, 12);
  run("", undefined, 50);
  assert.ok(rock.body.translation().x > 7);
  run("interact");
  assert.ok(!game.hands.held, game.hands.prompt);
  run("cancel");
  run("", undefined, 120);
  close(rock.body.translation().y, 2.05, 0.01);
  assert.ok(!game.hands.canLift(rock));
  for (const p of [rock, box]) {
    assert.ok(vec(p.body.linvel()).length() < 0.1);
    assert.ok(vec(p.body.angvel()).length() < 0.1);
  }
});

test("loss, unload and destruction restore both gameplay masses and surviving body", () => {
  for (const mode of ["lost", "unloaded", "destroyed"]) {
    const { game, run, transfer, rock, box } = setup();
    transfer();
    if (mode === "lost") rock.body.setTranslation(new V(0, -8, 0), true);
    if (mode === "unloaded") game.props.splice(game.props.indexOf(rock), 1);
    if (mode === "destroyed") game.world.removeRigidBody(rock.body);
    run();
    assert.ok(!game.weight.source && !game.weight.receiver);
    assert.deepEqual([rock.mass, box.mass], [80, 12]);
    close(box.body.mass(), 12);
    if (mode !== "destroyed") close(rock.body.mass(), 80);
    if (mode === "lost") close(rock.body.translation().x, rock.home[0]);
  }
});

test("compound basket excluded, loose berry can receive mass and recover its original fraction", () => {
  const { game, run, prop } = setup(true);
  const berry = prop("berry"),
    sack = prop("sack"),
    basket = prop("basket");
  game.body.setTranslation(new V(-30, 0.92, 28), true);
  sack.body.setTranslation(new V(-28.8, 0.43, 27.3), true);
  game.world.step();
  run("mark", sack);
  run("confirm", basket);
  assert.ok(!game.weight.receiver);
  run("confirm", berry);
  assert.equal(game.weight.receiver?.id, berry.id, game.hands.prompt);
  close(berry.body.mass(), 5.8);
  run("cancel");
  close(berry.body.mass(), 0.8);
  run("mark", berry);
  assert.ok(!game.weight.source);
});

test("a moving pair keeps bounded linear and angular speed through transfer and reset", () => {
  const { game, run, rock, box } = setup();
  rock.body.setTranslation(new V(2.4, 1.8, 9), true);
  box.body.setTranslation(new V(0, 1.8, 7), true);
  game.world.step();
  run("mark", rock);
  for (const p of [rock, box]) {
    p.body.setLinvel(new V(3, 0, 0), true);
    p.body.setAngvel(new V(0, 3, 0), true);
  }
  run("confirm", box);
  assert.equal(game.weight.receiver?.id, box.id);
  for (const p of [rock, box]) {
    close(p.body.linvel().x, 3, 0.02);
    close(p.body.angvel().y, 3, 0.06);
    p.body.setLinvel(new V(35, 0, 0), true);
    p.body.setAngvel(new V(0, 35, 0), true);
  }
  run("cancel");
  for (const p of [rock, box]) {
    assert.ok(vec(p.body.linvel()).length() <= 18);
    assert.ok(vec(p.body.angvel()).length() <= 12);
  }
});

test("a reachable beam end stays in hand while it moves into position", () => {
  const { game, run, prop } = setup(true);
  const beam = prop("bridge-beam");
  game.body.setTranslation(
    new V(beam.home[0], 0.92, beam.home[2] + 5.95),
    true,
  );
  game.world.step();
  run("mark", beam);
  run("confirm", prop("bridge-iron"));
  assert.ok(game.eye.distanceTo(beam.body.translation()) > 6);
  assert.equal(beam.mass, 20);
  game.step({
    yaw: 0,
    pitch: 0.51,
    down: () => false,
    take: (k) => k === "interact",
  });
  assert.equal(game.hands.focus?.id, beam.id);
  assert.equal(game.hands.held?.id, beam.id);
  run("", undefined, 65);
  close(game.eye.z - beam.body.translation().z, 3.98, 0.12);
});

test("local recovery only restores a pair involving a returned prop", () => {
  const { game, run, prop } = setup(true);
  const stone = prop("mill-ridge-stone"),
    crate = prop("mill-ridge-crate");
  function visit(x: number, y: number, z: number) {
    game.body.setTranslation(new V(x, y + 0.92, z), true);
    game.world.step();
    run("", undefined, 10);
  }
  visit(10.5, 6, 38);
  run("mark", stone);
  run("confirm", crate);
  assert.equal(crate.mass, 72);
  for (const [x, z] of [
    [0, 12],
    [-26, -18],
  ]) {
    visit(x, 0, z);
    run("recover");
    assert.equal(game.weight.receiver?.id, crate.id);
    assert.equal(stone.mass, 20);
  }
  visit(10.5, 6, 38);
  run("recover");
  assert.equal(game.weight.source, undefined);
  assert.deepEqual([stone.mass, crate.mass], [80, 12]);
});
