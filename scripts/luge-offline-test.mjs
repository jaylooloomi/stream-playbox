import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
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
  await page.goto(url);
  await page.click("summary", {timeout:5000});
  page.once("dialog", d => d.accept("?v=3&course=13042"));
  await page.getByText("輸入賽道碼").click({timeout:5000});
  await page.waitForURL(url + "?v=3&course=13042", {timeout:5000});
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
  assert.deepEqual(errors, []);
  console.log("Offline race, private course codes and six audio sources OK");
} finally {
  await browser.close();
}
