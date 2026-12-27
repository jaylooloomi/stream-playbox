import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    reducedMotion: "reduce",
  });
  await page.addInitScript(() => {
    window.calls = [];
    let fox = false;
    const schedule = AudioParam.prototype.setValueAtTime,
      create = AudioContext.prototype.createStereoPanner;
    AudioParam.prototype.setValueAtTime = function (value, ...args) {
      fox = value === 1070;
      return schedule.call(this, value, ...args);
    };
    AudioContext.prototype.createStereoPanner = function () {
      const node = create.call(this);
      if (fox)
        queueMicrotask(() =>
          calls.push({ pan: node.pan.value, time: this.currentTime }),
        );
      return node;
    };
  });
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  await page.click("#volume");
  await page.waitForFunction(() => calls.length === 1);
  await page.click("#auto");
  await page.click("#hint");
  await page.waitForTimeout(750);
  await page.click("#bookHeader button");
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => calls.length), 1);
  await page.mouse.move(250, 300);
  await page.mouse.down();
  await page.mouse.move(643, 300, { steps: 5 });
  await page.mouse.up();
  await page.waitForFunction(() => calls.length >= 2, null, { timeout: 10000 });
  const [a, b] = await page.evaluate(() => calls);
  console.log(a, b);
  assert(b.time - a.time > 3.2);
  assert(Math.abs(b.pan - a.pan) > 0.1);
  await page.click("#quest");
  await page.locator("#spells button.bond").waitFor({ timeout: 16000 });
  const count = await page.evaluate(() => calls.length);
  await page.click("#spells button.bond");
  await page.waitForTimeout(4100);
  assert.equal(await page.evaluate(() => calls.length), count);
  assert.match(await page.innerText("#quest"), /同行/);
} finally {
  await browser.close();
}
