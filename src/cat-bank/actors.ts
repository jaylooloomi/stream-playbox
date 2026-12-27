import * as THREE from 'three';
import type { Pose } from './choreography';
import { DECK_Y, DOOR_X } from './layout';

/** 從大網格挑出需要的三角形，並重新打包頂點（只留用得到的）。 */
function subsetGeometry(
  src: THREE.BufferGeometry,
  keepVertex: (i: number) => boolean
): THREE.BufferGeometry {
  const index = src.index!;
  const remap = new Map<number, number>();
  const order: number[] = [];
  const out: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (!tri.every(keepVertex)) continue;
    for (const v of tri) {
      let n = remap.get(v);
      if (n === undefined) {
        n = order.length;
        remap.set(v, n);
        order.push(v);
      }
      out.push(n);
    }
  }
  const geo = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(src.attributes)) {
    const size = attr.itemSize;
    const isJoint = name === 'skinIndex';
    const arr = isJoint ? new Uint16Array(order.length * size) : new Float32Array(order.length * size);
    order.forEach((v, n) => {
      for (let c = 0; c < size; c++) arr[n * size + c] = attr.getComponent(v, c);
    });
    geo.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  geo.setIndex(out);
  return geo;
}

/** 依位置把貼圖接縫拆開的頂點併回同一個編號 */
function weld(pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): number[] {
  const ids = new Map<string, number>();
  return Array.from({ length: pos.count }, (_, i) => {
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => Math.round(v * 5e4)).join();
    if (!ids.has(key)) ids.set(key, ids.size);
    return ids.get(key)!;
  });
}

/** 讀貼圖上某一點的亮度 */
function sampler(map: THREE.Texture | null): (u: number, v: number) => number {
  const N = 512;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  if (map?.image) g.drawImage(map.image as CanvasImageSource, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data;
  const at = (x: number): number => Math.min(N - 1, Math.floor((x - Math.floor(x)) * N));
  return (u, v) => {
    const i = (at(map?.flipY ? 1 - v : v) * N + at(u)) * 4;
    return d[i] + d[i + 1] + d[i + 2];
  };
}

/** 掃描網格有小破洞，會看到身體裡面的暗色：沿著洞口繞一圈，用中心點補滿。大的開口是切面，不補 */
function fillHoles(geo: THREE.BufferGeometry, light: (u: number, v: number) => number, maxEdges = 90): THREE.BufferGeometry {
  const id = weld(geo.attributes.position);
  const index = Array.from(geo.index!.array);
  const edges = new Set<string>();
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) edges.add(`${id[index[i + k]]},${id[index[i + ((k + 1) % 3)]]}`);
  // 只屬於一個三角形的邊就是洞口；補的面要反著走
  // 兩個洞共用一個頂點時，同一點會有好幾條出路，要全部記著
  const next = new Map<number, [number, number][]>();
  for (let i = 0; i < index.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = index[i + k];
      const b = index[i + ((k + 1) % 3)];
      if (id[a] !== id[b] && !edges.has(`${id[b]},${id[a]}`)) next.set(id[b], [...(next.get(id[b]) ?? []), [id[a], b]]);
    }
  }
  const loops: number[][] = [];
  while (next.size) {
    const start = next.keys().next().value!;
    const loop: number[] = [];
    for (let at = start; next.has(at); ) {
      const ways = next.get(at)!;
      const [to, vertex] = ways.pop()!;
      if (!ways.length) next.delete(at);
      loop.push(vertex);
      at = to;
      if (at === start) {
        if (loop.length > 2 && loop.length <= maxEdges) loops.push(loop);
        break;
      }
    }
  }
  // 補丁用洞口裡最亮的那一點上色：破洞都在白胸口，取到旁邊的棕毛會像貼了塊補丁
  const uv = geo.attributes.uv;
  const tint = loops.map((l) => l.reduce((a, b) => (light(uv.getX(b), uv.getY(b)) > light(uv.getX(a), uv.getY(a)) ? b : a)));
  const count = geo.attributes.position.count;
  const added = loops.reduce((n, l) => n + l.length + 1, 0);
  const out = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const size = attr.itemSize;
    const arr = new (attr.array.constructor as Float32ArrayConstructor)((count + added) * size);
    for (let i = 0; i < count; i++) for (let c = 0; c < size; c++) arr[i * size + c] = attr.getComponent(i, c);
    let n = count;
    for (const [li, loop] of loops.entries()) {
      // 補上的面整片用洞口同一點的貼圖座標，跨接縫內插會取到不相干的顏色
      const mean = (c: number): number => loop.reduce((m, v) => m + attr.getComponent(v, c), 0) / loop.length;
      for (const v of [...loop, -1]) {
        for (let c = 0; c < size; c++) arr[n * size + c] = name === 'uv' ? attr.getComponent(tint[li], c) : v < 0 ? mean(c) : attr.getComponent(v, c);
        n++;
      }
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size, attr.normalized));
  }
  let n = count;
  for (const loop of loops) {
    loop.forEach((_, k) => index.push(n + k, n + ((k + 1) % loop.length), n + loop.length));
    n += loop.length + 1;
  }
  out.setIndex(index);
  return out;
}

/** 胸口的掃描網格坑坑疤疤，看起來像揉皺的紙：下巴以下磨平，越往上越保留原樣 */
function smoothChest(geo: THREE.BufferGeometry): void {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const id = weld(pos);
  const near = Array.from({ length: id.reduce((m, v) => Math.max(m, v), 0) + 1 }, () => new Set<number>());
  const index = geo.index!;
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => id[index.getX(i + k)]);
    near[a].add(b).add(c);
    near[b].add(a).add(c);
    near[c].add(a).add(b);
  }
  let at: THREE.Vector3[] = [];
  id.forEach((n, i) => (at[n] ??= new THREE.Vector3().fromBufferAttribute(pos, i)));
  const weight = at.map((v) => (1 - THREE.MathUtils.smoothstep(v.y, 0.255, 0.3)) * 0.6);
  for (let pass = 0; pass < 6; pass++) {
    at = at.map((v, n) => {
      if (weight[n] < 0.01 || !near[n].size) return v;
      const mean = new THREE.Vector3();
      near[n].forEach((m) => mean.add(at[m]));
      return v.clone().lerp(mean.divideScalar(near[n].size), weight[n]);
    });
  }
  // 法線也用併過的點算，接縫才不會浮出來
  const normals = at.map(() => new THREE.Vector3());
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => id[index.getX(i + k)]);
    e1.subVectors(at[b], at[a]).cross(e2.subVectors(at[c], at[a]));
    for (const n of [a, b, c]) normals[n].add(e1);
  }
  const old = new THREE.Vector3();
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  id.forEach((n, i) => {
    pos.setXYZ(i, at[n].x, at[n].y, at[n].z);
    old.fromBufferAttribute(nor, i).lerp(normals[n].normalize(), Math.min(1, weight[n] * 1.25)).normalize();
    nor.setXYZ(i, old.x, old.y, old.z);
  });
}

const X = new THREE.Vector3(1, 0, 0);
const DOWN = new THREE.Vector3(0, -1, 0);

/* ───────────────────────────── 貓 ───────────────────────────── */

/**
 * 模型沒有表情骨架，直接在著色器裡把眼睛表面塗成毛色眼皮。
 * 座標是「頭骨為原點、轉回正面」後量到的兩眼中心與半徑。
 */
/** 花色：[暗處顏色, 亮處顏色]；null 是原本的虎斑 */
export const COATS: readonly { name: string; at: number; ramp: [number, number] | null }[] = [
  { name: '虎斑', at: 0, ramp: null },
  { name: '橘貓', at: 40, ramp: [0x5a1e06, 0xffb563] },
  { name: '黑貓', at: 120, ramp: [0x08080b, 0x3e3e4a] },
  { name: '奶油', at: 300, ramp: [0x8a6a4a, 0xfff1d8] },
  { name: '藍灰', at: 800, ramp: [0x2a323c, 0xaab6c4] },
];

function addFace(material: THREE.MeshStandardMaterial, face: Record<'lid' | 'mouth' | 'pupil' | 'coat', { value: number }>, dark: { value: THREE.Color }, light: { value: THREE.Color }): void {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uLid = face.lid;
    sh.uniforms.uMouth = face.mouth;
    sh.uniforms.uPupil = face.pupil;
    sh.uniforms.uCoat = face.coat;
    sh.uniforms.uDark = dark;
    sh.uniforms.uLight = light;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;\nuniform float uMouth;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 q = position - vec3(0.0, 0.3, 0.135);
        float cy = cos(${HEAD_REST_YAW.toFixed(3)}), sy = sin(${HEAD_REST_YAW.toFixed(3)});
        vRest = vec3(cy * q.x + sy * q.z, q.y, cy * q.z - sy * q.x);
        // 嘴線以下是下巴：張嘴時真的往下、往後掉
        float jaw = uMouth * (1.0 - smoothstep(0.0065, 0.0135, vRest.y)) * smoothstep(-0.05, -0.012, vRest.y)
          * (1.0 - smoothstep(0.012, 0.028, abs(vRest.x + 0.0136))) * smoothstep(0.0, 0.025, vRest.z);
        transformed += jaw * vec3(0.007 * sy, -0.0125, -0.007 * cy);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRest;
        uniform float uLid;
        uniform float uMouth;
        uniform float uPupil;
        uniform float uCoat;
        uniform vec3 uDark;
        uniform vec3 uLight;
        // 依毛的明暗重新上色；眼睛保留原色，白手套照樣是白的
        void coat(inout vec3 c) {
          float l = sqrt(dot(c, vec3(0.3, 0.55, 0.15)));
          float white = smoothstep(0.68, 0.92, l);
          float eyes = min(length((vRest.xy - vec2(-0.0399, 0.0543)) / vec2(0.0112, 0.0102)), length((vRest.xy - vec2(0.0093, 0.0537)) / vec2(0.0100, 0.0102)));
          // 眼眶的淺毛不能算白手套，不然深色貓的眼周會像負片
          white *= vRest.z > 0.0 ? smoothstep(1.5, 2.9, eyes) : 1.0;
          float keep = vRest.z > 0.0 ? 1.0 - smoothstep(0.95, 1.12, eyes) : 0.0;
          // 淺棕色的臉頰不是白毛：帶顏色的一律照花色染
          float mx = max(c.r, max(c.g, c.b));
          white *= 1.0 - smoothstep(0.16, 0.34, (mx - min(c.r, min(c.g, c.b))) / max(mx, 0.01));
          c = mix(c, mix(uDark, uLight, smoothstep(0.08, 0.85, l)), uCoat * (1.0 - white) * (1.0 - keep));
        }
        // 興奮時瞳孔放大，加一點亮光
        void pupil(inout vec3 c, vec2 eye) {
          vec2 d = vRest.xy - eye;
          float r = 0.0035 + 0.0045 * uPupil;
          c = mix(c, vec3(0.012), (1.0 - smoothstep(r * 0.9, r * 1.06, length(d))) * smoothstep(0.0, 0.25, uPupil));
          c = mix(c, vec3(1.0), (1.0 - smoothstep(0.0014, 0.0019, length(d - vec2(-0.0024, 0.0030)))) * uPupil);
        }
        // 張嘴：深色口腔、粉紅舌頭，上緣貼著鼻子下方往下拉開
        void mouth(inout vec3 c) {
          vec2 r = vec2(0.0070 + 0.0030 * uMouth, 0.0072 * uMouth);
          vec2 d = (vRest.xy - vec2(-0.0136, 0.0150 - r.y)) / max(r, vec2(0.0001));
          float inside = 1.0 - smoothstep(0.88, 1.06, length(d));
          float tongue = 1.0 - smoothstep(0.75, 0.95, length((d - vec2(0.0, -0.55)) / vec2(0.72, 0.62)));
          vec3 cave = mix(vec3(0.10, 0.02, 0.025), vec3(0.78, 0.22, 0.25), tongue);
          // 上顎的陰影與兩顆小尖牙
          cave *= mix(0.45, 1.0, 1.0 - smoothstep(0.1, 1.0, d.y));
          float fang = (1.0 - smoothstep(0.16, 0.24, abs(abs(d.x) - 0.5) + max(0.0, 0.62 - d.y) * 0.55)) * step(0.15, d.y);
          c = mix(c, mix(cave, vec3(0.93, 0.90, 0.82), fang), inside);
        }
        void eyelid(inout vec3 c, vec2 eye, vec2 r) {
          vec2 d = (vRest.xy - eye) / r;
          // 越閉越往外柔化，蓋掉原本深色的眼眶，才不會剩一個圓洞
          float inside = 1.0 - smoothstep(mix(0.92, 0.98, uLid), mix(1.08, 1.5, uLid), length(d));
          // 閉到底時眼縫微微下彎，看起來像在笑
          float edge = mix(1.25, 0.12 - 0.5 * (1.0 - min(1.0, d.x * d.x)), uLid);
          float cover = inside * smoothstep(edge - 0.05, edge + 0.05, d.y);
          float low = inside * step(0.5, uLid) * (1.0 - smoothstep(edge - 0.05, edge + 0.05, d.y)) * smoothstep(0.55, 0.95, uLid);
          // 眼皮的毛順著眼睛往外長：暖棕底、細毛紋，越靠近眼縫越深
          float ang = atan(d.x, d.y + 1.6) * 46.0;
          float hair = 0.5 + 0.5 * sin(ang + sin(ang * 0.37 + d.y * 5.0) * 2.0);
          vec3 fur = mix(mix(vec3(0.17, 0.105, 0.06), vec3(0.36, 0.25, 0.15), hair), mix(uDark, uLight, 0.32 + 0.3 * hair), step(0.5, uCoat));
          float shade = 1.12 - 0.5 * exp(-abs(d.y - edge) * 2.6);
          c = mix(c, fur * shade, max(cover, low));
          float lash = 0.10 + 0.13 * uLid * (1.0 - min(1.0, d.x * d.x * 0.8));
          c = mix(c, vec3(0.03, 0.02, 0.015), inside * step(0.02, uLid) * (1.0 - smoothstep(lash * 0.6, lash + 0.05, abs(d.y - edge))));
        }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        // 胸口白毛的掃描陰影太重，拉淡
        float bib = smoothstep(0.42, 0.62, dot(diffuseColor.rgb, vec3(0.333))) * (1.0 - smoothstep(-0.05, -0.01, vRest.y)) * step(0.0, vRest.z);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.83, 0.78), bib * 0.22);
        if (uCoat > 0.5) coat(diffuseColor.rgb);
        if (vRest.z > 0.0 && uPupil > 0.01) {
          pupil(diffuseColor.rgb, vec2(-0.0399, 0.0543));
          pupil(diffuseColor.rgb, vec2(0.0093, 0.0537));
        }
        if (vRest.z > 0.0 && uMouth > 0.03) mouth(diffuseColor.rgb);
        if (uLid > 0.01 && vRest.z > 0.0) {
          eyelid(diffuseColor.rgb, vec2(-0.0399, 0.0543), vec2(0.0112, 0.0102));
          eyelid(diffuseColor.rgb, vec2(0.0093, 0.0537), vec2(0.0100, 0.0102));
        }`);
  };
}

const HEAD_SCALE = 6.4;
const LEG_SCALE = 8.4;
/** 頭轉正後重心偏左，挪回門的正中間，才不會擦到左門板 */
const HEAD_CENTER = 0.24;
/** 原模型的頭本來就撇向一邊，轉回正面 */
const HEAD_REST_YAW = -0.62;
const HEAD_FRONT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), HEAD_REST_YAW);
/** 蝴蝶結顏色：一個成就升一級，全部達成是金色 */
const BOWS = [0xf4f1ea, 0x58b4e8, 0x59b84c, 0xb36ae2, 0xe8447f, 0xf0b429];
/** 虎斑背毛的底色 */
const TABBY = 0x86694a;
const smooth = THREE.MathUtils.smoothstep;
/** 模型裡前腳中軸（貓身座標：x 左右、y 高度、z 前後） */
const SHOULDER_Y = 0.205;
const ELBOW_Y = 0.125;
const WRIST_Y = 0.04;
/** 上臂從這裡開始收圓、到這裡封口 */
const LEG_ROUND = 0.165;
const LEG_TOP = 0.195;

interface Leg {
  root: THREE.Group;
  upper: THREE.Bone;
  fore: THREE.Bone;
  paw: THREE.Bone;
}

/**
 * 把站立的真貓網格拆成「頭胸」與「左右前掌」兩種綁骨零件：
 * 頭胸在門口探頭歪頭，前掌用二骨 IK 伸出去壓硬幣。
 */
/** 柔邊圓點：接觸陰影用，硬邊的看起來反而像浮著 */
function softDot(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.45, 'rgba(255,255,255,.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** 背毛：細毛加幾道深色條紋，只存明暗，顏色跟著花色走 */
function furMap(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  g.fillStyle = '#c9c9c9';
  g.fillRect(0, 0, 512, 512);
  let r = 7;
  const rnd = (): number => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60000; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    // 兩極朝前後，沿 y 就是頭到尾：條紋橫繞身體，粗細不一還會斷開
    const band = Math.sin(y * 0.13 + Math.sin(x * 0.0245 * 2) * 1.1 + Math.sin(x * 0.0245 * 5) * 0.5) + 0.5 * Math.sin(x * 0.0245 * 3 + y * 0.05);
    const dark = Math.min(1, Math.max(0, (band - 0.1) * 1.6));
    const v = Math.round(165 - dark * 125 + rnd() ** 2 * 110);
    g.strokeStyle = `rgba(${v},${v},${v},.6)`;
    g.lineWidth = 0.5 + rnd() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 7, y + 8 + rnd() * 10);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export class CatActor {
  readonly root = new THREE.Group();
  private bust = new THREE.Group();
  private head!: THREE.Bone;
  private ears: THREE.Bone[] = [];
  private legs: Record<'-1' | '1', Leg>;
  /** 眼皮 0 全開 1 全閉；嘴 0 閉 1 大開；瞳孔 0 原樣 1 放大 */
  readonly face = { lid: { value: 0 }, mouth: { value: 0 }, pupil: { value: 0 }, coat: { value: 0 } };
  private readonly dark = { value: new THREE.Color() };
  private readonly light = { value: new THREE.Color() };
  private hat = new THREE.Group();
  private hatLevel = 0;
  /** 0..1 特寫中：少往旁邊躲，臉才不會被門板切到 */
  front = 0;
  /** 0..1 開心時抬高、兩掌往旁邊挪 */
  rise = 0;
  /** 0..1 兩掌往外挪，露出下半張臉 */
  spread = 0;
  private tail: THREE.SkinnedMesh;
  private tailBones: THREE.Bone[] = [];
  private tailPhase = 0;
  private lastTime = 0;
  private bow = new THREE.Group();
  private bowMat = new THREE.MeshStandardMaterial({ roughness: 0.55 });
  private turn = new THREE.Euler();
  /** 趴著的身體：蓋住頭胸網格的切口，也把兩隻前掌的肩膀接起來 */
  private torso = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: furMap(), color: TABBY, roughness: 0.95 }));
  private pawShade: Record<string, THREE.Mesh> = {};
  private shade = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({ map: softDot(), color: 0x1c0d04, transparent: true, opacity: 0.8, depthWrite: false })
  );

  constructor(gltfScene: THREE.Object3D) {
    gltfScene.updateMatrixWorld(true);
    let mesh: THREE.Mesh | null = null;
    gltfScene.traverse((o) => {
      if (!mesh && o instanceof THREE.Mesh) mesh = o;
    });
    const source = mesh as THREE.Mesh | null;
    if (!source) throw new Error('cat mesh missing');
    const geo = source.geometry.clone().applyMatrix4(source.matrixWorld);
    // 原模型斜站；轉正成臉朝 +z
    geo.rotateY(Math.atan2(0.586, 0.81));
    const material = (source.material as THREE.MeshStandardMaterial).clone();
    material.roughness = 0.82;
    material.metalness = 0;
    material.side = THREE.DoubleSide;

    addFace(material, this.face, this.dark, this.light);
    this.buildBust(geo, material);
    this.legs = { '-1': this.buildLeg(geo, material, -1), '1': this.buildLeg(geo, material, 1) };
    geo.dispose();
    this.shade.rotation.x = -Math.PI / 2;
    this.shade.scale.y = 1.6;
    this.torso.scale.set(0.55, 0.4, 0.8);
    this.torso.castShadow = this.torso.receiveShadow = true;
    this.tail = this.buildTail();
    this.root.add(this.bust, this.shade, this.torso, this.tail);
    for (const key of ['-1', '1'] as const) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), this.shade.material);
      m.rotation.x = -Math.PI / 2;
      this.pawShade[key] = m;
      this.root.add(m);
    }
  }

  /** 尾巴：跟背毛同一個材質，花色自動跟著換 */
  private buildTail(): THREE.SkinnedMesh {
    const N = 9;
    const L = 1.25;
    // 根部略粗、尾尖收圓
    const profile = Array.from({ length: 41 }, (_, i) => {
      const y = (i / 40) * (L + 0.06);
      const tip = Math.max(0, (y - L + 0.02) / 0.08);
      return new THREE.Vector2(Math.max(0.0005, 0.088 * (1 - 0.3 * smooth(y, 0.2, L)) * Math.sqrt(1 - Math.min(1, tip) ** 2)), y);
    });
    const geo = new THREE.LatheGeometry(profile, 20);
    const p = geo.attributes.position;
    const idx = new Uint16Array(p.count * 4);
    const wgt = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const at = THREE.MathUtils.clamp((y / L) * (N - 1), 0, N - 1.001);
      const b = Math.floor(at);
      idx.set([b, b + 1, 0, 0], i * 4);
      wgt.set([1 - (at - b), at - b, 0, 0], i * 4);
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(wgt, 4));
    geo.computeVertexNormals();
    for (let i = 0; i < N; i++) {
      const b = new THREE.Bone();
      b.position.y = i ? L / (N - 1) : 0;
      this.tailBones[i - 1]?.add(b);
      this.tailBones.push(b);
    }
    return this.skin(geo, this.torso.material, this.tailBones[0], this.tailBones);
  }

  private buildBust(geo: THREE.BufferGeometry, material: THREE.Material): void {
    const p = geo.attributes.position;
    const part = fillHoles(subsetGeometry(geo, (i) => p.getZ(i) > -0.03 && p.getY(i) > 0.17), sampler((material as THREE.MeshStandardMaterial).map));
    const pos = part.attributes.position as THREE.BufferAttribute;
    const n = pos.count;
    const idx = new Uint16Array(n * 4);
    const wgt = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const head = smooth(y, 0.245, 0.315) * smooth(z, 0.03, 0.11);
      const ear = smooth(y, 0.4, 0.44) * smooth(Math.abs(x), 0.013, 0.028);
      idx.set([0, 1, x > 0 ? 2 : 3, 0], i * 4);
      wgt.set([1 - head, head * (1 - ear), head * ear, 0], i * 4);
      // 肩膀往內收，才擠得進玩具屋的門
      const squeeze = 1 - 0.3 * smooth(-y, -0.32, -0.25);
      // 身體比頭偏左，往頭的正下方挪
      const under = 0.026 * (1 - smooth(y, 0.24, 0.33));
      pos.setX(i, x * squeeze + under);
      // 胸口往前送，像蹲在門口探頭，而不是遠遠站在屋裡
      // 背和屁股往前縮，整隻趴得進小房間
      const back = z < 0 ? z * 0.55 : z;
      pos.setZ(i, back + 0.075 * (1 - smooth(y, 0.24, 0.33)) * smooth(z, -0.06, 0.06));
    }
    smoothChest(part);
    part.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
    part.setAttribute('skinWeight', new THREE.BufferAttribute(wgt, 4));

    const body = new THREE.Bone();
    this.head = new THREE.Bone();
    this.head.position.set(0, 0.3, 0.135);
    body.add(this.head);
    for (const side of [1, -1]) {
      const ear = new THREE.Bone();
      ear.position.set(side * 0.03, 0.408 - 0.3, 0.14 - 0.135);
      this.head.add(ear);
      this.ears.push(ear);
    }
    // 戴在兩耳之間、略往前；頭骨自己帶著原始偏角，要轉回來
    this.hat.position.set(0, 0.108, 0.022);
    // 成就蝴蝶結：夾在左耳下緣，戴帽子也看得到
    this.bow.position.set(0.034, 0.1, 0.03);
    this.bow.rotation.set(0, -HEAD_REST_YAW, -0.35, 'YXZ');
    this.bow.visible = false;
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.0085, 0.017, 20), this.bowMat);
      wing.rotation.z = (s * Math.PI) / 2;
      wing.position.x = s * 0.0085;
      wing.scale.z = 0.5;
      this.bow.add(wing);
    }
    this.bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.0042, 14, 10), this.bowMat));
    this.bow.scale.setScalar(1.55);
    this.head.add(this.bow);
    this.hat.rotation.set(0.12, -HEAD_REST_YAW, 0, 'YXZ');
    this.head.add(this.hat);
    this.bust.add(this.skin(part, material, body, [body, this.head, ...this.ears]));
    this.bust.scale.setScalar(HEAD_SCALE);
  }

  private buildLeg(geo: THREE.BufferGeometry, material: THREE.Material, side: -1 | 1): Leg {
    const light = sampler((material as THREE.MeshStandardMaterial).map);
    const p = geo.attributes.position;
    // 原模型是跨步站姿，只有 -x 那隻前腳完整可切；另一隻一律用鏡射的
    const inLeg = (i: number): boolean => p.getX(i) < -0.026 && p.getY(i) < 0.225 && p.getZ(i) > 0.02;
    const c = new THREE.Vector2();
    let k = 0;
    for (let i = 0; i < p.count; i++) {
      if (inLeg(i) && p.getY(i) < 0.09 && p.getY(i) > 0.045) {
        c.x += p.getX(i);
        c.y += p.getZ(i);
        k++;
      }
    }
    c.divideScalar(Math.max(1, k));
    // 腳掌高度只留軸線附近，剔除混進來的另一隻腳碎片
    const part = fillHoles(subsetGeometry(geo, (i) => inLeg(i) && (p.getY(i) > 0.1 || Math.abs(p.getX(i) - c.x) < 0.034)), light);
    part.translate(-c.x, 0, -c.y);
    const pos = part.attributes.position as THREE.BufferAttribute;
    if (side === 1) {
      for (let i = 0; i < pos.count; i++) pos.setX(i, -pos.getX(i));
      const ix = part.index!;
      for (let i = 0; i < ix.count; i += 3) {
        const b = ix.getX(i + 1);
        ix.setX(i + 1, ix.getX(i + 2));
        ix.setX(i + 2, b);
      }
    }
    const n = pos.count;
    const idx = new Uint16Array(n * 4);
    const wgt = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const y = pos.getY(i);
      const fore = 1 - smooth(y, ELBOW_Y - 0.03, ELBOW_Y + 0.03);
      const paw = 1 - smooth(y, WRIST_Y - 0.018, WRIST_Y + 0.02);
      idx.set([0, 1, 2, 0], i * 4);
      wgt.set([1 - fore, fore * (1 - paw), fore * paw, 0], i * 4);
      // 上臂帶到一大片肩膀皮肉，壓回細長的圓柱才不會蓋住臉
      if (y > 0.05) {
        const rMax = THREE.MathUtils.lerp(0.03, 0.021, smooth(y, 0.07, 0.15));
        const r = Math.hypot(pos.getX(i), pos.getZ(i));
        if (r > rMax) {
          pos.setX(i, (pos.getX(i) * rMax) / r);
          pos.setZ(i, (pos.getZ(i) * rMax) / r);
        }
      }
    }
    // 上臂切口參差不齊，推近時像斷肢：往軸心收成圓頭
    for (let i = 0; i < n; i++) {
      const y = Math.min(pos.getY(i), LEG_TOP);
      const round = Math.sqrt(Math.max(0, 1 - (Math.max(0, y - LEG_ROUND) / (LEG_TOP - LEG_ROUND)) ** 2));
      pos.setXYZ(i, pos.getX(i) * round, y, pos.getZ(i) * round);
    }
    part.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
    part.setAttribute('skinWeight', new THREE.BufferAttribute(wgt, 4));
    part.computeVertexNormals();

    const upper = new THREE.Bone();
    const fore = new THREE.Bone();
    const paw = new THREE.Bone();
    upper.position.y = SHOULDER_Y;
    fore.position.y = ELBOW_Y - SHOULDER_Y;
    paw.position.y = WRIST_Y - ELBOW_Y;
    upper.add(fore);
    fore.add(paw);
    const root = new THREE.Group();
    root.scale.setScalar(LEG_SCALE);
    root.add(this.skin(part, material, upper, [upper, fore, paw]));
    this.root.add(root);
    return { root, upper, fore, paw };
  }

  /** 解鎖的帽子：0 沒有、1 派對帽、2 廚師帽、3 紳士帽、4 金皇冠 */
  setCoat(i: number): void {
    const ramp = COATS[i]?.ramp;
    this.face.coat.value = ramp ? 1 : 0;
    this.torso.material.color.setHex(TABBY);
    if (!ramp) return;
    this.torso.material.color.setHex(ramp[0]).lerp(new THREE.Color(ramp[1]), 0.72);
    this.dark.value.setHex(ramp[0]);
    this.light.value.setHex(ramp[1]);
  }

  /** 成就越多，蝴蝶結越高級；0 是還沒有 */
  setBow(level: number): void {
    this.bow.visible = level > 0;
    this.bowMat.color.setHex(BOWS[level - 1] ?? 0xffffff);
    this.bowMat.metalness = level === BOWS.length ? 0.9 : 0;
    this.bowMat.roughness = level === BOWS.length ? 0.28 : 0.55;
  }

  setHat(level: number): void {
    if (level === this.hatLevel) return;
    this.hatLevel = level;
    for (const o of this.hat.children as THREE.Mesh[]) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
    this.hat.clear();
    const add = (g: THREE.BufferGeometry, color: number, y: number, metal = 0): THREE.Mesh => {
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: metal ? 0.28 : 0.75, metalness: metal, side: THREE.DoubleSide }));
      m.position.y = y;
      m.castShadow = true;
      this.hat.add(m);
      return m;
    };
    if (level === 1) {
      add(new THREE.ConeGeometry(0.02, 0.05, 28), 0xe8447f, 0.025);
      add(new THREE.TorusGeometry(0.0125, 0.0022, 8, 28), 0xffd34d, 0.018).rotation.x = Math.PI / 2;
      add(new THREE.SphereGeometry(0.0065, 14, 10), 0xffd34d, 0.05);
    } else if (level === 2) {
      add(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 28), 0xffffff, 0.009);
      for (let i = 0; i < 5; i++) {
        const puff = add(new THREE.SphereGeometry(0.013, 16, 12), 0xffffff, 0.025);
        puff.position.x = Math.cos(i * 1.257) * 0.011;
        puff.position.z = Math.sin(i * 1.257) * 0.011;
      }
    } else if (level === 3) {
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.003, 32), 0x23252e, 0.001);
      add(new THREE.CylinderGeometry(0.02, 0.018, 0.034, 32), 0x23252e, 0.018);
      add(new THREE.CylinderGeometry(0.0187, 0.0184, 0.007, 32), 0xc23a3a, 0.006);
    } else if (level === 4) {
      add(new THREE.CylinderGeometry(0.021, 0.019, 0.013, 32, 1, true), 0xf0b429, 0.007, 1);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const spike = add(new THREE.ConeGeometry(0.0055, 0.016, 10), 0xf0b429, 0.02, 1);
        spike.position.x = Math.cos(a) * 0.0205;
        spike.position.z = Math.sin(a) * 0.0205;
      }
    }
  }

  private skin(
    geo: THREE.BufferGeometry,
    material: THREE.Material,
    rootBone: THREE.Bone,
    bones: THREE.Bone[]
  ): THREE.SkinnedMesh {
    const mesh = new THREE.SkinnedMesh(geo, material);
    mesh.add(rootBone);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(bones));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    freshBones(mesh);
    return mesh;
  }

  update(p: Pose, side: -1 | 1, time: number): void {
    const breath = Math.sin(time * 2.6) * 0.012;
    const out = THREE.MathUtils.lerp(-1.15, 0.62, p.cat);
    // 鼻尖在模型 z ≈ 0.235；以鼻尖定位
    this.bust.position.set(DOOR_X + HEAD_CENTER, DECK_Y - 0.284 * HEAD_SCALE + breath, out - 0.235 * HEAD_SCALE);
    this.shade.position.set(DOOR_X, DECK_Y + 0.022, Math.min(-0.45, this.bust.position.z + 0.125 * HEAD_SCALE));
    this.shade.visible = this.bust.visible;
    this.bust.visible = p.cat > 0.01 || p.door > 0.02;
    // 伸掌時頭往另一側讓開，前臂才不會穿過臉
    const dodge = smooth(p.pz, -0.7, -0.1) * side;
    this.bust.position.x -= dodge * (side < 0 ? 0.03 : 0.15 - Math.min(0.07, this.rise * 0.25)) + p.jam * 0.2;
    this.bust.position.y += Math.abs(dodge) * (0.25 + 0.13 * this.front) + this.rise * 0.2;
    // 先把天生撇一邊的頭轉正，再點頭歪頭；順序反了，歪頭會變成低頭，左右還不對稱
    this.turn.set(p.headPitch - Math.abs(dodge) * 0.22, p.headYaw, p.headRoll + dodge * (side < 0 ? 0.1 : 0.2), 'YXZ');
    this.head.quaternion.setFromEuler(this.turn).multiply(HEAD_FRONT);
    this.torso.visible = this.bust.visible;
    this.torso.position.set(DOOR_X - dodge * 0.06, DECK_Y + 0.24 + breath + Math.abs(dodge) * 0.14 + this.rise * 0.1, out - 1.02 - (Math.abs(dodge) + this.rise) * 0.12);
    // 尾巴從身後豎起來慢慢擺；開心時擺得快，卡住時煩躁地甩
    this.tail.visible = this.bust.visible;
    this.tail.position.set(DOOR_X + 0.3 - dodge * 0.06, DECK_Y + 0.3, out - 1.35);
    this.tailPhase += Math.min(0.1, Math.max(0, time - this.lastTime)) * (1.5 + this.rise * 8 + p.jam * 5);
    this.lastTime = time;
    this.tailBones.forEach((b, i) => {
      const k = i / this.tailBones.length;
      b.rotation.z = (i ? 0.02 : -0.05) + Math.sin(this.tailPhase - i * 0.55) * (0.05 + 0.13 * k);
      b.rotation.x = i ? -0.05 + 0.03 * Math.sin(this.tailPhase * 0.6 - i * 0.4) : 0.1;
    });
    // 平常偶爾抖耳朵；困惑時壓成飛機耳
    const twitch = Math.max(0, Math.sin(time * 1.7) - 0.93) * 6 * Math.sin(time * 46);
    this.ears[0].rotation.z = -p.ears * 0.55 + twitch * 0.35;
    this.ears[1].rotation.z = p.ears * 0.55;

    for (const key of ['-1', '1'] as const) {
      const s = Number(key);
      const leg = this.legs[key];
      leg.root.visible = this.bust.visible;
      // 沒在撈硬幣的腳就擺在胸前趴著；要撈的那隻從趴姿平順伸出去
      // 身體讓開時，留著的那隻要跟著往外往前，否則前臂會從白胸口穿出來
      const k = s === side ? smooth(p.pz, -0.95, -0.45) : 0;
      const lerp = THREE.MathUtils.lerp;
      // 頭轉向哪邊，那邊的掌就往外、往前讓，口鼻才不會躲到掌後
      const clear = smooth(p.cat, 0.5, 0.8) * Math.min(1, Math.max(0, s * p.headYaw * 3 + 0.75));
      const rest = { x: DOOR_X + s * Math.min(s < 0 ? 0.42 : 0.49, 0.37 + clear * (s < 0 ? 0.05 : 0.12) + Math.max(0, p.headPitch) * 0.35 + Math.max(this.rise, this.spread) * 0.1) - (s < 0 ? 0.05 : 0.05 * (1 - clear) - 0.03 * clear) - dodge * 0.07, y: DECK_Y + 0.01, z: out - 0.02 + Math.max(Math.abs(dodge) * 0.17, clear * (s < 0 ? 0.17 : 0.24)) };
      const dot = this.pawShade[key];
      dot.visible = this.bust.visible;
      dot.position.set(lerp(rest.x, p.px, k), DECK_Y + 0.024, lerp(rest.z, p.pz, k) - 0.06);
      this.solveLeg(leg, {
        x: lerp(rest.x, p.px, k), y: lerp(rest.y, p.py, k), z: lerp(rest.z, p.pz, k),
        pitch: p.pawPitch * k, shoulder: lerp(out - 0.95 + Math.abs(dodge) * 0.17, -0.8, k),
        reaching: k,
        dodge: Math.abs(dodge) * (1 - k),
        show: Math.min(1, Math.max(Math.abs(dodge), this.rise * 3, this.spread)) * (1 - k),
      }, s);
    }
  }

  private solveLeg(leg: Leg, p: { x: number; y: number; z: number; pitch: number; shoulder: number; reaching: number; dodge: number; show: number }, side: number): void {
    const l1 = (SHOULDER_Y - ELBOW_Y) * LEG_SCALE;
    const l2 = (ELBOW_Y - WRIST_Y) * LEG_SCALE;
    // 伸得越遠腳掌越往前壓平；pawPitch 讓肉球朝前翹
    const pawQ = new THREE.Quaternion().setFromAxisAngle(X, -p.pitch - 0.12);
    const pad = new THREE.Vector3(0, -WRIST_Y * LEG_SCALE, 0.012 * LEG_SCALE).applyQuaternion(pawQ);
    const wrist = new THREE.Vector3(p.x, p.y, p.z).sub(pad);
    // 留守的那隻手臂肩膀退進身體裡：手肘折太彎，蒙皮會擠成尖錐，像斷肢
    const shoulder = new THREE.Vector3(DOOR_X + side * (0.14 + 0.24 * p.reaching) + p.dodge * side * 0.1, DECK_Y + 0.12 + 0.16 * p.reaching + 0.22 * (1 - p.reaching), p.shoulder - 0.2 * (1 - p.reaching));
    const reach = (l1 + l2) * 0.985;
    // 肩膀跟著往前送，手臂才不會被拉長
    const dy = wrist.y - shoulder.y;
    const dx = wrist.x - shoulder.x;
    const maxDz = Math.sqrt(Math.max(0.01, reach * reach - dy * dy - dx * dx));
    shoulder.z = Math.max(shoulder.z, wrist.z - maxDz);

    const dir = wrist.clone().sub(shoulder);
    const dist = Math.min(dir.length(), reach);
    dir.normalize();
    const cosA = THREE.MathUtils.clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
    const pole = new THREE.Vector3(side * (0.35 + 0.45 * p.reaching), 0.2 - 1.1 * (1 - p.reaching) + 0.6 * p.show - (side > 0 ? 1.0 : 0.45) * p.reaching, 0);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const elbow = shoulder
      .clone()
      .addScaledVector(dir, l1 * cosA)
      .addScaledVector(pole, l1 * Math.sqrt(1 - cosA * cosA));

    leg.root.position.copy(shoulder).setY(shoulder.y - SHOULDER_Y * LEG_SCALE);
    const q1 = new THREE.Quaternion().setFromUnitVectors(DOWN, elbow.clone().sub(shoulder).normalize());
    const q2 = new THREE.Quaternion().setFromUnitVectors(DOWN, wrist.clone().sub(elbow).normalize());
    leg.upper.quaternion.copy(q1);
    leg.fore.quaternion.copy(q1).invert().multiply(q2);
    leg.paw.quaternion.copy(q2).invert().multiply(pawQ);
  }
}

/**
 * three.js 每格只更新一次骨架，但計數在畫陰影前才加一：陰影隔格才畫時（慢裝置），
 * 沒陰影的那格會沿用上一格的姿勢，手就慢袖子一格、貓頭慢帽子一格。畫之前自己更新一次。
 */
function freshBones(mesh: THREE.SkinnedMesh): void {
  mesh.onBeforeRender = () => mesh.skeleton.update();
}

/* ───────────────────────────── 人手 ───────────────────────────── */

const HAND_SCALE = 11.5;
/** 袖子裡面放得下多粗的手臂 */
const SLEEVE_INNER = 0.028;
const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'] as const;
type Curl = readonly [number, number, number];
/** 每根手指三節的彎曲角：張開 / 捏住 / 戳 */
const CURLS: Record<(typeof FINGERS)[number], { open: Curl; pinch: Curl; poke: Curl }> = {
  Index: { open: [0.25, 0.3, 0.15], pinch: [0.55, 0.5, 0.3], poke: [-0.02, 0.04, 0.02] },
  Middle: { open: [0.3, 0.35, 0.2], pinch: [0.62, 0.6, 0.35], poke: [1.12, 1.2, 0.6] },
  Ring: { open: [0.36, 0.42, 0.25], pinch: [0.6, 0.55, 0.3], poke: [1.18, 1.22, 0.62] },
  Pinky: { open: [0.4, 0.45, 0.3], pinch: [0.62, 0.55, 0.32], poke: [1.22, 1.22, 0.6] },
};
/** 張開手掌時，四指各往旁邊扇開多少 */
const FAN: Record<(typeof FINGERS)[number], number> = { Index: 0.24, Middle: 0.05, Ring: -0.14, Pinky: -0.32 };
/** 拇指根部：[繞指向軸內收, 朝掌心彎] */
const THUMB = {
  open: [0.1, 0.05] as const,
  pinch: [0.52, 0.2] as const,
  poke: [-0.1, -0.35] as const,
};

interface RestBone {
  bone: THREE.Bone;
  rest: THREE.Quaternion;
  worldInv: THREE.Quaternion;
}

function weave(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d')!;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      c.fillStyle = (x + y) % 2 ? '#999' : '#666';
      c.fillRect(x * 4, y * 4, 4, 4);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 26);
  return t;
}

/** 從 CC0 女主人模型切出右前臂，五指骨架保留；以「指尖」定位。 */
export class HandActor {
  readonly root = new THREE.Group();
  private bones = new Map<string, RestBone>();
  private restBasisInv = new THREE.Matrix4();
  private curlAxis = new THREE.Vector3();
  private palmAxis = new THREE.Vector3();
  private forward = new THREE.Vector3();
  private skin: THREE.MeshStandardMaterial | null = null;
  private tipExt = { index: new THREE.Vector3(), thumb: new THREE.Vector3() };

  constructor(gltfScene: THREE.Object3D) {
    gltfScene.updateMatrixWorld(true);
    let found: THREE.SkinnedMesh | null = null;
    gltfScene.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) found = o;
      if (o instanceof THREE.Bone) {
        this.bones.set(o.name, {
          bone: o,
          rest: o.quaternion.clone(),
          worldInv: o.getWorldQuaternion(new THREE.Quaternion()).invert(),
        });
      }
    });
    const mesh = found as THREE.SkinnedMesh | null;
    if (!mesh) throw new Error('hand mesh missing');

    const keep = new Set<number>();
    mesh.skeleton.bones.forEach((b, i) => {
      if (/^Right(Hand|ForeArm)/.test(b.name)) keep.add(i);
    });
    const si = mesh.geometry.attributes.skinIndex;
    const sw = mesh.geometry.attributes.skinWeight;
    // 模型自己的紅毛衣袖口要一起裁掉，不然會從新袖子底下戳出來
    const wrist = this.bones.get('RightHand')!.bone.getWorldPosition(new THREE.Vector3());
    const elbow = this.bones.get('RightForeArm')!.bone.getWorldPosition(new THREE.Vector3());
    const along = elbow.clone().sub(wrist);
    const reach = along.length();
    along.normalize();
    const at = new THREE.Vector3();
    const geo = subsetGeometry(mesh.geometry, (v) => {
      mesh.getVertexPosition(v, at);
      if (mesh.localToWorld(at).sub(wrist).dot(along) > reach * 0.4) return false;
      let w = 0;
      for (let c = 0; c < 4; c++) if (keep.has(si.getComponent(v, c))) w += sw.getComponent(v, c);
      return w > 0.6;
    });
    // 原模型那圈毛衣袖口比新袖子粗，會從底下露出一截像斷臂：袖口以後的一律縮進袖子裡
    const pos = geo.attributes.position as THREE.BufferAttribute;
    mesh.geometry.dispose();
    mesh.geometry = geo;
    const start = reach * 0.3 - 0.002;
    const frame = new THREE.Matrix4();
    const [o, ax, ay, az] = [0, 1, 2, 3].map(() => new THREE.Vector3());
    const skinned = (v: number, x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => mesh.localToWorld(mesh.applyBoneTransform(v, out.set(x, y, z)));
    for (let v = 0; v < pos.count; v++) {
      mesh.localToWorld(mesh.getVertexPosition(v, at)).sub(wrist);
      const d = at.dot(along);
      const r = Math.sqrt(Math.max(0, at.lengthSq() - d * d));
      if (d < start || r <= SLEEVE_INNER) continue;
      at.addScaledVector(along, -d).multiplyScalar(SLEEVE_INNER / r).addScaledVector(along, d).add(wrist);
      // 目標位置換回蒙皮前的座標
      skinned(v, 0, 0, 0, o);
      frame.makeBasis(skinned(v, 1, 0, 0, ax).sub(o), skinned(v, 0, 1, 0, ay).sub(o), skinned(v, 0, 0, 1, az).sub(o)).setPosition(o);
      at.applyMatrix4(frame.invert());
      pos.setXYZ(v, at.x, at.y, at.z);
    }
    const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
    mat.roughness = 0.62;
    mat.metalness = 0;
    mesh.material = mat;
    this.skin = mat;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    freshBones(mesh);

    const w = (name: string): THREE.Vector3 =>
      this.bones.get(name)!.bone.getWorldPosition(new THREE.Vector3());
    this.forward = w('RightHandMiddle1').sub(w('RightHand')).normalize();
    // 靜止姿勢掌心朝 +z
    const palm = new THREE.Vector3(0, 0, 1);
    palm.addScaledVector(this.forward, -palm.dot(this.forward)).normalize();
    this.curlAxis.crossVectors(this.forward, palm);
    this.palmAxis.copy(palm);
    this.restBasisInv.makeBasis(this.curlAxis, this.forward, palm).invert();
    for (const [key, f] of [['index', 'Index'], ['thumb', 'Thumb']] as const) {
      const tip = w(`RightHand${f}3`);
      const ext = tip.clone().sub(w(`RightHand${f}2`)).multiplyScalar(1.25).add(tip);
      this.tipExt[key].copy(this.bones.get(`RightHand${f}3`)!.bone.worldToLocal(ext));
    }
    this.addSleeve();
    this.root.add(gltfScene);
    this.root.scale.setScalar(HAND_SCALE);
  }

  /** 模型只留前臂；手肘以上換成一截帶皺褶的袖子，套在外面蓋住切口，一路延伸到鏡頭外 */
  private addSleeve(): void {
    const fore = this.bones.get('RightForeArm')!.bone;
    const elbow = fore.getWorldPosition(new THREE.Vector3());
    const wrist = this.bones.get('RightHand')!.bone.getWorldPosition(new THREE.Vector3());
    const dir = elbow.clone().sub(wrist).normalize();
    const reach = elbow.distanceTo(wrist);
    const profile: THREE.Vector2[] = [];
    // 從前臂中段開始：先一圈反摺袖口，再來是越往後越鬆的皺褶
    for (let i = 0; i <= 90; i++) {
      const k = i / 90;
      const y = k * 1.15;
      const cuff = y < 0.035 ? 0.006 : 0;
      const fold = Math.sin(y * 95 + Math.sin(y * 23) * 2.4) * 0.0019 * (Math.exp(-(((y - 0.07) / 0.05) ** 2)) + 0.8 * Math.exp(-(((y - 0.42) / 0.1) ** 2)));
      profile.push(new THREE.Vector2(0.034 - 0.003 * Math.min(1, y * 5) + cuff + fold, y));
    }
    const geo = new THREE.LatheGeometry(profile, 96);
    // 皺褶不是正圓，沿著圓周再推一點
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const y = p.getY(i);
      // 袖口是一圈羅紋，往上才是布的起伏
      const rib = y < 0.035 ? Math.sin(a * 24) * 0.022 : 0;
      const w = 1 + rib + Math.sin(a * 2 + y * 41) * 0.022 * Math.min(1, y * 7);
      p.setX(i, p.getX(i) * w);
      p.setZ(i, p.getZ(i) * w);
    }
    geo.computeVertexNormals();
    const sleeve = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0x8d4a36, roughness: 0.95, side: THREE.DoubleSide, bumpMap: weave(), bumpScale: 1.2 })
    );
    sleeve.castShadow = sleeve.receiveShadow = true;
    sleeve.position.copy(wrist).addScaledVector(dir, reach * 0.3);
    sleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    fore.attach(sleeve);
  }

  private rotate(name: string, turns: [THREE.Vector3, number][]): void {
    const b = this.bones.get(name)!;
    b.bone.quaternion.copy(b.rest);
    for (const [axis, angle] of turns) {
      const local = axis.clone().applyQuaternion(b.worldInv).normalize();
      b.bone.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(local, angle));
    }
  }

  /** 1＝四指伸直併攏，被門夾住時才看得出夾的是手指 */
  flat = 0;
  /** 1＝痛到五指張開 */
  hurt = 0;
  /** 手腕單獨轉了多少；前臂用這個角度轉回去，整支手臂才不會跟著甩 */
  bend = 0;

  /** 夾到時手指泛紅 */
  flush(k: number): void {
    this.skin?.emissive.setRGB(0.3 * k, 0.02 * k, 0.01 * k);
  }

  update(p: Pose, time: number): void {
    this.root.visible = p.hx < 7.35;
    if (!this.root.visible) return;
    const mix = (o: number, g: number, k: number): number =>
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(THREE.MathUtils.lerp(o, g, p.grip), k, p.poke), 0.04, this.flat);
    for (const f of FINGERS) {
      const c = CURLS[f];
      for (let i = 0; i < 3; i++) {
        this.rotate(`RightHand${f}${i + 1}`, [[this.curlAxis, THREE.MathUtils.lerp(mix(c.open[i], c.pinch[i], c.poke[i]), i ? 0.08 : -0.12, this.hurt)], ...(i ? [] : [[this.palmAxis, FAN[f] * this.hurt] as [THREE.Vector3, number]])]);
      }
    }
    const tw = mix(THUMB.open[0], THUMB.pinch[0], THUMB.poke[0]);
    const tc = mix(THUMB.open[1], THUMB.pinch[1], THUMB.poke[1]);
    this.rotate('RightHandThumb1', [[this.forward, -tw], [this.curlAxis, tc * 0.4 - this.flat]]);
    this.rotate('RightHandThumb2', [[this.curlAxis, tc]]);
    this.rotate('RightHandThumb3', [[this.curlAxis, tc]]);

    // 掌面朝下略偏左，指向畫面左後方的投幣台
    const cp = Math.cos(p.hPitch);
    const f = new THREE.Vector3(-Math.sin(p.hYaw) * cp, -Math.sin(p.hPitch), -Math.cos(p.hYaw) * cp);
    const palm = new THREE.Vector3(-0.45 * (1 - p.poke * 0.6), -1, 0);
    // 門縫是直的：手掌要立起來像手刀，四指才真的塞得進去
    palm.lerp(new THREE.Vector3(-1, -0.12, 0), this.flat);
    palm.addScaledVector(f, -palm.dot(f)).normalize();
    const side = new THREE.Vector3().crossVectors(f, palm);
    const basis = new THREE.Matrix4().makeBasis(side, f, palm).multiply(this.restBasisInv);
    this.root.quaternion.setFromRotationMatrix(basis);
    this.root.position.set(0, 0, 0);
    const fore = this.bones.get('RightForeArm')!;
    const wrist = this.bones.get('RightHand')!;
    fore.bone.quaternion.copy(fore.rest);
    wrist.bone.quaternion.copy(wrist.rest);
    this.root.updateMatrixWorld(true);
    if (Math.abs(this.bend) > 0.001) {
      const hand = wrist.bone.getWorldQuaternion(new THREE.Quaternion());
      const arm = fore.bone.getWorldQuaternion(new THREE.Quaternion());
      arm.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.bend));
      fore.bone.quaternion.copy(fore.bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(arm));
      wrist.bone.quaternion.copy(arm.invert().multiply(hand));
      this.root.updateMatrixWorld(true);
    }

    const tip = this.bones.get('RightHandIndex3')!.bone.localToWorld(this.tipExt.index.clone());
    const thumb = this.bones.get('RightHandThumb3')!.bone.localToWorld(this.tipExt.thumb.clone());
    const anchor = tip.clone().lerp(thumb, 0.5 * (1 - p.poke));
    // 真人的手不會完全靜止
    const tremor = 0.008;
    this.root.position
      .set(p.hx + Math.sin(time * 9.1) * tremor, p.hy + Math.sin(time * 7.3) * tremor, p.hz)
      .sub(anchor);
  }
}
