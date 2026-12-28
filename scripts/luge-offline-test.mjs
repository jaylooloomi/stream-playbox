import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { checkStartupFailure } from "./luge-startup-check.mjs";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await page.addInitScript(() => {
    window.tracks = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 5) window.tracks++;
      return start.apply(this, args);
    };
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async text => window.copied = text },
    });
  });
  const url = pathToFileURL(".local-d1/Coast-Rush.html").href;
  await checkStartupFailure(url + "?v=3&course=13042");
  await page.goto(url);
  await page.click("summary", {timeout:5000});
  page.once("dialog", d => d.accept("?v=3&course=13042"));
  await page.getByText("輸入賽道碼").click({timeout:5000});
  await page.waitForURL(url + "?v=3&course=13042", {timeout:5000});
  await page.click("summary");
  page.once("dialog", d => d.accept());
  await page.click("#quality");
  await page.waitForURL(url + "?v=3&course=13042&quality=fast", {timeout:5000});
  assert.equal(await page.locator("#quality").textContent(), "切換標準畫質");
  await page.click("summary");
  await page.click("#share");
  assert.equal(await page.evaluate(() => window.copied), "?v=3&course=13042");
  await page.click("summary");
  await page.click("#sound");
  await page.click("#mixTrigger");
  for (let i = 0; i < 5; i++) {
    if (i) await page.selectOption("#track", {index:i});
    await page.waitForFunction(n => window.tracks >= n, i + 2, {timeout:10000});
  }
  assert.equal(await page.locator("#mixError").textContent(), "");
  assert(await page.evaluate(() => document.querySelector("progress").value > 0));
  await page.addInitScript(() => {
    let next, now;
    window.requestAnimationFrame = fn => { next = fn; };
    window.step = () => {
      now ??= performance.now() + 200;
      next(now += 150);
    };
  });
  await page.reload();
  const messages = [];
  page.on("dialog", async dialog => {
    messages.push(dialog.message());
    await dialog.accept();
  });
  await page.evaluate(() => {
    const click = selector => document.querySelector(selector).click();
    const finish = () => {
      for (let i = 0; i < 400 && document.querySelector("article").hidden; i++) step();
      if (document.querySelector("article").hidden) throw Error("No finish");
    };
    const review = () => {
      document.querySelector("details").open = true;
      click("#trial");
    };
    review();
    click("#rate");
    click("#rate");
    finish();
    click("article button");
    finish();
    click("article button:nth-of-type(2)");
    finish();
    click("article button.active");
    finish();
    for (let i = 0; i < 50; i++) step();
    click("#manual");
    review();
  });
  assert.equal(messages.length, 2);
  assert.match(messages[1], /完賽 3 局\n主動重玩 2 次（再戰 1、下一局 1）\n自動出發 1 次、換賽道 0 次\n重播 1 次、接手駕駛 1 次/);
  assert.equal(await page.locator("#trial").textContent(), "開始試玩記錄");
  assert.deepEqual(errors, []);
  console.log("Offline race, private course codes and six audio sources OK");
} finally {
  await browser.close();
}
