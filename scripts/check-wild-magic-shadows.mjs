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
openingAge=99;
window.compareCanopy=()=>{
  // Freeze the simulation and isolate the shared terrain material.
  scene.traverse(m=>{if(m.material && m.material!==matte)m.visible=false});
  const gl=r.getContext();
  function capture(strength){
    breeze.value.set(1,0,strength,2);
    r.shadowMap.needsUpdate=true;
    r.render(scene,cam);
    const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return pixels;
  }
  function compare(){
    const a=capture(0), b=capture(1.5);
    let changed=0;
    for(let i=0;i<a.length;i+=4)
      if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]) changed++;
    return changed;
  }
  cam.position.set(4,3,18);
  cam.lookAt(10,3,32);
  const forest=compare();
  const p=shrines[0].p;
  cam.position.set(p.x,4,p.z);
  cam.lookAt(p);
  return {forest,plinth:compare()};
};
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
  const pixels = await p.evaluate(() => window.compareCanopy());
  console.log("Changed pixels", pixels);
  assert(pixels.forest > 100);
  assert.equal(pixels.plinth, 0);
} finally {
  await b.close();
  await server.close();
}
