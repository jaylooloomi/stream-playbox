import { newOrder, fillOrder, playHint } from './orders.js';
import { lastPick, approach } from './finale.js';
import { reserve } from './reserve.js';
import { bakeDishes, projectShadows, kernelMaterial } from './lighting.js';
let order = newOrder();
import { makeLens, dish } from './lens.js';
import { layout, award, recipes as pairs } from './rounds.js';
import { setCarried } from './physics.js';
import { soundscape } from './soundscape.js';
import { surface } from './surface.js';
import { makeSounds } from './sounds.js';
import { appendPoint, strokeTarget } from './stroke.js';
import {
  initPhysics,
  makeTray,
  dt,
  scoreGrain,
  separateSticks,
  stepTray,
} from './physics.js';
import * as T from 'three';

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
  desynchronized: true,
});
const renderer = new T.WebGLRenderer({ canvas: canvas3d, context });
document.body.prepend(renderer.domElement);
function resize() {
  const h = Math.max(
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
// Fine stone grain and a soft pool of light on the work surface.
const tile = document.createElement('canvas');
tile.width = tile.height = 1024;
const ctx = tile.getContext('2d');
const pixels = ctx.createImageData(1024, 1024);
for (let i = 0; i < pixels.data.length; i += 4) {
  const v = 34 + rand() * 12;
  pixels.data.set([v - 10, v - 3, v, 255], i);
}
ctx.putImageData(pixels, 0, 0);
const map = new T.CanvasTexture(tile);
map.colorSpace = T.SRGBColorSpace;
map.wrapS = map.wrapT = T.RepeatWrapping;
map.repeat.set(12, 12);
const table = mesh(new T.PlaneGeometry(120, 120), 0xffffff);
table.material.dispose();
table.material = new T.MeshBasicMaterial({ map, color: 0xf9ece1 });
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
  ['白米', 0xffefd0, 0.112, 0.039, 0.036],
  ['玉米', 0xffb315, 0.117, 0.096, 0.071],
  ['紅扁豆', 0xff6924, 0.086, 0.082, 0.042],
  ['綠豆', 0x91ac49, 0.09, 0.066, 0.063],
  ['赤豆', 0xa22f28, 0.112, 0.074, 0.072],
  ['黑米', 0x503444, 0.11, 0.041, 0.037],
  ['豌豆', 0x89bf38, 0.092, 0.091, 0.09],
  ['黃豆', 0xf2bd61, 0.097, 0.085, 0.078],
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
  const material = kernelMaterial(color, i < 2 ? surface(i) : null, i === 1);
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
function reset() {
  order = newOrder();
  grip = null;
  releaseSteps = 0;
  pending.length = 0;
  hover = null;
  flight = [];
  roundTime = 0;
  burstTime = 0;
  lens.clear();
  run = { chain: 0, bonus: 0 };
  tray?.world.free();
  tray = makeTray();
  clock = 0;
  finale = null;
  stroke = null;
  drag = null;
  Object.assign(cursor, { x: 0, y: 0, z: 1, gap: 0.4 });
  pair = mode === 'watch' ? pairs[round++ % pairs.length] : pairs[0];
  el('next').textContent = pair.map((i) => types[i][0]).join('・') + ' ↻';
  document.querySelector('span').textContent = '第 ' + round + ' 輪';
  grains.forEach((m) => (m.count = 0));
  // Stagger the layers so the initial pour starts without interpenetration.
  const cells = layout(mode === 'watch' ? round : 1);
  underlay.fill(cells, pair, mode === 'watch', round);
  for (let j = cells.length - 1; j > 0; j--) {
    const k = Math.floor(rand() * (j + 1));
    [cells[j], cells[k]] = [cells[k], cells[j]];
  }
  particles = Array.from({ length: count }, (_, i) => {
    const [x, y] = cells[i % cells.length],
      layer = Math.floor(i / cells.length);
    const k = pair[rand() < 0.54 ? 0 : 1],
      m = grains[k],
      index = m.count++;
    const scale = 1.03 + rand() * 0.15;
    const size = types[k].slice(2).map((v) => v * scale);
    const body = tray.add(
      k,
      size,
      [
        x + 0.11 * sin(layer * 2),
        y + 0.11 * cos(layer * 2),
        0.16 + layer * 0.25 + rand() * 0.04,
      ],
      rand() * tau,
    );
    m.setColorAt(index, new T.Color().setScalar(0.68 + rand() * 0.43));
      return { k, index, size, body, center: body.translation(), asleep: false, poseDirty: true };
  });
  for (const m of grains) {
    m.visible = m.count > 0;
    if (m.visible) m.instanceColor.needsUpdate = true;
  }
}
let mode = 'watch',
  remaining = 30;
const hud = el('hud'),
  scoreboard = el('score');
const zones = [-1, 1].map((side) => {
  const z = dish(side);
  scene.add(z);
  return z;
});
bakeDishes(renderer, scene, zones);
const updateShadows = projectShadows(scene, grains, sticks);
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
function report() {
  if (mode === 'play') {
    const hint = playHint(order, run.chain);
    if (el('hint').textContent !== hint) el('hint').textContent = hint;
  }

  const { good, bad, bins, points } = tally();
  bins.forEach(({ right, wrong }, i) => {
    const label = el(i ? 'corn' : 'rice');
    const text =
      (i ? '玉米' : '白米') + '  ' + right + (wrong ? '  錯' + wrong : '');
    if (label.textContent !== text) label.textContent = text;
  });
  const scoreText =
    Math.ceil(remaining) +
    ' 秒　✓ ' +
    good +
    '　× ' +
    bad +
    '　' +
    points +
    ' 分 · ' +
    run.chain +
    ' 連夾';
  if (scoreboard.textContent !== scoreText) scoreboard.textContent = scoreText;
  if (mode === 'finish') {
    let best = points;
    try {
      best = Math.max(
        points,
        Number(localStorage.getItem('grainGripBest')) || 0,
      );
      localStorage.setItem('grainGripBest', String(best));
    } catch {
      /* Storage may be disabled in a stream overlay. */
    }
    el('hint').textContent =
      '完成 ' +
      order.extra / 3 +
      ' 單 · 本局 ' +
      points +
      ' 分 · 最佳 ' +
      best +
      ' 分';
  }
}
function changeMode(next) {
  mode = next;
  const watch = next === 'watch';

  hud.hidden = watch;
  el('next').hidden = el('speed').hidden = el('hide').hidden = !watch;
  el('exit').hidden = watch;
  el('pause').hidden = next === 'finish';
  el('play').textContent = watch
    ? '挑戰'
    : next === 'finish'
      ? '再玩一次'
      : '重來';
  if (next === 'finish') {
    pending.length = 0;
    endGrip('drop');
    drag = null;
    report();
    return;
  }
  paused = false;
  el('pause').textContent = '暫停';
  remaining = 30;
  if (!watch) {
    document.body.classList.remove('clean');
  }
  reset();
  if (!watch) report();
}
el('play').onclick = () => changeMode('play');
el('exit').onclick = () => changeMode('watch');

el('play').disabled = true;
initPhysics().then(() => {
  el('play').disabled = false;
  changeMode('watch');
  renderer.setAnimationLoop(frame);
});
let audio,
  sounds,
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
function aim() {
  guide.visible = false;
  if (mode !== 'play' || paused) return;
  if (grip?.still && drag && grip.age > 0.65) {
    guide.visible = true;
    guide.position.set(cursor.x, cursor.y, 1);
    guide.material.color.set(0xff754d);
    guide.scale.setScalar(1 + (1.35 - grip.age) * 1.6);
  } else if (!drag && hover) {
    const hit = nearby(hover, 0.245);
    if (!hit) return;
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
    hold: '夾穩',
    served: '點單完成 +3',
    pressure: '快移動，要碎了',
    slip: '滑落',
    crush: '夾碎',
    bowl: '落碗',
    break: '再來一次',
    right: run.chain + ' 連夾',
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
    run = award(run, false);
    if (reason === 'crush') cue(reason);
  }
}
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
  const items = [hit.p];
  if (group) {
    const others = particles
      .filter((p) => p !== hit.p && !p.broken && p.k === hit.p.k)
      .map((p) => ({
        p,
        d: Math.hypot(
          p.body.translation().x - hit.v.x,
          p.body.translation().y - hit.v.y,
        ),
      }));
    items.push(
      ...others
        .filter((o) => o.d < 0.78)
        .sort((a, b) => a.d - b.d)
        .slice(0, 4)
        .map((o) => o.p),
    );
  }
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
  grip = { items, offsets, age: 0, slippery, landed: [0, 0], still: true };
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
    if (result && ++f.group.landed[q.x < 0 ? 0 : 1] === 3) cue('bowl', q);
    if (!result || result < 0) {
      if (run.chain) cue('break');
      run = award(run, false);
    } else if (!p.credited) {
      p.credited = true;
      run = award(run, true);
      if (mode === 'play') {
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
          beginGrip(hit, drag.bundle, hit.d > 0.155);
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
          target.x = cursor.x;
          target.y = cursor.y;
          target.done = false;
        }
      }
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
  if (mode === 'watch') underlay.drain(smooth((clock - 35) / 1.7));
  aim();
  if (mode !== 'watch') {
    for (const [i, zone] of zones.entries()) {
      const label = el(i ? 'corn' : 'rice');
      label.style.left = 50 + (50 * zone.position.x) / camera.right + '%';
      label.style.top = 50 + (50 * 3.48) / camera.top + '%';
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
  renderer.render(scene, camera);
  lens.draw(frameSeconds);
}
const clean = () => document.body.classList.toggle('clean');
const options = new URLSearchParams(location.search);
const locked = options.get('lock') === '1' && options.get('clean') === '1';
if (options.get('clean') === '1') clean();
el('hide').onclick = clean;
el('pause').onclick = () => {
  paused = !paused;
  pending.length = 0;
  if (drag) {
    endGrip('drop');
    drag = null;
  }
  el('pause').textContent = paused ? '繼續' : '暫停';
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
  el('sound').textContent = enabled ? '靜音' : '開聲音';
  sounds ??= makeSounds(audio);
  sounds.mute(!enabled);
  if (!bed) {
    bed = soundscape(audio);
    selectBed();
  } else if (enabled) selectBed();
  bed.mute(!enabled);
};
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
  if (locked) return;
  if (document.body.classList.contains('clean')) clean();
  if (
    (drag && !drag.released) ||
    pending.some((p) => !p.released) ||
    paused ||
    !tray ||
    tray.returning ||
    mode === 'finish'
  )
    return;
  canvas.setPointerCapture(e.pointerId);
  hover = null;
  const start = point(e);
  if (!drag) endGrip('drop');
  const hit = nearby(start, 0.245);
  const command = {
    id: e.pointerId,
    bundle: e.shiftKey || e.pressure > 0.78,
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
canvas.onpointermove = (e) => {
  if (!drag && mode === 'play') hover = point(e);
  const cmd = activeInput(e);
  if (!cmd) return;
  for (const sample of e.getCoalescedEvents?.() || [])
    appendPoint(cmd.path, point(sample));
  appendPoint(cmd.path, point(e));
};
canvas.onpointerup = (e) => {
  const cmd = activeInput(e);
  if (cmd) {
    appendPoint(cmd.path, point(e));
    cmd.released = true;
  }
};
canvas.onpointercancel = (e) => {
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
      remaining = Math.max(0, remaining - Math.min(0.5, (now - last) * 0.001));
      if (!remaining) {
        changeMode('finish');
        last = now;
        draw();
        return;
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
  last = now;
  draw();
}
