import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 720, height: 480 } });
  p.setDefaultTimeout(5000);
  await p.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
    { timeout: 20000 },
  );
  const hint = p.locator("#hint");
  await p.emulateMedia({ reducedMotion: "reduce" });
  const next = p.locator("#spells .followUp");
  await p.locator("#spells button").nth(4).click();
  await hint.filter({ hasText: /森.*焰.*秒/ }).waitFor();
  await p.keyboard.down("d");
  await hint.filter({ hasText: "回到施法點" }).waitFor();
  await p.keyboard.up("d");
  assert.equal(await next.count(), 0);
  assert.match(await hint.innerText(), /← 回到施法點/);
  await p.mouse.move(260, 240);
  await p.mouse.down();
  await p.mouse.move(456, 240);
  await p.mouse.up();
  await hint.filter({ hasText: "↓ 回到施法點" }).waitFor();
  const radar = p.locator("#radar");
  const point = await radar.evaluate((el) => {
    const { width: w, height: h } = el;
    const data = el.getContext("2d").getImageData(0, 0, w, h).data;
    let x = 0,
      y = 0,
      n = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === 255 && data[i + 1] === 145 && data[i + 2] === 56) {
        x += (i / 4) % w;
        y += Math.floor(i / 4 / w);
        n++;
      }
    }
    if (!n) throw Error("Missing orange return marker");
    return {
      x: ((x / n + 0.5) * el.clientWidth) / w,
      y: ((y / n + 0.5) * el.clientHeight) / h,
    };
  });
  await radar.click({ position: point });
  await hint.filter({ hasText: /森.*焰.*秒/ }).waitFor();
  assert.equal(await next.innerText(), "焰");
  assert.equal(
    await next.evaluate((el) => el.style.getPropertyValue("--arc")),
    "100%",
  );
  await p.keyboard.press("1");
  await hint.filter({ hasText: "新發現" }).waitFor();
  assert.match(await hint.innerText(), /1\/6.*鳳凰花田/);
  console.log(await hint.innerText());
} finally {
  await browser.close();
}
