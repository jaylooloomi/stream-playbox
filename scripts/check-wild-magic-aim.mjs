import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 500 },
    reducedMotion: "reduce",
  });
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  await page.locator("#auto").filter({ hasText: "接手探索" }).click();
  await page.mouse.move(400, 270);
  await page.mouse.down();
  await page.mouse.move(400, 100, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  // At this fixed camera angle the left blue tower roof is above the horizon.
  await page.mouse.click(295, 180);
  await page.locator("#tower:disabled").waitFor({ timeout: 12000 });
  console.log(await page.locator("#tower").innerText());
  assert.match(await page.locator("#tower").innerText(), /塔.*0 \/ 2/);
} finally {
  await browser.close();
}
