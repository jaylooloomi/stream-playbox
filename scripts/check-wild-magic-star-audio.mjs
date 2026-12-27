import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    window.signals = [];
    const set = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (value, time) {
      if (value === 1280)
        signals.push({
          ready: document.querySelector("#catch").matches(".ready:enabled"),
          time,
        });
      return set.call(this, value, time);
    };
  });
  const url = new URL(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/",
  );
  url.search = "?seed=000123&challenge=stars";
  await page.goto(url.href);
  await page.click("#volume");
  for (let n = 1; n <= 3; n++) {
    await page.waitForFunction((n) => signals.length >= n, n, {
      timeout: 60000,
    });
    await page.waitForTimeout(280);
    await page.keyboard.press("Space");
    console.log(await page.innerText("#catch"));
  }
  await page.locator("#retryStars").filter({ hasText: "3/3" }).waitFor();
  const calls = await page.evaluate(() => signals);
  console.log(calls);
  assert.equal(calls.length, 3);
  assert(calls.every((c) => c.ready));
} finally {
  await browser.close();
}
