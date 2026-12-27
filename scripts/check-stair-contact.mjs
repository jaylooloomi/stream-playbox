import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const root = "src/stair-loop/";
const main = readFileSync(root + "main.ts", "utf8");
function between(a, b, offset = 0) {
  const start = main.indexOf(a, offset),
    end = main.indexOf(b, start);
  if (start < 0 || end < 0) throw Error(a);
  return main.slice(start, end);
}
// Exercise the actual articulated pose and part transforms with the WebGL
// shell removed. Stub only paint, UI and sound, never game motion.
const data = await build({
  bundle: true,
  write: false,
  platform: "node",
  stdin: {
    loader: "ts",
    resolveDir: root,
    contents: `
import * as T from "three";
import {colors,hatFor} from "./stars";
import {Derby} from "./story";
import {smooth,travelTime,climb,stunt,chooseTrick,hinge} from "./motion";
import {routes,createPath,waveTiming,trackPoint,slidePosition,railTangent,stuntWindow} from "./routes";
const V=T.Vector3,slideDir=new V(), lookAhead=new V(), edgePoint=new V(),forward=new V(1,0,0),white=0,navy=0,gold=0;
function oval(parent,c,x,y,z,a,b,d){
 const m=new T.Object3D();m.position.set(x,y,z);m.scale.set(a,b,d);parent.add(m);return m;
}
${between("function penguin", "const birds =")}
export function simulation(index){
 let state=1;
 Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const birds=Array.from({length:15},(_,i)=>penguin(i));
 const route=routes[index],path=createPath(route),[launch,landing]=stuntWindow(route);
 const sound=undefined;
 const current={timing:index===2?waveTiming(path):undefined};
 const race=new Derby(),s=undefined,count=15,r=1,cadence=1,featured=undefined,paused=false,cheerTime=1;
 const el=()=>({}),shadows={begin(){},stairs(){},slide(){}};let laps=0;
 for(const b of birds)b.phase=b.lastTime=b.id*20/15;
 race.begin(0,1,20/15);
 function frame(seconds){
 const dt=seconds*220/52;
 ${between("  for (const b of birds) {", "  cheerStars.visible =", main.indexOf("renderer.setAnimationLoop"))}
 for(const b of birds)b.root.updateMatrixWorld();
 }
 return {frame,birds,race,id:route.id};
}
`,
  },
});
const mod = {};
new Function("module", "require", data.outputFiles[0].text)(
  mod,
  createRequire(import.meta.url),
);
const { simulation } = mod.exports;
const dot = (a, b, c) => a * a + b * b + c * c;
function bounds(part) {
  const m = part.matrixWorld.elements;
  return [
    m[12],
    m[13],
    m[14],
    Math.sqrt(dot(m[0], m[4], m[8])),
    Math.sqrt(dot(m[1], m[5], m[9])),
    Math.sqrt(dot(m[2], m[6], m[10])),
    m,
  ];
}
function radius(m, x, y, z) {
  return Math.sqrt(
    dot(
      x * m[0] + y * m[1] + z * m[2],
      x * m[4] + y * m[5] + z * m[6],
      x * m[8] + y * m[9] + z * m[10],
    ),
  );
}
function overlaps(a, b) {
  const x = a[0] - b[0],
    y = a[1] - b[1],
    z = a[2] - b[2];
  if (
    Math.abs(x) >= a[3] + b[3] - 1e-7 ||
    Math.abs(y) >= a[4] + b[4] - 1e-7 ||
    Math.abs(z) >= a[5] + b[5] - 1e-7
  )
    return false;
  if (!b[6]) {
    // Support along the line from the nearest point on the stair box.
    const u = Math.sign(x) * Math.max(0, Math.abs(x) - b[3]),
      v = Math.sign(y) * Math.max(0, Math.abs(y) - b[4]),
      w = Math.sign(z) * Math.max(0, Math.abs(z) - b[5]);
    return dot(u, v, w) < radius(a[6], u, v, w) || dot(u, v, w) === 0;
  }
  return dot(x, y, z) < radius(a[6], x, y, z) + radius(b[6], x, y, z);
}
function union(parts) {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const part of parts)
    for (let i = 0; i < 3; i++) {
      box[i] = Math.min(box[i], part[i] - part[i + 3]);
      box[i + 3] = Math.max(box[i + 3], part[i] + part[i + 3]);
    }
  return box;
}
function intersects(a, b) {
  for (let i = 0; i < 3; i++)
    if (a[i] > b[i + 3] || b[i] > a[i + 3]) return false;
  return true;
}
for (let i = 0; i < 3; i++) {
  const { birds, race, frame, id } = simulation(i);
  let frames = 0,
    pairs = 0,
    stairs = 0;
  const hits = {},
    cases = {};
  const steps = Array.from({ length: 11 }, (_, k) => [
    k * 0.8 - 4,
    (k * 0.32 - 0.18) / 2,
    -1.99,
    0.4,
    (k * 0.32 + 0.18) / 2,
    1.23,
  ]);
  while (race.round <= Number(process.argv[2] || 200)) {
    frame(1 / 60);
    frames++;
    const parts = birds.map((b) => b.body.children.map(bounds));
    const boxes = parts.map(union);
    for (const a of birds) {
      const p = a.root.position;
      if (boxes[a.id][2] < -0.76 && boxes[a.id][1] < 3.2)
        for (let k = 0; k < 11; k++) {
          const step = steps[k];
          if (
            boxes[a.id][0] >= step[0] + 0.4 ||
            boxes[a.id][3] <= step[0] - 0.4
          )
            continue;
          const part = parts[a.id].findIndex((part) => overlaps(part, step));
          if (part >= 0) {
            stairs++;
            const key = "step-" + part;
            hits[key] = (hits[key] || 0) + 1;
            cases[key] ??= [frames, a.id, a.lastTime, k];
          }
        }
      for (let j = 0; j < a.id; j++) {
        const q = birds[j].root.position;
        if (
          p.distanceToSquared(q) > 10 ||
          Math.abs(p.x - q.x) > 2.9 ||
          Math.abs(p.z - q.z) > 2.9
        )
          continue;
        if (!intersects(boxes[a.id], boxes[j])) continue;
        const part = parts[a.id].findIndex((part) =>
          parts[j].some((other) => overlaps(part, other)),
        );
        if (part >= 0) {
          pairs++;
          const key = "pair-" + part;
          hits[key] = (hits[key] || 0) + 1;
          cases[key] ??= [frames, a.id, a.lastTime, j, birds[j].lastTime];
        }
      }
    }
  }
  console.log(JSON.stringify({ id, frames, pairs, stairs, hits, cases }));
}
