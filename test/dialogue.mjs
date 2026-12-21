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
  x,
  z,
} from "./journey.mjs";
try {
  await start();
  const esme = async () =>
    (await state()).residents.find((p) => p.name === "Esme");
  await look(1.03, 0.09);
  assert.equal((await state()).conversation.focus, "Esme");
  await press("e");
  const first = (await state()).conversation;
  assert.equal(first.line, "sky");
  assert.ok((await esme()).talking);
  assert.equal(await page.locator("#speech span").textContent(), first.text);
  await shot("esme-first");
  await press("e");
  assert.equal((await state()).conversation.line, "sky");
  await x(-3.05);
  assert.ok(!(await esme()).talking && !(await state()).conversation.speaker);
  assert.ok(await page.locator("#speech").isHidden());
  await x(0);
  await look(1.03, 0.09);
  await press("e");
  assert.equal((await state()).conversation.line, "skyAgain");
  await shot("esme-return");
  await z(30, 0.45);
  await page.waitForFunction(
    () => window.court.residents.find((p) => p.name === "Esme").position.x > 3,
    null,
    { timeout: 26000 },
  );
  assert.ok((await esme()).walking);
  assert.deepEqual(errors, []);
} catch (e) {
  console.error((await state())?.conversation, errors);
  await shot("dialogue-failed");
  throw e;
} finally {
  await browser.close();
}
