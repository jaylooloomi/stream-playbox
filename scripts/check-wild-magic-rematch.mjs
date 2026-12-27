import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
  });
  await p.route("**/games/wild-magic/main.js*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace("r.setAnimationLoop((now) => {", "const frame=(now)=>{")
      .split("//# sourceMappingURL")[0]
      .trimEnd()
      .replace(
        /\}\);$/,
        `};
window.startAngle=()=>angle;
window.finish=(score)=>{
 const initial=round;
 for(let n=0;n<2000;n++){
 frame(prev+80);
 if(round!==initial) throw Error("Skipped result");
 const cue=star.progress;
 if(cue.active && (cue.attempts>score || cue.ready)) $("catch").click();
 if(star.completed){$("weather").click();return;}
 }
 throw Error("Tour stalled");
};`,
      )
      .replace("r.render(scene, cam);", "scene.updateMatrixWorld();");
    await route.fulfill({ response, body });
  });
  await p.goto(
    "http://localhost:5199/games/wild-magic/?seed=000123&challenge=stars",
  );
  const comparison = p.locator("#starComparison");
  const opening = await p.evaluate(() => window.startAngle());
  await p.evaluate(() => window.finish(1));
  assert(await comparison.isHidden());
  await p.locator("#replayStars").tap();
  assert.equal(await p.evaluate(() => window.startAngle()), opening);
  await p.evaluate(() => window.finish(3));
  assert.match(await comparison.innerText(), /1\/3 → 本次 3\/3/);
  const cells = await p.locator("#starRecap > span").allInnerTexts();
  console.log(cells);
  assert.match(cells[1], /接住\s*上次 早/);
  assert(
    await p
      .locator("#world")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await p.locator("#worldHeader button").tap();
  await p.locator("#weather").tap();
  assert.match(await comparison.innerText(), /1\/3 → 本次 3\/3/);
  await p.locator("#worldCode").fill("000054");
  await p.locator("#joinStars").tap();
  await p.evaluate(() => window.finish(2));
  assert(await comparison.isHidden());
  assert.equal(await p.locator("#starRecap small").count(), 0);
} finally {
  await b.close();
}
