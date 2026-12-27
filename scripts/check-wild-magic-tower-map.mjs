import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(20000);
  await p.goto("http://localhost:5199/games/wild-magic/?seed=000123");
  await p.locator("#auto").tap();
  const open = async () => {
    await p.locator("#hint").tap();
    await p.locator("#towerMap summary").tap();
  };
  await open();
  const buttons = p.locator("#towerRoutes button");
  assert.equal(await buttons.count(), 5);
  assert(
    await p.locator("#book").evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  const clock = buttons.filter({ hasText: "時鐘塔" });
  assert.match(await clock.innerText(), /0\/2.*\d+ m/);
  await clock.tap();
  const preview = p.locator("#hint.guide").filter({ hasText: "等金光再按" });
  await preview.waitFor();
  const box = await preview.boundingBox();
  assert(box.x >= 0 && box.x + box.width <= 320);
  await preview.tap();
  assert.match(await p.innerText("#towerGuide"), /時鐘塔.*第 1 道/);
  const paused = await p.innerText("#status");
  await p.waitForTimeout(800);
  assert.equal(await p.innerText("#status"), paused);
  await p.locator("#bookHeader button").tap();
  await p
    .locator("#status")
    .filter({ hasText: /時鐘塔 · \d+ m/ })
    .waitFor();
  await p.locator("#tower:disabled").filter({ hasText: "時鐘塔" }).waitFor();
  await open();
  assert(await clock.isDisabled());
  assert.match(await clock.innerText(), /目前位置/);
  assert.match(await p.innerText("#towerGuide"), /金光/);
  console.log(await buttons.allInnerTexts());
} finally {
  await b.close();
}
