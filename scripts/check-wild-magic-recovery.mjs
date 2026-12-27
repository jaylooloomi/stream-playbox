import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const dialog = page.locator("#recovery");
  const cue = page.locator("#catch:enabled");
  await cue.waitFor({ timeout: 60000 });
  async function lose() {
    await page.evaluate(() => {
      const gl = document
        .querySelector("body>canvas:not(#radar)")
        .getContext("webgl2");
      window.loss = gl.getExtension("WEBGL_lose_context");
      window.loss.loseContext();
    });
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    assert(await dialog.isVisible());
  }
  async function restore() {
    await page.evaluate(() => window.loss.restoreContext());
    await dialog.waitFor({ state: "hidden" });
  }
  await lose();
  const frozen = await cue.getAttribute("style");
  await page.keyboard.press("1");
  await page.waitForTimeout(1500);
  assert.equal(await cue.getAttribute("style"), frozen);
  await restore();
  await page.waitForFunction(
    (style) => document.querySelector("#catch").getAttribute("style") !== style,
    frozen,
  );
  await page.locator("#weather").click();
  assert.equal(await page.inputValue("#worldCode"), "000123");
  await lose();
  await restore();
  assert(await page.locator("#world").isVisible());
  if (process.env.RECOVERY_SCREENSHOT)
    await page.screenshot({ path: process.env.RECOVERY_SCREENSHOT });
  await page.locator("#worldHeader button").click();
  await page.locator("#next").click();
  await page.locator("#hide").click();
  await lose();
  await page.locator("#reloadWorld").click({ timeout: 20000 });
  await page.waitForURL(/seed=084502.*clean=1/);
  await page.locator("body.clean > canvas:not(#radar)").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Star timing, menu state and current-world clean reload verified",
  );
} finally {
  await browser.close();
}
