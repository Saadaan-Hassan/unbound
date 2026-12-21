import test from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Game } from "../src/game";

import { height } from "../src/terrain";
await R.init();

function fixture() {
  const game = new Game(true);
  const residents = game.residents!;
  game.world.step();
  const [mara, ivo, esme] = residents.people;
  return { game, residents, mara, ivo, esme };
}

test("three work circuits run continuously and Mara operates the same governor as the player", () => {
  const { residents, esme } = fixture();
  const visits = residents.people.map(() => new Set<string>());
  const before = residents.people.map((p) => p.position.clone());
  for (let i = 0; i < 65 * 60; i++) {
    residents.update();
    residents.people.forEach((p, index) => {
      visits[index].add(p.task);
      assert.ok(p.position.distanceTo(before[index]) < 0.04);
      assert.equal(p.position.y, height(p.position.x, p.position.z));
      assert.ok(Math.abs(p.position.z) >= 6);
      before[index].copy(p.position);
    });
    if (i === 12 * 60) {
      assert.equal(residents.leverDown, true);
      assert.ok(residents.governor > 1);
      residents.pullLever();
      const angle = residents.governor;
      residents.update();
      assert.equal(residents.governor, angle);
    }
  }
  assert.ok(visits[0].has("demonstrate") && visits[0].has("rest"));
  assert.ok(visits[1].has("irrigate") && visits[1].has("tend"));
  assert.ok(visits[2].has("visit") && esme.task === "observe");
});

test("conversation interrupts just one walker and the same trip resumes", () => {
  const { residents, mara, ivo } = fixture();
  for (let i = 0; i < 7 * 60; i++) residents.update();
  assert.ok(ivo.walking);
  const at = ivo.position.clone(),
    goal = ivo.goal,
    mill = mara.position.clone();
  for (let i = 0; i < 120; i++) residents.update("Ivo");
  assert.ok(!ivo.walking && ivo.talking);
  assert.ok(ivo.position.equals(at) && ivo.goal === goal);
  assert.ok(mara.position.distanceTo(mill) > 0.7);
  for (let i = 0; i < 60; i++) residents.update();
  assert.ok(ivo.walking && !ivo.talking && ivo.position.distanceTo(at) > 1);
});

test("Ivo stops, steps around a crate, then checks the irrigation channel", () => {
  const { game, residents, ivo } = fixture();
  const crate = game.props.find((p) => p.id === "crate-a")!;
  const obstruction = new V(-35.7, 0.36, 26.4);
  crate.body.setTranslation(obstruction, true);
  game.world.step();
  let blocked = false;
  for (let i = 0; i < 16 * 60; i++) {
    residents.update();
    blocked ||= ivo.blocked;
    assert.ok(
      Math.hypot(
        ivo.position.x - obstruction.x,
        ivo.position.z - obstruction.z,
      ) > 0.65,
    );
  }
  assert.ok(blocked && ivo.detours > 0);
  assert.equal(ivo.task, "irrigate");
  assert.equal(ivo.blocked, false);
});

function play(game: Game, yaw: number, pitch: number, action = "") {
  game.step({
    yaw,
    pitch,
    down: (k) => k === action,
    take: (k) => k === action,
  });
}
test("aim at Mara to talk or lower the view to reach the sluice behind her", () => {
  const { game } = fixture();
  game.body.setTranslation(new V(-28, 0.94, -11.75), true);
  game.world.step();
  for (let i = 0; i < 12; i++) play(game, 0, 0.053);
  play(game, 0, 0.053, "interact");
  assert.equal(game.conversation?.speaker, "Mara");
  assert.equal(game.valley?.sluice, false);
  play(game, 0, 0.23, "interact");
  assert.equal(game.valley?.sluice, true);
});
test("walking into a stationary speaker respects their space and allows backing away", () => {
  const { game, esme } = fixture();
  const yaw = Math.atan2(2, 1.2);
  play(game, yaw, 0.1, "interact");
  assert.equal(game.conversation?.speaker, "Esme");
  for (let i = 0; i < 60; i++) {
    play(game, yaw, 0.1, "forward");
    assert.ok(game.feet.distanceTo(esme.position) > 0.53);
  }
  for (let i = 0; i < 100; i++) play(game, yaw, 0.1, "back");
  assert.ok(!game.conversation?.speaker);
});

test("the journal sketch and seeing suspended stones unlock distinct observations", () => {
  const { game } = fixture();
  function stand(x: number, y: number, z: number) {
    game.body.setTranslation(new V(x, y + 0.94, z), true);
    game.world.step();
    for (let i = 0; i < 10; i++) play(game, 0, 0.2);
  }
  play(game, 0, 0, "journal");
  assert.ok(!game.reading);
  stand(28, 0, -23.5);
  play(game, 0, 0.2, "interact");
  assert.ok(game.reading && game.valley?.journal);
  stand(0, 6, 38);
  assert.equal(game.conversation?.line, "journal");
  stand(1.4, 7, -41.5);
  assert.ok(game.conversation?.sawStones);
  for (let i = 0; i < 425; i++) play(game, 0, 0.2);
  stand(0, 6, 38);
  assert.equal(game.conversation?.line, "stones");
});

test("Mara stops calling a lift ready if the plate unloads", () => {
  const { game } = fixture();
  game.body.setTranslation(new V(-28, 0.94, -11.75), true);
  const stone = game.mill!.cargo[0];
  stone.body.setTranslation(new V(-28, 0.53, -20), true);
  game.world.step();
  for (let i = 0; i < 60; i++) play(game, 0, 0.1);
  assert.equal(game.conversation?.line, "ready");
  game.hands.releaseLost(stone);
  for (let i = 0; i < 15; i++) play(game, 0, 0.1);
  assert.ok(!game.mill?.plate.active && !game.conversation?.speaker);
});

test("Esme reacts once to a visible transfer and never through a screen", () => {
  for (const screened of [false, true]) {
    const { game } = fixture();
    const rock = game.props.find((p) => p.id === "mill-ridge-stone")!;
    const box = game.props.find((p) => p.id === "mill-ridge-crate")!;
    rock.body.setTranslation(new V(-1, 6.46, 36.8), true);
    box.body.setTranslation(new V(0, 6.36, 36.5), true);
    if (screened)
      game.world.createCollider(
        R.ColliderDesc.cuboid(0.05, 1, 0.55).setTranslation(1, 7, 36.65),
      );
    game.world.step();
    for (const [prop, key] of [
      [rock, "mark"],
      [box, "confirm"],
    ] as const) {
      const d = new V().copy(prop.body.translation()).sub(game.eye);
      play(game, Math.atan2(d.x, -d.z), -Math.asin(d.y / d.length()), key);
    }
    assert.equal(game.weight.receiver, box);
    assert.equal(game.conversation?.line, screened ? undefined : "EsmeWeight");
    for (let i = 0; i < 430; i++) play(game, 0, 0.1);
    assert.equal(game.conversation?.speaker, undefined);
  }
});
