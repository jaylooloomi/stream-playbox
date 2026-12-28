import * as THREE from 'three';
import type { Pose } from './choreography';
import { DECK_Y, DOOR_W, DOOR_X } from './layout';

/**
 * 玩具貓：跟房子一樣是圓滾滾的塑膠玩具，全部用程式建模。
 * 五官直接畫在頭的表面（著色器），所以表情可以平滑變化、推近也不會糊。
 */

/** 花色：底色、條紋、白色部位、虹膜 */
export const COATS: readonly { name: string; at: number; base: number; mark: number; white: number; iris: number }[] = [
  { name: '虎斑', at: 0, base: 0xc4a582, mark: 0x6e4e36, white: 0xfff6e8, iris: 0x6b3f1c },
  { name: '橘貓', at: 40, base: 0xf8a044, mark: 0xd9681c, white: 0xfff6e8, iris: 0x4d6b1e },
  { name: '黑貓', at: 120, base: 0x3d3b4a, mark: 0x262530, white: 0xf7f3ee, iris: 0xb98a12 },
  { name: '奶油', at: 300, base: 0xfbe3bd, mark: 0xe5b779, white: 0xffffff, iris: 0x3f7fa8 },
  { name: '藍灰', at: 800, base: 0x8fa1ba, mark: 0x61738e, white: 0xf6f8fb, iris: 0x9a6a1c },
  { name: '櫻花', at: 1500, base: 0xf8c6cf, mark: 0xe58ba0, white: 0xffffff, iris: 0x7a4a8c },
  { name: '星空', at: 3000, base: 0x4d5596, mark: 0xf2c75c, white: 0xf3f1ff, iris: 0xd9a320 },
];

/** 蝴蝶結顏色：一個成就升一級，全部達成是金色 */
const BOWS = [0xf4f1ea, 0x58b4e8, 0x59b84c, 0xb36ae2, 0xe8447f, 0xf0b429];
const PINK = 0xf59aa6;
const smooth = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

/** 頭的半徑：寬、高、深 */
const HEAD = { x: 0.53, y: 0.43, z: 0.43 };
/** 脖子（轉頭的支點）離台面多高、頭心再往上多少 */
const NECK_Y = 0.42;
const HEAD_UP = 0.34;
const TORSO_H = 0.68;
const ARM_RINGS = 26;
const ARM_SEGS = 22;

type Face = Record<'lid' | 'mouth' | 'pupil' | 'strain' | 'droop', { value: number }>;
type Tints = Record<'base' | 'mark' | 'white' | 'iris', { value: THREE.Color }>;

function vinyl(color = 0xffffff, roughness = 0.5): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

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

/** 在物件自己的座標上畫花紋：paint 是一段 GLSL，改 c（顏色）與 gloss（0 原樣、1 亮面） */
function painted(tints: Tints, paint: string, extra: Record<string, { value: unknown }> = {}): THREE.MeshStandardMaterial {
  const m = vinyl();
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uBase: tints.base, uMark: tints.mark, uWhite: tints.white, uIris: tints.iris }, extra);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRest;
        uniform vec3 uBase; uniform vec3 uMark; uniform vec3 uWhite; uniform vec3 uIris;
        ${Object.keys(extra).map((k) => `uniform float ${k};`).join('\n')}
        // 距離轉成柔邊遮罩：遠近都剛好一個像素寬
        float cut(float d) { float w = max(fwidth(d), 0.0015); return 1.0 - smoothstep(-w, w, d); }
        float oval(vec2 p, vec2 r) { float k = length(p / r); return (k - 1.0) * min(r.x, r.y); }
        float stick(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }`)
      .replace('#include <map_fragment>', `vec3 c = uBase; float gloss = 0.0;\n{ ${paint} }\ndiffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, gloss);');
  };
  m.customProgramCacheKey = () => paint;
  return m;
}

const FACE_GLSL = /* glsl */ `
  vec2 p = vRest.xy;
  vec2 q = vec2(abs(p.x), p.y);
  bool front = vRest.z > 0.0;
  // 額頭三道紋、兩頰各兩道
  float mark = min(stick(p, vec2(0.0, 0.25), vec2(0.0, 0.40), 0.026), stick(q, vec2(0.105, 0.27), vec2(0.12, 0.385), 0.022));
  // 各組花紋先各自取柔邊再切區域：距離在分界處跳值的話，會畫出一條細裂紋
  float back = min(min(abs(p.y - 0.22), abs(p.y - 0.02)), abs(p.y + 0.18)) - 0.04;
  vec2 side = vec2(vRest.z, p.y);
  float cheek = min(stick(side, vec2(-0.02, 0.03), vec2(0.15, 0.0), 0.02), stick(side, vec2(-0.02, -0.075), vec2(0.13, -0.085), 0.02));
  c = mix(c, uMark, max(mix(cut(back), cut(mark), front ? 1.0 : 0.0), cut(cheek) * smoothstep(0.35, 0.37, q.x)));
  if (front) {
    // 白口鼻：兩團圓臉頰，往上收成一道細白線
    float muzzle = min(oval(q - vec2(0.085, -0.19), vec2(0.17, 0.135)), stick(p, vec2(0.0, -0.1), vec2(0.0, 0.05), 0.035 - 0.12 * max(0.0, p.y + 0.02)));
    c = mix(c, uWhite, cut(muzzle));
    c = mix(c, vec3(0.96, 0.42, 0.40), 0.55 * (1.0 - smoothstep(0.35, 1.0, length((q - vec2(0.345, -0.13)) / vec2(0.085, 0.06)))));

    vec3 ink = vec3(0.045, 0.022, 0.018);
    // 眼睛：又大又圓的亮面黑眼珠，下緣透出虹膜色
    vec2 e = q - vec2(0.205, -0.005);
    vec2 r = vec2(0.086, 0.106) * (1.0 + 0.13 * uPupil);
    float eye = cut(oval(e, r));
    vec3 ball = mix(uIris, ink, smoothstep(-0.95, 0.05, e.y / r.y) );
    ball = mix(ball, ink, cut(oval(e - vec2(0.0, 0.006), r * mix(0.62, 0.9, uPupil))));
    // 反光：兩眼同一側才像同一盞燈
    vec2 g = vec2(p.x - sign(p.x) * 0.205, p.y + 0.005);
    float shine = max(cut(length(g - vec2(-0.028, 0.044)) - 0.027 * (1.0 + 0.25 * uPupil)), cut(length(g - vec2(0.03, -0.042)) - 0.013 * (1.0 + 0.4 * uPupil)));
    ball = mix(ball, vec3(1.0), shine);
    // 眼皮由上往下蓋；閉到底換成一條彎彎的線，笑的時候往上彎
    // 笑的時候改由下眼瞼往上推，瞇起來才不會像在瞪人
    float bend = mix(-1.0, 1.0, smoothstep(0.12, 0.4, uMouth) * (1.0 - uDroop));
    float round_ = 0.35 * r.y * (e.x * e.x) / (r.x * r.x);
    float lidY = bend > 0.0 ? mix(-1.3, 0.75, uLid) * r.y - round_ : mix(1.3, -0.95, uLid) * r.y + round_ * uLid;
    // 使勁拉的時候眼睛擠成 > <，不必畫眼珠
    float squeeze = step(0.75, uStrain);
    eye *= 1.0 - squeeze;
    float open = eye * (bend > 0.0 ? 1.0 - cut(e.y - lidY) : 1.0 - cut(lidY - e.y));
    c = mix(c, uBase, eye * (1.0 - open) * step(0.01, uLid));
    c = mix(c, ball, open);
    c = mix(c, ink, eye * cut(abs(e.y - lidY) - 0.012) * step(0.02, uLid) * step(uLid, 0.9));
    gloss = open;
    float arc = e.y + 0.012 - bend * 0.052 * (0.45 - pow(e.x / 0.086, 2.0));
    c = mix(c, ink, cut(max(abs(arc) - 0.0135, abs(e.x) - 0.088)) * smoothstep(0.8, 0.95, uLid) * (1.0 - squeeze));
    float chevron = stick(vec2(e.x, abs(e.y)), vec2(-0.062, 0.0), vec2(0.066, 0.058), 0.0155);
    c = mix(c, ink, cut(chevron) * squeeze);
    // 八字眉：內側高、外側低，看得出在著急
    float brow = stick(q, vec2(0.135, 0.178), vec2(0.265, 0.138), 0.0165);
    c = mix(c, ink, cut(brow) * smoothstep(0.2, 0.4, uStrain));

    // 嘴：平常是 ω，張開時是圓圓的倒三角，看得到舌頭和小尖牙
    vec2 w = vec2(q.x - 0.043, p.y + 0.155);
    float smile = max(abs(length(w) - 0.043) - 0.0095, w.y);
    float busy = smoothstep(0.2, 0.4, uStrain) * (1.0 - smoothstep(0.1, 0.2, uMouth));
    c = mix(c, ink, cut(smile) * (1.0 - smoothstep(0.03, 0.12, uMouth)) * (1.0 - busy));
    // 咬牙：扁扁的一排牙，嘴角往下
    if (busy > 0.0) {
      vec2 g2 = vec2(p.x, p.y + 0.182 + p.x * p.x * 2.6);
      vec2 box = abs(g2) - vec2(0.066, 0.017);
      float grit = length(max(box, 0.0)) + min(max(box.x, box.y), 0.0) - 0.012;
      vec3 teeth = mix(vec3(1.0, 0.98, 0.94), ink, max(cut(abs(g2.y) - 0.0035), cut(abs(abs(g2.x) - 0.034) - 0.0035)));
      teeth = mix(teeth, ink, cut(abs(g2.x) - 0.0035));
      c = mix(c, ink, cut(grit - 0.011) * busy);
      c = mix(c, teeth, cut(grit) * busy);
    }
    if (uMouth > 0.03) {
      vec2 mr = vec2(0.03 + 0.07 * sqrt(uMouth), 0.02 + 0.11 * uMouth);
      vec2 d = p - vec2(0.0, -0.168);
      // 呵欠是直的橢圓，笑是上緣平的倒三角
      float bowl = mix(max(oval(d, mr), d.y), oval(d + vec2(0.0, 0.045), vec2(mr.x * 0.62, mr.y * 0.72)), step(0.5, uDroop));
      vec3 cave = mix(vec3(0.36, 0.05, 0.06), vec3(0.98, 0.45, 0.47), cut(oval(d - vec2(0.0, -mr.y * 0.95), vec2(mr.x * 0.72, mr.y * 0.55))));
      float fang = max(abs(abs(d.x) - mr.x * 0.56) * 1.7 - d.y - 0.03 * min(1.0, uMouth * 1.6), d.y);
      cave = mix(cave, vec3(1.0, 0.98, 0.94), cut(fang));
      c = mix(c, ink, cut(max(bowl - 0.011, d.y - mix(0.008, 0.1, step(0.5, uDroop)))));
      c = mix(c, cave, cut(bowl));
    }
  }`;

const BODY_GLSL = /* glsl */ `
  float a = atan(vRest.x, vRest.z);
  float band = abs(fract(vRest.y * 5.2 + 0.1) - 0.5) - 0.17;
  c = mix(c, uMark, cut(max(band * 0.2, 0.85 - abs(a))));
  c = mix(c, uWhite, cut(max(oval(vec2(vRest.x, vRest.y - 0.24), vec2(0.25, 0.4)), -vRest.z)));`;

/** 手臂：ring 從肩膀 0 到手腕 1，畫兩道紋和白襪子 */
const ARM_GLSL = /* glsl */ `
  float k = vRest.y;
  c = mix(c, uMark, cut(min(abs(k - 0.34), abs(k - 0.54)) - 0.045));
  c = mix(c, uWhite, cut(0.72 + 0.02 * sin(vRest.x * 19.0) - k));`;

const TAIL_GLSL = /* glsl */ `
  c = mix(c, uMark, cut(abs(fract(vRest.y * 3.4) - 0.5) * 0.29 - 0.055));
  c = mix(c, uWhite, cut(1.02 - vRest.y));`;

interface Arm {
  tube: THREE.Mesh;
  paw: THREE.Group;
}

export class CatActor {
  readonly root = new THREE.Group();
  /** 眼皮 0 全開 1 全閉；嘴 0 閉 1 大開；瞳孔 0 原樣 1 放大；使勁 0.5 八字眉 1 用力擠眼；droop 1 睏倦的下彎眼和橢圓嘴 */
  readonly face: Face = { lid: { value: 0 }, mouth: { value: 0 }, pupil: { value: 0 }, strain: { value: 0 }, droop: { value: 0 } };
  /** 0..1 特寫中：少往旁邊躲，臉才不會被門板切到 */
  front = 0;
  /** 0..1 開心時抬高、兩掌往旁邊挪 */
  rise = 0;
  /** 0..1 兩掌往外挪，露出下半張臉 */
  spread = 0;

  /** 門板現在的角度（0 關上） */
  door = Math.PI / 2;

  private readonly tints: Tints = {
    base: { value: new THREE.Color() },
    mark: { value: new THREE.Color() },
    white: { value: new THREE.Color() },
    iris: { value: new THREE.Color() },
  };
  private readonly plain = painted(this.tints, '');
  private readonly white = painted(this.tints, 'c = uWhite;');
  private readonly pink = vinyl(PINK, 0.55);
  private readonly head = new THREE.Group();
  private readonly ears: THREE.Group[] = [];
  private readonly torso = new THREE.Group();
  private readonly arms: Record<'-1' | '1', Arm>;
  private readonly hat = new THREE.Group();
  private hatLevel = 0;
  private readonly bow = new THREE.Group();
  private readonly bowMat = vinyl();
  private readonly tail: THREE.SkinnedMesh;
  private readonly tailBones: THREE.Bone[] = [];
  private tailPhase = 0;
  private lastTime = 0;
  private readonly turn = new THREE.Euler();
  private readonly pawShade: Record<string, THREE.Mesh> = {};
  private readonly shade = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: softDot(), color: 0x1c0d04, transparent: true, opacity: 0.7, depthWrite: false })
  );

  constructor() {
    this.setCoat(0);
    this.buildHead();
    this.buildTorso();
    this.tail = this.buildTail();
    const armMat = painted(this.tints, ARM_GLSL);
    this.arms = { '-1': this.buildArm(armMat), '1': this.buildArm(armMat) };
    this.shade.rotation.x = -Math.PI / 2;
    this.root.add(this.shade, this.torso, this.tail, this.head);
    for (const key of ['-1', '1'] as const) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), this.shade.material);
      m.rotation.x = -Math.PI / 2;
      this.pawShade[key] = m;
      this.root.add(m);
    }
  }

  private add(to: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  }

  private buildHead(): void {
    // 飯糰形的頭：下半比較寬，臉頰鼓鼓的，正面壓平一點讓五官不變形
    const geo = new THREE.SphereGeometry(1, 72, 54);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const wide = 1 + 0.06 * Math.max(0, -y) - 0.09 * Math.max(0, y) ** 2;
      const flat = z > 0 ? z * (1 - 0.1 * z * z) : z;
      pos.setXYZ(i, x * HEAD.x * wide, y * HEAD.y, flat * HEAD.z);
    }
    geo.computeVertexNormals();
    // 球面接縫在背後，法線會斷開；反正看不到，但影子要平順
    const skull = new THREE.Group();
    skull.position.y = HEAD_UP;
    this.head.add(skull);
    this.add(skull, geo, painted(this.tints, FACE_GLSL, { uStrain: this.face.strain, uDroop: this.face.droop, uLid: this.face.lid, uMouth: this.face.mouth, uPupil: this.face.pupil }));
    const nose = this.add(skull, new THREE.SphereGeometry(1, 24, 18), vinyl(0xf0788a, 0.3), 0, -0.112, 0.378);
    nose.scale.set(0.043, 0.03, 0.03);

    // 耳朵：圓頭三角，前面凹一塊粉紅
    const cone = (r: number, h: number): THREE.LatheGeometry =>
      new THREE.LatheGeometry(
        Array.from({ length: 25 }, (_, i) => {
          const u = i / 24;
          return new THREE.Vector2(Math.max(0.0005, r * Math.sqrt(1 - u ** 2.2) * (1 - 0.45 * u)), u * h);
        }),
        36
      );
    for (const s of [1, -1]) {
      const ear = new THREE.Group();
      ear.position.set(s * 0.315, 0.235, -0.02);
      const tilt = new THREE.Group();
      tilt.rotation.set(-0.06, s * 0.22, -s * 0.42);
      ear.add(tilt);
      this.add(tilt, cone(0.19, 0.36), this.plain).scale.z = 0.5;
      const inner = this.add(tilt, cone(0.125, 0.25), this.pink, 0, 0.045, 0.046);
      inner.scale.z = 0.5;
      inner.castShadow = false;
      skull.add(ear);
      this.ears.push(ear);
    }
    // 鬍鬚
    const hair = vinyl(0xfffaf0, 0.6);
    for (const s of [1, -1]) {
      for (const k of [0, 1]) {
        const w = this.add(skull, new THREE.CylinderGeometry(0.003, 0.006, 0.26, 8), hair, s * 0.5, -0.135 - k * 0.065, 0.2);
        w.rotation.set(0.25, 0, -s * (Math.PI / 2 - 0.08 + k * 0.2));
        w.castShadow = false;
      }
    }
    // 帽子戴在兩耳之間
    this.hat.position.set(0, HEAD.y - 0.035, 0.03);
    this.hat.rotation.x = 0.1;
    this.hat.scale.setScalar(9);
    skull.add(this.hat);
    // 成就蝴蝶結：夾在左耳下緣，戴帽子也看得到
    this.bow.position.set(0.26, 0.335, 0.17);
    this.bow.rotation.set(-0.35, 0.3, -0.45);
    this.bow.visible = false;
    for (const s of [-1, 1]) {
      const wing = this.add(this.bow, new THREE.SphereGeometry(1, 24, 18), this.bowMat, s * 0.072);
      wing.scale.set(0.072, 0.056, 0.034);
      wing.rotation.z = s * 0.3;
    }
    this.add(this.bow, new THREE.SphereGeometry(0.034, 18, 14), this.bowMat, 0, 0, 0.012);
    skull.add(this.bow);
  }

  private buildTorso(): void {
    // 水滴形身體，底部平貼台面；抬高時只拉長，不會浮起來
    const geo = new THREE.LatheGeometry(
      Array.from({ length: 33 }, (_, i) => {
        const u = i / 32;
        return new THREE.Vector2(Math.max(0.0005, 0.43 * Math.sqrt(Math.max(0, 1 - Math.abs(2 * u - 0.72) ** 2.6 / (u > 0.36 ? 4.1 : 1.0)))), u * TORSO_H);
      }),
      48
    );
    this.add(this.torso, geo, painted(this.tints, BODY_GLSL));
    // 紅項圈和鈴鐺
    const collar = this.add(this.torso, new THREE.TorusGeometry(0.29, 0.038, 14, 48), vinyl(0xd8362a, 0.4), 0, 0.5, 0.06);
    collar.rotation.x = Math.PI / 2 + 0.3;
    const gold = new THREE.MeshStandardMaterial({ color: 0xf2b632, roughness: 0.3, metalness: 0.7 });
    this.add(this.torso, new THREE.SphereGeometry(0.068, 24, 18), gold, 0, 0.37, 0.4);
    this.add(this.torso, new THREE.BoxGeometry(0.07, 0.012, 0.02), vinyl(0x5c3a10), 0, 0.355, 0.46).castShadow = false;
  }

  /** 手臂每一格沿著曲線重新捏形：沒有關節，怎麼伸都圓滑 */
  private buildArm(material: THREE.Material): Arm {
    const geo = new THREE.BufferGeometry();
    const n = (ARM_RINGS + 1) * (ARM_SEGS + 1);
    const index: number[] = [];
    for (let i = 0; i < ARM_RINGS; i++) {
      for (let j = 0; j < ARM_SEGS; j++) {
        const a = i * (ARM_SEGS + 1) + j;
        const b = a + ARM_SEGS + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    geo.setIndex(index);
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const rest = new Float32Array(n * 3);
    for (let i = 0; i <= ARM_RINGS; i++) for (let j = 0; j <= ARM_SEGS; j++) rest.set([(j / ARM_SEGS) * Math.PI * 2, i / ARM_RINGS, 0], (i * (ARM_SEGS + 1) + j) * 3);
    geo.setAttribute('rest', new THREE.BufferAttribute(rest, 3));
    const compile = material.onBeforeCompile;
    if (!material.userData.arm) {
      material.userData.arm = true;
      material.onBeforeCompile = (sh, r) => {
        compile.call(material, sh, r);
        sh.vertexShader = sh.vertexShader.replace('varying vec3 vRest;', 'varying vec3 vRest;\nattribute vec3 rest;').replace('vRest = position;', 'vRest = rest;');
      };
    }
    const tube = this.add(this.root, geo, material);
    tube.frustumCulled = false;

    // 連指手套似的小圓掌：原點在掌底中央
    const paw = new THREE.Group();
    const ball = this.add(paw, new THREE.SphereGeometry(1, 36, 26), this.white, 0, 0.115, -0.05);
    ball.scale.set(0.175, 0.125, 0.19);
    for (const [x, z] of [[-0.098, 0.052], [0, 0.082], [0.098, 0.052]]) this.add(paw, new THREE.SphereGeometry(1, 24, 18), this.white, x, 0.082, z).scale.set(0.068, 0.078, 0.082);
    // 肉球
    const pad = this.add(paw, new THREE.SphereGeometry(1, 24, 16), this.pink, 0, 0.012, -0.055);
    pad.scale.set(0.085, 0.022, 0.07);
    for (const [x, z] of [[-0.098, 0.066], [0, 0.098], [0.098, 0.066]]) this.add(paw, new THREE.SphereGeometry(1, 18, 12), this.pink, x, 0.018, z).scale.set(0.034, 0.02, 0.038);
    this.root.add(paw);
    return { tube, paw };
  }

  private buildTail(): THREE.SkinnedMesh {
    const N = 9;
    const L = 1.2;
    const geo = new THREE.LatheGeometry(
      Array.from({ length: 49 }, (_, i) => {
        const y = (i / 48) * (L + 0.09);
        const tip = Math.max(0, (y - L + 0.03) / 0.12);
        return new THREE.Vector2(Math.max(0.0005, (0.085 + 0.025 * (y / L)) * Math.sqrt(1 - Math.min(1, tip) ** 2)), y);
      }),
      24
    );
    const p = geo.attributes.position;
    const idx = new Uint16Array(p.count * 4);
    const wgt = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const at = THREE.MathUtils.clamp((p.getY(i) / L) * (N - 1), 0, N - 1.001);
      const b = Math.floor(at);
      idx.set([b, b + 1, 0, 0], i * 4);
      wgt.set([1 - (at - b), at - b, 0, 0], i * 4);
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(wgt, 4));
    for (let i = 0; i < N; i++) {
      const b = new THREE.Bone();
      b.position.y = i ? L / (N - 1) : 0;
      this.tailBones[i - 1]?.add(b);
      this.tailBones.push(b);
    }
    const mesh = new THREE.SkinnedMesh(geo, painted(this.tints, TAIL_GLSL));
    mesh.add(this.tailBones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(this.tailBones));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    // 陰影隔格更新時，three 不會重算骨架，畫之前自己補
    mesh.onBeforeRender = () => mesh.skeleton.update();
    return mesh;
  }

  setCoat(i: number): void {
    const c = COATS[i] ?? COATS[0];
    for (const k of ['base', 'mark', 'white', 'iris'] as const) this.tints[k].value.setHex(c[k]);
  }

  /** 成就越多，蝴蝶結越高級；0 是還沒有 */
  setBow(level: number): void {
    this.bow.visible = level > 0;
    this.bowMat.color.setHex(BOWS[level - 1] ?? 0xffffff);
    this.bowMat.metalness = level === BOWS.length ? 0.9 : 0;
    this.bowMat.roughness = level === BOWS.length ? 0.28 : 0.5;
  }

  /** 解鎖的帽子：0 沒有、1 派對帽、2 廚師帽、3 紳士帽、4 金皇冠 */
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

  update(p: Pose, side: -1 | 1, time: number): void {
    const breath = Math.sin(time * 2.6) * 0.012;
    // 伸掌時頭往另一側讓開，手臂才不會擋住臉
    const dodge = smooth(p.pz, -0.7, -0.1) * side;
    const roll = THREE.MathUtils.clamp(p.headRoll * 0.8 + dodge * 0.13, -0.3, 0.3);
    /** 鼻尖的位置 */
    const out = Math.min(lerp(-1.15, 0.62, p.cat), this.doorLimit(Math.abs(dodge) * 0.05 + Math.abs(roll) * 0.22));
    const visible = p.cat > 0.01 || p.door > 0.02;
    for (const o of [this.head, this.torso, this.tail, this.shade]) o.visible = visible;

    // 退到門楣後面時低頭，耳朵才不會被切掉
    const duck = 0.2 * smooth(-out, -0.3, 0.12);
    const strain = this.face.strain.value;
    const lift = (Math.abs(dodge) * (0.1 + 0.06 * this.front) + this.rise * 0.14) * (1 - duck * 3) - duck + strain * Math.sin(time * 47) * 0.008;
    const x = DOOR_X - dodge * 0.05;
    this.head.position.set(x, DECK_Y + NECK_Y + lift + breath, out - 0.42);
    this.turn.set(p.headPitch * 0.9 - Math.abs(dodge) * 0.08 - strain * 0.1, p.headYaw, roll, 'YXZ');
    this.head.quaternion.setFromEuler(this.turn);

    // 身體底部一直貼著台面，抬頭時只拉長
    const back = out - 0.8;
    this.torso.position.set(x * 0.5 + DOOR_X * 0.5, DECK_Y + 0.012, back);
    this.torso.scale.y = 1 + (lift + breath) / TORSO_H;
    this.shade.position.set(DOOR_X, DECK_Y + 0.022, back + 0.1);

    // 尾巴從身後豎起來慢慢擺；開心時擺得快，卡住時煩躁地甩
    // 尾尖要比耳朵低，不然從正面看像第三隻耳朵
    this.tail.position.set(DOOR_X + 0.4, DECK_Y - 0.12, back - 0.32);
    this.tailPhase += Math.min(0.1, Math.max(0, time - this.lastTime)) * (1.5 + this.rise * 8 + p.jam * 5);
    this.lastTime = time;
    this.tailBones.forEach((b, i) => {
      const k = i / this.tailBones.length;
      b.rotation.z = (i ? 0.02 : -0.16) + 0.13 * k * k + Math.sin(this.tailPhase - i * 0.55) * (0.05 + 0.13 * k);
      b.rotation.x = i ? 0.02 + 0.03 * Math.sin(this.tailPhase * 0.6 - i * 0.4) : -0.05;
    });

    // 平常偶爾抖耳朵；困惑時壓成飛機耳
    const twitch = Math.max(0, Math.sin(time * 1.7) - 0.93) * 6 * Math.sin(time * 46);
    const flat = Math.max(p.ears, strain) * 0.5;
    this.ears[0].rotation.z = -flat + twitch * 0.35;
    this.ears[1].rotation.z = flat;

    for (const key of ['-1', '1'] as const) {
      const s = Number(key);
      // 沒在撈硬幣的手搭在門口；要撈的那隻從搭著的位置平順伸出去
      const k = s === side ? smooth(p.pz, -0.95, -0.45) : 0;
      const open = Math.max(this.rise, this.spread);
      const rest = { x: DOOR_X + s * (0.36 + open * 0.08) - dodge * 0.05, z: out + 0.0 };
      // 縮進門裡時掌扒在進幣導軌上，不能插進去
      const perch = 0.15 * smooth(rest.z, -0.62, -0.36) * (1 - smooth(rest.z, 0.2, 0.36));
      const at = new THREE.Vector3(lerp(rest.x, p.px, k), lerp(DECK_Y + 0.02 + perch, p.py, k), lerp(rest.z, p.pz, k));
      const arm = this.arms[key];
      arm.tube.visible = arm.paw.visible = this.pawShade[key].visible = visible;
      this.pawShade[key].position.set(at.x, DECK_Y + 0.024, at.z - 0.04);
      arm.paw.position.copy(at);
      arm.paw.rotation.set(-p.pawPitch * k, lerp(s * 0.12, 0, k), 0);
      this.shapeArm(arm, new THREE.Vector3(DOOR_X + s * 0.3 - dodge * 0.04, DECK_Y + 0.33 + lift * 0.6, back + 0.12), s, k);
    }
  }

  /** 門還沒全開時鼻尖最多到哪裡：頭當成橢圓，剛好貼著門板內側 */
  private doorLimit(aside: number): number {
    const sin = Math.sin(this.door);
    const cos = Math.cos(this.door);
    if (cos < 0.02) return Infinity;
    const girth = Math.hypot((HEAD.x + 0.05) * sin, (HEAD.z + 0.03) * cos);
    return Math.max(-1.15, ((DOOR_W / 2 - aside) * sin - girth) / cos + 0.42);
  }

  private shapeArm(arm: Arm, from: THREE.Vector3, side: number, reaching: number): void {
    arm.paw.updateMatrix();
    const wrist = new THREE.Vector3(0, 0.12, -0.1).applyMatrix4(arm.paw.matrix);
    const mid = from.clone().lerp(wrist, 0.55);
    mid.y += 0.1 + 0.1 * reaching;
    mid.x += side * (0.07 + 0.05 * reaching);
    const curve = new THREE.QuadraticBezierCurve3(from, mid, wrist);
    const pos = arm.tube.geometry.attributes.position as THREE.BufferAttribute;
    const nor = arm.tube.geometry.attributes.normal as THREE.BufferAttribute;
    const at = new THREE.Vector3();
    const t = new THREE.Vector3();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (let i = 0; i <= ARM_RINGS; i++) {
      const u = i / ARM_RINGS;
      curve.getPoint(u, at);
      curve.getTangent(u, t);
      a.set(1, 0, 0).addScaledVector(t, -t.x).normalize();
      b.crossVectors(t, a);
      // 兩端收圓，肩膀粗一點
      const cap = Math.sqrt(1 - Math.max(0, 1 - u * 7) ** 2);
      const r = Math.max(0.002, lerp(0.15, 0.118, u) * cap);
      for (let j = 0; j <= ARM_SEGS; j++) {
        const g = (j / ARM_SEGS) * Math.PI * 2;
        n.copy(a).multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g));
        const v = i * (ARM_SEGS + 1) + j;
        pos.setXYZ(v, at.x + n.x * r, at.y + n.y * r, at.z + n.z * r);
        n.addScaledVector(t, -Math.max(0, 1 - u * 7)).normalize();
        nor.setXYZ(v, n.x, n.y, n.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
}
