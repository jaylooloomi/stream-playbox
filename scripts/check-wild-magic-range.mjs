import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 720, height: 480 } });
  p.setDefaultTimeout(5000);
  await p.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
    { timeout: 20000 },
  );
  const hint = p.locator("#hint");
  await p.emulateMedia({ reducedMotion: "reduce" });
  const next = p.locator("#spells .followUp");
  await p.locator("#spells button").nth(4).click();
  await hint.filter({ hasText: /森.*焰.*秒/ }).waitFor();
  await p.keyboard.down("d");
  await hint.filter({ hasText: "回到施法點" }).waitFor();
  await p.keyboard.up("d");
  assert.equal(await next.count(), 0);
  await p.keyboard.down("a");
  await hint.filter({ hasText: /森.*焰.*秒/ }).waitFor();
  await p.keyboard.up("a");
  assert.equal(await next.innerText(), "焰");
  assert.equal(
    await next.evaluate((el) => el.style.getPropertyValue("--arc")),
    "100%",
  );
  await p.keyboard.press("1");
  await hint.filter({ hasText: "新發現" }).waitFor();
  assert.match(await hint.innerText(), /1\/6.*鳳凰花田/);
  console.log(await hint.innerText());
} finally {
  await browser.close();
}
