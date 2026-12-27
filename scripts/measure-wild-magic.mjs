import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const seconds = Number(process.argv[2] ?? 3600);
const width = Number(process.argv[3] ?? 1920);
assert(
  Number.isFinite(seconds) &&
    seconds >= 10 &&
    Number.isInteger(width) &&
    width >= 320,
);
const server = await preview({
  configFile: false,
  base: process.env.VITE_BASE_PATH || "/",
  preview: { host: "127.0.0.1", port: 5298, open: false },
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({
    viewport: { width, height: Math.round((width * 9) / 16) },
  });
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) failures.push(r.url());
  });
  await page.route("**/favicon.ico", (r) => r.fulfill({ status: 204 }));
  await page.goto(
    server.resolvedUrls.local[0] +
      "games/wild-magic/?seed=000123&clean=" +
      (process.argv.includes("--hud") ? "0" : "1"),
  );
  await page.waitForSelector("body>canvas:not(#radar)");
  await page.evaluate(() => {
    const canvas = document.querySelector("body>canvas:not(#radar)");
    const status = document.querySelector("#status");
    let hudWrites = 0;
    const observer = new MutationObserver((records) => {
      hudWrites += records.length;
    });
    for (const root of document.querySelectorAll("header, #actions, footer"))
      observer.observe(root, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
      });
    let last = performance.now(),
      previous = 1,
      swap = 0,
      swapFrame = 0,
      mistFrame = 0,
      intervals = [],
      rounds = [],
      mistStart = 0;
    const start = last;
    canvas.addEventListener("webglcontextlost", () => (window.lost = true));
    function frame() {
      const now = performance.now();
      const interval = now - last;
      intervals.push(interval);
      last = now;
      const round = Number(status.textContent.match(/\d+/)?.[0]);
      if (round > previous) {
        swapFrame = Math.max(swapFrame, interval);
        rounds.push(round);
        previous = round;
      }
      if (document.body.style.getPropertyValue("--mist")) {
        mistFrame = Math.max(mistFrame, interval);
        if (!mistStart) mistStart = now;
      } else if (mistStart) {
        swap = Math.max(swap, now - mistStart);
        mistStart = 0;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    window.readSample = () => {
      const data = {
        hudWrites,
        intervals,
        rounds,
        swap,
        swapFrame,
        mistFrame,
        lost: !!window.lost,
        elapsed: (last - start) / 1000,
        buffer: canvas.width,
      };
      intervals = [];
      hudWrites = 0;
      rounds = [];
      swap = swapFrame = mistFrame = 0;
      return data;
    };
  });
  let elapsed = 0,
    totalWrites = 0,
    frames = 0,
    round = 1,
    stall = 0;
  while (elapsed < seconds) {
    await page.waitForTimeout(
      Math.min(30000, Math.max(500, (seconds - elapsed) * 1000)),
    );
    const sample = await page.evaluate(() => window.readSample());
    assert.deepEqual(failures, []);
    assert(
      !sample.lost && sample.intervals.length,
      "WebGL context lost or frame loop stopped",
    );
    for (const next of sample.rounds) {
      assert.equal(next, round + 1);
      round = next;
      stall = sample.elapsed;
    }
    assert(sample.elapsed - stall < 180, "No new world for three minutes");
    const times = sample.intervals.sort((a, b) => a - b);
    frames += times.length;
    totalWrites += sample.hudWrites;
    console.log({
      seconds: Math.round(sample.elapsed),
      round,
      hudWrites: sample.hudWrites,
      writesPerFrame: +(sample.hudWrites / times.length).toFixed(3),
      buffer: sample.buffer,
      fps: +(times.length / (sample.elapsed - elapsed)).toFixed(1),
      p95ms: Math.round(times[Math.ceil(times.length * 0.95) - 1]),
      maxMs: Math.round(times.at(-1)),
      over100ms: times.filter((n) => n > 100).length,
      transitionMs: Math.round(sample.swap),
      slowestMistFrameMs: Math.round(sample.mistFrame) || null,
      slowestSwapFrameMs: Math.round(sample.swapFrame) || null,
    });
    elapsed = sample.elapsed;
  }
  console.log({
    completed: round - 1,
    averageWritesPerFrame: +(totalWrites / frames).toFixed(3),
    averageFPS: +(frames / elapsed).toFixed(1),
  });
} finally {
  await browser?.close();
  server.httpServer.close();
}
