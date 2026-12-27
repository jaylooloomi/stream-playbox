import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const auto = page.locator("#auto");
  await auto.filter({ hasText: "接手探索" }).waitFor();
  const frames = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(true)),
          ),
        ),
    );
  await page.mouse.move(400, 400);
  await page.mouse.down();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.mouse.up();
  await frames();
  assert.match(
    await auto.innerText(),
    /接手探索/,
    "stale release took over the tour",
  );
  await page.mouse.click(400, 400);
  await frames();
  assert.match(await auto.innerText(), /自動巡遊/);
  await auto.click();
  const cue = page.locator("#catch:enabled");
  await cue.waitFor({ timeout: 60000 });
  const visible = (hidden) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: hidden,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      return document
        .querySelector("#catch")
        .style.getPropertyValue("--progress");
    }, hidden);
  const before = await visible(true);
  assert(before);
  await page.waitForTimeout(1200);
  assert.equal(await visible(false), before, "hidden tab advanced star timing");
  await frames();
  assert.notEqual(await visible(false), before);
  assert.deepEqual(errors, []);
  console.log(
    "Cancelled interrupted tap, accepted a fresh tap and preserved star timing",
  );
} finally {
  await browser.close();
}
