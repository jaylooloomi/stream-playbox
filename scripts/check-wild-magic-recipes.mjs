import { chromium } from "playwright";
import assert from "node:assert/strict";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    });
    await p.goto(
      process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
    );
    const hint = p.locator("#hint"),
      tap = async (x) =>
        p.locator("#spells button").getByText(x, { exact: true }).tap();
    await hint.tap();
    const starters = p
      .locator("#entries")
      .getByRole("button", { name: /施放/ });
    assert.equal(await starters.count(), 6);
    await starters.filter({ hasText: "森 →" }).tap();
    assert(await p.locator("#book").isHidden());
    await hint.filter({ hasText: /森.*焰.*秒/ }).waitFor({ timeout: 3000 });
    const next = p.locator("#spells .followUp");
    assert.equal(await next.innerText(), "焰");
    const arc = () =>
      next.evaluate((el) => parseFloat(el.style.getPropertyValue("--arc")));
    const start = await arc();
    await p.waitForFunction(
      (n) =>
        parseFloat(
          document
            .querySelector("#spells .followUp")
            .style.getPropertyValue("--arc"),
        ) < n,
      start,
    );
    const bounds = await hint.boundingBox();
    assert(bounds.x >= 0 && bounds.x + bounds.width <= 320);
    await hint.tap();
    assert.equal(await starters.count(), 0);
    const paused = await arc();
    await p.waitForTimeout(5500);
    assert.equal(await arc(), paused);
    await p.locator("#bookHeader button").tap();
    assert.match(await hint.innerText(), /秒/);
    await tap("焰");
    // The preview already names the flower field before the second spell.
    await hint.filter({ hasText: /1\/6.*新發現.*鳳凰花田/ }).waitFor();
    assert.equal(await next.count(), 0);
    console.log(await hint.innerText());
    await tap("夢");
    await hint.filter({ hasText: "將取代鳳凰花田" }).waitFor({ timeout: 3000 });
    const warning = await hint.boundingBox();
    assert(warning.x >= 0 && warning.x + warning.width <= 320);
    assert(
      warning.y + warning.height <=
        (await p.locator("#spells").boundingBox()).y,
    );
    await p.waitForFunction(() =>
      document.querySelector("#hint").innerText.includes("時間到了"),
    );
    console.log(await hint.innerText());
    let total = 1;
    assert.equal(await next.count(), 0);
    for (const pair of ["星泉", "夢日", "泉星", "焰森", "日夢"]) {
      for (const x of pair) await tap(x);
      await p.waitForFunction(
        (n) => document.querySelector("#hint").textContent.includes(n + "/6"),
        ++total,
      );
      console.log(await hint.innerText());
    }
    await p.reload();
    await hint.tap();
    console.log(await p.locator("#entries").innerText());
    assert.equal(await p.locator("#entries div").count(), 6);
    assert(!(await p.locator("#entries").innerText()).includes("尚未"));
    const book = p.locator("#book");
    await p.setViewportSize({ width: 568, height: 320 });
    assert(await book.evaluate((el) => el.scrollHeight <= el.clientHeight));
    await p.setViewportSize({ width: 320, height: 480 });
    await book.evaluate((el) => (el.scrollTop = el.scrollHeight));
    const close = book.getByRole("button", { name: "返回谷地" });
    assert(
      await close.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return (
          document.elementFromPoint(
            rect.x + rect.width / 2,
            rect.y + rect.height / 2,
          ) === el
        );
      }),
    );
    await close.tap();
    await hint.tap();
    assert.equal(await book.evaluate((el) => el.scrollTop), 0);
    await starters.filter({ hasText: "冰晶湖" }).tap();
    await hint.filter({ hasText: /星.*泉.*秒/ }).waitFor({ timeout: 3000 });
    await tap("泉");
    await hint.filter({ hasText: /6\/6.*冰晶湖/ }).waitFor();
    await hint.tap();
    assert.match(await p.locator("#entries").innerText(), /冰晶湖.*目前位置/);
    assert.equal(await starters.count(), 5);
    await p.locator("#bookHeader button").tap();
    await tap("森");
    await tap("焰");
    await hint.filter({ hasText: "鳳凰花田" }).waitFor();
    await hint.tap();
    await p.getByRole("button", { name: /撤回.*鳳凰花田/ }).tap();
    await hint.filter({ hasText: "已復原地景" }).waitFor();
    await hint.tap();
    assert.match(await p.locator("#entries").innerText(), /冰晶湖.*目前位置/);
    assert(await p.locator("#undoHabitat").isHidden());
    await p.getByRole("button", { name: /重做.*鳳凰花田/ }).tap();
    await hint.filter({ hasText: "已重做地景" }).waitFor();
    await hint.tap();
    assert.match(await p.locator("#entries").innerText(), /鳳凰花田.*目前位置/);
    assert(await p.locator("#redoHabitat").isHidden());
    assert(await p.locator("#undoHabitat").isVisible());
  } finally {
    await b.close();
  }
})();
