import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(35000);
  await p.goto("http://localhost:5199/games/wild-magic/?seed=000123");
  const tower = p.locator("#tower"),
    hint = p.locator("#hint");
  const map = async () => {
    await hint.tap();
    await p.locator("#towerMap summary").tap();
    assert(
      await p
        .locator("#book")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
  };
  await tower.tap();
  await hint.filter({ hasText: "倒著施放" }).waitFor();
  const original = await hint.innerText();
  const spells = [...original].filter((x) => "焰泉日星森夢".includes(x));
  const cast = async (i) =>
    p.locator("#spells button").getByText(spells[i], { exact: true }).tap();
  await cast(1);
  await tower.filter({ hasText: "1 / 2" }).waitFor();
  await map();
  const routes = p.locator("#towerRoutes button").filter({ hasText: "鏡湖塔" });
  assert.equal(await routes.count(), 2);
  console.log(await routes.allInnerTexts());
  await routes.filter({ hasText: "反轉順序" }).tap();
  await tower.filter({ hasText: "鏡湖塔　0 / 2" }).waitFor();
  assert.notEqual(await hint.innerText(), original);
  await map();
  console.log(await routes.allInnerTexts());
  await routes.filter({ hasText: "續解第二道" }).tap();
  await hint.filter({ hasText: "第二道 · 按箭頭左邊" }).waitFor();
  await tower.filter({ hasText: "鏡湖塔　1 / 2" }).waitFor();
  assert.equal(await hint.innerText(), original);
  await cast(0);
  await tower.filter({ hasText: "封印解除" }).waitFor();
  await hint.filter({ hasText: "鏡湖塔已亮 · 再亮 2 座迎星夜" }).waitFor();
  assert(await hint.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await map();
  assert.equal(await routes.count(), 1);
  assert.match(await routes.innerText(), /鏡湖塔 2.*1\/2/);
  console.log(await routes.innerText());
} finally {
  await b.close();
}
