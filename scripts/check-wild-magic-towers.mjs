import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err));
  if (!process.argv[2]) {
    await page.route("**/games/wild-magic/main.js*", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()) + "\nwindow.hasCrown=()=>crown.visible;",
      });
    });
  }
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const tower = page.locator("#tower"),
    hint = page.locator("#hint");
  const spells = [..."焰泉日星森夢"];
  const kinds = new Set();
  for (let n = 1; n <= 10; n++) {
    await tower.tap();
    await page.waitForFunction(() => document.querySelector("#tower").disabled);
    const title = await tower.innerText();
    console.log(n, title);
    kinds.add(title.slice(0, 2));
    await hint.tap();
    const guide = page.locator("#towerGuide");
    await guide.waitFor();
    assert(
      (await guide.innerText()).startsWith(title.slice(0, 3) + " · 第 1 道"),
    );
    assert(
      await guide.evaluate(
        (el) =>
          el.getBoundingClientRect().bottom < innerHeight &&
          el.scrollWidth <= el.clientWidth,
      ),
    );
    await page.locator("#bookHeader button").tap();
    const memory = [];
    let retry = title.startsWith("時鐘") || title.startsWith("回音");
    for (let step = 0; step < 2; step++) {
      let answer;
      const start = Date.now();
      while (!answer && Date.now() - start < 16500) {
        const clue = await hint.innerText();
        const letters = [...clue].filter((x) => spells.includes(x));
        if (clue.startsWith("記住順序"))
          memory[clue.includes("1") ? 0 : 1] = letters[0];
        if (clue.startsWith("照剛才")) answer = memory[step];
        if (clue.startsWith("倒著")) answer = letters[1 - step];
        if (clue.startsWith("缺少"))
          answer = spells.find((x) => !letters.includes(x));
        if (clue.includes("的搭檔"))
          answer = spells[spells.indexOf(letters.at(-1)) ^ 1];
        if (clue.includes("現在施放")) answer = letters[0];
        if (answer && retry) {
          const wrong = spells.find((x) => x !== answer);
          await page
            .locator("#spells button")
            .getByText(wrong, { exact: true })
            .tap();
          const feedback = title.startsWith("時鐘") ? "法術不符" : "順序有誤";
          await hint.filter({ hasText: feedback }).waitFor({ timeout: 2500 });
          console.log(await hint.innerText());
          memory.length = 0;
          retry = false;
          answer = undefined;
        }
        if (!answer) await page.waitForTimeout(80);
      }
      assert(answer, await hint.innerText());
      await page
        .locator("#spells button")
        .getByText(answer, { exact: true })
        .tap();
      await page.waitForFunction((s) => {
        const b = document.querySelector("#tower");
        return s ? !b.disabled : b.textContent.includes("1 / 2");
      }, step);
    }
    console.log(await tower.innerText());
    if (!process.argv[2])
      assert.equal(await page.evaluate(() => window.hasCrown()), n === 10);
    assert.deepEqual(errors, []);
  }
  assert.equal(kinds.size, 5);
  assert.match(await tower.innerText(), /十塔全亮/);
  if (process.env.CROWN_SHOT)
    await page.screenshot({ path: process.env.CROWN_SHOT });
  await page.locator("#auto").tap();
  await page.waitForFunction(() =>
    document.querySelector("#auto").textContent.includes("接手"),
  );
  await page.waitForFunction(
    () => document.querySelector("#status").textContent.includes("第 2 輪"),
    null,
    { timeout: 120000 },
  );
  console.log("Resumed tour and reached round 2");
  if (!process.argv[2])
    assert.equal(await page.evaluate(() => window.hasCrown()), false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
