import {
  materialSound,
  prepareVoice,
  flySound,
  cacheVoice,
  alignRelease,
  chime,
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
import { workshop, nameplate, turned, softboxes, shade } from './stage';
import { Burst } from './fx';
import { crackable } from './cracks';
import { kitFor, sizeOf, puddle, wet, milled, milledSkin } from './shards';
import { Governor, smooth, remember } from './quality';
import * as career from './career';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { sample } from './import';
import { updateNormals } from './normals';

// CPU timings in milliseconds, emitted only in the local benchmark mode.
// Physics, WebGL submission, generation, disposal and scene preparation.
const benchMode = new URLSearchParams(location.search).get('bench');
const bench = benchMode !== null;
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
// Modest GPUs keep every effect except multisampling and the live shadow map.
const crisp = smooth();
const renderer = new T.WebGLRenderer({
  antialias: crisp,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = T.NeutralToneMapping;
renderer.shadowMap.enabled = crisp || devicePixelRatio >= 2;
renderer.shadowMap.type = T.PCFShadowMap;
scene.background = new T.Color(0x151b22);
panel.prepend(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enablePan = false;
controls.minDistance = 4;
controls.maxDistance = 40;
const room = softboxes();
const pmrem = new T.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(room, 0.03).texture;
pmrem.dispose();
const light = new T.DirectionalLight(0xfff6e2, 2.4);
light.position.set(-5, 6.4, 6);
light.intensity = 2.7;
light.castShadow = true;
light.shadow.mapSize.set(512, 512);
light.shadow.bias = -0.0008;
light.shadow.normalBias = 0.03;
Object.assign(light.shadow.camera, {
  left: -2.6,
  right: 2.6,
  top: 2.6,
  bottom: -2.6,
  near: 1,
  far: 20,
});
scene.environmentIntensity = 0.95;
scene.add(light);
const rim = new T.DirectionalLight(0x9fd0ee, 1.9);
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
const tooled = turned();
const plate = renderer.shadowMap.enabled
  ? new T.MeshStandardMaterial({
      color: 0x9aa3ab,
      map: tooled,
      metalness: 0.35,
      roughness: 0.42,
    })
  : alloy(0xa9b1b7, tooled);
mesh(press, box(5, 0.42, 3.9), iron, 0, -0.53);
const platen = mesh(press, cylinder(1.85, 0.32), plate, 0, -0.16);
platen.receiveShadow = true;
platen.material = [steel, plate, plate] as unknown as T.Material;
mesh(press, cylinder(1.86, 0.05), dark, 0, -0.24);
for (const x of [-2, 2]) {
  mesh(press, cylinder(0.145, 5.2), steel, x, 2.12, -0.84);
  for (const y of [0, 4.2])
    mesh(press, cylinder(0.25, 0.65), iron, x, y, -0.84);
  for (const z of [-1.5, 1.5])
    mesh(press, cylinder(0.135, 0.09, 6), steel, x, -0.29, z);
}
mesh(
  press,
  new RoundedBoxGeometry(4.9, 0.78, 2.7, 4, 0.13),
  yellow,
  0,
  4.55,
  -0.36,
);
mesh(
  press,
  new T.PlaneGeometry(3.3, 0.42),
  new T.MeshBasicMaterial({ map: nameplate() }),
  0,
  4.53,
  0.996,
);
const lampMaterial = new T.MeshBasicMaterial({ color: 0x3a1510 });
for (const x of [-2.05, 2.05]) {
  mesh(press, cylinder(0.15, 0.1, 20), dark, x, 4.98, 0.3);
  mesh(press, new T.SphereGeometry(0.13, 20, 12), lampMaterial, x, 5.06, 0.3);
}
// Hydraulic feed lines give the ram a readable power source.
for (const sign of [-1, 1]) {
  const line = new T.CatmullRomCurve3([
    new T.Vector3(sign * 0.75, 5.0, -0.5),
    new T.Vector3(sign * 1.2, 5.65, -0.7),
    new T.Vector3(sign * 2.3, 5.2, -1.4),
    new T.Vector3(sign * 2.5, 2.5, -1.75),
    new T.Vector3(sign * 2.3, -0.5, -1.7),
  ]);
  mesh(press, new T.TubeGeometry(line, 40, 0.07, 8), dark);
}
mesh(press, cylinder(0.97, 1.3), iron, 0, 4.45);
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
const grid = workshop();
scene.add(grid);

// Only the ram and the item cast, only the platen receives. The floor shade
// is painted, so the shadow lookup never runs over the whole screen.
for (const o of head.children) o.castShadow = true;
// The frame never moves: one draw per material instead of one per bolt.
function weld(parent: T.Object3D) {
  const groups = new Map<T.Material, T.Mesh[]>();
  for (const o of parent.children)
    if (o instanceof T.Mesh && !o.receiveShadow && o !== rod) {
      const list = groups.get(o.material) ?? [];
      list.push(o);
      groups.set(o.material, list);
    }
  for (const [material, parts] of groups) {
    if (parts.length < 2) continue;
    const cast = parts[0].castShadow;
    const merged = mergeGeometries(
      parts.map((o) => {
        o.updateMatrix();
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        return g.applyMatrix4(o.matrix);
      }),
    );
    parent.remove(...parts);
    mesh(parent, merged, material).castShadow = cast;
  }
}
weld(press);
weld(head);
renderer.shadowMap.autoUpdate = false;
const fx = new Burst();
press.add(fx.group);

let focus = false,
  dragged = false;
controls.addEventListener('start', () => (dragged = true));
ui('#focus').onclick = () => {
  focus = !focus;
  ui('#focus').classList.toggle('active', focus);
  view();
};
function view() {
  const w = panel.clientWidth,
    h = Math.max(panel.clientHeight, 1);
  renderer.setSize(w, h);
  dragged = false;
  camera.aspect = w / h;
  // Keep the machine clear of the title copy and of the hold button.
  if (mode === 'intro' && w > h) camera.setViewOffset(w, h, -w * 0.21, 0, w, h);
  else if (mode === 'run') camera.setViewOffset(w, h, 0, h * 0.045, w, h);
  else camera.clearViewOffset();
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
const cracks = crackable(skin);
const model = mesh(scene, new T.BufferGeometry(), skin);
model.castShadow = true;

const juice = wet();
const splash = new T.InstancedMesh(puddle(), juice, 24);
press.add(splash);
{
  const spot = new T.Object3D();
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      r = 0.35 + ((i * 7) % 11) * 0.085;
    spot.position.set(Math.cos(a) * r, 0.004 + i * 0.0006, Math.sin(a) * r);
    spot.rotation.y = -a;
    spot.scale.set(0.2 + 0.4 * Math.sin(i * 4) ** 2, 0.09, 0.12 + (i % 4) * 0.05);
    spot.updateMatrix();
    splash.setMatrixAt(i, spot.matrix);
    splash.setColorAt(i, new T.Color(1, 1, 1));
  }
}
// Every fourth piece uses the kit's second shape: rind among pulp, slivers
// among plates.
const debris = new T.InstancedMesh<T.BufferGeometry, T.Material>(
    milled,
    milledSkin,
    2200,
  ),
  flakes = new T.InstancedMesh<T.BufferGeometry, T.Material>(
    milled,
    milledSkin,
    560,
  );
flakes.frustumCulled = false;
scene.add(flakes);
let kitId = -1;
const flaky = (i: number) => i % 4 === 0;
const slot = (i: number) => (flaky(i) ? i / 4 : i - Math.floor(i / 4) - 1);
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
type Mode = 'intro' | 'free' | 'run' | 'sum';
let mode: Mode = 'intro',
  attract = false;
let run:
  | {
      items: number[];
      scores: number[];
      readings: number[];
      total: number;
      pace: number;
      down: boolean;
      shot: number;
      worth: number;
      daily: boolean;
      seed: number;
      random: () => number;
      beat?: number;
      before: boolean;
    }
  | undefined;
const record = career.read();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let freeze = 0,
  trauma = 0,
  flash = 0,
  zoom = 0,
  focusY = 1.2,
  burstAt = -1;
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
  if (run) {
    // The last stretch is unlabelled: cracks, sound and shake are the gauge.
    ui('#fill').style.transform =
      `scaleX(${(result ? reading : Math.min(reading, career.HIDDEN_FROM)) / 100})`;
    ui('#gauge').classList.toggle(
      'blind',
      !result && reading >= career.HIDDEN_FROM,
    );
    peak = Math.max(Math.round(value * 100), peak);
    return;
  }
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
  new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    map: shade(),
    transparent: true,
    depthWrite: false,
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
  fx.clear();
  cracks.reset(seed, paint.color, kind === 'juicy', kitId === 19);
  freeze = trauma = flash = 0;
  burstAt = -1;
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
  idle = 0;
  model.scale.setScalar(1);
  model.position.y = height / 2 + (mill.visible ? 1 : 0);
  debris.count = flakes.count = 0;
  const kit = kitFor(kitId, kind === 'juicy');
  if (press.visible) {
    [debris.geometry, debris.material] = kit[0];
    [flakes.geometry, flakes.material] = kit[1];
  } else {
    debris.geometry = milled;
    debris.material = milledSkin;
  }
  head.position.y = 3.35;
  grid.position.y = mill.visible ? -3 : -0.74;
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
  sampleColors(g);
  kitId = recipes.findIndex((r) => r[0] === name);
  ui('#fileName').textContent = kitId >= 0
    ? tr(name)
    : name;
  reset();
}

// Spread rigid-body construction over the approach. Position each sample in
// the strained object at failure, but keep the colliders disabled until release.
const tint = new T.Color();
// 32 colours drawn in proportion to visible area, so tiny details such as the
// pips on a die don't dominate its debris.
let palette: T.Color[] = [];
function sampleColors(g: T.BufferGeometry) {
  palette = [];
  const c = g.attributes.color,
    p = g.attributes.position,
    index = g.index;
  if (!c || !index) return;
  const stride = 3 * Math.max(1, Math.floor(index.count / 9000));
  const at = [0, 1, 2].map(() => new T.Vector3());
  const areas: [number, number][] = [];
  let total = 0;
  for (let i = 0; i + 2 < index.count; i += stride) {
    at.forEach((v, k) => v.fromBufferAttribute(p, index.getX(i + k)));
    at[1].sub(at[0]);
    at[2].sub(at[0]);
    total += at[1].cross(at[2]).length();
    areas.push([total, index.getX(i)]);
  }
  for (let n = 0, k = 0; n < 32; n++) {
    while (areas[k][0] < (total * (n + 0.5)) / 32) k++;
    palette.push(new T.Color().fromBufferAttribute(c, areas[k][1]));
  }
}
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
    // Painted toys and food break into their own colours, not one tint.
    if (skin.vertexColors && !juicy && !hero) {
      tint.copy(palette[Math.floor(random() * palette.length)] ?? paint.color);
    }
    // Rind keeps the skin colour, everything else shows the flesh.
    if (juicy && flaky(i) && palette.length)
      tint.copy(palette[(i * 5) % palette.length]);
    (flaky(i) ? flakes : debris).setColorAt(
      slot(i),
      tint.multiplyScalar(0.58 + random() * 0.6),
    );
    const heft = sizeOf(i),
      push = heft > 2 ? 1.3 : 1;
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setEnabled(false)
        .setTranslation(
          p.x + (random() - 0.5) * 0.15,
          y + random() * 0.12,
          p.z + (random() - 0.5) * 0.15,
        )
        .setRotation(
          new T.Quaternion().setFromEuler(
            new T.Euler(random() * 6, random() * 6, random() * 6),
          ),
        )
        .setAngvel({
          x: random() * 9,
          y: random() * 5,
          z: random() * 8,
        })
        .setLinvel(
          p.x * speed * push + random() - 0.5,
          random() * (hero === 'melon' ? 5 : 2),
          p.z * speed * push + random() - 0.5,
        ),
    );
    const collider = R.ColliderDesc.ball(heft > 2 ? 0.18 : 0.094).setFriction(0.48);
    // Filter contacts within the same ejecta layer. Pulp only collides with steel.
    const layer = juicy ? 2 : 2 << (i % 4);
    // Big heroes start inside the pack, so they only meet steel as well.
    collider.setCollisionGroups(
      (layer << 16) | (juicy || heft > 2 ? 1 : 31 ^ layer),
    );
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
    ? time + (critical - contact) / (run?.pace ?? 150)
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
      if (run) settle();
      else {
        score();
        go.disabled = true;
        go.textContent = tr('超過極限');
      }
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
    if (!hero && response[kind][2] < 1)
      cracks.set(phase < 3 ? state.progress : 1, state.compression);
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
      if (phase === 3) climax(state.broken);
      if (run && !result && phase === 2) run.before = true;
      if (run && !result && phase === 2) navigator.vibrate?.([25, 60, 25, 60]);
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
      if ((hero && !can) || lastStep || state.complete) {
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
      juice.color.copy(paint.color).multiplyScalar(0.6);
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
    broken = points.length;
    flakes.count = Math.ceil(broken / 4);
    debris.count = broken - flakes.count;
    if (flakes.instanceColor) flakes.instanceColor.needsUpdate = true;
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
      const size = sizeOf(i);
      matrix.scale.set(size, size * (0.8 + (i % 5) * 0.08), size);
      matrix.updateMatrix();
      (flaky(i) ? flakes : debris).setMatrixAt(slot(i), matrix.matrix);
    });
    flakes.instanceMatrix.needsUpdate = true;
    debris.instanceMatrix.needsUpdate = true;
  }

  if (splash.visible)
    splash.scale.x = splash.scale.z = Math.min(1.05, splash.scale.x + 0.045);
  shake *= 0.82;
  if (state.release && displayMeter.dataset.phase)
    displayMeter.dataset.phase = '';
  if (state.complete) endCycle();
}
// One beat of silence, then the hit. Particles stay off while a left/right
// question is open so they can't be mistaken for counted pieces.
function climax(shattered: boolean) {
  const counted = show || !!replay;
  fx.fire(
    paint.color.getHex(),
    shell !== undefined || hero === 'phone',
    kind === 'juicy',
    counted ? 0 : shattered ? 150 : hero ? 50 : 0,
    hero === 'phone',
  );
  burstAt = time;
  if (calm) return;
  freeze = counted ? 0 : 0.085;
  trauma = shattered ? 1 : 0.55;
  flash = shattered ? 0.55 : 0.2;
  if (run) navigator.vibrate?.(90);
}
function endCycle() {
  if (attract) {
    menu.selectedIndex = [0, 33, 14, 32][round % 4];
    demo();
    begin();
    return;
  }
  const id = menu.selectedIndex;
  if (id < recipes.length) {
    const banked = run && reading < 100 ? reading : 0;
    record.items[id] = Math.max(record.items[id] ?? 0, banked);
    career.write(record);
    owned();
  }
  if (run) {
    if (run.scores.length < career.ROUNDS) place();
    else summary();
    return;
  }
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

function setMode(next: Mode) {
  mode = next;
  document.querySelector('main')!.dataset.mode = next;
  controls.enabled = next === 'free';
  view();
}
function owned() {
  ui('#owned').textContent =
    Object.keys(record.items).length + '/' + recipes.length;
}
let wantSound = true;
function leaveAttract() {
  attract = false;
  muted = !wantSound;
  if (wantSound) enable();
}
function free() {
  leaveAttract();
  run = undefined;
  challenge = false;
  ui('#sum').hidden = true;
  setMode('free');
  reset();
}
function intro() {
  free();
  muted = attract = true;
  loop.value = 'off';
  menu.selectedIndex = 0;
  demo();
  setMode('intro');
  ui('#mine').textContent = rival
    ? tr('有人壓出') + ' ' + rival.beat + ' ' + tr('分，換你')
    : record.runs
      ? (record.day !== career.dayKey() ? tr('今日五件') + ' · ' : '') +
        tr('最佳紀錄') +
        ' ' +
        record.best +
        ' · ' +
        tr('道具圖鑑') +
        ' ' +
        Object.keys(record.items).length +
        '/' +
        recipes.length
      : '';
  begin();
}
const breakable = recipes
  .map((r, i) => (r[4] || response[r[1]][2] < 1 ? i : -1))
  .filter((i) => i >= 0);
let rival = career.duel(location.search);
function startRun() {
  leaveAttract();
  ui('#sum').hidden = true;
  loop.value = 'off';
  const today = career.dayKey();
  const daily = record.runs > 0 && record.day !== today;
  const heroes = breakable.filter((i) => recipes[i][4]);
  const others = breakable.filter((i) => !recipes[i][4]);
  challenge = true;
  const invite = rival;
  rival = undefined;
  // The set number fixes items and burst timing, so a shared link is a fair
  // rematch. A newcomer's own set always opens on the melon.
  let seed_ =
    invite?.seed ??
    (daily
      ? Math.imul(today, 2654435761) >>> 0
      : Math.floor(Math.random() * 4294967296));
  const draw = (n: number) => {
    const random = sequence(n / 4294967296);
    return { random, items: career.lineup(heroes, others, random) };
  };
  while (!invite && !record.runs && draw(seed_).items[0])
    seed_ = (seed_ + 1) >>> 0;
  const set = draw(seed_);
  run = {
    // The first run each day is the shared daily set. A newcomer gets melon.
    items: set.items,
    random: set.random,
    seed: seed_,
    beat: invite?.beat,
    before: false,
    scores: [],
    readings: [],
    total: 0,
    pace: 150,
    down: false,
    shot: -1,
    worth: 0,
    daily: daily && !invite,
  };
  setMode('run');
  place();
}
const hold = ui('#hold') as HTMLButtonElement;
function place() {
  const r = run!;
  r.pace = 125 + r.random() * 85;
  r.before = false;
  menu.selectedIndex = r.items[r.scores.length];
  demo();
  hold.disabled = false;
  hold.classList.remove('down');
  hold.textContent = tr('按住加壓');
  ui('#tip').textContent = tr(
    r.scores.length
      ? '爆掉之前放手'
      : r.daily
        ? '今日五件 · 爆掉之前放手'
        : '按住往下壓，爆掉之前放手',
  );
  ui('#total').textContent = String(r.total);
  document.querySelectorAll('#pips i').forEach((pip, i) => {
    pip.className =
      i === r.scores.length
        ? 'now'
        : i < r.scores.length
          ? r.scores[i]
            ? 'good'
            : 'bad'
          : '';
  });
}
function press_() {
  if (!run || result || hold.disabled) return;
  run.down = true;
  hold.classList.add('down');
  hold.textContent = tr('放手就收分');
  if (!time) begin();
  else running = true;
}
function release() {
  if (!run?.down) return;
  run.down = false;
  hold.classList.remove('down');
  if (result) return;
  if (reading > 0) settle();
  else {
    running = false;
    hold.textContent = tr('按住加壓');
  }
}
function settle() {
  const r = run!;
  const gain = career.points(reading);
  result = career.call(reading);
  r.before ||= reading < 100;
  r.scores.push(gain);
  r.readings.push(reading);
  r.total += gain;
  hold.disabled = true;
  const pop = ui('#pop');
  pop.textContent = tr(result);
  const detail = document.createElement('small');
  detail.textContent = gain ? reading + '%  +' + gain : '+0';
  pop.append(detail);
  pop.className = gain ? '' : 'bad';
  void pop.offsetWidth;
  pop.classList.add('go');
  ui('#total').textContent = String(r.total);
  ui('#tip').textContent = '';
  if (!muted && gain) chime(gain / 200);
  if (gain && !calm) freeze = 0.3;
  pressure(loadRatio);
}
function photograph() {
  const r = run!,
    last = r.scores.length - 1;
  // A clean shatter makes a better picture than a slightly higher score.
  const worth = r.scores[last] + (broken ? 70 : 0);
  if (r.shot >= 0 && worth < r.worth) return;
  r.shot = last;
  r.worth = worth;
  const c = shot.getContext('2d')!,
    s = renderer.domElement;
  const w = Math.min(s.width, (s.height * 356) / 590),
    h = (w * 590) / 356;
  c.drawImage(squash, 0, 0);
  c.drawImage(
    s,
    (s.width - w) / 2,
    (s.height - h) * 0.6,
    w,
    h,
    364,
    0,
    356,
    590,
  );
}
const shot = ui('#shot') as HTMLCanvasElement;
const squash = document.createElement('canvas');
squash.width = 356;
squash.height = 590;
function photographBefore() {
  const s = renderer.domElement;
  const w = Math.min(s.width, (s.height * 356) / 590) * 0.94,
    h = (w * 590) / 356;
  squash
    .getContext('2d')!
    .drawImage(
      s,
      (s.width - w) / 2,
      (s.height - h) * 0.5,
      w,
      h,
      0,
      0,
      356,
      590,
    );
}
// The picture has to make sense in a feed with no caption: what was crushed,
// how close it got, and a dare.
function card(r: NonNullable<typeof run>, g: string, top: number) {
  const c = shot.getContext('2d')!;
  const face =
    "'Arial Black', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";
  c.fillStyle = '#0d1116';
  c.fillRect(0, 590, 720, 310);
  c.fillRect(356, 0, 8, 590);
  c.textBaseline = 'alphabetic';
  c.font = '900 24px ' + face;
  for (const [x, label] of [
    [16, '壓碎前'],
    [380, '壓碎後'],
  ] as [number, string][]) {
    const text = tr(label);
    c.fillStyle = '#0d1116';
    c.fillRect(x - 6, 14, c.measureText(text).width + 24, 40);
    c.fillStyle = '#ffcf26';
    c.fillText(text, x + 6, 43);
  }
  const name = tr(recipes[r.items[r.shot]][0]);
  c.fillStyle = '#fff';
  c.font = '900 40px ' + face;
  c.fillText(name + (top ? '  ' + top + '%' : ''), 30, 650, 440);
  c.textAlign = 'right';
  c.fillStyle = '#5df0c4';
  c.font = '900 30px ' + face;
  c.fillText(tr('超越') + ' ' + r.total, 692, 648, 230);
  c.textAlign = 'left';
  c.fillStyle = '#ffcf26';
  c.font = 'italic 900 140px Arial';
  c.fillText(g, 28, 800);
  c.fillStyle = '#fff';
  c.font = '900 118px Arial';
  c.fillText(String(r.total), 160, 796);
  r.scores.forEach((v, i) => {
    c.fillStyle = v ? '#5df0c4' : '#ff5a3c';
    c.fillRect(30 + i * 68, 834, 58, 16);
  });
  c.textAlign = 'right';
  c.fillStyle = '#aeb9c2';
  c.font = '700 20px ' + face;
  c.fillText(
    location.host + location.pathname.replace(/index\.html$/, ''),
    692,
    850,
    300,
  );
  c.fillStyle = '#ffcf26';
  c.font = 'italic 900 34px Arial';
  c.fillText('CRUSH LAB', 692, 762);
  c.fillStyle = '#aeb9c2';
  c.font = '700 24px ' + face;
  if (r.daily)
    c.fillText(
      tr('今日五件') +
        ' ' +
        new Date().toLocaleDateString(document.documentElement.lang),
      692,
      800,
      260,
    );
  c.textAlign = 'left';
}
function summary() {
  const r = run!;
  const g = career.grade(r.total),
    beaten = r.total > record.best && record.runs > 0;
  const gap = record.best - r.total;
  record.best = Math.max(record.best, r.total);
  record.runs++;
  record.day = career.dayKey();
  career.write(record);
  running = false;
  ui('#rank').textContent = g;
  const n = document.createElement('span');
  n.textContent = String(r.total);
  ui('#rank').append(n);
  const top = r.readings.reduce((m, v) => (v < 100 ? Math.max(m, v) : m), 0);
  const up = career.toNext(r.total);
  ui('#verdict').textContent = [
    r.beat !== undefined
      ? tr(r.total > r.beat ? '贏過對手' : '輸給對手') + ' ' + r.beat
      : beaten
        ? tr('刷新最佳紀錄')
        : gap > 0
          ? tr('最佳紀錄') + ' ' + record.best
          : tr('最接近極限') + ' ' + top + '%',
    up ? tr('再多') + ' ' + up + ' ' + tr('分升級') : '',
  ]
    .filter(Boolean)
    .join(' · ');
  ui('#list').replaceChildren(
    ...r.items.map((id, i) => {
      const li = document.createElement('li');
      for (const [tag, text] of [
        ['span', tr(recipes[id][0])],
        ['span', r.readings[i] >= 100 ? tr('壓爆了') : r.readings[i] + '%'],
        ['b', '+' + r.scores[i]],
      ])
        li.append(
          Object.assign(document.createElement(tag), { textContent: text }),
        );
      return li;
    }),
  );
  card(r, g, top);
  ui('#share').textContent = tr('分享結果');
  setMode('sum');
  ui('#sum').hidden = false;
  ui('#retry').focus();
}
ui('#share').onclick = () =>
  shot.toBlob(async (blob) => {
    if (!blob) return;
    const total = ui('#rank span').textContent;
    const file = new File([blob], `crush-lab-${total}.png`, {
      type: blob.type,
    });
    const link = new URL(location.pathname, location.href);
    link.searchParams.set('five', String(run?.seed ?? 0));
    link.searchParams.set('beat', total ?? '0');
    const data = {
      files: [file],
      title: 'CRUSH LAB',
      text: `CRUSH LAB ${total} · ${tr('敢比嗎')} ${link}`,
    };
    if (navigator.canShare?.(data)) {
      await navigator.share(data).catch(() => {});
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    const copied = await navigator.clipboard
      ?.writeText(data.text)
      .then(() => true)
      .catch(() => false);
    ui('#share').textContent = tr(copied ? '連結已複製，圖片已存' : '圖片已存');
  });
ui('#play').onclick = ui('#retry').onclick = startRun;
ui('#free').onclick = ui('#leave').onclick = free;
ui('#quit').onclick = ui('#home').onclick = intro;
ui('#guess').onclick = () => {
  free();
  loop.value = 'guess';
  advanceShow();
};
hold.onpointerdown = (e) => {
  if (e.button) return;
  hold.setPointerCapture(e.pointerId);
  press_();
};
hold.onpointerup = hold.onpointercancel = release;
hold.oncontextmenu = (e) => e.preventDefault();
window.addEventListener('blur', release);

// Portraits come from the real models, two per frame, into a small target.
const portraits = new Map<number, ImageData>();
function portrait(id: number) {
  const n = 144;
  const target = new T.WebGLRenderTarget(n, n, { samples: 4 });
  const set = new T.Scene();
  set.environment = scene.environment;
  const sun = new T.DirectionalLight(0xffffff, 3);
  sun.position.set(-3, 4, 5);
  const g = templates.get(id)?.geometry.clone() ?? createProp(id);
  g.computeBoundingSphere();
  const { center, radius } = g.boundingSphere!;
  const colored = !!g.attributes.color;
  const m = new T.MeshStandardMaterial({
    color: colored ? 0xffffff : recipes[id][2],
    vertexColors: colored,
    roughness: 0.4,
    side: T.DoubleSide,
  });
  set.add(sun, new T.Mesh(g, m));
  const eye = new T.PerspectiveCamera(30, 1, 0.1, 50);
  eye.position
    .copy(center)
    .add(new T.Vector3(0.45, 0.4, 1).setLength(radius * 4));
  eye.lookAt(center);
  const clear = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(set, eye);
  const raw = new Uint8Array(n * n * 4);
  renderer.readRenderTargetPixels(target, 0, 0, n, n, raw);
  renderer.setRenderTarget(null);
  renderer.setClearAlpha(clear);
  const image = new ImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = 4 * (x + (n - 1 - y) * n),
        b = 4 * (x + y * n);
      for (let k = 0; k < 3; k++)
        image.data[b + k] = 255 * Math.pow(raw[a + k] / 255, 1 / 2.2);
      image.data[b + 3] = raw[a + 3];
    }
  g.dispose();
  m.dispose();
  target.dispose();
  return image;
}
const book = ui('#book');
ui('#book-open').onclick = () => {
  book.hidden = false;
  const todo: [number, HTMLCanvasElement][] = [];
  ui('#shelf').replaceChildren(
    ...recipes.map(([name], id) => {
      const b = document.createElement('button'),
        c = document.createElement('canvas'),
        s = document.createElement('i'),
        label = document.createElement('span');
      c.width = c.height = 144;
      label.textContent = tr(name);
      s.textContent = '★'.repeat(career.stars(record.items[id]));
      b.classList.toggle('seen', id in record.items);
      b.append(c, label, s);
      b.onclick = () => {
        book.hidden = true;
        menu.selectedIndex = id;
        menu.dispatchEvent(new Event('change'));
      };
      todo.push([id, c]);
      return b;
    }),
  );
  const draw = () => {
    for (const [id, c] of todo.splice(0, 2)) {
      const image = portraits.get(id) ?? portrait(id);
      portraits.set(id, image);
      c.getContext('2d')!.putImageData(image, 0, 0);
    }
    if (todo.length && !book.hidden) requestAnimationFrame(draw);
  };
  draw();
  ui('#book-close').focus();
};
ui('#book-close').onclick = () => {
  book.hidden = true;
  ui('#book-open').focus();
};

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
  // Link the programs in parallel instead of one by one at the first draw.
  debris.count = flakes.count = 1;
  debris.setColorAt(0, new T.Color());
  flakes.setColorAt(0, new T.Color());
  fracture.reset('glass', 2);
  model.geometry.dispose();
  model.geometry = createProp(47);
  skin.vertexColors = true;
  // Some drivers never report completion. The first draw compiles anyway.
  if (soft) renderer.setRenderTarget(soft);
  await Promise.race([
    renderer.compileAsync(scene, camera),
    new Promise((done) => setTimeout(done, 2000)),
  ]);
  renderer.setRenderTarget(null);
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
      // Burst layers too: their first draw used to land on the first crush.
      fx.fire(0xffffff, false, variant === 'egg', 10, true);
      fx.update(0.016, 0);
      splash.visible = true;
      draw();
      for (const { body } of fracture.pieces) trial.removeRigidBody(body);
    }
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (fence) {
      gl.flush();
      // Warm-up is optional. A busy GPU must never hold the title screen.
      const limit = performance.now() + 1500;
      while (
        performance.now() < limit &&
        gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED
      )
        await new Promise((next) => setTimeout(next, 16));
      gl.deleteSync(fence);
    }
  } finally {
    trial.free();
    mill.visible = splash.visible = false;
    fx.clear();
    fracture.reset(undefined, 0);
    renderer.setScissorTest(false);
    renderer.clear();
    canvas.style.visibility = '';
  }
}
// Hidden layers must leave the compositor, not just turn transparent.
function overlay(id: string, amount: number) {
  const el = ui(id);
  el.hidden = amount < 0.01;
  if (!el.hidden) el.style.opacity = amount.toFixed(3);
}
const governor = new Governor(location.search.includes('fixed') ? 0 : 3);
if (!crisp && devicePixelRatio < 2) {
  governor.level = 1;
  resolution();
}
function degrade() {
  remember();
  resolution();
  view();
}
// Two-sample edges for modest GPUs. The context's own multisampling is four
// samples at full size and doubled the frame cost on a GT 710.
const soft =
  !crisp && devicePixelRatio < 2 && !location.search.includes('nosoft')
    ? new T.WebGLRenderTarget(4, 4, { samples: 2 })
    : undefined;
if (soft) soft.texture.colorSpace = T.SRGBColorSpace;
const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const screen = new T.Scene();
screen.add(
  new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: soft?.texture ?? null,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  ),
);
function draw() {
  if (!soft) return renderer.render(scene, camera);
  // Stay on the same target when quality drops. Drawing to the screen instead
  // needs another variant of every shader and froze slow machines for seconds.
  if (governor.level > 1 && soft.samples) {
    soft.samples = 0;
    soft.dispose();
  }
  const { width, height } = renderer.domElement;
  if (soft.width !== width || soft.height !== height)
    soft.setSize(width, height);
  renderer.setRenderTarget(soft);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(screen, lens);
}
function resolution() {
  const base = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(
    governor.level < 3 ? Math.min(base, 1.25) * 0.85 : Math.min(base, 1) * 0.7,
  );
}
let tickShadow = false,
  idle = 0;
let heat = 0;
const state_released = () => freeze > 0 && lastPhase === 3;
// The orbit camera stays the source of truth. Each frame is drawn from a
// closer, steadier or shaken copy of it, then restored.
const restPosition = new T.Vector3(),
  restTurn = new T.Quaternion(),
  aimAt = new T.Vector3();
function direct(dt: number) {
  restPosition.copy(camera.position);
  restTurn.copy(camera.quaternion);
  const after = lastPhase === 3;
  const want =
    dragged || focus || mill.visible
      ? 0
      : lastPhase < 0
        ? 0.24
        : [0.32, 0.4, 0.5, 0.3][lastPhase];
  const y = after ? 0.75 : T.MathUtils.clamp(height * 0.55 + 0.25, 0.9, 1.7);
  const ease = 1 - Math.exp(-dt * (after ? 7 : 2.6));
  zoom += ((calm ? Math.min(want, 0.3) : want) - zoom) * ease;
  focusY += (y - focusY) * ease;
  if (zoom > 0.002) {
    const k = Math.min(1, zoom / 0.24);
    aimAt.set(0, T.MathUtils.lerp(controls.target.y, focusY, k), 0);
    camera.position.y += aimAt.y - controls.target.y;
    camera.position.lerp(aimAt, zoom);
    if (after) camera.position.y -= 0.5 * k;
    camera.lookAt(aimAt);
  }
  if (calm) return;
  const s = trauma * trauma * 0.17 + (running ? loadRatio * 0.011 : 0);
  camera.position.x += (Math.random() - 0.5) * s;
  camera.position.y += (Math.random() - 0.5) * s;
  camera.rotation.z += (Math.random() - 0.5) * trauma * trauma * 0.025;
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
  owned();
  for (const id of ['play', 'guess', 'free'])
    (ui('#' + id) as HTMLButtonElement).disabled = false;
  ui('#play').textContent = tr('開始五連壓');
  if (benchMode === '') free();
  else intro();
  ui('#random').onclick = () => {
    request++;
    randomProp();
  };
  ui('#sound').onclick = () => {
    wantSound = !wantSound;
    muted = attract || !wantSound;
    if (!muted) {
      enable();
      prepareVoice(menu.selectedIndex);
    }
    ui('#sound').textContent = tr(wantSound ? '聲音 開' : '聲音 關');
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
  ui('article').addEventListener(
    'pointerdown',
    () => ((ui('#more') as HTMLDetailsElement).open = false),
  );
  const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
  input.onchange = () => {
    open(input.files?.[0]);
    input.value = '';
  };
  window.ondragover = (e) => e.preventDefault();
  window.ondrop = (e) => {
    e.preventDefault();
    if (mode === 'free') open(e.dataTransfer?.files[0]);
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
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') release();
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      book.hidden = true;
      (ui('#more') as HTMLDetailsElement).open = false;
    }
    if (mode === 'run') {
      if (e.code === 'Space' && e.target !== ui('#quit')) {
        e.preventDefault();
        if (!e.repeat) press_();
      }
      return;
    }
    if (mode !== 'free' || !book.hidden) return;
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
    const dt = Math.min(0.1, (now - prev) / 1000);
    if (freeze > 0) freeze -= dt;
    else if (running && !buffering) {
      const { contact, critical, end } = timing(height, kind, seed, hero);
      const slow =
        shake > 0.001 ||
        (press.visible &&
          time >= Math.max(contact - 0.06, critical - 0.18) &&
          time < critical + 0.09);

      const rate = run
        ? !result
          ? time < contact
            ? 1.7
            : 1
          : time > end + 0.5
            ? 2.1
            : slow
              ? 0.34
              : 1.35
        : challenge || show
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
    // Never repay a long stall with a burst of physics; that causes the next one.
    acc = Math.min(acc, 3.5 / 60);
    const interval = now - prev;
    if (!document.hidden && governor.sample(interval)) degrade();
    prev = now;
    while (acc >= 1 / 60 && running && freeze <= 0) {
      if (!showTick()) step(acc < 2 / 60, now, interval);
      acc -= 1 / 60;
    }
    rod.scale.y = 3.62 - head.position.y;
    rod.position.y = 0.48 + rod.scale.y / 2;

    hum(running && !delay && !buffering && !muted, loadRatio);
    fx.update(freeze > 0 ? 0 : dt * (time - burstAt < 0.12 ? 0.4 : 1), 0.03);
    trauma = Math.max(0, trauma - dt * 3.2);
    flash = Math.max(0, flash - dt * 5);
    overlay('#flash', flash);
    const tense = running && lastPhase === 2 && !state_released();
    heat += ((tense ? 0.55 : 0) - heat) * Math.min(1, dt * 7);
    overlay('#heat', heat);
    lampMaterial.color.setHex(
      tense && now % 240 < 130
        ? 0xff3a1c
        : running && lastPhase >= 0 && lastPhase < 2
          ? 0xffb020
          : 0x3a1510,
    );
    direct(dt);

    contactShadow.visible = model.visible;
    contactShadow.scale.set(
      1.2 + previousCompression * 0.6,
      1,
      1.1 + previousCompression * 0.6,
    );
    tickShadow = !tickShadow;
    renderer.shadowMap.needsUpdate = running ? tickShadow : idle++ < 3;
    if (running) idle = 0;
    const submit = stamp();
    draw();
    // Overwrite until the hand lets go: the last squeezed frame is the 'before'.
    if (run && run.before) {
      run.before = false;
      photographBefore();
    }
    if (run && burstAt > 0 && time - burstAt > 0.26) {
      burstAt = 0;
      photograph();
    }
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
          quality: governor.level,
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
          programs: renderer.info.programs?.length,
          bodies: world.bodies.len(),
          round,
          phase: lastPhase,
        },
      });

    costs.fill(0);
    deformationMs = voiceMs = 0;
    camera.position.copy(restPosition);
    camera.quaternion.copy(restTurn);
  });
}
start().catch((e) => {
  console.error(e);
  status.textContent = tr('初始化失敗，請重新整理');
});
