import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext();
  const url =
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123";
  const pages = await Promise.all([context.newPage(), context.newPage()]);
  await Promise.all(
    pages.map(async (p) => {
      p.on("pageerror", (e) => console.error(e.message));
      await p.goto(url);
      await p.locator("#spells button").first().waitFor({ timeout: 5000 });
    }),
  );
  for (const [i, p] of pages.entries()) {
    await p.bringToFront();
    for (const spell of ["森焰", "星泉"][i])
      await p
        .locator("#spells button")
        .getByText(spell, { exact: true })
        .click();
    await p
      .locator("#hint")
      .filter({ hasText: ["鳳凰花田", "冰晶湖"][i] })
      .waitFor({ timeout: 4000 });
  }
  const first = pages[0];
  await first.bringToFront();
  for (const reload of [false, true]) {
    if (reload) await first.reload();
    await first.locator("#hint").click();
    const entries = await first.locator("#entries").innerText();
    assert.match(entries, /鳳凰花田/);
    assert.match(entries, /冰晶湖/);
    await first.locator("#bookHeader button").click();
  }
  console.log("Both discoveries survived independent tabs and reload");
} finally {
  await browser.close();
}
