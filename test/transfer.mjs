import assert from "node:assert/strict";
import {
  browser,
  page,
  key,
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
  pair,
} from "./journey.mjs";
async function ride(id) {
  assert.equal((await state()).mill.plate.active, true);
  await x(-26);
  await z(-13);
  if (id === "basket") {
    await page.waitForFunction(
      () => window.court.conversation.heard.includes("ready"),
      null,
      { timeout: 30000 },
    );
    await shot("mara-ready");
  }
  await x(-20);
  await z(-19.1);
  await shot(id + "-below");
  if (id === "basket") {
    // Start at the lever, then sidestep beneath the projecting lookout.
    await press("e", 4);
    await key.down("c");
    await key.down("d");
    await page.waitForFunction(() => window.court.feet.x >= -18.93, null, {
      timeout: 3000,
    });
    await key.up("d");
    await wait(8);
    await key.up("c");
    await wait(90);
    const paused = await state();
    assert.ok(
      paused.mill.blocked &&
        paused.grounded &&
        paused.feet.y >= paused.mill.lift,
    );
    await shot("lift-clearance");
    await x(-20);
    await wait(105);
  } else await press("e", 185);
  const up = await state();
  assert.ok(up.feet.y > 4.4 && up.mill.lift === 4.5 && up.grounded);
  await x(-17);
  assert.equal((await state()).mill.discovered, true);
  await shot(id + "-lookout");
  await x(-20);
  await press("e", 185);
  assert.ok((await state()).feet.y < 0.3);
  await z(-13);
  await x(-26);
  await z(-18);
  await press("b", 60);
  const reset = await state();
  assert.ok(
    !reset.mill.discovered && !reset.mill.plate.active && !reset.weight.source,
  );
}
try {
  await start("?court");
  await aim("boulder");
  await press("e");
  assert.ok(!(await state()).held);
  await pair("boulder", "parcel");
  await aim("boulder");
  await press("e", 45);
  assert.equal((await state()).held, "boulder");
  await key.down("w");
  await wait(55);
  await key.up("w");
  await wait(28);
  await press("e", 48);
  await press("r");
  assert.ok(!(await state()).held);
  const rock = (await state()).props.find((p) => p.id === "boulder");
  assert.ok(rock.pos.x > 3.6 && Math.abs(rock.mass - 80) < 0.01);
  await shot("court-restored");
  await start();
  await z(12, 0.4);
  await x(42, 0.4);
  await z(-12, 0.4);
  await x(-26);
  await z(-14);
  await press("e", 55);
  await z(-18);
  await pair("mill-stone", "mill-iron");
  await x(-24.8);
  await z(-20);
  await x(-26.75, 0.27);
  await wait(48);
  await shot("basket-load");
  assert.equal((await state()).mill.plate.mass, 72);
  await ride("basket");
  for (const [id, depth] of [
    [1, -19.35],
    [2, -20.65],
  ]) {
    await x(-24.85);
    await z(depth);
    await aim("mill-weight-" + id);
    await press("e", 40);
    assert.equal((await state()).held, "mill-weight-" + id);
    await look(-Math.PI / 2, 0.45);
    await wait(65);
    await key.down("w");
    await page.waitForFunction(() => window.court.feet.x <= -26.8, null, {
      timeout: 5000,
    });
    await key.up("w");
    await key.down("v");
    await wait(40);
    await press("e", 50);
    await key.up("v");
    await shot("mill-load-" + id);
    assert.equal((await state()).mill.plate.mass, 22 * id);
  }
  await ride("weights");
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(errors, await state());
  await shot("transfer-failure");
  throw e;
} finally {
  await browser.close();
}
