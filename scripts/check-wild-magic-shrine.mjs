import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 600 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(6000);
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
    { timeout: 20000 },
  );
  const radar = page.locator("#radar");
  const star = () => radar.click({ position: { x: 52, y: 82 } });
  const status = page.locator("#status"),
    hint = page.locator("#hint");
  await star();
  await status.filter({ hasText: /星壇 · [45] m/ }).waitFor();
  await page.keyboard.press("5");
  await hint.filter({ hasText: /森.*焰.*秒/ }).waitFor();
  await star();
  await page.locator("#quest").waitFor();
  console.log(await status.innerText(), await hint.innerText());
  assert.match(await hint.innerText(), /森.*焰.*秒/);
  await page.keyboard.press("1");
  await hint.filter({ hasText: /新發現.*鳳凰花田/ }).waitFor();
  console.log(await hint.innerText());
} finally {
  await browser.close();
}
