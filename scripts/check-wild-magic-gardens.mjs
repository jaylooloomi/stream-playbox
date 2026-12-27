import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const compare = process.argv.includes("--compare");
const native = process.argv.includes("--native");
const server = await createServer({
  configFile: false,
  server: { host: "127.0.0.1", port: 0, hmr: false },
  plugins: [
    {
      name: "garden-stress",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/games/wild-magic/habitats.js"))
          return code.replace(
            "const patches = [],",
            "const patches = window.patches = [],",
          );
        if (!id.endsWith("/games/wild-magic/main.js")) return;
        return code
          .replace(
            "reduced.matches, cam);",
            "reduced.matches, culled ? cam : undefined);",
          )
          .replace(
            "r.setAnimationLoop((now) => {",
            `
auto=false;
const pairs=[[4,0],[3,1],[5,2],[1,3],[0,4],[2,5],[4,0],[0,4]];
pairs.forEach(([a,b],i)=>{
const point=new V(14*Math.sin(i*PI/4),0,6+14*Math.cos(i*PI/4));
garden.cast(a,point,0,names,gardenRandom);
garden.cast(b,point,0,names,gardenRandom);
});
window.samples=[];
r.setAnimationLoop((now) => {
const view = Math.floor(time/2);
angle=view*PI/2;
const culled = ${!compare} || (window.samples.length % 4 === 0 || window.samples.length % 4 === 3);
const versions=window.patches.map(p=>p.motes.instanceMatrix.version);
`,
          )
          .replace(
            /r\.render\(scene, cam\);(?=\s*\}\);\s*$)/,
            `
r.render(scene, cam);
if(view>=1)window.samples.push({view,culled,ms:frameMs,width:canvas.width,low:resolution.low,calls:r.info.render.calls,triangles:r.info.render.triangles,updates:window.patches.filter((p,i)=>p.motes.instanceMatrix.version!==versions[i]).length})
`,
          );
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && m.text().includes("Shader"))
      errors.push(m.text());
  });
  await page.goto(
    server.resolvedUrls.local[0] +
      "games/wild-magic/?seed=000123" +
      (native ? "&quality=native" : ""),
  );
  await page.waitForFunction(() => window.samples?.at(-1)?.view >= 5, null, {
    timeout: 60000,
  });
  const { count, data } = await page.evaluate(() => ({
    count: window.patches.length,
    data: window.samples,
  }));
  assert.equal(count, 8);
  assert.deepEqual(errors, []);
  for (let i = 1; i <= 4; i++) {
    const rows = data.filter((r) => r.view === i && r.culled);
    const baseline = data.filter((r) => r.view === i && !r.culled);
    assert(rows.length && (!compare || baseline.length));
    assert(baseline.every((r) => r.updates === 8));
    assert(rows.every((r) => r.updates > 0 && r.updates < 8));
    const avg = (k) => rows.reduce((n, r) => n + r[k], 0) / rows.length;
    console.log({
      view: i,
      quality: native ? "native" : "adaptive",
      width: rows.at(-1).width,
      low: rows.at(-1).low,
      p95ms: Math.round(
        rows.map((r) => r.ms).sort((a, b) => a - b)[
          Math.ceil(rows.length * 0.95) - 1
        ],
      ),
      updates: avg("updates"),
      calls: Math.round(avg("calls")),
      triangles: Math.round(avg("triangles")),
      intervalFPS: Math.round(
        (1000 * (rows.length + baseline.length)) /
          [...rows, ...baseline].reduce((n, r) => n + r.ms, 0),
      ),
      savedCalls:
        compare &&
        Math.round(
          baseline.reduce((n, r) => n + r.calls, 0) / baseline.length -
            avg("calls"),
        ),
    });
  }
} finally {
  await browser.close();
  await server.close();
}
