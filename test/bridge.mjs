import assert from "node:assert/strict";
import {
  browser,
  page,
  errors,
  state,
  wait,
  press,
  start,
  shot,
  look,
  aim,
  x,
  z,
} from "./journey.mjs";

const beam = "bridge-beam";
const receiver = "bridge-iron";
async function take(id) {
  const source = (await state()).props.find((p) => p.id === id);
  await x(source.pos.x, 0.22);
  await z(id === beam ? 11.93 : 10.61, 0.2);
  await look(0, 0.56);
  assert.equal((await state()).focus, id);
  await press("e");
  assert.equal((await state()).held, undefined);
  await press("q");
  assert.equal((await state()).weight.source, id);
  await aim(receiver);
  assert.equal((await state()).weight.preview, 60);
  await press("f");
  const s = await state();
  assert.equal(s.weight.receiver, receiver);
  assert.ok(
    Math.abs(s.props.find((p) => p.id === id).mass - (source.mass - 60)) < 0.01,
  );
  await look(0, 0.56);
  await press("e", 38);
  assert.equal((await state()).held, id);
}

async function seat(id, index) {
  await look(0, 0.38);
  const { preview } = (await state()).bridge;
  assert.deepEqual(preview, { seat: index, fit: "ready" });
  await shot(id + "-ready");
  await press("e", 23);
  const s = await state();
  assert.equal(s.held, undefined);
  assert.equal(s.weight.receiver, undefined);
  assert.equal(s.bridge.seats[index], id);
  assert.ok(Math.abs(s.props.find((p) => p.id === receiver).mass - 12) < 0.01);
}

try {
  await start();
  await z(12);
  assert.equal((await state()).bridge.beam, false);
  await shot("bridge-approach");
  await take(beam);
  await x(0, 0.15);
  await z(4.3, 0.2);
  await x(-0.74, 0.22);
  await press("x");
  await press("x", 24);
  assert.equal((await state()).bridge.preview.fit, "align");
  await shot("bridge-beam-angled");
  // Another ten 15-degree turns align the beam with its ends reversed.
  for (let i = 0; i < 10; i++) await press("x", 4);
  await look(0, 0.38);
  await wait(42);
  await seat(beam, 0);
  await z(0);
  assert.ok((await state()).grounded && (await state()).feet.y > 0.4);
  await shot("bridge-beam-crossing");
  await press("b");
  assert.equal((await state()).bridge.beam, true);
  await z(-6.5);
  assert.ok((await state()).feet.z < -6);
  await z(6.3);
  await x(0);
  await z(12);
  await press("b", 24);
  assert.equal((await state()).bridge.beam, false);
  await shot("bridge-reset");
  for (let i = 0; i < 3; i++) {
    const id = "bridge-block-" + i;
    await z(11.3, 0.22);
    await take(id);
    await x(0.96, 0.2);
    await z(1.86 * (1 - i) + 1.59, 0.21);
    await seat(id, i + 1);
    assert.equal((await state()).bridge.stones, i + 1);
    assert.equal((await state()).bridge.beam, false);
  }
  await z(-1.86);
  assert.ok((await state()).grounded && (await state()).feet.y > 0.19);
  await shot("bridge-stone-crossing");
  await z(-6.4);
  assert.ok((await state()).feet.z < -6);
  await press("b");
  assert.equal((await state()).bridge.stones, 0);
  assert.deepEqual(errors, []);
} catch (e) {
  console.log("Crossing failure", await state(), errors);
  await shot("bridge-failed");
  throw e;
} finally {
  await browser.close();
}
