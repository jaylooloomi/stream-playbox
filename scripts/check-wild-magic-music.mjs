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
    window.AudioContext = class extends AudioContext {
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
  assert.deepEqual(errors, []);
  console.log(
    "Music controls, suspended contexts, persisted preferences and independent effects passed",
  );
} finally {
  await browser.close();
}
