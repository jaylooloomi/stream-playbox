import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(12000);
  await page.route("**/games/wild-magic/main.js*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        "\nwindow.cameraState=()=>({angle,tilt,zoom,auto});",
    });
  });
  await page.goto("http://localhost:5199/games/wild-magic/?seed=000123");
  await page.waitForFunction(() => window.cameraState);
  const read = () => page.evaluate(() => cameraState());
  const k = page.keyboard;
  const initial = await read();
  for (const key of ["ArrowUp", "ArrowRight", "Shift", "Equal"])
    await k.down(key);
  await page.waitForFunction(() => cameraState().zoom < 8);
  for (const key of ["Shift", "Equal", "ArrowRight", "ArrowUp"])
    await k.up(key);
  const moved = await read();
  assert(
    moved.tilt > initial.tilt && moved.angle < initial.angle && moved.auto,
  );
  await page.waitForTimeout(350);
  assert.deepEqual(await read(), moved);
  await page.locator("#weather").focus();
  await k.press("Enter");
  await page.locator("#world").waitFor();
  await k.press("e");
  await k.press("2");
  await k.press("Escape");
  await page.waitForTimeout(250);
  assert.deepEqual(await read(), moved);
  for (let i = 0; i < 2; i++) {
    await k.press("e");
    await page
      .locator("#status")
      .filter({ hasText: /壇 · .* m/ })
      .waitFor();
    await page
      .locator("#status")
      .filter({ hasText: /抵達.*壇/ })
      .waitFor();
    console.log(await page.innerText("#status"));
  }
  assert(!(await read()).auto);
} finally {
  await browser.close();
}
