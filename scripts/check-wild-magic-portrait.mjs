import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(15000);
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const status = page.locator("#status");
  await status.filter({ hasText: "前往日壇" }).waitFor();
  // Tap the visible crystal, without using the radar or internal scene data.
  await page.touchscreen.tap(226, 166);
  await status.filter({ hasText: /日壇 · \d+ m/ }).waitFor();
  console.log(await status.innerText());
  await page.locator("#mission i:nth-of-type(3).lit").waitFor();
  await status.filter({ hasText: "抵達日壇" }).waitFor();
  console.log(await status.innerText());
} finally {
  await browser.close();
}
