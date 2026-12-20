import test from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Game } from "../src/game";
import { Residents } from "../src/residents";
import { height } from "../src/terrain";
await R.init();

function fixture() {
  const game = new Game(true);
  const residents =
    (game as Game & { residents?: Residents }).residents ?? new Residents(game);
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
