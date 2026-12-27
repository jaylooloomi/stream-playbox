import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const b = await chromium.launch({ channel: "chrome" });
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(10000);
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  await page.locator("#status").filter({ hasText: "祭壇" }).waitFor();
  async function capture(trigger) {
    const before = await page
      .locator("body > canvas:not(#radar)")
      .evaluate((el) => [el.width, el.height]);
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      trigger(),
    ]);
    assert.match(file.suggestedFilename(), /^wild-magic-000123-\d+\.png$/);
    const data = await readFile(await file.path());
    const stats = await page.evaluate(
      async (source) => {
        const img = new Image();
        img.src = source;
        await img.decode();
        const game = document.querySelector("body > canvas:not(#radar)");
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
        return {
          size: [img.width, img.height],
          buffer: [game.width, game.height],
          colors: new Set(new Uint32Array(pixels.buffer)).size,
        };
      },
      "data:image/png;base64," + data.toString("base64"),
    );
    console.log(file.suggestedFilename(), stats);
    assert.deepEqual(stats.buffer, before);
    assert.deepEqual(stats.size, [887, 1920]);
    assert(stats.colors > 100);
    return data;
  }
  await page.locator("#weather").tap();
  await page.locator("#worldCode").fill("999999");
  const photo = page.locator("#photo");
  const first = await capture(() => photo.tap());
  if (process.env.PHOTO_SHOT) await writeFile(process.env.PHOTO_SHOT, first);
  const repeat = await capture(() => photo.tap());
  assert(first.equals(repeat));
  assert(await page.locator("#world").isVisible());
  await page.locator("#worldHeader button").tap();
  await page.keyboard.press("h");
  await capture(() => page.keyboard.press("p"));
  assert(await page.locator("body.clean").count());
  await page.keyboard.press("h");
  assert.match(await page.innerText("#auto"), /接手探索/);
} finally {
  await b.close();
}
