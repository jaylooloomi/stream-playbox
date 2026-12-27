import { build, preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile, appendFile } from "node:fs/promises";
const minutes = Number(process.argv[2] ?? 30);
assert(Number.isInteger(minutes) && minutes > 0 && minutes <= 120);
const channel = process.argv[3] ?? "chrome";
assert(["chrome", "msedge"].includes(channel));
const base = "/vtuber-playbox/";
await build({ base, logLevel: "warn" });
const server = await preview({
  base,
  preview: { host: "127.0.0.1", port: 5921 },
});
let browser;
try {
  browser = await chromium.launch({
    headless: false,
    channel,
    args: [
      "--disable-backgrounding-occluded-windows",
      "--window-size=1310,820",
      "--enable-precise-memory-info",
    ],
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto(
    server.resolvedUrls.local[0] + "games/luge/?v=3&course=13042",
  );
  await page.waitForSelector("canvas");
  const gpu = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const gl = canvas.getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    let lost = 0,
      finishes = 0,
      hidden = 0;
    canvas.addEventListener("webglcontextlost", () => lost++);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) hidden++;
    });
    const result = document.querySelector("article");
    new MutationObserver(() => {
      if (!result.hidden) finishes++;
    }).observe(result, { attributes: true, attributeFilter: ["hidden"] });
    let last = performance.now(),
      start = last,
      elapsed = 0,
      times = [],
      pixels = 0;
    let active = false;
    const frame = (now) => {
      if (now > last) {
        if (active && result.hidden) {
          times.push(now - last);
          pixels += canvas.width / innerWidth;
        }
        active = result.hidden;
        last = now;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    window.measure = () => {
      const duration = last - start;
      elapsed += duration;
      const count = times.length;
      if (!count) throw Error("No rendered frames");
      times.sort((a, b) => a - b);
      const sample = {
        seconds: Math.round(elapsed / 1000),
        finishes,
        round: document.querySelector("#round").textContent,
        frames: count,
        raceMs: Math.round(times.reduce((a, b) => a + b, 0)),
        fps: +((count * 1000) / times.reduce((a, b) => a + b, 0)).toFixed(2),
        bins: Object.fromEntries(
          times.reduce((bins, t) => {
            const ms = t.toFixed(1);
            return bins.set(ms, (bins.get(ms) ?? 0) + 1);
          }, new Map()),
        ),
        above40: times.filter((t) => t > 40).length,
        p95ms: +times[Math.ceil(count * 0.95) - 1].toFixed(1),
        stalls: times.filter((t) => t > 150).length,
        scale: +(pixels / count).toFixed(2),
        heapMB: +(performance.memory.usedJSHeapSize / 1e6).toFixed(1),
        lost,
        hidden,
      };
      times = [];
      pixels = 0;
      start = last;
      return sample;
    };
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
  });
  await mkdir(".local-d1", { recursive: true });
  const file = ".local-d1/luge-endurance-" + Date.now() + ".jsonl";
  console.log(file, gpu);
  const screen = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    return [
      innerWidth,
      innerHeight,
      canvas.width,
      canvas.height,
      document.hidden,
    ];
  });
  assert.deepEqual(screen, [1280, 720, 1280, 720, false]);
  await writeFile(
    file,
    JSON.stringify({
      gpu,
      minutes,
      channel,
      version: browser.version(),
      screen,
    }) + "\n",
  );
  const start = Date.now();
  const cdp = await page.context().newCDPSession(page);
  let sample;
  for (let i = 1; i <= minutes; i++) {
    await page.waitForTimeout(Math.max(0, start + i * 60000 - Date.now()));
    sample = await page.evaluate(() => window.measure());
    await cdp.send("HeapProfiler.collectGarbage");
    sample.retainedMB = +(
      (await cdp.send("Runtime.getHeapUsage")).usedSize / 1e6
    ).toFixed(2);
    console.log(JSON.stringify(sample));
    await appendFile(file, JSON.stringify(sample) + "\n");
    assert.deepEqual(errors, []);
    assert.equal(sample.lost + sample.hidden, 0);
    assert(sample.finishes >= Math.floor((i * 60) / 90), "Race loop stopped");
  }
} finally {
  await browser?.close();
  server.httpServer.close();
}
