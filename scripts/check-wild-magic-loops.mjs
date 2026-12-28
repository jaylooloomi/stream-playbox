import { tracks } from "../games/wild-magic/music.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      createBufferSource() {
        const s = super.createBufferSource(),
          start = s.start.bind(s);
        s.start = (...args) => {
          start(...args);
          if (s.loop) window.lastLoop = s;
        };
        return s;
      }
    };
  });
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  await page.click("#music");
  for (const [id, name] of Object.entries(tracks)) {
    await page.selectOption("#track", id);
    await page.waitForFunction(
      (n) => document.querySelector("#playing").textContent === "播放中 · " + n,
      name,
    );
    const rows = await page.evaluate(async () => {
      const src = window.lastLoop,
        b = src.buffer,
        r = b.sampleRate,
        n = b.length,
        w = Math.round(0.01 * r);
      const ctx = new OfflineAudioContext(b.numberOfChannels, n + w, r),
        s = ctx.createBufferSource();
      s.buffer = b;
      s.loop = true;
      s.loopStart = src.loopStart;
      s.loopEnd = src.loopEnd;
      s.connect(ctx.destination);
      s.start();
      const out = await ctx.startRendering();
      return Array.from({ length: b.numberOfChannels }, (_, c) => {
        const a = out.getChannelData(c);
        if (!a.subarray(n).every((x, i) => x === a[i]))
          throw Error("Loop did not repeat the first 10 ms");
        let peak = 0;
        for (const x of a) peak = Math.max(peak, Math.abs(x));
        const db = (x) => Math.round(20 * Math.log10(Math.max(x, 1e-9)));
        const rms = (i) =>
          db(
            Math.sqrt(a.subarray(i, i + w).reduce((v, x) => v + x * x, 0) / w),
          );
        return {
          avg: db(Math.sqrt(a.reduce((v, x) => v + x * x, 0) / a.length)),
          peak: db(peak),
          step: db(Math.abs(a[n] - a[n - 1])),
          before: rms(n - w),
          after: rms(n),
        };
      });
    });
    console.log(id, rows);
    assert.equal(rows.length, 2);
    assert.ok(
      Math.abs(rows[0].avg - rows[1].avg) <= 6,
      id + " stereo imbalance",
    );
    for (const row of rows) {
      assert.ok(row.peak < 0, id + " missing headroom");
      assert.ok(row.step < -35, id + " abrupt loop boundary");
      assert.ok(
        Math.min(row.before, row.after) > -55,
        id + " quiet loop boundary",
      );
    }
  }
} finally {
  await browser.close();
}
