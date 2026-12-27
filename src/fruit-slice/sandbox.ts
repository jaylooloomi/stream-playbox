import type RapierType from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { SeededRng } from '../engine/prng';
import type { SliceAudio } from './audio';
import { FRUITS, type FruitKind, textureOf } from './catalog';
import { AIM_SECONDS, AIM_SLOWDOWN, motionAt, MOTIONS, makePuzzles, scoreShot, SHOTS, smallerShare, TIME_LIMIT, type Puzzle, type Shot } from './challenge';
import { type CutStep, FruitBag, isChopped, planRound, type RoundPlan } from './director';
import { buildFruit, finishFruit, isGolden, poseQuaternion, soupBounds, soupGeometry, warmupFruit, type FruitData, type FruitModel } from './fruitMesh';
import { Juice } from './juice';
import { sliceSoup, soupVolume, STRIDE } from './slicer';
import { BOARD, createStage, GROUND_Y, makeKnife, type Stage } from './stage';
import { ContactShadows } from './contact';
import { makeHands } from './hand';

type Rapier = typeof RapierType;
type Script = Generator<void, void, number>;

interface Piece {
  soup: Float32Array;
  mesh: THREE.Mesh;
  body: RapierType.RigidBody;
  volume: number;
}
interface PileSlot {
  position: THREE.Vector3;
  mesh: THREE.Mesh | null;
  model: FruitModel | null;
  kind: FruitKind | null;
  seed: number;
  /** 背景執行緒計算中 */
  pending: boolean;
  /** 補進來的時間，負值代表等待中 */
  age: number;
}

const SLOT_XZ: readonly (readonly [number, number])[] = [
  [-4.3, -3.95], [-2.15, -3.85], [0, -3.95], [2.15, -3.85], [4.3, -3.95],
  [-5.5, -6], [-3.3, -6.1], [-1.1, -6], [1.1, -6.1], [3.3, -6], [5.5, -6.1],
  [-5.3, -1.75], [5.3, -1.75], [-5.2, 0.55], [5.2, 0.55], [-5, 2.75], [5, 2.75],
];
const UP = new THREE.Vector3(0, 1, 0);
const MIN_VOLUME = 0.004;
const MAX_PIECES = 60;
const GRAVITY = -14;
const ease = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

interface Challenge {
  puzzles: Puzzle[];
  shots: Shot[];
}

/** 剖開整顆時的專屬驚喜 */
const SURPRISES: Record<string, { color: number; count: number; size: number; puddle: number }> = {
  coconut: { color: 0xe6f1f3, count: 110, size: 2.4, puddle: 1.5 },
  pomegranate: { color: 0xc4082a, count: 60, size: 2.2, puddle: 0.6 },
  passion: { color: 0xffb52a, count: 50, size: 2.1, puddle: 0.9 },
  watermelon: { color: 0, count: 60, size: 2.1, puddle: 1.1 },
};
/** 殼太硬，第一刀會先彈開 */
const HARD = new Set(['coconut', 'durian']);

export interface SandboxOptions {
  seed: number;
  /** 指定第一顆水果（測試與截圖用） */
  first?: string;
  /** 不用 Worker，全部同步產生（自動化測試用） */
  sync?: boolean;
  onFruit: (kind: FruitKind, count: number, golden: boolean) => void;
  onIdle: (waiting: boolean) => void;
  /** 自由切時已經切得夠碎，即將自動換下一顆 */
  onChopped: () => void;
  onAim: (index: number, target: number, kind: FruitKind) => void;
  onMiss: () => void;
  onShot: (shot: Shot, index: number) => void;
  onFinish: (shots: Shot[]) => void;
}

export class FruitSandbox {
  readonly stage: Stage;
  auto = true;
  cuts = 0;
  rounds = 0;

  private readonly rng: SeededRng;
  private readonly bag: FruitBag;
  private readonly world: RapierType.World;
  private readonly juice: Juice;
  private readonly knife = makeKnife();
  private readonly contact: ContactShadows;
  private readonly hands = makeHands();
  /** 手掌的碰撞體，不用時停在遠處：[右, 左] */
  private readonly palms: RapierType.RigidBody[];
  private readonly slots: PileSlot[];
  private readonly keepers: FruitModel[] = [];
  private pieces: Piece[] = [];
  /** 被「扶住」等待下一刀的主體 */
  private held: Piece | null = null;
  private model: FruitModel | null = null;
  private kind: FruitKind = FRUITS[0];
  private script: Script | null = null;
  private time = 0;
  private accumulator = 0;
  private push = 0;
  private pushGoal = 0;
  private readonly focus = { x: 0, z: 0, width: 5 };
  private cutting = false;
  private revealing = false;
  private serving = false;
  private readonly manual: { point: THREE.Vector3; yaw: number }[] = [];
  private skipRequested = false;
  private challenge: Challenge | null = null;
  /** 挑戰剩餘秒數；null 代表沒在計時 */
  timeLeft: number | null = null;
  /** 挑戰切完後，要標示百分比的水果塊 */
  marks: { mesh: THREE.Mesh; share: number }[] = [];
  /** 判定畫面已顯示幾秒；null 代表不在判定中 */
  private verdictAge: number | null = null;
  private freeze = 0;
  /** 正在空中飛的水果，不屬於砧板也不屬於水果堆；出錯復原時要一併清掉 */
  private readonly loose = new Set<THREE.Mesh>();
  /** 玩家正按住畫線 */
  aiming = false;
  /** 這一刀剩下幾秒慢動作 */
  private focusLeft = 0;
  private worker: Worker | null = null;
  private readonly jobs = new Map<number, PileSlot>();
  private jobId = 0;
  private wanted: PileSlot | null = null;
  private readonly restKnife = { p: new THREE.Vector3(8.4, 2.1, 1.6), yaw: -0.35 };

  constructor(host: HTMLElement, private readonly R: Rapier, private readonly audio: SliceAudio, private readonly options: SandboxOptions) {
    this.rng = new SeededRng(options.seed);
    this.bag = new FruitBag(this.rng);
    this.stage = createStage(host, new SeededRng(options.seed ^ 77));
    this.stage.scene.add(this.knife);
    this.knife.position.copy(this.restKnife.p);
    this.knife.rotation.order = 'YXZ';
    this.knife.rotation.y = this.restKnife.yaw;
    this.juice = new Juice(this.stage.scene, (x, z) => Math.abs(x) < BOARD.width / 2 - 0.2 && Math.abs(z - BOARD.z) < BOARD.depth / 2 - 0.2);
    this.contact = new ContactShadows(this.stage.scene, MAX_PIECES + 1);
    this.world = new R.World({ x: 0, y: GRAVITY, z: 0 });
    this.world.createCollider(R.ColliderDesc.cuboid(BOARD.width / 2, 0.5, BOARD.depth / 2).setTranslation(0, -0.5, BOARD.z).setFriction(0.32));
    this.world.createCollider(R.ColliderDesc.cuboid(30, 0.5, 30).setTranslation(0, GROUND_Y - 0.5, 0).setFriction(1));
    this.palms = [1, -1].map((side) => {
      const body = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(side * 60, 0, 0));
      this.world.createCollider(R.ColliderDesc.cuboid(0.22, 0.74, 1.6).setFriction(0.2), body);
      return body;
    });
    for (const hand of [this.hands.right, this.hands.left]) {
      hand.scale.setScalar(1.25);
      hand.visible = false;
      this.stage.scene.add(hand);
    }
    this.slots = SLOT_XZ.map(([x, z]) => ({
      position: new THREE.Vector3(x + this.rng.range(-0.12, 0.12), 0, z + this.rng.range(-0.12, 0.12)),
      mesh: null, model: null, kind: null, seed: 0, pending: false, age: 1,
    }));
    if (!options.sync) this.startWorker();
  }

  private startWorker(): void {
    const worker = new Worker(new URL('./fruitWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<FruitData & { id: number }>) => {
      const slot = this.jobs.get(data.id);
      this.jobs.delete(data.id);
      if (slot) this.placeFruit(slot, finishFruit(slot.kind!, slot.seed, data));
    };
    // Worker 起不來就退回同步產生，遊戲照樣能玩
    worker.onerror = () => {
      worker.terminate();
      this.worker = null;
      const waiting = [...this.jobs.values()];
      this.jobs.clear();
      for (const slot of waiting) this.placeFruit(slot, buildFruit(slot.kind!, slot.seed));
    };
    this.worker = worker;
  }

  /** 先編譯所有水果材質並保留，避免播放中途才編譯造成卡頓。 */
  async prepare(progress: (ratio: number) => void): Promise<void> {
    const temp = new THREE.Group();
    this.stage.scene.add(temp);
    const families = new Set<string>();
    for (const kind of FRUITS) {
      if (families.has(kind.family)) continue;
      families.add(kind.family);
      const model = warmupFruit(kind);
      const mesh = new THREE.Mesh(soupGeometry(model.soup), model.material);
      mesh.receiveShadow = true;
      temp.add(mesh);
      this.keepers.push(model);
    }
    progress(0.3);
    const first = FRUITS.find((k) => k.id === this.options.first);
    for (const [i, slot] of this.slots.entries()) {
      this.fillSlot(slot, i === 2 ? first : undefined);
      slot.age = 1;
      slot.mesh!.visible = true;
      if (i % 4 === 0) {
        progress(0.3 + (0.4 * i) / this.slots.length);
        await new Promise((r) => setTimeout(r));
      }
    }
    if (first) this.wanted = this.slots[2];
    this.stage.resize();
    this.stage.moveCamera(0, 0, this.focus);
    await this.stage.renderer.compileAsync(this.stage.scene, this.stage.camera);
    this.stage.scene.remove(temp);
    progress(1);
  }

  /** 選好下一顆要補的水果並同步建好 */
  private fillSlot(slot: PileSlot, forced?: FruitKind): void {
    this.reserve(slot, forced);
    this.placeFruit(slot, buildFruit(slot.kind!, slot.seed));
  }

  private refill(slot: PileSlot): void {
    this.reserve(slot);
    this.build(slot);
  }

  /** 交給背景執行緒；沒有就當場算 */
  private build(slot: PileSlot): void {
    if (!this.worker) return this.placeFruit(slot, buildFruit(slot.kind!, slot.seed));
    slot.pending = true;
    this.jobs.set(++this.jobId, slot);
    this.worker.postMessage({ id: this.jobId, kind: slot.kind!.id, seed: slot.seed });
  }

  private reserve(slot: PileSlot, forced?: FruitKind): void {
    const used = new Set(this.slots.map((s) => s.kind?.id).filter((id): id is string => !!id));
    slot.kind = forced ?? this.bag.next(used);
    slot.seed = this.rng.int(1, 0x7ffffffe);
    slot.age = -0.4;
  }

  private placeFruit(slot: PileSlot, model: FruitModel): void {
    if (!slot.kind) return;
    slot.pending = false;
    // 用這顆自己的種子，結果才不受背景執行緒完成的先後影響
    const rng = new SeededRng(slot.seed);
    slot.model = model;
    slot.mesh = this.makeMesh(slot.model.soup, slot.model.material);
    const pose = slot.kind.family === 'banana' || slot.kind.family === 'pineapple' || slot.kind.family === 'papaya' || slot.kind.family === 'strawberry' ? 'lie' : rng.next() < 0.6 ? 'stand' : 'away';
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.range(-0.7, 0.7)).multiply(poseQuaternion(slot.kind, pose, rng.range(0, 6)));
    slot.mesh.quaternion.copy(q);
    slot.position.y = GROUND_Y - soupBounds(slot.model.soup, q).min.y;
    slot.mesh.position.copy(slot.position);
    slot.mesh.visible = false;
  }

  private makeMesh(soup: Float32Array, material: THREE.Material): THREE.Mesh {
    const mesh = new THREE.Mesh(soupGeometry(soup), material);
    mesh.castShadow = mesh.receiveShadow = true;
    this.stage.scene.add(mesh);
    return mesh;
  }

  private addPiece(soup: Float32Array, position: THREE.Vector3, rotation: THREE.Quaternion, fixed: boolean): Piece {
    const mesh = this.makeMesh(soup, this.model!.material);
    mesh.position.copy(position);
    mesh.quaternion.copy(rotation);
    const desc = (fixed ? this.R.RigidBodyDesc.fixed() : this.R.RigidBodyDesc.dynamic()).setTranslation(position.x, position.y, position.z).setRotation(rotation).setAngularDamping(1.6).setLinearDamping(0.5);
    const body = this.world.createRigidBody(desc);
    this.world.createCollider(this.hull(soup).setFriction(0.34).setRestitution(0.03).setDensity(1), body);
    const piece = { soup, mesh, body, volume: Math.abs(soupVolume(soup)) };
    this.pieces.push(piece);
    return piece;
  }

  private hull(soup: Float32Array): RapierType.ColliderDesc {
    // 取 60 個方向的極值點，凸包夠準又便宜
    const best = new Float32Array(60).fill(-Infinity);
    const at = new Int32Array(60).fill(0);
    for (let i = 0; i < soup.length; i += STRIDE) {
      if (soup[i + 9] > 1.5) continue;
      for (let k = 0; k < 60; k++) {
        const v = soup[i] * HULL_DIRS[k * 3] + soup[i + 1] * HULL_DIRS[k * 3 + 1] + soup[i + 2] * HULL_DIRS[k * 3 + 2];
        if (v > best[k]) {
          best[k] = v;
          at[k] = i;
        }
      }
    }
    const ids = [...new Set(at)];
    const points = new Float32Array(ids.length * 3);
    ids.forEach((id, i) => points.set(soup.subarray(id, id + 3), i * 3));
    return this.R.ColliderDesc.convexHull(points) ?? this.R.ColliderDesc.ball(0.05);
  }

  private removePiece(piece: Piece, keepMesh = false): void {
    this.world.removeRigidBody(piece.body);
    this.pieces.splice(this.pieces.indexOf(piece), 1);
    if (this.held === piece) this.held = null;
    if (keepMesh) this.loose.add(piece.mesh);
    else this.dropMesh(piece.mesh);
  }

  private dropMesh(mesh: THREE.Mesh): void {
    this.loose.delete(mesh);
    this.stage.scene.remove(mesh);
    mesh.geometry.dispose();
  }

  // ───── 切割 ─────

  /** 用通過 point 的垂直平面切開一塊；side>0 為法線側。 */
  private split(piece: Piece, point: THREE.Vector3, normal: THREE.Vector3): { plus: Piece; minus: Piece } | null {
    const { position, quaternion } = piece.mesh;
    const local = normal.clone().applyQuaternion(quaternion.clone().invert());
    const parts = sliceSoup(piece.soup, local, normal.dot(point) - normal.dot(position));
    if (!parts || parts.some((p) => Math.abs(soupVolume(p)) < MIN_VOLUME)) return null;
    const p = position.clone();
    const q = quaternion.clone();
    const wasHeld = this.held === piece;
    this.removePiece(piece);
    const plus = this.addPiece(parts[0], p, q, false);
    const minus = this.addPiece(parts[1], p, q, wasHeld);
    if (wasHeld) this.held = minus;
    return { plus, minus };
  }

  /** 這一刀真的能把主體切成兩塊嗎 */
  private canSplit(point: THREE.Vector3, normal: THREE.Vector3): boolean {
    if (!this.held) return false;
    const { position, quaternion } = this.held.mesh;
    const parts = sliceSoup(this.held.soup, normal.clone().applyQuaternion(quaternion.clone().invert()), normal.dot(point) - normal.dot(position));
    return !!parts && parts.every((p) => Math.abs(soupVolume(p)) >= MIN_VOLUME);
  }

  /** 讓一塊往 dir 方向倒下，切面自然翻向鏡頭。 */
  private topple(piece: Piece, dir: THREE.Vector3, speed: number, spin: number): void {
    const wobble = () => (this.rng.next() - 0.5) * 0.5;
    piece.body.setLinvel({ x: dir.x * speed, y: 0.25, z: dir.z * speed + wobble() * 0.6 }, true);
    piece.body.setAngvel({ x: dir.z * spin + wobble(), y: wobble() * 1.4, z: -dir.x * spin }, true);
  }

  private releaseHeld(): void {
    if (!this.held) return;
    this.held.body.setBodyType(this.R.RigidBodyType.Dynamic, true);
    this.held = null;
  }

  private worldBox(piece: Piece): THREE.Box3 {
    const box = soupBounds(piece.soup, piece.mesh.quaternion);
    return box.translate(piece.mesh.position);
  }

  private *wait(seconds: number): Script {
    for (let t = 0; t < seconds; ) t += yield;
  }

  private *tween(seconds: number, fn: (t: number) => void): Script {
    let t = 0;
    while (t < seconds) {
      t += yield;
      fn(Math.min(1, t / seconds));
    }
  }

  private *moveKnife(to: THREE.Vector3, yaw: number, pitch: number, seconds: number, curve = ease): Script {
    const from = this.knife.position.clone();
    const { y: yaw0, x: pitch0 } = this.knife.rotation;
    yield* this.tween(seconds, (t) => {
      const k = curve(t);
      this.knife.position.lerpVectors(from, to, k);
      this.knife.rotation.y = yaw0 + (yaw - yaw0) * k;
      this.knife.rotation.x = pitch0 + (pitch - pitch0) * k;
    });
  }

  /** 一刀：舉刀對位 → 前推下切 → 碰板瞬間真正切開網格 → 抬刀 */
  private *cut(point: THREE.Vector3, yaw: number, tempo: number, targets: () => Piece[], after: (r: { plus: Piece; minus: Piece }) => void): Script {
    const normal = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const along = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    let top = 0.3;
    let hit = false;
    for (const piece of targets()) {
      const box = this.worldBox(piece);
      const c = box.getCenter(new THREE.Vector3());
      if (Math.abs(c.clone().sub(point).dot(normal)) < box.getSize(new THREE.Vector3()).length() / 2) {
        top = Math.max(top, box.max.y);
        hit = true;
      }
    }
    if (!hit) return;
    const whole = this.pieces.length === 1;
    const texture = textureOf(this.kind);
    this.cutting = true;
    const above = point.clone().setY(top + 0.32).addScaledVector(along, 0.55);
    const down = point.clone().setY(0.005).addScaledVector(along, -0.25);
    yield* this.moveKnife(above, yaw, 0.1, 0.3 * tempo);
    if (whole && !this.challenge && HARD.has(this.kind.family)) {
      const hitAt = point.clone().setY(top - 0.03).addScaledVector(along, 0.1);
      yield* this.moveKnife(hitAt, yaw, 0.02, 0.09);
      this.audio.crack();
      this.stage.shake(0.6);
      this.freeze = 0.06;
      yield* this.moveKnife(above, yaw, 0.16, 0.32, easeOut);
    }
    const drop = (0.17 + top * 0.07) * tempo;
    this.audio.slice(drop, texture);
    let sprayed = false;
    const from = above.clone();
    yield* this.tween(drop, (t) => {
      const k = t * t * (1.6 - 0.6 * t);
      this.knife.position.lerpVectors(from, down, k);
      this.knife.rotation.x = 0.1 * (1 - k);
      if (!sprayed && k > 0.35) {
        sprayed = true;
        this.juice.spray(point.clone().setY(top * 0.75), along, 0.9, this.kind.juice, 27);
      }
    });
    this.audio.knock();
    this.stage.shake(0.35);
    this.freeze = 0.045;
    this.cuts++;
    let split = false;
    for (const piece of targets()) {
      if (this.pieces.length >= MAX_PIECES) break;
      const result = this.split(piece, point, normal);
      if (!result) continue;
      split = true;
      after(result);
    }
    if (split) {
      this.juice.spray(point.clone().setY(0.25), along, 1.3, this.kind.juice, 32);
      this.juice.stain(point.x + 0.1, point.z + this.rng.range(-0.35, 0.35), this.rng.range(0.35, 0.75), this.kind.juice, 0.62);
      this.audio.plop(0.24);
      const surprise = whole && SURPRISES[this.kind.family];
      if (surprise) {
        const color = surprise.color || this.kind.juice;
        this.audio.gush();
        this.juice.spray(point.clone().setY(top * 0.5), along, 1.1, color, surprise.count, surprise.size);
        this.juice.stain(point.x, point.z + 0.15, surprise.puddle, color, 0.3);
      }
    }
    yield* this.moveKnife(point.clone().setY(top + 0.4).addScaledVector(along, 0.3), yaw, 0.06, 0.18 * tempo, easeOut);
    this.cutting = false;
  }

  private *runStep(step: CutStep, plan: RoundPlan): Script {
    const RIGHT = new THREE.Vector3(1, 0, 0);
    const LEFT = new THREE.Vector3(-1, 0, 0);
    if (step.type === 'slice' && this.held) {
      const box = this.worldBox(this.held);
      // 切面法線（果實座標），用來判斷切片倒下了沒
      const faceNormal = RIGHT.clone().applyQuaternion(this.held.mesh.quaternion.clone().invert());
      const total = step.weights.reduce((a, b) => a + b, 0);
      const z = (box.min.z + box.max.z) / 2;
      let x = box.max.x;
      const last = step.weights.length - 1;
      for (let i = 0; i < last; i++) {
        x -= ((box.max.x - box.min.x) * step.weights[i]) / total;
        if (this.skipRequested) break;
        const spread = 1 - i / last;
        // 越切越快，像手感來了
        const tempo = plan.tempo * (1.12 - 0.38 * (i / last));
        // 越厚、越矮的切片越難倒，需要更大的角速度
        const spin = 2.6 + 5 * ((box.max.x - box.min.x) / (last + 1) / (box.max.y - box.min.y));
        yield* this.cut(new THREE.Vector3(x, 0, z), step.yaws[i], tempo, () => (this.held ? [this.held] : []), ({ plus }) => this.topple(plus, RIGHT, 1.1 + 2.3 * spread, spin));
      }
      const butt = this.held as Piece | null;
      this.releaseHeld();
      if (butt) this.topple(butt, LEFT, 1.2, 3.2);
      yield* this.wait(0.35);
      // 小而厚的切片（例如香蕉）偶爾會互相撐住站著，由右往左補推，讓切面都翻出來
      for (let attempt = 0; attempt < 5; attempt++) {
        const standing = this.pieces
          .filter((piece) => Math.abs(faceNormal.clone().applyQuaternion(piece.mesh.quaternion).y) < 0.6)
          .sort((a, b) => this.worldBox(b).max.x - this.worldBox(a).max.x);
        if (!standing.length) break;
        for (const piece of standing) {
          const tall = this.worldBox(piece).getSize(new THREE.Vector3()).y;
          this.topple(piece, piece === butt ? LEFT : RIGHT, 1.8, (4 + attempt * 1.5) / Math.sqrt(Math.max(0.5, tall)));
          yield* this.wait(0.12);
        }
        yield* this.wait(0.3);
      }
    } else if (step.type === 'half' && this.held) {
      const c = this.worldBox(this.held).getCenter(new THREE.Vector3());
      c.x += step.offset;
      yield* this.cut(c, step.yaw, plan.tempo * 1.25, () => (this.held ? [this.held] : []), ({ plus, minus }) => {
        this.releaseHeld();
        // 直式畫面窄，兩半別分太開，特寫才拉得近
        const apart = this.stage.camera.aspect < 1 ? 0.4 : 1.1;
        this.topple(plus, RIGHT, apart, 2.6);
        this.topple(minus, LEFT, apart, 2.6);
      });
      yield* this.wait(0.9);
    } else if (step.type === 'each') {
      for (const piece of [...this.pieces].sort((a, b) => b.mesh.position.x - a.mesh.position.x)) {
        if (this.skipRequested) break;
        const c = this.worldBox(piece).getCenter(new THREE.Vector3());
        yield* this.cut(c, step.yaw, plan.tempo, () => (this.pieces.includes(piece) ? [piece] : []), ({ plus, minus }) => {
          const n = new THREE.Vector3(Math.cos(step.yaw), 0, -Math.sin(step.yaw));
          this.topple(plus, n, 0.55, 0.9);
          this.topple(minus, n.clone().negate(), 0.55, 0.9);
        });
      }
    } else if (step.type === 'cross') {
      yield* this.wait(0.35);
      const box = new THREE.Box3();
      for (const piece of this.pieces) box.union(this.worldBox(piece));
      const c = box.getCenter(new THREE.Vector3());
      const half = (box.max.z - box.min.z) / 2;
      for (const at of step.at) {
        const n = new THREE.Vector3(Math.cos(step.yaw), 0, -Math.sin(step.yaw));
        yield* this.cut(new THREE.Vector3(c.x, 0, c.z + at * half), step.yaw, plan.tempo * 1.15, () => [...this.pieces], ({ plus, minus }) => {
          this.topple(plus, n, 0.45, 0.5);
          this.topple(minus, n.clone().negate(), 0.45, 0.5);
        });
      }
    }
  }

  // ───── 一輪流程 ─────

  private pickSlot(): PileSlot {
    const ready = this.slots.filter((s) => s.kind && s.age >= 0.5);
    const want = this.wanted;
    this.wanted = null;
    if (want && ready.includes(want)) return want;
    const pool = ready.filter((s) => s.kind!.family !== this.kind.family);
    const from = pool.length ? pool : ready;
    return from[this.rng.int(0, from.length - 1)];
  }

  /** 挑戰指定的水果：不佔水果堆的位置，從後方跳進來 */
  private order({ kind, seed }: Puzzle): PileSlot {
    const slot: PileSlot = { position: new THREE.Vector3(0, 0, -6), mesh: null, model: null, kind, seed, pending: true, age: 0 };
    this.build(slot);
    return slot;
  }

  private *round(): Script {
    const aim = this.challenge;
    const puzzle = aim?.puzzles[aim.shots.length];
    while (!puzzle && !this.slots.some((s) => s.kind && s.age >= 0.5)) yield;
    const slot = puzzle ? this.order(puzzle) : this.pickSlot();
    while (!slot.mesh) yield;
    this.wanted = null;
    const { mesh, model, kind, seed } = slot as { mesh: THREE.Mesh; model: FruitModel; kind: FruitKind; seed: number };
    const golden = isGolden(seed);
    slot.mesh = slot.model = slot.kind = null;
    this.loose.add(mesh);
    this.model = model;
    this.kind = kind;
    this.rounds++;
    this.pushGoal = 0;

    const probe = (pose: RoundPlan['pose']) => {
      const s = soupBounds(model.soup, poseQuaternion(kind, pose, 0));
      return s.max.x - s.min.x;
    };
    const plan = planRound(kind, probe, seed);
    // 挑戰模式：水果斜著放，不能靠砧板對齊
    const q = puzzle
      ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), puzzle.yaw).multiply(poseQuaternion(kind, 'lie', plan.roll))
      : poseQuaternion(kind, plan.pose, plan.roll);
    const box = soupBounds(model.soup, q);
    const slices = !aim && plan.steps[0].type === 'slice';
    const goal = new THREE.Vector3(
      (slices ? -1 : 0) + this.rng.range(-0.1, 0.1) - (box.min.x + box.max.x) / 2,
      -box.min.y + 0.002,
      0.15 + this.rng.range(-0.12, 0.12) - (box.min.z + box.max.z) / 2,
    );

    // 從水果堆跳上砧板
    mesh.visible = true;
    mesh.scale.setScalar(1);
    const start = mesh.position.clone();
    const q0 = mesh.quaternion.clone();
    this.audio.whoosh();
    yield* this.tween(puzzle ? 0.5 : 0.75 * plan.tempo, (t) => {
      const k = ease(t);
      mesh.position.lerpVectors(start, goal, k);
      mesh.position.y += Math.sin(t * Math.PI) * 1.5;
      mesh.quaternion.slerpQuaternions(q0, q, k);
      const away = this.restKnife.p;
      this.knife.position.lerp(away, 0.08);
      this.knife.rotation.y += (this.restKnife.yaw - this.knife.rotation.y) * 0.08;
    });
    this.audio.plop();
    yield* this.tween(0.2, (t) => {
      const s = Math.sin(t * Math.PI) * 0.045;
      mesh.position.y = goal.y * (1 - s);
      mesh.scale.set(1, 1, 1);
    });
    mesh.position.copy(goal);
    this.dropMesh(mesh);
    this.held = this.addPiece(model.soup, goal, q, true);
    if (golden) {
      this.audio.chime();
      this.juice.spray(new THREE.Vector3(0, 1, goal.z), new THREE.Vector3(1, 0, 0), 2, 0xffc62e, 46);
    }
    this.options.onFruit(kind, this.rounds, golden);
    yield* this.wait(0.15);

    if (aim && this.challenge === aim) yield* this.challengeTurn(aim);
    else if (!aim) yield* this.play(plan);
    this.marks = [];
    this.timeLeft = null;
    yield* this.serve();
  }

  /** 平分挑戰的一題：限時內一刀定生死 */
  private *challengeTurn(game: Challenge): Script {
    const index = game.shots.length;
    const target = game.puzzles[index].target;
    this.manual.length = 0;
    this.skipRequested = false;
    this.options.onAim(index, target, this.kind);
    this.timeLeft = TIME_LIMIT;
    let actual: number | null = null;
    let second = TIME_LIMIT;
    const motion = MOTIONS[index];
    const home = this.held!.mesh.position.clone();
    const pose = this.held!.mesh.quaternion.clone();
    const pivot = this.worldBox(this.held!).getCenter(new THREE.Vector3());
    const spin = new THREE.Quaternion();
    let moved = 0;
    this.focusLeft = motion === 'still' ? 0 : AIM_SECONDS;
    while (this.timeLeft > 0 && actual === null) {
      const next = this.manual.shift();
      if (next) {
        const n = new THREE.Vector3(Math.cos(next.yaw), 0, -Math.sin(next.yaw));
        // 揮空就直接提示，水果照樣移動、時間照樣倒數；只有切得到才停下來挨刀
        if (!this.canSplit(next.point, n)) {
          this.options.onMiss();
          continue;
        }
        yield* this.cut(next.point, next.yaw, 0.55, () => (this.held ? [this.held] : []), ({ plus, minus }) => {
          actual = smallerShare(plus.volume, minus.volume);
          const total = plus.volume + minus.volume;
          this.marks = [plus, minus].map((p) => ({ mesh: p.mesh, share: (p.volume / total) * 100 }));
          this.releaseHeld();
          this.topple(plus, n, 1.3, 2.4);
          this.topple(minus, n.clone().negate(), 1.3, 2.4);
        });
        continue;
      }
      const dt = yield;
      if (this.challenge !== game) return;
      this.timeLeft -= dt;
      if (motion !== 'still' && this.held) {
        const slow = this.focused;
        if (slow) this.focusLeft -= dt;
        // 快用完時漸漸恢復原速，不會突然暴衝
        moved += dt * (slow ? THREE.MathUtils.lerp(1, AIM_SLOWDOWN, THREE.MathUtils.clamp(this.focusLeft / 0.25, 0, 1)) : 1);
        const { x, z, turn } = motionAt(motion, moved);
        spin.setFromAxisAngle(UP, turn);
        this.held.mesh.position.copy(home).sub(pivot).applyQuaternion(spin).add(pivot);
        this.held.mesh.position.x += x;
        this.held.mesh.position.z += z * Math.min(1, moved * 2);
        this.held.mesh.quaternion.copy(spin).multiply(pose);
      }
      if (this.timeLeft < second - 1) {
        second--;
        if (second <= 4) this.audio.tick();
      }
      this.easeKnife(dt);
    }
    this.timeLeft = null;
    if (this.challenge !== game) return;
    const shot: Shot = { kind: this.kind, target, actual, score: scoreShot(target, actual) };
    game.shots.push(shot);
    if (shot.score === 100) this.audio.chime();
    this.options.onShot(shot, index);
    this.verdictAge = 0;
    while (this.verdictAge < 2.5 && this.challenge === game) {
      const dt = yield;
      this.verdictAge += dt;
      this.easeKnife(dt);
    }
    this.verdictAge = null;
    if (this.challenge === game && game.shots.length === SHOTS) {
      this.challenge = null;
      this.options.onFinish(game.shots);
    }
  }

  private easeKnife(dt: number): void {
    const { p, yaw } = this.restKnife;
    const k = 1 - Math.exp(-dt * 4);
    this.knife.position.lerp(p, k);
    this.knife.rotation.y += (yaw - this.knife.rotation.y) * k;
    this.knife.rotation.x *= 1 - k;
  }

  /** 自動模式照編排切；使用者隨時可以插手，閒置幾秒後再接手下一輪。 */
  private *play(plan: RoundPlan): Script {
    let idle = 0;
    let touched = false;
    while (!this.skipRequested) {
      if (this.wanted && (!this.auto || (!this.held && idle > 1))) break;
      const next = this.manual.shift();
      if (next) {
        const { point, yaw } = next;
        const n = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        yield* this.cut(point, yaw, 0.85, () => [...this.pieces], ({ plus, minus }) => {
          this.releaseHeld();
          this.topple(plus, n, 0.6, 1.5);
          this.topple(minus, n.clone().negate(), 0.6, 1.5);
        });
        touched = true;
        idle = 0;
        // 切得夠碎就不用再等，讓人看一眼成果後自動換下一顆
        if (isChopped(this.pieces.map((p) => p.volume)) && !this.manual.length) {
          this.options.onChopped();
          for (let t = 0; t < 0.9 && !this.skipRequested; ) {
            const dt = yield;
            t += dt;
            this.easeKnife(dt);
          }
          break;
        }
        continue;
      }
      if (this.auto && this.held) {
        for (const step of plan.steps) {
          yield* this.runStep(step, plan);
          if (this.skipRequested || this.manual.length) break;
        }
        touched = false;
        idle = 0;
        // 編排若因故沒切到，也不要卡在同一顆
        if (!this.manual.length) this.releaseHeld();
        continue;
      }
      if (this.auto) {
        if (!touched && idle === 0) {
          this.frameReveal();
        }
        if (idle > (touched ? 5 : 2.3)) break;
      }
      this.options.onIdle(!this.auto);
      const dt = yield;
      idle += dt;
      this.easeKnife(dt);
    }
    this.options.onIdle(false);
    this.skipRequested = false;
  }

  /** 依散落範圍決定特寫距離，保證切面不出框 */
  private frameReveal(): void {
    const box = new THREE.Box3();
    for (const p of this.pieces) box.union(this.worldBox(p));
    if (box.isEmpty()) return;
    this.revealing = true;
    this.focus.x = (box.min.x + box.max.x) / 2;
    this.focus.z = (box.min.z + box.max.z) / 2;
    this.focus.width = box.max.x - box.min.x;
    this.pushGoal = 1;
  }

  /** 收走：一雙手從下方伸進來，把切好的攏成一堆，再一起拖出畫面 */
  private *serve(): Script {
    this.serving = true;
    this.revealing = false;
    this.manual.length = 0;
    this.skipRequested = false;
    this.pushGoal = 0;
    this.releaseHeld();
    const pace = this.challenge ? 0.72 : 1;
    const box = new THREE.Box3();
    let footprint = 0;
    for (const piece of this.pieces) {
      const b = this.worldBox(piece);
      box.union(b);
      footprint += (b.max.x - b.min.x) * (b.max.z - b.min.z);
    }
    const middle = (box.min.x + box.max.x) / 2;
    const reach = (box.max.x - box.min.x) / 2 + 0.55;
    // 攏到「大約排成一方塊」為止，大塊的才不會被硬擠
    // 直式畫面很窄，再多攏一點，手才看得到
    const { aspect, fov } = this.stage.camera;
    const visible = Math.max(2.6, 11.4 * Math.tan((fov * Math.PI) / 360) * aspect) - Math.abs(middle) - 0.85;
    const gap = Math.max(0.8, Math.min(reach, visible, Math.max(0.85, Math.sqrt(footprint) * 0.55) + 0.35));
    const z = (box.min.z + box.max.z) / 2 + 0.55;
    const { right, left } = this.hands;
    right.visible = left.visible = true;
    const pose = (apart: number, y: number, depth: number, open: number, touching: boolean) => {
      for (const [side, hand, body] of [[1, right, this.palms[0]], [-1, left, this.palms[1]]] as const) {
        hand.position.set(middle + side * apart, y, depth);
        // 手心朝內、小指側貼著砧板
        hand.rotation.set(0.06 + open * 0.25, side * (0.12 + open * 0.1), side * -(1.02 - open * 0.45));
        if (touching) body.setNextKinematicTranslation({ x: middle + side * (apart + 0.1), y: 0.75, z: depth - 0.5 });
        else body.setTranslation({ x: side * 60, y: 0, z: 0 }, false);
      }
    };
    this.audio.whoosh();
    yield* this.tween(0.42 * pace, (t) => {
      const k = easeOut(t);
      pose(reach + (1 - k) * 1.3, 0.62 + (1 - k) * 1.5, THREE.MathUtils.lerp(8.5, z, k), 1 - k, false);
    });
    this.juice.clear();
    for (const [side, body] of [[1, this.palms[0]], [-1, this.palms[1]]] as const) body.setTranslation({ x: middle + side * (reach + 0.1), y: 0.75, z: z - 0.5 }, true);
    for (const piece of this.pieces) piece.body.wakeUp();
    yield* this.tween(0.46 * pace, (t) => pose(THREE.MathUtils.lerp(reach, gap, ease(t)), 0.62, z, 0, true));
    this.audio.plop();
    const load = [...this.pieces].map((piece) => {
      const from = piece.mesh.position.clone();
      const low = this.worldBox(piece).min.y;
      this.removePiece(piece, true);
      // 漏在手外面或掉下砧板的，也一起帶走
      const to = new THREE.Vector3(THREE.MathUtils.clamp(from.x, middle - gap + 0.3, middle + gap - 0.3), from.y + Math.max(0, 0.02 - low), THREE.MathUtils.clamp(from.z, z - 1.9, z + 0.9));
      return { mesh: piece.mesh, from, to };
    });
    yield* this.tween(0.62 * pace, (t) => {
      const drag = t * t * (1.5 - 0.5 * t) * (9.6 - z);
      const settle = easeOut(Math.min(1, t * 3));
      pose(gap, 0.62 + t * 0.12, z + drag, 0, false);
      for (const { mesh, from, to } of load) {
        mesh.position.lerpVectors(from, to, settle);
        mesh.position.z += drag;
        mesh.position.y += t * 0.12;
      }
    });
    for (const { mesh } of load) this.dropMesh(mesh);
    right.visible = left.visible = false;
    this.model?.material.dispose();
    this.model?.radMap.dispose();
    this.model = null;
    this.serving = false;
  }

  // ───── 對外操作 ─────

  startChallenge(id: number): void {
    this.challenge = { puzzles: makePuzzles(id), shots: [] };
    this.wanted = null;
    this.manual.length = 0;
    if (!this.serving) this.skipRequested = true;
  }

  stopChallenge(): void {
    this.challenge = null;
  }

  get inChallenge(): boolean {
    return this.challenge !== null;
  }

  /** 在砧板上畫線切割；回傳是否收下這一刀。 */
  slash(a: THREE.Vector3, b: THREE.Vector3): boolean {
    if (this.serving || !this.pieces.length || (this.challenge && this.timeLeft === null) || this.manual.length > 3) return false;
    const d = b.clone().sub(a).setY(0);
    if (d.length() < 0.3) return false;
    if (d.z > 0) d.negate();
    this.manual.push({ point: a.clone().add(b).multiplyScalar(0.5).setY(0), yaw: Math.atan2(-d.x, -d.z) });
    return true;
  }

  /** 點選水果堆裡的某一顆，指定下一個切它。 */
  choose(ray: THREE.Raycaster): FruitKind | null {
    if (this.challenge) return null;
    const meshes = this.slots.flatMap((s) => (s.mesh ? [s.mesh] : []));
    const hit = ray.intersectObjects(meshes, false)[0];
    const slot = hit && this.slots.find((s) => s.mesh === hit.object);
    if (!slot?.kind) return null;
    this.wanted = slot;
    return slot.kind;
  }

  /** 看懂判定就能點一下跳到下一題；至少顯示 0.8 秒，避免誤觸 */
  hurry(): boolean {
    if (this.verdictAge === null || this.verdictAge < 0.8) return false;
    this.verdictAge = Infinity;
    return true;
  }

  /** 正在慢動作瞄準 */
  get focused(): boolean {
    return this.aiming && this.timeLeft !== null && this.focusLeft > 0;
  }

  /** 慢動作剩餘比例 */
  get focusRatio(): number {
    return this.focused ? this.focusLeft / AIM_SECONDS : 0;
  }

  /** 畫線要投影到水果的中心高度，切痕才會落在畫面上看到的位置 */
  get aimHeight(): number {
    if (!this.held) return 0.35;
    const box = this.worldBox(this.held);
    return (box.min.y + box.max.y) / 2;
  }

  /** 某一格出錯時的復原：清空砧板，從下一顆重新開始 */
  recover(): void {
    this.script = null;
    for (const piece of [...this.pieces]) this.removePiece(piece);
    for (const mesh of [...this.loose]) this.dropMesh(mesh);
    this.challenge = null;
    this.timeLeft = this.verdictAge = null;
    this.marks = [];
    this.hands.right.visible = this.hands.left.visible = false;
    this.palms.forEach((palm, i) => palm.setTranslation({ x: i ? -60 : 60, y: 0, z: 0 }, false));
    this.serving = this.cutting = this.revealing = this.skipRequested = false;
    this.pushGoal = 0;
  }

  next(): void {
    if (!this.serving && !this.challenge) this.skipRequested = true;
  }

  get status() {
    return { rounds: this.rounds, cuts: this.cuts, pieces: this.pieces.length, fruit: this.kind.id, cutting: this.cutting, revealing: this.revealing, geometries: this.stage.renderer.info.memory.geometries, textures: this.stage.renderer.info.memory.textures };
  }

  update(delta: number): void {
    let dt = Math.min(delta, 0.05);
    if (this.freeze > 0) {
      // 落刀瞬間的頓挫感
      this.freeze -= dt;
      dt *= 0.12;
    }
    this.time += dt;
    if (!this.script) {
      this.script = this.round();
      this.script.next();
    }
    if (this.script.next(dt).done) this.script = null;

    this.accumulator += dt;
    while (this.accumulator >= 1 / 60) {
      this.world.step();
      this.accumulator -= 1 / 60;
    }
    for (const piece of this.pieces) {
      if (piece === this.held) continue;
      piece.mesh.position.copy(piece.body.translation() as THREE.Vector3);
      piece.mesh.quaternion.copy(piece.body.rotation() as THREE.Quaternion);
    }
    this.updatePile(dt);
    this.juice.update(dt);
    this.contact.update(this.pieces.map((p) => p.mesh));
    this.push += (this.pushGoal - this.push) * (1 - Math.exp(-dt * 2.4));
    this.stage.moveCamera(this.time, this.push, this.focus);
  }

  private updatePile(dt: number): void {
    for (const slot of this.slots) {
      if (!slot.mesh && !slot.pending) {
        this.refill(slot);
        continue;
      }
      if (slot.age >= 1 && (!slot.mesh || slot.mesh.visible)) continue;
      slot.age = Math.min(1, slot.age + dt * 1.6);
      if (!slot.mesh) continue;
      const t = THREE.MathUtils.clamp(slot.age, 0, 1);
      slot.mesh.visible = t > 0;
      slot.mesh.position.y = slot.position.y + (1 - easeOut(t)) * 1.2;
      slot.mesh.scale.setScalar(Math.max(0.001, easeOut(t) + Math.sin(t * Math.PI) * 0.08));
    }
  }

  render(): void {
    this.stage.renderer.render(this.stage.scene, this.stage.camera);
  }
}

/** 球面均勻分布的 60 個方向 */
const HULL_DIRS = (() => {
  const out = new Float32Array(180);
  for (let i = 0; i < 60; i++) {
    const y = 1 - ((i + 0.5) / 60) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    out.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
  }
  return out;
})();
