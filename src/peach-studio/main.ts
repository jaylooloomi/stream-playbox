import { tr, localize } from './lang';
import { addCameraOptics } from './camera-module';
import { bases, colors, colorNames, nailColors } from './polish';
import { colorCard, type CardAccent } from './color-card';
import { twilight, wallpaper } from './wallpaper';
import {
  Collage,
  fit,
  spaceStickers,
  spriteRadius,
  selectionRadius,
  type Decal,
  type Edit,
} from './collage';
import { handmadeCase, peelAt, pose, steadyMoves, type Move, type Pocket, type Pose } from './handmade';
import { Workbench } from './workbench';
import { Rotation } from './rotation';
import { measureStroke, strokeFrame } from './stroke-playback';
import { nailHash, readNail } from './nail-link';
import {
  lookHash,
  compactCaseHash,
  lookRandom,
  readLook,
  nailDesign,
  maxSharedLayers,
  type Look,
} from './look';
import { drawPair } from './comparison';
import { drawRibbon, ribbonY, manicure, decorate, naturalNail, type Finish } from './manicure';
import { touchesNail } from './design';
import {
  bladeTilt,
  brushRadius,
  type StrokePoint,
  layout,
  stickerDeck,
  onSurface,
  pearlPosition,
  pushFilm,
  swipeTilt,
  type Point,
} from './design';
import { screenFilm, bubbleCount } from './film';
import { peelAmount, protectiveLiner } from './liner';
import { Foley } from './foley';
import { Effects } from './effects';
import { setupGuests } from './guests';
import { setupMixer } from './mixer';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { dot, palettes, pick, random, sticker, surface } from './art';

localize();
const startup = document.getElementById('arrival')!;
const startupStatus = document.getElementById('arrival-status')!;
const retry = document.getElementById('retry')!;
const windowsWebKit = navigator.platform.startsWith('Win') &&
  navigator.vendor === 'Apple Computer, Inc.';
const lean = new URLSearchParams(location.search).get('aa') === '0';
function createRenderer() {
  try {
    return new T.WebGLRenderer({ antialias: !windowsWebKit && !lean });
  } catch (error) {
    startupStatus.textContent =
      tr('無法啟動 WebGL 2。請確認瀏覽器已開啟圖形加速，或換用支援 WebGL 2 的瀏覽器。');
    retry.hidden = false;
    throw error;
  }
}
const renderer = createRenderer();
// Windows WebKit can lose its composited WebGL layer after a resize even
// though the frame is intact. Copy it before the drawing buffer is discarded.
// Its user agent reports macOS, so use the host platform and engine vendor.
const display = windowsWebKit ? surface(1, 1) : undefined;
const canvas = display?.canvas ?? renderer.domElement;
document.body.prepend(canvas);
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 5000);
camera.position.z = 3000;
function roomLighting() {
  const generator = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const target = generator.fromScene(room);
  room.dispose();
  generator.dispose();
  return target;
}
let lighting = roomLighting();
scene.environment = lighting.texture;
const sun = new T.DirectionalLight(0xfff6eb, 1.6);
sun.position.set(-4, 6, 9);
scene.add(sun);
sun.layers.enable(1);
const workbench = new Workbench(renderer, scene, camera);
const desk = surface(512, 512);
desk.fillStyle = '#eed4c9';
desk.fillRect(0, 0, 512, 512);
for (let i = 0; i < 512; i += 128) {
  desk.fillStyle = '#fff6';
  desk.fillRect(i, 0, 3, 512);
  desk.fillRect(0, i, 512, 3);
}
for (let i = 0; i < 40000; i++)
  dot(desk, random(512), random(512), 1, pick(['#fff2', '#6923110b']));
function plane(
  parent: T.Object3D,
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  z: number,
) {
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  m.position.z = z;
  m.renderOrder = z;
  parent.add(m);
  return m;
}
const table = plane(scene, desk, 16000, 16000, -160);
const tile = table.material.map!;
tile.wrapS = tile.wrapT = T.RepeatWrapping;
tile.repeat.set(32, 32);
table.rotation.z = 0.16;
function mesh(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number,
  metalness = 0,
) {
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color, metalness, roughness: 0.23 }),
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function box(
  parent: T.Object3D,
  w: number,
  h: number,
  d: number,
  r: number,
  color: string,
  x: number,
  y: number,
  z: number,
  metal = 0,
  segments = 5,
) {
  return mesh(
    parent,
    new RoundedBoxGeometry(w, h, d, segments, r),
    color,
    x,
    y,
    z,
    metal,
  );
}
const pearl = new T.SphereGeometry(1, 32, 24);
function bead(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  color: string,
  metal = 0.18,
) {
  const m = mesh(parent, pearl, color, x, y, z, metal);
  m.scale.setScalar(r);
  return m;
}
const stage = new T.Group(),
  phone = new T.Group(),
  tools = [new T.Group(), new T.Group(), new T.Group()];
scene.add(stage);
stage.add(phone, ...tools);
const frame = box(phone, 660, 1260, 140, 70, '#faa999', 0, 0, -75, 0.32);
const lenses = new T.Group();
phone.add(lenses);
const cameraHousing = box(lenses, 253, 265, 72, 36, '#ffefde', -152, 443, 16, 0.5);
// The desk cache holds the camera colors, but its depth is cleared every
// frame. Replay just the housing depth so the sticker plane stays behind it.
const cameraMask = new T.Mesh(cameraHousing.geometry, new T.MeshBasicMaterial({colorWrite: false}));
cameraMask.position.copy(cameraHousing.position);
cameraMask.layers.set(1);
lenses.add(cameraMask);
addCameraOptics(lenses);
const shadow = surface(900, 1500);
shadow.shadowBlur = 50;
shadow.shadowColor = '#56281577';
shadow.shadowOffsetY = 34;
shadow.beginPath();
shadow.roundRect(120, 120, 660, 1260, 70);
shadow.fill();
plane(phone, shadow, 900, 1500, -150);
const art = surface(600, 1200, true),
  base = surface(600, 1200, true);
const sheet = plane(stage, art, 600, 1200, 1);
sheet.layers.set(1);
const artwork = sheet.material.map!;
const film = screenFilm(stage, artwork);
const reduced = surface(300, 600, true);
artwork.generateMipmaps = false;
artwork.minFilter = T.LinearFilter;
// Keep the editable source at full resolution. Match the upload to the
// projected footprint at low pixel densities instead of generating mipmaps.
function uploadArtwork() {
  const small = (renderer.domElement.height / span) * 600 <= 250;
  const source = small ? reduced.canvas : art.canvas;
  if (artwork.image !== source) {
    artwork.dispose();
    artwork.image = source;
  }
  if (small) {
    reduced.globalCompositeOperation = 'copy';
    reduced.drawImage(art.canvas, 0, 0, 300, 600);
  }
  artwork.needsUpdate = true;
}
const {
  hand,
  contact,
  sweep,
  coating,
  tint,
  lighting: nailLight,
} = manicure(stage, artwork, sun);
function prepareNailLight() {
  if (hand.visible)
    nailLight.prepare(renderer, lighting.texture, stage.rotation.z);
}
let finish: Finish = 'gel';
const nailHints: Record<Finish, string> = {
  gel: tr('選色後在甲面滑動，或按「打底」塗滿'),
  liner: tr('在甲面滑動，用細筆畫出圖案'),
  ribbon: tr('上下調高度，左右調弧度，放開確認'),
  french: tr('上下拖曳調整法式指尖深度，放開確認'),
  pearl: tr('點空白貼珍珠，拖曳移動，滑出取消'),
};
function showNailHint() {
  const hint = el('hint');
  hint.textContent = nailHints[finish];
  hint.removeAttribute('data-used');
}
const options = document.querySelectorAll<HTMLButtonElement>(
  '#finish-tools [data-tool]',
);
function chooseTool(value: Finish) {
  finish = value;
  for (const button of Array.from(options))
    button.setAttribute('aria-pressed', String(button.dataset.tool === finish));
}
options.forEach((button) => {
  button.onclick = () => {
    chooseTool(button.dataset.tool as Finish);
    showNailHint();
  };
});
for (const s of [-1, 1]) {
  const arm = box(tools[0], 24, 635, 22, 10, '#ffc589', s * 38, 310, 0, 0.78);
  arm.rotation.z = -s * 0.09;
}
const squeegee = box(tools[1], 592, 104, 45, 20, '#ffffff', 0, 0, 0, 0, 2);
// Bake the recessed direction marks and grip shadow into the housing.
// All three move together, so the blade needs no extra draw calls.
function bladeHousing() {
  const c = surface(1184, 208);
  c.scale(2, 2);
  const glaze = c.createLinearGradient(0, 0, 0, 104);
  glaze.addColorStop(0, '#b59c90');
  glaze.addColorStop(0.26, '#c9b3aa');
  glaze.addColorStop(0.72, '#bba097');
  glaze.addColorStop(0.86, '#806863');
  glaze.addColorStop(1, '#c6ada1');
  c.fillStyle = glaze;
  c.fillRect(0, 0, 592, 104);
  c.save();
  c.shadowBlur = 24;
  c.shadowOffsetY = 11;
  c.shadowColor = '#532e26b8';
  c.fillStyle = '#68473f';
  c.beginPath();
  c.roundRect(190, 13, 212, 64, 9);
  c.fill();
  c.restore();
  c.lineJoin = c.lineCap = 'round';
  for (const x of [96, 496]) {
    for (const dy of [2, 0]) {
      c.strokeStyle = dy ? '#e2c8b7' : '#9b7e73';
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(x - 48, 28 + dy, 96, 40, 20);
      c.stroke();
      c.lineWidth = 5;
      for (const y of [39, 51]) {
        c.beginPath();
        c.moveTo(x - 11, y + dy);
        c.lineTo(x, y + 6 + dy);
        c.lineTo(x + 11, y + dy);
        c.stroke();
      }
    }
  }
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
squeegee.material.map = bladeHousing();
squeegee.material.roughness = 0.56;
box(tools[1], 574, 22, 24, 10, '#537987', 0, -44, 17, 0, 2);
box(tools[1], 220, 72, 12, 6, '#94614c', 0, 8, 22, 0.32, 2);
const grip = box(tools[1], 210, 65, 26, 13, '#d58763', 0, 9, 30, 0.24, 2);
grip.material.roughness = 0.48;
const ridges = new T.InstancedMesh(
  new RoundedBoxGeometry(8, 37, 8, 1, 4),
  new T.MeshStandardMaterial({ color: '#e59a76', roughness: 0.52 }),
  11,
);
for (let i = 0; i < ridges.count; i++)
  ridges.setMatrixAt(i, new T.Matrix4().makeTranslation((i - 5) * 16, 9, 43));
tools[1].add(ridges);
const brush = box(tools[2], 144, 162, 26, 12, '#cf5650', 0, 76, 0);
const bristles = brush.geometry.attributes.position;
for (let i = 0; i < bristles.count; i++) {
  const x = bristles.getX(i),
    y = bristles.getY(i);
  const root = (y + 81) / 162;
  bristles.setX(i, x * (1 - 0.55 * root));
  bristles.setY(i, y + (1 - root) * 17 * (x / 72) ** 2);
}
brush.geometry.computeVertexNormals();
const strands = surface(256, 128);
strands.fillStyle = 'white';
strands.fillRect(0, 0, 256, 128);
for (let i = 0; i < 100; i++) {
  strands.fillStyle = 'rgba(52,19,18,' + random(0.34) + ')';
  strands.fillRect(random(256), 0, random(3), 128);
}
brush.material.map = new T.CanvasTexture(strands.canvas);
brush.material.map.colorSpace = T.SRGBColorSpace;
const ferrule = box(tools[2], 67, 390, 60, 29, '#ffe9db', 0, 331, 0, 0.4);
function setBrushWidth(radius: number, fine: boolean) {
  // Only the fibers spread under pressure. Keep the ferrule and cap rigid.
  brush.scale.x = radius / 72;
  ferrule.scale.x = fine ? 0.34 : 1;
}
// A lacquered bottle cap with a gold collar and a printed maker's mark.
const cap = box(tools[2], 168, 454, 160, 52, '#ffffff', 0, 615, 0, 0.12);
function capPrint() {
  const c = surface(168, 454);
  const glaze = c.createLinearGradient(0, 0, 168, 0);
  glaze.addColorStop(0, '#6b2438');
  glaze.addColorStop(0.24, '#c4637a');
  glaze.addColorStop(0.34, '#a8445e');
  glaze.addColorStop(1, '#6d2439');
  c.fillStyle = glaze;
  c.fillRect(0, 0, 168, 454);
  c.translate(90, 250);
  c.rotate(-Math.PI / 2);
  c.fillStyle = '#ffe3bf';
  c.font = 'italic 600 40px Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('Peach Studio', 0, 0);
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
cap.material.map = capPrint();
cap.material.roughness = 0.3;
box(tools[2], 174, 40, 166, 18, '#eebd72', 0, 420, 0, 0.85, 3);
const deskBeads: ReturnType<typeof bead>[] = [];
for (let i = 0; i < 44; i++) {
  const side = i % 2 ? 1 : -1,
    x = side * (510 + random(710)),
    y = random(1540) - 770;
  const r = 10 + random(24);
  const color = pick(['#fff5e3', '#fdb595', '#edb569']);
  // Keep loose beads off the rotated sticker sheets.
  const dx = x - side * 750,
    dy = y - side * 315;
  if (
    Math.abs(dx * Math.cos(0.27) - dy * Math.sin(0.27)) < 218 + r &&
    Math.abs(dx * Math.sin(0.27) + dy * Math.cos(0.27)) < 301 + r
  )
    continue;
  deskBeads.push(bead(scene, x, y, -100, r, color, 0.4));
}
const cards: {
  pad: ReturnType<typeof box>;
  side: number;
  print: ReturnType<typeof plane>;
  card: CanvasRenderingContext2D;
  marks: { x: number; y: number; k: number; angle: number }[];
}[] = [];
for (const s of [-1, 1]) {
  const pad = box(scene, 435, 602, 44, 22, '#fff8ed', s * 750, s * 315, -122);
  pad.rotation.z = -0.27;
  const card = surface(435, 602);
  const marks = Array.from({ length: 6 }, (_, i) => ({
    x: 118 + (i % 2) * 200,
    y: 110 + Math.floor(i / 2) * 192,
    k: (s < 0 ? [0, 1, 8, 9, 16, 17] : [2, 3, 4, 5, 6, 7])[i],
    angle: random(0.6) - 0.3,
  }));
  const print = plane(scene, card, 435, 602, -97);
  print.position.set(s * 750, s * 315, -97);
  print.rotation.z = -0.27;
  cards.push({ print, marks, card, pad, side: s });
}
function arrangeCards(width: number, editing: boolean) {
  // Put the seam between columns at the edge so outer stickers stay offscreen.
  const narrow = editing && width < 1600;
  const gap = width / 2 - 340;
  const scale = narrow ? Math.min(1, gap / 220) : 1;
  const x = narrow ? width / 2 : 750;
  for (const b of deskBeads) {
    const side = Math.sign(b.position.x);
    b.visible =
      !narrow ||
      Math.abs(b.position.x - side * x) > 226 * scale + b.scale.x ||
      Math.abs(b.position.y - side * 230) > 307 * scale + b.scale.x;
  }
  for (const { pad, print, side } of cards) {
    for (const mesh of [pad, print]) {
      mesh.scale.set(scale, scale, 1);
      mesh.position.x = side * x;
      mesh.position.y = side * (narrow ? 230 : 315);
      mesh.rotation.z = narrow ? -0.025 : -0.27;
    }
  }
}
function refreshCards(lifted?: number) {
  for (const { card, marks, print } of cards) {
    card.clearRect(0, 0, 435, 602);
    for (const { x, y, k, angle } of marks) {
      card.save();
      if (k === lifted) card.globalAlpha = 0.17;
      card.translate(x, y);
      card.rotate(angle);
      const size = (75 * 512) / spriteRadius;
      card.drawImage(sprite(k), -size / 2, -size / 2, size, size);
      card.restore();
    }
    print.material.map!.needsUpdate = true;
  }
  workbench.invalidate();
  dirty = true;
}
let dirty = true;
let contextLost = false;
let recoveryTimer: number | undefined;
function renderStudio() {
  workbench.render();
  if (display && !contextLost) {
    const frame = renderer.domElement;
    if (canvas.width !== frame.width) canvas.width = frame.width;
    if (canvas.height !== frame.height) canvas.height = frame.height;
    display.drawImage(frame, 0, 0);
  }
  if (!startup.hidden && !contextLost) {
    clearTimeout(recoveryTimer);
    startup.hidden = true;
    document.dispatchEvent(new Event('studio-ready'));
  }
}
renderer.domElement.addEventListener('webglcontextlost', () => {
  contextLost = true;
  cancelGesture();
  retry.hidden = true;
  startupStatus.textContent = tr('正在恢復畫面，請稍候…');
  startup.hidden = false;
  clearTimeout(recoveryTimer);
  recoveryTimer = window.setTimeout(() => {
    startupStatus.textContent =
      tr('畫面仍在恢復中。可以繼續等待，或重新載入。重新載入會清除目前的草稿。');
    retry.hidden = false;
  }, 12000);
  // Release listeners tied to the original context before Three replaces it.
  workbench.release();
  artwork.dispose();
  lighting.dispose();
  nailLight.black.dispose();
  nailLight.white.dispose();
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  lighting = roomLighting();
  scene.environment = lighting.texture;
  prepareNailLight();
  artwork.needsUpdate = true;
  contextLost = false;
  workbench.invalidate();
  dirty = true;
});
let span = 0,
  center = 0.48;
let manual = false,
  finished = false,
  choice = 0,
  total = 0;
const interval = 0.88;
const backdrop = surface(600, 1200);
const names = [
  tr('小熊'),
  tr('兔子'),
  tr('小花'),
  tr('愛心'),
  tr('櫻桃'),
  tr('星星'),
  tr('蝴蝶結'),
  tr('雲朵'),
  tr('小鯨魚'),
  tr('水母'),
  tr('珍珠貝'),
  tr('小丑魚'),
  tr('海龜'),
  tr('螃蟹'),
  tr('救生圈'),
  tr('帆船'),
  tr('冰淇淋'),
  tr('甜甜圈'),
  tr('杯子蛋糕'),
  tr('馬卡龍'),
  tr('巧克力餅乾'),
  tr('珍奶'),
  tr('糖果'),
  tr('草莓'),
  tr('月兔'), tr('環形行星'), tr('小火箭'), tr('流星'), tr('飛碟'), tr('太空人'), tr('外星寶寶'), tr('衛星'),
];
const packs = document.querySelectorAll<HTMLButtonElement>('#packs button');
let pack = 0;
const themes = ['garden', 'ocean', 'sweets', 'space'];
const themeIndex = themes.indexOf(new URLSearchParams(location.search).get('theme') ?? '');
const rotations = (['case', 'film', 'nail'] as const).map(activity =>
  new Rotation(activity, themeIndex < 0 ? undefined : themeIndex));
let nailPlan: ReturnType<typeof nailDesign>;
let polishPlan: ReturnType<typeof nailColors>;
packs.forEach(
  (button, index) =>
    (button.onclick = () => {
      if (pointer !== undefined || collage.moving || pack === index) return;
      pack = index;
      choice = pack * 8;
      controls();
      update();
    }),
);
let style = 0,
  lacquer: CanvasGradient | CanvasPattern;
type Action = {
  paper?: number;
  move?: { source: number; origin: Point; grab: Point };
  coat?: boolean;
  gradient?: number;
  points: StrokePoint[];
  finish: Finish;
  color: string;

  start: number;
  tilt: number;
};
const actions: Action[] = [];
const redoSteps: { action: Action; front: number; tilt: number }[] = [];
let pointer: number | undefined;

let previewLimit = 2;
let playbackPixels = Infinity;
let lastSample = 0;
let sampleMs = 0;
let sampleFrames = 0;
const themeCard = document.getElementById('theme-card')!;
let viewportWidth = innerWidth, viewportHeight = innerHeight;
function resize() {
  viewportWidth = innerWidth;
  viewportHeight = innerHeight;
  sampleMs = sampleFrames = 0;
  lastSample = 0;
  dirty = true;
  workbench.invalidate();
  const landscape = innerHeight <= 510 && innerWidth > innerHeight;
  const top = landscape ? 8 : 86,
    bottom = landscape
      ? 8
      : manual && !finished && mode !== 1
        ? mode === 0
          ? 224
          : 174
        : 112;
  const clean = document.body.classList.contains('clean');
  const cardInset = clean && !themeCard.hidden && !matchMedia('(min-aspect-ratio: 6/5)').matches
    ? innerHeight - themeCard.getBoundingClientRect().top : 0;
  center = clean ? (innerHeight - cardInset) / (2 * innerHeight) : (innerHeight + top - bottom) / (2 * innerHeight);
  const editingCase = !clean && manual && !finished && mode === 0;
  // Leave clearance for the rotated phone, without reserving hidden toolbars.
  span = clean
    ? Math.max(1540 * innerHeight / Math.max(1, innerHeight - cardInset), (innerHeight / innerWidth) * 850)
    : Math.max(
        1730,
        (1380 * innerHeight) / Math.max(180, innerHeight - top - bottom),
        (innerHeight / innerWidth) * (editingCase ? 990 : 850),
      );
  const w = (span * innerWidth) / innerHeight;
  arrangeCards(w, editingCase);
  Object.assign(camera, {
    left: -w / 2,
    right: w / 2,
    top: span * center,
    bottom: -span * (1 - center),
  });
  camera.updateProjectionMatrix();
  // On Windows WebKit use extra pixels for close-up editing, but bound
  // the cost on large windows and return to the playback budget on exit.
  const limit = display && manual
    ? Math.max(previewLimit, Math.min(2, Math.sqrt(1e6 / (innerWidth * innerHeight))))
    : previewLimit;
  const ratio = Math.min(limit, devicePixelRatio,
    manual ? Infinity : Math.sqrt(playbackPixels / (innerWidth * innerHeight)));
  renderer.setPixelRatio(ratio);
  if (display) {
    canvas.style.imageRendering = !manual && ratio === 1 && devicePixelRatio === 2
      ? 'pixelated' : 'auto';
  }
  // CSS follows the mobile viewport immediately, avoiding a stale landscape
  // width feeding back into innerWidth after the phone returns to portrait.
  renderer.setSize(innerWidth, innerHeight, false);
  uploadArtwork();
}
resize();
window.onresize = () => {
  // Pointer samples from different camera projections cannot be joined.
  // Internal quality changes and same-size events keep the gesture intact.
  if (innerWidth !== viewportWidth || innerHeight !== viewportHeight) cancelGesture();
  resize();
};
const buttons = document.querySelectorAll<HTMLButtonElement>(
  'header button:not(#sound)',
);
const foley = new Foley();
const { panel: mixer, begin: beginSound } = setupMixer(foley);
const el = (id: string) => document.getElementById(id)!;
const polish = document.querySelector<HTMLDialogElement>('#polish')!;
el('palette').onclick = () => openPolish(false);
el('gradient').onclick = () => openPolish(true);
function openPolish(gradient: boolean) {
  if (pointer !== undefined) return;
  el('polish-title').textContent = gradient ? tr('選擇漸層打底') : tr('挑選指彩');
  const count = gradient ? 5 : 8;
  const coat = actions.filter((a) => a.coat).at(-1);
  const list = el('polish-colors');
  list.replaceChildren();
  const groups = [tr('果漾'), tr('柔霧'), tr('夜色')];
  if (gradient) groups.push(tr('星旅'));
  groups.forEach((name, group) => {
    const heading = document.createElement('h3');
    heading.textContent = name;
    const row = document.createElement('div');
    row.className = gradient ? 'row bases' : 'row';
    for (let i = group * count; i < (group + 1) * count; i++) {
      const button = document.createElement('button');
      if (gradient) {
        const { shades, label } = bases[i];
        const same = look.version === 4 && look.pack * count + look.palette === i;
        button.textContent = same ? tr('同款') : colorNames[colors.indexOf(shades[0])];
        button.title = label;
        button.setAttribute('aria-label', same ? tr`同款，${label}` : label);
        button.style.setProperty('--polish',
          'linear-gradient(156deg,' + shades[0] + ',' + shades[1] + ' 62%,' + shades[2] + ')');
        button.setAttribute('aria-pressed', String(coat?.gradient === i));
        button.onclick = () => {
          polish.close();
          if (coat?.gradient !== i) applyBase(i);
        };
        row.append(button);
        continue;
      }
      button.textContent = colorNames[i];
      button.style.setProperty('--polish', colors[i]);
      button.setAttribute('aria-pressed', String(choice === i));
      button.onclick = () => {
        choice = i;
        polish.close();
        controls();
      };
      row.append(button);
    }
    list.append(heading, row);
  });
  polish.showModal();
}
let mode = 0,
  selection = 3,
  p = palettes[0],
  time = 0,
  speed = 1,
  paused = false,
  drag = false;
let tilt = 0,
  lastFront = 0,
  remaining = 0,
  sweepPhase = 0;
let duration = 0,
  front = 0;
type Deco = Decal;
let moves: Move[] = [],
  moveIndex = 0,
  // The crooked sticker of the current move has left the case.
  peeled = false;
const pockets = new WeakMap<Decal, Pocket>();
let pieces: Deco[] = [],
  bubbles: Deco[] = [];
function stamp(c: CanvasRenderingContext2D, d: Deco) {
  sticker(c, d.x, d.y, d.r, d.a, d.k, p);
}
function opaqueSticker(kind: number, x: number, y: number) {
  return sprite(kind).getContext('2d')!.getImageData(x, y, 1, 1).data[3] >= 128;
}
let collage = new Collage(opaqueSticker);
const spriteCache = new Map<number, HTMLCanvasElement>();
function sprite(kind: number) {
  let image = spriteCache.get(kind);
  if (!image) {
    const c = surface(512, 512);
    sticker(c, 256, 256, spriteRadius, 0, kind, p);
    image = c.canvas;
    spriteCache.set(kind, image);
  }
  return image;
}
// Moving the sticker makes a new layer, so pressing it down again lets the air out.
function drawPocket(c: CanvasRenderingContext2D, { x, y, r }: Pocket, size: number) {
  c.translate(x * size, y * size);
  c.scale(size * r, size * r * 0.8);
  const shade = c.createRadialGradient(-0.3, -0.35, 0.05, 0, 0, 1);
  shade.addColorStop(0, '#ffffffb0');
  shade.addColorStop(0.45, '#ffffff30');
  shade.addColorStop(0.8, '#50304026');
  shade.addColorStop(1, '#50304000');
  c.fillStyle = shade;
  c.beginPath();
  c.arc(0, 0, 1, 0, Math.PI * 2);
  c.fill();
}
function drawCase(c: CanvasRenderingContext2D, start = 0) {
  for (let i = start; i < collage.layers.length; i++) {
    const d = collage.layers[i];
    if (collage.moving && d === collage.current) continue;
    const size = (d.r * 512) / spriteRadius;
    c.save();
    c.translate(d.x, d.y);
    c.rotate(d.a);
    c.drawImage(sprite(d.k), -size / 2, -size / 2, size, size);
    const air = pockets.get(d);
    if (air) drawPocket(c, air, d.r);
    c.restore();
  }
  const d = collage.current;
  if (
    !finished &&
    !collage.moving &&
    d &&
    !document.body.classList.contains('clean')
  ) {
    c.save();
    c.strokeStyle = '#96384a';
    c.lineWidth = 4;
    c.setLineDash([11, 9]);
    c.beginPath();
    c.arc(d.x, d.y, selectionRadius(d), 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
}
const edits = document.querySelectorAll<HTMLButtonElement>('[data-edit]');
const layers = document.querySelector<HTMLDialogElement>('#layers')!;
const layerList = el('layer-list');
const layerTip = el('layer-tip');
const layerHelp = layerTip.textContent;
const reorder = el('reorder');
el('choose-layer').onclick = () => {
  if (pointer !== undefined || pickup || !collage.layers.length) return;
  const groups = new Map<number, typeof collage.layers>();
  for (const layer of collage.layers) {
    const group = groups.get(layer.k);
    if (group) group.push(layer);
    else groups.set(layer.k, [layer]);
  }
  const help = groups.size < collage.layers.length
    ? tr('紅點標出這張的位置，灰點是其他同款。選好後從虛線圈內拖曳。')
    : layerHelp;
  let sorting = false;
  let source = -1;
  const showSelection = (index: number) => {
    Array.from(layerList.children).forEach((button, i) =>
      button.setAttribute('aria-pressed', String(collage.layers.length - 1 - i === index)),
    );
  };
  function setSorting(active: boolean) {
    sorting = active;
    source = -1;
    reorder.setAttribute('aria-pressed', String(active));
    reorder.textContent = active ? tr('返回選取') : tr('調整順序');
    el('layers-title').textContent = active ? tr('調整順序') : tr('選一張貼紙');
    layerTip.textContent = active ? tr('先點想移動的貼紙，再點目標層。') : help;
    showSelection(active ? -1 : collage.selected);
  }
  reorder.hidden = collage.layers.length < 2;
  reorder.onclick = () => setSorting(!sorting);
  layerList.replaceChildren();
  const maps = new Map<number, HTMLCanvasElement>();
  for (const [kind, copies] of groups) {
    if (copies.length < 2) continue;
    const map = surface(88, 88);
    map.beginPath();
    map.roundRect(52, 12, 34, 64, 7);
    map.fillStyle = '#fffaf4';
    map.fill();
    map.lineWidth = 2;
    map.strokeStyle = '#a87566';
    map.stroke();
    for (const copy of copies) {
      dot(map, 54 + copy.x / 20, 14 + copy.y / 20, 3, '#c4aaa0');
    }
    maps.set(kind, map.canvas);
  }
  for (let i = collage.layers.length - 1; i >= 0; i--) {
    const item = collage.layers[i];
    const button = document.createElement('button');
    const icon = surface(88, 88);
    const map = maps.get(item.k);
    const repeated = !!map;
    if (map) {
      icon.drawImage(map, 0, 0);
      const x = 54 + item.x / 20, y = 14 + item.y / 20;
      dot(icon, x, y, 7, '#fffaf4');
      dot(icon, x, y, 5, '#9a2647');
    }
    icon.translate(repeated ? 26 : 44, 44);
    if (repeated) icon.scale(0.63, 0.63);
    icon.rotate(item.a);
    icon.drawImage(sprite(item.k), -44, -44, 88, 88);
    button.append(icon.canvas, String(i + 1));
    const row = item.y < 400 ? 0 : item.y < 800 ? 1 : 2;
    const column = item.x < 200 ? 0 : item.x < 400 ? 1 : 2;
    const location = [
      [tr('左上'), tr('上方'), tr('右上')],
      [tr('左側'), tr('中央'), tr('右側')],
      [tr('左下'), tr('下方'), tr('右下')],
    ][row][column];
    button.dataset.location = location;
    const position = repeated
      ? tr`，距左 ${Math.round(item.x / 6)}%，距頂 ${Math.round(item.y / 12)}%`
      : '';
    button.setAttribute('aria-label', tr`第 ${i + 1} 層，${names[item.k]}，${location}${position}`);
    button.onclick = () => {
      if (sorting && source < 0) {
        source = i;
        showSelection(i);
        layerTip.textContent = tr`第 ${i + 1} 層的${names[item.k]}要移到第幾層？`;
        return;
      }
      if (sorting) collage.moveLayer(source, i);
      else collage.pickLayer(i);
      layers.close();
      update();
    };
    layerList.append(button);
  }
  setSorting(false);
  layers.showModal();
  layerList.scrollTop = 0;
  layerList.querySelector('[aria-pressed=true]')?.scrollIntoView({block: 'nearest'});
};
layers.onclose = () => {
  if (!layers.open) layerList.replaceChildren();
};
edits.forEach(
  (button) =>
    (button.onclick = () => {
      collage.edit(button.dataset.edit as Edit);
      update();
    }),
);
el('redo').onclick = () => {
  if (pointer !== undefined) return;
  if (mode === 0) {
    collage.redo();
    update();
    return;
  }
  const step = redoSteps.pop();
  if (!step) return;
  actions.push(step.action);
  front = step.front;
  tilt = step.tilt;
  sealing = mode === 1 && front >= sealFrom;
  replay();
};
let specks: { x: number; y: number; r: number }[] = [];
function background() {
  base.clearRect(0, 0, 600, 1200);
  if (mode === 1 && look.pack === 3) return twilight(base, p, specks);
  const g = base.createLinearGradient(0, 0, 520, 1150);
  g.addColorStop(0, mode === 2 ? '#f9d7c9' : p[4]);
  g.addColorStop(1, mode === 2 ? '#d99990' : p[0]);
  base.fillStyle = g;
  base.fillRect(0, 0, 600, 1200);
  for (const { x, y, r } of specks) dot(base, x, y, r, '#fff9');
}
el('theme').onclick = () => {
  collage.recolor((collage.theme + 1) % palettes.length);
  update();
};
let look: Look;
let repeat = readLook(location.hash);
let originalPaper = 0;
let paper = 0;
let drawPaper: (layout: number) => void;
el('paper').onclick = () => {
  if (mode !== 1 || !manual || finished || pointer !== undefined) return;
  actions.push({
    paper: (paper + 1) % 4, start: front, tilt,
    points: [], finish, color: '',
  });
  redoSteps.length = 0;
  replay();
};
function reset(recipe?: Look, initialPaper?: number) {
  settle();
  elapsed = 0;
  for (const star of stars) star.visible = false;
  endPickup();
  look = recipe ?? {
    version: mode === 2 ? 4 : mode === 1 ? 5 : 6,
    mode,
    ...rotations[mode].choose(
      palettes.indexOf(p), Math.random,
      selection === 3 && look
        ? pastLooks.at(-1) === look ? pastLooks.map(item => item.pack) : [look.pack]
        : undefined,
    ),
    seed: Math.floor(Math.random() * 4294967296),
  };
  const random = lookRandom(look.seed);
  if (mode !== 1) rotations[mode].remember(look);
  if (mode === 2) nailPlan = nailDesign(look);
  collage = new Collage(opaqueSticker);
  spriteCache.clear();
  carried = undefined;

  effects.clear();
  landing = undefined;
  sealing = importedWork = false;
  liner.clear();
  demoPeeled = false;
  peelSpeed = 1;
  celebrated = false;
  time = front = lastFront = tilt = remaining = 0;
  sweepPhase = random(Math.PI * 2);
  pointer = undefined;
  actions.length = 0;
  redoSteps.length = 0;
  finished = false;
  choice = 0;
  chooseTool('gel');
  setBrushWidth(72, false);
  tools[2].rotation.z = 0;
  applied = 0;
  inheritedNail = undefined;
  frenchEdge = undefined;
  coating.x = -1;
  gilded = false;
  drag = false;
  p = palettes[look.palette];
  if (mode === 0 || !cardsInitialized) {
    refreshCards();
    cardsInitialized = true;
  }
  frame.material.color.set(mode === 1 ? '#393548' : p[1]);
  brush.material.color.set(p[1]);
  stage.rotation.z = (random(1) - 0.5) * 0.22;
  phone.visible = mode !== 2;
  sheet.visible = mode === 0;
  film.show(mode === 1);
  hand.visible = mode === 2;
  if (!contextLost) prepareNailLight();
  lenses.visible = mode === 0;
  tools.forEach((t) => (t.visible = false));
  collage.theme = palettes.indexOf(p);
  specks = Array.from({ length: 200 }, () => ({
    x: random(600),
    y: random(1200),
    r: random(5),
  }));
  background();
  if (mode === 2) naturalNail(base);
  style = look.style;
  pack = look.pack;
  const offset = pack * 8;
  if (mode === 0) choice = offset;
  const slots = layout(style);
  const deck = stickerDeck(pack, slots.length, random);
  pieces = slots.map(({ x, y, r }, i) => ({
    x: x + random(18) - 9,
    y: y + random(22) - 11,
    r: r * (0.94 + random(0.11)),
    k: deck[i],
    a: random(0.76) - 0.38,
  }));
  if (look.layers) pieces = look.layers.slice();
  else if (mode === 0 && look.version === 2) pieces = spaceStickers(pieces);
  moves = [];
  moveIndex = 0;
  peeled = false;
  if (mode === 0) {
    if (look.version === 6 && !look.layers) {
      const plan = handmadeCase(style, pack, random);
      pieces = plan.layers;
      moves = plan.moves;
      for (const [d, air] of plan.pockets) pockets.set(d, air);
    } else moves = steadyMoves(pieces, interval);
  }
  polishPlan = nailColors(look, p);
  const { shades } = polishPlan;
  if (mode === 2) brush.material.color.set(shades[0]);
  lacquer = gradientFill(shades, mode === 2 && pack === 3);
  if (mode === 2 && !manual) {
    tint(shades, lacquer instanceof CanvasPattern ? lacquer : undefined);
    art.drawImage(base.canvas, 0, 0);
  }
  bubbles = [];
  for (let i = 0; i < bubbleCount * 5 && bubbles.length < bubbleCount; i++) {
    const x = 45 + random(510),
      y = 80 + random(1050),
      r = 6 + random(26);
    if (
      mode === 1 &&
      bubbles.some((b) => Math.hypot(b.x - x, b.y - y) < b.r + r + 10)
    )
      continue;
    bubbles.push({ x, y, r, a: random(6), k: 0 });
  }
  if (mode === 1) {
    // Freeze the original drawing stream after bubble placement. A wallpaper
    // change must not re-roll the camera, tool angle or remaining pockets.
    const samples: number[] = [];
    originalPaper = initialPaper ?? look.paper ?? (look.version === 5 ? style : 3);
    rotations[mode].remember({ ...look, paper: originalPaper });
    drawPaper = (layout) => {
      paper = layout;
      let cursor = 0;
      const draw = (n: number) => (samples[cursor++] ??= random(1)) * n;
      background();
      if (layout !== 3) {
        wallpaper(base, layout, p, deck, draw, (item) => stamp(base, item));
      } else {
        stamp(base, { x: 300, y: 575, k: deck[0], r: 209, a: -0.1 });
        for (let i = 0; i < 8; i++)
          stamp(base, {
            x: 85 + (i % 4) * 143,
            y: i < 4 ? 215 : 958,
            k: offset + i,
            r: 51,
            a: draw(0.6) - 0.3,
          });
      }
      base.fillStyle = '#191721';
      base.beginPath();
      base.roundRect(208, 25, 184, 46, 23);
      base.fill();
      art.clearRect(0, 0, 600, 1200);
      art.save();
      art.beginPath();
      art.roundRect(0, 0, 600, 1200, 56);
      art.clip();
      art.drawImage(base.canvas, 0, 0);
      art.restore();
      uploadArtwork();
      workbench.invalidate();
    };
    drawPaper(originalPaper);
  }
  total = pieces.length;
  backdrop.drawImage(base.canvas, 0, 0);
  const lastMove = moves.at(-1);
  duration = [lastMove ? lastMove.start + lastMove.length : 0, 7, 10.5][mode];
  el('hint').textContent = [
    tr('點手機殼，貼上貼紙'),
    tr('在手機上往下滑'),
    tr('在指甲上滑動上色'),
  ][mode];

  controls();
  if (repeat && !manual)
    el('hint').textContent = look.layers
      ? tr('朋友的手機殼 · 點「接著改」試試')
      : tr('同款重播 · 點「自己玩」開始');
}
function controls() {
  el('paper').hidden = mode !== 1 || !manual || finished;
  el('share-case').hidden = false;
  el('color-card').hidden = mode !== 2;
  el('make').textContent = look.layers ? tr('接著改') : tr('自己玩');
  el('keep').hidden = manual;
  el('recent').hidden = manual || !recentWork;
  el('revise').hidden = !finished;
  el('process').hidden = !finished || mode !== 2 || !actions.length;
  el('revise').textContent = mode === 1 ? tr('重貼同款') : tr('繼續修改');
  if (mode === 1) el('again').textContent = tr('換新款');
  else el('again').textContent = tr('再玩一次');
  el('packs').hidden = mode !== 0 || !manual || finished;
  packs.forEach((button, i) =>
    button.setAttribute('aria-pressed', String(pack === i)),
  );
  const reference = references[mode];
  el('compare').textContent = reference ? tr('看 A/B') : tr('留作 A');
  el('finish').textContent = reference
    ? reference.side === 'A'
      ? tr('完成 B')
      : tr('完成 A')
    : tr('完成');
  el('compare').title = reference
    ? tr('並排展示 A 和 B')
    : tr('暫存這件作品，再修改一款來比較');
  el('case-tools').hidden = mode !== 0 || !manual || finished;
  el('finish-tools').hidden = mode !== 2 || !manual || finished;
  el('auto').hidden = manual;
  el('edit').hidden = !manual || finished;
  el('result').hidden = !finished;
  const tray = el('tray');
  tray.replaceChildren();
  if (finished)
    el('hint').textContent = [
      tr('專屬手機殼完成！'),
      liner.active ? tr('捏住橘色標籤，往左下撕開保護膜') : tr('氣泡清空，貼膜完成！'),
      tr('指彩完成！'),
    ][mode];
  else if (manual) {
    el('hint').textContent = [
      tr('從兩側或素材列拖貼紙到手機殼'),
      tr('在手機上向下滑，慢慢推出氣泡'),
      nailHints[finish],
    ][mode];
    if (mode === 2) el('hint').toggleAttribute('data-used', actions.length > 0);
    if (mode !== 1)
      for (let i = 0; i < 8; i++) {
        const swatch = surface(100, 100),
          button = document.createElement('button');
        const kind = (mode === 0 ? pack : Math.floor(choice / 8)) * 8 + i;
        if (mode === 0) sticker(swatch, 50, 50, 35, 0, kind, p);
        else dot(swatch, 50, 50, 39, colors[kind]);
        button.setAttribute(
          'aria-label',
          mode === 0 ? names[kind] : colorNames[kind],
        );
        button.setAttribute('aria-pressed', String(choice === kind));
        button.append(swatch.canvas);
        button.onclick = () => {
          choice = kind;
          for (const child of Array.from(tray.children))
            child.setAttribute('aria-pressed', String(child === button));
        };
        if (mode === 0) bindSticker(button, kind);
        tray.append(button);
      }
  }
  resize();
  guests.refresh();
}
let pickup:
  | {
      id: number;
      k: number;
      x: number;
      y: number;
      a: number;
      fromDesk: boolean;
      ghost?: HTMLCanvasElement;
    }
  | undefined;
function startPickup(e: PointerEvent, k: number, target: HTMLElement) {
  pickup = {
    id: e.pointerId,
    k,
    x: e.clientX,
    y: e.clientY,
    a: random(0.5) - 0.25,
    fromDesk: target === canvas,
  };
  target.setPointerCapture(e.pointerId);
}
function draggedSticker(e: PointerEvent, start: { x: number; y: number }) {
  return Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7;
}
function endPickup() {
  if (pickup?.fromDesk && pickup.ghost) refreshCards();
  pickup?.ghost?.remove();
  pickup = undefined;
}
function bindSticker(button: HTMLButtonElement, k: number) {
  button.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary || pointer !== undefined || pickup)
      return;
    button.click();
    startPickup(e, k, button);
  };
}
window.addEventListener('pointermove', (e) => {
  if (!pickup || pickup.id !== e.pointerId) return;
  if (!pickup.ghost && draggedSticker(e, pickup)) {
    pickup.ghost = sprite(pickup.k);
    if (pickup.fromDesk) refreshCards(pickup.k);
    pickup.ghost.id = 'preview';
    document.body.append(pickup.ghost);
  }
  if (pickup.ghost) {
    const pt = local(e);
    const valid = onSurface(0, pt);
    const scale = innerHeight / span;
    const spot = fit({ ...pt, k: pickup.k, r: 76, a: pickup.a });
    const world = stage.localToWorld(
      new T.Vector3(spot.x - 300, 600 - spot.y, 0),
    );
    Object.assign(pickup.ghost.style, {
      left: (valid ? innerWidth / 2 + world.x * scale : e.clientX) + 'px',
      top: (valid ? innerHeight * center - world.y * scale : e.clientY) + 'px',
      width: ((76 * 512) / spriteRadius) * scale + 'px',
      opacity: valid ? '1' : '.66',
      transform:
        'translate(-50%,-50%) rotate(' + (pickup.a - stage.rotation.z) + 'rad)',
    });
  }
});
window.addEventListener('lostpointercapture', (e) => {
  if (pickup?.id === e.pointerId) endPickup();
});
window.addEventListener('pointerup', (e) => {
  if (!pickup || pickup.id !== e.pointerId) return;
  const { k, a } = pickup;
  // A fast flick may deliver the destination only on pointerup.
  const dragged = pickup.ghost || draggedSticker(e, pickup);
  endPickup();
  if (!dragged) return;
  const pt = local(e);
  if (
    !onSurface(0, pt) ||
    mode !== 0 ||
    finished ||
    !manual ||
    pointer !== undefined
  )
    return;
  collage.begin(pt, { ...pt, k, r: 76, a }, true);
  collage.end();
  land();
});
const airborne = surface(512, 512);
const flying = plane(stage, airborne, 1, 1, 116);
const pearlArt = surface(112, 112);
const loosePearl = plane(stage, pearlArt, 112, 112, 116);
loosePearl.layers.set(1);
let loosePoint: Point | undefined;
function showPearl(color: string, scale: number) {
  if (loosePearl.userData.tint !== color) {
    const center = { x: 56, y: 56 };
    pearlArt.clearRect(0, 0, 112, 112);
    decorate(pearlArt, center, center, color, 'pearl');
    loosePearl.material.map!.needsUpdate = true;
    loosePearl.userData.tint = color;
  }
  loosePearl.visible = true;
  loosePearl.scale.setScalar(scale);
}
// Restore the pre-gesture artwork on each move without replaying every stroke.
let shapeUnderlay: CanvasRenderingContext2D | undefined;
function isShape(tool?: Finish) {
  return tool === 'french' || tool === 'ribbon';
}
function previewShape(point: Point) {
  const action = actions.at(-1)!;
  base.drawImage(shapeUnderlay!.canvas, 0, 0);
  action.points = onSurface(2, point) ? [point] : [];
  if (action.points.length)
    decorate(base, point, point, action.color, action.finish);
  update();
}
// Manual pearls use their history index. Demonstration pearls precede
// the editable history, so use -1, -2, ... for their original slots.
function displacedPearls(history = actions) {
  const removed = new Set<number>();
  for (const action of history) if (action.move) removed.add(action.move.source);
  return removed;
}
function pickPearl(grab: Point, action: Action) {
  const removed = displacedPearls();
  let distance = 41;
  function test(source: number, origin: Point, color: string) {
    if (removed.has(source)) return;
    const d = Math.hypot(grab.x - origin.x, grab.y - origin.y);
    if (d >= distance) return;
    distance = d;
    action.move = { source, origin, grab };
    action.color = color;
  }
  for (let i = actions.length - 2; i >= 0; i--) {
    const a = actions[i];
    if (a.finish === 'pearl' && !a.coat && a.points.length)
      test(i, a.points[0], a.color);
  }
  if (style === 1 && inheritedNail)
    for (let i = 0; i < inheritedNail.placed; i++)
      test(-1 - i, nailPlan.pearls[i], polishPlan.pearl);
  if (action.move) replay();
}
function previewPearl(point: Point) {
  const action = actions.at(-1)!;
  const move = action.move;
  const spot = move && onSurface(2, point)
    ? pearlPosition({
        x: move.origin.x + point.x - move.grab.x,
        y: move.origin.y + point.y - move.grab.y,
      })
    : pearlPosition(point);
  action.points = spot ? [spot] : [];
  loosePearl.visible = !!spot;
  if (spot) {
    showPearl(action.color, 1);
    loosePearl.position.set(spot.x - 300, 600 - spot.y, 116);
  }
  dirty = true;
}
function setOrnament(point: Point) {
  if (style === 1) decorate(base, point, point, polishPlan.pearl, 'pearl');
  else stamp(base, { ...pieces[0], ...point, r: 105 });
}
let carried: Decal | undefined;
function carry(d: Decal, lift: number) {
  flying.visible = true;
  flying.position.set(d.x - 300 + lift * 360, 600 - d.y + lift * 350, 116);
  flying.rotation.z = -d.a;
  flying.scale.setScalar(((d.r * 512) / spriteRadius) * (1 + 0.25 * lift));
  if (carried?.k !== d.k) {
    airborne.clearRect(0, 0, 512, 512);
    airborne.drawImage(sprite(d.k), 0, 0);
    flying.material.map!.needsUpdate = true;
  }
  carried = d;
}
const coatingTime = 8;
let gilded = false;
// Somebody else's strokes must not count towards this player's request.
let importedWork = false;
// Stickers the demonstration placed before the player stepped in. Editing one
// replaces its record, which makes it the player's own.
const demoLayers = new WeakSet<Decal>();
let frenchEdge: number | undefined;
let inheritedNail: { edge?: number; placed: number; glitter: boolean; time: number } | undefined;
function paintFrenchEdge(x: number, previous?: number) {
  const { reverse, depth } = nailPlan;
  const point = { x: 300, y: depth };
  base.save();
  base.beginPath();
  const start = previous ?? (reverse ? 600 : 0);
  base.rect(start, 0, x - start, 1200);
  base.clip();
  if (style === 3) {
    drawRibbon(base, depth + 225, reverse ? -1 : 1, polishPlan.french);
  } else decorate(base, point, point, polishPlan.french, 'french');
  base.restore();
}
function paintGlitter() {
  for (const b of bubbles) dot(base, b.x, b.y, b.r * 0.18, '#ffedba');
}
function restoreNailDetails(removed: Set<number>) {
  if (!inheritedNail) return;
  const { edge, placed, glitter } = inheritedNail;
  if (edge !== undefined) paintFrenchEdge(edge);
  for (let i = 0; i < placed; i++)
    if (!removed.has(-1 - i))
      setOrnament(style === 1 ? nailPlan.pearls[i] : nailPlan.charm);
  if (glitter) paintGlitter();
}
function bakeCoating() {
  if (coating.x < 0) return;
  for (let pass = 0; pass < coating.x; pass++) coverColumn(pass, 130);
  coverColumn(coating.x, coating.y);
  coating.x = -1;
}
function coverColumn(pass: number, y: number) {
  // Match the uneven brush edge drawn by the live shader in manicure.ts.
  const wave = (v: number) => 5 * Math.sin(v / 124 + pass * 1.7) + 1.6 * Math.sin(v / 57 + pass * 4.1);
  const x = 64 + pass * 118;
  base.fillStyle = lacquer;
  base.beginPath();
  for (const side of [-1, 1])
    for (let i = 0; i <= 1165 - y; i += 5) {
      const v = side < 0 ? 1140 - i : y - 25 + i;
      const corner = Math.max(0, y + 11 - v);
      const inset = 36 - Math.sqrt(Math.max(0, 36 ** 2 - corner ** 2));
      base.lineTo(x + side * (74 + wave(v) - inset), v);
    }
  base.fill();
}
function autoNail(t: number) {
  const brushTool = tools[2],
    tweezers = tools[0];
  tweezers.visible = false;
  if (t < coatingTime) {
    const pass = Math.floor(t / 1.6);
    const phase = t / 1.6 - pass;
    const progress = Math.min(phase / 0.8, 1);
    const ease = progress * progress * (3 - 2 * progress);
    const lift = Math.max(0, (phase - 0.8) * 5);
    const x = 64 + pass * 118,
      y = 1070 - ease * 940;
    if (phase < 0.8) foley.rub(10, true);
    coating.set(pass, y);
    brushTool.rotation.z = Math.PI - 0.24;
    brushTool.position.set(
      x - 300 + 118 * lift,
      600 - y - 940 * lift,
      148 + 100 * Math.sin(lift * Math.PI),
    );
    return;
  }
  if (coating.x >= 0) {
    coating.set(4, 130);
    bakeCoating();
  }
  brushTool.visible = false;
  const progress = Math.min(1, (t - coatingTime) / (duration - coatingTime));
  if (style === 0 || style === 3) {
    const { reverse, depth } = nailPlan;
    const x = (reverse ? 1 - progress : progress) * 690 - 45;
    const edge = style === 3 ? Math.round(x) : x;
    paintFrenchEdge(edge, style === 3 ? frenchEdge : undefined);
    frenchEdge = edge;
    brushTool.visible = progress < 1;
    brushTool.rotation.z = reverse ? 0.38 : -0.38;
    setBrushWidth(24, true);
    brush.material.color.set(polishPlan.french);
    brushTool.position.set(
      x - 300,
      style === 3 ? 600 - ribbonY(x, depth + 225, reverse ? -1 : 1) : 600 - depth - 175 * ((x - 300) / 300) ** 2,
      142,
    );
    if (progress < 1) foley.rub(5, true);
  } else {
    const count = style === 1 ? nailPlan.pearls.length : 1;
    const placed = Math.floor(progress * count);
    const lift = (1 - (progress * count - placed)) ** 3;
    for (let i = 0; i <= Math.min(placed, count - 1); i++) {
      const point = style === 1 ? nailPlan.pearls[i] : nailPlan.charm;
      if (i === placed) {
        loosePoint = point;
        tweezers.visible = true;
        tweezers.rotation.z = -0.66;
        tweezers.position.set(
          point.x - 300 + lift * 295,
          600 - point.y + lift * 370,
          160,
        );
        if (style === 1) showPearl(polishPlan.pearl, 1 + 0.25 * lift);
        else carry({ ...pieces[0], ...point, r: 105 }, lift);
        const ornament = style === 1 ? loosePearl : flying;
        ornament.position.set(tweezers.position.x, tweezers.position.y, 116);
      } else if (i >= applied) {
        if (style === 1 && i === 0) backdrop.drawImage(base.canvas, 0, 0);
        setOrnament(point);
        foley.tap(false);
        applied++;
      }
    }
  }
}
let applied = 0;
function update(preview?: { action: Action; frame: ReturnType<typeof strokeFrame> }) {
  syncLeaveWarning();
  guests.refresh();
  dirty = true;
  if (mode === 0 && p !== palettes[collage.theme]) {
    p = palettes[collage.theme];
    frame.material.color.set(p[1]);
    spriteCache.clear();
    refreshCards();
    carried = undefined;
    background();
    controls();
  }
  landing = undefined;
  loosePoint = undefined;
  loosePearl.visible = flying.visible = false;
  if (manual) {
    (el('undo') as HTMLButtonElement).disabled =
      mode === 0 ? !collage.canUndo : !actions.length;
    if (mode === 0) {
      const selected = collage.current;
      const show = collage.layers.length > 0;
      el('case-tools').hidden = finished || !show;
      el('hint').textContent = finished
        ? tr('專屬手機殼完成！')
        : tr('從兩側或素材列拖貼紙到手機殼');
      edits.forEach(
        (b) =>
          (b.disabled =
            !selected ||
            collage.moving ||
            (b.dataset.edit === 'raise' &&
              collage.selected === collage.layers.length - 1) ||
            (b.dataset.edit === 'smaller' && selected.r <= 40) ||
            (b.dataset.edit === 'larger' && selected.r >= 190)),
      );
    }
    (el('redo') as HTMLButtonElement).disabled =
      pointer !== undefined ||
      (mode === 0 ? !collage.canRedo || collage.moving : !redoSteps.length);
    (el('finish') as HTMLButtonElement).disabled =
      mode === 0
        ? !collage.layers.length || collage.moving
        : mode === 1
          ? front < 1250
          : !actions.length && !inheritedNail;
  }
  const t = Math.min(time, duration),
    tool = tools[mode];
  tool.visible = !finished && (manual ? mode === 1 || drag : time < duration);
  if (manual && mode === 2 && ['pearl', 'french', 'ribbon'].includes(finish))
    tool.visible = false;
  let nailChanged = true;
  let firstNewLayer = 0;
  let move: Move | undefined, held: Pose | undefined, caseChanged = false;
  if (mode === 0) {
    if (!manual) {
      // Appending keeps the previous die cuts on the artwork canvas. Peeling
      // one off, like manual editing, has to redraw what was underneath.
      firstNewLayer = collage.layers.length;
      const peel = () => {
        collage.layers.pop();
        peeled = caseChanged = true;
        firstNewLayer = 0;
      };
      while ((move = moves[moveIndex]) && t >= move.start + move.length - 1e-8) {
        if (move.from && !peeled) peel();
        const placed = move.d;
        collage.layers.push(placed);
        effects.press(placed.x - 300, 600 - placed.y, placed.r, p[2]);
        foley.tap(false);
        peeled = false;
        caseChanged = true;
        moveIndex++;
      }
      if (move) {
        const f = Math.max(0, (t - move.start) / move.length);
        if (move.from && !peeled && f >= peelAt) peel();
        held = pose(move, f);
        if (move.from && f > peelAt && f < 0.46) foley.peel((f - peelAt) / 0.16);
        tool.position.set(held.x - 300 + held.lift * 360, 600 - held.y + held.lift * 350, 130);
        tool.rotation.z = -0.66;
      }
    }
  } else if (mode === 1) {
    if (!manual) {
      const target = 1250 * (t / duration) ** 1.2;
      tilt = bladeTilt(
        tilt,
        front,
        target,
        300 + 193 * Math.sin(sweepPhase + t * 1.6),
      );
      front = target;
    }
    foley.rub(front - lastFront, false);
    tool.rotation.z = -Math.atan(tilt / 300);
    tool.position.set(0, 650 - front, 58);
    const visible = film.push(bubbles, front, tilt, (x, y, r) => {
      if (front > lastFront) effects.splash(x, y, r);
    });
    if (manual && !finished) {
      const cue = front >= sealFrom ? tr('放開就會自動貼好')
        : visible ? tr`往下滑，還有 ${visible} 顆氣泡`
        : tr('氣泡清空，再往下滑一點');
      const hint = el('hint');
      const label = `${cue} · ${Math.floor(front / 12.5)}%`;
      if (hint.textContent !== label) hint.textContent = label;
    }
    if (visible < remaining && front > lastFront) {
      foley.tap(true, 1 - visible / bubbleCount);
      if (manual) buzz(6);
    }
    remaining = visible;
    lastFront = front;
    return;
  } else {
    if (!manual) {
      const wasCoating = coating.x >= 0,
        previousApplied = applied;
      autoNail(t);
      nailChanged =
        wasCoating ||
        style === 0 || style === 3 ||
        applied !== previousApplied ||
        t >= duration;
      if (t >= duration && !gilded) {
        paintGlitter();
        gilded = true;
      }
    }
  }
  if (mode === 0 && collage.moving) {
    carry(collage.current, 0);
    flying.scale.multiplyScalar(1.08);
  } else if (held && move) {
    const drawn = !!carried && !caseChanged;
    if (held.held) {
      carry(held, held.lift);
      // Lean on the sticker for a moment before letting go.
      flying.scale.multiplyScalar(held.size);
    }
    if (drawn) {
      // Prepare the next sprite between landings, away from the texture
      // upload and desk redraw on the handoff frame.
      const following = moves[moveIndex + 1];
      if (following && held.lift < 0.125) sprite(following.d.k);
      return;
    }
  }
  if (mode === 2) {
    const brushTool = tools[2];
    if (preview) {
      const { tip, lift } = preview.frame;
      const { points, color, finish } = preview.action;
      const fine = finish === 'liner';
      const up = points.at(-1)!.y < points[0].y;
      brushTool.visible = true;
      brushTool.rotation.z = up ? Math.PI - 0.29 : -0.29;
      brushTool.position.set(tip.x - 300 + 920 * lift ** 2, 600 - tip.y, 148 + 120 * lift);
      brush.material.color.set(color);
      setBrushWidth(brushRadius(fine, tip.pressure), fine);
    }
    const { x, y, z } = brushTool.position;
    const load = brushTool.visible
      ? Math.max(0, 1 - Math.max(0, z - 148) / 72)
      : 0;
    contact.set(x, y, load * 72 * brush.scale.x, brushTool.rotation.z);
    sweep.value = (load * x) / 940;
    if (coating.x >= 0 || !nailChanged) return;
  }
  // Composite before clipping. Reapplying the antialiased corner mask to
  // partial layers can accumulate opacity along the edge of the phone.
  if (mode === 0) {
    if (!firstNewLayer) backdrop.drawImage(base.canvas, 0, 0);
    drawCase(backdrop, firstNewLayer);
  }
  art.clearRect(0, 0, 600, 1200);
  art.save();
  art.beginPath();
  art.roundRect(0, 0, 600, 1200, 56);
  art.clip();
  art.drawImage(mode === 0 ? backdrop.canvas : base.canvas, 0, 0);
  if (preview && preview.frame.count && preview.frame.count < preview.action.points.length) {
    const { from, tip } = preview.frame;
    decorate(art, from, tip, preview.action.color, preview.action.finish);
  }
  art.restore();
  uploadArtwork();
}

// Render glints in front of the curved nail and glass without re-uploading the artwork.
const glint = surface(128, 128);
const glow = glint.createRadialGradient(64, 64, 0, 64, 64, 64);
glow.addColorStop(0, '#fff');
glow.addColorStop(0.3, '#fff9');
glow.addColorStop(1, '#fff0');
glint.fillStyle = glow;
glint.fillRect(0, 0, 128, 128);
glint.fillStyle = '#fff';
glint.fill(
  new Path2D('M64 0 Q69 58 120 64 Q69 69 64 128 Q59 69 8 64 Q59 58 64 0'),
);
const stars = Array.from({ length: 7 }, () =>
  plane(stage, glint, 138, 138, 210),
);
for (const object of [...tools, flying, ...stars]) {
  object.traverse((child) => child.layers.set(1));
}
// Pixel comparisons in scripts/ set peachStill to skip decorative particles.
const calm = () => reduceMotion.matches || 'peachStill' in window;
const effects = new Effects(stage, calm);
function buzz(pattern: number | number[]) {
  if (!reduceMotion.matches) navigator.vibrate?.(pattern);
}
// A dropped sticker springs back once after its artwork is already committed.
let landing: { d: Decal; age: number } | undefined;
function land() {
  const d = collage.current;
  foley.tap(false);
  buzz(9);
  update();
  if (!d || calm()) return;
  effects.press(d.x - 300, 600 - d.y, d.r, p[2]);
  landing = { d, age: 0 };
}
function settleSticker(dt: number) {
  if (!landing) return;
  landing.age += dt;
  dirty = true;
  if (landing.age > 0.34) {
    landing = undefined;
    flying.visible = false;
    return;
  }
  carry(landing.d, 0);
  const t = landing.age;
  flying.scale.multiplyScalar(1 + 0.15 * Math.exp(-7 * t) * Math.abs(Math.cos(t * 18)));
}
// Releasing near the lower rim glides the last strip down. The glass is
// shorter than the blade's full travel, so a natural swipe can stop just short.
const sealFrom = 960;
let sealing = false;
function sealFilm(dt: number) {
  if (!sealing) return;
  if (mode !== 1 || finished || !manual) {
    sealing = false;
    return;
  }
  const end = reduceMotion.matches ? 1250 : Math.min(1250, front + dt * 620);
  tilt = swipeTilt(tilt, front, end, 300, 300);
  front = end;
  if (front >= 1250) {
    sealing = false;
    finished = true;
    controls();
    guests.finish(true, !calm());
    if (!calm()) {
      liner.show();
      el('hint').textContent = tr('捏住橘色標籤，往左下撕開保護膜');
    }
  }
  update();
}
const liner = protectiveLiner(stage);
let peel: { id: number; from: Point } | undefined;
const peelSeconds = 1.15;
// Keep one pace for the whole peel, even if the speed button is pressed.
let peelSpeed = 1;
let demoPeeled = false;
const demoCovered = () => mode === 1 && !manual && !demoPeeled && !calm() &&
  (!streamHold || streamHold >= 3);
function stepLiner(dt: number, playing: boolean) {
  const before = liner.amount;
  // The demonstration peels too, when the display time leaves room for it.
  if (playing && time >= duration && demoCovered()) {
    // A custom hold runs in wall time. The normal ending follows the speed.
    if (!liner.active) {
      liner.show();
      peelSpeed = streamHold ? 1 : speed;
    }
    const f = (time - duration) / (peelSeconds * peelSpeed);
    if (liner.active) liner.set(Math.max(0, Math.min(1, f * 1.2 - 0.2)) ** 1.5);
  }
  if (!liner.active) return;
  dirty = true;
  const freed = liner.step(dt);
  if (liner.amount > before || (peel && liner.held && dragged)) foley.peel(liner.amount);
  dragged = false;
  if (!freed) return;
  peel = undefined;
  demoPeeled = true;
  guests.refresh();
  buzz([8, 30, 18]);
  if (manual) {
    el('hint').textContent = tr('完美貼合！');
    guests.thank();
  }
}
let dragged = false;
function endPeel(cancelled: boolean) {
  if (!peel) return;
  const { id } = peel;
  peel = undefined;
  liner.release(cancelled);
  if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
}
canvas.addEventListener('pointermove', e => {
  if (peel?.id !== e.pointerId) return;
  liner.drag(peelAmount(peel.from, local(e)));
  dragged = true;
});
canvas.addEventListener('pointerup', e => { if (peel?.id === e.pointerId) endPeel(false); });
canvas.addEventListener('pointercancel', e => { if (peel?.id === e.pointerId) endPeel(true); });
window.addEventListener('blur', () => endPeel(true));
let celebrated = false;
let elapsed = 0;
const sparkleDuration = (1 + (stars.length - 1) * 0.16) / 1.7;
function reveal(dt: number) {
  // Save the celebration for the moment the liner comes away.
  const complete = !liner.active && (finished || (!manual && time >= duration));
  if (!complete) celebrated = false;
  else if (!celebrated) {
    celebrated = true;
    effects.celebrate([...p.slice(1, 3), p[4], '#ffffff', '#8fd3d0'], manual ? 90 : 34, mode === 2 ? 330 : 390);
    if (!manual) foley.chime(false);
  }
  const end = mode === 2 ? Math.max(sparkleDuration, 1.35) : sparkleDuration;
  if (complete && elapsed >= end) return;
  if (complete) dirty = true;
  elapsed = !complete ? 0 : reduceMotion.matches ? end : Math.min(end, elapsed + dt);
  if (mode === 2 && complete) {
    const phase = Math.min(1, elapsed / 1.35);
    sweep.value = phase === 1 ? 0 : Math.sin(phase * Math.PI) ** 2;
  }
  stars.forEach((star, i) => {
    const f = elapsed * 1.7 - i * 0.16;
    star.visible = complete && elapsed < sparkleDuration && f > 0 && f < 1;
    if (!star.visible) return;
    const a = i * 2.4;
    star.position.set(
      Math.cos(a) * (mode === 2 ? 206 : 266),
      Math.sin(a) * (mode === 2 ? 350 : 502),
      210,
    );
    star.scale.setScalar(Math.sin(f * Math.PI));
    star.rotation.z = f * 0.7;
  });
}
// A fast drag can start a browser fling and swallow the next toolbar tap.
// Keep scrolling available outside the two direct-manipulation surfaces.
for (const target of [canvas, el('tray')]) {
  target.addEventListener(
    'touchmove',
    (event) => {
      if (event.cancelable && (drag || mode === 0)) event.preventDefault();
    },
    { passive: false },
  );
}
function worldPoint(e: PointerEvent) {
  return new T.Vector3(
    ((e.clientX - innerWidth / 2) * span) / innerHeight,
    (center - e.clientY / innerHeight) * span,
    0,
  );
}
function cardSticker(e: PointerEvent) {
  for (const { print, marks } of cards) {
    const v = print.worldToLocal(worldPoint(e));
    const mark = marks.find(
      ({ x, y }) => Math.hypot(v.x + 217.5 - x, 301 - v.y - y) <= 86,
    );
    if (mark) return mark.k;
  }
}
function local(e: PointerEvent): Point {
  const v = stage.worldToLocal(worldPoint(e));
  return { x: v.x + 300, y: 600 - v.y };
}
function takeOver(keepLiner = false) {
  settle();
  if (!keepLiner) liner.clear();
  if (mode === 2) bakeCoating();
  if (
    mode === 2 &&
    loosePoint &&
    Math.hypot(
      tools[0].position.x + 300 - loosePoint.x,
      600 - tools[0].position.y - loosePoint.y,
    ) < 12
  ) {
    if (style === 1 && !applied) backdrop.drawImage(base.canvas, 0, 0);
    setOrnament(loosePoint);
    applied++;
  }
  if (mode === 2)
    inheritedNail = { edge: frenchEdge, placed: applied, glitter: gilded, time: Math.min(time, duration) };
  if (mode === 0 && moves[moveIndex] && flying.visible) {
    const { d, from } = moves[moveIndex];
    // A sticker peeled off mid-move is still the player's: put it down.
    if (
      from ||
      Math.hypot(flying.position.x + 300 - d.x, 600 - flying.position.y - d.y) <
      d.r
    )
      collage.layers.push(d);
  }
  moves = [];
  for (const layer of collage.layers) demoLayers.add(layer);
  manual = true;
  tools[0].visible = false;
  tools[2].rotation.z = 0;
  time = 0;
  select(mode);
  if (!(mode === 2 && style === 1 && applied))
    backdrop.drawImage(base.canvas, 0, 0);
  controls();
  update();
}
const pastLooks: Look[] = [];
const futureLooks: Look[] = [];
const previous = document.querySelector<HTMLButtonElement>('#previous')!;
function select(index: number) {
  themeCard.hidden = true;
  pastLooks.length = futureLooks.length = 0;
  previous.disabled = true;
  selection = index;
  buttons.forEach((b, i) => b.classList.toggle('active', i === index));
}
function applyPoint(
  pt: StrokePoint,
  event: PointerEvent,
  present = true,
  travel = 0,
) {
  const action = actions.at(-1)!;
  const prev = action.points.at(-1) ?? pt;
  if (mode === 1) {
    // Undo stores blade position and tilt. Only the last sample is needed
    // to integrate the next segment, even during a long continuous swipe.
    action.points[0] = pt;
    const end = pushFilm(front, prev, pt);
    tilt = swipeTilt(tilt, front, end, prev.x, pt.x);
    front = end;
    if (!present) return travel;
  } else if (mode === 2) {
    action.points.push(pt);
    if (event.pointerType === 'pen')
      pt.pressure = event.type === 'pointerup' ? prev.pressure : event.pressure;
    decorate(base, prev, pt, action.color, action.finish);
    travel += Math.hypot(pt.x - prev.x, pt.y - prev.y);
    if (!present) return travel;
    foley.rub(travel, true);
    const fine = action.finish === 'liner';
    setBrushWidth(brushRadius(fine, pt.pressure), fine);
    brush.material.color.set(action.color);
    tools[2].rotation.z = -0.29;
    tools[2].position.set(pt.x - 300, 600 - pt.y, 148);
  }
  update();
  return travel;
}
canvas.onpointerdown = (e) => {
  if (document.body.classList.contains('clean')) {
    setClean(false);
    return;
  }
  if (liner.active && !peel && e.button === 0 && e.isPrimary) {
    const from = local(e);
    // Include the tab, which sticks out above the glass.
    if (from.x < 0 || from.x > 640 || from.y < -110 || from.y > 1200) return;
    if (!manual) {
      // Reaching for the demonstration's tab continues the same peel.
      finished = true;
      takeOver(true);
      guests.finish(false, true);
      el('hint').textContent = tr('往左下撕開保護膜');
    }
    if (!liner.grab()) return;
    // The camera may have reframed the phone during the takeover.
    peel = { id: e.pointerId, from: local(e) };
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  if (
    finished ||
    pointer !== undefined ||
    pickup ||
    e.button !== 0 ||
    !e.isPrimary
  )
    return;
  const kind = mode === 0 ? cardSticker(e) : undefined;
  if (kind !== undefined) {
    if (
      !manual &&
      confirmReplacement(() => {
        pack = Math.floor(kind / 8);
        choice = kind;
        takeOver();
      })
    )
      return;
    pack = Math.floor(kind / 8);
    choice = kind;
    if (!manual) takeOver();
    else {
      controls();
      update();
    }
    startPickup(e, kind, canvas);
    return;
  }
  const pt = local(e);
  const radius =
    finish === 'gel' || finish === 'liner'
      ? brushRadius(
          finish === 'liner',
          e.pointerType === 'pen' ? e.pressure : undefined,
        )
      : 0;
  if (
    !onSurface(mode, pt) &&
    !(mode === 2 && radius && touchesNail(pt, radius))
  )
    return;
  if (!manual) {
    // A passing workpiece should never receive an accidental brush mark.
    if (stage.position.y !== 0) {
      el(arrival > 0 ? 'make' : 'keep').click();
      return;
    }
    if (confirmReplacement(takeOver)) return;
    takeOver();
    if (mode === 1) Object.assign(pt, local(e));
  }
  sealing = false;
  pointer = e.pointerId;
  canvas.setPointerCapture(pointer);
  drag = true;
  if (mode === 0) {
    collage.begin(
      pt,
      { ...pt, k: choice, r: 76, a: random(0.5) - 0.25 },
      false,
      local(e),
    );
    tools[0].position.set(
      collage.current.x - 300,
      600 - collage.current.y,
      130,
    );
    tools[0].rotation.z = -0.66;
    update();
    return;
  }
  const action: Action = {
    points: [],
    finish,
    color: colors[choice],
    start: front,
    tilt,
  };
  actions.push(action);
  if (mode === 2 && isShape(finish)) {
    shapeUnderlay ??= surface(600, 1200);
    shapeUnderlay.drawImage(base.canvas, 0, 0);
    previewShape(pt);
    return;
  }
  if (mode === 2 && finish === 'pearl') {
    pickPearl(pt, action);
    previewPearl(pt);
    return;
  }
  applyPoint(pt, e);
};
canvas.onpointermove = (e) => {
  if (e.pointerType === 'mouse' && !pickup && pointer === undefined)
    canvas.style.cursor =
      mode === 0 && !finished && cardSticker(e) !== undefined ? 'grab' : '';
  if (pointer === e.pointerId && mode === 0) {
    collage.move(local(e));
    flying.position.set(collage.current.x - 300, 600 - collage.current.y, 116);
    tools[0].position.set(
      collage.current.x - 300,
      600 - collage.current.y,
      130,
    );
    dirty = true;
    return;
  }
  if (
    pointer === e.pointerId &&
    mode === 2 &&
    isShape(actions.at(-1)?.finish)
  ) {
    previewShape(local(e));
    return;
  }
  if (
    pointer === e.pointerId &&
    mode === 2 &&
    actions.at(-1)?.finish === 'pearl'
  ) {
    previewPearl(local(e));
    return;
  }
  if (
    pointer === e.pointerId &&
    mode !== 0 &&
    (mode !== 2 || !['pearl', 'french', 'ribbon'].includes(actions.at(-1)!.finish))
  ) {
    // Preserve blade reversals and pen pressure but present only once per
    // delivered event. Synthetic moves can return an empty list.
    const batch = e.getCoalescedEvents?.();
    const samples = batch?.length ? batch : [e];
    let travel = 0;
    for (const [i, sample] of samples.entries()) {
      const pt = local(sample);
      if (mode === 2 && !onSurface(mode, pt)) {
        pt.x = Math.min(600, Math.max(0, pt.x));
        pt.y = Math.min(1200, Math.max(0, pt.y));
      }
      travel = applyPoint(pt, sample, i === samples.length - 1, travel);
    }
  }
};
function cancelGesture() {
  endPickup();
  if (pointer === undefined) return;
  const id = pointer;
  pointer = undefined;
  drag = false;
  if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  if (mode === 0) {
    collage.end(true);
    update();
  } else undoStroke(true);
}
canvas.onpointerup = (e) => {
  // The release can be the only sample at the end of a fast swipe.
  // Keep the entire gesture in one undo step until capture is released.
  if (pointer !== e.pointerId) return;
  const end = local(e);
  if (mode === 0) return collage.move(end);
  const action = actions.at(-1)!;
  const previous = action.points.at(-1);
  if (mode === 1) {
    if (previous && end.y > previous.y) applyPoint(end, e);
    return;
  }
  if (isShape(action.finish)) return previewShape(end);
  if (action.finish === 'pearl') return previewPearl(end);
  end.x = Math.min(600, Math.max(0, end.x));
  end.y = Math.min(1200, Math.max(0, end.y));
  if (previous && Math.hypot(end.x - previous.x, end.y - previous.y) > 0.01)
    applyPoint(end, e);
};
canvas.onpointercancel = (e) => {
  if (pointer === e.pointerId) cancelGesture();
};
window.addEventListener('blur', cancelGesture);
// Tool sounds begin with the player's own work. Music starts by itself in mixer.ts.
canvas.addEventListener('pointerup', () => { if (manual) beginSound(); });
for (const id of ['make', 'keep']) el(id).addEventListener('click', beginSound);
canvas.onlostpointercapture = (e) => {
  if (pointer !== e.pointerId) return;
  drag = false;
  pointer = undefined;
  const dropped = mode === 0 && collage.moving;
  if (dropped) collage.end();
  const pending = actions.at(-1);
  if (mode === 2 && pending && isShape(pending.finish) && !pending.coat) {
    if (!pending.points.length) {
      actions.pop();
      update();
      return;
    }
    foley.tap(false);
  }
  if (mode === 2 && pending?.finish === 'pearl' && !pending.coat) {
    const point = pending.points[0];
    const origin = pending.move?.origin;
    if (!point || (origin && Math.hypot(point.x - origin.x, point.y - origin.y) < 2)) {
      undoStroke(true);
      return;
    }
    decorate(base, point, point, pending.color, 'pearl');
    foley.tap(false);
  }
  if (mode === 2 && pending?.finish === finish)
    el('hint').setAttribute('data-used', '');
  // A cancelled stroke or a swipe that made no progress preserves redo.
  if (mode === 1 && actions.at(-1)?.start === front) actions.pop();
  else if (mode !== 0) redoSteps.length = 0;
  if (mode === 1) {
    if (front >= sealFrom) {
      sealing = true;
      if (front >= 1250) sealFilm(0);
    }
  }
  if (dropped) land();
  else update();
};
el('undo').onclick = () => {
  if (pointer !== undefined) return;
  if (mode === 0) {
    collage.undo();
    update();
    return;
  }
  undoStroke();
};
function undoStroke(cancelled = false) {
  const action = actions.pop();
  if (!action) return;
  if (!cancelled) redoSteps.push({ action, front, tilt });
  front = action.start;
  tilt = action.tilt;
  sealing = mode === 1 && front >= sealFrom;
  replay();
}
function gradientFill(shades: string[], starry = false) {
  const fill = base.createLinearGradient(120, 200, 480, 1000);
  fill.addColorStop(0, shades[0]);
  fill.addColorStop(0.62, shades[1]);
  fill.addColorStop(1, shades[2]);
  if (!starry) return fill;
  const sky = surface(600, 1200);
  sky.fillStyle = fill;
  sky.fillRect(0, 0, 600, 1200);
  const draw = lookRandom(look.seed ^ 0x175abc);
  sky.globalCompositeOperation = 'screen';
  for (let i = 0; i < 170; i++) {
    const x = draw(600), y = draw(1200);
    dot(sky, x, y, 1 + draw(2), '#fff1cda8');
  }
  for (let i = 0; i < 7; i++) {
    const x = 104 + (i % 2) * 255 + draw(115);
    const y = 230 + i * 117 + draw(50);
    const glow = sky.createRadialGradient(x, y, 0, x, y, 42);
    glow.addColorStop(0, '#ffe8bda0');
    glow.addColorStop(1, '#ffc8be00');
    sky.fillStyle = glow;
    sky.fillRect(x - 42, y - 42, 84, 84);
    sky.fillStyle = '#fff6ce';
    sky.save();
    sky.translate(x, y);
    sky.rotate(draw(.6) - .3);
    sky.fill(new Path2D('M0 -22 Q1 -2 15 0 Q1 2 0 22 Q-1 2 -15 0 Q-1 -2 0 -22'));
    sky.restore();
  }
  return base.createPattern(sky.canvas, 'no-repeat')!;
}
el('coat').onclick = () => applyBase();
function applyBase(gradient?: number) {
  if (pointer !== undefined) return;
  el('hint').setAttribute('data-used', '');
  redoSteps.length = 0;
  actions.push({
    coat: true,
    gradient,
    points: [],
    finish,
    color: colors[choice],
    start: front,
    tilt,
  });
  foley.rub(50, true);
  replay();
}
function replay() {
  if (mode === 1) {
    const layout = actions.filter((a) => a.paper !== undefined).at(-1)?.paper ?? originalPaper;
    if (layout !== paper) drawPaper(layout);
    update();
    return;
  }
  drawHistory(actions);
  update();
}
function drawHistory(history: Action[]) {
  base.drawImage(backdrop.canvas, 0, 0);
  const removed = displacedPearls(history);
  const coat = history.filter((a) => a.coat).at(-1);
  if (coat) {
    base.fillStyle = coat.gradient === undefined
      ? coat.color
      : gradientFill(bases[coat.gradient].shades, coat.gradient >= 15);
    base.fillRect(0, 0, 600, 1200);
  }
  if (mode === 2 && (coat || (style === 1 && inheritedNail?.placed)))
    restoreNailDetails(removed);
  for (const [index, a] of history.entries()) {
    if (mode === 2 && !removed.has(index))
      a.points.forEach((pt, i) =>
        decorate(base, a.points[i - 1] ?? pt, pt, a.color, a.finish),
      );
  }
}
const steps = document.querySelector<HTMLDialogElement>('#steps')!;
const stepRange = steps.querySelector('input')!;
const stepPlay = el('step-play');
const stepLoop = el('step-loop');
function mixerShortcut(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== 'm' || event.isComposing) return false;
  if (!event.shiftKey && (pointer !== undefined || pickup)) return false;
  event.preventDefault();
  if (event.shiftKey) el('mute').click();
  else mixer.showModal();
  return true;
}
let looping = false;
let pace = 1;
let originalArt: HTMLCanvasElement | undefined;
let playingSteps = false;
// A loop paused on the finished design still has display time left.
// Seeking to the last step manually instead offers an immediate replay.
let holdingFinal = false;
let stepTime = 0;
let drawnPoints = 0;
let path: ReturnType<typeof measureStroke> | undefined;
let drawnDistance = 0;
const toolNames: Record<Finish, string> = {
  gel: tr('凝膠'), liner: tr('細筆'), ribbon: tr('彩帶'), pearl: tr('珍珠'), french: tr('法式'),
};
function playSteps(active: boolean) {
  playingSteps = active;
  stepPlay.textContent = active ? tr('暫停') : holdingFinal ? tr('繼續') : stepRange.value === stepRange.max ? tr('重播') : tr('播放');
}
function showStep(index: number) {
  holdingFinal = false;
  stepRange.value = String(index);
  const action = actions[index - 1];
  const name = !action ? tr('起點') : action.coat ? tr('打底') :
    action.move ? tr('移動珍珠') : toolNames[action.finish];
  const label = name + ' ' + index + ' / ' + actions.length;
  el('step-name').textContent = label;
  stepRange.setAttribute('aria-valuetext', label);
  stepTime = drawnPoints = drawnDistance = 0;
  path = undefined;
}
function seekStep(index: number) {
  showStep(index);
  drawHistory(actions.slice(0, index));
  update();
}
// Fractional frame intervals can land a few ulps below a step boundary.
// Snap within one nanosecond so a completed action never waits a whole frame.
function advanceClock(delta: number, boundary: number) {
  stepTime += delta;
  if (Math.abs(stepTime - boundary) < 1e-9) stepTime = boundary;
}
function advanceStep(dt: number) {
  if (!playingSteps) return;
  const index = stepRange.valueAsNumber;
  const a = actions[index];
  if (!a) {
    if (!looping) return playSteps(false);
    const hold = streamHold || 2;
    advanceClock(dt, hold);
    if (stepTime >= hold) {
      const remaining = stepTime - hold;
      pace = reduceMotion.matches ? 1 : 0.94 + Math.random() * 0.12;
      seekStep(0);
      stepTime = remaining * pace;
    }
    return;
  }
  const points = a.points;
  const stroke = points.length > 1;
  if (stroke) path ??= measureStroke(points);
  const seconds = path?.seconds ?? 0.85;
  advanceClock(dt * pace, seconds);
  if (stroke) {
    if (drawnPoints === 0) el('step-name').textContent =
      toolNames[a.finish] + ' ' + (index + 1) + ' / ' + actions.length;
    const frame = strokeFrame(path!, Math.min(stepTime, seconds));
    for (; drawnPoints < frame.count; drawnPoints++) {
      const pt = points[drawnPoints];
      decorate(base, points[drawnPoints - 1] ?? pt, pt, a.color, a.finish);
    }
    foley.rub(frame.distance - drawnDistance, true);
    drawnDistance = frame.distance;
    update(reduceMotion.matches || stepTime >= seconds ? undefined : { action: a, frame });
  }
  if (stepTime < seconds) return;
  // Step changes reset the clock. Keep the fraction of the frame that
  // belongs to the next step, converting back to wall time for the hold.
  const remaining = stepTime - seconds;
  if (stroke) showStep(index + 1);
  else {
    // Single-point decorations only add paint. A new base or a moved
    // pearl changes earlier layers, so those still need the full history.
    if (!a.coat && !a.move && points.length === 1) {
      decorate(base, points[0], points[0], a.color, a.finish);
      showStep(index + 1);
      if (index + 1 < actions.length) update();
    } else seekStep(index + 1);
    if (a.finish === 'pearl' && !a.coat) foley.tap(false);
    else foley.rub(35, true);
  }
  if (index + 1 === actions.length) {
    // Preserve the exact final raster even when the preview used partial strokes.
    base.drawImage(originalArt!, 0, 0);
    update();
    holdingFinal = looping;
    if (!looping) playSteps(false);
    else stepTime = remaining / pace;
  } else stepTime = remaining;
}
el('process').onclick = () => {
  const copy = surface(600, 1200);
  copy.drawImage(base.canvas, 0, 0);
  originalArt = copy.canvas;
  pace = 1;
  looping = false;
  stepLoop.setAttribute('aria-pressed', 'false');
  stepRange.max = String(actions.length);
  elapsed = 1.5;
  stars.forEach(s => s.visible = false);
  effects.clear();
  seekStep(0);
  playSteps(!reduceMotion.matches);
  steps.showModal();
};
stepRange.oninput = () => {
  seekStep(stepRange.valueAsNumber);
  playSteps(false);
};
stepPlay.onclick = () => {
  if (!playingSteps && !holdingFinal && stepRange.value === stepRange.max) seekStep(0);
  playSteps(!playingSteps);
};
stepLoop.onclick = () => {
  looping = !looping;
  stepLoop.setAttribute('aria-pressed', String(looping));
  if (!looping) {
    holdingFinal = false;
    pace = 1;
  }
  if (stepRange.value === stepRange.max) {
    if (looping) seekStep(0);
    playSteps(looping);
  }
};
function hideStepControls(hidden: boolean) {
  // Keep broadcast shortcuts on the modal, away from invisible buttons and sliders.
  if (hidden) steps.focus({ preventScroll: true });
  steps.classList.toggle('uncluttered', hidden);
  for (const row of steps.children) {
    if (row instanceof HTMLElement) row.inert = hidden;
  }
}
steps.onclick = (event) => {
  if (event.target !== steps) return;
  const { left, right, top, bottom } = steps.getBoundingClientRect();
  if (steps.classList.contains('uncluttered') ||
      event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
    hideStepControls(!steps.classList.contains('uncluttered'));
};
steps.onkeydown = (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (mixerShortcut(event)) return;
  if (event.key.toLowerCase() === 'h') {
    event.preventDefault();
    hideStepControls(!steps.classList.contains('uncluttered'));
  } else if (event.key === 'Tab' && steps.classList.contains('uncluttered')) {
    event.preventDefault();
    hideStepControls(false);
    (event.shiftKey ? el('step-end') : stepRange).focus();
  } else if (steps.classList.contains('uncluttered') && event.key === ' ') {
    event.preventDefault();
    stepPlay.click();
  }
};
function endSteps() {
  if (!originalArt) return;
  steps.close();
  hideStepControls(false);
  base.drawImage(originalArt, 0, 0);
  originalArt = undefined;
  path = undefined;
  playSteps(false);
  update();
}
steps.oncancel = (e) => {
  e.preventDefault();
  if (steps.classList.contains('uncluttered')) hideStepControls(false);
  else endSteps();
};
el('step-end').onclick = endSteps;
function startBlank() {
  manual = true;
  select(mode);
  reset(look);
  if (look.layers) collage.layers = look.layers.slice();
  update();
}
el('make').onclick = () => {
  if (!confirmReplacement(startBlank)) startBlank();
};
el('keep').onclick = () => {
  if (manual) return;
  if (time < duration) {
    time = duration;
    update();
  }
  finished = true;
  takeOver();
  guests.finish(false);
};
el('finish').onclick = () => {
  if (pointer !== undefined) return;
  finished = true;
  controls();
  update();
  guests.finish();
};
function renderPhoto() {
  effects.hide();
  liner.hide();
  landing = undefined;
  if (!collage.moving) flying.visible = false;
  stars.forEach((s) => (s.visible = false));
  sweep.value = 0;
  workbench.render();
}
function download(source: HTMLCanvasElement, label: string) {
  const a = document.createElement('a');
  a.download = 'Peach-Studio-' + label + Date.now() + '.png';
  a.href = source.toDataURL();
  a.click();
}
el('save').onclick = () => {
  download(capturePiece('portrait'), '');
};
type Side = 'A' | 'B';
function nailPalette() {
  const coat = actions.filter(a => a.coat).at(-1);
  const shades = coat
    ? coat.gradient === undefined ? [coat.color] : bases[coat.gradient].shades
    : inheritedNail ? polishPlan.shades : [];
  const title = !shades.length ? tr('自然甲面') : shades.length === 1 ? tr('單色打底')
    : (coat ? tr('漸層') : tr('輪播底色')) + '  ·  ' + tr('指尖 → 甲根');
  const removed = displacedPearls();
  const accents: CardAccent[] = actions.filter((a, i) => !a.coat && !removed.has(i) && a.points.length)
    .map(({ finish, color }) => ({ finish, color }));
  if (inheritedNail) {
    if (inheritedNail.edge !== undefined)
      accents.push({ finish: style === 3 ? 'ribbon' : 'french', color: polishPlan.french });
    if (style === 1 && inheritedNail.placed)
      accents.push({ finish: 'pearl', color: polishPlan.pearl });
  }
  return { base: { title, shades }, accents };
}
el('color-card').onclick = () => {
  const palette = nailPalette();
  download(colorCard(capturePiece(), palette.base, palette.accents), 'Palette-');
};
function shareableWork(): Look | undefined {
  if (mode === 1) return { ...look, paper };
  if (mode === 0) return {
    ...look, palette: collage.theme, pack,
    layers: collage.layers.map(layer => ({ ...layer })),
  };
}
function pairExport(image: HTMLCanvasElement) {
  const work = shareableWork() ?? look;
  const palette = mode === 2 ? nailPalette() : undefined;
  const nail = palette ? nailHash(look, inheritedNail?.time, actions) ?? null : undefined;
  return {
    share(side: Side) {
      shareLook(work, nail);
      if (nail !== null && (work.layers?.length ?? 0) <= maxSharedLayers)
        el('invite-title').textContent = tr`邀請朋友玩 ${side} 款`;
    },
    card: palette ? (side: Side) =>
      download(colorCard(image, palette.base, palette.accents), 'Palette-' + side + '-') : undefined,
  };
}
type Reference = { side: Side; image: HTMLCanvasElement; restore: () => void; exportSide: ReturnType<typeof pairExport> };
const references: (Reference | undefined)[] = [];
function remember(side: Side, image: HTMLCanvasElement): Reference {
  const recipe = look;
  const savedPaper = paper;
  const restore = mode === 1 ? () => reset(recipe, savedPaper) : snapshotWorkspace();
  return { side, image, restore, exportSide: pairExport(image) };
}
const pair = document.querySelector<HTMLDialogElement>('#pair')!;
const poster = pair.querySelector('canvas')!;
const duo = el('duo');
function showcase(active: boolean) {
  pair.classList.toggle('showcase', active);
  duo.hidden = !active;
  if (pair.open) (active ? duo : el('enlarge')).focus({ preventScroll: true });
}
poster.onclick = el('enlarge').onclick = () => showcase(true);
duo.onclick = () => showcase(false);
pair.oncancel = (e) => {
  if (duo.hidden) return;
  e.preventDefault();
  showcase(false);
};
el('revise').onclick = () => revise('current');
function revise(side?: Side | 'current') {
  if (confirmReplacement(() => revise(side))) return;
  const reference = references[mode];
  if (reference && side === reference.side) {
    references[mode] = remember(side === 'A' ? 'B' : 'A', capturePiece());
    reference.restore();
  } else if (mode === 1) {
    // Compare layouts on the same phone, with the same pockets of air.
    reset(look, side ? paper : (paper + 1) % 4);
  } else {
    finished = false;
    elapsed = 0;
    controls();
  }
  update();
}
// Render the same physical crop for both works, even after a screen rotation.
// Use the original artwork instead of enlarging a low-DPI phone screenshot.
function capturePiece(format: 'pair' | 'portrait' = 'pair') {
  const portrait = format === 'portrait';
  const c = portrait ? surface(1080, 1920) : surface(656, 1084);
  try {
    renderer.setDrawingBufferSize(c.canvas.width, c.canvas.height, 1);
    span = portrait ? 1560 : 1420;
    const halfWidth = (span * c.canvas.width) / c.canvas.height / 2;
    Object.assign(camera, {
      left: -halfWidth,
      right: halfWidth,
      top: span / 2,
      bottom: -span / 2,
    });
    camera.updateProjectionMatrix();
    uploadArtwork();
    workbench.invalidate();
    renderPhoto();
    c.drawImage(renderer.domElement, 0, 0);
    return c.canvas;
  } finally {
    resize();
    renderPhoto();
  }
}
el('compare').onclick = () => {
  const piece = capturePiece();
  const reference = references[mode];
  if (!reference) {
    if (confirmReplacement(() => el('compare').click())) return;
    references[mode] = remember('A', piece);
    revise();
    return;
  }
  const [a, b] =
    reference.side === 'A'
      ? [reference.image, piece]
      : [piece, reference.image];
  drawPair(poster, a, b);
  pair.classList.toggle('nail', mode === 2);
  const current = pairExport(piece);
  for (const side of ['A', 'B'] as const) {
    const button = el(side === 'A' ? 'share-a' : 'share-b');
    const exportSide = side === reference.side ? reference.exportSide : current;
    button.hidden = false;
    button.onclick = () => exportSide.share(side);
    const card = el(side === 'A' ? 'card-a' : 'card-b');
    card.hidden = !exportSide.card;
    card.onclick = () => exportSide.card?.(side);
  }
  // Reuse the full-resolution captures without enlarging the poster text.
  duo.children[0].replaceChildren(a);
  duo.children[1].replaceChildren(b);
  pair.returnValue = 'close';
  pair.showModal();
};
el('pair-save').onclick = () => download(poster, 'AB-');
pair.onclose = () => {
  el('share-a').onclick = el('share-b').onclick = null;
  el('card-a').onclick = el('card-b').onclick = null;
  showcase(false);
  for (const slot of Array.from(duo.children)) slot.replaceChildren();
  if (pair.returnValue === 'edit-a') revise('A');
  if (pair.returnValue === 'edit') revise('B');
  if (pair.returnValue === 'clear') {
    references[mode] = undefined;
    controls();
    poster.getContext('2d')!.clearRect(0, 0, poster.width, poster.height);
  }
};
let recentWork: (() => void) | undefined;
function rememberResult() {
  const restore = snapshotWorkspace();
  const index = mode;
  recentWork = () => {
    leaveRepeat();
    mode = index;
    select(index);
    restore();
    finished = true;
    controls();
    update();
  };
}
el('recent').onclick = () => {
  if (manual || !recentWork || pickup) return;
  const restore = recentWork;
  recentWork = undefined;
  restore();
};
function startAnother() {
  if (finished) rememberResult();
  leaveRepeat();
  reset();
  update();
}
el('fresh').onclick = el('again').onclick = () => {
  if (pointer !== undefined || pickup) return;
  if (!confirmReplacement(startAnother, manual && !finished && hasWork()))
    startAnother();
};
el('watch').onclick = el('resume').onclick = () => buttons[3].click();
function leaveRepeat() {
  if (!repeat && !/!n[12]/.test(location.hash)) return;
  repeat = undefined;
  history.replaceState(history.state, '', location.pathname + location.search);
}
// Each hidden workspace owns its history until the player returns to it.
const drafts = new Map<number, () => void>();
const draftChoice = document.querySelector<HTMLDialogElement>('#draft-choice')!;
function confirmReplacement(replace: () => void, current = false) {
  if (!current && !drafts.has(mode)) return false;
  const index = mode;
  el('draft-title').textContent =
    tr`${buttons[index].textContent}還有未完成的草稿`;
  draftChoice.returnValue = 'cancel';
  draftChoice.onclose = () => {
    draftChoice.onclose = null;
    if (mode !== index) return;
    if (current) {
      if (draftChoice.returnValue === 'replace') replace();
      return;
    }
    if (!drafts.has(index)) return;
    if (draftChoice.returnValue === 'resume') buttons[index].click();
    if (draftChoice.returnValue === 'replace') {
      clearDraft(index);
      replace();
    }
  };
  draftChoice.showModal();
  return true;
}
function clearDraft(index: number) {
  drafts.delete(index);
  buttons[index].classList.remove('draft');
  buttons[index].removeAttribute('aria-label');
}
function hasWork() {
  return mode === 0
    ? !!collage.layers.length || collage.canUndo || collage.canRedo
    : !!actions.length || !!redoSteps.length || !!front;
}
// Keep playback-only pages eligible for the back/forward cache. A hidden
// draft can still have redo history even when its visible artwork is empty.
let warningActive = false;
function warnBeforeLeaving(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}
function syncLeaveWarning() {
  const needed = drafts.size > 0 || (manual && !finished && hasWork());
  if (needed === warningActive) return;
  warningActive = needed;
  if (needed) window.addEventListener('beforeunload', warnBeforeLeaving);
  else window.removeEventListener('beforeunload', warnBeforeLeaving);
}
function saveDraft() {
  if (!manual) return;
  if (finished) return rememberResult();
  cancelGesture();
  if (!hasWork()) return;
  buttons[mode].classList.add('draft');
  buttons[mode].setAttribute(
    'aria-label',
    tr`${buttons[mode].textContent}，繼續手作`,
  );
  drafts.set(mode, snapshotWorkspace());
}
function snapshotWorkspace() {
  const saved = {
    look,
    originalPaper,
    paper,
    collage: collage.fork(),
    inheritedNail,
    choice,
    pack,
    finish,
    front,
    tilt,
    importedWork,
    actions: actions.slice(),
    redo: redoSteps.slice(),
  };
  // A nail taken over during autoplay can already have baked lacquer beneath
  // the manual strokes. Keep both rasters, including the undo baseline.
  const nail =
    mode === 2
      ? [backdrop, base].map((source) => {
          const copy = surface(600, 1200);
          copy.drawImage(source.canvas, 0, 0);
          return copy.canvas;
        })
      : undefined;
  return () => {
    manual = true;
    reset(saved.look, saved.originalPaper);
    importedWork = saved.importedWork;
    if (mode === 1 && paper !== saved.paper) drawPaper(saved.paper);
    collage = saved.collage;
    inheritedNail = saved.inheritedNail;
    choice = saved.choice;
    pack = saved.pack;
    chooseTool(saved.finish);
    front = lastFront = saved.front;
    sealing = mode === 1 && front >= sealFrom;
    tilt = saved.tilt;
    for (const action of saved.actions) actions.push(action);
    for (const step of saved.redo) redoSteps.push(step);
    if (nail) {
      backdrop.drawImage(nail[0], 0, 0);
      base.drawImage(nail[1], 0, 0);
    }
    controls();
  };
}
buttons.forEach(
  (b, i) =>
    (b.onclick = () => {
      if (i === selection && !finished && !drafts.has(i)) return;
      saveDraft();
      leaveRepeat();
      if (i === 3) {
        manual = false;
        paused = false;
        el('play').textContent = tr('Ⅱ 暫停');
      }
      select(i);
      mode = i % 3;
      const restore = drafts.get(i);
      if (restore) {
        clearDraft(i);
        restore();
      } else reset();
      update();
    }),
);
function next() {
  pastLooks.push(look);
  if (pastLooks.length > 12) pastLooks.shift();
  previous.disabled = false;
  const upcoming = futureLooks.pop();
  if (upcoming) mode = upcoming.mode;
  else if (selection === 3) mode = (mode + 1) % 3;
  reset(upcoming);
  update();
}
previous.onclick = () => {
  const prior = pastLooks.pop();
  if (!prior) return;
  futureLooks.push(look);
  previous.disabled = !pastLooks.length;
  mode = prior.mode;
  reset(prior);
  update();
};

// Move the actual meshes together, keeping the desk cached while the object
// travels. Restore the original static/dynamic split once it lands.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const movingParts: T.Object3D[] = [];
stage.traverse((child) => {
  if (child.layers.isEnabled(0)) movingParts.push(child);
});
const travelSeconds = 0.56;
const requestedHold = Number(new URLSearchParams(location.search).get('hold'));
const streamHold = requestedHold >= 1 && requestedHold <= 30 ? requestedHold : 0;
let arrival = 0;
function placeStage(offset: number) {
  if (stage.position.y === offset) return;
  if (!stage.position.y || !offset) {
    for (const part of movingParts) part.layers.set(offset ? 1 : 0);
    workbench.invalidate();
  }
  stage.position.y = offset;
  dirty = true;
}
function settle() {
  arrival = 0;
  placeStage(0);
}
reduceMotion.addEventListener('change', () => {
  if (reduceMotion.matches) {
    liner.clear();
    guests.thank();
    guests.refresh();
    if (finished) controls();
    if (steps.open) {
      playSteps(false);
      seekStep(stepRange.valueAsNumber);
    }
    settle();
    reveal(0);
  }
});
function travel(fraction: number, entering: boolean) {
  // Ease at the work position, not at the offscreen end of the path.
  const distance = fraction * fraction * (2 - fraction);
  // A finger extends below the viewport, so always withdraw it downwards.
  const up = entering && mode !== 2;
  placeStage(distance * (up ? camera.top + 825 : camera.bottom - 825));
}
el('next').onclick = () => {
  leaveRepeat();
  next();
};
const invite = document.querySelector<HTMLDialogElement>('#invite')!;
const link = document.querySelector<HTMLInputElement>('#link')!;
const compact = document.querySelector<HTMLInputElement>('#compact')!;
const linkMode = document.querySelector<HTMLSelectElement>('#link-mode')!;
const themeGroup = document.createElement('optgroup');
themeGroup.label = tr('直播版 · 同系列輪播');
themes.forEach((theme, i) => themeGroup.append(new Option(tr`${packs[i].textContent} · 三種玩法`, theme)));
linkMode.append(themeGroup);
function shareLook(recipe: Look, nail?: string | null) {
  const tooLong = nail === null || (recipe.layers?.length ?? 0) > maxSharedLayers;
  el('invite-title').textContent = tooLong
    ? tr('貼紙數量超過連結容量')
    : recipe.layers
      ? tr('邀請朋友接著改')
      : tr('邀請朋友玩同款');
  el('invite-info').textContent = tooLong
    ? tr('連結最多可帶 80 張貼紙。請用「儲存照片」保留完整作品。')
    : recipe.layers
      ? tr('開啟連結會逐張重播你的排列。點「接著改」就能修改完整作品。')
      : tr('開啟連結就會重播這一款。點「自己玩」動手做，或點「下一款」回到隨機播放。');
  if (recipe.mode === 1)
    el('invite-info').textContent = tr('同款桌布與氣泡會從頭播放。按「自己玩」從 0% 開始貼膜。');
  if (nail !== undefined) {
    el('invite-title').textContent = nail ? tr('邀請朋友接著改美甲') : tr('美甲筆觸超過連結容量');
    el('invite-info').textContent = nail
      ? tr('朋友按「繼續修改」可逐步復原，看到被覆蓋的筆觸。位置與筆壓會略微取整。只想展示成品請分享照片。')
      : tr('筆觸太多，無法完整放入連結。請下載照片或配色卡。');
  }
  link.hidden = el('copy').hidden = tooLong;
  const short = compactCaseHash(recipe);
  const originalInfo = el('invite-info').textContent;
  const originalTitle = el('invite-title').textContent;
  const handmade = nail !== undefined;
  linkMode.hidden = tooLong || (handmade && !readNail(nail!)?.marks.length);
  linkMode.options[1].textContent = handmade ? tr('直播版 · 循環製作過程') : tr('直播版 · 重播這款');
  linkMode.value = 'play';
  linkMode.options[2].hidden = manual || handmade;
  themeGroup.hidden = manual || handmade;
  el('open-vote').hidden = manual || selection !== 3;
  compact.checked = false;
  const leanBox = document.querySelector<HTMLInputElement>('#lean')!;
  leanBox.checked = lean;
  const storyBox = document.querySelector<HTMLInputElement>('#story')!;
  storyBox.checked = guests.streaming;
  storyBox.onchange = refreshLink;
  function refreshLink() {
    copyRevision++;
    const theme = themes.indexOf(linkMode.value);
    const mix = linkMode.value === 'mix' || theme >= 0;
    const program = theme >= 0 ? tr`輪播「${packs[theme].textContent}」系列的三種玩法`
      : mix ? tr('隨機輪播三種玩法') : tr('循環重播這款');
    const live = linkMode.value !== 'play';
    el('lean-option').hidden = !live;
    el('story-option').hidden = !live || handmade;
    const seconds = streamHold || 5;
    el('short-option').hidden = !short || mix;
    el('invite-title').textContent = live ? tr('複製直播連結') : originalTitle;
    link.setAttribute('aria-label', live ? tr('直播連結') : tr('同款連結'));
    const brief = short && compact.checked;
    el('invite-info').textContent = live && handmade
      ? tr`循環播放手繪步驟，包含被覆蓋的筆觸。成品展示 ${seconds} 秒。按 H 顯示控制列，減少動態模式需手動播放。`
      : live
      ? tr`隱藏介面，${program}。成品展示 ${seconds} 秒。按 H 顯示介面。`
      : brief
      ? tr('適合貼到聊天室。位置、大小和角度會略微取整，朋友仍可接著改。')
      : originalInfo;
    link.value = tooLong
      ? ''
      : location.origin +
        location.pathname +
        (live ? `?${handmade ? 'process' : 'clean'}=1&hold=${seconds}` : '') +
        (theme >= 0 ? '&theme=' + themes[theme] : '') +
        (live && leanBox.checked ? '&aa=0' : '') +
        (live && !handmade && storyBox.checked ? '&guest=1' : '') +
        (mix ? '' : nail ?? (short && compact.checked ? short : lookHash(recipe)));
    el('link-length').textContent = tr`${link.value.length} 字元`;
    el('copy').textContent = tr('複製連結');
  }
  compact.onchange = refreshLink;
  leanBox.onchange = refreshLink;
  linkMode.onchange = refreshLink;
  refreshLink();
  invite.showModal();
  if (!tooLong) link.select();
}
el('share').onclick = () => shareLook(look);
el('share-case').onclick = () => {
  if (mode === 2) return shareLook(look, nailHash(look, inheritedNail?.time, actions) ?? null);
  const work = shareableWork();
  if (work) shareLook(work);
};
// Permission prompts can outlive a theme change or even the share dialog.
let copyRevision = 0;
el('copy').onclick = async () => {
  const request = ++copyRevision;
  const current = () => invite.open && request === copyRevision;
  try {
    await navigator.clipboard.writeText(link.value);
    if (!current()) return;
    el('copy').textContent = tr('已複製');
  } catch {
    if (!current()) return;
    link.focus();
    link.select();
    el('copy').textContent = tr('請手動複製');
  }
};
el('speed').onclick = () => {
  speed = speed === 2 ? 0.5 : speed * 2;
  el('speed').textContent = speed + '×';
};
el('play').onclick = () => {
  paused = !paused;
  el('play').textContent = paused ? tr('▶ 繼續') : tr('Ⅱ 暫停');
};
function setClean(active: boolean) {
  if (pointer !== undefined || pickup) return;
  if (!active) themeCard.hidden = true;
  document.body.classList.toggle('clean', active);
  resize();
  guests.refresh();
  if (mode === 0) update();
}
el('hide').onclick = () => setClean(true);
function markTheme(index: number) {
  el('mix-vote').setAttribute('aria-pressed', String(index < 0));
  themeCard.querySelectorAll('div button').forEach((item, i) =>
    item.setAttribute('aria-current', String(i === index)));
}
function chooseTheme(theme: number, event?: MouseEvent) {
  // Pointer and number-key votes return Space to playback. Keep focus
  // for native keyboard and assistive clicks (detail zero).
  const focused = document.activeElement;
  if (event?.detail !== 0 && focused instanceof HTMLButtonElement && themeCard.contains(focused))
    focused.blur();
  markTheme(theme);
  const url = new URL(location.href);
  if (theme < 0) url.searchParams.delete('theme');
  else url.searchParams.set('theme', themes[theme]);
  if (url.href === location.href) {
    // After rewinding across a theme change, even a repeat vote can
    // invalidate older entries. Keep the matching prefix in playback order.
    if (theme >= 0) {
      for (let i = futureLooks.length - 1; i >= 0; i--) {
        if (futureLooks[i].pack === theme) continue;
        futureLooks.splice(0, i + 1);
        break;
      }
    }
    return;
  }
  history.replaceState(history.state, '', url);
  for (const rotation of rotations) rotation.setTheme(theme < 0 ? undefined : theme);
  // Old forward history would override the new choice on the next transition.
  futureLooks.length = 0;
}
el('open-vote').onclick = () => {
  invite.close();
  setClean(true);
  if (themeCard.hidden) toggleThemeCard();
};
el('mix-vote').onclick = event => chooseTheme(-1, event);
el('close-vote').onclick = () => toggleThemeCard();
function toggleThemeCard() {
  const list = themeCard.querySelector('div')!;
  if (!list.childElementCount) {
    [2, 8, 17, 26].forEach((kind, i) => {
      const item = document.createElement('button');
      item.onclick = event => chooseTheme(i, event);
      const icon = surface(128, 128);
      sticker(icon, 64, 64, 45, 0, kind, palettes[[0, 3, 2, 0][i]]);
      item.append(icon.canvas, `${i + 1} ${packs[i].textContent}`);
      list.append(item);
    });
  }
  markTheme(themes.indexOf(new URL(location.href).searchParams.get('theme') ?? ''));
  themeCard.hidden = !themeCard.hidden;
  resize();
}
window.onkeydown = (e) => {
  if (e.defaultPrevented || e.isComposing || e.altKey || e.repeat) return;
  if (mixer.open && e.shiftKey && !e.ctrlKey && !e.metaKey && mixerShortcut(e)) return;
  if (
    e.target instanceof HTMLElement &&
    (e.target.isContentEditable || e.target.matches('input, textarea, select')) &&
    e.target.getClientRects().length
  ) return;
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (
      e.ctrlKey === e.metaKey ||
      !manual || finished || pointer !== undefined || pickup ||
      document.body.classList.contains('clean') ||
      document.querySelector('dialog[open]')
    ) return;
    const redo = (key === 'z' && e.shiftKey) ||
      (key === 'y' && e.ctrlKey && !e.shiftKey);
    if (!redo && key !== 'z') return;
    const button = el(redo ? 'redo' : 'undo') as HTMLButtonElement;
    if (button.disabled) return;
    e.preventDefault();
    button.click();
    return;
  }
  if (pair.open && key === 'h') {
    showcase(duo.hidden);
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  if (mixerShortcut(e)) return;
  if (key === 'h') {
    setClean(!document.body.classList.contains('clean'));
    return;
  }
  // Keep the broadcast free of controls. Outside clean playback, Space and
  // arrows retain their normal browser and focused-button behavior.
  if (manual || e.shiftKey || !document.body.classList.contains('clean')) return;
  if (key === ' ' && e.target instanceof HTMLButtonElement && themeCard.contains(e.target)) return;
  if (selection === 3 && key === 'v') {
    e.preventDefault();
    toggleThemeCard();
    return;
  }
  if (selection === 3 && /^[0-4]$/.test(key)) {
    e.preventDefault();
    chooseTheme(Number(key) - 1);
    return;
  }
  switch (key) {
    case ' ':
      el('play').click();
      break;
    case 'arrowleft':
      previous.click();
      break;
    case 'arrowright':
      el('next').click();
      break;
    case 'r':
      if (paused) el('play').click();
      reset(look);
      update();
      break;
    default:
      return;
  }
  e.preventDefault();
};
if (new URLSearchParams(location.search).get('clean') === '1')
  document.body.classList.add('clean');
function openNail(data: NonNullable<ReturnType<typeof readNail>>) {
  repeat = undefined;
  document.body.classList.remove('clean');
  mode = 2;
  manual = data.time === undefined;
  paused = false;
  select(mode);
  reset(data.look);
  if (data.time !== undefined) {
    update();
    time = data.time;
    update();
    takeOver();
  }
  for (const { move, ...mark } of data.marks) {
    const point = mark.points[0];
    actions.push({ ...mark, start: 0, tilt: 0,
      move: move && { source: move.source, origin: point, grab: point } });
  }
  finished = importedWork = true;
  controls();
  replay();
  if (actions.length && new URLSearchParams(location.search).get('process') === '1') {
    el('process').click();
    stepLoop.click();
    if (!reduceMotion.matches) hideStepControls(true);
  }
}
let cardsInitialized = false;
function placedMarks() {
  const moved = displacedPearls();
  return actions.filter((a, i) => !moved.has(i) && (a.coat || a.points.length));
}
const guests = setupGuests({
  state: () => ({
    mode, manual, finished,
    // A shared recipe is already somebody's request.
    shared: !!repeat || !!look.layers || importedWork,
    collage: { layers: collage.layers.filter(layer => !demoLayers.has(layer)), theme: collage.theme },
    film: {
      swipes: actions.filter(a => a.paper === undefined).length,
      paperChanges: actions.filter(a => a.paper !== undefined).length,
      complete: front >= 1250,
    },
    nail: placedMarks(),
    look, streaming: document.body.classList.contains('clean'), time, duration, total,
    covered: demoCovered(),
  }),
  icon(kind, size) {
    const c = surface(size, size);
    sticker(c, size / 2, size / 2, size * 0.34, 0, kind, palettes[Math.floor(kind / 8) === 3 ? 2 : Math.floor(kind / 8) === 1 ? 3 : 0]);
    return c.canvas;
  },
  picture() {
    const c = surface(120, 240);
    c.beginPath();
    if (mode === 2) c.ellipse(60, 122, 43, 84, 0, 0, 7);
    else c.roundRect(0, 0, 120, 240, 14);
    c.clip();
    c.drawImage(art.canvas, 0, 0, 120, 240);
    return c.canvas.toDataURL('image/webp', 0.8);
  },
  hash() {
    if (mode === 2) return nailHash(look, inheritedNail?.time, actions);
    const work = shareableWork()!;
    return (work.layers?.length ?? 0) > maxSharedLayers ? undefined : lookHash(work);
  },
  begin: () => el('make').click(),
  open(hash) {
    if (location.hash === hash) loadSharedWork();
    else location.hash = hash;
  },
  cheer(happy) {
    foley.chime(happy);
    buzz(happy ? [12, 50, 12, 50, 24] : 14);
  },
});
const repair = document.querySelector<HTMLDialogElement>('#repair')!;
const replacement = repair.querySelector('input')!;
function brokenLink(previousHash = '') {
  if (!/^#(?:look=|c1)/.test(location.hash)) return false;
  history.replaceState(history.state, '', location.pathname + location.search + previousHash);
  replacement.value = '';
  el('repair-error').textContent = '';
  el('repair-dismiss').textContent = manual ? tr('返回作品') : tr('返回輪播');
  repair.showModal();
  return true;
}
el('repair-dismiss').onclick = () => repair.close();
repair.querySelector('form')!.onsubmit = (event) => {
  event.preventDefault();
  const value = replacement.value.trim();
  const hash = value.includes('#') ? value.slice(value.indexOf('#')) : '';
  // Parse only game data. Never navigate to a pasted host or execute a URL.
  if (!readLook(hash) && !readNail(hash)) {
    el('repair-error').textContent = tr('仍無法讀取，請確認已複製到連結最後一個字元。');
    replacement.select();
    return;
  }
  repair.close();
  if (location.hash !== hash) location.hash = hash;
  else loadSharedWork();
};
const initialNail = readNail(location.hash);
if (repeat) {
  mode = repeat.mode;
  select(mode);
}
if (initialNail) openNail(initialNail);
else {
  reset(repeat);
  update();
}
if (!repeat && !initialNail) brokenLink();
window.addEventListener('hashchange', (event) => {
  if (event.newURL !== location.href) return;
  loadSharedWork(new URL(event.oldURL).hash);
});
function loadSharedWork(previousHash = '') {
  const nail = readNail(location.hash);
  const incoming = nail?.look ?? readLook(location.hash);
  if (!incoming) {
    if (brokenLink(previousHash)) return;
    repeat = undefined;
    return;
  }
  if (repair.open) repair.close();
  if (guests.dialog.open) guests.dialog.close();
  endSteps();
  saveDraft();
  if (draftChoice.open) draftChoice.close('cancel');
  if (layers.open) layers.close();
  if (polish.open) polish.close();
  if (pair.open) pair.close('close');
  if (invite.open) invite.close();
  if (mixer.open) mixer.close();
  if (nail) return openNail(nail);
  repeat = incoming;
  mode = incoming.mode;
  manual = paused = false;
  el('play').textContent = tr('Ⅱ 暫停');
  select(mode);
  reset(incoming);
  update();
}
let last = performance.now();
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  if (document.hidden) cancelGesture();
  else dirty = true;
});
renderer.setAnimationLoop((now) => {
  if (document.hidden || contextLost) return;
  const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));
  // Measure continuous playback only. Idle editing and background tabs
  // should never lower the preview resolution. Photo capture has its own size.
  const pixels = renderer.domElement.width * renderer.domElement.height;
  if (display ? previewLimit > 1 && devicePixelRatio > 1 : pixels > 525000) {
    const stamp = performance.now();
    const intervalMs = stamp - lastSample;
    if (!lastSample || manual || paused || guests.dialog.open || draftChoice.open || invite.open || repair.open || intervalMs > 500) {
      sampleMs = sampleFrames = 0;
    } else {
      sampleMs += intervalMs;
      sampleFrames++;
      if (sampleMs >= 2000) {
        const fps = sampleFrames * 1000 / sampleMs;
        if (fps < (display ? 30 : 27)) {
          if (display) previewLimit = 1;
          else playbackPixels = Math.max(518400, Math.round(pixels * fps / 36));
          resize();
        }
        sampleMs = sampleFrames = 0;
      }
    }
    lastSample = stamp;
  }
  if (draftChoice.open || invite.open || repair.open || (!manual && (paused || guests.dialog.open))) {
    last = now;
    if (dirty) {
      renderStudio();
      dirty = false;
    }
    return;
  }
  if (steps.open) advanceStep(dt);
  if (!manual && !drag) {
    const previous = time;
    let available = dt;
    if (arrival > 0) {
      // Spend only the part of this frame needed to finish the entrance.
      available = reduceMotion.matches ? dt : Math.max(0, dt - arrival / speed);
      arrival = reduceMotion.matches ? 0 : Math.max(0, arrival - dt * speed);
      travel(arrival / travelSeconds, true);
    }
    if (!arrival && available > 0) {
      // Leave time for the liner and the celebration after it at any speed.
      const rest = mode === 1 && !calm() ? Math.max(2.8, 3.4 * Math.max(speed, peelSpeed)) : 2.8;
      const departure = duration + (streamHold || rest - travelSeconds);
      const end = streamHold
        ? departure + (reduceMotion.matches ? 0 : travelSeconds)
        : duration + rest;
      // Only the custom viewing interval uses wall time. Split a frame
      // crossing either boundary so changing speed never skips the hold.
      const work = Math.min(available, Math.max(0, duration - time) / speed);
      const hold = streamHold
        ? Math.min(available - work, Math.max(0, departure - time - work * speed))
        : 0;
      time += (available - hold) * speed + hold;
      if (time > end) {
        const overshoot = time - end;
        if (repeat) {
          reset(repeat);
          update();
        } else next();
        if (!reduceMotion.matches) {
          arrival = Math.max(0, travelSeconds - overshoot);
          travel(arrival / travelSeconds, true);
        }
      } else if (previous < duration) update();
      else if (!reduceMotion.matches && time > departure) {
        travel((time - departure) / travelSeconds, false);
      }
    }
  }
  sealFilm(dt);
  stepLiner(dt, !manual && !drag);
  reveal(Math.min(0.1, dt));
  settleSticker(dt);
  if (effects.step(Math.min(0.05, dt))) dirty = true;
  last = now;
  if (dirty) renderStudio();
  dirty = false;
});
