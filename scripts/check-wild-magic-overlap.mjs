import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(15000);
  const url = new URL(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/",
  );
  for (const [seed, width, height] of [
    ["000054", 360, 740],
    ["000012", 360, 740],
    ["000054", 480, 320],
  ]) {
    await page.setViewportSize({ width, height });
    url.searchParams.set("seed", seed);
    await page.goto(url.href);
    for (let i = 1; i <= 2; i++) {
      await page.keyboard.press("e");
      await page.waitForFunction(
        (n) => document.querySelectorAll("#mission .lit").length === n,
        i,
      );
    }
    await page.locator("#tower").tap();
    await page.locator("#tower:disabled").waitFor();
    const hint = page.locator("#hint"),
      star = page.locator("#catch");
    console.log(
      await page.innerText("#tower"),
      await page.innerText("#status"),
      await star.innerText(),
    );
    assert(await star.isVisible());
    if (width > height) {
      const bar = await star.boundingBox();
      const spells = await page.locator("#spells").boundingBox();
      assert(bar.y >= height * 0.62 && bar.y + bar.height <= spells.y);
      for (const id of ["auto", "next"]) {
        const side = await page.locator("#" + id).boundingBox();
        assert(side.x >= 0 && side.x + side.width <= width);
        assert(
          Math.abs(side.y + side.height / 2 - spells.y - spells.height / 2) < 1,
        );
      }
    }
    assert(await hint.isHidden());
    assert.match(await page.innerText("#status"), /接星後開始解謎/);
    assert.equal(await page.locator("#spells button:disabled").count(), 6);
    await page.keyboard.press("1");
    if (seed === "000054") await page.locator("#catch.ready").tap();
    await hint.waitFor();
    assert.equal(await page.locator("#spells button:enabled").count(), 6);
    assert.match(
      await hint.innerText(),
      seed === "000054" ? /記住順序.*1/ : /等待金光/,
    );
    console.log(await hint.innerText());
    assert.match(await page.innerText("#tower"), /0 \/ 2/);
    assert(!/有誤|再試|不符/.test(await hint.innerText()));
  }
} finally {
  await browser.close();
}
