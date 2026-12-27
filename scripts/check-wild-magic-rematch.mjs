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
window.cleanReplay=()=>{
 const step=()=>frame(prev+80);
 const initial=round;
 cleanView(true);
 for(let i=0;i<1500 && shrines.filter(s=>s.done).length<4;i++) step();
 if(round!==initial || star.progress.attempts!==1 || star.showing) throw Error("Hidden cue skipped or exposed");
 cleanView(false);
 for(let i=0;i<80 && !star.progress.ready;i++) step();
 if(!star.progress.ready) throw Error("Missing first cue");
 const progress=star.progress.progress;
 cleanView(true);
 for(let i=0;i<35;i++) step();
 cleanView(false);
 step();
 if(Math.abs(progress-star.progress.progress)>0.001) throw Error("Hidden timer advanced");
 $("catch").click();
 for(let i=0;i<80 && !star.progress.ready;i++) step();
 if(star.progress.attempts!==2 || !star.progress.ready || star.progress.stars!==1) throw Error("Lost queued cue");
 cleanView(true);
 for(let i=0;i<1500 && round===initial;i++) step();
 if(round===initial) throw Error("Clean tour did not loop");
};
window.finish=(score)=>{
 const initial=round;
 const tips=[];
 for(let n=0;n<2000;n++){
 frame(prev+80);
 if(round!==initial) throw Error("Skipped result");
 const cue=star.progress;
 if(n%20===0 || cue.active && cue.progress===0){
   const bars=[...document.querySelectorAll("#mission.challengeRoute i")];
   const done=shrines.filter(s=>s.done).length;
   if(bars.length!==6 || bars.some((bar,i)=>bar.classList.contains("lit")!==(i<done))) throw Error("Route out of sequence");
   if(bars.filter(bar=>bar.classList.contains("caught")).length!==cue.stars) throw Error("Incorrect earned stars");
 }
 if(cue.active && cue.progress===0) tips.push($("catch").innerText);
 if(cue.ready && $("catch").innerText.includes("上次")) throw Error("Reminder obscures input");
 const late=score===1 && cue.attempts===3;
 if(cue.active && (late ? cue.timingError>0.2 : cue.attempts>score || cue.ready)) $("catch").click();
 if(star.completed){$("weather").click();return tips;}
 }
 throw Error("Tour stalled");
};`,
      )
      .replaceAll("r.render(scene, cam);", "scene.updateMatrixWorld();");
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
  const tips = await p.evaluate(() => window.finish(3));
  console.log(tips);
  assert.equal(tips.length, 3);
  assert.doesNotMatch(tips[0], /上次/);
  assert.match(tips[1], /上次早 .*秒 · 看金框/);
  assert.match(tips[2], /上次晚 .*秒 · 看金框/);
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
  const fresh = await p.evaluate(() => window.finish(2));
  assert.doesNotMatch(fresh.join(""), /上次/);
  assert(await comparison.isHidden());
  assert.equal(await p.locator("#starRecap small").count(), 0);
  await p.locator("#replayStars").tap();
  await p.evaluate(() => window.cleanReplay());
  console.log("Hidden cue, frozen timing, queued shrine and clean loop passed");
} finally {
  await b.close();
}
