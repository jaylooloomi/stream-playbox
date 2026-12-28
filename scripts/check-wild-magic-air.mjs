import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 960, height: 640 },
    reducedMotion: "reduce",
  });
  await p.addInitScript(() => {
    const api = AudioContext.prototype,
      create = api.createStereoPanner;
    api.createStereoPanner = function () {
      const node = create.call(this);
      window.windPan ??= node.pan;
      return node;
    };
  });
  await p.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=084502",
  );
  if (!process.argv[2])
    await p.evaluate(async () => {
      await import("/scripts/check-wild-magic-audio.js");
    });
  await p.click("#auto");
  await p.click("#volume");
  await p.waitForFunction(() => Math.abs(window.windPan?.value) > 0.08, null, {
    timeout: 5000,
  });
  const before = await p.evaluate(() => windPan.value);
  await p.mouse.move(250, 310);
  await p.mouse.down();
  await p.mouse.move(250 + Math.PI / 0.008, 310, { steps: 8 });
  await p.mouse.up();
  await p.waitForFunction((n) => windPan.value * n < -0.006, before, {
    timeout: 4000,
  });
  const after = await p.evaluate(() => windPan.value);
  assert(before * after < 0);
  await p.click("#tower");
  await p.locator("#tower:disabled").waitFor({ timeout: 20000 });
  await p.waitForFunction(() => Math.abs(windPan.value) < 0.001, null, {
    timeout: 4000,
  });
  console.log({ before, after, inside: await p.evaluate(() => windPan.value) });
} finally {
  await b.close();
}
