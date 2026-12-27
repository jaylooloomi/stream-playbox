import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await createServer({
  configFile: false,
  server: { host: "127.0.0.1", port: 0, hmr: false },
  plugins: [
    {
      name: "shadow-test",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/games/wild-magic/main.js")) return;
        return code
          .replace("r.setAnimationLoop((now) => {", "const frame=(now)=>{")
          .replaceAll("resolution.low", "window.low")
          .replace(
            /\}\);\s*$/,
            `};
auto=false;
window.step=(low,action)=>{
  window.low=low;
  if(action==="next")reset();
  if(action==="inside")pos.copy(layout.towers[0].p);
  let draws=0;
  scene.traverse(m=>{if(m.isMesh)m.onBeforeShadow=()=>draws++});
  frame(prev+50);
  return {draws,casters:movingCasters.filter(m=>m.castShadow).length};
};`,
          );
      },
    },
  ],
});
await server.listen();
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.goto(server.resolvedUrls.local[0] + "games/wild-magic/?seed=000123");
  const rows = await p.evaluate(() => [
    step(false),
    step(true),
    step(true),
    step(true, "inside"),
    step(true),
    step(true, "next"),
    step(false),
  ]);
  console.table(rows);
  assert(rows[0].casters > 0);
  for (const i of [1, 2, 3, 4, 5]) assert.equal(rows[i].casters, 0);
  for (const i of [2, 4]) assert.equal(rows[i].draws, 0);
  for (const i of [0, 1, 3, 5, 6]) assert(rows[i].draws > 0);
  assert.equal(rows[6].casters, rows[0].casters);
} finally {
  await b.close();
  await server.close();
}
