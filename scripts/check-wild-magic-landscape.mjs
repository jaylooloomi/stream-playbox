import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 479, height: 320 },
    hasTouch: true,
    isMobile: true,
  });
  const url = "http://localhost:5199/games/wild-magic/?seed=000123";
  async function inspect(cue) {
    for (const width of [479, 400, 430, 480]) {
      await page.setViewportSize({ width, height: 320 });
      const blocked = await page.evaluate((cue) => {
        const failures = [];
        const rect = (el) => el.getBoundingClientRect();
        const panel = rect(document.querySelector(cue));
        if (
          panel.top < innerHeight * 0.62 ||
          panel.bottom > rect(document.querySelector("#spells")).top
        )
          failures.push("action area");
        for (const el of document.querySelectorAll(
          cue + ", #auto, #next, #spells button, #radar, #quest:not([hidden])",
        )) {
          const r = rect(el);
          if (
            r.left < 0 ||
            r.right > innerWidth ||
            r.bottom > innerHeight ||
            !el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            )
          )
            failures.push(el.id || el.innerText);
        }
        return failures;
      }, cue);
      assert.deepEqual(
        blocked,
        [],
        cue + " " + width + " " + blocked.join(","),
      );
    }
  }
  await page.goto(url);
  for (const k of ["5", "1", "4"]) await page.keyboard.press(k);
  await page.locator("#hint").filter({ hasText: "將取代" }).waitFor();
  await inspect("#hint");
  await page.goto(url + "&challenge=stars");
  await page.locator("#catch:enabled").waitFor();
  await inspect("#catch");
  console.log("Landscape controls reachable at 400, 430, 479 and 480 px");
} finally {
  await browser.close();
}
