import { languagePicker } from '../../src/i18n/tr.ts';
import { tr, localize } from './lang.js';
import { record, describe, previewGroup } from './recap.js';
import { newOrder, fillOrder, playHint } from './orders.js';
import { lastPick, approach } from './finale.js';
import { reserve } from './reserve.js';
import { bakeDishes, projectShadows, kernelMaterial } from './lighting.js';
let order = newOrder();
import { makeLens, dish } from './lens.js';
import { layout, award, recipes as pairs } from './rounds.js';
import { setCarried } from './physics.js';
import { soundscape } from './soundscape.js';
import { surface, walnut } from './surface.js';
import { makeJuice } from './juice.js';
import { makeSounds } from './sounds.js';
import { appendPoint, strokeTarget } from './stroke.js';
import {
  initPhysics,
  makeTray,
  dt,
  scoreGrain,
  separateSticks,
  settle,
  stepTray,
} from './physics.js';
import * as T from 'three';

localize();
const rand = Math.random,
  tau = Math.PI * 2,
  sin = Math.sin,
  cos = Math.cos;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const mix = (a, b, f) => a + (b - a) * f;
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 40);
camera.position.z = 20;
const canvas3d = document.createElement('canvas');
const context = canvas3d.getContext('webgl2', {
  alpha: false,
  antialias: false,
  // Low-latency canvases may show a frame before it is finished, which
  // reads as flicker. A steady picture matters more than a few milliseconds.
  desynchronized: false,
});
const renderer = new T.WebGLRenderer({ canvas: canvas3d, context });
document.body.prepend(renderer.domElement);
function resize() {
  // Wide screens keep every control beside the food, so the table can use
  // the full height. challenge.css switches to columns at the same ratio.
  const wide = innerWidth / innerHeight >= 1.5;
  const h = wide
    ? 8.7
    : Math.max(
        10,
        (8.4 * innerHeight) / Math.max(innerHeight * 0.68, innerHeight - 144),
        (8.6 * innerHeight) / innerWidth,
        innerWidth >= innerHeight
          ? (8.4 * innerHeight) / Math.max(innerWidth * 0.56, innerWidth - 228)
          : (8.4 * innerHeight) / Math.max(innerHeight * 0.46, innerHeight - 322),
      );
  camera.top = h / 2;
  camera.bottom = -h / 2;
  camera.right = (h * innerWidth) / innerHeight / 2;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
scene.add(new T.HemisphereLight(0xfff9ee, 0xffd9b2, 1.53));
const light = new T.DirectionalLight(0xfff2d9, 2.25);
light.position.set(-5, 6, 9);
scene.add(light);
function mesh(geo, color, parent = scene, roughness = 0.55) {
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness }));
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
// Oiled walnut with the window light and corner falloff baked in.
const table = mesh(new T.PlaneGeometry(26, 26), 0xffffff);
table.material.dispose();
table.material = new T.MeshBasicMaterial({ map: walnut() });
table.castShadow = false;
// Draw the opaque tabletop last so covered pixels fail the depth test.
table.renderOrder = 1;
const glow = new T.PointLight(0xffefcd, 18, 12);
glow.position.set(-2, 2, 5);
scene.add(glow);

const wood = surface('wood');
const sticks = [-1, 1].map(() => {
  const g = new T.Group();
  scene.add(g);
  function section(y, len, r1, r2, color) {
    const m = mesh(new T.CylinderGeometry(r1, r2, len, 24), color, g, 0.32);
    if (len > 1) {
      m.material.map = wood;
      m.material.bumpMap = wood;
      m.material.bumpScale = 0.0015;
    }
    m.position.y = -y - len / 2;
  }
  section(0, 3.6, 0.046, 0.081, 0xc48a51);
  section(3.6, 10, 0.081, 0.126, 0x62261e);
  for (const d of [3.6, 3.72, 3.77, 4.4])
    section(d, 0.029, 0.087, 0.087, 0xefbb62);
  return g;
});
const types = [
  [tr('白米'), 0xffefd0, 0.112, 0.039, 0.036],
  [tr('玉米'), 0xffb315, 0.117, 0.096, 0.071],
  [tr('紅扁豆'), 0xff6924, 0.086, 0.082, 0.042],
  [tr('綠豆'), 0x91ac49, 0.09, 0.066, 0.063],
  [tr('赤豆'), 0xa22f28, 0.112, 0.074, 0.072],
  [tr('黑米'), 0x503444, 0.11, 0.041, 0.037],
  [tr('豌豆'), 0x89bf38, 0.092, 0.091, 0.09],
  [tr('黃豆'), 0xf2bd61, 0.097, 0.085, 0.078],
];
const count = 268;
const underlay = reserve(scene, types);
// A mesh per grain would keep Euler/quaternion observers running for
// every rigid pose. Only the batch matrix needs the solver's quaternion.
const pose = new T.Matrix4();
const rotation = new T.Quaternion();
const scale = new T.Vector3();
const grains = types.map(([, color], i) => {
  const geo = new T.SphereGeometry(1, i < 2 ? 14 : 10, 8);
  const p = geo.attributes.position;
  if (i === 1) {
    const round = (x) => Math.sign(x) * Math.abs(x) ** 0.68;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j);
      p.setXYZ(
        j,
        round(x),
        round(p.getY(j)) * (0.91 + 0.24 * x),
        round(p.getZ(j)),
      );
    }
    geo.computeVertexNormals();
  }
  const material = kernelMaterial(color, i < 2 ? surface(i) : null, [0.24, 0.58, 0.1][i] ?? 0.24);
  const m = new T.InstancedMesh(geo, material, count);
  m.frustumCulled = false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(m);
  return m;
});
const el = (id) => document.getElementById(id);
let round = 0,
  pace = 1,
  paused = false,
  tray,
  particles,
  finale,
  stroke,
  clock,
  drag;
const cursor = { x: 0, y: 0, z: 1, gap: 0.4 };
let pair;
let board = [],
  previous = null,
  moment,
  replay = false,
  bundle = false,
  started = false,
  waiting = 0,
  closing = 0,
  streaming = false,
  idle = 0;
function reset() {
  let index = 0;
  if (!replay) board = [];
  function deal() {
    if (mode !== 'play') return rand();
    if (replay) return board[index++];
    const value = rand();
    board.push(value);
    return value;
  }
  moment = null;
  if (mode !== 'play') previous = null;
  clearTouch();
  order = newOrder();
  grip = null;
  releaseSteps = 0;
  pending.length = 0;
  hover = null;
  flight = [];
  roundTime = 0;
  burstTime = 0;
  if (mode === 'watch') lens.release();
  else lens.clear();
  run = { chain: 0, bonus: 0 };
  tray?.world.free();
  tray = makeTray();
  clock = 0;
  finale = null;
  stroke = null;
  drag = null;
  Object.assign(cursor, { x: 0, y: 0, z: 1, gap: 0.4 });
  pair = mode === 'watch' ? pairs[round++ % pairs.length] : pairs[0];
  el('next').textContent = tr`${types[pair[0]][0]}・${types[pair[1]][0]}` + ' ↻';
  document.querySelector('header span').textContent = tr`第 ${round} 輪`;
  grains.forEach((m) => (m.count = 0));
  // Stagger the layers so the initial pour starts without interpenetration.
  const cells = layout(mode === 'watch' ? round : 1);
  underlay.fill(cells, pair, mode === 'watch', round);
  for (let j = cells.length - 1; j > 0; j--) {
    const k = Math.floor(deal() * (j + 1));
    [cells[j], cells[k]] = [cells[k], cells[j]];
  }
  particles = Array.from({ length: count }, (_, i) => {
    const [x, y] = cells[i % cells.length],
      layer = Math.floor(i / cells.length);
    const k = pair[deal() < 0.54 ? 0 : 1],
      m = grains[k],
      index = m.count++;
    const scale = 1.03 + deal() * 0.15;
    const size = types[k].slice(2).map((v) => v * scale);
    const body = tray.add(
      k,
      size,
      [
        x + 0.11 * sin(layer * 2) + (deal() - 0.5) * 0.1,
        y + 0.11 * cos(layer * 2) + (deal() - 0.5) * 0.1,
        0.16 + layer * 0.25 + deal() * 0.04,
      ],
      deal() * tau,
    );
    const shade = 0.68 + deal() * 0.43,
      warm = 0.06 * sin(shade * 97);
    m.setColorAt(
      index,
      new T.Color(shade * (1 + warm), shade, shade * (1 - warm)),
    );
    return {
      k,
      index,
      size,
      body,
      center: body.translation(),
      asleep: false,
      poseDirty: true,
    };
  });
  for (const m of grains) {
    m.visible = m.count > 0;
    if (m.visible) m.instanceColor.needsUpdate = true;
  }
}
let mode = 'watch',
  remaining = 30;
const hud = el('hud');
function write(id, text) {
  if (el(id).textContent !== text) el(id).textContent = text;
}
const zones = [-1, 1].map((side) => {
  const z = dish(side);
  scene.add(z);
  return z;
});
bakeDishes(renderer, scene, zones);
const juice = makeJuice(scene, camera, zones);
const updateShadows = projectShadows(scene, grains, sticks);
let warmth = 0,
  lastSecond = 30,
  target = 0;
const tallyPoint = { x: 0, y: 0, z: 0 };
function tally() {
  const bins = [
    { right: 0, wrong: 0 },
    { right: 0, wrong: 0 },
  ];
  let good = 0,
    bad = 0;
  for (const p of particles) {
    if (p.broken || grip?.items.includes(p)) continue;
    const { x, y, z } = p.body.translation(tallyPoint);
    if (z > 0.28) continue;
    const value = scoreGrain(pair.indexOf(p.k), x, y);
    if (value) bins[x < 0 ? 0 : 1][value > 0 ? 'right' : 'wrong']++;
    if (value > 0) good++;
    if (value < 0) bad++;
  }
  return {
    good,
    bad,
    bins,
    points: Math.max(0, good * 2 - bad + run.bonus + order.extra),
  };
}
function readBest() {
  try {
    return Number(localStorage.getItem('grainGripBest')) || 0;
  } catch {
    return 0; // Storage may be disabled in a stream overlay.
  }
}
function invite() {
  const best = readBest();
  write('join', best ? tr`最高 ${best} 分 · 換你夾 30 秒` : tr('換你夾一盤 · 30 秒'));
}
function report() {
  if (mode === 'play') {
    const hint = playHint(order, run.chain);
    write('hint', hint);
  }

  const { bins, points } = tally();
  bins.forEach(({ right, wrong }, i) => {
    const text =
      (i ? tr('玉米') : tr('白米')) + '  ' + right + (wrong ? '  ' + tr`錯${wrong}` : '');
    write(i ? 'corn' : 'rice', text);
  });
  write('time', String(Math.ceil(remaining)));
  write('score', String(points));
  const goal = mode === 'play' ? target : 0;
  write('goal', goal ? (points > goal ? tr`超越最佳 ${goal}` : tr`最佳 ${goal}`) : '');
  el('board').classList.toggle('ahead', goal > 0 && points > goal);
  write('streak', run.chain ? tr`${run.chain} 連夾` : '');
  hud.classList.toggle('soon', mode === 'play' && remaining <= 10);
  const second = Math.ceil(remaining);
  if (mode === 'play' && second !== lastSecond) {
    lastSecond = second;
    if (second <= 5 && second > 0) {
      juice.beat(el('time'));
      if (enabled) sounds.cue('tick', 6 - second, 0, 0, false);
    }
  }
  if (mode === 'finish') {
    const best = readBest();
    try {
      localStorage.setItem('grainGripBest', String(Math.max(best, points)));
    } catch {
      /* The round still counts when nothing can be stored. */
    }
    write('hint', '');
    el('record').classList.toggle('best', points > best);
    write(
      'record',
      points > best
        ? best
          ? tr('新紀錄！')
          : tr('第一盤，記下來了')
        : points === best && points
          ? tr('追平最佳紀錄')
          : best
            ? tr`差 ${best - points + 1} 分破紀錄`
            : tr('這盤沒夾到，再試一次'),
    );
    write('total', tr`${points} 分`);
  }
}
function changeMode(next) {
  const finished = next === 'finish';
  const playing = next === 'play';
  clearTouch();
  document.body.classList.toggle('playing', next !== 'watch');
  el('join').hidden = next !== 'watch';
  el('lesson').hidden = el('bundle').hidden = !playing;
  el('recap').hidden = !finished;
  el('preview').hidden = true;
  mode = next;
  const watch = next === 'watch';
  if (playing) target = readBest();
  started = false;
  waiting = closing = 0;
  idle = 12;
  el('lesson').classList.remove('done');
  if (playing && document.body.classList.contains('clean')) {
    streaming = true;
    clean();
  }
  if (watch) {
    invite();
    if (streaming && !document.body.classList.contains('clean')) clean();
    streaming = false;
    write('exit', tr('回到觀賞'));
  }

  hud.hidden = watch;
  el('next').hidden = el('speed').hidden = el('hide').hidden = !watch;
  el('exit').hidden = watch;
  el('pause').hidden = next === 'finish';
  el('play').textContent = watch
    ? tr('挑戰')
    : next === 'finish'
      ? tr('換一盤')
      : tr('重來');
  if (next === 'finish') {
    pending.length = 0;
    endGrip('drop');
    drag = null;
    report();
    const score = tally();
    el('moment').textContent = describe(moment);
    const delta = score.points - (previous?.points ?? 0);
    el('compare').textContent =
      (previous
        ? tr`上次 ${previous.points} 分（${(delta > 0 ? '+' : '') + delta}）`
        : tr`正確 ${score.good} · 錯碗 ${score.bad}`);
    previous = score;
    return;
  }
  paused = false;
  el('pause').textContent = tr('暫停');
  remaining = 30;
  if (!watch) {
    document.body.classList.remove('clean');
  }
  reset();
  if (!watch) report();
}
el('join').onclick = () => {
  // The invitation hides the sound control. The press is a user gesture,
  // so begin with sound unless this viewer has already chosen silence.
  if (!enabled && !muted) el('sound').click();
  el('play').onclick();
};
el('play').onclick = () => {
  previous = null;
  changeMode('play');
};
el('again').onclick = () => {
  replay = true;
  changeMode('play');
  replay = false;
};
el('bundle').onclick = () => {
  bundle = !bundle;
  el('bundle').setAttribute('aria-pressed', String(bundle));
  el('bundle').textContent = bundle ? tr('一撮 ⇄ 單粒') : tr('單粒 ⇄ 一撮');
};
el('exit').onclick = () => changeMode('watch');

el('play').disabled = true;
initPhysics().then(() => {
  el('play').disabled = false;
  changeMode('watch');
  renderer.setAnimationLoop(frame);
});
let audio,
  sounds,
  muted = false,
  enabled = false;
let releaseSteps = 0;
let grip = null,
  run = { chain: 0, bonus: 0 },
  flight = [],
  roundTime = 0,
  burstTime = 0;
const pending = [];
let hover = null;
const guide = new T.Mesh(
  new T.RingGeometry(0.155, 0.18, 40),
  new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.88,
    depthTest: false,
  }),
);
guide.renderOrder = 3;
scene.add(guide);
const rings = Array.from({ length: 4 }, () => {
  const m = new T.Mesh(guide.geometry, guide.material);
  m.renderOrder = 3;
  scene.add(m);
  return m;
});
const preview = el('preview');
function aim() {
  for (const m of rings) m.visible = false;
  preview.hidden = true;
  guide.visible = false;
  if (mode !== 'play' || paused) return;
  if (grip?.still && drag && grip.age > 0.65) {
    guide.visible = true;
    guide.position.set(cursor.x, cursor.y, 1);
    guide.material.color.set(0xff754d);
    guide.scale.setScalar(1 + (1.35 - grip.age) * 1.6);
  } else if ((drag && drag.start) || (!drag && hover)) {
    const hit = drag ? drag.hit : nearby(hover, 0.245);
    if (!hit) return;
    const group = drag?.bundle ?? (bundle || hover.shift);
    const picks = drag?.selection ?? previewGroup(particles, hit, group);
    const risky = hit.d > slipLimit(picks.length);
    const text =
      (hit.p.k ? tr('玉米 → 右碗') : tr('白米 → 左碗')) +
      ' · ' +
      tr`${picks.length} 粒` +
      (risky ? tr(' · 太偏會滑') : picks.length > 1 ? tr(' · 慢慢移') : '');
    write('preview', text);
    preview.hidden = false;
    preview.classList.toggle('warn', risky);
    for (let i = 1; i < picks.length; i++) {
      const m = rings[i - 1];
      m.visible = true;
      const q = picks[i].body.translation();
      m.position.set(q.x, q.y, 1);
    }
    guide.visible = true;
    guide.scale.setScalar(1);
    guide.position.set(hit.v.x, hit.v.y, 1);
    guide.material.color.set(hit.d > 0.155 ? 0xffbd62 : 0xa0ffdc);
  }
}
const lens = makeLens(renderer, scene, camera);
const chips = Array.from({ length: 9 }, () =>
  mesh(new T.IcosahedronGeometry(0.04), 0xffd58c),
);
function cue(kind, at = cursor) {
  const label = {
    hold: tr('夾穩'),
    served: tr('點單完成 +3'),
    pressure: tr('快移動，要碎了'),
    slip: tr('滑落'),
    crush: tr('夾碎'),
    bowl: tr('落碗'),
    break: tr('再來一次'),
    right: tr`${run.chain} 連夾`,
  }[kind];
  if (['hold', 'slip', 'crush', 'bowl'].includes(kind))
    lens.focus(kind, at, kind === 'hold' || kind === 'slip' ? grip : null);
  if (enabled)
    sounds.cue(kind, run.chain, grip?.items[0].k, at.x, mode === 'watch');
  if (document.body.classList.contains('clean')) return;
  el('cue').textContent = label;
  el('cue').dataset.kind = kind;
  el('cue')
    .getAnimations()
    .forEach((a) => a.cancel());
  el('cue').animate(
    [
      { opacity: 0 },
      { opacity: 1, offset: 0.13 },
      { opacity: 1, offset: 0.73 },
      { opacity: 0 },
    ],
    { duration: 920 },
  );
}
function endGrip(reason) {
  if (!grip) return;
  const g = grip;
  // A fast return sweep otherwise hits the grain just released at tip height.
  if (drag && reason === 'drop') releaseSteps = 4;
  grip = null;
  for (const [i, p] of g.items.entries()) {
    const b = p.body;
    if (reason === 'crush') {
      p.broken = true;
      p.poseDirty = true;
      b.setEnabled(false);
      burstTime = 0.45;
      for (const [j, c] of chips.entries()) {
        c.material.color.set(types[p.k][1]);
        c.position.copy(b.translation());
        c.userData.v = new T.Vector3(
          sin(j * 4) * 0.75,
          cos(j * 4) * 0.75,
          1 + j * 0.15,
        );
      }
    } else {
      setCarried(b, false);
      b.setLinvel(
        {
          x: reason === 'slip' ? 0.9 : sin(i * 4) * 0.91,
          y: cos(i * 4) * 0.75,
          z: -0.32,
        },
        true,
      );
      b.setAngvel({ x: 2, y: i + 1, z: 3 }, true);
      flight.push({ p, age: 0, group: g });
    }
  }

  if (reason === 'slip' || reason === 'crush') {
    if (mode === 'play')
      moment = record(moment, reason, g.items[0].k, run.chain, 30 - remaining);
    if (mode === 'play') {
      const lost = run.chain ? '\n' + tr`${run.chain} 連中斷` : '';
      juice.say(cursor, (reason === 'crush' ? tr('夾碎了') : tr('滑掉了')) + lost);
    }
    run = award(run, false);
    if (reason === 'crush') cue(reason);
  }
}
// A handful needs a truer centre than one grain.
const slipLimit = (n) => (n > 1 ? 0.1 : 0.155);
function nearby(pos, limit = 0.27) {
  let best = limit,
    hit;
  for (const p of particles) {
    if (p.broken) continue;
    const v = p.body.translation();
    const d = Math.hypot(v.x - pos.x, v.y - pos.y);
    if (d < best) {
      best = d;
      hit = { p, d, v };
    }
  }
  return hit;
}
function beginGrip(hit, group = false, slippery = false) {
  const items =
    drag?.selection?.[0] === hit.p
      ? drag.selection.filter((p) => !p.broken)
      : previewGroup(particles, hit, group);
  // Rotate long axes along the sticks. Reserve the full collider length of
  // both neighbours so even the largest kernels fit side by side.
  const offsets = [0];
  for (let i = 1; i < items.length; i++)
    offsets.push(
      offsets[i - 1] + items[i - 1].size[0] + items[i].size[0] + 0.014,
    );
  // Never clamp neighbours onto one another at the bottom rail.
  while (items.length > 1 && cursor.y - offsets.at(-1) < -3.9) {
    items.pop();
    offsets.pop();
  }
  grip = { items, offsets, age: 0, slippery, landed: [0, 0], still: true, rush: 0, x: cursor.x, y: cursor.y };
  for (const p of items) {
    p.asleep = false;
    setCarried(p.body, true);
  }
  cue('hold');
}
function moveGrip() {
  if (!grip) return;
  grip.age += dt;
  const { items, age } = grip;
  if (drag && grip.still && age > 0.8 && !grip.cautioned) {
    grip.cautioned = true;
    cue('pressure');
  }
  if (grip.slippery && age >= 0.17 && !grip.warned) {
    grip.warned = true;
    cue('slip');
  }
  if (grip.slippery && age > 0.53) {
    endGrip('slip');
    return;
  }
  if (
    drag &&
    Math.hypot(drag.startPos.x - cursor.x, drag.startPos.y - cursor.y) > 0.27
  )
    grip.still = false;
  if (mode === 'play' && items.length > 1 && age > 0.2) {
    // Whipping a handful across the table shakes the last grain loose.
    const v = Math.hypot(cursor.x - grip.x, cursor.y - grip.y) / dt;
    grip.rush = Math.max(0, grip.rush + (v > 13 ? dt : -dt));
    if (grip.rush > 0.07) {
      grip.rush = 0;
      const p = items.pop();
      grip.offsets.pop();
      setCarried(p.body, false);
      p.body.setLinvel({ x: 0, y: -0.6, z: -0.3 }, true);
      flight.push({ p, age: 0, group: grip });
      juice.say(p.center, tr('太快，掉了'));
    }
  }
  grip.x = cursor.x;
  grip.y = cursor.y;
  if (drag && grip.still && age > 1.35) {
    endGrip('crush');
    drag = null;
    return;
  }
  for (const [i, p] of items.entries()) {
    const b = p.body,
      old = b.translation(),
      k = Math.min(1, age / 0.067);
    b.setNextKinematicTranslation({
      x: mix(old.x, cursor.x, k),
      y: mix(old.y, cursor.y - grip.offsets[i], k),
      z: mix(
        old.z,
        cursor.z + (grip.warned ? -0.08 : 0) + grip.offsets[i] * 0.34,
        k,
      ),
    });
    b.setNextKinematicRotation({
      x: 0,
      y: 0,
      z: Math.SQRT1_2,
      w: Math.SQRT1_2,
    });
  }
}
function deliveries() {
  for (let i = flight.length - 1; i >= 0; i--) {
    const f = flight[i],
      p = f.p;
    f.age += dt;
    if (p.broken || grip?.items.includes(p)) {
      flight.splice(i, 1);
      continue;
    }
    const q = p.body.translation();
    if (f.age < 0.12 || (q.z > 0.16 && f.age < 0.56)) continue;
    flight.splice(i, 1);
    const result = scoreGrain(pair.indexOf(p.k), q.x, q.y);
    if (mode === 'watch' && result && !p.removedFromPile) {
      p.removedFromPile = true;
      underlay.landed(q.x < 0 ? 0 : 1, result > 0);
    }
    if (mode === 'play') {
      if (result <= 0)
        moment = record(
          moment,
          result ? 'wrong' : 'out',
          p.k,
          run.chain,
          30 - remaining,
        );
      else if (!moment) moment = record(null, 'right', p.k, 0, 30 - remaining);
    }
    if (result && ++f.group.landed[q.x < 0 ? 0 : 1] === 3) cue('bowl', q);
    if (!result || result < 0) {
      if (run.chain) cue('break');
      if (mode === 'play') juice.land(q, result ? -1 : 0, run.chain);
      run = award(run, false);
    } else if (!p.credited) {
      p.credited = true;
      run = award(run, true);
      if (mode === 'play') {
        juice.land(q, run.chain >= 3 ? 3 : 2, run.chain);
        el('lesson').classList.add('done');
        const before = order.extra;
        order = fillOrder(order, p.k);
        cue('right', q);
        if (order.extra > before) cue('served', q);
      }
    }
  }
}
function finishPour() {
  if (!finale) finale = lastPick(round, pair, particles, rand);
  const f = finale;
  if (!f.start) {
    const v = f.pick.body.translation();
    const at = Math.hypot(v.x - cursor.x, v.y - cursor.y) < 0.05;
    if (!at || cursor.z > v.z + 0.045)
      return {
        x: v.x,
        y: v.y,
        z: at ? Math.max(0.055, v.z) : 0.8,
        gap: f.pick.size[0] + 0.052,
      };
    beginGrip({ p: f.pick, v }, !f.rescue, false);
    f.items = grip.items;
    f.start = { x: v.x, y: v.y, t: clock };
    f.side = f.pick.k === pair[0] ? -1 : 1;
    f.end = approach(f.style, f.side, grip.offsets.at(-1), f.drift);
  }
  const { start, end } = f;
  const t = smooth(
    (clock - start.t - 0.33) / Math.max(0.5, 31.8 - start.t - 0.33),
  );
  if (clock >= 32 && grip) {
    endGrip('drop');
    f.release = clock;
  }
  const retreat = smooth((clock - 32.22) / 1.2);
  return {
    x: mix(mix(start.x, end.x, t) + sin(t * Math.PI) * end.bend, 0, retreat),
    y: mix(mix(start.y, end.y, t), -3.86, retreat),
    z: grip ? 0.72 : 0.94,
    gap: grip ? f.pick.size[1] + 0.047 : 0.32,
  };
}
function demo() {
  if (!stroke && clock >= 26) return finishPour();
  if (!stroke) {
    // Fill the two dishes in short runs, then favour the emptier one.
    const bins = clock > 16 ? tally().bins : null;
    const side =
        bins && Math.abs(bins[0].right - bins[1].right) >= 4
          ? bins[0].right < bins[1].right
            ? -1
            : 1
          : (Math.floor(roundTime / 2) + round) % 2
            ? -1
            : 1,
      kind = pair[side === 1 ? 1 : 0];
    const available = particles.filter(
      (p) => p.k === kind && !p.broken && p.body.translation().y > 0,
    );
    const pick =
      available[Math.floor(rand() * available.length)] || particles[0];
    const v = pick.body.translation();
    stroke = {
      pick,
      x: v.x,
      y: v.y,
      side,
      age: 0,
      offset: (rand() - 0.5) * 1.5,
      style: (roundTime++ + round + Math.floor(rand() * 2)) % 5,
      tempo: [0.82, 1.12, 0.95, 1.23, 0.88][round % 5] * (0.9 + rand() * 0.2),
    };
  }
  const s = stroke,
    f = s.age;
  if (f === 0) {
    const v = s.pick.body.translation();
    s.x = v.x;
    s.y = v.y;
  }
  if (f || Math.hypot(cursor.x - s.x, cursor.y - s.y) < 0.04)
    s.age += dt * s.tempo;
  const q = smooth((f - 0.52) / 0.86);
  if (f >= 0.26 && !s.tried) {
    s.tried = true;
    const hit = nearby(s);
    if (hit) {
      s.side = hit.p.k === pair[0] ? -1 : 1;
      beginGrip(hit, s.style === 2 || s.style === 4, s.style === 1);
    }
  }
  if (f > 1.4 && grip) endGrip('drop');
  if (f > 1.83) stroke = null;
  return {
    x:
      mix(s.x, 2.04 * s.side + s.offset, q) +
      sin(Math.PI * q) * 0.32 * (s.style - 2),
    y: mix(s.y, -2.14, q),
    z: grip
      ? 0.64
      : 0.79 - 0.68 * smooth(f / 0.24) * (1 - smooth((f - 0.26) / 0.22)),
    gap: grip ? grip.items[0].size[1] + 0.047 : 0.21,
  };
}
function advance() {
  let target;
  if (!drag && pending.length) {
    drag = pending.shift();
    if (!drag.hit || drag.hit.p.broken) drag.hit = nearby(drag.start, 0.245);
  }
  if (releaseSteps > 0) {
    releaseSteps--;
    target = { x: cursor.x, y: cursor.y, z: 0.94, gap: 0.28 };
  } else if (drag && !tray.returning) {
    const start = drag.start;
    if (start) {
      const hit = drag.hit;
      if (hit && !hit.p.broken) {
        const v = hit.p.body.translation();
        if (Math.hypot(v.x - drag.startPos.x, v.y - drag.startPos.y) < 0.38) {
          start.x = v.x;
          start.y = v.y;
        }
      }
      const at = Math.hypot(cursor.x - start.x, cursor.y - start.y) < 0.045;
      const z = hit ? Math.max(0.06, hit.p.body.translation().z) : 0.052;
      target = {
        ...start,
        z: at ? z : 0.8,
        gap: hit ? hit.p.size[0] + 0.052 : 0.205,
      };
      if (at && cursor.z <= z + 0.04) {
        if (
          hit &&
          Math.hypot(
            hit.p.body.translation().x - cursor.x,
            hit.p.body.translation().y - cursor.y,
          ) < 0.165
        )
          beginGrip(
            hit,
            drag.bundle,
            hit.d > slipLimit(drag.selection?.length ?? 1),
          );
        if (!grip && mode === 'play') juice.say(cursor, tr('沒夾到'));
        drag.start = null;
      }
    } else {
      if (grip && grip.items.length > 1) {
        const bottom = -3.9 + grip.offsets.at(-1);
        for (const point of drag.path) point.y = Math.max(bottom, point.y);
      }
      // Once clear of the pile there is no contact path to preserve.
      target = strokeTarget(
        drag,
        cursor,
        Boolean(grip && grip.age >= 0.14 && cursor.z > 0.48),
      );
      if (grip) {
        target.z = 0.64;
        target.gap = grip.items[0].size[1] + 0.047;
        if (grip.age < 0.067) {
          // Begin following immediately while lifting clear of neighbours.
          // A queued flick has already ended. Lift vertically before
          // following its saved path so a loose neighbour isn't scooped.
          const ratio = drag.released ? 0 : Math.min(
            1,
            0.018 / (Math.hypot(target.x - cursor.x, target.y - cursor.y) || 1),
          );
          target.x = mix(cursor.x, target.x, ratio);
          target.y = mix(cursor.y, target.y, ratio);
          target.done = false;
        }
      }
      if (!grip && mode === 'play') target.z = 0.79;
      if (target.done) {
        endGrip('drop');
        drag = null;
      }
    }
  } else if (mode === 'play')
    target = { x: cursor.x, y: cursor.y, z: 0.85, gap: 0.26 };
  else {
    clock += dt;
    if (clock > 37) {
      reset();
      return;
    }
    if (clock > 35) {
      target = { x: 0, y: -3.8, z: 1, gap: 0.4 };
      if (!tray.returning) {
        endGrip('drop');
        tray.returning = true;
        tray.world.gravity = { x: 0, y: 21, z: -20 };
        particles.forEach((p) => p.body.wakeUp());
      }
    } else if (clock < 0.62) target = { x: 0, y: 0, z: 1, gap: 0.34 };
    else target = demo();
  }
  const distance = Math.hypot(target.x - cursor.x, target.y - cursor.y);
  const speed = cursor.z > 0.48 ? 21 + Math.min(3, pending.length) * 7 : 5.1;
  const factor = Math.min(1, (speed * dt) / (distance || 1));
  cursor.x = mix(cursor.x, target.x, factor);
  cursor.y = mix(cursor.y, target.y, factor);
  cursor.z += Math.max(-0.069, Math.min(0.069, target.z - cursor.z));
  cursor.gap += Math.max(-0.019, Math.min(0.019, target.gap - cursor.gap));
  moveGrip();
  tray.tips.forEach((body, i) => {
    const sign = i * 2 - 1,
      g = sticks[i];
    g.rotation.set(-0.34, 0, sign * 0.16 - cursor.x * 0.05);
    body.setNextKinematicTranslation({
      x: cursor.x + sign * cursor.gap,
      y: cursor.y,
      z: cursor.z,
    });
    body.setNextKinematicRotation(g.quaternion);
  });
  stepTray(tray, enabled ? sounds.prepare(tray, particles) : undefined);
  separateSticks(tray, particles, cursor);
  settle(tray, particles);
  deliveries();
  burstTime = Math.max(0, burstTime - dt);
  for (const c of chips) {
    c.visible = burstTime > 0;
    if (c.visible) {
      c.userData.v.z -= dt * 12;
      c.position.addScaledVector(c.userData.v, dt);
      c.position.z = Math.max(0.05, c.position.z);
    }
  }
  if (enabled) sounds.contacts(tray, bowlLoads);
}
function bowlLoads() {
  return tally().bins.map((bin) => bin.right + bin.wrong);
}
const orientation = { x: 0, y: 0, z: 0, w: 1 };
function draw() {
  if (mode === 'watch')
    underlay.drain(smooth((clock - 35) / 1.7), frameSeconds);
  aim();
  if (mode !== 'watch') {
    for (const [i, zone] of zones.entries()) {
      const label = el(i ? 'corn' : 'rice');
      label.style.left = 50 + (50 * zone.position.x) / camera.right + '%';
      label.style.top = 50 + (50 * 3.93) / camera.top + '%';
    }
  }
  tray.tips.forEach((b, i) => sticks[i].position.copy(b.translation()));
  for (const p of particles) {
    if (!p.poseDirty) continue;
    p.poseDirty = false;
    rotation.copy(p.body.rotation(orientation));
    if (p.broken) scale.setScalar(0);
    else scale.fromArray(p.size);
    pose.compose(p.center, rotation, scale);
    const batch = grains[p.k];
    batch.setMatrixAt(p.index, pose);
    batch.userData.dirty = true;
  }
  for (const m of grains) {
    if (!m.userData.dirty) continue;
    m.instanceMatrix.addUpdateRange(0, m.count * 16);
    m.instanceMatrix.needsUpdate = true;
    m.userData.dirty = false;
  }
  updateShadows();
  // The evening light warms steadily through the last five seconds.
  const dusk = mode === 'play' ? smooth((5 - remaining) / 5) : 0;
  warmth = mix(warmth, dusk, 1 - Math.exp(-frameSeconds * 4));
  table.material.color.setRGB(1 + 0.24 * warmth, 1 + 0.06 * warmth, 1 - 0.14 * warmth);
  juice.draw(frameSeconds);
  // Offset only the tabletop under the finger. Keep the detail lens and
  // HUD anchored, and keep the pointer mapped to its original touch plane.
  const lift =
    mode === 'play' && document.body.classList.contains('lift')
      ? (-124 * camera.top) / innerHeight
      : 0;
  camera.position.y = mix(
    camera.position.y,
    lift,
    mode === 'play' ? 1 - Math.exp(-frameSeconds * 24) : 1,
  );
  renderer.render(scene, camera);
  // The show keeps one steady close-up instead of fading it on every pick.
  lens.draw(frameSeconds, mode === 'watch' && clock > 1 && clock < 35);
}
const clean = () => document.body.classList.toggle('clean');
const options = new URLSearchParams(location.search);
const locked = options.get('lock') === '1' && options.get('clean') === '1';
if (options.get('clean') === '1') clean();
el('hide').onclick = clean;
el('pause').onclick = () => {
  paused = !paused;
  el('pause').textContent = paused ? tr('繼續') : tr('暫停');
};
el('next').onclick = () => {
  if (tray) reset();
};
el('speed').onclick = () => {
  pace = pace === 1 ? 2 : pace === 2 ? 0.5 : 1;
  el('speed').textContent = pace + '×';
};
let bed;
const music = el('music');
music.after(languagePicker());
function selectBed() {
  bed.select(music.value).catch(() => {
    music.value = 'off';
    bed.select('off');
  });
}
music.onchange = () => {
  if (!enabled) el('sound').click();
  else selectBed();
};
el('sound').onclick = () => {
  audio ??= new AudioContext();
  audio.resume();
  enabled = !enabled;
  muted = !enabled;
  el('sound').textContent = enabled ? tr('靜音') : tr('開聲音');
  sounds ??= makeSounds(audio);
  sounds.mute(!enabled);
  if (!bed) {
    bed = soundscape(audio);
    selectBed();
  } else if (enabled) selectBed();
  bed.mute(!enabled);
};
addEventListener('pointermove', () => (idle = 12));
onkeydown = (e) => {
  if (e.key.toLowerCase() === 'm') el('sound').click();
  if (!locked && mode === 'watch' && e.key.toLowerCase() === 'h') clean();
};
const canvas = renderer.domElement;
function point(e) {
  return {
    x: Math.max(
      -3.8,
      Math.min(3.8, ((2 * e.clientX) / innerWidth - 1) * camera.right),
    ),
    y: Math.max(
      -3.9,
      Math.min(3.9, (1 - (2 * e.clientY) / innerHeight) * camera.top),
    ),
  };
}
canvas.onpointerdown = (e) => {
  if (locked && mode === 'watch') return;
  if (mode === 'watch' && document.body.classList.contains('clean')) clean();
  if (
    (drag && !drag.released) ||
    pending.some((p) => !p.released) ||
    paused ||
    !tray ||
    tray.returning ||
    closing ||
    mode === 'finish'
  )
    return;
  started = true;
  canvas.setPointerCapture(e.pointerId);
  hover = null;
  const start = point(e);
  if (!drag) endGrip('drop');
  const hit = nearby(start, 0.245);
  const multi = e.shiftKey || (mode === 'play' ? bundle : e.pressure > 0.78);
  if (mode === 'play' && e.pointerType === 'touch')
    document.body.classList.add('lift');
  const command = {
    id: e.pointerId,
    bundle: multi,
    selection:
      hit && mode === 'play' ? previewGroup(particles, hit, multi) : null,
    start: { ...start },
    startPos: { ...start },
    hit,
    path: [start],
  };
  if (drag) pending.push(command);
  else drag = command;
  stroke = null;
};
function activeInput(e) {
  const cmd = pending.at(-1) || drag;
  return cmd?.id === e.pointerId && !cmd.released ? cmd : null;
}
canvas.onpointerleave = () => (hover = null);
let lastPush = -Infinity;
canvas.onpointermove = (e) => {
  if (!drag && mode === 'play') hover = { ...point(e), shift: e.shiftKey };
  const cmd = activeInput(e);
  if (!cmd) return;
  for (const sample of e.getCoalescedEvents?.() || [])
    appendPoint(cmd.path, point(sample));
  const to = point(e);
  appendPoint(cmd.path, to);
  // A held grain can take one solver step on input instead of waiting
  // for a busy animation frame. Pay it back from the fixed-step clock.
  const now = performance.now();
  if (
    mode === 'play' && grip && cmd === drag && !paused && debt >= 0 &&
    now-lastPush >= 16 && Math.hypot(to.x-cursor.x,to.y-cursor.y) > 0.015
  ) {
    lastPush = now;
    debt -= dt;
    advance();
    frameSeconds = 0;
    draw();
  }
};
function clearTouch() {
  document.body.classList.remove('lift');
}
canvas.onpointerup = (e) => {
  clearTouch();
  const cmd = activeInput(e);
  if (cmd) {
    appendPoint(cmd.path, point(e));
    cmd.released = true;
  }
};
canvas.onpointercancel = (e) => {
  clearTouch();
  const cmd = activeInput(e);
  if (!cmd) return;
  if (cmd === drag) {
    endGrip('drop');
    drag = null;
  } else pending.pop();
};
canvas.onlostpointercapture = (e) => {
  const cmd = activeInput(e);
  if (cmd) cmd.released = true;
};
let frameSeconds = 0;
let nextReport = 0;
let last = performance.now(),
  debt = 0;
function frame(now) {
  frameSeconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
  if (!paused && mode !== 'finish') {
    if (mode === 'play') {
      const passed = Math.min(0.5, (now - last) * 0.001);
      // The clock waits for the first press, but never for an empty chair.
      waiting += passed;
      if (waiting > 5) started = true;
      if (started) remaining = Math.max(0, remaining - passed);
      if (!remaining) {
        if (!closing) {
          closing = 0.001;
          pending.length = 0;
          endGrip('drop');
          drag = null;
          clearTouch();
        }
        // Grains already in the air at the buzzer still land and count.
        closing += passed;
        if (closing > 0.9 || (!flight.length && closing > 0.3)) {
          changeMode('finish');
          last = now;
          draw();
          return;
        }
      }
    }
    debt = Math.min(
      0.075,
      debt + (now - last) * 0.001 * (mode === 'watch' ? pace : 1),
    );
    while (debt >= dt) {
      advance();
      debt -= dt;
    }
  }
  if (mode === 'play' && !paused && now >= nextReport) {
    report();
    nextReport = now + 80;
  }
  if (mode === 'finish' && streaming) {
    // An unattended stream returns to the show by itself.
    idle -= Math.min(0.5, (now - last) * 0.001);
    write('exit', tr('回到觀賞') + ' ' + Math.max(0, Math.ceil(idle)));
    if (idle <= 0) changeMode('watch');
  }
  last = now;
  draw();
}
