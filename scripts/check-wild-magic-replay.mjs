import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const ready = page.locator("#catch.ready:not([disabled])");
  const retry = page.locator("#retryStars");
  for (let i = 0; i < 3; i++) {
    await ready.tap({ timeout: 60000 });
    console.log(await page.locator("#catch").innerText());
  }
  await retry.waitFor({ timeout: 20000 });
  await page.waitForFunction(
    () => !document.body.style.getPropertyValue("--mist"),
  );
  assert.match(await retry.innerText(), /3\/3/);
  assert(await retry.isVisible());
  await retry.tap();
  await page.locator("#weather").tap();
  assert.equal(await page.inputValue("#worldCode"), "000123");
  await page.locator("#worldHeader button").tap();
  await page.locator("#next").tap();
  await page.locator("#weather").tap();
  assert.equal(await page.inputValue("#worldCode"), "084502");
  await page.locator("#inviteStars").tap();
  assert.match(await page.locator("#inviteNote").innerText(), /3\/3/);
  assert.equal(await page.locator("#inviteCode").innerText(), "000123");
  assert.match(await page.inputValue("#shareLink"), /\?seed=000123$/);
  await page.locator("#invite summary").tap();
  await page.waitForFunction(() =>
    document.querySelector("#shareLink").value.endsWith("?seed=084502"),
  );
  assert.equal(await page.inputValue("#worldCode"), "084502");
  await page.locator("#replayStars").tap();
  await page.locator("#weather").tap();
  assert.equal(await page.inputValue("#worldCode"), "000123");
  assert.deepEqual(errors, []);
  console.log("Immediate and menu retries restored the completed seed");
} finally {
  await browser.close();
}
