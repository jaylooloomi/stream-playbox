import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 720, height: 450 } });
  await p.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123",
  );
  const auto = p.locator("#auto");
  await auto.filter({ hasText: "接手探索" }).waitFor();
  await p.mouse.move(360, 225);
  await p.mouse.down();
  for (const y of [95, 360, 225]) {
    await p.mouse.move(360, y, { steps: 5 });
    await p.waitForTimeout(200);
    if (process.env.CAMERA_SHOTS)
      await p.screenshot({ path: "camera-" + y + ".png" });
  }
  await p.mouse.up();
  await p.waitForTimeout(300);
  assert.match(await auto.innerText(), /接手探索/);
  await p.mouse.click(360, 300);
  await auto.filter({ hasText: "自動巡遊" }).waitFor();
  console.log("Orbit preserved tour and the next tap took control");
} finally {
  await b.close();
}
