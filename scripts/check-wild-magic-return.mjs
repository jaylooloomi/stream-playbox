import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(10000);
  await p.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  for (const spell of "星泉")
    await p.locator("#spells button").getByText(spell, { exact: true }).tap();
  const hint = p.locator("#hint"),
    entries = p.locator("#entries");
  await hint.filter({ hasText: "冰晶湖" }).waitFor();
  await p.locator("#tower").tap();
  await p.locator("#tower:disabled").waitFor({ timeout: 20000 });
  await hint.tap();
  const visit = entries.getByRole("button", { name: /冰晶湖.*前往/ });
  await visit.tap();
  await p
    .locator("#status")
    .filter({ hasText: "抵達冰晶湖" })
    .waitFor({ timeout: 20000 });
  await hint.tap();
  assert.match(await entries.innerText(), /冰晶湖.*目前位置/);
  await p.locator("#bookHeader button").tap();
  await p.keyboard.down("w");
  await p.waitForTimeout(2100);
  await p.keyboard.up("w");
  for (const spell of "星泉")
    await p.locator("#spells button").getByText(spell, { exact: true }).tap();
  await hint.tap();
  for (const [here, away] of [
    [2, 1],
    [1, 2],
  ]) {
    assert.match(
      await entries.innerText(),
      new RegExp("冰晶湖 #" + here + " · 目前位置"),
    );
    await entries
      .getByRole("button", { name: new RegExp("冰晶湖 #" + away + ".*前往") })
      .tap();
    await p
      .locator("#status")
      .filter({ hasText: "抵達冰晶湖 #" + away })
      .waitFor();
    await hint.tap();
  }
  await p.locator("#bookHeader button").tap();
  await p.locator("#weather").tap();
  const original = await p.inputValue("#shareLink");
  assert(original.includes("#garden1="));
  await p.locator("#worldHeader button").tap();
  await p.locator("#next").tap();
  await hint.tap();
  assert.match(await entries.innerText(), /冰晶湖/);
  assert.doesNotMatch(await entries.innerText(), /前往|目前位置|冰晶湖 #/);
  assert.equal(
    await entries.getByRole("button", { name: /冰晶湖.*施放「星」/ }).count(),
    1,
  );
  await p.locator("#bookHeader button").tap();
  await p.locator("#next").tap();
  await p.reload();
  await p.locator("#weather").tap();
  await p.locator("#restoreGarden").tap();
  await p.locator("#status").filter({ hasText: "冰晶湖 #2" }).waitFor();
  await p.locator("#weather").tap();
  assert.equal(await p.inputValue("#shareLink"), original);
  assert(await p.locator("#restoreGarden").isHidden());
  console.log("Recovered both planted lakes after two resets and reload");
  console.log(
    "Returned from tower to ice lake, retained recipe only after world change",
  );
} finally {
  await b.close();
}
