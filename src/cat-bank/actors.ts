import * as THREE from 'three';
import { HAND_HOME, type Pose } from './choreography';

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

/**
 * 把低面數的手磨圓：先把貼圖接縫焊起來，再做一次 Loop 細分。
 * 原貼圖在虎口接縫有髒點，所以不用貼圖，改成乾淨的膚色、指尖微粉，跟玩具房子同一套質感。
 */
function toyHand(src: THREE.BufferGeometry, isTip: (joint: number) => boolean): THREE.BufferGeometry {
  const [pos, si, sw] = [src.attributes.position, src.attributes.skinIndex, src.attributes.skinWeight];
  const seen = new Map<string, number>();
  const pts: THREE.Vector3[] = [];
  const bind: Map<number, number>[] = [];
  const weld = Array.from({ length: pos.count }, (_, v) => {
    const key = [pos.getX(v), pos.getY(v), pos.getZ(v)].map((n) => n.toFixed(5)).join();
    let at = seen.get(key);
    if (at === undefined) {
      seen.set(key, (at = pts.length));
      pts.push(new THREE.Vector3().fromBufferAttribute(pos, v));
      const w = new Map<number, number>();
      for (let c = 0; c < 4; c++) if (sw.getComponent(v, c) > 0) w.set(si.getComponent(v, c), (w.get(si.getComponent(v, c)) ?? 0) + sw.getComponent(v, c));
      bind.push(w);
    }
    return at;
  });
  const tris: number[][] = [];
  for (let i = 0; i < src.index!.count; i += 3) {
    const t = [0, 1, 2].map((k) => weld[src.index!.getX(i + k)]);
    if (new Set(t).size === 3) tris.push(t);
  }
  /** 每條邊兩側的對角頂點 */
  const edges = new Map<string, { a: number; b: number; far: number[]; mid: number }>();
  const near = pts.map(() => new Set<number>());
  const rim = pts.map(() => new Set<number>());
  const id = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);
  for (const t of tris) {
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]];
      near[a].add(b);
      near[b].add(a);
      const e = edges.get(id(a, b)) ?? { a, b, far: [], mid: 0 };
      e.far.push(c);
      edges.set(id(a, b), e);
    }
  }
  const out = pts.map((p) => p.clone());
  const outBind = bind.map((w) => w);
  for (const e of edges.values()) {
    const m = pts[e.a].clone().add(pts[e.b]).multiplyScalar(e.far.length === 2 ? 3 / 8 : 1 / 2);
    if (e.far.length === 2) m.addScaledVector(pts[e.far[0]], 1 / 8).addScaledVector(pts[e.far[1]], 1 / 8);
    else {
      rim[e.a].add(e.b);
      rim[e.b].add(e.a);
    }
    e.mid = out.length;
    out.push(m);
    const w = new Map<number, number>();
    for (const v of [e.a, e.b]) for (const [j, x] of bind[v]) w.set(j, (w.get(j) ?? 0) + x / 2);
    outBind.push(w);
  }
  pts.forEach((p, v) => {
    // 開口邊緣（手腕那圈）留在原位，藏在袖口裡
    const n = near[v].size;
    if (rim[v].size || n < 3) return;
    const beta = n === 3 ? 3 / 16 : 3 / (8 * n);
    out[v].copy(p).multiplyScalar(1 - n * beta);
    for (const o of near[v]) out[v].addScaledVector(pts[o], beta);
  });
  const index: number[] = [];
  for (const [a, b, c] of tris) {
    const [x, y, z] = [edges.get(id(a, b))!.mid, edges.get(id(b, c))!.mid, edges.get(id(c, a))!.mid];
    index.push(a, x, z, x, b, y, z, y, c, x, y, z);
  }
  const joints = new Uint16Array(out.length * 4);
  const weights = new Float32Array(out.length * 4);
  const color = new Float32Array(out.length * 3);
  const [skin, tip, mix] = [new THREE.Color(0xf6bd9c), new THREE.Color(0xf59a84), new THREE.Color()];
  outBind.forEach((w, v) => {
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((a, [, x]) => a + x, 0) || 1;
    top.forEach(([j, x], c) => {
      joints[v * 4 + c] = j;
      weights[v * 4 + c] = x / sum;
    });
    mix.copy(skin).lerp(tip, 0.75 * top.reduce((a, [j, x]) => a + (isTip(j) ? x / sum : 0), 0));
    mix.toArray(color, v * 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out.flatMap((p) => [p.x, p.y, p.z])), 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(joints, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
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

/** 袖子只留手腕後面一小截袖口：任何畫面比例都不會拖出一條長手臂 */
const SLEEVE_LENGTH = 0.075;
/** 前臂從手腕往手肘的方向 */
const ARM_DIR = new THREE.Vector3(0.93, 0.26, 0.1).normalize();
/** 被夾時手指朝上，手臂改往右下走，手腕才不會折成直角 */
const ARM_PINCHED = new THREE.Vector3(0.74, -0.42, 0.32).normalize();
const smooth = THREE.MathUtils.smoothstep;

/** 從 CC0 女主人模型切出右前臂，五指骨架保留；以「指尖」定位。 */
export class HandActor {
  readonly root = new THREE.Group();
  private bones = new Map<string, RestBone>();
  private readonly mats: THREE.Material[] = [];
  private sleeveMat: THREE.Material | null = null;
  private casters: THREE.Object3D[] = [];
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
    const tips = new Set(mesh.skeleton.bones.map((b, i) => (/^RightHand\w+3$/.test(b.name) ? i : -1)));
    mesh.geometry = toyHand(geo, (j) => tips.has(j));
    geo.dispose();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
    mesh.material = mat;
    this.skin = mat;
    mat.transparent = true;
    this.mats.push(mat);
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
    const sleeve = this.addSleeve();
    // 先只寫深度再上色：半透明時只看得到最外層，不會透出袖子裡的前臂和另一面的手指
    const inner = mesh.clone();
    inner.bind(mesh.skeleton, mesh.bindMatrix);
    inner.frustumCulled = false;
    // 先畫的那個也要用這一格的骨架，不然深度慢一格，手指會被自己遮掉
    freshBones(inner);
    mesh.parent!.add(inner);
    const shell = sleeve.clone();
    sleeve.parent!.add(shell);
    for (const m of [inner, shell]) {
      const only = (m.material as THREE.Material).clone();
      only.colorWrite = false;
      m.material = only;
      m.castShadow = m.receiveShadow = false;
      m.renderOrder = 3;
    }
    mesh.renderOrder = sleeve.renderOrder = 4;
    sleeve.castShadow = true;
    this.casters = [mesh, sleeve];
    this.root.add(gltfScene);
    this.root.scale.setScalar(HAND_SCALE);
  }

  /** 模型只留前臂；手肘以上換成一截帶皺褶的袖子，套在外面蓋住切口，尾端收圓 */
  private addSleeve(): THREE.Mesh {
    const fore = this.bones.get('RightForeArm')!.bone;
    const elbow = fore.getWorldPosition(new THREE.Vector3());
    const wrist = this.bones.get('RightHand')!.bone.getWorldPosition(new THREE.Vector3());
    const dir = elbow.clone().sub(wrist).normalize();
    const reach = elbow.distanceTo(wrist);
    // 手套那種短羅紋袖口：往後微微張開，尾端一圈反摺邊，平平收住
    const L = SLEEVE_LENGTH;
    const profile: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const y = (i / 40) * L;
      const band = 0.0035 * smooth(y, L * 0.66, L * 0.72);
      const lip = Math.max(0, (y - L * 0.93) / (L * 0.07));
      profile.push(new THREE.Vector2(0.0325 + 0.003 * (y / L) + band - 0.004 * lip * lip, y));
    }
    // 袖口裡面凹進去一點，看得出是手套開口，不是切斷的手臂
    for (const [r, y] of [[0.03, L], [0.027, L * 0.94], [0.0001, L * 0.92]]) profile.push(new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(profile, 144);
    const p = geo.attributes.position;
    const tint = new Float32Array(p.count * 3).fill(1);
    for (let i = 0; i < p.count; i++) {
      const k = i % profile.length;
      // 羅紋只在前段，反摺邊是平的
      const rib = p.getY(i) < L * 0.68 ? 1 + Math.max(-0.4, Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 24)) * 0.03 : 1;
      p.setX(i, p.getX(i) * rib);
      p.setZ(i, p.getZ(i) * rib);
      if (k > 41) tint.fill(0.55, i * 3, i * 3 + 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    geo.computeVertexNormals();
    const sleeve = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0x2f6c86, roughness: 0.95, vertexColors: true, bumpMap: weave(), bumpScale: 1.2 })
    );
    sleeve.material.transparent = true;
    this.sleeveMat = sleeve.material;
    sleeve.receiveShadow = true;
    sleeve.position.copy(wrist).addScaledVector(dir, reach * 0.3);
    sleeve.quaternion.copy(turn);
    fore.attach(sleeve);
    return sleeve;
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
  private readonly armDir = new THREE.Vector3();
  /** 1＝痛到五指張開 */
  hurt = 0;
  /** 1＝只是示意「點下去會拿這枚」，半透明才不擋住其他硬幣 */
  ghost = 0;

  /** 夾到時手指泛紅 */
  flush(k: number): void {
    this.skin?.emissive.setRGB(0.3 * k, 0.02 * k, 0.01 * k);
  }

  update(p: Pose, time: number): void {
    this.root.visible = Math.hypot(p.hx - HAND_HOME.x, p.hy - HAND_HOME.y, p.hz - HAND_HOME.z) > 0.2;
    if (!this.root.visible) return;
    for (const m of this.mats) m.opacity = 1 - 0.3 * this.ghost;
    // 示意的手沒有真的在那裡，不投影子
    for (const o of this.casters) o.castShadow = this.ghost < 0.5;
    if (this.sleeveMat) this.sleeveMat.opacity = 1 - 0.42 * this.ghost;
    const mix = (o: number, g: number, k: number): number =>
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(THREE.MathUtils.lerp(o, g, p.grip), k, p.poke), 0.04, this.flat);
    for (const f of FINGERS) {
      const c = CURLS[f];
      for (let i = 0; i < 3; i++) {
        this.rotate(`RightHand${f}${i + 1}`, [[this.curlAxis, THREE.MathUtils.lerp(mix(c.open[i], c.pinch[i], c.poke[i]), i ? 0.08 : -0.12, this.hurt)], ...(i ? [] : [[this.palmAxis, FAN[f] * Math.max(this.hurt, 0.4 * this.flat)] as [THREE.Vector3, number]])]);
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
    // 手掌怎麼轉，前臂都往畫面右下、鏡頭這側走：很快就出畫面，不會拖一條長手臂
    const hand0 = wrist.bone.getWorldQuaternion(new THREE.Quaternion());
    const arm0 = fore.bone.getWorldQuaternion(new THREE.Quaternion());
    const now = fore.bone.getWorldPosition(new THREE.Vector3()).sub(wrist.bone.getWorldPosition(new THREE.Vector3())).normalize();
    arm0.premultiply(new THREE.Quaternion().setFromUnitVectors(now, this.armDir.copy(ARM_DIR).lerp(ARM_PINCHED, this.flat).normalize()));
    fore.bone.quaternion.copy(fore.bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(arm0));
    wrist.bone.quaternion.copy(arm0.invert().multiply(hand0));
    this.root.updateMatrixWorld(true);

    if (this.hurt > 0.001) {
      // 手腕往後翹：手背和張開的五指正對鏡頭，前臂留在原來的方向
      const hand = wrist.bone.getWorldQuaternion(new THREE.Quaternion());
      hand.premultiply(new THREE.Quaternion().setFromAxisAngle(side.clone().negate(), this.hurt * 0.85));
      wrist.bone.quaternion.copy(fore.bone.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hand));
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
