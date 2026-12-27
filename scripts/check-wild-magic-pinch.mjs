import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await p.route("**/games/wild-magic/main.js*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        "\nwindow.viewState=()=>({angle,zoom,tilt,auto,count:pointers.size,offset:cam.position.clone().sub(pos).setY(cam.position.y-lift).toArray().map(n=>+n.toFixed(5))});",
    });
  });
  await p.goto("http://localhost:5199/games/wild-magic/?seed=000123");
  await p.waitForFunction(() => window.viewState);
  const read = () => p.evaluate(() => viewState());
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y: 420, id: 1 }] : [],
    });
  // Use two independently releasable pointers in Chrome.
  await touch("touchStart", 145);
  await p.mouse.move(245, 420);
  await p.mouse.down();
  await p.mouse.move(325, 420, { steps: 5 });
  const pinched = await read();
  assert.equal(pinched.count, 2);
  assert(pinched.zoom < 6);
  await p.mouse.up();
  await touch("touchMove", 205);
  await touch("touchMove", 225);
  await touch("touchEnd");
  const end = await read();
  console.log({ pinched, end });
  assert(end.auto && end.count === 0);
  assert(Math.abs(end.angle - pinched.angle) > 0.5);
  await p.waitForTimeout(450);
  assert.equal((await read()).angle, end.angle);
  const fingers = (type, xs) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: xs.map((x, id) => ({ x, y: 420, id })),
    });
  await fingers("touchStart", [95, 295]);
  await fingers("touchMove", [145, 245]);
  await fingers("touchEnd", []);
  const wider = await read();
  assert(wider.auto && wider.count === 0);
  assert(Math.abs(wider.zoom - 2 * end.zoom) < 0.01);
  await p.touchscreen.tap(195, 550);
  assert.equal((await read()).auto, false);
  await p.goto("http://localhost:5199/games/wild-magic/?seed=000123&clean=1");
  await p.waitForFunction(() => window.viewState);
  await p.mouse.move(195, 420);
  await p.mouse.wheel(0, 200);
  await p.waitForFunction(() => viewState().zoom === 11);
  await p.waitForTimeout(250);
  const framed = await read();
  await p.waitForTimeout(700);
  assert.deepEqual((await read()).offset, framed.offset);
  await fingers("touchStart", [100, 290]);
  await fingers("touchMove", [50, 340]);
  await fingers("touchEnd", []);
  await p.waitForTimeout(250);
  const closer = await read();
  assert(closer.zoom < framed.zoom && closer.auto);
  await p.waitForTimeout(700);
  assert.deepEqual((await read()).offset, closer.offset);
  assert(await p.locator("body.clean").count());
  await p.waitForFunction(
    (a) => Math.abs(viewState().angle - a) > 0.01,
    closer.angle,
  );
  console.log("Clean framing held through wheel and pinch, then tour resumed");
} finally {
  await browser.close();
}
