import {
  materialSound,
  prepareVoice,
  flySound,
  cacheVoice,
  alignRelease,
} from './sound';
import { Surface, foldX } from './surface';
import { alloy } from './alloy';
import { Feed, axis } from './feed';
import { Director, Observation, sequence, type Question } from './predictions';
import { profiles, type Hero } from './motion';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { timing, targetFor, verdict } from './challenge';
import { recipes, createProp, categories, response, type Kind } from './props';
import { stroke } from './motion';
import { Fracture, type Shell } from './fracture';
import { enable, hum, impact, foley, waiting } from './sound';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { sample } from './import';
import { updateNormals } from './normals';

// CPU timings in milliseconds, emitted only in the local benchmark mode.
// Physics, WebGL submission, generation, disposal and scene preparation.
const bench = new URLSearchParams(location.search).has('bench');
const costs = new Float64Array(5);
let deformationMs = 0,
  voiceMs = 0;
const stamp = () => (bench ? performance.now() : 0);
import { localize, t as tr } from './language';
localize();
const ui = (q: string) => document.querySelector<HTMLElement>(q)!;
const panel = ui('article'),
  status = ui('#status'),
  go = ui('#go') as HTMLButtonElement,
  menu = ui('#sample') as HTMLSelectElement;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(36, 1, 0.05, 80);
const renderer = new T.WebGLRenderer({ alpha: true, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
panel.prepend(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enablePan = false;
controls.minDistance = 4;
controls.maxDistance = 40;
const room = new RoomEnvironment();
const pmrem = new T.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(room).texture;
pmrem.dispose();
room.dispose();
const light = new T.DirectionalLight(0xfff6e2, 2.4);
light.position.set(-4, 7, 3);
light.intensity = 1.55;
scene.environmentIntensity = 0.73;
scene.add(light);
const rim = new T.DirectionalLight(0x77caff, 4);
rim.position.set(3, 2, -4);
scene.add(rim);
function metal(color: number, metalness = 0.8) {
  return new T.MeshStandardMaterial({ color, metalness, roughness: 0.31 });
}
const steel = alloy(0xe2eaf3),
  iron = alloy(0x515960),
  dark = alloy(0x222830),
  yellow = alloy(0xffcb18),
  paint = metal(0xff4814, 0.45);
paint.side = T.DoubleSide;
function mesh(
  parent: T.Object3D,
  g: T.BufferGeometry,
  m: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const o = new T.Mesh(g, m);
  parent.add(o);
  o.position.set(x, y, z);
  return o;
}
const cylinder = (r: number, h: number, n = 64) =>
  new T.CylinderGeometry(r, r, h, n);
const box = (x: number, y: number, z: number) =>
  new RoundedBoxGeometry(x, y, z, 2, 0.045);
const press = new T.Group(),
  head = new T.Group(),
  mill = new T.Group();
scene.add(press, mill);
press.add(head);
const surface = new Surface(),
  feed = new Feed();
press.add(surface.group);
let hero: Hero | undefined,
  lastPhase = -1;
const fracture = new Fracture();
press.add(fracture.group);
let shell: Shell | undefined,
  can = false;
mesh(press, box(5, 0.42, 3.9), iron, 0, -0.53);
mesh(press, cylinder(1.85, 0.32), steel, 0, -0.16);
mesh(press, cylinder(1.86, 0.05), dark, 0, -0.24);
for (const x of [-2, 2]) {
  mesh(press, cylinder(0.145, 5.2), steel, x, 2.12, -0.84);
  for (const y of [0, 4.2])
    mesh(press, cylinder(0.25, 0.65), iron, x, y, -0.84);
  for (const z of [-1.5, 1.5])
    mesh(press, cylinder(0.135, 0.09, 6), steel, x, -0.29, z);
}
mesh(press, box(4.9, 0.66, 2.7), yellow, 0, 4.55, -0.36);
mesh(press, cylinder(0.97, 1.12), iron, 0, 4.45);
const rod = mesh(head, cylinder(0.68, 1), steel, 0, 1);
mesh(head, cylinder(1.54, 0.54), steel, 0, 0.27);
mesh(head, cylinder(1.29, 0.17), iron, 0, 0.59);
const stripes = document.createElement('canvas');
stripes.width = 1024;
stripes.height = 64;
const ctx = stripes.getContext('2d')!;
ctx.fillStyle = '#ffbf00';
ctx.fillRect(0, 0, 1024, 64);
ctx.fillStyle = '#101217';
ctx.transform(1, 0, -0.52, 1, 0, 0);
for (let i = 0; i <= 16; i++) ctx.fillRect(i * 64, 0, 32, 64);
const map = new T.CanvasTexture(stripes);
map.colorSpace = T.SRGBColorSpace;
mesh(head, cylinder(1.55, 0.33), new T.MeshStandardMaterial({ map }), 0, 0.3);
const rollers = [-1, 1].map((sign) => {
  const rotor = new T.Group();
  mill.add(rotor);
  rotor.position.set(0, -0.83, sign * axis);
  mesh(rotor, cylinder(0.52, 4.3), iron).rotation.z = Math.PI / 2;
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.4 + sign * 0.1;
    mesh(rotor, cylinder(0.77, 0.18, 12), steel, x).rotation.z = Math.PI / 2;
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3 + i * 0.26;
      mesh(
        rotor,
        new RoundedBoxGeometry(0.18, 0.29, 0.26, 1, 0.035),
        steel,
        x,
        0.81 * Math.cos(a),
        0.81 * Math.sin(a),
      ).rotation.x = a + 0.32 * sign;
    }
  }

  const parts = rotor.children.slice(1) as T.Mesh[];
  const merged = mergeGeometries(
    parts.map((o) => {
      o.updateMatrix();
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      return g.applyMatrix4(o.matrix);
    }),
  );
  rotor.remove(...parts);
  mesh(rotor, merged, steel);
  return rotor;
});
for (const sign of [-1, 1]) {
  mesh(mill, box(0.45, 1.7, 4.7), yellow, sign * 2.35, -0.85);
  mesh(mill, box(4.3, 1.45, 0.38), iron, 0, -1, sign * 2.34);
  mesh(mill, box(4.3, 0.09, 0.4), yellow, 0, -0.26, sign * 2.34);
  for (const z of [-axis, axis])
    mesh(mill, cylinder(0.43, 0.22, 8), dark, sign * 2.6, -0.83, z).rotation.z =
      Math.PI / 2;
}
const grid = new T.GridHelper(40, 50, 0x313841, 0x252e38);
scene.add(grid);

let focus = false;
ui('#focus').onclick = () => {
  focus = !focus;
  ui('#focus').classList.toggle('active', focus);
  view();
};
function view() {
  const w = panel.clientWidth,
    h = Math.max(panel.clientHeight, 1);
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  controls.target.set(0, mill.visible ? 0.15 : 1.82, 0);
  camera.position
    .set(3, mill.visible ? 7 : 3.5, 10)
    .multiplyScalar(Math.max(1.12, 1.08 / camera.aspect));

  if (focus) {
    controls.target.y = mill.visible ? 0.2 : 1.1;
    camera.position
      .set(1.25, mill.visible ? 5 : 1.94, 6.2)
      .multiplyScalar(Math.max(1, 0.72 / camera.aspect));
  }
  if (w < h && !mill.visible) controls.target.y += focus ? 0.38 : 0.65;
  controls.update();
}
new ResizeObserver(view).observe(panel);

const skin = metal(0xffffff, 0.06);
skin.side = T.DoubleSide;
const model = mesh(scene, new T.BufferGeometry(), skin);

const juice = metal(0xff3322, 0.05);
juice.roughness = 0.14;
const splash = new T.Group();
press.add(splash);
for (let i = 0; i < 32; i++) {
  const angle = i * 2.4;
  const drop = mesh(
    splash,
    new T.SphereGeometry(1, 12, 8),
    juice,
    Math.cos(angle),
    0.018,
    Math.sin(angle),
  );
  drop.scale.set(0.18 + 0.48 * Math.sin(i * 4) ** 2, 0.016, 0.15);
  drop.rotation.y = -angle;
}
const shards = new T.DodecahedronGeometry(0.14);
const debris = new T.InstancedMesh(shards, metal(0xffffff, 0.18), 2200);
let kind: Kind = 'soft',
  original: Float32Array = new Float32Array(),
  seed = 0,
  round = 0,
  peak = 0,
  loadRatio = 0,
  shake = 0,
  muted = false,
  previousCompression = 0,
  drawnCompression = 0;

let challenge = false,
  target = 0,
  reading = 0,
  result = '',
  streak = 0;
const aim = ui('#aim'),
  hint = ui('#hint'),
  needle = ui('#needle'),
  next = ui('#next');
const speed = ui('#speed') as HTMLSelectElement;
const crushOn = ui('#continue');
crushOn.onclick = () => {
  if (!done || !challenge || !result) return;
  if (!muted) enable();
  crushOn.hidden = true;
  done = false;
  running = true;
  go.disabled = true;
  go.textContent = tr('下壓中');
};
function resetChallenge() {
  crushOn.hidden = true;
  challenge = challenge && press.visible;
  ui('#challenge').hidden = mill.visible;
  ui('#challenge').setAttribute('aria-pressed', String(challenge));
  ui('#challenge').textContent = tr(challenge ? '退出挑戰' : '◎ 極限停壓');
  loop.disabled = speed.disabled = challenge;
  aim.hidden = !challenge;
  next.hidden = true;
  result = '';
  reading = 0;
  target = targetFor(seed);
  ui('#zone').style.left = target - 5 + '%';
  needle.style.left = '0%';
  hint.textContent = tr('在 ' + target + '% ±5% 按停壓');
}
function score() {
  result = verdict(reading, target);
  streak = Math.abs(reading - target) <= 5 ? streak + 1 : 0;
  hint.textContent = tr(result + ' · 連中 ' + streak);
  crushOn.hidden = reading >= 100;
  status.textContent = tr('目標 ' + target + '% · 停在 ' + reading + '%');
}
function finish() {
  done = true;
  running = false;
  go.textContent = tr('↻ 再來一次');
  if (!next.hidden) return;
  next.hidden = false;
  const index =
    (menu.selectedIndex +
      1 +
      Math.floor(Math.random() * (recipes.length - 1))) %
    recipes.length;
  next.textContent = tr('下一件 · ' + recipes[index][0] + ' →');
  next.onclick = () => {
    menu.selectedIndex = index;
    demo();
    if (!muted) enable();
    begin();
  };
}
const loop = ui('#loop') as HTMLSelectElement;
const meter = document.querySelector('progress')!;
function pressure(value: number) {
  loadRatio = value;
  if (!time)
    ui('#meter b').textContent = tr(challenge ? '極限進度' : '模擬負載');
  const pct = challenge ? reading : Math.round(value * 100);
  if (pct === meter.value && time > 0) return;
  peak = Math.max(pct, peak);
  meter.value = pct;
  meterOutput.textContent = tr(pct + '%');
  roundLabel.textContent = tr(
    '第 ' + (round || 1) + ' 輪 · 峰值 ' + peak + '%',
  );
}
// Non-hero bulge and shear are linear in compression. Cache the slope for
// dense paper stacks once per reset, when the seed and placement change.
let slopes = new Float32Array(0);
function deform(amount: number) {
  const pos = model.geometry.attributes.position;

  if (pos.count > 120000) {
    model.scale.y = 1 - amount;
    model.position.y = (height * (1 - amount)) / 2;
    return;
  }
  const expand = response[kind][3];
  const linear = !hero && pos.count > 10000;
  if (linear && !amount && slopes.length < pos.count * 2)
    slopes = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = original[i * 3],
      y = original[i * 3 + 1],
      z = original[i * 3 + 2];
    if (linear && amount) {
      pos.setXYZ(
        i,
        x + amount * slopes[i * 2],
        y * (1 - amount),
        z + amount * slopes[i * 2 + 1],
      );
      continue;
    }
    const t = y / height + 0.5;
    const wave = Math.sin(t * Math.PI);
    const shear = offset * amount * wave * 0.52;

    if (hero === 'phone') {
      pos.setXYZ(i, x + foldX(t, amount) + shear, y * (1 - amount), z);
      continue;
    }
    const fold =
      kind === 'fold' ? Math.sin(t * 28 + seed * 5 + x + z) * 0.13 : 0;

    if (can) {
      const theta = Math.atan2(z, x);
      const layer = wave;
      const pinch = Math.cos(3 * theta + seed * 6 + t * 9);
      const band = Math.sin(t * 32 + pinch * 1.8 + seed * 3);

      const front = 0.76 - 0.5 * amount + 0.07 * (seed - 0.5);
      const local = Math.exp(-((t - front) ** 2) / (0.004 + 0.04 * amount));
      const buckle =
        layer *
        Math.min(1, amount * 4.8) *
        Math.min(1, local * 2 + Math.max(0, amount - 0.21) * 1.6);
      const radial = 1 + buckle * (band * 0.22 + pinch * 0.16 + 0.07);
      pos.setXYZ(
        i,
        x * radial + buckle * 0.14 * Math.cos(seed * 6) + shear,
        y * (1 - amount) + height * 0.045 * buckle * pinch * (1 - amount),
        z * radial,
      );
      continue;
    }
    if (linear) {
      slopes[i * 2] =
        x * (expand * wave + fold) +
        wave *
          ((seed - 0.5) * 0.26 + (response[kind][2] >= 1 ? offset * 0.52 : 0));
      slopes[i * 2 + 1] = z * (expand * wave + fold);
    }
    const bulge = 1 + amount * (expand * wave + fold);
    pos.setXYZ(
      i,
      x * bulge +
        amount * wave * (seed - 0.5) * (hero ? 0 : 0.26) +
        (response[kind][2] >= 1 ? shear : 0),
      y * (1 - amount),
      z * bulge,
    );
  }
  pos.needsUpdate = true;
  if (linear) updateNormals(model.geometry);
  else model.geometry.computeVertexNormals();
  model.position.y = (height * (1 - amount)) / 2;
}

const contactShadow = mesh(
  press,
  new T.CircleGeometry(1, 36).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    color: 0x121c24,
    transparent: true,
    opacity: 0.19,
  }),
  0,
  0.003,
);
debris.frustumCulled = false;
scene.add(debris);
let world: R.World,
  basePoints: T.Vector3[] = [],
  points: T.Vector3[] = [],
  height = 0,
  time = 0,
  running = false,
  done = false,
  broken = 0;
let pieces: R.RigidBody[] = [],
  piston: R.RigidBody;

let worker: Worker | undefined;
function cancelImport() {
  worker?.terminate();
  worker = undefined;
}
let random = Math.random;
let offset = 0;
function reset(previous?: Replay, position = 0) {
  const started = stamp();
  cancelImport();

  seed = previous?.seed ?? Math.random();
  random = sequence(seed);
  offset = position;
  replay = previous;
  observed = new Observation();
  captured = false;
  lastPhase = -1;
  displayMeter.dataset.phase = '';
  surface.reset(hero, seed, random);
  head.position.x = 0;
  resetShow();

  resetChallenge();
  fracture.reset(press.visible ? shell : undefined, height, random);
  peak = previousCompression = drawnCompression = shake = 0;
  time = 0;
  pressure(0);
  model.position.x = offset;
  contactShadow.position.x = offset;
  fracture.liquid.children[1].position.x = 0.23 + offset;
  splash.position.x = offset;
  model.rotation.y = (random() - 0.5) * 0.34;
  points = basePoints.map((p) =>
    p
      .clone()
      .applyQuaternion(model.quaternion)
      .add(new T.Vector3(model.position.x, 0, 0)),
  );
  deform(0);
  splash.visible = false;
  splash.rotation.y = seed * 6;
  const cleanup = stamp();
  world?.free();
  const freed = stamp();
  costs[3] += freed - cleanup;
  world = new R.World({ x: 0, y: -14, z: 0 });
  time = broken = 0;
  running = done = false;
  pieces = [];

  model.visible = true;
  model.scale.setScalar(1);
  model.position.y = height / 2 + (mill.visible ? 1 : 0);
  debris.count = 0;
  head.position.y = 3.35;
  grid.position.y = mill.visible ? -3 : -0.76;
  if (press.visible) {
    world.createCollider(
      R.ColliderDesc.cylinder(0.16, 1.85).setTranslation(0, -0.16, 0),
    );
    piston = world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 3.62, 0),
    );
    world.createCollider(R.ColliderDesc.cylinder(0.27, 1.54), piston);
  } else {
    feed.reset();
    for (const rotor of rollers) rotor.rotation.x = 0;
    const tint = new T.Color();
    for (let i = 0; i < points.length; i++)
      debris.setColorAt(
        i,
        tint.copy(paint.color).multiplyScalar(0.6 + Math.random() * 0.5),
      );
    if (debris.instanceColor) debris.instanceColor.needsUpdate = true;
  }
  go.disabled = false;
  go.textContent = tr(
    challenge ? '▶ 開始挑戰' : press.visible ? '▶ 開始下壓' : '▶ 開始絞碎',
  );
  status.textContent = tr('● 待機中');
  costs[4] += stamp() - started - (freed - cleanup);
}
function load(
  g: T.BufferGeometry,
  name: string,
  color: number,
  material: Kind = 'hard',
  data = sample(g),
  effect?: Hero,
) {
  height = data.height;
  basePoints = data.points;
  model.geometry.dispose();
  model.geometry = g;
  original = new Float32Array(g.attributes.position.array);

  kind = material;
  hero = effect;
  shell = effect === 'glass' || effect === 'egg' ? effect : undefined;
  can = effect === 'can';
  skin.transparent = shell === 'glass';
  skin.opacity = skin.transparent ? 0.63 : 1;

  skin.vertexColors = !!g.attributes.color;
  skin.color.setHex(skin.vertexColors ? 0xffffff : color);
  skin.metalness = kind === 'fold' || kind === 'hard' ? 0.32 : 0.04;
  skin.roughness = kind === 'brittle' ? 0.14 : 0.36;
  skin.needsUpdate = true;

  paint.color.setHex(color);
  ui('#fileName').textContent = recipes.some((r) => r[0] === name)
    ? tr(name)
    : name;
  reset();
}

// Spread rigid-body construction over the approach. Position each sample in
// the strained object at failure, but keep the colliders disabled until release.
const tint = new T.Color();
function prepareChips(all: boolean) {
  if (
    shell ||
    hero === 'phone' ||
    response[kind][2] >= 1 ||
    pieces.length === points.length
  )
    return;
  const strain = hero
    ? profiles[hero][4]
    : Math.min(0.52, response[kind][2] * 0.84);
  const stop = all
    ? points.length
    : Math.min(points.length, pieces.length + 12);
  for (let i = pieces.length; i < stop; i++) {
    const p = points[i],
      juicy = kind === 'juicy';
    const speed = (juicy ? 6 : 3) + random() * 2;
    const y = Math.max(0.1, (height * 0.5 + p.y) * (1 - strain));
    tint.setHex(
      juicy && hero !== 'melon' && random() < 0.18
        ? 0x6ca12d
        : paint.color.getHex(),
    );
    debris.setColorAt(i, tint.multiplyScalar(0.58 + random() * 0.6));
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setEnabled(false)
        .setTranslation(p.x, y, p.z)
        .setAngvel({
          x: random() * 9,
          y: random() * 5,
          z: random() * 8,
        })
        .setLinvel(
          p.x * speed + random() - 0.5,
          random() * (hero === 'melon' ? 5 : 2),
          p.z * speed + random() - 0.5,
        ),
    );
    const collider = R.ColliderDesc.ball(0.094).setFriction(0.48);
    // Filter contacts within the same ejecta layer. Pulp only collides with steel.
    const layer = juicy ? 2 : 2 << i % 4;
    collider.setCollisionGroups((layer << 16) | (juicy ? 1 : 31 ^ layer));
    world.createCollider(collider, body);
    pieces.push(body);
  }
}
const matrix = new T.Object3D();
const displayMeter = ui('#meter');
const meterOutput = ui('output');
const roundLabel = ui('#round');

function step(lastStep: boolean, frame: number, interval: number) {
  const { contact, critical } = timing(height, kind, seed, hero);
  const precision = challenge && !result && time >= contact;
  time = precision
    ? time + (critical - contact) / 150
    : challenge && !result
      ? Math.min(contact, time + 1 / 60)
      : time + 1 / 60;
  if (challenge && !result) {
    reading = Math.max(
      0,
      Math.min(
        100,
        Math.floor((100 * (time - contact)) / (critical - contact) + 1e-6),
      ),
    );
    needle.style.left = reading + '%';
    hint.textContent = tr('目標 ' + target + '% ±5% · ' + reading + '%');
    if (reading === 100) {
      time = critical + 0.00001;
      score();
      go.disabled = true;
      go.textContent = tr('超過極限');
    }
  }

  const state = stroke(time, height, kind, seed, hero);
  if (press.visible) {
    const generation = stamp();
    if (shell)
      fracture.prepare(world, model, height, profiles[shell][4], state.broken);
    else prepareChips(state.broken);
    costs[2] += stamp() - generation;
    head.position.y = state.gap;
    piston.setNextKinematicTranslation({ x: 0, y: state.gap + 0.27, z: 0 });

    pressure(state.load);
    const phase = state.phase;
    const tone =
      hero === 'melon'
        ? 580
        : hero === 'phone'
          ? 2900
          : can
            ? 1700
            : shell === 'glass'
              ? 4200
              : 1100;
    if (phase !== lastPhase) {
      lastPhase = phase;
      displayMeter.dataset.phase = String(phase);
      if (!muted && phase >= 0) {
        if (phase === 3) {
          releaseCue = true;
          releaseAt = alignRelease(frame, interval);
        } else if (phase > 0)
          materialSound(menu.selectedIndex, phase - 1, state.load, 0, offset);
        impact(
          [310, tone * 0.5, tone, 220][phase],
          [0.15, 0.21, 0.09, 0.38][phase],
          [0.4, 0.12, 0.14, 0.29][phase],
          0,
          phase === 3 ? releaseAt : 0,
        );
        if (phase === 2 && hero === 'phone') impact(420, 0.24, 0.85);
      }
    }
    const amp = state.release
      ? 0
      : phase === 0
        ? 0.004
        : phase === 1
          ? 0.008
          : phase === 2
            ? 0.019
            : phase === 3
              ? 0.045 * (1 - state.snap)
              : 0;
    head.position.x = amp * Math.sin(time * 118);
    if (!muted && phase === 2 && Math.floor(time * 60) % 8 === 0)
      impact(tone, 0.04, 0.06);

    if (model.visible && state.compression !== previousCompression) {
      if (!muted && previousCompression === 0 && can)
        foley('can', model.position.x);

      if (
        !muted &&
        kind === 'fold' &&
        Math.floor(previousCompression * 13) !==
          Math.floor(state.compression * 13)
      )
        impact(can ? 2700 : 1300, 0.13, can ? 0.13 : 0.08);
      if (
        !muted &&
        hero === 'phone' &&
        previousCompression <= 0.0342 &&
        state.compression > 0.0342
      )
        foley('glass', 0, 1.28);
      previousCompression = state.compression;
    }
    if (model.visible && state.compression !== drawnCompression) {
      // Generic meshes are visual only. Shape the last visible substep,
      // retaining every physical sample and all hero fracture updates.
      if (hero || lastStep || state.complete || challenge) {
        const reshape = stamp();
        deform(state.compression);
        fracture.stress(model, state.compression);
        surface.stress(model, hero, state.compression, state.progress, offset);
        deformationMs += stamp() - reshape;
        drawnCompression = state.compression;
      }
    }

    if (show || replay) observed.measure(broken, state.compression);
    const caption = state.release
      ? '回程中'
      : phase < 0
        ? '下降中'
        : ['接觸', '抗力上升', '臨界', '釋放'][phase];
    if (status.textContent !== tr(caption)) status.textContent = tr(caption);
  } else {
    const feedStart = stamp();
    const f = feed.update(
      model,
      original,
      height,
      points,
      debris,
      kind,
      seed,
      muted,
    );
    costs[0] += stamp() - feedStart;
    rollers.forEach(
      (r) => (r.rotation.x = -Math.sign(r.position.z) * feed.angle),
    );
    pressure(f.load);
    const stage = feed.hit ? (feed.jam > 0 ? 1 : 2) : feed.advance > 0 ? 0 : -1;
    if (!muted && stage > soundStage) {
      soundStage = stage;
      materialSound(menu.selectedIndex, stage, f.load, points.length, offset);
    }
    shake = f.shake;
    if (tr(f.phase) !== status.textContent) status.textContent = tr(f.phase);
    broken = feed.count;
    if (f.complete || f.failed) {
      if (f.failed) {
        finish();
        status.textContent = tr('卡料 · 請重置');
        return;
      }
      endCycle();
    }
    return;
  }
  const activate = stamp();
  if (press.visible && shell && state.broken) {
    if (model.visible) {
      fracture.break();
      model.visible = false;
      shake = 0.055;
      broken = fracture.pieces.length;
      if (!muted && !foley(shell, model.position.x, 1, releaseAt))
        impact(3400, 0.32, 0.85, 0, releaseAt);
    }
  } else if (state.broken && model.visible) {
    if (kind === 'juicy') {
      splash.visible = true;
      juice.color.copy(paint.color);
      splash.scale.set(0.3, 1, 0.3);
    }
    shake = 0.055;
    if (!muted)
      impact(
        kind === 'brittle' ? 6200 : kind === 'juicy' ? 850 : 2500,
        0.5,
        0.17,
        0,
        releaseAt,
      );

    model.visible = false;
    broken = debris.count = points.length;
    for (const body of pieces) body.setEnabled(true);
    debris.instanceColor!.needsUpdate = true;
  }
  const simulation = stamp();
  costs[2] += simulation - activate;
  world.step();
  costs[0] += stamp() - simulation;
  const observing = broken > 0;
  fracture.update(muted, observing ? track : undefined);
  if (hero === 'melon' && state.broken)
    surface.burst(time - critical, seed, state.gap, offset);
  if (!model.visible && debris.count) {
    pieces.forEach((b, i) => {
      matrix.position.copy(b.translation());
      if (observing) track(i, matrix.position.x);
      matrix.quaternion.copy(b.rotation());
      const size =
        hero === 'melon'
          ? 0.24 + ((i * 17) % 13) / 17
          : 0.74 + ((i * 17) % 13) / 30;
      matrix.scale.set(
        size,
        kind === 'brittle' ? 0.52 : kind === 'juicy' ? 0.74 * size : size,
        1,
      );
      matrix.updateMatrix();
      debris.setMatrixAt(i, matrix.matrix);
    });
    debris.instanceMatrix.needsUpdate = true;
  }

  if (splash.visible)
    splash.scale.x = splash.scale.z = Math.min(1.05, splash.scale.x + 0.045);
  shake *= 0.82;
  if (state.release && displayMeter.dataset.phase)
    displayMeter.dataset.phase = '';
  if (state.complete) endCycle();
}
function endCycle() {
  if (replay) {
    finish();
    next.hidden = true;
    compareResults();
    return;
  }
  if (show) {
    reveal();
    return;
  }
  pressure(0);
  if (!challenge && (loop.value === 'mix' || loop.value === 'repeat')) {
    if (loop.value === 'mix') randomProp();
    else reset();
    begin();
    return;
  }

  finish();
  go.disabled = false;
  if (challenge) {
    status.textContent = tr(
      '目標 ' +
        target +
        '% · ' +
        (reading === 100 ? '超過極限' : '停在 ' + reading + '%'),
    );
    return;
  }
  status.textContent = tr(
    broken
      ? '完成 · ' + broken + ' 塊碎片'
      : kind === 'elastic'
        ? '完成 · 回彈'
        : hero === 'phone'
          ? '完成 · 彎折'
          : '完成 · 壓扁',
  );
}

// Store immutable CPU templates. Only the active copy is ever sent to WebGL.
const templates = new Map<
  number,
  {
    geometry: T.BufferGeometry;
    data: ReturnType<typeof sample>;
  }
>();
function bake() {
  if (!window.Worker) return;
  const worker = new Worker(new URL('./bake.worker.ts', import.meta.url), {
    type: 'module',
  });
  worker.onmessage = ({ data }) => {
    if (data.wave) return cacheVoice(data.key, data.wave);
    const geometry = new T.BufferGeometry();
    for (const [i, name] of ['position', 'normal', 'color'].entries())
      geometry.setAttribute(name, new T.BufferAttribute(data.arrays[i], 3));
    geometry.setIndex(new T.BufferAttribute(data.arrays[3], 1));
    templates.set(data.id, {
      geometry,
      data: {
        height: data.height,
        points: data.points.map((v: number[]) => new T.Vector3().fromArray(v)),
      },
    });
  };
}
function demo() {
  const start = stamp();
  const index = menu.selectedIndex;
  const [name, material, color] = recipes[index];
  const template = templates.get(index);
  const geometry = template?.geometry.clone() ?? createProp(index);
  const data = template?.data ?? sample(geometry);
  costs[4] += stamp() - start;
  load(geometry, name, color, material, data, recipes[index][4]);
}
function randomProp() {
  menu.selectedIndex =
    (menu.selectedIndex +
      1 +
      Math.floor(Math.random() * (recipes.length - 1))) %
    recipes.length;
  demo();
}

const quiz = ui('#quiz'),
  question = ui('#question'),
  why = ui('#why');
const take = ui('#take'),
  compare = ui('#compare'),
  compareTitle = ui('#compareTitle');
const snapshots = compare.querySelectorAll('canvas');
const captions = compare.querySelectorAll('figcaption');
const director = new Director();
type Replay = {
  seed: number;
  observed: Observation;
  peak: number;
  prompt: Question;
};
let replay: Replay | undefined;
let observed = new Observation();
let promptNow: Question | undefined;
let captured = false;
let show = false,
  delay = 0,
  predictionEnd = 0,
  revealed = false,
  pick: boolean | undefined;
const track = (i: number, x: number) => observed.track(i, x);

function captureMoment() {
  if (captured || (!show && !replay) || lastPhase !== 3) return;
  const { critical, burst } = timing(height, kind, seed, hero);
  if (time < critical + (broken ? 0.28 : burst)) return;
  const c = snapshots[replay ? 1 : 0],
    source = renderer.domElement;
  const width = Math.min(source.width, source.height * (focus ? 1.35 : 0.96));
  const h = (width * c.height) / c.width;
  const y = (source.height - h) / 2 + (focus ? 0.04 : 0.09) * source.height;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.drawImage(
    source,
    (source.width - width) / 2,
    y,
    width,
    h,
    0,
    0,
    c.width,
    c.height,
  );
  captured = true;
}

function setup(prior: Replay, x: number) {
  loop.value = 'off';
  reset(prior, x);
  compare.hidden = false;
  compare.dataset.state = 'setup';
  compareTitle.textContent = tr('同一局 · 選好落點再下壓');
  ui('#again').textContent = tr('由我下壓');
  for (const button of compare.querySelectorAll<HTMLButtonElement>(
    '[data-x]',
  )) {
    const place = Number(button.dataset.x);
    button.classList.toggle('active', place === x);
    button.onclick = () => setup(prior, place);
  }
  go.textContent = tr('▶ 由我下壓');
}
function compareResults() {
  const prior = replay!;
  compare.hidden = false;
  compare.dataset.state = 'done';
  compareTitle.textContent = tr(prior.prompt.title);
  const place = offset < 0 ? '偏左' : offset > 0 ? '偏右' : '正中';
  for (const [i, sample] of [prior.observed, observed].entries()) {
    const label = i ? '這次 · ' + place : '剛才 · 正中';
    captions[i].textContent = tr(
      label +
        ' · ' +
        (sample.judge(prior.prompt) ? '會' : '不會') +
        '\n' +
        sample.evidence +
        '\n峰值 ' +
        (i ? peak : prior.peak) +
        '%',
    );
  }
  ui('#again').textContent = tr('換個落點');
  status.textContent = tr('相同亂數 · 落點對照');
  go.textContent = tr('↻ 換落點');
}
take.onclick = () => {
  if (revealed && promptNow)
    setup({ seed, observed, peak, prompt: promptNow }, 0);
};
ui('#again').onclick = () => {
  if (!replay) return;
  if (done) setup(replay, offset);
  else go.click();
};
ui('#watch').onclick = () => {
  loop.value = 'guess';
  advanceShow();
};
function resetShow() {
  show = false;
  delay = 0;
  revealed = false;
  pick = undefined;
  promptNow = undefined;
  compare.hidden = quiz.hidden = take.hidden = true;
  why.textContent = tr('');
  const option = loop.querySelector<HTMLOptionElement>('[value=guess]')!;
  option.disabled = mill.visible;
  if ((mill.visible || challenge) && loop.value === 'guess') loop.value = 'off';
}
function advanceShow() {
  menu.selectedIndex = director.next(menu.selectedIndex, recipes.length);
  demo();
  begin();
}
function startShow() {
  compare.hidden = true;
  if (challenge || replay || mill.visible || loop.value !== 'guess') return;
  promptNow = director.ask(hero !== 'phone' && response[kind][2] < 1);
  show = true;
  delay = 180;
  quiz.hidden = false;
  quiz.dataset.state = 'vote';
  question.textContent = tr(promptNow.title + '  3');
  ui('#yes').parentElement!.hidden = false;
  for (const id of ['yes', 'no']) {
    const btn = ui('#' + id);
    btn.classList.remove('active');
    btn.onclick = () => {
      if (delay > 0 && !revealed) {
        pick = id === 'yes';
        ui('#yes').classList.toggle('active', pick);
        ui('#no').classList.toggle('active', !pick);
      }
    };
  }
}
function reveal() {
  revealed = true;
  delay = 180;
  quiz.dataset.state = 'answer';
  take.hidden = false;
  const yes = observed.judge(promptNow!);
  const result =
    pick === undefined ? '結果' : pick === yes ? '猜中了' : '差一點';
  question.textContent = tr(
    result + ' · ' + (yes ? '會' : '不會') + ' ｜ ' + promptNow!.title,
  );
  why.textContent = tr(observed.evidence);
  status.textContent = tr('本輪結束');
}
function showTick() {
  if (!show || !delay) return false;
  if (!revealed && delay === 180) predictionEnd = performance.now() + 3000;
  if (!revealed && delay === 1 && performance.now() < predictionEnd)
    return true;
  if (!revealed && delay % 60 === 0) {
    question.textContent = tr(promptNow!.title + '  ' + Math.ceil(delay / 60));
    status.textContent = tr('等待預測');
  }
  if (!--delay) {
    if (revealed) advanceShow();
    else {
      ui('#yes').parentElement!.hidden = true;
      quiz.dataset.state = 'live';
      question.textContent = tr(promptNow!.title);
      if (pick !== undefined)
        why.textContent = tr('你猜 ' + (pick ? '會' : '不會'));
    }
  }
  return true;
}
loop.onchange = () => {
  if (show || replay) reset();
};
let audioDeadline = 0;
let soundStage = -1,
  releaseAt = 0,
  releaseCue = false;
function begin() {
  releaseAt = 0;
  soundStage = -1;
  releaseCue = false;
  const voiceStart = stamp();
  if (!muted) prepareVoice(menu.selectedIndex);
  voiceMs += stamp() - voiceStart;
  audioDeadline = performance.now() + 3000;
  round++;
  startShow();
  pressure(0);
  running = true;
  go.textContent = tr(challenge ? '■ 停壓' : 'Ⅱ 暫停');
  status.textContent = tr(mill.visible ? '進料中' : '下降中');
}
// On ANGLE the first draw can still stall after shader compilation. Exercise
// both shell variants and the per-instance colour path before play starts.
async function warmMaterials() {
  const canvas = renderer.domElement;
  canvas.style.visibility = 'hidden';
  renderer.setScissor(0, 0, 2, 2);
  renderer.setScissorTest(true);
  debris.count = 1;
  debris.setColorAt(0, new T.Color());
  const trial = new R.World({ x: 0, y: -14, z: 0 });
  try {
    // Run the first convex contacts while the GPU prepares the draws. This
    // world never participates in a scored round and emits no impact sounds.
    trial.createCollider(
      R.ColliderDesc.cylinder(0.16, 1.85).setTranslation(0, -0.16, 0),
    );
    // Warm the cutter geometry and both vertex-colour variants too. The
    // first switch from a transparent bottle to a solid cone used to block.
    model.geometry.dispose();
    model.geometry = createProp(47);
    skin.vertexColors = true;
    mill.visible = true;
    for (const variant of ['egg', 'glass'] as const) {
      skin.transparent = variant === 'glass';
      skin.needsUpdate = true;
      fracture.reset(variant, 2);
      fracture.prepare(trial, model, 2, profiles[variant][4], true);
      fracture.break();
      for (let i = 0; i < 12; i++) {
        trial.step();
        fracture.update(true);
      }
      renderer.render(scene, camera);
      for (const { body } of fracture.pieces) trial.removeRigidBody(body);
    }
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (fence) {
      gl.flush();
      while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED)
        await new Promise(requestAnimationFrame);
      gl.deleteSync(fence);
    }
  } finally {
    trial.free();
    mill.visible = false;
    fracture.reset(undefined, 0);
    renderer.setScissorTest(false);
    renderer.clear();
    canvas.style.visibility = '';
  }
}
async function start() {
  await R.init();
  mill.visible = false;
  view();
  status.textContent = tr('正在預熱材質與物理引擎…');
  await new Promise(requestAnimationFrame);
  bake();
  await warmMaterials();

  categories.forEach((name, i) => {
    const group = document.createElement('optgroup');
    group.label = tr(name);
    recipes
      .slice(i * 10, i * 10 + 10)
      .forEach(([name], j) =>
        group.append(new Option(tr(name), String(i * 10 + j))),
      );
    menu.append(group);
  });
  const custom = new Option(tr('自訂模型'), 'custom');
  custom.disabled = true;
  menu.append(custom);
  menu.value = '33';
  demo();
  ui('#random').onclick = () => {
    request++;
    randomProp();
  };
  ui('#sound').onclick = () => {
    muted = !muted;
    if (!muted) {
      enable();
      prepareVoice(menu.selectedIndex);
    }
    ui('#sound').textContent = tr(muted ? '聲音 關' : '聲音 開');
  };

  let request = 0;
  menu.onchange = () => {
    request++;
    demo();
  };

  function open(file?: File) {
    if (!file) return;
    cancelImport();
    const id = ++request;
    running = false;
    next.hidden = true;
    crushOn.hidden = true;
    go.disabled = true;
    status.textContent = tr('讀取中 · 重置可取消');
    function fail() {
      if (id !== request) return;
      reset();
      status.textContent = tr(
        file!.size > 25000000
          ? '檔案超過 25 MB'
          : '無法讀取，請檢查格式或簡化模型',
      );
    }
    if (file.size > 25000000) {
      fail();
      return;
    }
    worker = new Worker(new URL('./import.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      if (id !== request) return;
      if (!data) {
        fail();
        return;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(data.positions, 3));
      g.setAttribute('normal', new T.BufferAttribute(data.normals, 3));
      if (data.indices) g.setIndex(new T.BufferAttribute(data.indices, 1));
      load(g, file.name, 0xff5115, 'hard', {
        height: data.height,
        points: data.points.map((v: number[]) => new T.Vector3().fromArray(v)),
      });
      menu.value = 'custom';
    };
    worker.postMessage(file);
  }
  const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
  input.onchange = () => {
    open(input.files?.[0]);
    input.value = '';
  };
  window.ondragover = (e) => e.preventDefault();
  window.ondrop = (e) => {
    e.preventDefault();
    open(e.dataTransfer?.files[0]);
  };
  for (const id of ['press', 'mill'])
    ui('#' + id).onclick = () => {
      request++;
      press.visible = id === 'press';
      mill.visible = !press.visible;
      ui('#press').classList.toggle('active', press.visible);
      ui('#mill').classList.toggle('active', mill.visible);
      reset();
      view();
    };
  ui('#reset').onclick = () => {
    request++;
    reset();
    view();
  };
  go.onclick = () => {
    if (!muted) enable();

    if (challenge && running) {
      score();
      finish();
      return;
    }
    if (done && replay) {
      setup(replay, offset);
      return;
    }
    if (done) reset();
    if (!time && !running && !show) {
      begin();
      return;
    }
    running = !running;
    go.textContent = tr(running ? 'Ⅱ 暫停' : '▶ 繼續');
    status.textContent = tr(running ? '運轉中' : '已暫停');
  };

  ui('#challenge').onclick = () => {
    request++;
    challenge = !challenge;
    streak = 0;
    reset();
  };
  window.addEventListener('keydown', (e) => {
    if (
      e.code !== 'Space' ||
      e.repeat ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLButtonElement ||
      (e.target instanceof HTMLElement && e.target.tagName === 'SUMMARY')
    )
      return;
    e.preventDefault();
    go.click();
  });

  let prev = performance.now(),
    acc = 0;
  renderer.setAnimationLoop((now) => {
    const started = stamp();
    const buffering =
      running &&
      !muted &&
      press.visible &&
      time === 0 &&
      now < audioDeadline &&
      waiting(shell ?? (can ? 'can' : hero === 'phone' ? 'glass' : ''));
    if (buffering) status.textContent = tr('準備音效中…');
    if (running && !buffering) {
      const { contact, critical } = timing(height, kind, seed, hero);
      const slow =
        shake > 0.001 ||
        (press.visible &&
          time >= Math.max(contact - 0.06, critical - 0.18) &&
          time < critical + 0.09);

      const rate =
        challenge || show
          ? 1
          : speed.value === 'auto'
            ? slow
              ? hero
                ? profiles[hero][6]
                : 0.32
              : 1.35
            : Number(speed.value);
      acc += Math.min(0.1, (now - prev) / 1000) * rate;
    } else acc = 0;
    const interval = now - prev;
    prev = now;
    while (acc >= 1 / 60 && running) {
      if (!showTick()) step(acc < 2 / 60, now, interval);
      acc -= 1 / 60;
    }
    rod.scale.y = 3.62 - head.position.y;
    rod.position.y = 0.48 + rod.scale.y / 2;

    hum(running && !delay && !buffering && !muted, loadRatio);
    const jitter = running
      ? (Math.random() - 0.5) * (shake + loadRatio * 0.007)
      : 0;
    camera.position.y += jitter;

    contactShadow.visible = model.visible;
    contactShadow.scale.set(
      0.62 + previousCompression * 0.55,
      1,
      0.43 + previousCompression * 0.45,
    );
    const submit = stamp();
    renderer.render(scene, camera);
    const rendered = stamp();
    costs[1] = rendered - submit;
    if (releaseCue) {
      releaseCue = false;
      if (!muted)
        materialSound(
          menu.selectedIndex,
          2,
          peak / 100,
          broken,
          offset,
          releaseAt,
        );
    }
    if (!muted && running && broken && press.visible)
      flySound(
        (observed.right - observed.left) /
          Math.max(6, observed.right + observed.left) +
          offset,
      );
    captureMoment();
    if (bench)
      Object.assign(window, {
        crushStats: {
          rendered,
          deformationMs,
          voiceMs,
          templates: templates.size,
          cost: [...costs, stamp() - started].map(
            (v) => Math.round(v * 100) / 100,
          ),
          seed,
          offset,
          topic: promptNow?.topic,
          positive: promptNow?.positive,
          left: observed.left,
          right: observed.right,
          remaining: observed.remaining,
          lowest: observed.lowest,
          answer: revealed ? observed.judge(promptNow!) : null,
          fragments: broken,
          violations: mill.visible ? feed.violations : 0,
          clearance: mill.visible ? feed.minClearance : null,
          out: mill.visible ? feed.ejected : 0,
          expected: points.length,
          stalled: feed.stalled,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
          bodies: world.bodies.len(),
          round,
          phase: lastPhase,
        },
      });

    costs.fill(0);
    deformationMs = voiceMs = 0;
    camera.position.y -= jitter;
  });
}
start().catch((e) => {
  console.error(e);
  status.textContent = tr('初始化失敗，請重新整理');
});
