import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const url =
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=000123";
  const fresh = async () => {
    const p = await browser.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(10000);
    await p.goto(url);
    await p.locator("#hint").waitFor();
    return p;
  };
  const menu = async (p) => {
    await p.locator("#weather").tap();
    await p.locator("#gardenFiles summary").tap();
  };
  const maker = await fresh();
  await maker.keyboard.press("4");
  await maker.keyboard.press("2");
  await menu(maker);
  const original = await maker.inputValue("#shareLink");
  assert(original.includes("#garden1="));
  const download = maker.waitForEvent("download");
  await maker.locator("#exportGarden").tap();
  const file = await download;
  assert.equal(file.suggestedFilename(), "wild-magic-000123.json");
  const bytes = [];
  for await (const chunk of await file.createReadStream()) bytes.push(chunk);
  const buffer = Buffer.concat(bytes);
  await maker.close();
  const guest = await fresh();
  await menu(guest);
  assert(await guest.locator("#exportGarden").isDisabled());
  const select = async (data) => {
    const chooser = guest.waitForEvent("filechooser");
    await guest.locator("#chooseGarden").tap();
    await (
      await chooser
    ).setFiles({
      name: "world.json",
      mimeType: "application/json",
      buffer: data,
    });
  };
  for (const invalid of [
    Buffer.from("{}"),
    Buffer.alloc(2049),
    Buffer.from("{"),
  ]) {
    await select(invalid);
    await guest
      .locator("#gardenPreview")
      .filter({ hasText: "無法讀取" })
      .waitFor();
    assert(await guest.locator("#loadGarden").isHidden());
    assert(await guest.locator("#visitGarden").isHidden());
  }
  await select(buffer);
  await guest
    .locator("#gardenPreview")
    .filter({ hasText: "世界 000123 · 1 片地景" })
    .waitFor();
  assert.notEqual(await guest.inputValue("#shareLink"), original);
  assert.match(await guest.innerText("#gardenPreview"), /冰晶湖/);
  assert(
    await guest
      .locator("#world")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await guest.locator("#visitGarden").tap();
  await guest.locator("#status").filter({ hasText: "抵達冰晶湖" }).waitFor();
  await guest.locator("#hint").tap();
  assert.match(await guest.innerText("#entries"), /冰晶湖.*星 術起手/);
  await guest.locator("#bookHeader button").tap();
  await guest.locator("#next").tap();
  await menu(guest);
  assert(await guest.locator("#restoreGarden").isHidden());
  await select(buffer);
  await guest.locator("#loadGarden").tap();
  await guest.locator("#status").filter({ hasText: "冰晶湖" }).waitFor();
  await guest.locator("#hint").filter({ hasText: "六景同堂 1/6" }).waitFor();
  assert.deepEqual(
    await guest.evaluate(() =>
      Object.keys(localStorage).filter((k) =>
        k.startsWith("wild-magic.discoveries.v1"),
      ),
    ),
    [],
  );
  await menu(guest);
  assert.equal(await guest.inputValue("#shareLink"), original);
  await guest.reload();
  await guest.locator("#weather").tap();
  await guest.locator("#restoreGarden").tap();
  await menu(guest);
  assert.equal(await guest.inputValue("#shareLink"), original);
  const full = Buffer.alloc(72);
  for (const [i, id] of [0, 1, 2, 3, 4, 1, 2, 3].entries()) {
    full.writeUInt8(id, 9 * i);
    full.writeInt16BE((i % 4) * 700 - 1400, 9 * i + 1);
    full.writeInt16BE(i < 4 ? -100 : 600, 9 * i + 3);
  }
  await select(
    Buffer.from(
      JSON.stringify({
        ...JSON.parse(buffer.toString()),
        layout: "#garden1=" + full.toString("base64url"),
      }),
    ),
  );
  await guest.locator("#loadGarden").tap();
  await guest.locator("#status").filter({ hasText: "抵達浮星群島" }).waitFor();
  await guest.locator("#hint").tap();
  assert.match(await guest.innerText("#expandGarden"), /冰晶湖 #1/);
  await guest.locator("#expandGarden").tap();
  await guest.locator("#status").filter({ hasText: "抵達施法空地" }).waitFor();
  assert.equal(await guest.innerText("#spells .opener"), "日");
  await guest.locator("#spells .opener").tap();
  await guest.locator("#hint").filter({ hasText: "將取代冰晶湖 #1" }).waitFor();
  await guest.locator("#spells .followUp").tap();
  await guest.locator("#hint").tap();
  assert.match(await guest.innerText("#bookHeading"), /六景同堂 6\/6/);
  assert.match(await guest.innerText("#entries"), /鳳凰花田/);
  console.log(
    "Cross-session download, validation, confirmation, layout and collection isolation passed",
  );
} finally {
  await browser.close();
}
