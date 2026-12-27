import { chromium } from "playwright";
import assert from "node:assert/strict";
import { shrinePlan } from "../games/wild-magic/shrines.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    reducedMotion: "reduce",
    isMobile: true,
    hasTouch: true,
  });
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const auto = page.locator("#auto");
  await auto.filter({ hasText: "接手探索" }).waitFor();
  const radar = page.locator("#radar");
  const rect = await radar.boundingBox();
  const tap = (x, y) =>
    radar.tap({
      position: { x: (x * rect.width) / 120, y: (y * rect.height) / 120 },
    });
  await tap(60, 60);
  await page.waitForTimeout(300);
  assert.match(await auto.innerText(), /接手探索/);
  const first = shrinePlan(123).sort((a, b) => a.order - b.order)[0];
  const yaw =
    Math.atan2(
      -first.radius * Math.sin(first.angle),
      6 + first.radius * Math.cos(first.angle),
    ) + 0.065;
  await tap(60 - 42.9 * Math.sin(yaw), 60 + 42.9 * Math.cos(yaw));
  await page
    .locator("#status")
    .filter({ hasText: /鏡湖塔 · \d+ m/ })
    .waitFor({ timeout: 3000 });
  if (process.env.RADAR_SHOT)
    await page.screenshot({ path: process.env.RADAR_SHOT });
  await page.locator("#tower:disabled").waitFor({ timeout: 15000 });
  assert.match(await page.locator("#tower").innerText(), /鏡湖塔/);
  console.log("Empty tap preserved tour, tower selected and reached");
  const pair = Buffer.alloc(18);
  pair.writeUInt8(1, 0);
  pair.writeInt16BE(1000, 10);
  const shared = new URL(page.url());
  shared.hash = "garden1=" + pair.toString("base64url");
  await page.goto(shared.href);
  await page.locator("#status").filter({ hasText: "抵達鳳凰花田" }).waitFor();
  const pixel = await radar.evaluate((el) => {
    const center = el.width / 2;
    return Array.from(
      el.getContext("2d").getImageData(center, center, 1, 1).data,
    );
  });
  assert.deepEqual(pixel, [89, 237, 255, 255]);
  await tap(60, 60);
  await page.locator("#status").filter({ hasText: "抵達冰晶湖" }).waitFor();
  console.log("Tapped the rendered lake marker and reached the shared lake");
  const fire = shrinePlan(123).find((s) => s.i === 0);
  const x = fire.radius * Math.sin(fire.angle),
    z = -fire.radius * Math.cos(fire.angle);
  pair.writeInt16BE(Math.round(x * 100), 1);
  pair.writeInt16BE(Math.round(z * 100), 3);
  pair.writeInt16BE(0, 10);
  pair.writeInt16BE(600, 12);
  shared.hash = "garden1=" + pair.toString("base64url");
  await page.goto(shared.href);
  await page.locator("#status").filter({ hasText: "抵達鳳凰花田" }).waitFor();
  const select = () => tap(60 + x * 1.65, 60 + z * 1.65);
  await select();
  await page
    .locator("#hint")
    .filter({ hasText: "切換目的地" })
    .waitFor({ timeout: 2500 });
  const status = page.locator("#status");
  const firstChoice = await status.innerText();
  assert.match(firstChoice, /焰壇|冰晶湖/);
  await select();
  await status
    .filter({ hasText: firstChoice.includes("焰壇") ? "冰晶湖" : "焰壇" })
    .waitFor({ timeout: 2000 });
  console.log(
    "Both overlapping stops selectable",
    firstChoice,
    await status.innerText(),
  );
} finally {
  await browser.close();
}
