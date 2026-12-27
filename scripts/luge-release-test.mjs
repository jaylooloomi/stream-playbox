import { build, preview } from "vite";
import { checkStartupFailure } from "./luge-startup-check.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = "/vtuber-playbox/";
await build({ base, logLevel: "warn" });
const server = await preview({
  base,
  preview: { host: "127.0.0.1", port: 5918 },
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  const errors = [],
    audio = new Set();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
    if (r.url().endsWith(".mp3") && r.ok())
      audio.add(new URL(r.url()).pathname);
  });
  const root = server.resolvedUrls.local[0];
  await page.goto(root);
  const route = await page
    .locator('a[href*="games/luge/"]')
    .first()
    .getAttribute("href", { timeout: 6000 });
  const game = new URL(route, root);
  assert.equal(game.pathname, base + "games/luge/");
  await checkStartupFailure(game.href + "?v=3&course=13042", root);
  await page.addInitScript(() => {
    let next, now;
    window.requestAnimationFrame = (fn) => {
      next = fn;
    };
    window.finish = () => {
      now ??= performance.now() + 200;
      document.querySelector("#rate").click();
      document.querySelector("#rate").click();
      for (let i = 0; i < 350 && document.querySelector("article").hidden; i++)
        next((now += 150));
    };
  });
  const cases = [
    [
      "?course=13042",
      ["1　紅隊37.676 秒", "2　藍隊+0.519 秒", "3　黃隊+0.588 秒"],
    ],
    [
      "?v=2&course=13042",
      ["1　紅隊38.728 秒", "2　黃隊+0.468 秒", "3　藍隊+0.554 秒"],
    ],
    [
      "?v=3&course=13042",
      ["1　紅隊39.357 秒", "2　藍隊+0.090 秒", "3　黃隊+0.333 秒"],
    ],
  ];
  for (const [query, expected] of cases) {
    await page.goto(game.href + query);
    await page.waitForSelector("canvas", { timeout: 5000 });
    if (query.includes("v=3")) {
      await Promise.all([
        ...["C", "F"].map((key) =>
          page.waitForResponse(
            (r) =>
              r.ok() &&
              new URL(r.url()).pathname === base + "luge/audio/" + key + ".mp3",
            { timeout: 10000 },
          ),
        ),
        page.evaluate(() => document.querySelector("#sound").click()),
      ]);
    }
    await page.evaluate(() => finish());
    const times = await page.locator("article div").allTextContents();
    console.log(query, times);
    assert.deepEqual(times, expected);
  }
  page.once("dialog", dialog => dialog.accept());
  await page.evaluate(() => document.querySelector("#quality").click());
  await page.waitForURL(game.href + "?v=3&course=13042&quality=fast");
  await page.waitForSelector("canvas");
  assert.equal(await page.evaluate(() =>
    document.querySelector("canvas").getContext("webgl2").getContextAttributes().antialias
  ), false);
  await page.evaluate(() => finish());
  assert.deepEqual(await page.locator("article div").allTextContents(), cases[2][1]);
  console.log("Performance mode reproduced v3 results");
  assert.equal(await page.locator("article output").count(), 0);
  await page.goto(game.href + "?v=3&course=13042&bench=1");
  await page.waitForSelector("canvas");
  await page.evaluate(() => finish());
  assert.deepEqual(await page.locator("article div").allTextContents(), cases[2][1]);
  // The synthetic clock advances by exactly 150 ms for each rendered frame.
  assert.equal(await page.locator("article output").innerText(),
    "6.7 FPS · P95 150.0 ms · 停頓 0");
  console.log([...audio], errors);
  assert.deepEqual(errors, []);
  assert.equal(audio.size, 2);
} finally {
  await browser?.close();
  server.httpServer.close();
}
