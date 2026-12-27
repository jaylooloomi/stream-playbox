import { createServer } from "vite";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

// Compare main.js revisions against the same working tree dependencies.
const file = "games/wild-magic/main.js";
const profile = process.argv[2] === "--profile";
const base = profile ? "HEAD" : process.argv[2] || "e63c5e7";
const prior = execFileSync("git", ["show", base + ":" + file], {
  encoding: "utf8",
});
const browser = await chromium.launch({ channel: "chrome" });
const results = [];
try {
  for (const old of profile ? [false] : [true, false, false, true]) {
    const server = await createServer({
      configFile: false,
      cacheDir: "node_modules/.vite-frame-comparison",
      server: { host: "127.0.0.1", port: 5371, hmr: false, watch: null },
      plugins: [
        {
          name: "compare-entry",
          enforce: "pre",
          transform(source, id) {
            if (!id.endsWith("/" + file)) return;
            const entry = old ? prior : source;
            assert(entry.includes("resolution.frame(frameMs);"));
            // Fix the simulation step and buffer so both runs render the same tour.
            // Versions before the finishing pass drew straight to the canvas.
            const draw = entry.includes("drawFrame();")
              ? "drawFrame();"
              : "r.render(scene, cam);";
            const render = entry.lastIndexOf(draw);
            assert(render > entry.indexOf("r.setAnimationLoop((now)"));
            const instrumented =
              entry.slice(0, render) +
              `
              const updating = r.shadowMap.needsUpdate || r.shadowMap.autoUpdate;
              // Three normally clears counters after the shadow pass.
              r.info.autoReset = false;
              r.info.reset();
              const startRender = performance.now();
              ${draw}
              (window.samples ??= []).push({
                updating, now, calls:r.info.render.calls, triangles:r.info.render.triangles,
                submit: performance.now()-startRender
              });
            ` +
              entry.slice(render + draw.length);
            return instrumented
              .replace("resolution.frame(frameMs);", "")
              .replace(
                "const frameMs = now - prev;",
                "const frameMs = 1000 / 60;",
              );
          },
        },
      ],
    });
    let page;
    try {
      await server.listen();
      page = await browser.newPage({ viewport: { width: 960, height: 540 } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(
        server.resolvedUrls.local[0] + "games/wild-magic/?seed=000123&clean=1",
      );
      await page.waitForSelector("body>canvas:not(#radar)");
      await page.waitForFunction(() => window.samples?.length >= 421, null, {
        timeout: 90000,
      });
      const result = await page.evaluate(async () => {
        const canvas = document.querySelector("body>canvas:not(#radar)");
        const frames = window.samples.slice(60, 420);
        for (const [i, frame] of frames.entries()) {
          frame.interval = window.samples[61 + i].now - frame.now;
        }
        function group(updating) {
          const rows = frames.filter((f) => f.updating === updating);
          if (!rows.length) return null;
          const mean = (key) =>
            +(rows.reduce((s, f) => s + f[key], 0) / rows.length).toFixed(2);
          return {
            count: rows.length,
            calls: mean("calls"),
            triangles: mean("triangles"),
            submitMs: mean("submit"),
            nextMs: mean("interval"),
            slow: rows.filter((f) => f.interval > 50.1).length,
          };
        }
        const intervals = frames.map((f) => f.interval);
        intervals.sort((a, b) => a - b);
        return {
          width: canvas.width,
          update: group(true),
          reuse: group(false),
          fps: +(360000 / intervals.reduce((a, b) => a + b)).toFixed(1),
          p95: +intervals[341].toFixed(1),
          over50: intervals.filter((x) => x > 50.1).length,
          status: document.querySelector("#status").textContent,
        };
      });
      assert.deepEqual(errors, []);
      results.push(result);
      console.log(old ? base : "current", result);
    } finally {
      await page?.close();
      await server.close();
    }
  }
  assert(
    results.every(
      (x) => x.width === results[0].width && x.status === results[0].status,
    ),
  );
} finally {
  await browser.close();
}
