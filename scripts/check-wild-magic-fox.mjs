import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const quest = page.locator("#quest");
  await quest.filter({ hasText: "追星狐" }).tap();
  const spell = page.locator("#spells button.bond");
  await spell.waitFor();
  assert(
    (await quest.innerText()).includes("「" + (await spell.innerText()) + "」"),
  );
  await spell.tap();
  await quest.filter({ hasText: "星狐同行" }).waitFor();
  await page.locator("#tower").tap();
  await page.locator("#tower:disabled").waitFor();
  assert.match(await quest.innerText(), /星狐同行/);
  console.log(
    await quest.innerText(),
    await page.locator("#tower").innerText(),
  );
  await page.locator("#next").tap();
  await quest.waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
