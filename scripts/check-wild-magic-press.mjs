import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  const cdp = await p.context().newCDPSession(p);
  const url = new URL(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/",
  );
  url.search = "?seed=000123&challenge=stars";
  await p.goto(url.href);
  const button = p.locator("#catch");
  await p.waitForFunction(
    () => {
      const el = document.querySelector("#catch");
      const number = (k) => parseFloat(el.style.getPropertyValue(k));
      return (
        el.matches(".ready:enabled") &&
        number("--progress") - number("--zone") > 17
      );
    },
    null,
    { timeout: 45000 },
  );
  const box = await button.boundingBox();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  const pressed = await button.innerText();
  await p.waitForTimeout(620);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  const released = await button.innerText();
  console.log({ pressed, released });
  assert.match(pressed, /接住了/);
  assert.equal(pressed, released);
  assert.match(await p.innerText("#auto"), /接手探索/);
  await p.locator("#catch.ready:enabled").waitFor({ timeout: 45000 });
  await button.focus();
  await p.keyboard.press("Enter");
  assert.match(await button.innerText(), /2 \/ 3/);
  await p.locator("#catch.ready:enabled").waitFor({ timeout: 45000 });
  await button.click({ button: "right" });
  assert(await button.isEnabled());
  await button.click();
  assert.match(await button.innerText(), /三星全接/);
} finally {
  await browser.close();
}
