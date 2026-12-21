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

async function hear(line) {
  await page.waitForFunction(
    (key) => window.court.conversation.heard.includes(key),
    line,
    { timeout: 45000 },
  );
  const conversation = (await state()).conversation;
  console.log("Ivo acknowledged", line, conversation.heard);
  if (conversation.line === line) {
    assert.equal(conversation.speaker, "Ivo");
    const { feet, residents } = await state();
    const ivo = residents.find((p) => p.name === "Ivo").position;
    await look(Math.atan2(ivo.x - feet.x, feet.z - ivo.z), 0.28);
    await wait(12);
    await shot("orchard-ivo-" + line);
  }
}

try {
  await start();
  await z(12, 0.4);
  await x(-26, 0.4);
  await z(27.15, 0.16);
  await x(-30, 0.12);
  const before = (await state()).orchard;
  assert.ok(before.blocked && !before.water && !before.delivered);
  await aim("berry");
  await press("e", 42);
  assert.equal((await state()).held, "berry");
  await z(25.05, 0.13);
  await look(0, 0.75);
  await wait(30);
  await press("e", 70);
  assert.deepEqual((await state()).orchard.fruitIds, ["berry"]);
  await shot("orchard-harvest");
  // Look down at the near rim rather than reaching through to the fruit.
  await look(0, 0.93);
  assert.equal((await state()).focus, "basket");
  await press("e", 55);
  assert.equal((await state()).held, "basket");
  await z(27.07, 0.16);
  await x(-32, 0.16);
  await wait(35);
  assert.ok((await state()).orchard.ready);
  assert.equal((await state()).orchard.delivered, 0);
  await shot("orchard-bench");
  await press("e", 75);
  const delivered = (await state()).orchard;
  assert.ok(delivered.onBench);
  assert.deepEqual(delivered.credited, ["berry"]);
  await shot("orchard-delivered");
  await look(0, 0.22);
  await press("e", 42);
  assert.equal((await state()).held, "basket");
  await press("e", 60);
  assert.equal((await state()).orchard.delivered, 1);

  await z(27.55, 0.2);
  await x(-36, 0.2);
  await hear("delivery");
  await x(-39.05, 0.18);
  await z(25.8, 0.2);
  await aim("log-orchard");
  await shot("orchard-dry");
  await press("e", 60);
  assert.equal((await state()).held, "log-orchard");
  await x(-40.9, 0.2);
  await press("e", 75);
  const after = (await state()).orchard;
  assert.ok(!after.blocked && after.water && after.delivered === 1);
  await look(0.35, 0.48);
  await shot("orchard-water");
  await hear("water");
  assert.deepEqual(errors, []);
} catch (error) {
  console.log("Orchard failure", await state(), errors);
  await shot("orchard-failure");
  throw error;
} finally {
  await browser.close();
}
