import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  // Cold start exercises initialization paths that resizing after boot misses.
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 320, height: 568 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  await p.route("**/games/wild-magic/main.js*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace("r.setAnimationLoop((now) => {", "const frame=(now)=>{")
      .split("//# sourceMappingURL")[0]
      .trimEnd()
      .replace(
        /\}\);$/,
        `};
openingAge=99;
window.heldReset=()=>{
  const before=angle;
  reset(15,true);
  frame(prev+16);
  return angle===before;
};
window.handoff=()=>{
  replay(123,true);
  cameraTime=9;
  const step=()=>{
    frame(prev+16);
    return [Math.hypot(cam.position.x-pos.x,cam.position.z-pos.z),cam.position.y-lift];
  };
  const tour=step();
  $("auto").click();
  const manual=step();
  for(let i=0;i<15;i++) frame(prev+80);
  const settled=step();
  $("auto").click();
  return {tour,manual,settled,resumed:step()};
};
window.probe=(seed,continued)=>{
if(!continued) round=0;
else cameraTime+=37;
reset(seed,continued);
frame(prev+16);
const s=remainingShrines()[0];
const ndc=s.stone.position.clone().project(cam);
const x=Math.round((1+ndc.x)*innerWidth/2),y=Math.round((1-ndc.y)*innerHeight/2);
const ray=new T.Raycaster();
ray.setFromCamera(ndc,cam);
const hit=pickDestination(ray,floor,shrines,village.chambers)===s.p;
const header=document.querySelector('header');
const rect=header.getBoundingClientRect();
const el=x>=rect.left && x<=rect.right && y>=rect.top && y<=rect.bottom ? header : document.elementFromPoint(x,y);
return {seed,continued,i:s.i,x,y,hit,overlay:el===canvas?'':el?.outerHTML.slice(0,40)??'outside'};
};`,
      );
    await route.fulfill({ response, body });
  });
  await p.goto("http://localhost:5199/games/wild-magic/?seed=000123");
  assert.deepEqual(errors, []);
  const failures = [];
  for (const [width, height] of [
    [768, 1024],
    [320, 568],
    [390, 844],
    [412, 915],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForFunction(
      ([w, h]) => {
        const canvas = document.querySelector("body > canvas:not(#radar)");
        return (
          innerWidth === w &&
          innerHeight === h &&
          canvas.style.width === w + "px" &&
          canvas.style.height === h + "px"
        );
      },
      [width, height],
      { timeout: 5000 },
    );
    for (const reducedMotion of ["no-preference", "reduce"]) {
      await p.emulateMedia({ reducedMotion });
      const rows = await p.evaluate(() => {
        const seeds = [0, 1, 3, 5, 6, 9];
        return [false, true].flatMap((continued) =>
          seeds.map((seed) => window.probe(seed, continued)),
        );
      });
      assert.equal(new Set(rows.map((r) => r.i)).size, 6);
      console.log(
        width,
        reducedMotion,
        rows.map((r) => r.y),
      );
      failures.push(
        ...rows
          .filter((r) => !r.hit || r.overlay)
          .map((r) => ({ width, reducedMotion, ...r })),
      );
    }
  }
  console.log(
    "Blocked targets",
    failures.length,
    "on later rounds",
    failures.filter((f) => f.continued).length,
  );
  assert.deepEqual(failures, []);
  for (const reducedMotion of ["no-preference", "reduce"]) {
    await p.emulateMedia({ reducedMotion });
    const { tour, manual, settled, resumed } = await p.evaluate(() =>
      window.handoff(),
    );
    const delta = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    console.log(reducedMotion, {
      out: delta(tour, manual),
      back: delta(settled, resumed),
    });
    assert(delta(tour, manual) < 0.25 && delta(settled, resumed) < 0.25);
    assert(delta(settled, [9, 5.94]) < 0.01);
    if (reducedMotion === "reduce") assert(delta(tour, settled) < 0.001);
  }
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.mouse.move(200, 400);
  await p.mouse.down();
  await p.mouse.move(290, 440, { steps: 4 });
  assert(await p.evaluate(() => window.heldReset()));
  await p.mouse.up();
  assert(await p.evaluate(() => window.heldReset()));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
