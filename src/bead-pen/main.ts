import {
  lang,
  local,
  labels,
  numberLabel,
  chat,
  points as pts,
  countdownLabel,
} from './locale';
import { BoardCursor } from './cursor';
import { Audience } from './audience';
import { TwitchChat, cleanChannel } from '../ring-sort/chat';
import { ChoiceVotes, parseChoice } from './chat';
import './editor.css';
import './controls.css';
import { Playlist, loopPosition } from './playlist';
import { setupEditor, submitKey } from './editor';
import {
  nextChallenge,
  packQuiz,
  unpackQuiz,
  validBest,
  type Question,
} from './challenge';
import {
  strokePose,
  beadRadius,
  capRadius,
  capLift,
  smoothStep,
  sweepPosition,
  strokeTime,
  turnFraction,
  readTime,
  resetTime,
  type Flight,
  release,
  flightHeight,
  holdFor,
  cheerPulse,
  cheerTime,
  differentIndex,
  sweepOrder,
} from './motion';
import { socketPanel, caseShadow, chromeStudio } from './materials';
import { autoplay } from './autoplay';
import { setupAudio } from './sound';
import { setupQuickMenu } from './quickMenu';
import { strokeCells, encodeDrawing, decodeDrawing } from './drawing';
import {
  award,
  liveSeconds,
  frameSeconds,
  holdAt,
  liveDraw,
  beforeReveal,
  dripShare,
  startsAtEnd,
} from './quiz';
import {
  columns,
  rows,
  cell,
  names,
  pattern,
  textPages,
  fitsBoard,
} from './art';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

import { canvas, context, recovery, showRetry, reportLoss } from './display';
const renderer = new T.WebGLRenderer({
  canvas,
  context: context!,
  alpha: true,
  antialias: false,
});
document.body.append(canvas);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.BasicShadowMap;
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 150);
function studioLight() {
  const room = new RoomEnvironment();
  const generator = new T.PMREMGenerator(renderer);
  const target = generator.fromScene(room);
  room.dispose();
  generator.dispose();
  return target;
}
let lighting = studioLight();
scene.environment = lighting.texture;
let interrupted = false;
let retryTimer: number | undefined;
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  interrupted = true;
  audienceWindow.cover();
  reportLoss();
  retryTimer = window.setTimeout(showRetry, 8000);
});
let restoreTimer: number | undefined;
canvas.addEventListener('webglcontextrestored', () => {
  // The 2D canvases come back on their own schedule. Rebuild once all have.
  clearTimeout(restoreTimer);
  restoreTimer = window.setTimeout(restoreScene, 300);
});
function restoreScene() {
  if (renderer.getContext().isContextLost()) return;
  backdropNeedsUpdate = needsRender = true;
  clearTimeout(retryTimer);
  lighting.dispose();
  lighting = studioLight();
  scene.environment = lighting.texture;
  interrupted = false;
  // Chrome keeps copying a blank snapshot of a restored canvas until its
  // backing store is reallocated, so make resize() allocate a new one.
  canvas.width = background.width = 1;
  resize();
  clock.start();
  recovery.close();
}
scene.environmentIntensity = 0.78;
camera.position.set(0, -18, 70);
camera.lookAt(0, 0, 0);
let settling = false;
let backdropNeedsUpdate = true;
let needsRender = true;
const gameName = local(
  '磁力排珠筆',
  'Magnetic Pen',
  'マグネットペン',
  '자석 펜',
);
document.querySelector('header small')!.textContent = gameName;
document.title = gameName + ' · DOT CLUB';
document.documentElement.lang = lang;
const offline = location.protocol === 'file:';
const lobbyName = local('回大廳', 'Lobby', 'ロビー', '로비');
document.querySelector('#toLobby span')!.textContent = lobbyName;
document.querySelector('#toLobby')!.setAttribute('aria-label', lobbyName);
// 離線單檔版沒有大廳可回
if (location.protocol === 'file:') document.querySelector('#toLobby')?.remove();
const copyCode = local('複製代碼', 'Copy code', 'コードをコピー', '코드 복사');
const copiedCode = local(
  '代碼已複製',
  'Code copied',
  'コピー済み',
  '복사 완료',
);
const controls = {
  play: local('Ⅱ 暫停', 'Ⅱ Pause', 'Ⅱ 停止', 'Ⅱ 멈춤'),
  next: local('下一幅', 'Next', '次へ', '다음'),
  write: local('寫字', 'Write', '書く', '쓰기'),
  draw: local('手繪', 'Draw', '描く', '그리기'),
  clear: local('清空', 'Clear', '消去', '지우기'),
  undo: local('復原', 'Undo', '戻す', '취소'),
  redo: local('重做', 'Redo', 'やり直す', '다시'),
  share: offline
    ? copyCode
    : local('複製連結', 'Copy link', 'リンク', '링크 복사'),
  replay: local('重播', 'Replay', '再生', '재생'),
  hide: local('隱藏 H', 'Hide H', '隠す H', '숨김 H'),
  schedule: local('排播', 'List', 'リスト', '목록'),
};
for (const [id, title] of Object.entries(controls))
  document.getElementById(id)!.textContent = title;
const sound = setupAudio();
let projectionChanged = false;
const audienceWindow = new Audience(
  document.getElementById('project')!,
  () => {
    projectionChanged = true;
    needsRender = true;
  },
  drawFrame,
  sound.setVisible,
);
function resize() {
  backdropNeedsUpdate = true;
  needsRender = true;
  projectionChanged = false;
  if (!interrupted) {
    const ratio = Math.min(
      Math.max(Math.min(devicePixelRatio, 2), audienceWindow.pixelRatio),
      3,
      Math.max(1, Math.sqrt(2400000 / (innerWidth * innerHeight))),
    );
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (
      canvas.clientWidth !== innerWidth ||
      canvas.clientHeight !== innerHeight ||
      canvas.width !== Math.floor(innerWidth * ratio) ||
      canvas.height !== Math.floor(innerHeight * ratio)
    )
      renderer.setSize(innerWidth, innerHeight);
  }
  const header = document.querySelector('header')!;
  const bar = document.querySelector('aside')!.hidden
    ? document.querySelector('footer')!
    : document.querySelector('aside')!;
  const top = header.getBoundingClientRect().bottom;
  const side =
    bar.classList.contains('review') &&
    matchMedia('(min-width:600px) and (max-height:440px)').matches
      ? innerWidth - bar.getBoundingClientRect().left
      : 0;
  const bottom =
    bar.offsetHeight && !side
      ? innerHeight -
        bar.getBoundingClientRect().top +
        (document.getElementById('strokeBar')!.offsetHeight ? 34 : 0)
      : 0;
  const scale = Math.max(
    39 / (innerWidth - side),
    25 / Math.max(100, innerHeight - top - bottom),
  );
  camera.right = (innerWidth * scale) / 2;
  camera.left = -camera.right;
  camera.top = (innerHeight * scale) / 2;
  camera.bottom = -camera.top;
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    side / 2,
    (bottom - top) / 2,
    innerWidth,
    innerHeight,
  );
  camera.updateProjectionMatrix();
  audienceWindow.fit({
    width: innerWidth,
    height: innerHeight,
    centerX: (innerWidth - side) / 2,
    centerY: (innerHeight + top - bottom) / 2,
    unitsPerPixel: scale,
  });
}
onresize = resize;
resize();
const key = new T.DirectionalLight(0xfff3df, 2.2);
key.position.set(-15, 22, 40);
key.castShadow = true;
Object.assign(key.shadow.camera, {
  left: -38,
  right: 38,
  top: 26,
  bottom: -26,
});
key.shadow.mapSize.set(1024, 1024);
key.shadow.normalBias = 0.035;
key.shadow.radius = 4;
scene.add(key);
function mesh(
  geometry: T.BufferGeometry,
  color: number,
  z: number,
  parent: T.Object3D = scene,
  metalness = 0,
) {
  const obj = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness: metalness ? 0.17 : 0.44,
    }),
  );
  obj.position.z = z;
  obj.castShadow = obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}
const floor = new T.Mesh(
  new T.PlaneGeometry(200, 200),
  new T.ShadowMaterial({ opacity: 0.14 }),
);
floor.position.z = -1.6;
floor.receiveShadow = true;
scene.add(floor);
mesh(new RoundedBoxGeometry(35.5, 23.5, 1.55, 6, 0.77), 0xe84c20, -0.82);
mesh(
  new RoundedBoxGeometry(35.25, 23.25, 1.2, 6, 0.58),
  0x202536,
  -0.6,
).material.roughness = 0.82;
// Corner fasteners and the inset edge give the panel a visible thickness.
for (const x of [-16.35, 16.35]) {
  for (const y of [-10.4, 10.4]) {
    const head = mesh(
      new T.CylinderGeometry(0.235, 0.25, 0.11, 24),
      0x8791a2,
      0.025,
      scene,
      0.8,
    );
    head.rotation.x = Math.PI / 2;
    head.position.set(x, y, 0.025);
    const slot = mesh(new T.BoxGeometry(0.295, 0.054, 0.012), 0x141923, 0.084);
    slot.position.set(x, y, 0.084);
    slot.rotation.z = x * y * 0.004;
  }
}
const points = Array.from(
  { length: columns * rows },
  (_, i) => new T.Vector3((i % columns) - 15, 9 - Math.floor(i / columns), 0),
);
function batch(geo: T.BufferGeometry, mat: T.Material, z: number) {
  const obj = new T.InstancedMesh(geo, mat, points.length);
  points.forEach((p, i) =>
    obj.setMatrixAt(i, new T.Matrix4().makeTranslation(p.x, p.y, z)),
  );
  scene.add(obj);
  return obj;
}
scene.add(socketPanel(columns, rows), caseShadow());
// The orthographic camera never orbits. Keep the original studio lighting,
// screws and socket bevels at full canvas resolution, but shade them once.
const stationary = scene.children.filter((object) => object !== key);
const background = document.createElement('canvas');
background.setAttribute('aria-hidden', 'true');
background.style.cssText =
  'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
document.body.append(background);
// The cached board is a separate canvas and may recover after the renderer.
background.addEventListener('contextrestored', () => {
  backdropNeedsUpdate = true;
  needsRender = true;
});
const occluder = new T.Mesh(
  new T.PlaneGeometry(35, 23),
  new T.MeshBasicMaterial({ colorWrite: false }),
);
occluder.renderOrder = -1;
const receiver = new T.Mesh(
  occluder.geometry,
  new T.ShadowMaterial({ opacity: 0.27 }),
);
receiver.receiveShadow = true;
receiver.position.z = 0.012;
scene.add(occluder, receiver);
// The holes and case are already lit. Limit the moving depth and shadow
// passes to the beads and the pen projected along the directional light.
const footprint = new T.Box2();
const planar = new T.Vector2();
const endpoint = new T.Vector3();
const damage = new T.Box2();
// Track changes to settled beads separately from the shadow receiver. Old
// beads may still light up during the completion sweep.
const shownHeight = new Float64Array(points.length);
const shownLight = new Float64Array(points.length);
function includePixel(point: T.Vector3) {
  point.project(camera);
  damage.expandByPoint(
    planar.set(
      (point.x + 1) * canvas.width * 0.5,
      (1 - point.y) * canvas.height * 0.5,
    ),
  );
}
function fitShadow() {
  if (pen.visible) {
    for (const z of [0, penLength]) {
      barrel.localToWorld(endpoint.set(0, 0, z));
      footprint.expandByPoint(planar.set(
        endpoint.x - endpoint.z * key.position.x / key.position.z,
        endpoint.y - endpoint.z * key.position.y / key.position.z,
      ));
      if (audienceWindow.open) {
        const sx = planar.x, sy = planar.y;
        includePixel(endpoint);
        includePixel(endpoint.set(sx, sy, 0));
      }
    }
  }
  footprint.expandByScalar(1.2);
  footprint.min.max(planar.set(-17.5, -11.5));
  footprint.max.min(planar.set(17.5, 11.5));
  footprint.getCenter(planar);
  receiver.position.set(planar.x, planar.y, 0.012);
  occluder.position.set(planar.x, planar.y, 0);
  footprint.getSize(planar);
  receiver.scale.set(planar.x / 35, planar.y / 23, 1);
  occluder.scale.copy(receiver.scale);
  if (audienceWindow.open) {
    // Include the barrel radius, the rubber cap and fractional screen edges.
    damage.expandByScalar(2 + canvas.width / (camera.right - camera.left));
  }
}
const beads = batch(
  new T.SphereGeometry(beadRadius, 18, 12),
  new T.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.96,
    roughness: 0.1,
    envMap: chromeStudio(),
    envMapIntensity: 1.38,
  }),
  -0.5,
);
beads.castShadow = true;
beads.count = 0;
beads.frustumCulled = false;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
reducedMotion.addEventListener('change', () => {
  needsRender = true;
});
const sheen = new T.Color();
const cheerColor = new T.Color();
const pen = new T.Group();
const strokeRotation = new T.Euler();
pen.position.set(16, -6, 1.2);
const contactOffset = new T.Group();
scene.add(contactOffset);
contactOffset.add(pen);
const barrel = new T.Group();
pen.add(barrel);
const penLength = 11.95;
function turnPen(f: number) {
  // Rotate about the barrel centre so the two ends exchange positions.
  barrel.rotation.y = Math.PI * f;
  barrel.position.set(0, 0, -penLength / 2).applyQuaternion(barrel.quaternion);
  barrel.position.z += penLength / 2;
}
function tube(
  bottom: number,
  top: number,
  z: number,
  h: number,
  color: number,
  metal = 0,
) {
  mesh(
    new T.CylinderGeometry(top, bottom, h, 48),
    color,
    z + h / 2,
    barrel,
    metal,
  ).rotation.x = Math.PI / 2;
}
tube(0.15, 0.32, 0, 0.72, 0xeeeeee, 1);
tube(0.32, 0.56, 0.72, 1.2, 0xff9511);
tube(0.56, 0.56, 1.92, 9, 0xffb410);
for (let i = 0; i < 5; i++) tube(0.58, 0.58, 2 + i * 0.29, 0.12, 0xf17a0a);
tube(0.575, 0.575, 9.85, 0.25, 0x282c39);
tube(0.56, 0.63, 10.92, 0.24, 0xcc3919);
tube(0.64, 0.64, 11.16, 0.14, 0xff7542);
const cap = mesh(
  new T.SphereGeometry(capRadius, 24, 16),
  0xe94a24,
  penLength - capRadius,
  barrel,
);
const capCenter = new T.Vector3();
function bakeBackdrop(view: T.Camera) {
  for (const object of stationary) object.visible = true;
  contactOffset.visible =
    beads.visible =
    receiver.visible =
    occluder.visible =
      false;
  renderer.render(scene, view);
  if (
    background.width !== canvas.width ||
    background.height !== canvas.height
  ) {
    background.width = canvas.width;
    background.height = canvas.height;
  }
  const ctx = background.getContext('2d')!;
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(canvas, 0, 0);
  for (const object of stationary) object.visible = false;
  contactOffset.visible =
    beads.visible =
    receiver.visible =
    occluder.visible =
      true;
  backdropNeedsUpdate = false;
}
const $ = (id: string) => document.getElementById(id)!;
const input = document.querySelector('input')!,
  speed = document.querySelector<HTMLSelectElement>('footer select')!;
input.placeholder = local('最多四字', '1–4 chars', '4文字まで', '최대 4자');
input.setAttribute('aria-label', input.placeholder);
speed.setAttribute('aria-label', local('速度', 'Speed', '速度', '속도'));
$('hide').title = local(
  $('hide').title,
  'Press H or tap to restore',
  'H またはタップで戻る',
  'H 또는 탭으로 복귀',
);
$('clear').title = local(
  $('clear').title,
  'Clear board. Undo available.',
  '消去後も元に戻せます',
  '지운 후 취소할 수 있어요',
);
const random = Math.random;
const quickMenu = setupQuickMenu(input);
function canOpenMenu() {
  return (
    !manual &&
    !playing &&
    !quizPreview &&
    !interrupted &&
    !document.body.classList.contains('clean') &&
    !document.querySelector('dialog[open]')
  );
}
speed.addEventListener('change', () => {
  needsRender = true;
});
const raised = new Set<number>(),
  heights = points.map(() => 0),
  matrix = new T.Matrix4();
const flights: (Flight | undefined)[] = Array(points.length);
const disturbedUntil = new Float64Array(points.length);
let beadClock = 0;
let cheerStart = -Infinity;
const cheerCenter = new T.Vector2();
function cheer() {
  sound.cheer();
  if (reducedMotion.matches || !raised.size) return;
  cheerCenter.set(0, 0);
  for (const id of raised) cheerCenter.add(planar.set(points[id].x, points[id].y));
  cheerCenter.divideScalar(raised.size);
  cheerStart = beadClock;
}
let lastGesture = 0;
function toggle(i: number, up: boolean, strength?: number) {
  if (raised.has(i) === up) return;
  needsRender = true;
  if (up) raised.add(i);
  else raised.delete(i);
  const now = performance.now();
  const force = strength ?? 0.54 + 0.55 * Math.exp(-(now - lastGesture) / 55);
  lastGesture = now;
  const flight = (flights[i] = release(heights[i], up, force, beadClock));
  if (up) {
    for (const offset of [-columns, -1, 1, columns]) {
      const other = points[i + offset];
      if (other && Math.abs(other.x - points[i].x) <= 1)
        disturbedUntil[i + offset] = beadClock + 0.087;
    }
  }
  sound.click(up, points[i].x, force, flight.duration);
}
let queue: number[] = [],
  up = true,
  paused = false,
  manual = false,
  custom = '',
  wait = 0;
let drawing: number[] | undefined;
const start = new T.Vector3(),
  rest = new T.Vector3(16.45, -6, 0.69);
let pace = 1,
  segmentDistance = 0;
let rhythm = -1,
  sweepSide = -1,
  hold = readTime,
  finishing = false;
let duration = 0,
  elapsed = 0,
  tilt = 0.8;
const nextLabel = autoplay();
const playlist = new Playlist();
const placeRequest = loopPosition();
const listKey = 'bead-pen:playlist';
function showList() {
  try {
    const saved = playlist.checkpoint();
    if (saved) sessionStorage.setItem(listKey, saved);
    else sessionStorage.removeItem(listKey);
  } catch {
    // Playback remains available without browser storage.
  }
  const button = $('schedule');
  button.classList.toggle('active', playlist.active);
  button.textContent = playlist.active
    ? controls.schedule +
      ' ' +
      (playlist.current < 0
        ? local('待播', 'Soon', '待機', '대기')
        : playlist.current + 1 + '/' + playlist.items.length)
    : controls.schedule;
}
setupEditor(playlist, (items, immediate) => {
  playlist.set(items, !immediate);
  drawing = undefined;
  page = 0;
  input.value = custom = '';
  if (immediate) begin();
  mode(false);
  showList();
});
let page = 0;
function autoLabel() {
  const scheduled = playlist.next();
  if (scheduled !== undefined) {
    showList();
    return scheduled;
  }
  if (!custom) return drawing ? '' : nextLabel();
  const pages = textPages(custom);
  const label = pages[page % pages.length];
  page = (page + 1) % pages.length;
  return label;
}
function begin(label = autoLabel()) {
  turnPen(0);
  rhythm = differentIndex(rhythm, 3, random());
  sweepSide = differentIndex(sweepSide, 4, random());
  pace = [0.64, 0.79, 0.94][rhythm] + random() * 0.04;
  finishing = false;
  cheerStart = -Infinity;
  flights.fill(undefined);
  disturbedUntil.fill(0);
  heights.fill(0);
  contactId = -1;
  needsRender = true;
  raised.clear();
  up = true;
  if (!playing && drawing) queue = drawing.slice();
  else if (!playing && (custom || playlist.active))
    queue = pattern(label, placeRequest(label));
  else queue = pattern(label);
  if (!queue.length) queue = pattern('73');
  hold = holdFor(queue);
  tilt = 0.42 + random() * 0.28;
  duration = wait = 0;
}
const buttons = Array.from(
  document.querySelectorAll<HTMLButtonElement>('#answers button'),
);
const progress = document.querySelector('progress')!;
let questions: Question[] = [],
  round = 0,
  score = 0,
  hits = 0,
  pick = -1,
  bonus = 0;
let playing = false,
  finished = false,
  questionTime = 0;
let questionPath: number[] = [];
let live = false;
let hostStage: 'drawing' | 'holding' | 'revealing' | 'answer' = 'drawing';
let liveNumber = 0;
let livePath = 0;
let dripClock = 0;
const host = $('host') as HTMLButtonElement;
// 聊天室作答（只讀 Twitch）
const chatForm = $('chatForm') as HTMLFormElement;
const chatChannel = $('chatChannel') as HTMLInputElement;
const chatVotes = new ChoiceVotes();
let twitch: TwitchChat | null = null;
const autoHost = $('autoHost');
$('quiz').lang = lang;
$('exit').textContent = local('離開', 'Exit', '終了', '나가기');
$('again').textContent = local('換五題', 'Play again', '次の5問', '다시 하기');
$('start').textContent = local('開始挑戰', 'Start', 'スタート', '시작');
$('live').textContent = local('直播猜圖', 'Live', '配信', '방송');
$('guess').textContent = local('猜圖挑戰', 'Quiz', '絵当て', '퀴즈');
progress.setAttribute(
  'aria-label',
  local('猜圖進度', 'Quiz progress', '進み具合', '진행도'),
);
host.title = local(
  '空白鍵揭曉或換題',
  'Space to reveal or advance',
  'スペースで正解発表・次の問題',
  '스페이스로 정답 공개 또는 다음 문제',
);
const params = new URLSearchParams(location.search);
const chatWait = $('chatWait') as HTMLSelectElement;
chatWait.title = local(
  '自動揭曉等待秒數',
  'Seconds before automatic reveal',
  '自動で正解を発表するまでの秒数',
  '자동 정답 공개 대기 시간(초)',
);
chatWait.setAttribute('aria-label', chatWait.title);
const requestedWait = params.get('wait');
if (
  requestedWait &&
  Array.from(chatWait.options).some((o) => o.value === requestedWait)
)
  chatWait.value = requestedWait;
let automatic = params.get('auto') === '1';
let countdown = 0;
function cueSeconds() {
  return hostStage === 'holding' ? Number(chatWait.value) : 4;
}
function showHosting() {
  const seconds = chatWait.value;
  autoHost.title = local(
    `停筆後等 ${seconds} 秒揭曉，展示答案 4 秒再換題`,
    `Reveal after ${seconds}s, advance after 4s`,
    `${seconds}秒後に正解発表、4秒後に次の問題`,
    `${seconds}초 후 공개, 4초 후 다음 문제`,
  );
  autoHost.textContent = automatic
    ? local('自動主持 開', 'Auto on', '自動 ON', '자동 켬')
    : local('自動主持 關', 'Auto off', '自動 OFF', '자동 끔');
  autoHost.setAttribute('aria-pressed', String(automatic));
  autoHost.classList.toggle('active', automatic);
}
showHosting();
chatWait.onchange = () => {
  showHosting();
  if (hostStage === 'holding' && automatic) {
    countdown = 0;
    updateCue();
  }
};
autoHost.onclick = () => {
  automatic = !automatic;
  countdown = 0;
  showHosting();
  if (hostStage === 'holding' || hostStage === 'answer') updateCue();
};
function updateCue() {
  const guessing = hostStage === 'holding';
  const { answer, choices } = questions[round];
  // Chat replies with numbers, so announce the winning number as well.
  const prompt = guessing
    ? chat
    : local('答案是 ', 'Answer · ', '正解は ', '정답은 ') +
      (choices.indexOf(answer) + 1) + ' ' + labels[answer];
  const left = Math.ceil(cueSeconds() - countdown);
  const cue = automatic ? ` · ${countdownLabel(left, guessing)}` : '';
  let right = '';
  if (hostStage === 'answer' && twitch) {
    const n = chatVotes.counts()[choices.indexOf(answer)];
    right = ' · ' + local(`聊天室 ${n} 人猜對`, `Chat right: ${n}`, `コメント正解 ${n}人`, `채팅 정답 ${n}명`);
  }
  // 倒數要放最後：投影畫面用最後一個「·」把它切出來
  const message = `${numberLabel(liveNumber)} · ${prompt}${right}${cue}`;
  if ($('message').textContent !== message) {
    $('message').textContent = message;
    if (guessing && automatic && left > 0 && left <= 3) sound.tick(left);
    needsRender = true;
  }
}
let drawLive = liveDraw(names.length);
function nextLive() {
  questions = [drawLive()];
  ask();
}
host.onclick = () => {
  if (hostStage === 'answer') {
    nextLive();
    return;
  }
  hostStage = 'revealing';
  needsRender = true;
  host.disabled = true;
  host.textContent = local('完成中', '…', '描画中', '그리는 중');
  $('message').textContent = local(
    '答案即將揭曉…',
    'Revealing…',
    '正解は…',
    '정답은…',
  );
};

function showVotes() {
  const counts = chatVotes.counts();
  buttons.forEach((button, i) => {
    if (twitch) button.dataset.votes = String(counts[i]);
    else delete button.dataset.votes;
  });
  needsRender = true;
}
function chatButton(status: string) {
  $('chatConnect').textContent = twitch
    ? local('中斷', 'Disconnect', '切断', '연결 끊기')
    : local('接聊天室', 'Connect chat', 'チャット接続', '채팅 연결');
  $('chatState').textContent = status;
}
function leaveChat() {
  twitch?.close();
  twitch = null;
  chatVotes.clear();
  showVotes();
  chatButton('');
  // 答案畫面上的「聊天室 N 人猜對」要跟著拿掉
  if (live && hostStage === 'answer') updateCue();
}
function joinChat() {
  const channel = cleanChannel(chatChannel.value);
  if (!channel)
    return chatButton(local('請輸入 Twitch 頻道名稱', 'Enter a Twitch channel name', 'Twitchチャンネル名を入力', 'Twitch 채널 이름을 입력하세요'));
  twitch = new TwitchChat(
    channel,
    ({ user, text }) => {
      const choice = parseChoice(text);
      if (choice < 0 || !live || hostStage === 'answer') return;
      chatVotes.cast(user, choice);
      showVotes();
    },
    (status) =>
      chatButton(
        status === 'online'
          ? local('已連線', 'Connected', '接続中', '연결됨')
          : status === 'connecting'
            ? local('連線中…', 'Connecting…', '接続しています…', '연결 중…')
            : local('斷線，重試中…', 'Retrying…', '再接続中…', '다시 연결 중…'),
      ),
  );
  showVotes();
  chatButton(local('連線中…', 'Connecting…', '接続しています…', '연결 중…'));
}
chatChannel.placeholder = local('Twitch 頻道名稱', 'Twitch channel', 'Twitchチャンネル名', 'Twitch 채널');
chatChannel.setAttribute('aria-label', chatChannel.placeholder);
chatForm.onsubmit = (e) => {
  e.preventDefault();
  if (twitch) leaveChat();
  else joinChat();
};
chatButton('');

function ask() {
  chatVotes.clear();
  showVotes();
  const { answer, choices } = questions[round];
  pick = -1;
  bonus = questionTime = 0;
  progress.value = 0;
  $('message').textContent =
    `${round + 1}/5 · ${local('越早猜中分數越高', 'Guess early for more', '早いほど高得点', '빠를수록 고득점')} · ${pts(score)}`;
  buttons.forEach((button, i) => {
    button.className = '';
    button.disabled = false;
    button.textContent = i + 1 + '  ' + labels[choices[i]];
    button.onclick = () => {
      if (pick !== -1 || wait > 0) return;
      pick = choices[i];
      sound.pick();
      bonus = pick === answer ? award(progress.value) : 0;
      button.className = 'active';
      buttons.forEach((b) => (b.disabled = true));
      $('message').textContent =
        `${local('已選', 'Your pick', '選択', '선택')} · ${labels[pick]}…`;
    };
  });
  if (live) {
    liveNumber++;
    hostStage = 'drawing';
    host.disabled = false;
    host.textContent = local('揭曉', 'Reveal', '正解', '공개');
    $('message').textContent = numberLabel(liveNumber) + ' · ' + chat;
    buttons.forEach((b) => (b.disabled = true));
  }
  begin(answer);
  // Regular viewers should not recognise a picture from its first stroke.
  if (startsAtEnd(answer, choices)) queue.reverse();
  livePath = queue.length;
  dripClock = 0;
  if (!live) questionPath = queue.slice();
}
let lastDeck: Question[] = [];
const bestKey = 'bead-pen:best';
let best = 0;
function setQuizMode(active: boolean, audience = false) {
  $('quiz').classList.remove('review');
  quizPreview = false;
  live = active && audience;
  liveNumber = 0;
  host.hidden = !live;
  chatForm.hidden = !live;
  if (!live) leaveChat();
  $('quiz').classList.toggle('audience', live);
  playing = active;
  finished = false;
  $('hide').hidden = active;
  $('quiz').hidden = !active;
  $('tools').hidden = active;
  $('answers').hidden = false;
  $('results').hidden = true;
  progress.hidden = false;
  mode(false);
}
function quiz(active: boolean, audience = false, shared?: Question[]) {
  setQuizMode(active, audience);
  if (active) {
    if (live) drawLive = liveDraw(names.length);
    questions = live ? [drawLive()] : (shared ?? nextChallenge(lastDeck));
    if (!live) lastDeck = questions;
    $('recap').replaceChildren();
    $('invite').textContent = offline
      ? copyCode
      : local('複製同題連結', 'Copy quiz link', 'リンクをコピー', '링크 복사');
    $('start').hidden = true;
    $('invite').hidden = $('again').hidden = false;
    round = score = hits = 0;
    ask();
  } else begin();
  resize();
}
function reveal() {
  const { answer, choices } = questions[round];
  if (!live) {
    const chip = document.createElement('button');
    const path = questionPath;
    const number = round + 1;
    chip.className = bonus ? 'hit' : '';
    chip.textContent = (bonus ? '✓ ' : pick < 0 ? '– ' : '× ') + labels[answer];
    chip.title = bonus
      ? pts(bonus)
      : pick < 0
        ? local('未作答', 'Skipped', '未回答', '미응답')
        : local('選了', 'Picked ', '選択 ', '선택 ') + labels[pick];
    const detail = `${numberLabel(number)} · ${chip.title} · ${local('正解', 'Answer ', '正解 ', '정답 ')}${labels[answer]}`;
    chip.setAttribute(
      'aria-label',
      local('重看', 'Replay ', '再生 ', '다시 보기 ') + detail,
    );
    chip.setAttribute('aria-pressed', 'false');
    chip.onclick = () => {
      for (const other of $('recap').children)
        other.setAttribute('aria-pressed', String(other === chip));
      $('message').textContent = detail;
      // Reuse the original cells, including the randomized board placement.
      playing = false;
      finished = false;
      quizPreview = true;
      begin(answer);
      queue = path.slice();
      resize();
    };
    $('recap').append(chip);
  }
  if (bonus) hits++;
  score += bonus;
  buttons.forEach((button, i) => {
    button.disabled = true;
    button.className =
      choices[i] === answer ? 'right' : choices[i] === pick ? 'wrong' : '';
  });
  $('message').textContent =
    `${bonus ? local('猜對了 +', 'Correct +', '正解 +', '정답 +') + bonus : pick < 0 ? local('時間到', 'Time up', '時間切れ', '시간 종료') : local('差一點', 'Miss', '残念', '아쉬워요')} · ${labels[answer]} · ${pts(score)}`;
  progress.value = 1;
  if (live) {
    hostStage = 'answer';
    countdown = 0;
    updateCue();
    host.disabled = false;
    host.textContent = local('下一題', 'Next', '次へ', '다음');
  }
  if (live || bonus) cheer();
  else sound.miss();
  wait = live ? 2.6 : 1.8;
}
function finishRound() {
  if (++round < questions.length) {
    ask();
    return;
  }
  finished = true;
  $('quiz').classList.add('review');
  needsRender = true;
  $('answers').hidden = true;
  progress.hidden = true;
  $('results').hidden = false;
  $('message').textContent =
    hits === 5
      ? local(
          '全對！點選重看',
          'Perfect! Tap to replay',
          '全問正解！タップで再生',
          '만점! 눌러서 다시 보기',
        )
      : local(
          '點選題目重看筆畫',
          'Tap to replay',
          'タップで再生',
          '눌러서 다시 보기',
        );
  // Another tab may have finished its challenge while this one was open.
  try {
    best = Math.max(best, validBest(localStorage.getItem(bestKey)));
  } catch {
    /* Keep the session record when storage is unavailable. */
  }
  const record = score > best;
  if (record) {
    if (hits >= 3) cheer();
    best = score;
    try {
      localStorage.setItem(bestKey, String(best));
    } catch {
      /* Keep this session's best. */
    }
  }
  showScore(record);
}
function showScore(record: boolean) {
  $('summary').classList.toggle('record', record);
  $('summary').textContent =
    `${hits}/5 · ${pts(score)} · ${record ? local('新紀錄！', 'New best!', '新記録！', '신기록!') : local('個人最佳 ', 'Best ', '最高 ', '최고 ') + pts(best)}`;
  resize();
}
window.addEventListener('storage', (event) => {
  if (event.key !== bestKey && event.key !== null) return;
  const previous = best;
  try {
    if (event.storageArea !== localStorage) return;
    const stored = validBest(localStorage.getItem(bestKey));
    // A delayed event must never recreate a cleared record.
    if (!stored || event.newValue === null) {
      best = stored;
      return;
    }
    best = Math.max(best, stored);
    // Two tabs can both read the same old value before either writes.
    if (stored < best && validBest(event.oldValue) === best)
      localStorage.setItem(bestKey, String(best));
  } catch {
    /* Storage may become unavailable during play. */
  }
  if (best > previous && $('quiz').classList.contains('review')) {
    showScore(false);
  }
});
$('invite').onclick = async () => {
  const url = new URL(location.href);
  url.search = '';
  url.hash = 'quiz=' + packQuiz(questions);
  try {
    await navigator.clipboard.writeText(offline ? url.hash : url.href);
    $('invite').textContent = offline
      ? copiedCode
      : local('已複製同題連結', 'Copied', 'コピー済み', '복사 완료');
  } catch {
    window.prompt(
      offline
        ? copyCode
        : local(
            '複製同題連結',
            'Copy quiz link',
            'リンクをコピー',
            '링크 복사',
          ),
      offline ? url.hash : url.href,
    );
  }
};
function previewChallenge(deck: Question[]) {
  $('quiz').hidden = false;
  $('hide').hidden =
    $('tools').hidden =
    $('answers').hidden =
    progress.hidden =
      true;
  $('results').hidden = $('start').hidden = false;
  $('invite').hidden = $('again').hidden = true;
  $('message').textContent = local(
    '好友猜圖挑戰',
    'Friend challenge',
    '友達からの挑戦',
    '친구의 도전',
  );
  $('summary').textContent = local(
    '共五題，每題七秒。越早猜中，得分越高。',
    '5 pictures, 7 seconds each. Guess early for more points.',
    '全5問、各7秒。早く当てるほど高得点。',
    '5문제, 각 7초. 빨리 맞힐수록 점수가 높아요.',
  );
  $('start').onclick = () => quiz(true, false, deck);
  quizPreview = true;
  $('live').hidden = true;
  $('schedule').hidden = true;
  begin('GO');
  resize();
}
let quizPreview = false;
$('guess').onclick = $('again').onclick = () => quiz(true);
$('live').onclick = () => quiz(true, true);
$('exit').onclick = () => quiz(false);

let contactId = -1;
let parked = 0;
function advance(dt: number) {
  if (finished) return;
  if (finishing) return;
  if (
    live &&
    automatic &&
    (hostStage === 'holding' || hostStage === 'answer')
  ) {
    countdown += dt;
    if (countdown >= cueSeconds()) {
      host.click();
      return;
    }
    updateCue();
  }
  if (live && hostStage === 'holding') {
    // Wait for the pen to leave, then let the field raise one ball at a time.
    if (parked < 1) return;
    dripClock += dt;
    const share = dripShare(dripClock, Number(chatWait.value) - 1);
    if (queue.length > 1 && 1 - queue.length / livePath < share) {
      const id = queue.shift()!;
      duration = 0;
      contactId = -1;
      toggle(id, true, 0.7);
      questionTime = Math.max(
        questionTime,
        liveSeconds * (1 - queue.length / livePath),
      );
      progress.value = questionTime / liveSeconds;
    }
    return;
  }
  if (live && hostStage === 'revealing' && parked > 0) return;
  if (live && hostStage === 'answer' && !wait) return;
  if (wait > 0) {
    wait = Math.max(0, wait - dt);
    if (!wait) needsRender = true;
    const ease = 1 - Math.exp(-10 * dt);
    pen.position.lerp(rest, ease);
    // Lift clear of the completed picture before sliding across raised beads.
    if (up && pen.position.x < rest.x - 0.1) {
      const distance = Math.hypot(
        rest.x - pen.position.x,
        rest.y - pen.position.y,
      );
      pen.position.z += ease * Math.min(0.85, distance * 0.4);
    }
    pen.rotation.x += (-1.48 - pen.rotation.x) * ease;
    pen.rotation.y *= 1 - ease;
    if (!playing && !quizPreview) {
      const spin = turnFraction(wait);
      turnPen(up ? spin : 1 - spin);
      if (spin > 0) {
        const lift = Math.sin(spin * Math.PI);
        // Lift before moving inward so the barrel clears the last column.
        pen.position.x = rest.x - 3.6 * lift * lift;
        pen.position.z = rest.z + 2.2 * lift;
      }
    }
    if (playing && !live && wait === 0) finishRound();
    return;
  }
  if (quizPreview && !queue.length) return;
  if (!queue.length) {
    if (up) {
      up = false;
      queue = sweepOrder([...raised], columns, sweepSide);
    } else begin();
  }
  const seconds = live ? liveSeconds : 7;
  if (live && hostStage === 'drawing') {
    dt = beforeReveal(questionTime, dt);
    if (questionTime + dt >= holdAt) {
      hostStage = 'holding';
      needsRender = true;
      countdown = 0;
      updateCue();
    }
  } else if (live && hostStage === 'revealing') dt *= 4;
  else if (playing && !live && pick !== -1) dt *= 3;
  if (playing) {
    questionTime += dt;
    progress.value = Math.min(1, questionTime / seconds);
  }
  // Spend remaining frame time on the next bead at high playback speeds.
  while (dt > 0 && queue.length) {
    const target = points[queue[0]];
    if (!duration) {
      start.copy(pen.position);
      elapsed = 0;
      segmentDistance = Math.hypot(target.x - start.x, target.y - start.y);
      const accent = up
        ? 1 + 0.1 * Math.cos((raised.size * Math.PI * 2) / (rhythm + 3))
        : 0.56;
      duration = playing
        ? (seconds - questionTime + dt) / queue.length
        : strokeTime(
            segmentDistance,
            up,
            pace * accent * (0.96 + 0.08 * random()),
          );
      duration = Math.max(0.001, duration);
    }
    const step = Math.min(duration - elapsed, dt);
    dt -= step;
    elapsed += step;
    const f = Math.min(1, elapsed / duration);
    // Keep the rubber pressed through short runs of vacant sockets instead
    // of turning each gap in a sweep into another high pen lift.
    const sliding = !up && start.z < 0.3 && segmentDistance <= 4;
    const pose = strokePose(f, sliding ? 1 : segmentDistance, start.z, up);
    pen.position.lerpVectors(start, target, pose.travel);
    pen.position.z = pose.z;
    contactId = queue[0];
    // Release only the addressed socket. Its neighbours remain below the detent.
    const speedRatio = playing ? 1 : parseFloat(speed.value);
    const force = Math.min(1.32, 0.46 + (0.037 * speedRatio) / duration);
    const gap = (1 - pose.travel) * segmentDistance;
    if (
      (gap < (up ? 0.56 : 0.72) && pen.position.z < (up ? 1.28 : 0.86)) ||
      f >= 1 - 1e-8
    )
      toggle(contactId, up, force);
    const ease = 1 - Math.exp(-16 * step);
    pen.rotation.x += ((up ? -0.36 : -0.27) - pen.rotation.x) * ease;
    pen.rotation.y +=
      ((up ? tilt : tilt * 0.63) +
        0.045 * Math.sin(pen.position.x * 0.25) -
        pen.rotation.y) *
      ease;
    if (f >= 1 - 1e-8) {
      contactId = -1;
      queue.shift();
      duration = 0;
      if (!queue.length) {
        finishing = true;
      }
    }
  }
}
const historyStack: number[][] = [];
const draftKey = 'bead-pen:draft';
let draft: number[] | undefined;
try {
  draft = decodeDrawing(sessionStorage.getItem(draftKey) ?? '');
} catch {
  /* Session-only memory fallback. */
}
function keepDraft() {
  if (!manual) return;
  draft = raised.size ? [...raised] : undefined;
  try {
    if (draft) sessionStorage.setItem(draftKey, encodeDrawing(draft));
    else sessionStorage.removeItem(draftKey);
  } catch {
    /* Drawing stays available in this tab. */
  }
}

const redoStack: number[][] = [];
const cursor = new BoardCursor(raised, (x, y) => {
  const point = new T.Vector3(x, y, 0).project(camera);
  return {
    x: ((point.x + 1) * innerWidth) / 2,
    y: ((1 - point.y) * innerHeight) / 2,
    diameter: innerWidth / (camera.right - camera.left),
  };
});
window.addEventListener('resize', () => cursor.update());
canvas.setAttribute(
  'aria-label',
  local(
    '磁力珠板。方向鍵移動，空白鍵切換鋼珠，Shift 加方向鍵連畫。',
    'Arrow keys move. Space toggles a bead. Shift and arrows draw.',
    '矢印で移動、スペースで玉を切り替え、Shift と矢印で連続描画。',
    '방향키로 이동, 스페이스로 구슬 전환, Shift와 방향키로 그리기.',
  ),
);
canvas.onblur = () => cursor.hide();
function historyButtons() {
  ($('undo') as HTMLButtonElement).disabled = !historyStack.length;
  ($('redo') as HTMLButtonElement).disabled = !redoStack.length;
}
function saveStroke() {
  redoStack.length = 0;
  historyStack.push([...raised]);
  if (historyStack.length > 40) historyStack.shift();
  historyButtons();
}
function restoreStroke(redo: boolean) {
  const previous = (redo ? redoStack : historyStack).pop();
  if (!previous) return;
  const destination = redo ? historyStack : redoStack;
  destination.push([...raised]);
  // An undo in the middle of a drag starts a separate undo step.
  changed = false;
  needsRender = true;
  raised.clear();
  previous.forEach((id) => raised.add(id));
  historyButtons();
  keepDraft();
  $('hint').textContent = redo
    ? local('已重做一筆', 'Stroke redone', 'やり直しました', '다시 그렸어요')
    : local('已復原一筆', 'Stroke undone', '元に戻しました', '취소했어요');
}
$('undo').onclick = () => restoreStroke(false);
$('redo').onclick = () => restoreStroke(true);
$('share').onclick = async () => {
  if (!raised.size) {
    $('hint').textContent = local(
      '先畫一幅作品再複製',
      'Draw something to share first',
      '描いてから共有できます',
      '먼저 그림을 그려 주세요',
    );
    return;
  }
  const url = new URL(location.href);
  url.search = '';
  url.hash = 'art=' + encodeDrawing([...raised]);
  try {
    await navigator.clipboard.writeText(offline ? url.hash : url.href);
    $('hint').textContent = offline
      ? copiedCode
      : local(
          '已複製作品連結，開啟就會重播',
          'Replay link copied',
          '再生リンクをコピーしました',
          '재생 링크를 복사했어요',
        );
  } catch {
    window.prompt(
      offline
        ? copyCode
        : local(
            '複製作品連結',
            'Copy replay link',
            '再生リンクをコピー',
            '재생 링크 복사',
          ),
      offline ? url.hash : url.href,
    );
  }
};
function mode(hand: boolean, pause = false) {
  manual = hand;
  cursor.hide();
  canvas.tabIndex = hand ? 0 : -1;
  $('tools').classList.toggle('manual', hand);
  $('live').hidden = hand || playing || quizPreview;
  autoHost.hidden = !live;
  chatWait.hidden = !live;
  $('redo').hidden = !hand;
  if (!hand) redoStack.length = 0;
  if (hand) {
    contactId = -1;
    finishing = false;
  }
  paused = pause;
  pen.visible = !hand;
  $('draw').hidden = hand;
  $('schedule').hidden = hand || playing || quizPreview;
  $('draw').textContent =
    draft && !drawing ? local('續畫', 'Edit', '続き', '이어서') : controls.draw;
  $('share').hidden = $('undo').hidden = !hand;
  if (!hand) historyStack.length = 0;
  historyButtons();
  $('strokeBar').hidden = $('replay').hidden = !hand;
  selectInk(true, false);
  input.hidden = $('write').hidden = hand;
  $('play').textContent = hand
    ? local('▶ 自動', '▶ Auto', '▶ 自動', '▶ 자동')
    : pause
      ? local('▶ 繼續', '▶ Play', '▶ 再開', '▶ 계속')
      : controls.play;
  resize();
}
$('play').onclick = () => {
  if (manual) {
    keepDraft();
    drawing = undefined;
    begin();
    mode(false);
  } else mode(false, !paused);
};
$('next').onclick = () => {
  drawing = undefined;
  custom = '';
  input.value = '';
  begin();
  mode(false);
};
input.oninput = () => input.setCustomValidity('');
$('write').onclick = () => {
  const text = input.value.trim();
  if (!text) {
    input.setCustomValidity(
      local(
        '請先輸入要寫的字',
        'Enter text first.',
        '文字を入力してください',
        '먼저 글자를 입력하세요',
      ),
    );
    input.reportValidity();
    return;
  }
  input.setCustomValidity(
    fitsBoard(text)
      ? ''
      : local(
          '最多四字，較長的內容請分段加入排播',
          'Up to 4 characters. Split longer text in List.',
          '4文字まで。長い文はリストで分けてください。',
          '최대 4자입니다. 긴 글은 목록에 나눠 넣어 주세요.',
        ),
  );
  if (!input.reportValidity()) return;
  playlist.stop();
  showList();
  drawing = undefined;
  page = 0;
  custom = text;
  if (matchMedia('(pointer: coarse)').matches) input.blur();
  begin();
  mode(false);
};
input.onkeydown = (e) => {
  if (submitKey(e)) $('write').click();
};
$('draw').onclick = () => {
  const source = drawing ?? draft;
  if (source) {
    needsRender = true;
    raised.clear();
    source.forEach((id) => raised.add(id));
  }
  $('hint').textContent = source
    ? local(
        '接著畫，或按清空重新開始',
        'Keep drawing or tap Clear',
        '続きを描くか、消去で最初から',
        '이어서 그리거나 지우세요',
      )
    : local(
        '從任何珠位接著寫',
        'Start on any bead',
        'どこからでも描けます',
        '어디서나 이어서 그려요',
      );
  mode(true);
};
$('clear').onclick = () => {
  if (!manual && (drawing || draft)) {
    needsRender = true;
    raised.clear();
    (drawing ?? draft)?.forEach((id) => raised.add(id));
  }
  mode(true);
  saveStroke();
  needsRender = true;
  raised.clear();
  keepDraft();
  $('hint').textContent = local(
    '在板上拖曳畫圖，按復原可還原',
    'Drag to draw · Undo to restore',
    'なぞって描く・戻すで復元',
    '드래그로 그리기 · 취소로 복원',
  );
};
$('replay').onclick = () => {
  if (!raised.size) {
    $('hint').textContent = local(
      '先在板上畫幾筆，再按重播',
      'Draw something before replaying',
      '描いてから再生してください',
      '먼저 그림을 그려 주세요',
    );
    return;
  }
  keepDraft();
  playlist.stop();
  showList();
  drawing = [...raised];
  custom = input.value = '';
  begin('');
  mode(false);
};
const hide = () => {
  if (!playing && !quizPreview) {
    document.body.classList.toggle('clean');
    cursor.hide();
    resize();
  }
};
$('hide').onclick = hide;
onkeydown = (e) => {
  if (
    interrupted ||
    document.querySelector('dialog[open]') ||
    e.target === input ||
    e.target === chatChannel ||
    // The advertised reveal key still works after choosing a wait time.
    (e.target === chatWait && !(live && e.code === 'Space'))
  )
    return;
  if (manual) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      restoreStroke(e.shiftKey);
      return;
    }
    if (e.target === canvas || e.key.startsWith('Arrow')) {
      if (e.target !== canvas) canvas.focus({ preventScroll: true });
      if (
        cursor.key(e, (id, add) => {
          saveStroke();
          toggle(id, add);
          keepDraft();
        })
      ) {
        $('hint').textContent = local(
          '方向鍵移動 · 空白鍵放珠或擦除 · Shift 連畫',
          'Arrows move · Space toggles · Shift draws',
          '矢印で移動・空白で切替・Shiftで描く',
          '방향키 이동 · 스페이스 전환 · Shift 그리기',
        );
        return;
      }
    }
  }
  if (e.repeat) return;
  if (e.key === '?' && canOpenMenu()) {
    quickMenu();
    return;
  }
  if (e.key === 'Escape') {
    if (document.body.classList.contains('clean')) hide();
    else if (playing || quizPreview) $('exit').click();
    else if (manual) $('play').click();
    return;
  }
  if (
    !manual &&
    !playing &&
    !quizPreview &&
    e.code === 'Space' &&
    (e.target === document.body || e.target === canvas)
  ) {
    e.preventDefault();
    $('play').click();
    return;
  }
  if (
    live &&
    e.code === 'Space' &&
    e.target !== $('exit') &&
    e.target !== $('sound') &&
    e.target !== $('project')
  ) {
    e.preventDefault();
    host.click();
    return;
  }
  if (playing && /^[123]$/.test(e.key)) buttons[Number(e.key) - 1].click();
  if (e.key.toLowerCase() === 'h') hide();
};
let ink = true,
  paint = true,
  changed = false,
  last: T.Vector3 | undefined;
$('ink').textContent = local('寫入', 'Draw', '描く', '그리기');
$('rub').textContent = local('擦除', 'Erase', '消す', '지우기');
function selectInk(write: boolean, clear = true) {
  ink = write;
  $('ink').setAttribute('aria-pressed', String(write));
  $('rub').setAttribute('aria-pressed', String(!write));
  $('cursor').classList.toggle('erasing', !write);
  canvas.style.cursor = manual ? 'crosshair' : '';
  if (clear) $('hint').textContent = '';
}
$('ink').onclick = () => selectInk(true);
$('rub').onclick = () => selectInk(false);
// A fast drag can suppress the browser's next emulated mouse click. Handle
// a deliberate single-finger tap here, cancelling only its synthetic click.
for (const id of ['ink', 'rub', 'clear', 'undo', 'redo']) {
  const button = $(id);
  let start: Touch | undefined;
  button.addEventListener('touchstart', (event) => {
    start = event.touches.length === 1 ? event.touches[0] : undefined;
  }, { passive: true });
  button.addEventListener('touchend', (event) => {
    const from = start, to = event.changedTouches[0];
    start = undefined;
    if (!from || !to || event.touches.length || !event.cancelable ||
        from.identifier !== to.identifier ||
        Math.hypot(to.clientX - from.clientX, to.clientY - from.clientY) > 10 ||
        document.elementFromPoint(to.clientX, to.clientY) !== button) return;
    event.preventDefault();
    button.click();
  }, { passive: false });
}
function applyCell(id: number) {
  if (raised.has(id) === paint) return;
  // A stroke can start on a long run of existing beads. Take the snapshot
  // on its first real change so a tap on a filled cell preserves redo.
  if (!changed) saveStroke();
  changed = true;
  toggle(id, paint);
}
function boardPoint(e: PointerEvent) {
  const ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    ),
    camera,
  );
  return ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 0, 1)),
    new T.Vector3(),
  );
}
function drag(e: PointerEvent) {
  if (!manual || !e.isPrimary) return;
  const p = boardPoint(e);
  if (!p) return;
  if (!canvas.hasPointerCapture(e.pointerId)) {
    if (e.pointerType === 'mouse') cursor.show(Math.round(p.x), Math.round(p.y));
    return;
  }
  if (!last) {
    const id = cell(Math.round(p.x), Math.round(p.y));
    if (id < 0) return;
    applyCell(id);
  } else {
    for (const id of strokeCells(last, p)) applyCell(id);
  }
  cursor.show(Math.round(p.x), Math.round(p.y), e.pointerType === 'touch');
  last = p;
}
let tap: PointerEvent | undefined;
canvas.onclick = (e) => {
  const start = tap;
  tap = undefined;
  if (
    start &&
    e.button === 0 &&
    canOpenMenu() &&
    Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 10
  )
    quickMenu();
};
canvas.onpointerdown = (e) => {
  tap = undefined;
  if (document.body.classList.contains('clean')) {
    hide();
    return;
  }
  if (e.isPrimary && e.button === 0 && canOpenMenu()) {
    const point = boardPoint(e);
    if (point && cell(Math.round(point.x), Math.round(point.y)) >= 0) tap = e;
  }
  if (manual && e.isPrimary && e.button === 0) {
    $('hint').textContent = '';
    paint = ink;
    changed = false;
    last = undefined;
    canvas.setPointerCapture(e.pointerId);
    drag(e);
  }
};
canvas.onpointermove = drag;
canvas.onpointerleave = () => cursor.hide();
canvas.onfocus = () => {
  if (manual && canvas.matches(':focus-visible')) cursor.show(0, 0);
};

canvas.onlostpointercapture = () => {
  cursor.hide();
  if (changed) keepDraft();
};
window.addEventListener('pagehide', keepDraft);
function openLink(initial: boolean) {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const deck = unpackQuiz(fragment.get('quiz') ?? '');
  const art = decodeDrawing(fragment.get('art') ?? '');
  if (!initial) {
    // Unrelated anchors and malformed links must not interrupt an active game.
    if (location.hash && !deck && !art) return;
    keepDraft();
    for (const dialog of document.querySelectorAll<HTMLDialogElement>(
      'dialog[open]',
    )) {
      if (dialog !== recovery) dialog.close();
    }
    last = tap = undefined;
    document.body.classList.remove('clean');
    input.value = custom = '';
    page = 0;
    playlist.stop();
    showList();
    $('recap').replaceChildren();
    drawing = undefined;
    setQuizMode(false);
  }
  drawing = deck ? undefined : art;
  $('draw').textContent =
    draft && !drawing ? local('續畫', 'Edit', '続き', '이어서') : controls.draw;
  const asked = params.get('chat');
  if (params.get('live') === '1' || asked) {
    quiz(true, true);
    if (asked) {
      chatChannel.value = asked;
      joinChat();
    }
    return;
  }
  if (deck) return previewChallenge(deck);
  const navigation = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined;
  if (initial && !drawing) {
    try {
      if (navigation?.type === 'reload')
        playlist.restore(sessionStorage.getItem(listKey) ?? '');
      if (!playlist.active) sessionStorage.removeItem(listKey);
    } catch {
      // Private windows may block session storage.
    }
  }
  if (playlist.active) begin();
  else begin('73');
  if (params.get('clean') === '1') hide();
}
openLink(true);
if (offline) {
  const paste = document.createElement('button');
  paste.textContent = local('貼上代碼', 'Load code', 'コード入力', '코드 입력');
  $('quickMenu').insertBefore(paste, $('quickMenu').lastElementChild);
  paste.onclick = () => {
    const code = window.prompt(paste.textContent ?? '')?.trim();
    if (!code) return;
    if (
      !(code.startsWith('#art=') && decodeDrawing(code.slice(5))) &&
      !(code.startsWith('#quiz=') && unpackQuiz(code.slice(6)))
    ) {
      window.alert(
        local('代碼無效', 'Invalid code', '無効なコード', '잘못된 코드'),
      );
      return;
    }
    if (location.hash === code) openLink(false);
    else location.hash = code;
  };
}
window.addEventListener('hashchange', () => openLink(false));
const clock = new T.Clock();
document.addEventListener('visibilitychange', () => {
  clock.start();
  if (document.hidden) keepDraft();
  else needsRender = true;
});
let boot = document.getElementById('boot');
renderer.setAnimationLoop(() => {
  if (!document.hidden) drawFrame();
});
function drawFrame() {
  if (interrupted) return;
  // Reallocate only between frames, after the audience layout has settled.
  if (projectionChanged) resize();
  const dt = frameSeconds(clock.getDelta(), live);
  // Only the host can answer solo questions, even when the popup supplies frames.
  if (
    playing &&
    !live &&
    !finished &&
    (document.hidden || $('mixer').hasAttribute('open'))
  )
    return;
  beadClock += dt;
  if (!manual && !paused) advance(playing ? dt : dt * parseFloat(speed.value));
  // Lift the pen out of the silhouette during chat time. Keep its logical
  // contact intact so reveal resumes at the exact interrupted stroke.
  const previousPark = parked;
  const park = live && hostStage === 'holding';
  parked = !live || reducedMotion.matches
    ? Number(park)
    : T.MathUtils.clamp(parked + (park ? dt : -dt) / 0.32, 0, 1);
  if (parked !== previousPark) needsRender = true;
  const moving =
    !manual &&
    !paused &&
    !finished &&
    !(quizPreview && !queue.length && !wait) &&
    !(live && (hostStage === 'holding' || (hostStage === 'answer' && !wait)));
  if (!moving && !needsRender && !settling) return;
  settling = false;
  needsRender = false;
  let count = 0;
  // Keep motion coordinates independent of the rendered rubber end. When
  // tilted, its round contact patch lies off the centreline of the pencil.
  contactOffset.position.set(0, 0, 0);
  if (parked) {
    const slide = smoothStep(parked);
    strokeRotation.copy(pen.rotation);
    pen.rotation.x += (-1.45 - pen.rotation.x) * slide;
    pen.rotation.y *= 1 - slide;
    contactOffset.position.set(
      (16.6 - pen.position.x) * slide,
      (-6 - pen.position.y) * slide,
      2.5 * Math.sin(Math.PI * parked) + 0.4 * slide,
    );
  }
  const erasing = !up && pen.visible && barrel.rotation.y === Math.PI;
  if (erasing) {
    cap.getWorldPosition(capCenter);
    const pressure = smoothStep((pen.rotation.x + 1.48) / 1.21);
    contactOffset.position.copy(pen.position).sub(capCenter);
    contactOffset.position.z += capRadius;
    contactOffset.position.multiplyScalar(pressure);
    capCenter.add(contactOffset.position);
  }
  let lift = 0;
  const sweep =
    !manual && !playing && !quizPreview && up && wait > 0
      ? sweepPosition(
          (wait * readTime) / hold,
          parseFloat(speed.value),
          reducedMotion.matches,
        )
      : Infinity;
  let inFlight = false;
  footprint.makeEmpty();
  damage.makeEmpty();
  const projecting = audienceWindow.open;
  const cheerAge = beadClock - cheerStart;
  const cheering = cheerAge < cheerTime;
  if (cheering) settling = true;
  points.forEach(({ x, y }, i) => {
    const goal = raised.has(i) ? 1 : 0;
    const flight = flights[i];
    let h = goal;
    if (
      flight &&
      Number(flight.up) === goal &&
      beadClock - flight.start < flight.duration + 0.11
    ) {
      h = flightHeight(flight, beadClock, reducedMotion.matches);
      inFlight = true;
      settling = true;
    } else if (flight) flights[i] = undefined;
    const ripple = disturbedUntil[i] - beadClock;
    if (!goal && !flight && ripple > 0 && !reducedMotion.matches) {
      h = 0.15 * (ripple / 0.087) * (0.8 + 0.2 * Math.cos(110 * ripple));
      settling = true;
    }
    if (
      !goal &&
      !flight &&
      contactId >= 0 &&
      !parked &&
      up &&
      pen.position.z < 1.7 &&
      !reducedMotion.matches
    ) {
      const distance2 = (x - pen.position.x) ** 2 + (y - pen.position.y) ** 2;
      if (distance2 < 2.56) {
        const field = (1 - distance2 / 2.56) ** 2;
        const vibration = 0.82 + 0.18 * Math.sin(beadClock * 112 + i);
        h = Math.max(h, field * vibration * (i === contactId ? 0.33 : 0.16));
      }
    }
    let pulse = 0;
    if (cheering && !flight) {
      pulse = cheerPulse(Math.hypot(x - cheerCenter.x, y - cheerCenter.y), cheerAge);
      // Keep the answer raised and silver. Only the empty sockets ripple.
      if (!goal) h = Math.max(h, 0.4 * pulse);
    }
    heights[i] = h;
    const light = h ? Math.max(0, 1 - Math.abs(x + y * 0.38 - sweep) / 5) : 0;
    if (projecting && (flight || pulse || shownHeight[i] !== h || shownLight[i] !== light)) {
      includePixel(endpoint.set(x, y, 0));
      shownHeight[i] = h;
      shownLight[i] = light;
    }
    if (!h) return;
    footprint.expandByPoint(planar.set(x, y));
    const contact =
      flight?.struck && flight.up && !reducedMotion.matches
        ? Math.exp(
            -48 * Math.max(0, beadClock - flight.start - flight.duration),
          )
        : 0;
    const reflection = 0.25 + 0.75 * smoothStep(h) + 0.48 * contact;
    sheen.setRGB(
      reflection + 3.5 * light,
      reflection + light,
      reflection - 0.8 * light * h,
    );
    if (pulse && goal) sheen.multiplyScalar(1 + 0.9 * pulse);
    else if (pulse) {
      cheerColor.setHSL(((x + y) / 34 + cheerAge * 0.5 + 2) % 1, 1, 0.55);
      sheen.lerp(cheerColor.multiplyScalar(2.6), Math.min(1, pulse * 1.2));
    }
    beads.setColorAt(count, sheen);
    const z = -0.5 + 0.89 * h;
    if (erasing)
      lift = Math.max(
        lift,
        capLift(capCenter.x - x, capCenter.y - y, capCenter.z - z),
      );
    beads.setMatrixAt(count++, matrix.makeTranslation(x, y, z));
  });
  contactOffset.position.z += lift;
  if (finishing && !inFlight) {
    finishing = false;
    if (playing) reveal();
    else wait = up ? hold : resetTime;
  }
  beads.count = count;
  if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
  if (count) beads.instanceMatrix.needsUpdate = true;
  const repaint = backdropNeedsUpdate;
  if (backdropNeedsUpdate) bakeBackdrop(camera);
  fitShadow();
  renderer.render(scene, camera);
  if (parked) pen.rotation.copy(strokeRotation);
  if (boot) {
    boot.remove();
    boot = null;
  }
  if (audienceWindow.open) {
    audienceWindow.paint(
      canvas,
      background,
      damage,
      repaint,
      live
        ? {
            stage: hostStage,
            round: numberLabel(liveNumber),
            timed: automatic && (hostStage === 'holding' || hostStage === 'answer'),
            message: $('message').textContent ?? '',
            labels: buttons.map((b) => (b.textContent ?? '') + (b.dataset.votes ? ' · ' + b.dataset.votes : '')),
            // While chat answers, the bar is the time left to reply.
            progress:
              automatic && hostStage === 'holding'
                ? Math.max(0, 1 - (Math.floor(countdown) + 1) / cueSeconds())
                : 1,
            timing:
              hostStage === 'answer' ||
              (automatic && hostStage === 'holding'),
            urgent:
              automatic &&
              hostStage === 'holding' &&
              Math.ceil(cueSeconds() - countdown) <= 3,
            correct:
              hostStage === 'answer'
                ? questions[round].choices.indexOf(questions[round].answer)
                : -1,
          }
        : undefined,
    );
  }
}
