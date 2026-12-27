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
    await tap("森");
    assert.match(await hint.innerText(), /秒/);
    const bounds = await hint.boundingBox();
    assert(bounds.x >= 0 && bounds.x + bounds.width <= 320);
    await hint.tap();
    await p.waitForTimeout(5500);
    await p.locator("#book button").tap();
    assert.match(await hint.innerText(), /秒/);
    await tap("焰");
    // The preview already names the flower field before the second spell.
    await hint.filter({ hasText: /1\/6.*新發現.*鳳凰花田/ }).waitFor();
    console.log(await hint.innerText());
    await tap("夢");
    await p.waitForFunction(() =>
      document.querySelector("#hint").innerText.includes("時間到了"),
    );
    console.log(await hint.innerText());
    let total = 1;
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
  } finally {
    await b.close();
  }
})();
