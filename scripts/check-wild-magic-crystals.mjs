import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  p.on("pageerror", (e) => console.log(e.message));
  await p.route("**/games/wild-magic/main.js*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace("r.setAnimationLoop((now) => {", "const frame=(now)=>{")
      .split("//# sourceMappingURL")[0]
      .trimEnd()
      .replace(
        /\}\);$/,
        `};
window.inspectStone=(i)=>{
auto=false;
frame(prev+50);
const s=shrines[i];
cam.position.copy(s.p).add(new V(2,2.7,4));
cam.lookAt(s.stone.position);
s.stone.rotation.y=.44;
r.render(scene,cam);
const ray=new T.Raycaster();
ray.setFromCamera({x:0,y:0},cam);
const picked=pickDestination(ray,floor,shrines,village.chambers);
const gl=r.getContext(),data=new Uint8Array(48*48*4);
gl.readPixels(296,176,48,48,gl.RGBA,gl.UNSIGNED_BYTE,data);
let min=255,max=0;
for(let j=0;j<data.length;j+=4){
const brightness=(data[j]+data[j+1]+data[j+2])/3;
min=Math.min(min,brightness);
max=Math.max(max,brightness);
}
cam.position.copy(s.p).add(new V(1,1.3,3.1));
const emblem=s.p.clone().add(new V(1,0,3.1).setLength(1.08));
emblem.y=.37;
cam.lookAt(emblem);
cam.updateMatrixWorld();
ray.setFromCamera({x:0,y:0},cam);
const base=pickDestination(ray,floor,shrines,village.chambers);
if(ray.intersectObject(bands,false)[0]?.instanceId!==i) throw Error("Missed shrine emblem "+i);
return {spell:names[i],base:base===s.p,picked:picked===s.p,color:s.stone.material.color.getHex()===colors[i],contrast:max-min};
};`,
      );
    await route.fulfill({ response, body });
  });
  await p.goto("http://localhost:5199/games/wild-magic/?seed=000123&clean=1");
  for (let i = 0; i < 6; i++) {
    const row = await p.evaluate((index) => window.inspectStone(index), i);
    console.log(row);
    assert(row.base && row.picked && row.color && row.contrast > 20);
  }
} finally {
  await b.close();
}
