import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(45000);
  const url = new URL(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/",
  );
  url.search = "?seed=084502";
  await page.goto(url.href);
  await page.locator("#auto").tap();
  const weather = page.locator("#weather");
  const seen = new Set();
  for (let i = 1; i <= 3; i++) {
    if (i > 1) {
      await weather.filter({ hasText: /秒後/ }).waitFor();
      console.log(await weather.innerText());
    }
    await weather.filter({ hasText: /＋/ }).waitFor();
    const spell = (await weather.innerText()).split("＋")[1].trim()[0];
    await page
      .locator("#spells button")
      .getByText(spell, { exact: true })
      .tap();
    await weather.filter({ hasText: i + "/3" }).waitFor();
    seen.add(spell);
    console.log(await weather.innerText());
  }
  assert.equal(seen.size, 3);
  await page.locator("#next").tap();
  await page.reload();
  await weather.tap();
  const entries = await page.locator("#weatherList").innerText();
  for (const name of ["雨後虹橋", "冰焰花火", "春風蝶舞"])
    assert(entries.includes(name));
  await page.locator("#worldHeader button").tap();
  await page.locator("#tower").tap();
  await page.locator("#tower:disabled").waitFor();
  assert.match(await weather.innerText(), /戶外施法/);
} finally {
  await browser.close();
}
