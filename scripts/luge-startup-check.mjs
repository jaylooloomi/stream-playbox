import assert from "node:assert/strict";
import { chromium } from "playwright";

export async function checkStartupFailure(url, lobby) {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--disable-webgl"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 568 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(url);
    const retry = page.locator("#startup button");
    const exit = page.locator("#startup a");
    for (let attempt = 0; attempt < 2; attempt++) {
      await retry.waitFor({ timeout: 10000 });
      assert.match(await page.locator("#startup p").innerText(), /WebGL 2/);
      assert(await page.locator("#pause").isHidden());
      assert.equal(await exit.isVisible(), Boolean(lobby));
      assert.equal(page.url(), url);
      if (!attempt) await Promise.all([page.waitForEvent("load"), retry.click()]);
    }
    if (lobby) {
      await exit.click();
      await page.waitForURL(lobby, { timeout: 5000 });
    }
    assert.deepEqual(errors, []);
    console.log("WebGL disabled: warning, retry and navigation OK");
  } finally {
    await browser.close();
  }
}
