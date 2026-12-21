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
const ivo = (s) => s.residents.find((p) => p.name === "Ivo");
const crate = (s) => s.props.find((p) => p.id === "crate-orchard").pos;
try {
  await start();
  await z(27.55, 0.18);
  await x(-36.3, 0.18);
  await z(26.45, 0.18);
  await aim("crate-orchard");
  await press("e", 45);
  assert.equal((await state()).held, "crate-orchard");
  await x(-35.64, 0.16);
  await z(27.47, 0.14);
  await wait(22);
  await press("e", 45);
  const placed = await state();
  assert.equal(placed.held, undefined);
  const spot = crate(placed);
  assert.ok(Math.hypot(spot.x + 35.64, spot.z - 26.42) < 0.32);
  await z(29.2, 0.16);
  await look(-0.18, 0.41);
  await shot("ivo-roadblock");
  const baseline = ivo(placed).detours;
  await page.waitForFunction(
    (n) => {
      const p = window.court.residents.find((p) => p.name === "Ivo");
      return p.detours > n && p.blocked;
    },
    baseline,
    { timeout: 55000 },
  );
  const blocked = await state();
  console.log("Ivo stopped", ivo(blocked), "crate", spot);
  assert.ok(ivo(blocked).position.x < spot.x);
  await shot("ivo-obstacle");
  await page.waitForFunction(
    () => window.court.residents.find((p) => p.name === "Ivo").task === "sort",
    null,
    { timeout: 25000 },
  );
  const arrived = await state();
  console.log("Ivo arrived", ivo(arrived));
  assert.ok(!ivo(arrived).blocked && ivo(arrived).position.x > spot.x);
  assert.ok(
    Math.hypot(crate(arrived).x - spot.x, crate(arrived).z - spot.z) < 0.06,
  );
  await look(0.51, 0.44);
  await shot("ivo-detour");
  assert.deepEqual(errors, []);
} catch (error) {
  console.log("Ivo failure", await state(), errors);
  await shot("ivo-failure");
  throw error;
} finally {
  await browser.close();
}
