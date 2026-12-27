import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(8000);
  const url =
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123";
  await p.goto(url);
  const menu = async () => {
    await p.locator("#weather").tap();
    return p.inputValue("#shareLink");
  };
  const close = () => p.locator("#worldHeader button").tap();
  const restore = p.locator("#restoreGarden");
  const cast = async (a, b) => {
    await p.locator("#hint").waitFor();
    await p.keyboard.press(a);
    await p.keyboard.press(b);
  };
  await cast("4", "2");
  await p.keyboard.press("Control+z");
  await p.reload();
  await menu();
  assert(await restore.isHidden());
  await close();
  await cast("4", "2");
  const lake = await menu();
  assert(lake.includes("#garden1="));
  await close();
  await cast("5", "1");
  const field = await menu();
  assert.notEqual(field, lake);
  await close();
  await p.keyboard.press("Control+z");
  await p.reload();
  await p.goto(field);
  await menu();
  assert.match(await restore.innerText(), /000123 · 1 片地景 · 冰晶湖/);
  assert(await restore.evaluate(el => el.scrollWidth <= el.clientWidth));
  await restore.tap();
  assert.equal(await menu(), lake);
  await close();
  await cast("5", "1");
  await p.keyboard.press("Control+z");
  await p.keyboard.press("Control+Shift+z");
  const redone = await menu();
  assert.notEqual(redone, lake);
  await p.reload();
  await menu();
  await restore.tap();
  assert.equal(await menu(), redone);
  console.log("Reload after undo, redo and removal of the only habitat passed");
  await p.addInitScript(() => {
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new DOMException("Storage disabled", "SecurityError");
      },
    });
  });
  await p.reload();
  await cast("4", "2");
  const memoryOnly = await menu();
  await close();
  await p.locator("#next").tap();
  await menu();
  await restore.tap();
  assert.equal(await menu(), memoryOnly);
  console.log("In-memory restore with session storage disabled passed");
} finally {
  await browser.close();
}
