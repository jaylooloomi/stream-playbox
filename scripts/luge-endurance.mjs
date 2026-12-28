import { build, preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile, appendFile } from "node:fs/promises";
const minutes = Number(process.argv[2] ?? 30);
assert(Number.isInteger(minutes) && minutes > 0 && minutes <= 120);
const channel = process.argv[3] ?? "chrome";
assert(["chrome", "msedge"].includes(channel));
const watch = process.argv[4] === "sound";
// Runs the full game audio graph with the browser output silenced.
const muted = process.argv[4] === "muted";
const sound = watch || muted || process.argv[4] === "audible";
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
      ...(muted ? ["--mute-audio"] : []),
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
  if (watch) {
    await mkdir(".local-d1/final-live", { recursive: true });
    const client = await page.context().newCDPSession(page);
    await page.exposeFunction("snapFinish", async (id) => {
      const { data } = await client.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 86,
      });
      await writeFile(
        ".local-d1/final-live/" + id + ".jpg",
        Buffer.from(data, "base64"),
      );
    });
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (destination, ...args) {
        if (destination === this.context.destination) {
          if (!window.lugeMeterNode) {
            window.lugeMeterNode = this.context.createAnalyser();
            window.lugeMeterNode.fftSize = 2048;
            window.meter = new Float32Array(2048);
          }
          connect.call(this, window.lugeMeterNode);
        }
        return connect.call(this, destination, ...args);
      };
    });
  }
  if (process.argv[4] === "pair") {
    await compareAudio(page, server);
    assert.deepEqual(errors, []);
  } else await endurance(page, errors);
} finally {
  await browser?.close();
  server.httpServer.close();
}

async function endurance(page, errors) {
  await page.goto(
    server.resolvedUrls.local[0] + "games/luge/?v=3&course=13042",
  );
  await page.waitForSelector("canvas");
  if (sound) {
    await page.locator("#sound").evaluate((b) => b.click());
    await page.waitForFunction(
      () => document.querySelector("#sound").textContent === "關聲音",
    );
  }
  const gpu = await page.evaluate((sound) => {
    window.live = [];
    let stamp = 0,
      peak = 0,
      checks = 0,
      energy = 0,
      shot = false,
      lastRead = 0;
    const remaining = document.querySelector("#remaining");

    const meter = () => {
      if (!window.lugeMeterNode) return;
      window.lugeMeterNode.getFloatTimeDomainData(window.meter);
      for (const value of window.meter) {
        peak = Math.max(peak, Math.abs(value));
        energy += value * value;
        checks++;
      }
    };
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
      if (!result.hidden) {
        finishes++;
        if (sound) {
          meter();
          stamp = performance.now();
          window.live.push({
            round: finishes,
            stamp,
            peak,
            rms: Math.sqrt(energy / checks),
            state: window.lugeMeterNode.context.state,
            result: result.innerText,
          });
          peak = checks = energy = 0;
        }
      } else if (sound && stamp) {
        window.live.at(-1).restart = performance.now() - stamp;
        stamp = 0;
        shot = false;
      }
    }).observe(result, { attributes: true, attributeFilter: ["hidden"] });
    let last = performance.now(),
      start = last,
      elapsed = 0,
      times = [],
      pixels = 0;
    let active = false;
    const frame = (now) => {
      if (sound && result.hidden && now - lastRead > 100) {
        lastRead = now;
        meter();
        const distance = parseFloat(remaining.textContent.match(/[0-9]+/)?.[0]);
        if (!shot && distance < 64 && distance > 0) {
          shot = true;
          void window.snapFinish(finishes + 1);
        }
      }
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
  }, watch);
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
      sound,
      muted,
      channel,
      version: browser.version(),
      screen,
    }) + "\n",
  );
  const start = Date.now();
  const cdp = await page.context().newCDPSession(page);
  let sample;
  const samples = [];
  for (let i = 1; i <= minutes; i++) {
    await page.waitForTimeout(Math.max(0, start + i * 60000 - Date.now()));
    sample = await page.evaluate(() => window.measure());
    samples.push(sample);
    await cdp.send("HeapProfiler.collectGarbage");
    sample.retainedMB = +(
      (await cdp.send("Runtime.getHeapUsage")).usedSize / 1e6
    ).toFixed(2);
    if (sound) {
      sample.audio = await page.locator("#sound").textContent();
      assert.equal(sample.audio, "關聲音");
    }
    console.log(JSON.stringify(sample));
    await appendFile(file, JSON.stringify(sample) + "\n");
    assert.deepEqual(errors, []);
    assert.equal(sample.lost + sample.hidden, 0);
    assert(sample.finishes >= Math.floor((i * 60) / 90), "Race loop stopped");
  }
  if (watch) {
    if (minutes >= 15)
      await page.waitForFunction(
        () => window.live.length >= 20 && window.live[19].restart,
        null,
        { timeout: 120000 },
      );
    const live = await page.evaluate(() => window.live);
    await writeFile(
      ".local-d1/final-live/run.json",
      JSON.stringify(live, null, 2),
    );
    assert(live.every((r) => r.state === "running" && r.rms > 0));
  }
  if (minutes === 15 && channel === "msedge" && sound) {
    const total = (key) => samples.reduce((sum, r) => sum + r[key], 0);
    const frames = total("frames");
    const fps = (1000 * frames) / total("raceMs");
    const slow = total("above40");
    console.log({ frames, fps, slow, slowFraction: slow / frames });
    assert(samples.every((r) => r.scale === 1));
    assert.match(gpu, /GT 710\b/);
    // Count raw intervals before bin rounding, including 40.01 ms.
    assert(fps >= 55 && slow * 20 <= frames, "15-minute frame budget missed");
  }
}

async function compareAudio(page, server) {
  await mkdir(".local-d1", { recursive: true });
  const file = ".local-d1/luge-pair-" + Date.now() + ".jsonl";
  console.log(file);
  // ABBA order offsets linear drift. Sample one interval per ten frames.
  for (const on of [false, true, true, false]) {
    await page.goto(
      server.resolvedUrls.local[0] + "games/luge/?v=3&course=13042",
    );
    await page.waitForSelector("canvas");
    if (on) await page.locator("#sound").evaluate((b) => b.click());
    const result = await page.evaluate(async () => {
      const gl = document.querySelector("canvas").getContext("webgl2"),
        ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const gpu = info
        ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
        : "unknown";
      const start = performance.now();
      const times = [],
        queue = [],
        gt = [];
      let last = 0,
        q;
      while (document.querySelector("article").hidden) {
        const t = await new Promise(requestAnimationFrame);
        if (document.hidden || t - start > 90000 || gl.isContextLost())
          throw new Error("Invalid race sample");
        if (q) {
          gl.endQuery(ext.TIME_ELAPSED_EXT);
          queue.push(q);
          q = null;
        }
        if (last) times.push(t - last);
        last = t;
        while (
          queue.length &&
          gl.getQueryParameter(queue[0], gl.QUERY_RESULT_AVAILABLE)
        ) {
          const z = queue.shift();
          if (!gl.getParameter(ext.GPU_DISJOINT_EXT))
            gt.push(gl.getQueryParameter(z, gl.QUERY_RESULT) / 1e6);
          gl.deleteQuery(z);
        }
        if (
          ext &&
          times.length % 10 === 0 &&
          document.querySelector("article").hidden
        ) {
          q = gl.createQuery();
          gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        }
      }
      const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
      return {
        gpu,
        sound: document.querySelector("#sound").textContent,
        frames: times.length,
        fps: 1000 / avg(times),
        p95: times.sort((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1],
        gpuSamples: gt.length,
        gpuMean: avg(gt),
        race: document.querySelector("article div").textContent,
      };
    });
    assert.equal(result.sound, on ? "關聲音" : "開聲音");
    console.log(result);
    await appendFile(file, JSON.stringify(result) + "\n");
  }
}
