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
  await p.locator("#next").tap();
  await hint.tap();
  assert.match(await entries.innerText(), /冰晶湖/);
  assert.equal(await entries.locator("button").count(), 0);
  console.log(
    "Returned from tower to ice lake, retained recipe only after world change",
  );
} finally {
  await b.close();
}
