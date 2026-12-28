import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  page.setDefaultTimeout(16000);
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const k = page.keyboard;
  await page.locator("#auto").filter({ hasText: "接手探索" }).waitFor();
  for (let i = 1; i <= 6; i++) {
    await k.press("e");
    await page.waitForFunction(
      (n) => document.querySelectorAll("#mission .lit").length === n,
      i,
    );
    if (i % 2 === 0) {
      await page.locator("#catch.ready:enabled").waitFor();
      await k.press("Space");
      console.log(await page.innerText("#catch"));
    }
  }
  const activate = async (selector) => {
    await page.locator(selector).focus();
    await k.press("Enter");
  };
  await activate("#weather");
  assert.equal(await page.inputValue("#worldCode"), "000123");
  assert(
    await page.locator("#lastTour").isVisible(),
    "Missing score before world change",
  );
  assert.match(await page.innerText("#replayStars"), /3\/3.*000123/);
  await activate("#inviteStars");
  assert.match(
    await page.inputValue("#shareLink"),
    /seed=000123&challenge=stars$/,
  );
  await k.press("Escape");
  await page.waitForTimeout(2600);
  assert.equal(await page.locator("#mission .lit").count(), 6);
  await activate("#auto");
  await page.locator("#status").filter({ hasText: "第 2 輪" }).waitFor();
  console.log(
    "Shared the score, stayed in the valley and resumed automatic touring",
  );
} finally {
  await browser.close();
}
