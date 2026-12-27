// Run with Node after installing Playwright and Chrome. Only the local test
// server instruments the animation loop. Production builds have no test hooks.
import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const interactive = process.argv.includes("--stars");
const spectator = process.argv.includes("--spectator");
const resume = process.argv.includes("--resume");
const rush = process.argv.includes("--rush");
if (rush) assert(spectator || interactive);
assert([interactive, spectator, resume].filter(Boolean).length <= 1);
const rounds = Number(process.argv[2] ?? 20);
assert(Number.isSafeInteger(rounds) && rounds >= 2);
const server = await createServer({
  configFile: false,
  cacheDir: "node_modules/.vite-tour",
  server: { host: "127.0.0.1", port: 0, hmr: false },
  plugins: [
    {
      name: "tour-sampler",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/games/wild-magic/main.js")) return;
        const loop = "r.setAnimationLoop((now) => {",
          draw = /drawFrame\(\);(?=\s*\}\);\s*$)/;
        assert(code.includes(loop) && draw.test(code));
        return code
          .replace(loop, "let sample=false; const advance = (now) => {")
          .replace(
            draw,
            "if(sample){r.shadowMap.needsUpdate=true; r.render(scene, cam); samples++; triangles+=r.info.render.triangles; calls+=r.info.render.calls;}",
          )
          .trimEnd()
          .replace(
            /\}\);$/,
            `};
 let samples, triangles, calls;
 const initialParts=shrines.flatMap(s=>[s.stone,s.halo,s.beam]);
 let prompts=0;
 const effect=sound.effect;
 sound.effect=(name,...args)=>{
   if(name==="starReady") prompts++;
   effect(name,...args);
 };
 window.runTour=()=>{
 prompts=0;
 samples=triangles=calls=0;
 const initial=round, worldSeed=seed; let catches=0;
 const cues=new Set();
 let frames=0, seen=0, visited="";
 while(round===initial){
 if(++frames>2250)throw Error("Tour stalled at "+seed+" / "+seen+" shrines");
 const done=shrines.filter(s=>s.done).length;
 if(${rush} && (frames===1 || done>seen)){
   if(done<6) window.dispatchEvent(new KeyboardEvent("keydown",{key:"e"}));
   else $("auto").click();
 }
 const before=star.progress;
 if(done>seen) visited+=shrines.find(s=>s.done && !visited.includes(String(s.i))).i;
 if(${resume} && initial===1 && (done===2 || done===4) && seen<done){
   const toggle=()=>window.dispatchEvent(new KeyboardEvent("keydown",{key:"h"}));
   const visible=id=>$(id).getClientRects().length>0;
   if(["radar","hint","status","spells"].some(visible)) throw Error("HUD leaked into clean view");
   toggle();
   advance(prev+80);
   if(!visible("status") || !$("status").textContent.includes("第 "+(done+2)+" 壇") || !$("catch").hidden)
     throw Error("Wrong challenge after restoring HUD: "+$("status").textContent);
   toggle();
 }
 sample=frames===1||done>seen;
 seen=done;
 advance(prev+80);
 if(${rush} && star.progress.active) cues.add(star.progress.attempts);
 if(${rush} && before.active && before.progress<.97 && before.attempts!==star.progress.attempts)
   throw Error("Overwritten star "+before.attempts+" at "+before.progress);
 const button=$("catch");
 if(${interactive} && !button.hidden && !button.disabled && button.classList.contains("ready")){
 button.click();
 if(!button.disabled)throw Error("Catch ignored");
 catches++;
 if(catches===3 && !button.textContent.includes("三星全接"))throw Error("Missing perfect tour result");
 }
 }
 if(seen!==6||r.getContext().isContextLost())throw Error("Incomplete tour "+initial);
 if(${rush} && cues.size!==3)throw Error("Missing star cue in "+worldSeed);
 if(prompts!==(${interactive}?2:0))throw Error("Unexpected ready cues: "+prompts);
 const replaced=shrines.flatMap(s=>[s.stone,s.halo,s.beam]).filter((m,i)=>m!==initialParts[i]).length;
 if(shrines.some(s=>s.done||!s.beam.visible||s.halo.rotation.x!==0||
 !s.stone.material.color.equals(new T.Color(colors[s.i]))))
 throw Error("Stale shrine state after reset");
 return {initial,frames,seed:worldSeed,visited,catches,replaced,triangles:Math.round(triangles/samples),calls:Math.round(calls/samples),...r.info.memory,programs:r.info.programs.length};
 };`,
          );
      },
    },
  ],
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  page.on("response", (res) => {
    if (res.status() >= 400) console.error(res.status(), res.url());
  });
  await page.route("**/favicon.ico", (route) => route.fulfill({ status: 204 }));
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(
    server.resolvedUrls.local[0] +
      "games/wild-magic/?seed=" + (process.env.TOUR_SEED ?? "000123") + "&clean=" +
      (interactive || spectator ? 0 : 1) +
      (resume ? "&challenge=stars" : ""),
  );
  await page.waitForFunction(() => typeof window.runTour === "function", null, {
    timeout: 15000,
  });
  const results = [];
  for (let i = 0; i < rounds; i++) {
    const row = await page.evaluate(() => window.runTour());
    assert.equal(row.initial, i + 1);
    assert.equal(row.visited.length, 6);
    assert.notEqual(row.visited, results.at(-1)?.visited);
    assert.equal(row.replaced, 0);
    assert.equal(row.catches, interactive ? 3 : 0);
    const saved = await page.evaluate(() => ({
      retry: !document.getElementById("retryStars").hidden,
      recorded: !document.getElementById("lastTour").hidden,
      score: document.getElementById("replayStars").textContent,
    }));
    assert.equal(saved.retry, interactive);
    assert.equal(saved.recorded, interactive);
    if (interactive)
      assert(
        saved.score.includes("3/3") &&
          saved.score.includes(String(row.seed).padStart(6, "0")),
      );
    results.push(row);
    if (!i || (i + 1) % 10 === 0 || i + 1 === rounds) console.log(row);
    assert.deepEqual(errors, []);
  }
  assert.equal(new Set(results.map((r) => r.seed)).size, rounds);
  for (const key of ["geometries", "textures", "programs"]) {
    const values = results.map((r) => r[key]);
    console.log(key, Math.min(...values), Math.max(...values));
    // Each demonstrated habitat uploads its shared models on first sight, so
    // geometry climbs to a fixed total (43 to 45 over 70 rounds), then stops.
    assert(
      key === "geometries"
        ? Math.max(...values) <= 48
        : Math.max(...values) - Math.min(...values) <= 2,
      key + " count grew beyond expected variation",
    );
  }
} finally {
  await browser?.close();
  await server.close();
}
