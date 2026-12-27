import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(60000);
  const url = new URL(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/",
  );
  url.search = "?seed=000123&challenge=stars";
  await page.goto(url.href);
  const cue = page.locator("#catch");
  await cue.filter({ hasText: "已出框" }).waitFor();
  assert(!/點這裡|現在接/.test(await cue.innerText()));
  await cue.filter({ hasText: "飛過金框" }).waitFor({ timeout: 120000 });
  const retry = page.locator("#retryStars");
  await retry.filter({ hasText: "再試一次接星" }).waitFor();
  assert.equal(
    await page.locator("#lastTour").evaluate((el) => el.hidden),
    true,
  );
  await retry.tap();
  await page.locator("#status").filter({ hasText: "第 2 壇" }).waitFor();
  assert.equal(await page.inputValue("#worldCode"), "000123");
  console.log("No-input challenge retried without recording a score");
  for (const [message, tap] of [
    ["第 4 壇再接", false],
    ["太早了", true],
  ]) {
    if (tap) await page.locator("#catch:enabled").tap();
    await cue.filter({ hasText: message }).waitFor();
    if (tap) assert.match(await cue.innerText(), /再等 [\d.]+ 秒/);
    assert(await cue.isDisabled());
    const gap = await cue.locator("i").evaluate((track) => {
      const stripe = getComputedStyle(track, "::before");
      const zone = getComputedStyle(track, "::after");
      const star = getComputedStyle(track.querySelector("b"));
      if (stripe.content === "none") return null;
      return Math.abs(
        parseFloat(stripe.width) -
          (parseFloat(zone.left) - parseFloat(star.left)),
      );
    });
    if (tap) assert(gap !== null && gap < 1);
    else assert.equal(gap, null);
    const star = await cue.locator("b").boundingBox();
    assert(star && star.x >= 0 && star.x + star.width <= 320);
    console.log(await cue.innerText());
  }
  await page.locator("#catch.ready:enabled").tap();
  assert.equal(await cue.getAttribute("data-outcome"), "caught");
  await page.locator("#retryStars").filter({ hasText: "1/3" }).waitFor();
  console.log("Recovered after a timeout and an early tap");
  await page.locator("#weather").tap();
  const recap = page.locator("#starRecap > span");
  assert.equal(await recap.count(), 3);
  assert.match(await recap.nth(0).innerText(), /第 2 壇\s*未出手/);
  assert.match(await recap.nth(1).innerText(), /第 4 壇\s*早 .*秒/);
  assert.match(await recap.nth(2).innerText(), /第 6 壇\s*✦ 接住/);
  assert(
    await page
      .locator("#world")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  console.log(await recap.allInnerTexts());
} finally {
  await browser.close();
}
