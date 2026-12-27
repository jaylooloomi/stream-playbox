import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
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
  await quest.filter({ hasText: "追星狐" }).waitFor();
  await page.locator("#auto").tap();
  const first = (await quest.innerText())[0];
  assert("↑↗→↘↓↙←↖".includes(first));
  assert.match(await quest.getAttribute("aria-label"), /星狐在.*方/);
  const radar = await page.locator("#radar").boundingBox();
  const box = await quest.boundingBox();
  assert(box.x + box.width <= radar.x);
  await page.mouse.move(45, 300);
  await page.mouse.down();
  await page.mouse.move(275, 300, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(
    (old) => document.querySelector("#quest").innerText[0] !== old,
    first,
  );
  console.log("Muted fox bearing", first, await quest.innerText());
  await quest.tap();
  const spell = page.locator("#spells button.bond");
  await spell.waitFor();
  assert.equal(await quest.getAttribute("aria-label"), null);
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
