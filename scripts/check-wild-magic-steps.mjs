import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  await page.addInitScript(() => {
    window.contacts = [];
    const create = AudioContext.prototype.createStereoPanner;
    AudioContext.prototype.createStereoPanner = function () {
      const node = create.call(this);
      queueMicrotask(() => {
        const pan = node.pan.value;
        if (Math.abs(Math.abs(pan) - 0.09) < 1e-5)
          window.contacts.push(Math.sign(pan));
      });
      return node;
    };
  });
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  await page.click("#volume");
  await page.waitForFunction(() => window.contacts.length >= 16, null, {
    timeout: 15000,
  });
  await page.click("#auto");
  await page.waitForTimeout(300);
  const steps = await page.evaluate(() => window.contacts);
  assert.equal(steps.length % 2, 0);
  assert(steps.every((side, i) => side === steps[0] * (i % 4 < 2 ? 1 : -1)));
  await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => window.contacts.length), steps.length);
  console.log("Alternating contacts before stop", steps.length / 2);
  await page.keyboard.down("w");
  await page.waitForFunction(
    (n) => window.contacts.length >= n + 8,
    steps.length,
    { timeout: 10000 },
  );
  await page.keyboard.up("w");
  console.log("Footsteps resumed on keyboard movement");
} finally {
  await browser.close();
}
