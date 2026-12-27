// Plays a whole viewer-built valley through a fake local chat server.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const shots = process.env.POLL_SHOTS;
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/irc-ws\.chat\.twitch\.tv/, (ws) => {
    ws.onMessage((text) => {
      if (!String(text).startsWith("JOIN")) return;
      ws.send(":x 366 a #valley :End of /NAMES list\r\n");
      let n = 0;
      setInterval(() => {
        // Forty regular viewers, plus chatter that must not count.
        const user = "viewer" + (n++ % 40);
        // Mostly the middle option, with 1 always present for the final cast.
        const body = n % 5 ? String(1 + (n % 7 > 2 ? 1 : n % 3)) : "好漂亮 1";
        ws.send(`:${user}!a@b PRIVMSG #valley :${body}\r\n`);
      }, 200).unref();
    });
  });
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  await page.click("#weather");
  await page.click("#audience summary");
  await page.fill("#channel", "bad name!");
  await page.click("#startPoll");
  assert.match(await page.innerText("#audienceNote"), /請確認/);
  await page.fill("#channel", "https://www.twitch.tv/valley");
  await page.click("#startPoll");
  const title = page.locator("#pollTitle");
  // Every winner must add a new kind, so exactly six polls finish a valley.
  let finished = false;
  for (let i = 1; !finished; i++) {
    assert(i <= 6, "viewers could not complete the valley");
    await title
      .filter({ hasText: i < 6 ? "下一片風景" : "最後一片" })
      .waitFor();
    if (i === 1) {
      await page.waitForTimeout(9000);
      const total = (await page.locator("#pollOptions b").allInnerTexts())
        .map(Number)
        .reduce((a, b) => a + b);
      assert(total > 5 && total <= 40, "one vote per viewer, got " + total);
      if (shots) await page.screenshot({ path: shots + "/poll-vote.png" });
    }
    await title.filter({ hasText: "觀眾選了" }).waitFor();
    const winner = (await title.innerText()).slice(5);
    await page.locator("#reveal strong").filter({ hasText: winner }).waitFor();
    const note = await page.locator("#reveal small").textContent();
    finished = note.includes("全部完成");
    console.log(i, winner, note);
    if (shots && i === 2) {
      await page.waitForTimeout(700);
      await page.screenshot({ path: shots + "/poll-win.png" });
    }
  }
  await title.filter({ hasText: "觀眾完成六景同堂" }).waitFor();
  await page.waitForTimeout(4500);
  if (shots) await page.screenshot({ path: shots + "/poll-done.png" });
  await page.click("#next");
  await title.filter({ hasText: "下一片風景" }).waitFor();
  await page.click("#weather");
  await page.click("#startPoll");
  assert(await page.locator("#poll").isHidden());
  await page.click("#worldHeader button");
  assert.deepEqual(errors, []);

  // Any other platform: the host taps to count.
  const phone = await browser.newPage({
    viewport: { width: 390, height: 740 },
    hasTouch: true,
    isMobile: true,
  });
  await phone.goto("http://localhost:5199/games/wild-magic/?seed=084502");
  await phone.locator("#weather").tap();
  await phone.locator("#audience summary").tap();
  await phone.locator("#startPoll").tap();
  const second = phone.locator("#pollOptions button").nth(1);
  await second.tap();
  await second.tap();
  await second
    .locator("b")
    .filter({ hasText: /^2$/ })
    .waitFor({ timeout: 3000 });
  if (shots) await phone.screenshot({ path: shots + "/poll-phone.png" });
  console.log("Viewer polls, manual count, completion and next valley passed");
} finally {
  await browser.close();
}
