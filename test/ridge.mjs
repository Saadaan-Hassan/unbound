import assert from "node:assert/strict";
import {
  browser,
  errors,
  state,
  press,
  start,
  shot,
  wait,
  x,
  z,
  pair,
} from "./journey.mjs";
try {
  await start();
  // Walk around the bench and the gear, then push west along the plate centre.
  await z(35.5, 0.22);
  await x(10.5, 0.2);
  await z(38, 0.18);
  assert.equal((await state()).mill.free.mass, 0);
  await pair("mill-ridge-stone", "mill-ridge-crate");
  await x(8.35, 0.23);
  await wait(45);
  await shot("ridge-load");
  const { free } = (await state()).mill;
  assert.ok(free.active && free.mass === 72);
  await press("r", 35);
  const released = (await state()).mill.free;
  assert.ok(
    !released.active && released.mass === 12 && released.top > free.top,
  );
  await press("b", 40);
  assert.equal((await state()).mill.free.mass, 0);
  assert.deepEqual(errors, []);
} catch (error) {
  await shot("ridge-failure");
  throw error;
} finally {
  await browser.close();
}
