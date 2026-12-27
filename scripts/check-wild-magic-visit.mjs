import { preview } from "vite";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { shrinePlan } from "../games/wild-magic/shrines.js";
const server = await preview({
  configFile: false,
  base: "/vtuber-playbox/",
  preview: { host: "127.0.0.1", port: 5381 },
});
const browser = await chromium.launch({ channel: "chrome" });
const origin = "https://jaylooloomi.github.io/vtuber-playbox/";
async function visit(url) {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  await page.route("**/*", async (r) => {
    const target = r.request().url();
    if (!target.startsWith(origin)) return r.abort();
    await r.fulfill({
      response: await page.request.get(
        server.resolvedUrls.local[0] + target.slice(origin.length),
      ),
    });
  });
  await page.goto(url);
  return page;
}
try {
  const url = origin + "games/wild-magic/?seed=000123";
  // A visitor walking to a lake on the fire shrine should still need two
  // deliberate spells to replace it, even when the first one pairs with fire.
  const fire = shrinePlan(123).find((s) => s.i === 0);
  const lake = Buffer.alloc(9);
  lake.writeUInt8(1);
  lake.writeInt16BE(Math.round(fire.radius * Math.sin(fire.angle) * 100), 1);
  lake.writeInt16BE(Math.round(-fire.radius * Math.cos(fire.angle) * 100), 3);
  const lakeURL = url + "#garden1=" + lake.toString("base64url");
  const arrival = await visit(lakeURL);
  await arrival.locator("#status").filter({ hasText: "抵達冰晶湖" }).waitFor();
  assert.equal(await arrival.locator("#mission .lit").count(), 1);
  await arrival.keyboard.press("5");
  await arrival.locator("#spells .followUp").waitFor({ timeout: 3000 });
  const hint = await arrival.innerText("#hint");
  console.log("First visitor spell", hint);
  assert.match(hint, /將取代冰晶湖/);
  await arrival.click("#weather");
  assert.equal(await arrival.inputValue("#shareLink"), lakeURL);
  await arrival.click("#worldHeader button");
  await arrival.keyboard.press("1");
  await arrival
    .locator("#hint")
    .filter({ hasText: "新發現 ✧ 鳳凰花田" })
    .waitFor({ timeout: 3000 });
  await arrival.click("#hint");
  await arrival.click("#undoHabitat");
  await arrival.click("#weather");
  assert.equal(await arrival.inputValue("#shareLink"), lakeURL);
  await arrival.close();
  const host = await visit(url);
  await host.locator("#hint").waitFor();
  await host.keyboard.press("4");
  await host.keyboard.press("2");
  await host.locator("#hint").filter({ hasText: "冰晶湖" }).waitFor();
  await host.click("#weather");
  await host.click("#invite summary");
  const qr = host.locator("#worldQR");
  await qr.waitFor();
  await qr.evaluate((img) => img.decode());
  const link = await host.inputValue("#shareLink");
  assert(link.startsWith(url + "#garden1="));
  console.log(
    execFileSync("python", ["scripts/scan-wild-magic.py", link], {
      input: await host.screenshot(),
      encoding: "utf8",
    }),
  );
  await host.close();
  const bytes = Buffer.alloc(72);
  for (let i = 0; i < 8; i++) {
    bytes.writeUInt8(i % 6, i * 9);
    bytes.writeInt16BE((i % 4) * 800 - 1200, i * 9 + 1);
    bytes.writeInt16BE(i < 4 ? -800 : 800, i * 9 + 3);
    bytes.writeUInt32BE(47389175 * (i + 1), i * 9 + 5);
  }
  const full = url + "#garden1=" + bytes.toString("base64url");
  const fullMap = await visit(full);
  await fullMap.click("#weather");
  await fullMap.click("#invite summary");
  await fullMap.locator("#worldQR").waitFor();
  await fullMap.locator("#worldQR").evaluate((img) => img.decode());
  assert.equal(await fullMap.inputValue("#shareLink"), full);
  console.log(
    "Eight sites",
    execFileSync("python", ["scripts/scan-wild-magic.py", full], {
      input: await fullMap.screenshot(),
      encoding: "utf8",
    }),
  );
  await fullMap.close();
  const pair = Buffer.from(bytes.subarray(0, 18));
  pair.writeInt16BE(700, 1);
  pair.writeInt16BE(600, 3);
  pair.writeInt16BE(0, 10);
  pair.writeInt16BE(600, 12);
  const pairURL = url + "#garden1=" + pair.toString("base64url");
  const explorer = await visit(pairURL);
  const guide = explorer.locator("#hint");
  await guide.filter({ hasText: "探訪 1/2" }).waitFor();
  await guide.click();
  assert(await explorer.locator("#postcard").isHidden());
  assert.match(await explorer.innerText("#visitNext"), /鳳凰花田.*7 m/);
  assert.doesNotMatch(
    await explorer.innerText("#entries"),
    /鳳凰花田.*森 術起手/,
  );
  await explorer.click("#visitNext");
  await guide.filter({ hasText: "探訪完成 2/2" }).waitFor({ timeout: 10000 });
  await guide.click();
  assert(await explorer.locator("#visitNext").isHidden());
  assert.match(await explorer.innerText("#postcard"), /2 站明信片/);
  const saving = explorer.waitForEvent("download");
  await explorer.click("#postcard");
  const card = await saving;
  assert.match(card.suggestedFilename(), /-postcard.*[.]png$/);
  const chunks = [];
  for await (const chunk of await card.createReadStream()) chunks.push(chunk);
  const png = Buffer.concat(chunks);
  assert.equal(png.readUInt32BE(16), 1920);
  assert.equal(png.readUInt32BE(20), 1080);
  const qrSaving = explorer.waitForEvent("download");
  await explorer.click("#inviteCard");
  const invitation = await qrSaving;
  assert.match(invitation.suggestedFilename(), /-postcard-qr/);
  const parts = [];
  for await (const part of await invitation.createReadStream())
    parts.push(part);
  console.log(
    "Postcard",
    execFileSync("python", ["scripts/scan-wild-magic.py", pairURL], {
      input: Buffer.concat(parts),
      encoding: "utf8",
    }),
  );
  if (process.env.CARD_SHOT) await card.saveAs(process.env.CARD_SHOT);
  assert.match(await explorer.innerText("#entries"), /✓ 冰晶湖/);
  assert.match(await explorer.innerText("#entries"), /鳳凰花田.*森 術起手/);
  await explorer.click("#bookHeader button");
  await guide.filter({ hasText: "圖鑑 0/6" }).waitFor({ timeout: 12000 });
  await explorer.click("#weather");
  assert.equal(await explorer.inputValue("#shareLink"), pairURL);
  await explorer.click("#worldHeader button");
  await guide.click();
  await explorer.click("#findClearing");
  await explorer
    .locator("#status")
    .filter({ hasText: "抵達施法空地" })
    .waitFor({ timeout: 10000 });
  assert.match(await guide.innerText(), /鳳凰花田 · 先施放「森」/);
  await explorer.locator("#spells .opener").click();
  await guide.filter({ hasText: "森 → 焰" }).waitFor({ timeout: 3000 });
  assert.equal(await explorer.locator("#spells .opener").count(), 0);
  assert.equal(await explorer.locator("#spells .followUp").innerText(), "焰");
  assert.doesNotMatch(await guide.innerText(), /將取代/);
  await explorer.keyboard.press("1");
  await guide.filter({ hasText: "新發現" }).waitFor({ timeout: 3000 });
  await explorer.click("#weather");
  const extended = await explorer.inputValue("#shareLink");
  assert(
    extended.startsWith(pairURL) && extended.length === pairURL.length + 12,
  );
  console.log("Visitor planted a third site without replacing either original");
  await explorer.close();
  console.log("Visitor navigation, completion and clean reshare passed");
  const guest = await visit(link);
  await guest.locator("#hint").filter({ hasText: "0/6" }).waitFor();
  await guest.click("#hint");
  assert.match(await guest.innerText("#entries"), /冰晶湖.*來訪地景/);
  await guest.click("#bookHeader button");
  await guest.click("#weather");
  assert.equal(await guest.inputValue("#shareLink"), link);
  await guest.click("#worldHeader button");
  await guest.click("#challengeMenu");
  assert.equal(await guest.inputValue("#shareLink"), url + "&challenge=stars");
  await guest.click("#worldHeader button");
  await guest.goto(full);
  await guest.click("#weather");
  assert.equal(await guest.inputValue("#shareLink"), full);
  await guest.goBack();
  await guest.locator("#world").waitFor({ state: "hidden", timeout: 3000 });
  await guest.click("#weather");
  assert.equal(await guest.inputValue("#shareLink"), link);
  await guest.click("#worldHeader button");
  await guest.goForward();
  await guest.click("#weather");
  assert.equal(await guest.inputValue("#shareLink"), full);
  await guest.click("#worldHeader button");
  await guest.goto(url + "#garden1=broken");
  await guest.click("#weather");
  assert.equal(await guest.inputValue("#shareLink"), full);
  console.log(
    "Same-tab visits, history navigation and malformed link protection passed",
  );
  console.log(
    "Visitor layout, discovery isolation, reshare and challenge separation passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
