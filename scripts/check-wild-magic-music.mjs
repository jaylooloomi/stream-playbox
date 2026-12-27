import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.contexts = [];
    window.loops = new Set();
    window.AudioContext = class extends AudioContext {
      createBufferSource() {
        const src = super.createBufferSource();
        const start = src.start.bind(src);
        src.start = (...args) => {
          start(...args);
          if (src.loop && this === window.contexts[0]) {
            window.loops.add(src);
            src.addEventListener("ended", () => window.loops.delete(src));
          }
        };
        return src;
      }
      constructor(...args) {
        super(...args);
        window.contexts.push(this);
      }
    };
  });
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const playing = page.locator("#playing");
  const waitTrack = async (name) =>
    page.waitForFunction(
      (n) => document.querySelector("#playing").textContent === "播放中 · " + n,
      name,
    );
  const state = async (s) =>
    page.waitForFunction((s) => window.contexts[0]?.state === s, s);
  await page.click("#music");
  await waitTrack("花開巡禮");
  await page.selectOption("#track", "mist");
  await waitTrack("霧林微光");
  await page.locator("#level").focus();
  await page.keyboard.press("ArrowRight");
  const level = await page.inputValue("#level");
  const hidden = async (value) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: hidden,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, value);
  await hidden(true);
  await state("suspended");
  await hidden(false);
  await state("running");
  await page.click("#mute");
  await hidden(true);
  await hidden(false);
  await state("suspended");
  assert.equal(await playing.innerText(), "音樂已靜音");
  await page.reload();
  await page.click("#music");
  assert.equal(await page.inputValue("#track"), "mist");
  assert.equal(await page.inputValue("#level"), level);
  assert.equal(await page.evaluate(() => window.contexts.length), 0);
  await page.click("#mute");
  await waitTrack("霧林微光");
  await page.click("#jukebox form button");
  await page.click("#volume");
  await page.keyboard.press("m");
  await state("suspended");
  assert.equal(await page.evaluate(() => window.contexts[1].state), "running");
  await page.keyboard.press("m");
  await state("running");
  assert.equal(await page.inputValue("#level"), level);
  await page.click("#music");
  await page.selectOption("#track", "");
  await waitTrack("花開巡禮");
  await page.locator("#level").focus();
  await page.keyboard.press("Home");
  await state("suspended");
  await page.click("#mute");
  await state("running");
  assert(Number(await page.inputValue("#level")) > 0);
  await page.route(
    "**/wild-magic/music/tower.mp3",
    (r) => r.fulfill({ status: 503 }),
    { times: 1 },
  );
  await page.selectOption("#track", "tower");
  await page.waitForFunction(() =>
    document.querySelector("#playing").textContent.includes("重試"),
  );
  await playing.click();
  await waitTrack("塔中回聲");
  // A stalled scene download must not hold up a later manual choice.
  let release;
  const stalled = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(
    "**/wild-magic/music/fox.mp3",
    async (route) => {
      await stalled;
      await route.continue();
    },
    { times: 1 },
  );
  const requested = page.waitForRequest("**/wild-magic/music/fox.mp3");
  await page.selectOption("#track", "fox");
  await requested;
  assert(await page.evaluate(() => window.loops.size > 0));
  try {
    await page.selectOption("#track", "stars");
    await playing
      .filter({ hasText: "播放中 · 群星初醒" })
      .waitFor({ timeout: 4000 });
  } finally {
    release();
  }
  await page.waitForFunction(() => window.loops.size === 1);
  assert(await page.evaluate(() => [...window.loops][0].buffer.duration > 20));
  assert.equal(await playing.innerText(), "播放中 · 群星初醒");
  if (process.argv.includes("--loop")) {
    const result = await page.evaluate(async () => {
      const [source] = window.loops;
      const analyser = source.context.createAnalyser();
      source.connect(analyser);
      const data = new Float32Array(analyser.fftSize);
      const start = source.context.currentTime;
      const duration = source.buffer.duration;
      await new Promise((resolve) =>
        setTimeout(resolve, (duration + 1) * 1000),
      );
      analyser.getFloatTimeDomainData(data);
      source.disconnect(analyser);
      return {
        duration,
        elapsed: source.context.currentTime - start,
        sameSource: window.loops.size === 1 && window.loops.has(source),
        peak: Math.max(...data.map(Math.abs)),
      };
    });
    console.log(result);
    assert(
      result.sameSource && result.elapsed > result.duration && result.peak > 0,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Music controls, suspended contexts, persisted preferences and independent effects passed",
  );
} finally {
  await browser.close();
}
