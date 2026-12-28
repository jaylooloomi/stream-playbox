import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 5301 },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  // Intercept every request locally while retaining the production URL length.
  const origin = "https://jaylooloomi.github.io/vtuber-playbox/";
  await page.route("**/*", async (route) => {
    const path = new URL(route.request().url()).pathname
      .replace(/^\/vtuber-playbox\//, "/")
      .slice(1);
    await route.fulfill({
      response: await page.request.get(server.resolvedUrls.local[0] + path),
    });
  });
  await page.goto(origin + "games/wild-magic/?seed=000123");
  for (let i = 0; i < 3; i++) {
    await page.click("#weather");
    await page.click("#invite summary");
    const qr = page.locator("#worldQR");
    await qr.waitFor();
    await qr.evaluate((img) => img.decode());
    const link = await page.inputValue("#shareLink");
    assert.equal(
      link,
      origin + "games/wild-magic/?seed=" + ["000123", "084502", "608061"][i],
    );
    const shot = await page.screenshot();
    console.log(link, await qr.boundingBox());
    console.log(
      execFileSync("python", ["scripts/scan-wild-magic.py", link], {
        input: shot,
        encoding: "utf8",
      }),
    );
    if (i === 2) {
      for (const [width, height] of [
        [360, 740],
        [320, 568],
        [560, 540],
        [844, 390],
        [1280, 720],
      ]) {
        await page.setViewportSize({ width, height });
        const box = await qr.boundingBox();
        const dialog = await page.locator("#world").boundingBox();
        console.log(width, height, box);
        assert(
          box.x >= dialog.x &&
            box.y >= dialog.y &&
            box.x + box.width <= dialog.x + dialog.width &&
            box.y + box.height <= dialog.y + dialog.height,
        );
        assert(
          await page
            .locator("#world")
            .evaluate((el) => el.scrollWidth <= el.clientWidth),
        );
      }
    }
    await page.click("#worldHeader button");
    await page.click("#next");
  }
  // Play as a viewer and invite another player from the completed tour.
  const challenge = origin + "games/wild-magic/?seed=000123&challenge=stars";
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.click("#challengeMenu");
  await page.fill("#worldCode", "000123");
  await page.click("#invite summary");
  await page.locator("#worldQR").waitFor();
  await page.locator("#worldQR").evaluate((img) => img.decode());
  assert.equal(await page.inputValue("#shareLink"), challenge);
  assert.match(await page.innerText("#inviteNote"), /接星挑戰/);
  console.log(
    execFileSync("python", ["scripts/scan-wild-magic.py", challenge], {
      input: await page.screenshot(),
      encoding: "utf8",
    }),
  );
  await page.click("#invite summary");
  await page.click("#joinStars");
  for (let i = 0; i < 3; i++) {
    await page.locator("#catch.ready:enabled").click({ timeout: 60000 });
  }
  await page.locator("#status").filter({ hasText: "全接" }).waitFor();
  await page.locator("#retryStars").waitFor({ timeout: 20000 });
  await page.click("#weather");
  await page.click("#inviteStars");
  await page.locator("#worldQR").waitFor();
  await page.locator("#worldQR").evaluate((img) => img.decode());
  assert.equal(await page.inputValue("#shareLink"), challenge);
  console.log(
    execFileSync("python", ["scripts/scan-wild-magic.py", challenge], {
      input: await page.screenshot(),
      encoding: "utf8",
    }),
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
