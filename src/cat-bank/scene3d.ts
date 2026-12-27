import * as THREE from 'three';
import { COIN_KINDS, EMBLEM } from './coinArt';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SeededRng } from '../engine/prng';
import { RealisticAssetLoader } from '../skins/cat/assetLoader';
import { HandActor } from './actors';
import { CatActor } from './toycat';
import type { CoinKind, CoinRest, Pose } from './choreography';
import { HOUSE_THEMES, HouseDesign } from './designs';
import { buildHouse, HouseParts } from './house';
import { QualityGovernor } from './quality';
import { COIN_H, COIN_R, DECK_Y, DOOR_X, PILE_CAPACITY } from './layout';
import { GOOD_OPEN, type CatBankSimulation } from './simulation';

const COIN_TINT: Record<CoinKind, number> = { silver: 0xdde2ea, gold: 0xf5bd48, copper: 0xc27a4c, lucky: 0xff5fa2 };

const SPARKS = 90;

interface Spark {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  spin: number;
  life: number;
  color: number;
}

/** 四種硬幣的圖案橫排成一張：relief 是浮雕高低，tone 讓圖案深一點，縮小了也看得出來 */
function coinFaces(): { relief: THREE.CanvasTexture; tone: THREE.CanvasTexture } {
  const draw = (tone: boolean): THREE.CanvasTexture => {
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 256;
    const c = cv.getContext('2d')!;
    c.fillStyle = tone ? '#fff' : '#777';
    c.fillRect(0, 0, 1024, 256);
    COIN_KINDS.forEach((kind, n) => {
      c.save();
      c.translate(n * 256, 0);
      if (!tone) {
        c.strokeStyle = '#fff';
        c.lineWidth = 14;
        c.beginPath();
        c.arc(128, 128, 118, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#eee';
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          c.beginPath();
          c.arc(128 + Math.cos(a) * 101, 128 + Math.sin(a) * 101, 3, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.fillStyle = tone ? '#8c8c8c' : '#eee';
      c.translate(128, 128);
      c.scale(5.6, 5.6);
      c.translate(-12, -12);
      c.fill(new Path2D(EMBLEM[kind]));
      c.restore();
    });
    const t = new THREE.CanvasTexture(cv);
    if (tone) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { relief: draw(false), tone: draw(true) };
}

/** 淺色橡木桌面：木板＋木紋，全部程式畫 */
function oakTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1024;
  const c = cv.getContext('2d')!;
  const rng = new SeededRng(11);
  for (let row = 0; row < 6; row++) {
    const y0 = (row * 1024) / 6;
    const l = 74 + rng.next() * 7;
    c.fillStyle = `hsl(31 34% ${l}%)`;
    c.fillRect(0, y0, 1024, 1024 / 6);
    for (let i = 0; i < 46; i++) {
      const y = y0 + rng.next() * (1024 / 6);
      const amp = 2 + rng.next() * 6;
      const ph = rng.next() * 6.28;
      c.strokeStyle = `hsla(26, 36%, ${l - 14}%, ${0.1 + rng.next() * 0.2})`;
      c.lineWidth = 0.6 + rng.next() * 2;
      c.beginPath();
      for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin((x / 1024) * 6.283 + ph) * amp);
      c.stroke();
    }
    c.fillStyle = 'hsla(26, 40%, 38%, 0.55)';
    c.fillRect(0, y0, 1024, 2.5);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repeat.set(3.7, 1.3);
  return t;
}

function blobTexture(rgb = '40,28,20', soft = false): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  const g = c.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, `rgba(${rgb},1)`);
  if (soft) for (const k of [0.2, 0.4, 0.6, 0.8]) g.addColorStop(k, `rgba(${rgb},${(1 - k) ** 2.6})`);
  else g.addColorStop(0.55, `rgba(${rgb},0.75)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}

function laserDot(): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    const flat = (r: number, color: number, y: number): void => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r * (1 - i * 0.13), 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: i ? 0.42 - i * 0.06 : 1, depthWrite: false, toneMapped: false }));
      m.position.y = y;
      m.renderOrder = 2;
      c.add(m);
    };
    flat(0.095, 0x18e05a, 0);
    if (!i) flat(0.055, 0xffffff, 0.004);
    g.add(c);
  }
  return g;
}

/** 慢慢張開、停住、慢慢閉上 */
const smoothPulse = (u: number): number => Math.min(1, Math.max(0, Math.sin(u * Math.PI) * 1.7 - 0.25));

export type CatMood = 'nap' | 'yawn' | 'bat' | 'boo' | 'snoop' | 'laser' | 'wave' | 'laugh' | 'wow' | 'chew' | 'sneeze' | 'gloat';
const MOOD_SECONDS: Record<CatMood, number> = { laugh: 1.1, gloat: 0.62, wow: 1.2, chew: 0.7, sneeze: 1.1, nap: 4, yawn: 2.8, bat: 3, boo: 3.2, snoop: 3.6, laser: 3.6, wave: 3.4 };
/** 夾手演到這裡門才彈開；貓前探、大笑、手抽走都看它 */
const PINCH_POP = 0.4;
/** 檯燈模型裡燈泡的位置 */
const BULB = new THREE.Vector3(6.37, 4.45, -4.1);
const TINT = { dusk: new THREE.Color(0xff9a5a), moon: new THREE.Color(0x6f8fff), dark: new THREE.Color(0x141b3d) };
const STAGED: readonly CatMood[] = ['nap', 'yawn', 'bat', 'boo', 'snoop', 'sneeze', 'laser', 'wave'];

export class CatBankScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  private loader = new RealisticAssetLoader();
  private house: HouseParts;
  private cat: CatActor | null = null;
  private hand: HandActor | null = null;
  private pile: THREE.InstancedMesh;
  private held: THREE.Mesh[] = [];
  private pileFace: THREE.InstancedBufferAttribute;
  private coinMats: Record<CoinKind, THREE.Material[]>;
  private time = 0;
  private lastSign = 0;
  private pawSide: -1 | 1 = 1;
  private camBase = new THREE.Vector3();
  private camTarget = new THREE.Vector3();
  private readonly dummy = new THREE.Object3D();

  private sparks: Spark[] = [];
  private sparkMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.075, 0.075, 0.02),
    new THREE.MeshStandardMaterial({ roughness: 0.5 }),
    SPARKS
  );
  private shake = 0;
  private mood: { kind: CatMood; age: number; left: number } | null = null;
  private blinkIn = 2;
  private shut = 1;
  private lean = 0;
  private peek = 1;
  /** 門實際畫出來的角度，與切換模式時的殘差 */
  private doorShown = 0;
  private doorGap = 0;
  private doorMode = '';
  /** 每枚硬幣現在浮多高，慢慢靠近目標才不會瞬間跳位 */
  private ups = new WeakMap<CoinRest, number>();
  /** 鍵盤選到的硬幣 */
  cursor: CoinRest | null = null;
  /** 貓點的菜：桌上符合的硬幣會輕輕跳動 */
  wanted: CoinKind | null = null;
  /** 嘴饞時間：什麼都想吃 */
  feast = false;
  /** 自動循環時偶爾換成特寫鏡位 */
  closeup = false;
  /** 玩家目前選的是貪心 */
  greedy = false;
  private lifted: CoinRest[] = [];
  private props = new THREE.Group();
  private wantProps = false;
  private dressed = false;
  private dressWait = 10000;
  private style: HouseDesign['style'] = 'cottage';
  private houseRequest = 0;
  private dpr = Math.min(window.devicePixelRatio || 1, 2);
  private quality = new QualityGovernor(this.dpr);
  private zoom = 0;
  private near = 0;
  private odd = false;
  private ringAge = 9;
  private readonly ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.05, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, depthWrite: false, toneMapped: false }));
  private readonly rim = new THREE.DirectionalLight(0xbfd8ff, 0.9);
  private houseReady: Promise<void> = Promise.resolve();
  private night = 0;
  /** 夜裡補在貓臉上的小燈，照不到遠處 */
  private readonly faceLight = new THREE.PointLight(0xffdcb0, 0, 3.4, 1.2);
  private lampLight: THREE.SpotLight | null = null;
  private bulb: THREE.MeshStandardMaterial | null = null;
  private readonly lampGlow = new THREE.MeshBasicMaterial({ map: blobTexture('255,176,84', true), transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending });
  private readonly windowGlow = this.lampGlow.clone();
  private readonly glow = new THREE.MeshBasicMaterial({ map: blobTexture('255,246,226'), transparent: true, depthWrite: false, opacity: 0.5 });
  private wallColor = 0;
  private ripple = 0;
  /** 綠色光點與拖尾：白芯綠邊，紅台綠屋上都看得到 */
  private readonly dot = laserDot();
  /** 0..1：手轉正去夾門縫的程度；收手後慢慢放掉，不會一瞬間甩回來 */
  private handTurn = 0;
  /** 特寫鏡頭偏向伸掌的另一側，掌才不會擋在臉前面 */
  private nearSide = 0;
  /** 直播模式：沒有介面，畫面可以推近一點 */
  live = false;
  private low = 0;
  /** 挑戰中 */
  private play = false;
  private camEase = new THREE.Vector3();
  private lookEase = new THREE.Vector3();
  private savorLeft = 0;
  private zoomPan = 0.4;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** 屋內的燈：全場只有一盞，換房子時著色器才不必重編 */
  private readonly inner = new THREE.PointLight(0xffd9a0, 2, 4, 1.6);
  private readonly sun = new THREE.DirectionalLight(0xfff1dc, 2.1);
  private readonly backdrop = new THREE.MeshStandardMaterial({ color: 0xe9c988, roughness: 1 });

  /** ui：橫式畫面上下要留給介面的高度（px），招牌與錢堆才不會被蓋住 */
  constructor(private stage: HTMLElement, design: HouseDesign, private ui = { top: 0, bottom: 0 }) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.quality.ratio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    stage.appendChild(this.renderer.domElement);

    this.buildEnvironment();
    // 手機切背景或 OBS 重置顯示驅動時，環境貼圖的內容不會自己回來
    this.renderer.domElement.addEventListener('webglcontextrestored', () => this.buildEnvironment());
    this.scene.background = new THREE.Color(0xe6c98f);

    this.buildRoom();
    this.style = design.style;
    this.house = buildHouse(design);
    this.tintRoom(design);
    this.scene.add(this.house.root);
    this.inner.position.set(DOOR_X, DECK_Y + 1.75, -0.12);
    this.scene.add(this.inner, this.dot, this.ring);
    this.ring.position.set(DOOR_X, DECK_Y + 0.06, 0.75);
    this.dot.visible = false;

    const geo = new THREE.CylinderGeometry(COIN_R, COIN_R, COIN_H, 44);
    const { relief, tone } = coinFaces();
    const tile = (t: THREE.Texture, kind: CoinKind): THREE.Texture => {
      const own = t.clone();
      own.repeat.x = 1 / COIN_KINDS.length;
      own.offset.x = COIN_KINDS.indexOf(kind) / COIN_KINDS.length;
      return own;
    };
    const mats = (color: number, kind?: CoinKind): THREE.Material[] => {
      // 太像鏡子的話，同一種銀幣會隨角度變成奶油、深灰、近白三種；認幣是玩法核心，顏色要穩
      const edge = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.4 });
      const face = new THREE.MeshStandardMaterial({ color, metalness: 0.42, roughness: 0.42, bumpMap: kind ? tile(relief, kind) : relief, map: kind ? tile(tone, kind) : tone, bumpScale: 0.7 });
      // 桌上那堆是同一次繪製，每一枚自己挑圖案
      if (!kind)
        face.onBeforeCompile = (sh) => {
          sh.vertexShader = `attribute float aFace;\n${sh.vertexShader}`.replace(
            '#include <uv_vertex>',
            `#include <uv_vertex>\nvMapUv.x = (vMapUv.x + aFace) / ${COIN_KINDS.length}.0;\nvBumpMapUv.x = (vBumpMapUv.x + aFace) / ${COIN_KINDS.length}.0;`
          );
        };
      return [edge, face, face];
    };
    this.coinMats = { silver: mats(COIN_TINT.silver, 'silver'), gold: mats(COIN_TINT.gold, 'gold'), copper: mats(COIN_TINT.copper, 'copper'), lucky: mats(COIN_TINT.lucky, 'lucky') };
    const pileGeo = geo.clone();
    this.pileFace = new THREE.InstancedBufferAttribute(new Float32Array(PILE_CAPACITY), 1);
    pileGeo.setAttribute('aFace', this.pileFace);
    this.pile = new THREE.InstancedMesh(pileGeo, mats(0xffffff), PILE_CAPACITY);
    this.pile.castShadow = this.pile.receiveShadow = true;
    this.pile.frustumCulled = false;
    this.scene.add(this.pile);
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(geo, this.coinMats.silver);
      m.castShadow = m.receiveShadow = true;
      m.visible = false;
      this.scene.add(m);
      this.held.push(m);
    }
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.count = 0;
    this.scene.add(this.sparkMesh);
    this.resize();
  }

  /** 從門口噴出彩屑 */
  burst(count: number, colors: number[]): void {
    for (let i = 0; i < count && this.sparks.length < SPARKS; i++) {
      this.sparks.push({
        // 從門的兩側噴，不擋貓臉
        pos: new THREE.Vector3(DOOR_X + (i % 2 ? 0.7 : -0.7), DECK_Y + 0.7, 0.3),
        vel: new THREE.Vector3((i % 2 ? 1 : -1) * (0.2 + Math.random() * 1.8), 2 + Math.random() * 2.6, 0.5 + Math.random() * 1.9),
        spin: Math.random() * 9,
        life: 0.9 + Math.random() * 0.5,
        color: colors[i % colors.length],
      });
    }
  }

  private gloating = false;
  private pinched = false;
  private swinging = false;
  /** 貓要兩枚：只提示「拿起來會帶到同一種」的，搭檔跟著一起跳 */
  wantPair = false;
  private hot: Set<CoinRest> | null = null;
  private wideAt = -9;
  /** 夾到手：等門彈開、臉露出來才開始大笑，不然整段都演在門後面 */
  gloat(): void {
    this.gloating = true;
  }

  /** 貓的反應：laugh 瞇眼抖著笑、wow 豎耳瞪眼往前湊、chew 嚼兩下、sneeze 打噴嚏 */
  react(kind: CatMood): void {
    // 笑和噴嚏是重頭戲，不要被嚼東西蓋掉
    if (this.mood && kind === 'chew') return;
    this.mood = { kind, age: 0, left: 1 };
  }

  /** 換場時把還沒演完的表情收掉，不能把打瞌睡帶進挑戰 */
  calmDown(): void {
    this.mood = null;
    this.gloating = false;
    this.closeup = false;
  }

  /** 特寫或小劇場進行中，介面要讓開 */
  get staging(): boolean {
    return this.closeup || (!!this.mood && STAGED.includes(this.mood.kind));
  }

  /** 正在演小表情或小劇場 */
  get acting(): boolean {
    return !!this.mood;
  }

  /** 剛得分：門多留一下，看得到牠嚼 */
  savor(): void {
    this.savorLeft = 0.55;
    this.peek = Math.max(this.peek, 0.9);
  }

  /** 結算時立刻開門讓貓出來反應 */
  presentCat(): void {
    this.shut = 1;
    this.peek = Math.max(this.peek, 0.6);
  }

  /** 門關著的空檔貓會推開一條縫偷看，主角才不會整段不見 */
  private applyPeek(p: Pose, sim: CatBankSimulation, dt: number): void {
    this.shut = p.door < 0.02 && p.gear === 0 ? this.shut + dt : 0;
    this.savorLeft -= dt;
    const want = this.savorLeft > 0 || this.shut > (sim.skill ? 0.2 : 0.7) || (sim.currentCycle && p.door < 0.5 && this.peek > 0.3 && p.jam === 0) ? 1 : 0;
    this.peek += (want - this.peek) * (1 - Math.exp(-dt * 7));
    if (this.peek < 0.01) return;
    p.door = Math.max(p.door, this.peek * 0.8);
    p.cat = Math.max(p.cat, this.peek * 0.85);
    p.headRoll += this.peek * 0.1 * (1 - Math.min(1, p.jam));
    p.headPitch -= this.peek * 0.2;
    p.headYaw += this.peek * Math.sin(this.time * 0.9) * 0.16;
  }

  private relief = 0;
  private applyMood(p: Pose, dt: number, busy: boolean): void {
    // 平常 3–5 秒眨一次眼
    this.blinkIn -= dt;
    if (this.blinkIn < -0.16) this.blinkIn = 2.6 + Math.random() * 2.6;
    let lid = this.blinkIn < 0 ? Math.sin((-this.blinkIn / 0.16) * Math.PI) : 0;
    // 看到自己點的菜上桌、門縫快打開時，瞳孔會放大
    let mouth = 0;
    let pupil = p.jam > 0.5 ? 0.35 : this.feast ? 0.8 : 0;
    let rise = 0;
    let droop = 0;
    // 兩掌往外挪，不要擋住表情
    let spread = 0;
    // 推通了：鬆一口氣，張嘴等錢進來
    // 手正在推，會從下面擋住嘴：頭抬高、掌往旁邊讓
    this.relief += ((this.freed && p.jam > 0.1 ? 1 : 0) - this.relief) * (1 - Math.exp(-dt * 16));
    if (this.freed && p.jam > 0.1) [mouth, pupil] = [0.7, 0.8];
    rise = spread = this.relief;
    p.headPitch -= this.relief * 0.2;
    this.dot.visible = false;
    this.ripple = 0;
    // 卡住時一陣一陣使勁拉，拉不動就著急
    let strain = p.jam > 0.5 && !this.freed && !this.mood ? (Math.sin(this.time * 3.4) > -0.1 ? 1 : 0.55) : 0;
    const m = this.mood;
    if (m) {
      const base = { ...p };
      m.age += dt;
      const u = Math.min(1, m.age / MOOD_SECONDS[m.kind]);
      const k = Math.sin(u * Math.PI);
      if (m.kind === 'laugh') {
        p.headPitch -= k * (0.3 + Math.sin(m.age * 34) * 0.09);
        p.headRoll += k * 0.28;
        lid = Math.max(lid, Math.min(1, k * 2.2));
        mouth = Math.min(1, k * 1.6) * (0.72 + 0.28 * Math.sin(m.age * 34));
      } else if (m.kind === 'gloat') {
        // 仰頭張嘴大笑，肩膀一抖一抖
        const e = Math.min(1, m.age * 9, (1 - u) * 5);
        const ha = Math.sin(m.age * 26);
        p.headPitch = THREE.MathUtils.lerp(p.headPitch, -0.34 + ha * 0.09, e);
        // 往左歪太多，耳尖會擦到門軸
        p.headRoll = THREE.MathUtils.lerp(p.headRoll, -0.06, e);
        // 門又開始擺動就不能再探出去，臉會穿過門板
        if (this.pinched) p.cat = Math.max(p.cat, 0.95 * e);
        lid = e;
        mouth = e * (0.86 + 0.14 * ha);
        rise = e * (0.75 + 0.1 * ha);
        spread = e;
      } else if (m.kind === 'wow') {
        // 抬頭往前湊、兩掌往旁邊挪，開心的臉才不會被手和掌擋住
        const up = Math.min(1, u * 7, (1 - u) * 3);
        p.headPitch -= Math.max(0, up * 0.26 - this.relief * 0.2);
        rise = Math.max(rise, up);
        // 門正在開合時別往前湊，臉會穿過門板
        if (!this.swinging) p.cat = Math.min(1, p.cat + rise * 0.3);
        p.ears -= k * 0.5;
        lid = 0;
        pupil = Math.min(1, k * 2);
        mouth = rise * 0.95;
      } else if (m.kind === 'nap') {
        // 打瞌睡：頭一點一點往下掉，最後猛然驚醒
        const awake = u > 0.86;
        p.headPitch += awake ? -0.2 * Math.min(1, (1 - u) * 14) : 0.1 + 0.12 * Math.abs(Math.sin(m.age * 1.3));
        p.headRoll += awake ? 0 : 0.1 * k;
        p.door = Math.max(p.door, Math.min(1, m.age * 3, (1 - u) * 8));
        spread = 0.8 * Math.min(1, m.age * 3, (1 - u) * 6);
        lid = awake ? 0 : Math.min(1, m.age * 2);
        pupil = awake ? 1 : 0;
        mouth = awake ? 0 : 0.12 + 0.1 * Math.sin(m.age * 2.6);
      } else if (m.kind === 'yawn') {
        // 仰頭打個大呵欠，眼睛瞇成線；掌往外撐，門要讓開
        p.door = Math.max(p.door, Math.min(1, m.age * 5, (1 - u) * 8));
        p.headPitch -= 0.34 * k;
        p.headRoll += 0.12 * k;
        p.ears += 0.5 * k;
        lid = Math.min(1, k * 1.6);
        mouth = smoothPulse(u);
        droop = 1;
        spread = Math.min(1, k * 1.8);
        rise = 0.45 * k;
      } else if (m.kind === 'bat') {
        // 等不及：自己伸掌連拍「PRESS HERE」
        const reach = Math.min(1, m.age * 3, (1 - u) * 6);
        // 慢慢抬、快快落、壓住停一下；頭跟著點，才有拍下去的力道
        const f = ((m.age * 7) / Math.PI) % 1;
        const beat = f < 0.22 ? 0 : f < 0.8 ? THREE.MathUtils.smoothstep(f, 0.22, 0.8) : 1 - ((f - 0.8) / 0.2) ** 2;
        p.pz = THREE.MathUtils.lerp(-0.95, 0.72, reach);
        // 從側邊伸過來拍，前臂不橫過臉
        p.px = DOOR_X + this.pawSide * 0.3;
        p.py = DECK_Y + 0.09 + beat * 0.26 * reach;
        p.pawPitch = beat * 0.3 * reach;
        p.button = reach * (1 - beat);
        p.headPitch += reach * (0.14 - 0.2 * beat);
        p.door = Math.max(p.door, Math.min(1, m.age * 4, (1 - u) * 6));
        p.cat = Math.max(p.cat, 0.85 * reach);
        pupil = 0.7;
      } else if (m.kind === 'boo') {
        // 躲起來關上門，安靜一下，再猛然衝出來
        const out = u > 0.55 ? Math.min(1, (u - 0.55) * 14) : Math.max(0, 1 - u * 7);
        p.door = out;
        p.cat = out;
        p.headPitch -= u > 0.55 ? 0.16 * out : 0;
        p.ears -= u > 0.55 ? 0.5 : 0;
        lid = 0;
        pupil = u > 0.55 ? 1 : 0;
        mouth = u > 0.55 && u < 0.85 ? 0.9 : 0;
      } else if (m.kind === 'snoop') {
        // 整隻往外探，左右張望桌上的錢，再看你一眼
        const far = Math.min(1, u * 5, (1 - u) * 5);
        const e = far * far * (3 - 2 * far);
        p.door = Math.max(p.door, e);
        p.cat = THREE.MathUtils.lerp(p.cat, 1.22, e);
        p.headYaw += e * 0.75 * Math.sin(Math.min(1, u / 0.72) * Math.PI * 2);
        p.headPitch += e * (u < 0.7 ? 0.14 : -0.2);
        p.headRoll += u > 0.7 ? e * 0.22 : 0;
        spread = 0.35 * e;
        rise = 0.35 * e;
        pupil = u > 0.66 ? 0.9 : 0.3;
      } else if (m.kind === 'laser') {
        // 雷射筆的光點在投幣台上亂跑，貓一掌一掌撲，永遠慢半拍
        const on = Math.min(1, m.age * 4, (1 - u) * 6);
        const at = (time: number): [number, number] => [Math.sin(time * 2.4) * 0.38, 0.86 + Math.cos(time * 3.4) * 0.2];
        const [x] = at(m.age);
        this.dot.visible = on > 0.3;
        this.dot.position.set(DOOR_X, DECK_Y + 0.05, 0);
        this.dot.children.forEach((d, i) => {
          const [tx, tz] = at(m.age - i * 0.045);
          d.position.set(tx, -i * 0.002, tz + 0.12);
        });
        const [px, pz] = at(m.age - 0.22);
        const slap = Math.abs(Math.sin(((m.age - 0.7) / 0.65) * Math.PI));
        p.px = DOOR_X + this.pawSide * 0.34 + px * 0.55;
        p.pz = THREE.MathUtils.lerp(-0.95, pz, on);
        p.py = DECK_Y + 0.09 + slap * 0.3 * on;
        p.pawPitch = slap * 0.3 * on;
        p.door = Math.max(p.door, on);
        p.cat = Math.max(p.cat, on);
        p.headYaw = THREE.MathUtils.lerp(p.headYaw, x * (x > 0 ? 1.1 : 0.6), on);
        p.headPitch += 0.14 * on;
        rise = 0.3 * on;
        pupil = on;
      } else if (m.kind === 'wave') {
        // 桌上的錢排隊跳起來，貓的頭跟著轉，看傻了
        const on = Math.min(1, m.age * 3, (1 - u) * 5);
        this.ripple = m.age;
        p.door = Math.max(p.door, on);
        p.cat = Math.max(p.cat, on);
        p.headYaw = THREE.MathUtils.lerp(p.headYaw, 0.15 + 0.6 * Math.sin(m.age * 2.6), on);
        p.headPitch += on * (-0.06 + 0.1 * Math.sin(m.age * 5.2));
        rise = 0.7 * on;
        spread = on;
        pupil = on;
        mouth = u > 0.55 ? 0.5 * on : 0;
      } else if (m.kind === 'chew') {
        p.headPitch += Math.sin(u * Math.PI * 4) * 0.08;
        lid = Math.max(lid, k * 0.6);
        mouth = Math.abs(Math.sin(u * Math.PI * 3)) * 0.55;
      } else {
        // 先仰頭憋氣，再猛地往前甩
        const snap = THREE.MathUtils.smoothstep(u, 0.42, 0.47);
        const burst = snap * Math.exp(-Math.max(0, u - 0.47) * 7);
        p.door = Math.max(p.door, Math.min(1, m.age * 8, (1 - u) * 8));
        p.headPitch += THREE.MathUtils.lerp(-0.5 * Math.min(1, u * 2.1), 0.2 * Math.sin(Math.min(1, (1 - u) * 2) * Math.PI * 0.5) + 0.16 * Math.sin((u - 0.47) * 30) * (1 - u), snap) + 0.34 * burst;
        p.cat += 0.22 * burst;
        p.ears += 0.9 * burst;
        p.headRoll += 0.22 * Math.sin((u - 0.55) * 42) * snap * Math.max(0, 1 - u) * 1.6;
        spread = Math.min(1, k * 1.8);
        rise = 0.4 * k;
        mouth = u < 0.42 ? u * 1.4 : u < 0.86 ? 1 : 0;
        // 憋氣時瞇眼，打出來那一下用力擠眼
        if (u > 0.38 && u < 0.85) strain = 1;
        else if (u > 0.15 && u < 0.85) lid = droop = 1;
      }
      // 演到一半玩家投幣就立刻讓出來；「嚇人」是直接指定位置的，結尾也要接回原本的門和貓
      if (STAGED.includes(m.kind)) {
        if (busy) m.left = Math.max(0, m.left - dt * 5);
        const w = Math.min(m.left, m.kind === 'boo' ? Math.min(1, u * 12, (1 - u) * 7) : 1);
        for (const key of Object.keys(base) as (keyof Pose)[]) p[key] = THREE.MathUtils.lerp(base[key], p[key], w);
        lid *= m.left;
        mouth *= m.left;
      }
      if (u >= 1 || m.left === 0) this.mood = null;
    }
    if (!this.cat) return;
    this.cat.rise = rise;
    this.cat.spread = spread;
    const f = this.cat.face;
    const k = 1 - Math.exp(-dt * 26);
    f.lid.value = lid;
    f.strain.value = strain;
    f.droop.value = droop;
    f.mouth.value += (mouth - f.mouth.value) * k;
    f.pupil.value += (pupil - f.pupil.value) * k;
  }

  private freed = false;
  /** 等門開的時候手往旁邊讓開多少 */
  private handAside = 0;
  /** 正在教「先點下一枚」：目標硬幣跳高一點 */
  nudge = false;

  private hover(sim: CatBankSimulation, c: CoinRest, t: number): number {
    // 從左到右一枚接一枚跳
    if (this.ripple > 0) return Math.max(0, Math.sin((this.ripple - 0.3) * 4.4 - (c.x + 1) * 1.5)) ** 3 * 0.55 * Math.min(1, this.ripple * 2, (3.4 - this.ripple) * 3);
    if (this.lifted.includes(c)) return 0.16 + Math.sin(t * 9) * 0.03;
    // 幸運幣露出來就一直跳，提醒玩家快拿
    if (c.kind === 'lucky' && sim.isFree(c)) return Math.abs(Math.sin(t * 6)) * 0.12;
    if (this.hot) return this.hot.has(c) ? Math.max(0, Math.sin(t * 5)) * 0.09 : 0;
    return c.kind === this.wanted && sim.isFree(c) ? Math.max(0, Math.sin(t * 5 + c.x * 2)) * (this.nudge ? 0.24 : 0.08) : 0;
  }

  /** 挑戰中：牠想吃的發亮、其他的暗一階，不必靠分辨金銀銅 */
  private coinGlow(c: CoinRest, t: number): number {
    if (!this.play || !this.wanted || this.feast || this.ripple > 0) return 1;
    if (this.lifted.includes(c)) return 1.35;
    if (c.kind === 'lucky') return 1;
    return c.kind === this.wanted ? 1.3 + 0.3 * Math.sin(t * 5) : 0.86;
  }

  /** 結算時推近看貓 */
  finale = false;
  private punchLeft = 0;
  /** 完美戳入：鏡頭往門口點一下 */
  punch(seconds = 0.45): void {
    this.punchLeft = seconds;
  }

  jolt(amount: number): void {
    if (!this.calm) this.shake = Math.max(this.shake, amount);
  }

  private project(x: number, y: number, z: number): { x: number; y: number } {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const c = this.renderer.domElement;
    return { x: ((v.x + 1) / 2) * c.clientWidth, y: ((1 - v.y) / 2) * c.clientHeight };
  }

  /** 點菜泡泡掛在門燈上方，不能蓋住門燈 */
  orderPoint(): { x: number; y: number } {
    return this.project(DOOR_X, DECK_Y + 2.2, 0.05);
  }

  /** 分數從門的右上方冒出來：不擋貓臉、不壓在手和袖子上 */
  trayPoint(right = 1.3): { x: number; y: number } {
    return this.project(DOOR_X + right, DECK_Y + 1.75, 0.2);
  }

  /** 點到哪枚就是哪枚，壓在下面的也算；沒點準就找最近的，手指粗所以抓寬一點 */
  pickCoin(sim: CatBankSimulation, x: number, y: number): CoinRest | null {
    this.pile.computeBoundingSphere();
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), this.camera);
    const hit = sim.pile[ray.intersectObject(this.pile)[0]?.instanceId ?? -1];
    if (hit) return hit;
    let best: CoinRest | null = null;
    let bestD = 40;
    for (const c of sim.pile) {
      const p = this.project(c.x, c.y, c.z);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  /** 投幣台前緣：夾手、早晚的提示放這裡，不蓋住門縫和手指 */
  /** 貓臉右邊、打開的門板外側 */
  besideCat(): { x: number; y: number } {
    return this.project(DOOR_X + 0.85, DECK_Y + 1.62, 0.2);
  }

  /** 門夾住手指的地方 */
  pinchPoint(): { x: number; y: number } {
    return this.project(DOOR_X - 0.2, DECK_Y + 0.95, 0.5);
  }

  deckFront(): { x: number; y: number } {
    return this.project(DOOR_X, DECK_Y - 0.62, 1.95);
  }

  /** 錢堆前緣再下面一點，提示字放這裡才不會蓋住硬幣 */
  pileFront(): number {
    return this.project(0.75, 0, 3.35).y;
  }

  /** 夜景用的燈：只有直播模式會加，一般玩家不必多算一盞 */
  nightSetup(): void {
    if (this.lampLight) return;
    const l = new THREE.SpotLight(0xffc27a, 0, 22, 0.42, 0.9, 1.1);
    l.position.copy(BULB);
    // 照向門口，晚上主角才是最亮的
    l.target.position.set(DOOR_X + 0.5, 1.1, 0.9);
    this.lampLight = l;
    this.faceLight.position.set(DOOR_X + 0.3, DECK_Y + 1.7, 2);
    this.scene.add(this.faceLight);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), this.lampGlow);
    halo.position.copy(BULB).add(new THREE.Vector3(0, -0.12, 0.3));
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3).rotateX(-Math.PI / 2), this.windowGlow);
    pool.position.set(1.05, 0.012, 1.75);
    this.scene.add(l, l.target, halo, pool);
  }

  /** 直播掛著時的日夜：0 與 1 是白天，中間經過黃昏到晚上再天亮 */
  daylight(phase: number): void {
    const night = THREE.MathUtils.smoothstep(0.5 - 0.5 * Math.cos(phase * Math.PI * 2), 0.45, 0.8);
    const dusk = Math.max(0, 1 - Math.abs(0.5 - 0.5 * Math.cos(phase * Math.PI * 2) - 0.45) / 0.3);
    this.night = night;
    this.glow.opacity = 0.5 - 0.42 * night;
    if (this.lampLight) this.lampLight.intensity = 62 * night;
    this.faceLight.intensity = 6.5 * night;
    if (this.bulb) this.bulb.emissiveIntensity = 5 * night;
    this.lampGlow.opacity = 0.9 * night;
    this.windowGlow.opacity = 0.22 * night;
    this.rim.intensity = 0.9 + 0.3 * night;
    this.sun.intensity = 2.1 - 1.8 * night;
    this.sun.color.setHex(0xfff1dc).lerp(TINT.dusk, dusk * 0.6).lerp(TINT.moon, night);
    this.scene.environmentIntensity = 0.42 - 0.28 * night;
    // 金屬全靠反射才亮：夜裡硬幣另給反射，不然銀幣會發黑
    for (const m of [...Object.values(this.coinMats), this.pile.material].flat() as THREE.MeshStandardMaterial[]) {
      m.envMap = this.scene.environment;
      m.envMapIntensity = 0.42 - 0.06 * night;
    }
    this.backdrop.color.setHex(this.wallColor).lerp(TINT.dusk, dusk * 0.25).lerp(TINT.dark, night * 0.72);
    (this.scene.background as THREE.Color).copy(this.backdrop.color);
  }

  /** 直播來源常鎖 30 fps，不要當成跑不動 */
  trust30(): void {
    this.quality.trust30 = true;
  }

  setCoat(i: number): void {
    this.cat?.setCoat(i);
  }

  setBow(level: number): void {
    this.cat?.setBow(level);
  }

  setHat(level: number): void {
    this.cat?.setHat(level);
  }

  /** 正中：投幣台外圈亮起一圈光往外擴，手擋不住 */
  halo(): void {
    this.ringAge = 0;
  }

  private updateRing(dt: number): void {
    this.ringAge += dt;
    const k = this.ringAge / 0.55;
    this.ring.visible = k < 1;
    this.ring.scale.setScalar(0.95 + 0.75 * (1 - (1 - Math.min(1, k)) ** 3));
    this.ring.material.opacity = 0.95 * Math.max(0, 1 - k);
  }

  private updateSparks(dt: number): void {
    const color = new THREE.Color();
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
    this.sparks.forEach((s, i) => {
      s.vel.y -= 9 * dt;
      s.pos.addScaledVector(s.vel, dt);
      // 彩屑落到桌面 (y = 0) 時反彈與減速，不穿透桌面
      if (s.pos.y < 0.04) {
        s.pos.y = 0.04;
        s.vel.y = Math.abs(s.vel.y) > 0.35 ? Math.abs(s.vel.y) * 0.35 : 0;
        s.vel.x *= 0.7;
        s.vel.z *= 0.7;
      }
      this.dummy.position.copy(s.pos);
      this.dummy.rotation.set(s.spin + s.life * 9, s.spin * 2 + s.life * 6, 0);
      this.dummy.scale.setScalar(Math.min(1, s.life * 4));
      this.dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
      this.sparkMesh.setColorAt(i, color.setHex(s.color));
    });
    this.dummy.scale.setScalar(1);
    this.sparkMesh.count = this.sparks.length;
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
  }

  private buildRoom(): void {
    const wood = oakTexture();
    const table = new THREE.Mesh(
      new RoundedBoxGeometry(60, 0.5, 17, 3, 0.14),
      new THREE.MeshStandardMaterial({ map: wood, bumpMap: wood, bumpScale: 0.6, roughness: 0.72 })
    );
    table.position.set(0, -0.25, 4.6);
    table.receiveShadow = true;
    this.scene.add(table);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), this.backdrop);
    wall.position.set(0, 8, -7.5);
    this.scene.add(wall);
    // 房子壓在桌面上的接觸陰影
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 5.4),
      new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, opacity: 0.5 })
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.set(0.1, 0.006, -0.3);
    this.scene.add(contact);
    // 牆上的光暈，背景才不是一片死色
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 14),
      this.glow
    );
    glow.position.set(-1, 4.6, -7.4);
    this.scene.add(glow);
    const rim = this.rim;
    rim.position.set(6, 5, -5);
    this.scene.add(rim);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xd9cdb8, 0.2));
    const sun = this.sun;
    sun.position.set(-4.2, 9, 7);
    sun.target.position.set(0, 1, 0.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera;
    s.left = -9;
    s.right = 9;
    s.top = 6;
    s.bottom = -6;
    s.near = 2;
    s.far = 22;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 5;
    this.scene.add(sun, sun.target);
  }

  private setShadowSize(size: number): void {
    const s = this.sun.shadow;
    if (s.mapSize.x === size) return;
    s.mapSize.set(size, size);
    s.map?.dispose();
    s.map = null;
  }

  private buildEnvironment(): void {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment?.dispose();
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();
  }

  private tintRoom(design: HouseDesign): void {
    const color = HOUSE_THEMES[design.theme].backdrop;
    this.wallColor = color;
    this.backdrop.color.setHex(color);
    (this.scene.background as THREE.Color).setHex(color);
  }

  /** 換一棟房子；演出不中斷，貓、手、硬幣都留在原位。 */
  async setHouse(design: HouseDesign, free?: () => boolean): Promise<void> {
    const mine = ++this.houseRequest;
    const next = buildHouse(design);
    // 先編好著色器再換；編譯期間又換了別棟就丟掉這一棟
    const ready = this.renderer.compileAsync(next.root, this.camera, this.scene).then(() => undefined, () => undefined);
    await Promise.race([ready, new Promise((ok) => setTimeout(ok, 1500))]);
    // 編好時貓可能已經開演，等下一次空檔再換
    while (free && !free() && this.houseRequest === mine) await new Promise(requestAnimationFrame);
    // 還在編譯就釋放，three 會讀到已經不在的著色器
    if (this.houseRequest !== mine) return void ready.then(() => next.dispose());
    const old = this.house;
    const oldReady = this.houseReady;
    this.houseReady = ready;
    this.house = next;
    // 城堡和蘑菇比較寬，直式要退後一點才不會切到
    this.style = design.style;
    this.resize();
    this.wideAt = this.time;
    this.house.drawSign(this.lastSign);
    if (this.cat) this.house.root.add(this.cat.root);
    this.scene.add(this.house.root);
    this.scene.remove(old.root);
    // 晚兩幀再釋放，新屋能沿用舊屋的著色器，換的瞬間不卡
    requestAnimationFrame(() => requestAnimationFrame(() => void oldReady.then(() => old.dispose())));
    this.tintRoom(design);
  }

  async load(): Promise<void> {
    await this.loader.init();
    // 連線沒斷卻一直不回資料，也要讓玩家看到重試鈕
    const woman = await Promise.race([
      this.loader.loadGLB('/assets/models/cat_bank_hand.glb'),
      new Promise<never>((_, no) => setTimeout(() => no(new Error('模型下載逾時')), 90000)),
    ]);
    this.cat = new CatActor();
    this.hand = new HandActor(woman.scene);
    this.house.root.add(this.cat.root);
    this.scene.add(this.hand.root);
    // 字型站台卡住時不能讓整個遊戲跟著等
    const font = document.fonts && Promise.all(['900 122px "Bank Zen"', '900 122px "Bank Noto"', '700 18px "Bank Zen"', '700 18px "Bank Noto"'].map((f) => document.fonts.load(f, '餵貓 ×0'))).catch(() => undefined);
    await Promise.race([font, new Promise((ok) => setTimeout(ok, 1500))]);
    this.house.drawSign(this.lastSign);
    // 字型晚到就補畫一次招牌
    void font?.then(() => this.house.drawSign(this.lastSign));
    document.fonts?.addEventListener('loadingdone', () => this.house.drawSign(this.lastSign));
    // 先編好所有著色器，手第一次出現、彩屑第一次噴才不會頓一下
    this.sparkMesh.setColorAt(0, new THREE.Color());
    this.pile.setColorAt(0, new THREE.Color());
    // 編太久就先開場；換房子時會等它編完才釋放舊屋
    this.houseReady = this.renderer.compileAsync(this.scene, this.camera).then(() => undefined, () => undefined);
    await Promise.race([this.houseReady, new Promise((ok) => setTimeout(ok, 3000))]);
  }

  /** 背景擺設：開場後才慢慢載入，失敗也不影響遊戲 */
  async dress(): Promise<void> {
    // 直式畫面看不到擺設，等真的轉成橫的再下載
    this.wantProps = true;
    if (this.dressed || !this.props.visible) return;
    this.dressed = true;
    const put = async (url: string, height: number, x: number, z: number, ry: number): Promise<void> => {
      // 連線卡住不回應時也要能走到下面的重試
      const { scene } = await Promise.race([
        this.loader.loadGLB(url),
        new Promise<never>((_, no) => setTimeout(() => {
          this.loader.forget(url);
          no(new Error('timeout'));
        }, 30000)),
      ]);
      const box = new THREE.Box3().setFromObject(scene);
      const size = box.getSize(new THREE.Vector3());
      const g = new THREE.Group();
      scene.position.sub(box.getCenter(new THREE.Vector3())).add(new THREE.Vector3(0, size.y / 2, 0));
      g.add(scene);
      g.scale.setScalar(height / size.y);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      g.traverse((o) => {
        o.castShadow = true;
        o.receiveShadow = true;
        const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (mat?.name.endsWith('_light')) {
          mat.emissive.setHex(0xffb35a);
          mat.emissiveIntensity = 0;
          this.bulb = mat;
        }
      });
      // 編到一半顯示中斷的話永遠不會結束，等太久就直接放進來
      await Promise.race([this.renderer.compileAsync(g, this.camera, this.scene).catch(() => undefined), new Promise((ok) => setTimeout(ok, 3000))]);
      this.props.add(g);
    };
    this.scene.add(this.props);
    try {
      if (!this.props.children.length) await put('/assets/models/houseplant_opt.glb', 4.4, -5.4, -3, 0.4);
      await put('/assets/models/desk_lamp.glb', 5.2, 5.6, -3.4, -0.7);
      // 模型是夾桌式的，補一個圓底座，才不會用尖端站在桌上
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.16, 40), new THREE.MeshStandardMaterial({ color: 0xc4480f, roughness: 0.4 }));
      foot.position.set(5.6, 0.08, -3.4);
      foot.castShadow = foot.receiveShadow = true;
      this.props.add(foot);
    } catch {
      // 直播沒人會去動視窗，所以自己隔一陣子再試，越隔越久
      this.dressed = false;
      setTimeout(() => this.wantProps && !this.dressed && this.props.visible && void this.dress(), this.dressWait);
      this.dressWait = Math.min(300000, this.dressWait * 2);
    }
  }

  setPlay(on: boolean): void {
    if (this.play === on) return;
    this.play = on;
    // 換鏡位用滑的，不要跳
    this.camEase.add(this.camBase);
    this.lookEase.add(this.camTarget);
    this.resize();
    this.camEase.sub(this.camBase);
    this.lookEase.sub(this.camTarget);
  }

  resize(): void {
    const w = this.stage.clientWidth || window.innerWidth;
    const h = this.stage.clientHeight || window.innerHeight;
    // 縮放頁面、把視窗拖到另一個螢幕，解析度上限都會變
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (dpr !== this.dpr) {
      const { trust30 } = this.quality;
      this.quality = new QualityGovernor((this.dpr = dpr));
      this.quality.trust30 = trust30;
      this.renderer.setPixelRatio(dpr);
      this.setShadowSize(2048);
    }
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    // 直式只會露出半片葉子，乾脆收起來
    this.props.visible = w > h;
    // 直式聚焦投幣台與錢堆，橫式看得到整棟屋子
    const portrait = THREE.MathUtils.clamp((1.35 - w / h) / 0.8, 0, 1);
    this.camTarget.set(THREE.MathUtils.lerp(0.15, 0.2, portrait), THREE.MathUtils.lerp(1.85, 1.3, portrait), 0.6);
    const phone = h < 460 ? 0.88 : 1;
    // 直式首頁要看得到整棟屋子；開局後推近，硬幣才夠大、好點
    const needW = THREE.MathUtils.lerp(7.0, (this.play ? 5.55 : 6.6) + (this.style === 'castle' ? 0.35 : this.style === 'mushroom' ? 0.6 : 0), portrait);
    if (this.play) this.camTarget.y -= 0.25 * portrait;
    const baseH = THREE.MathUtils.lerp(7.0, 6.3, portrait) * phone;
    // 直式下方本來就有空桌面；橫式要拉遠並往下看，把按鈕的位置空出來
    const wide = 1 - portrait;
    // 手機橫放時按鈕改排在左右兩側，下方不必留
    const bottom = h < 460 ? 6 : this.ui.bottom;
    const needH = baseH / (1 - Math.min(0.4, ((this.ui.top + bottom) / h) * wide));
    this.camTarget.y += (((this.ui.top - bottom) / h) * needH * wide) / 2;
    this.zoomPan = THREE.MathUtils.lerp(0.4, 0.12, portrait);
    if (w > h && this.wantProps && !this.dressed) void this.dress();
    // 矮的直式手機：整體縮小並上移，錢堆才不會被提示蓋住
    const tight = portrait * THREE.MathUtils.clamp((2 - h / w) / 0.25, 0, 1);
    this.camTarget.y -= 0.5 * tight;
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const dist = Math.max(needH / 2 / tan, needW / 2 / tan / this.camera.aspect);
    // 手機橫放的首頁：按鈕排在右下角，整個場景往左讓
    if (h < 460 && w > h && !this.play && !this.live) this.camTarget.x += 1.1;
    this.camBase.set(0.09, 0.5, 0.86).normalize().multiplyScalar(dist).add(this.camTarget);
    this.camera.updateProjectionMatrix();
  }

  /** rawDt：沒截斷的真實幀時間，判斷效能用 */
  update(sim: CatBankSimulation, dt: number, rawDt = dt): void {
    this.time += dt;
    const t = this.time;
    const p = sim.pose();
    if (this.quality.sample(rawDt)) {
      this.renderer.setPixelRatio(this.quality.ratio);
      this.setShadowSize(this.quality.low ? 1024 : 2048);
      this.renderer.shadowMap.needsUpdate = true;
    }
    // 慢的機器影子隔幀更新，省一半的陰影繪製
    const shadows = this.renderer.shadowMap;
    shadows.autoUpdate = !this.quality.low;
    if (this.quality.low && (this.odd = !this.odd)) shadows.needsUpdate = true;
    this.applyPeek(p, sim, dt);
    // 抓時機時貓跟著門一探一縮，最緊張的時刻看得到牠的臉
    // 夾完門彈開一下，讓人看見牠在笑
    const lean = !sim.doorSwinging ? 0 : sim.pinch > 0.86 ? 0.35 : sim.pinch > 0 ? (sim.pinch < PINCH_POP ? 0.24 : 0.95) : 0.35 + 0.45 * sim.doorOpenness;
    this.lean += (lean - this.lean) * (1 - Math.exp(-dt * 9));
    p.cat = Math.max(p.cat, this.lean);
    this.pinched = sim.pinch > 0;
    this.swinging = sim.doorSwinging;
    this.freed = sim.freed;
    if (this.gloating && !(sim.pinch > 0 && sim.pinch < PINCH_POP + 0.06)) {
      this.gloating = false;
      this.react('gloat');
    }
    this.applyMood(p, dt, !!sim.currentCycle);
    if (sim.currentCycle) this.pawSide = sim.currentCycle.plan.pawSide;

    // 機芯運轉的微抖；卡幣時抖得更兇
    const amp = p.gear * 0.0035 + p.rattle * 0.014;
    const h = this.house;
    h.root.position.set(Math.sin(t * 71) * amp, Math.abs(Math.sin(t * 53)) * amp * 0.5, Math.cos(t * 63) * amp * 0.6);
    h.root.rotation.z = Math.sin(t * 47) * amp * 0.25;
    h.button.position.y = DECK_Y + 0.03 - p.button * 0.055;
    h.key.rotation.x += dt * p.gear * (p.rattle > 0.5 ? Math.sin(t * 24) * 5 : 3.2);

    // 卡住時門一直想關、一直夾到硬幣
    const clap = p.jam * p.rattle * Math.max(0, Math.sin(t * 11)) * 0.13;
    const swing = sim.doorSwinging;
    const openness = swing ? (sim.pinch > 0 ? 0 : sim.doorOpenness) : 1;
    const open = swing ? (sim.pinch > 0 ? (sim.pinch < PINCH_POP ? 0.17 + Math.abs(Math.sin(t * 38)) * 0.03 : 0.85) : 0.2 + openness * 0.8) * 1.92 : Math.max(0, p.door - clap) * 1.92;
    // 等門的時候手就先半轉過去對著門縫，夾到那一下才不用整支手臂急轉
    const turning = sim.pinch > 0 && sim.pinch < 0.92;
    this.handTurn += ((turning ? 1 : swing ? 0.55 : 0) - this.handTurn) * (1 - Math.exp(-dt * (turning ? 13 : 7)));
    if (this.hand) {
      const yaw = p.hYaw;
      p.hYaw = THREE.MathUtils.lerp(p.hYaw, 0.95, this.handTurn);
      p.hPitch = THREE.MathUtils.lerp(p.hPitch, 0.1, this.handTurn);
      this.hand.flat = Math.max(0, this.handTurn * 2 - 1);
      this.hand.hurt = 0;
      this.hand.bend = THREE.MathUtils.clamp(yaw - p.hYaw, -0.8, 0.8);
    }
    // 等門時手讓開一點，才看得到門縫裡的貓；要戳、被夾時立刻靠回去
    const aside = swing && sim.pinch === 0 ? 1 : 0;
    this.handAside += (aside - this.handAside) * (1 - Math.exp(-dt * (aside ? 7 : 26)));
    p.hx += 0.34 * this.handAside;
    p.hz += 0.2 * this.handAside;
    if (sim.pinch > 0) {
      // 夾到手：先卡在門縫抖，再痛得抽回來
      const k = sim.pinch;
      this.hand?.flush(Math.min(1, k / 0.12) * (1 - Math.max(0, (k - 0.8) / 0.2)));
      if (k < PINCH_POP) {
        const into = Math.min(1, k / 0.12);
        p.hx = THREE.MathUtils.lerp(p.hx, DOOR_X - 0.44, into);
        p.hy = THREE.MathUtils.lerp(p.hy, DECK_Y + 0.9, into);
        p.hz = THREE.MathUtils.lerp(p.hz, 0.37, into);
        p.hx += Math.sin(t * 70) * 0.012;
      } else {
        const back = (k - PINCH_POP) / (1 - PINCH_POP);
        // 張開五指甩手
        if (this.hand) {
          this.hand.hurt = Math.sin(Math.min(1, back * 1.15) * Math.PI);
          // 抽回來時手背翻向鏡頭，張開的五指才看得見
          this.hand.flat *= 1 - Math.min(1, back * 4);
        }
        p.hPitch += Math.sin(back * 34) * 0.2 * (1 - back);
        const away = Math.sin(Math.min(1, back * 1.4) * Math.PI * 0.5) * (1 - Math.max(0, back - 0.75) * 4);
        // 往右下抽，把貓臉讓出來
        p.hx += 1.6 * away;
        p.hz += 0.8 * away;
        // 抬高越過錢堆，手腕才不會掃進硬幣
        p.hy += 0.55 * away + Math.sin(back * 26) * 0.07;
        p.poke = 1 - away;
      }
    }
    // 模式一切換目標角度會跳，把差距留下來在約 0.1 秒內消掉；其餘時間完全貼著判定
    const mode = swing ? (sim.pinch > 0 ? 'pinch' : 'swing') : 'play';
    if (mode !== this.doorMode) {
      this.doorGap = this.doorShown - open;
      this.doorMode = mode;
    }
    this.doorGap *= Math.exp(-dt * 22);
    this.doorShown = open + this.doorGap;
    // 推近時門開到底，門板才不會切到臉
    const wide = this.near * 0.42 * Math.max(0, Math.min(1, this.doorShown - 0.9));
    // 靠鏡頭那片再多讓一點；卡住時右門也讓開，看得到貓在求救
    // 左掌出來時身體往右讓，右門也要讓
    const jammed = swing ? 0 : Math.max(p.jam * 0.45, this.pawSide < 0 ? 0.4 * (1 - this.near) * THREE.MathUtils.smoothstep(p.pz, -0.7, -0.1) : 0, sim.currentCycle ? 0 : this.peek * 0.22);
    // 夾手時右門先關上，左門把橫過去的手指壓在門後
    const nip = sim.pinch > 0 ? Math.min(1, sim.pinch / 0.1) * (1 - THREE.MathUtils.smoothstep(sim.pinch, PINCH_POP - 0.02, PINCH_POP + 0.02)) : 0;
    h.doorL.rotation.y = -this.doorShown - nip * 0.56 - wide * (1 + 0.8 * Math.max(0, -this.nearSide));
    h.doorR.rotation.y = this.doorShown * (1 - nip) + nip * 0.34 + wide * (1 + 1.5 * Math.max(0, this.nearSide)) + jammed;
    if (this.cat) this.cat.front = this.near;
    this.inner.intensity = 0.5 + p.door * 2.4 + this.night * 4.6;
    // 門關著的空檔，窗裡透出暖光，像有人在裡面走動
    h.windowMat.emissiveIntensity = this.night * 1.1 + (1 - p.door) * (0.32 + 0.16 * Math.sin(t * 2.1) * Math.sin(t * 0.7));
    const blink = p.jam > 0.5 ? (Math.sin(t * 13) > 0 ? 3.2 : 0.25) : 1.1;
    const go = !swing || (sim.pinch === 0 && openness >= GOOD_OPEN);
    h.lamp.emissive.setHex(p.jam > 0.5 && !(swing && go) ? 0xff2a1a : 0x46ff5a);
    h.lamp.emissiveIntensity = swing ? 3 : blink;

    if (this.cat) this.cat.door = Math.min(-h.doorL.rotation.y, h.doorR.rotation.y);
    this.cat?.update(p, this.pawSide, t);
    this.hand?.update(p, t);

    const coins = sim.coins();
    this.held.forEach((m, i) => {
      const c = coins[i];
      m.visible = !!c;
      if (!c) return;
      m.material = this.coinMats[c.kind];
      // 夾手時左門壓過來，硬幣被頂開一點
      m.position.set(c.pose.x, c.pose.y, c.pose.z + 0.13 * nip);
      if (p.jam > 0.5 && c.pose.z < 1) m.position.x += Math.sin(t * 60 + i * 2) * 0.004 * p.rattle;
      m.rotation.set(c.pose.rx, c.pose.ry, c.pose.rz, 'XZY');
    });

    this.pile.count = sim.pile.length;
    // 選好的硬幣浮起來；貪心時連會被帶走的第二枚一起浮，不用猜
    const pick = this.cursor ?? sim.nextPick;
    const two = pick && (pick === sim.nextPick ? sim.queued === 2 : this.greedy) ? sim.partner(pick) : null;
    const booked = sim.nextPick && sim.queued === 2 ? sim.partner(sim.nextPick) : null;
    this.lifted = [sim.nextPick, booked, pick, two].filter((c): c is CoinRest => !!c);
    // 選到壓在下面的，上面那幾枚跟著一起頂起來
    for (const c of [...this.lifted]) this.lifted.push(...sim.covering(c));
    this.hot = null;
    const mixed = this.feast && this.greedy;
    if (mixed || (this.wantPair && this.wanted)) {
      const hot = new Set<CoinRest>();
      for (const c of sim.pile) {
        const mate: CoinRest | null = (mixed || c.kind === this.wanted) && sim.isFree(c) ? sim.partner(c) : null;
        // 都想吃的時段，不同種的兩枚才賺
        if (mate && (mixed ? mate.kind !== c.kind : mate.kind === this.wanted)) hot.add(c);
        if (mate && !mixed && mate.kind === this.wanted) hot.add(mate);
      }
      if (hot.size) this.hot = hot;
    }
    const color = new THREE.Color();
    // 錢跳舞時各跳各的，疊著的會互相切進去：由下往上算，上面那枚至少要跟下面的一樣高
    const dance = this.ripple > 0 ? new Map<CoinRest, number>() : null;
    const stacked = new Set<CoinRest>();
    if (dance) {
      for (const c of [...sim.pile].sort((a, b) => a.y - b.y)) {
        let h = this.hover(sim, c, t);
        for (const [q, lift] of dance) {
          if (Math.hypot(q.x - c.x, q.z - c.z) >= COIN_R * 2) continue;
          stacked.add(c).add(q);
          h = Math.max(h, lift);
        }
        dance.set(c, h);
      }
    }
    sim.pile.forEach((c, i) => {
      const fall = sim.pileLift(i);
      const was = this.ups.get(c) ?? 0;
      const up = was + ((dance?.get(c) ?? this.hover(sim, c, t)) - was) * (1 - Math.exp(-dt * 24));
      this.ups.set(c, up);
      const lift = fall + up;
      // 落到桌面附近就轉平，才不會斜著插進別的硬幣
      // 被挑起來的保持水平，同一疊才不會互相插進去
      const tilt = Math.max(0, fall - COIN_R * 2) + (this.ripple > 0 && !stacked.has(c) ? up * 0.25 : 0);
      this.dummy.position.set(c.x, c.y + lift, c.z);
      this.dummy.rotation.set(Math.min(1.4, tilt) * Math.sin(i * 3 + lift), c.ry, Math.min(1.2, tilt) * Math.cos(i * 5));
      this.dummy.updateMatrix();
      this.pile.setMatrixAt(i, this.dummy.matrix);
      this.pileFace.setX(i, COIN_KINDS.indexOf(c.kind));
      this.pile.setColorAt(i, color.setHex(COIN_TINT[c.kind]).multiplyScalar(this.coinGlow(c, t)));
    });
    this.pile.instanceMatrix.needsUpdate = true;
    this.pileFace.needsUpdate = true;
    if (this.pile.instanceColor) this.pile.instanceColor.needsUpdate = true;

    if (sim.stats.eaten !== this.lastSign && !sim.skill) {
      this.lastSign = sim.stats.eaten;
      h.drawSign(this.lastSign);
    }
    // 挑戰中有計分條，招牌只會被對白遮成半個字
    // 推近時也收起來，不要切成半截
    h.plate.visible = !sim.skill && this.near < 0.2;

    this.updateSparks(dt);
    this.updateRing(dt);

    // 卡住時鏡頭慢慢推近門口，通了再退開
    // 挑戰中錢堆隨時要點得到，只推一點點
    this.punchLeft -= dt;
    const wantZoom = this.calm ? 0 : this.punchLeft > 0 && this.camera.aspect > 1 ? 0.55 : p.jam > 0.5 ? (sim.skill ? (this.camera.aspect > 1 ? 0.1 : 0.25) : 1) : 0;
    this.zoom += (wantZoom - this.zoom) * (1 - Math.exp(-dt * (this.punchLeft > 0 ? 7 : 3.2)));
    this.shake *= Math.exp(-dt * 7);
    const glide = Math.exp(-dt * 4);
    this.camEase.multiplyScalar(glide);
    this.lookEase.multiplyScalar(glide);
    const target = this.camTarget.clone().add(this.lookEase).lerp(new THREE.Vector3(DOOR_X, 1.3, 0.6), this.zoom * this.zoomPan);
    // 手持拍攝感：極輕微的鏡頭漂移
    this.camera.position.copy(this.camBase).add(this.camEase).lerp(target, this.zoom * 0.16);
    // 特寫是獨立鏡位：貓和投幣台佔畫面寬四成左右
    const ease = 1 - Math.exp(-dt * 2.4);
    // 小劇場也推近，手機上看直播才看得出在演什麼
    // 平常也略推近，直播縮成小窗才看得到貓臉；換房子、撒錢時退回全景
    const show = this.staging && !this.closeup ? 0.72 : sim.settled && t - this.wideAt > 3 ? (this.camera.aspect > 1 ? (this.live ? 0.26 : 0.16) : 0.08) : 0;
    this.near += ((this.calm ? 0 : sim.skill ? (this.camera.aspect <= 1 ? 0 : this.finale ? 0.6 : this.stage.clientHeight < 460 ? 0 : 0.15) : this.closeup ? 1 : show) - this.near) * ease;
    this.nearSide += ((this.closeup ? -this.pawSide : 0) - this.nearSide) * ease;
    if (this.near > 0.002) {
      const dist = Math.max(4.9, 2.3 / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect));
      // 直播平常推得比較近，視線放低，錢堆才留在畫面裡
      // 挑戰中也一樣；小劇場只低一點，臉還是主角
      const low = this.closeup || this.finale ? 0 : this.staging ? 0.45 : this.live ? 1 : sim.skill ? 1.5 : 0;
      this.low += (low - this.low) * ease;
      const look = new THREE.Vector3(DOOR_X + 0.05 + 0.5 * this.low, DECK_Y + 0.5 - 1.45 * this.low, 0.35 + 0.5 * this.low);
      this.camera.position.lerp(look.clone().addScaledVector(new THREE.Vector3(0.12 - 0.08 * Math.abs(this.nearSide) + 0.12 * this.nearSide, 0.42 + 0.16 * Math.abs(this.nearSide), 0.9).normalize(), dist), this.near);
      target.lerp(look, this.near);
    }
    this.camera.position.x += Math.sin(t * 83) * this.shake;
    this.camera.position.y += Math.cos(t * 97) * this.shake;
    if (!this.calm) {
      this.camera.position.x += Math.sin(t * 0.31) * 0.09;
      this.camera.position.y += Math.sin(t * 0.23) * 0.06;
    }
    this.camera.lookAt(target);
    this.renderer.render(this.scene, this.camera);
  }
}
