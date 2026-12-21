import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { evidence } from "./playtest-env.mjs";
import {
  browser,
  page,
  key,
  errors,
  state,
  wait,
  start,
  look as dragLook,
  press,
} from "./journey.mjs";

const checks = [];
const look = dragLook;
const item = (s, id) => s.props.find((p) => p.id === id);
const length = (v) => Math.hypot(v.x, v.y, v.z);
const until = async (fn, arg, timeout = 10000) =>
  page.waitForFunction(fn, arg, { timeout });
const shot = (name) =>
  page.screenshot({ path: evidence("street-" + name + ".jpg"), quality: 88 });
const record = async (id, details) => {
  checks.push({ id, ...details });
  console.log(id, JSON.stringify(details));
};
async function click(button = "left") {
  await page.mouse.click(528, 320, { button });
  await wait(5);
}
async function aim(id) {
  for (let n = 0; n < 7; n++) {
    const s = await state();
    const { pos } = item(s, id),
      x = pos.x - s.feet.x,
      z = pos.z - s.feet.z;
    await look(
      Math.atan2(x, -z),
      Math.atan2(
        s.feet.y + 1.45 - pos.y - (id === "cart" ? 0.3 : 0),
        Math.hypot(x, z),
      ),
    );
    if ((await state()).street.target === id) return;
  }
  const s = await state();
  throw Error(
    "Could not aim at " +
      id +
      " from " +
      JSON.stringify(s.feet) +
      " with target " +
      s.street.target,
  );
}
async function move(axis, goal, eps = 0.23) {
  await look(0, 0.29);
  for (let n = 0; n < 5; n++) {
    const gap = goal - (await state()).feet[axis];
    if (Math.abs(gap) < eps) return;
    const dir = Math.sign(gap);
    const name = axis === "x" ? (dir > 0 ? "d" : "a") : dir > 0 ? "s" : "w";
    await key.down(name);
    try {
      await until(
        ([a, b, d]) => d * (window.court.feet[a] - b) >= 0,
        [axis, goal - dir * 0.13, dir],
        6000,
      );
    } finally {
      await key.up(name);
    }
    await wait(12);
  }
  assert.ok(
    Math.abs((await state()).feet[axis] - goal) < eps,
    "Navigation to " + axis + "=" + goal,
  );
}
async function reset() {
  const before = await state();
  await key.press("b");
  await until((t) => window.court.tick < t, before.tick);
  await wait(25);
  const after = await state();
  assert.equal(after.bodyCount, before.bodyCount);
  assert.equal(after.colliderCount, before.colliderCount);
  assert.deepEqual(
    after.props.map((p) => p.id),
    before.props.map((p) => p.id),
  );
  assert.equal(after.street.charge, 0);
  assert.equal(after.street.held, undefined);
  assert.equal(after.street.captured, undefined);
  assert.equal(after.street.cart, "parked");
  assert.equal(after.street.delivered, 0);
  assert.equal(after.street.liftUp, false);
  assert.deepEqual(after.street.manipulated, []);
  assert.deepEqual(after.street.combinations, []);
  assert.deepEqual(after.street.resolved, []);
  assert.ok(Math.abs(after.feet.z - 12) < 0.08);
  return after;
}

async function capture() {
  await move("x", -1.1);
  await move("z", 6.7);
  await aim("cart");
  await press("e", 42);
  await aim("cart");
  const rolling = await state();
  assert.ok(
    length(item(rolling, "cart").vel) > 1 && rolling.street.cart === "rolling",
  );
  await press("q", 12);
  const caught = await state();
  assert.ok(
    length(item(caught, "cart").vel) < length(item(rolling, "cart").vel) * 0.55,
  );
  assert.ok(caught.street.charge >= 28);
  assert.equal(caught.street.cart, "caught");
  const charge = caught.street.charge;
  await press("q", 6);
  assert.equal((await state()).street.charge, charge);
  return { rolling, caught };
}

try {
  await start("");
  await key.press("Escape");
  await until(() => window.court.paused);
  await page.check("#drag-look");
  await key.press("Escape");
  await until(() => !window.court.paused);
  assert.ok((await state()).street);
  await shot("spawn");
  await aim("starter");
  await press("q");
  assert.equal((await state()).street.charge, 0);
  // This pass uses the built-in drag-to-look option and normal mouse clicks.
  await click();
  if (!(await state()).street.held) await click();
  assert.equal((await state()).street.held, "starter");
  await look(0.22, -0.22);
  await key.press("x");
  await key.press("]");
  await wait(45);
  const lifted = await state();
  assert.ok(item(lifted, "starter").pos.y > 1.5);
  assert.ok(item(lifted, "starter").pos.x > 0.43);
  assert.ok(Math.abs(item(lifted, "starter").rot.y) > 0.14);
  await shot("grab");
  await press("g");
  await wait(62);
  assert.equal((await state()).street.held, undefined);
  assert.ok(item(await state(), "starter").pos.y < 0.58);
  await record("1", { lifted: item(lifted, "starter") });

  const clean = await reset();
  await aim("starter");
  await press("g");
  assert.equal((await state()).street.held, "starter");
  const s = await state();
  const receiver = item(s, "receiver").pos;
  await look(Math.atan2(receiver.x - s.feet.x, -receiver.z + s.feet.z), 0.22);
  await wait(55);
  await click("right");
  await until(
    (prev) =>
      Math.abs(
        window.court.props.find((p) => p.id === "receiver").pos.z - prev,
      ) > 0.18,
    receiver.z,
  );
  const thrown = await state();
  assert.ok(thrown.street.events.some((e) => e.kind === "throw"));
  await shot("throw");
  await record("2", {
    receiverBefore: receiver,
    receiverAfter: item(thrown, "receiver").pos,
  });

  await reset();
  const { rolling, caught } = await capture();
  await shot("caught");
  await record("3 and 7a", {
    speedBefore: length(item(rolling, "cart").vel),
    speedAfter: length(item(caught, "cart").vel),
    charge: caught.street.charge,
  });
  await aim("receiver");
  await press("f", 5);
  const directed = await state();
  assert.equal(directed.street.charge, 0);
  assert.ok(directed.street.combinations.includes("cart → receiver"));
  assert.ok(length(item(directed, "receiver").vel) > 2);
  await shot("redirect");
  await record("4", { speed: length(item(directed, "receiver").vel) });

  await reset();
  await capture();
  await move("z", 5.2);
  await move("x", 5.25);
  await look(0, -0.24);
  await key.down("Shift");
  await key.press("f");
  await key.up("Shift");
  await until(() => window.court.street.resolved.includes("Rooftop reached"));
  const roof = await state();
  assert.ok(roof.street.peak > 3.3);
  assert.ok(roof.street.combinations.includes("cart → self"));
  await shot("leap-roof");
  await record("5 and 6a", { peak: roof.street.peak, feet: roof.feet });

  await reset();
  await move("x", 13.2);
  await move("z", -6.5);
  const stairs = await state();
  assert.ok(stairs.feet.y > 3 && stairs.street.charge === 0);
  await move("x", 8.8);
  assert.ok((await state()).street.resolved.includes("Rooftop reached"));
  await shot("stairs-roof");
  await record("6b", { feet: (await state()).feet });

  await reset();
  await move("x", -1.1);
  await move("z", 6.7);
  await aim("cart");
  await press("e", 28);
  await aim("cart");
  await press("g");
  assert.equal((await state()).street.held, "cart");
  await look(1.35, -0.1);
  await wait(78);
  await look(1.28, 0.4);
  await wait(45);
  await press("g");
  await until(() => window.court.street.cart === "safe", undefined, 12000);
  const parked = await state();
  assert.equal(parked.street.charge, 0);
  assert.ok(parked.street.resolved.includes("Runaway cart"));
  await shot("cart-clear");
  await record("7b", {
    cart: item(parked, "cart").pos,
    loadedGoods: item(parked, "goods-b").pos,
  });

  await reset();
  await move("x", 15.6);
  await move("z", -8.05);
  await move("x", 13.65);
  await aim("stack-a");
  const chainBefore = await state();
  await press("g");
  await look(-0.12, -0.32);
  await wait(52);
  await press("g");
  await until(
    (prev) =>
      Math.abs(
        window.court.props.find((p) => p.id === "stack-c").pos.y - prev,
      ) > 0.4,
    item(chainBefore, "stack-c").pos.y,
  );
  const chain = await state();
  assert.ok(chain.street.events.some((e) => e.kind.startsWith("impact")));
  await shot("chain");
  await record("8", {
    topBefore: item(chainBefore, "stack-c").pos,
    topAfter: item(chain, "stack-c").pos,
  });
  // At least one real reaction to a visible nearby effect occurred on this route.
  const observer = chain.street.events.find(
    (e) =>
      e.kind === "reaction" &&
      e.tick >= chainBefore.tick &&
      e.id.startsWith("Site worker"),
  );
  assert.ok(observer);
  await record("9", { observer });

  await reset();
  await move("x", -1.1);
  await move("z", 6.7);
  await aim("cart");
  await press("e");
  await until(() => window.court.street.cart === "collision");
  const impact = await state();
  assert.ok(impact.street.events.some((e) => e.kind === "impact-heavy"));
  await record("Runaway unattended", {
    goods: item(impact, "goods-b").pos,
    cart: impact.street.cart,
  });

  await reset();
  await move("x", 10.7);
  await move("z", 3.2);
  await press("e");
  await until(() => window.court.feet.y > 3.15);
  const lift = await state();
  assert.ok(lift.grounded && !lift.street.liftBlocked);
  await move("x", 9.8);
  await look(0, -0.18);
  await key.down("w");
  await key.press("Space");
  try {
    await until(() => window.court.street.resolved.includes("Rooftop reached"));
  } finally {
    await key.up("w");
  }
  await shot("lift");
  await record("Service lift", {
    feetOnDeck: lift.feet,
    feetOnRoof: (await state()).feet,
  });

  await reset();
  // Two remote placements and one ordinary carry into the same destination.
  await move("z", 13);
  await move("x", -10);
  for (const [i, id] of ["parcel-a", "parcel-b"].entries()) {
    await aim(id);
    const before = await state();
    const feet = before.feet;
    const prop = item(before, id);
    await press("g");
    assert.equal((await state()).street.held, id);
    await look(-0.22, -0.34);
    const bay = { x: -10.85 - i * 1.5, y: 1.85, z: 5.9 };
    const dx = bay.x - feet.x,
      dz = bay.z - feet.z,
      dy = bay.y - feet.y - 1.45;
    const yaw = Math.atan2(dx, -dz),
      pitch = Math.atan2(-dy, Math.hypot(dx, dz));
    const extension = Math.round(
      Math.hypot(dx, dy, dz) -
        Math.hypot(
          prop.pos.x - feet.x,
          prop.pos.y - feet.y - 1.45,
          prop.pos.z - feet.z,
        ),
    );
    await look(yaw, -0.33);
    for (let n = 0; n < extension; n++) await press("]", 3);
    await wait(54);
    await look(yaw, pitch);
    await wait(44);
    await press("g");
    await until((n) => window.court.street.delivered === n, i + 1);
  }
  await move("x", -12.5);
  await aim("parcel-c");
  await press("e");
  assert.equal((await state()).held, "parcel-c");
  await move("z", 6.3);
  await move("x", -14.05);
  await wait(24);
  await press("e");
  await until(() => window.court.street.delivered === 3);
  const delivery = await state();
  assert.ok(delivery.street.resolved.includes("Impossible delivery"));
  await shot("delivery");
  await record("Impossible delivery", {
    count: delivery.street.delivered,
    parcels: delivery.props
      .filter((p) => p.id.startsWith("parcel-"))
      .map((p) => ({ id: p.id, position: p.pos })),
  });

  const resetState = await reset();
  assert.equal(page.url().split("?")[0].endsWith("/"), true);
  assert.equal(resetState.bodyCount, clean.bodyCount);
  await shot("reset");
  await record("10", {
    bodyCount: resetState.bodyCount,
    colliderCount: resetState.colliderCount,
    objects: resetState.props.length,
    charge: resetState.street.charge,
  });
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(
    "Street failure",
    e,
    (await state())?.street,
    (await state())?.feet,
    errors,
  );
  await shot("failure");
  throw e;
} finally {
  await writeFile(
    evidence("street-results.json"),
    JSON.stringify(checks, null, 2) + "\n",
  );
  await browser.close();
}
