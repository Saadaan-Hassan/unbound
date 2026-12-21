import assert from "node:assert/strict";
import {
  browser,
  key,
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

const work = async () => (await state()).work;
async function view(name) {
  console.log(JSON.stringify(await work()));
  await shot("work-" + name);
}

try {
  await start();
  await z(40.4);
  await x(-7.45);
  await aim("cart-south");
  await press("e", 45);
  assert.equal((await state()).held, "cart-south");
  await x(-5);
  await z(39.55);
  await wait(30);
  await view("over-rim");
  await press("e", 70);
  assert.deepEqual((await work()).loaded, ["cart-south"]);
  await z(40.4);
  await look(0, 0.55);
  assert.equal((await state()).focus, "cart");
  await press("e", 18);
  assert.equal((await work()).grip, 1);
  await key.down("s");
  await wait(90);
  await key.up("s");
  await wait(18);
  const pulled = (await work()).cartZ;
  await view("pull");
  assert.ok(pulled > 41);
  await key.down("w");
  await wait(42);
  await key.up("w");
  await wait(30);
  assert.ok((await work()).cartZ < pulled - 1);
  assert.deepEqual((await work()).loaded, ["cart-south"]);
  await press("e", 25);
  assert.equal((await work()).grip, 0);
  await look(0, 0.135);
  await wait(10);
  assert.equal((await state()).focus, "cart-south");
  await press("e", 45);
  assert.equal((await state()).held, "cart-south");
  await x(-2.4);
  await wait(22);
  await press("e", 60);
  await view("unloaded");
  assert.deepEqual((await work()).loaded, []);
  assert.ok(!(await state()).held);
  await press("b", 50);
  assert.ok(Math.abs((await work()).cartZ - 38) < 0.08);

  await x(0);
  await z(11, 0.35);
  await x(18, 0.35);
  await z(27.65, 0.28);
  await x(32);
  await z(24);
  await press("e", 56);
  assert.ok((await state()).valley.doors[1] > 0.95);
  await z(20.5);
  await x(30.3);
  await aim("work-spindle-brass");
  await view("before");
  await press("e", 45);
  assert.equal((await state()).held, "work-spindle-brass");
  await x(32);
  await z(17.5);
  await wait(35);
  assert.equal((await work()).preview, "ready");
  await press("x");
  await press("x", 30);
  assert.equal((await work()).preview, "align");
  for (let i = 0; i < 10; i++) await press("x", 4);
  await wait(40);
  await view("aligned");
  assert.equal((await work()).preview, "ready");
  await press("e", 25);
  assert.equal((await work()).mounted, "work-spindle-brass");
  assert.equal((await work()).stroke, 0);
  await press("e", 115);
  assert.equal((await work()).cycles, 1);
  await view("open");
  await z(18.6);
  await x(33.7);
  await aim("work-stores");
  await press("e", 45);
  assert.equal((await state()).held, "work-stores");
  await view("retrieved");
  await z(20.4, 0.2);
  await x(31.9, 0.2);
  await wait(42);
  await press("e", 45);
  assert.equal((await state()).held, undefined);
  await x(33.7, 0.12);
  await z(16.3, 0.18);
  await press("b", 115);
  assert.ok((await work()).mounted && (await work()).stroke > 1.8);
  await shot("work-safe-exit");
  await z(19.7);
  await press("b", 120);
  assert.ok(!(await work()).mounted && !(await work()).stroke);
  assert.deepEqual(errors, []);
} catch (error) {
  console.error((await state()).focus, errors);
  await view("failure");
  throw error;
} finally {
  await browser.close();
}
