import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(9000);
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const open = () => page.locator("#weather").tap();
  const code = page.locator("#worldCode");
  const play = page.locator("#joinStars");
  await page.getByRole("button", { name: "接星挑戰與分享" }).tap();
  await page.locator("#starGuide").waitFor();
  assert(await page.locator("#weatherList").isHidden());
  const link = async () => new URL(await page.inputValue("#shareLink"));
  assert.equal((await link()).searchParams.get("challenge"), "stars");
  await page.locator("#worldHeader button").tap();
  await open();
  assert(await page.locator("#starGuide").isHidden());
  assert.equal((await link()).searchParams.has("challenge"), false);
  await page.locator("#worldHeader button").tap();
  await page.locator("#challengeMenu").tap();
  await code.tap();
  await page.keyboard.insertText("００００００");
  assert.equal(await code.inputValue(), "000000");
  assert.equal((await link()).searchParams.get("seed"), "000000");
  await code.evaluate((el) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", "  ０８４５０２\n");
    el.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, cancelable: true }),
    );
  });
  assert.equal(await code.inputValue(), "084502");
  assert.equal((await link()).searchParams.get("seed"), "084502");
  assert.equal(await page.innerText("#inviteCode"), "084502");
  await code.fill("000000");
  await code.press("Enter");
  await page.locator("#status").filter({ hasText: "第 2 壇" }).waitFor();
  await open();
  assert.equal(await code.inputValue(), "000000");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text) => (window.copied = text) },
    });
  });
  await page.locator("#share").tap();
  const copied = await page.evaluate(() => window.copied);
  assert.match(copied, /\?seed=000000&challenge=stars$/);
  const viewer = await browser.newPage();
  await viewer.goto(copied);
  await viewer
    .locator("#status")
    .filter({ hasText: "第 2 壇" })
    .waitFor({ timeout: 9000 });
  await viewer.close();
  await code.fill("123");
  assert(await page.locator("#share").isDisabled());
  assert.equal(await page.inputValue("#shareLink"), "");
  await page.locator("#invite summary").tap();
  assert.equal(await page.locator("#invite").evaluate((el) => el.open), false);
  await play.tap();
  assert(await page.locator("#world").isVisible());
  await code.fill("1234567");
  await play.tap();
  assert(await page.locator("#world").isVisible());
  await code.fill("084502");
  await code.press("Enter");
  await page.locator("#status").filter({ hasText: "祭壇" }).waitFor();
  await open();
  assert.equal(await code.inputValue(), "084502");
  assert.match(await page.inputValue("#shareLink"), /\?seed=084502$/);
  await page.locator("#invite summary").tap();
  assert(await play.isHidden());
  console.log(
    "Challenge, leading zeros, invalid code, normal tour and share view passed",
  );
} finally {
  await browser.close();
}
