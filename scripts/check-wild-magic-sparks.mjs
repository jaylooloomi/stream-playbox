import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("console", (msg) => {
    if (msg.type() === "error" && msg.text().includes("Shader"))
      errors.push(msg.text());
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
window.compare=()=>{
auto=false;
openingAge=99;
frame(prev+50);
const versions=[];
function sample(){
  frame(prev+50);
  versions.push(sparks.instanceColor.version);
}
sample();
sample();
cast(0,false);
sample();
sample();
cast(1,false);
sample();
sample();
const rainbow=sparks.instanceColor.array.slice(0,6);
born=time-3;
sample();
sample();
const idle=sparks.instanceColor.array.slice(0,6);
const gl=r.getContext();
function render(x){
sparks.count=x===null?0:1;
dummy.position.set(x??0,0,-3).applyMatrix4(cam.matrixWorld);
dummy.scale.setScalar(.12);
dummy.updateMatrix();
sparks.setMatrixAt(0,dummy.matrix);
sparks.setColorAt(0,new T.Color(0xff00ff));
sparks.instanceMatrix.needsUpdate=true;
sparks.instanceColor.needsUpdate=true;
r.render(scene,cam);
const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
return pixels;
}
const baseline=render(null);
function diff(x){
const data=render(x);
let count=0;
for(let i=0;i<data.length;i+=4)
if(baseline[i]!==data[i]||baseline[i+1]!==data[i+1]||baseline[i+2]!==data[i+2])count++;
return count;
}
return {centre:diff(0),side:diff(.58),versions,rainbow:[...rainbow],idle:[...idle]};
};`,
      );
    await route.fulfill({ response, body });
  });
  await p.goto("http://localhost:5199/games/wild-magic/?seed=000123");
  const result = await p.evaluate(() => window.compare());
  console.log(result);
  assert.deepEqual(errors, []);
  assert.equal(result.centre, 0);
  assert(result.side > 100);
  const [a, v, c, d, e, f, g, h] = result.versions;
  assert.deepEqual(
    [v, c, d, e, f, g, h],
    [a, a + 1, a + 1, a + 2, a + 2, a + 3, a + 3],
  );
  assert.notDeepEqual(result.rainbow.slice(0, 3), result.rainbow.slice(3));
  assert.deepEqual(result.idle.slice(0, 3), result.idle.slice(3));
} finally {
  await b.close();
}
