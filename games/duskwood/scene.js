import { zone, biomes } from './biomes.js';
import { installDie, animateDie } from './tableDie.js';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cells, random } from './rules.js';
import { tr } from './lang.js';
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(38, 1, 0.1, 70);
const obs=new URLSearchParams(location.search).get('transparent')==='1';
document.body.classList.toggle('obs',obs);
const renderer = new T.WebGLRenderer({ antialias: true,alpha:obs });
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
if(!obs) scene.background = new T.Color(0x120c18);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
const canvas = renderer.domElement;
document.body.prepend(canvas);
installDie(scene);
const orbit = new OrbitControls(camera, canvas);
orbit.enablePan = false;
orbit.enableDamping = true;
orbit.minPolarAngle = 0.24;
orbit.maxPolarAngle = 1.15;
orbit.minAzimuthAngle = -0.9;
orbit.maxAzimuthAngle = 0.9;
function resize() {
  const a = innerWidth / innerHeight;
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = a;
  camera.updateProjectionMatrix();
  const d = Math.max(
    1,
    1.04 / a,
    // Keep the near rim above the action tray, including short landscape windows.
    a >= 1.2 ? 1 + Math.max(0, (930 - innerHeight) / 1850) : 1,
    a > 0.78 && a < 1.2 ? 1.22 : 1,
  );
  orbit.target.set(0, 0, a < 1 ? 0 : -Math.min(0.85, Math.max(0, (innerHeight-380)/550)));
  camera.position.set(0, 12 * d, 10.5 * d - 1);
  orbit.minDistance = 7;
  orbit.maxDistance = 23 * d;
  orbit.update();
  camera.updateMatrixWorld();
}
resize();
window.addEventListener('resize', resize);
const gold = 0xd5a156,
  blue = 0x38dfff,
  red = 0xff4935,
  rand = random(89);
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
const group = (...args) => add(args[0], new T.Group(), ...args.slice(1));
const mat = (color, opts) =>
  new T.MeshStandardMaterial({ color, roughness: 0.54, ...opts });
const lit = (color) => new T.MeshBasicMaterial({ color });
const brass = mat(gold, { metalness: 0.52, roughness: 0.29 });
const coal = mat(0x1d1420),
  materials = new Map();
const sphere = new T.SphereGeometry(1, 24, 16),
  cube = new T.BoxGeometry(),
  gem = new T.OctahedronGeometry();
function part(parent, geo, m, x, y, z, w = 1, h = 1, d = 1) {
  if (typeof m === 'number') {
    if (!materials.has(m)) materials.set(m, mat(m));
    m = materials.get(m);
  }
  const obj = add(parent, new T.Mesh(geo, m), x, y, z);
  obj.scale.set(w, h, d);
  obj.castShadow = obj.receiveShadow = !m.isMeshBasicMaterial && !m.transparent;
  return obj;
}
const box = (p, m, ...a) => part(p, cube, m, ...a),
  ball = (p, m, ...a) => part(p, sphere, m, ...a);
const cylinder = (p, m, x, y, z, r, h, b = r) =>
  part(p, new T.CylinderGeometry(r, b, h, 24), m, x, y, z);
function texture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const wood = texture(1024, 256, (g) => {
  g.fillStyle = '#63331f';
  g.fillRect(0, 0, 1024, 256);
  for (let j = 0; j < 2600; j++) {
    const y = rand() * 256,
      x = rand() * 1300 - 300;
    g.strokeStyle = rand() < 0.5 ? '#14050a33' : '#ffa55b24';
    g.beginPath();
    for (let k = x; k < x + 320; k += 5)
      g.lineTo(k, y + 3 * Math.sin(k * 0.018 + y * 0.06) + rand());
    g.stroke();
  }
});
const oak = mat(0xd1a990, {
  map: wood,
  bumpMap: wood,
  bumpScale: 0.21,
  roughness: 0.65,
  roughnessMap: wood,
});
const grain = texture(256, 256, (g) => {
  g.fillStyle = '#cbc6b9';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9500; i++) {
    g.fillStyle = rand() < 0.4 ? '#16101644' : '#fff8d777';
    g.fillRect(rand() * 256, rand() * 256, rand() * 5, rand() * 4);
  }
  for (let i = 0; i < 12; i++) {
    let x = rand() * 256,
      y = rand() * 256;
    g.strokeStyle = '#1b16196b';
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 12; k++)
      g.lineTo((x += rand() * 9 - 4), (y += rand() * 6));
    g.stroke();
  }
});
brass.roughnessMap = grain;
brass.bumpMap = grain;
brass.bumpScale = 0.035;
const rock = [0x756875, 0xb3a799, 0x8b857b].map((c) =>
  mat(c, { map: grain, bumpMap: grain, bumpScale: 0.23, roughness: 0.92 }),
);
const pine = [0x144439, 0x206049, 0x32835a, 0x62ad73].map((c) =>
  mat(c, { map: grain, bumpMap: grain, bumpScale: 0.12, roughness: 0.88 }),
);

if(!obs) for (let i = -8; i <= 8; i++) box(scene, oak, 0, -0.64, i * 2, 35, 0.34, 1.984);
box(scene, coal, 0, -0.3, 0, 9.8, 0.33, 7.8);
box(scene, brass, 0, -0.16, 0, 9.72, 0.12, 7.72);
box(scene, oak, 0, -0.09, 0, 9.65, 0.2, 7.65);
for (const s of [-1, 1]) {
  box(scene, brass, 0, 0.025, s * 3.57, 9.3, 0.05, 0.046);
  box(scene, brass, s * 4.57, 0.025, 0, 0.046, 0.05, 7.2);
  for (const j of [-1, 1])
    box(scene, brass, s * 4.65, 0.05, j * 3.65, 0.19, 0.06, 0.19).rotation.y =
      0.785;
}
const grass = texture(256, 256, (g) => {
  g.fillStyle = '#adbbaf';
  g.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 16000; j++) {
    g.fillStyle = rand() < 0.5 ? '#15261a55' : '#f5ffcc44';
    g.fillRect(rand() * 256, rand() * 256, 1 + rand() * 3, rand() * 10);
  }
});
const tileGeo = new RoundedBoxGeometry(0.977, 0.16, 0.977, 2, 0.04);
const tiles = cells.map((i) =>
  part(
    scene,
    tileGeo,
    mat(0xffffff, { map: grass, bumpMap: grass, bumpScale: 0.13 }),
    (i % 9) - 4,
    0.01,
    Math.floor(i / 9) - 3,
  ),
);
const rim = new T.EdgesGeometry(new T.PlaneGeometry(0.91, 0.91));
const marks = tiles.map((t) => {
  const m = add(
    t,
    new T.LineSegments(rim, new T.LineBasicMaterial()),
    0,
    0.09,
    0,
  );
  m.rotation.x = -Math.PI / 2;
  return m;
});
const halo = texture(128, 128, (g) => {
  const l = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, a] of [
    [0, 1],
    [0.16, 0.52],
    [0.5, 0.12],
    [1, 0],
  ])
    l.addColorStop(r, 'rgba(255,255,255,' + a + ')');
  g.fillStyle = l;
  g.fillRect(0, 0, 128, 128);
});
function glow(p, color, x, y, z, size) {
  const sprite = add(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
    x,
    y,
    z,
  );
  sprite.scale.setScalar(size);
  return sprite;
}
// Radial stained glass, with individually leaded panes.
const glass = texture(1024, 512, (g) => {
  g.translate(512, 512);
  g.lineWidth = 6;
  g.strokeStyle = '#3c241d';
  const point = (r, a) => [r * Math.cos(a), -r * Math.sin(a)];
  for (let k = 0; k < 6; k++)
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 24,
        b = a + Math.PI / 24,
        r = k * 84;
      g.fillStyle =
        k === 5
          ? '#ffcf56'
          : k < 2
            ? '#ffbd32'
            : ['#198eb5', '#51c5ce', '#8bd6e4', '#b9efe0'][
                Math.floor(rand() * 4)
              ];
      g.beginPath();
      for (const [d, t] of [
        [r, a],
        [r + 84, a],
        [r + 84, b],
        [r, b],
      ])
        g.lineTo(...point(d, t));
      g.closePath();
      g.fill();
      g.stroke();
    }
  g.fillStyle = '#ffe388';
  g.beginPath();
  for (let j = 0; j <= 24; j++)
    g.lineTo(...point(j % 2 ? 168 : j % 4 ? 310 : 423, (j * Math.PI) / 24));
  g.fill();
  g.stroke();
  for (const r of [151, 123, 71]) {
    g.fillStyle = r === 123 ? '#e8790e' : '#ffdb41';
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
    g.stroke();
  }
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 80000; i++) {
    g.fillStyle = '#ffffff21';
    g.fillRect(rand() * 1024 - 512, -rand() * 512, 3, 3);
  }
});
const arch = group(scene, 0, 0.05, -3.78);
arch.rotation.x = -0.38;
part(arch, new T.CircleGeometry(3.42, 96, 0, Math.PI), oak, 0, 0, -0.12);
part(
  arch,
  new T.PlaneGeometry(6.6, 3.3),
  new T.MeshBasicMaterial({ map: glass, transparent: true }),
  0,
  1.65,
  0,
);
part(
  arch,
  new T.TorusGeometry(3.32, 0.106, 12, 96, Math.PI),
  brass,
  0,
  0,
  0.01,
);
glow(arch, 0xffaa21, 0, 0.4, 0.3, 4);
// Feathered colour projected from the chapel window onto the felt.
const lightPattern = texture(512, 512, (g) => {
  g.translate(256, 256);
  g.filter = 'blur(6px)';
  for (let i = 0; i < 24; i++) {
    g.rotate(Math.PI / 12);
    g.fillStyle = ['#ffb43c', '#6ee5f2', '#91d7ff', '#ffce84'][i % 4];
    g.beginPath();
    g.moveTo(0, 12);
    g.lineTo(-28, 245);
    g.lineTo(28, 245);
    g.fill();
  }
  g.globalCompositeOperation = 'destination-in';
  const mask = g.createRadialGradient(0, 0, 10, 0, 0, 250);
  mask.addColorStop(0, '#fff');
  mask.addColorStop(1, '#fff0');
  g.fillStyle = mask;
  g.fillRect(-300, -300, 600, 600);
});
const rays = part(
  scene,
  new T.PlaneGeometry(9, 7),
  new T.MeshBasicMaterial({
    map: lightPattern,
    transparent: true,
    opacity: 0.24,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
  0,
  0.094,
  0,
);
rays.rotation.x = -Math.PI / 2;
const sky = add(scene, new T.HemisphereLight(0xc2dcff, 0xff9862, 0.9));
add(scene, new T.DirectionalLight(0xffe1bb, 0.69), 3, 5, 7);
const sun = add(scene, new T.DirectionalLight(0xc9dfff, 1.75), -6, 8, -4);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, { left: -9, right: 9, bottom: -9, top: 9 });
sun.shadow.normalBias = 0.018;
add(scene, new T.PointLight(0xffad46, 27, 8), 0, 2, -3);
const sconces = [],
  candles = [],
  potions = [];
for (const s of [-1, 1]) {
  const tint = s < 0 ? blue : red;
  const jar = group(scene, s * 5.49, -0.46, -3.31);
  const clear = mat(0xc7efff, {
    transparent: true,
    opacity: 0.19,
    roughness: 0.08,
  });
  ball(jar, clear, 0, 1, 0, 1, 1, 1);
  cylinder(jar, clear, 0, 1.94, 0, 0.45, 0.48);
  cylinder(jar, oak, 0, 2.22, 0, 0.43, 0.39);
  cylinder(jar, brass, 0, 2.09, 0, 0.5, 0.105);
  const liquid = group(jar, 0, 0.13, 0);
  ball(
    liquid,
    mat(tint, { emissive: tint, emissiveIntensity: 0.62, roughness: 0.15 }),
    0,
    0.63,
    0,
    0.91,
    0.69,
    0.91,
  );
  glow(jar, tint, 0, 1, 0.43, 3.15);
  potions.push(liquid);
  add(scene, new T.PointLight(tint, 9, 5), s * 5.16, 1.24, -2.86);
  for (let k = 0; k < 3; k++) {
    const p = group(scene, s * (5.4 + k * 0.49), -0.46, (k % 2) - 0.79),
      h = [1.3, 0.85, 1.75][k];
    cylinder(p, brass, 0, 0.08, 0, 0.32, 0.16);
    cylinder(p, 0xf4c68c, 0, h / 2, 0, 0.21, h);
    cylinder(p, coal, 0, h, 0, 0.022, 0.2);
    candles.push(ball(p, lit(0xffeb99), 0, h + 0.19, 0, 0.074, 0.21, 0.074));
    glow(p, 0xff8a29, 0, h + 0.19, 0, 1.75);
  }
  sconces.push(
    add(scene, new T.PointLight(0xff8b31, 12, 5), s * 5.45, 1.38, 0),
  );
  for (let k = 0; k < 2; k++) {
    const die = group(scene, s * (5.53 + k * 0.7), -0.06, 2.27 - k * 0.76);
    die.rotation.y = s * 0.46 + k;
    part(die, new RoundedBoxGeometry(0.76, 0.76, 0.76, 3, 0.1), coal, 0, 0, 0);
    for (let j = -1; j <= 1; j++)
      for (const a of [-1, 1]) {
        if (j || k)
          ball(die, brass, j * 0.21, 0.38, a * 0.21, 0.054, 0.014, 0.054);
        ball(die, brass, j * 0.21, j * 0.21, 0.38, 0.054, 0.054, 0.014);
      }
    if (!k) ball(die, brass, 0, 0.38, 0, 0.054, 0.014, 0.054);
  }
}
// Layered drooping sprays in a shared mesh, with irregular tips and shaded undersides.
function boughs() {
  const xyz = [],
    rgb = [],
    uv = [];
  for (let layer = 0; layer < 6; layer++) {
    const r = 0.51 - layer * 0.067,
      h = 0.26 + layer * 0.185;
    for (let j = 0; j < 17; j++) {
      const a = (j * 2 * Math.PI) / 17 + layer * 1.8;
      const tip = r * (0.77 + 0.27 * rand());
      const pt = (angle, radius, y) => [
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius,
      ];
      const top = pt(a, 0.025, h + 0.45);
      const end = pt(a, tip, h - rand() * 0.14);
      const middle = pt(a, tip * 0.52, h + 0.21);
      const shade = new T.Color(0x237659).multiplyScalar(
        0.5 + layer * 0.1 + rand() * 0.6,
      );
      for (const sign of [-1, 1]) {
        const edge = pt(a + sign * 0.29, tip * 0.7, h + 0.04);
        xyz.push(...top, ...edge, ...middle, ...middle, ...edge, ...end);
        for (let k = 0; k < 6; k++) rgb.push(...shade.toArray());
        uv.push(0.5, 0, 0, 0.55, 0.5, 0.42, 0.5, 0.42, 0, 0.55, 0.5, 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [id, values, size] of [
    ['position', xyz, 3],
    ['color', rgb, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(id, new T.Float32BufferAttribute(values, size));
  geo.computeVertexNormals();
  return geo;
}
// A small two-tone beacon stays visible through overhanging branches.
const beacon = texture(64, 64, (g) => {
  g.beginPath();
  g.moveTo(32, 3);
  g.lineTo(55, 32);
  g.lineTo(32, 61);
  g.lineTo(9, 32);
  g.closePath();
  g.fillStyle = '#ffdc52';
  g.fill();
  g.strokeStyle = '#593318';
  g.lineWidth = 5;
  g.stroke();
});
const models = new Map();
const shrine = new T.Group();
cylinder(shrine, brass, 0, 0.11, 0, 0.32, 0.2, 0.41);
part(shrine, new T.TorusGeometry(0.25, 0.05, 8, 24), lit(0x8aff93), 0, 0.51, 0);
glow(shrine, 0x73ff94, 0, 0.5, 0, 1.4);
models.set(9, shrine);

for (const type of [1, 2, 3, 4, 7, 8]) {
  const p = new T.Group();
  models.set(type, p);
  if (type === 1) {
    cylinder(p, oak, 0, 0.23, 0, 0.1, 0.46);
    part(
      p,
      boughs(),
      mat(0xffffff, {
        side: T.DoubleSide,
        vertexColors: true,
        roughness: 0.87,
        bumpMap: grain,
        bumpScale: 0.09,
      }),
      0,
      0,
      0,
    );
  } else if (type === 2) {
    for (let k = 0; k < 3; k++)
      for (const s of [-1, 1])
        part(
          p,
          new RoundedBoxGeometry(0.45, 0.24, 0.6, 2, 0.035),
          rock[k],
          s * 0.24,
          0.12 + 0.25 * k,
          0,
        );
    for (let k = 0; k < 8; k++)
      part(
        p,
        gem,
        pine[k % 3],
        rand() * 0.71 - 0.35,
        0.735,
        rand() * 0.48 - 0.24,
        0.15,
        0.04 + rand() * 0.043,
        0.12,
      );
  } else if (type === 3) {
    for (let k = 0; k < 8; k++)
      ball(
        p,
        0x59403a,
        0.32 * Math.sin(k * 0.785),
        0.09,
        0.32 * Math.cos(k * 0.785),
        0.14,
        0.12,
        0.14,
      );
    for (let k = 0; k < 5; k++)
      part(
        p,
        gem,
        lit(k ? 0xff9922 : 0xffeb6f),
        Math.sin(k * 3) * 0.16,
        0.28,
        Math.cos(k * 3) * 0.1,
        0.15,
        k ? 0.25 : 0.46,
        0.15,
      );
    glow(p, 0xff7022, 0, 0.41, 0, 1.81);
  } else if (type === 8) {
    part(p, new T.TorusGeometry(0.46, 0.05, 8, 32), lit(0x84ffff), 0, 0.51, 0);
    glow(p, blue, 0, 0.51, 0, 1.6);
  } else {
    const color = type === 4 ? 0x54ffef : 0xffbf26;
    part(
      p,
      gem,
      mat(color, { emissive: color, emissiveIntensity: 0.6 }),
      0,
      0.45,
      0,
      0.22,
      0.4,
      0.22,
    );
    glow(p, color, 0, 0.45, 0, 1.45);
    if (type === 7) {
      const marker = add(p, new T.Sprite(new T.SpriteMaterial({
        map: beacon, depthTest: false, depthWrite: false,
      })), 0, 0.45, 0);
      marker.scale.setScalar(0.34);
      marker.renderOrder = 10;
    }
  }
}
function pawn(team, mage) {
  const p = new T.Group(),
    color = team ? red : blue,
    cloth = mat(team ? 0xd02035 : 0x155ccc, {
      bumpMap: grass,
      bumpScale: 0.047,
      roughness: 0.85,
    }),
    light = lit(color);
  cylinder(p, brass, 0, 0.067, 0, 0.34, 0.13, 0.39);
  cylinder(p, light, 0, 0.15, 0, 0.32, 0.05);
  cylinder(p, cloth, 0, 0.36, 0, 0.19, 0.4, 0.3);
  ball(p, cloth, 0, 0.73, 0, 0.32, 0.32, 0.31);
  ball(p, coal, 0, 0.71, 0.15, 0.27, 0.21, 0.19);
  for (const s of [-1, 1]) {
    ball(p, lit(0xffed87), s * 0.095, 0.73, 0.336, 0.028, 0.057, 0.02);
    ball(p, brass, s * 0.24, 0.49, 0, 0.105, 0.118, 0.12);
  }
  cylinder(p, brass, 0, 0.51, 0, 0.225, 0.057);
  const hand = group(p, 0.35, 0.48, 0.21);
  p.userData.hand = hand;
  if (mage) {
    cylinder(p, cloth, 0, 1.12, 0, 0.02, 0.62, 0.345);
    cylinder(p, brass, 0, 0.89, 0, 0.4, 0.038);
    cylinder(hand, oak, 0, 0.05, 0, 0.035, 0.91);
    part(hand, gem, light, 0, 0.52, 0, 0.1, 0.2, 0.1);
    glow(hand, color, 0, 0.52, 0, 0.66);
  } else {
    cylinder(p, brass, 0, 0.92, 0, 0.21, 0.23, 0.35);
    box(p, brass, 0, 0.85, 0.31, 0.061, 0.31, 0.07);
    ball(p, cloth, 0, 1.12, -0.09, 0.063, 0.18, 0.25);
    part(hand, gem, brass, 0, 0.29, 0, 0.087, 0.43, 0.052);
    box(hand, brass, 0, 0, 0, 0.27, 0.05, 0.09);
    ball(p, cloth, -0.29, 0.39, 0.19, 0.21, 0.24, 0.085);
    box(p, brass, -0.29, 0.39, 0.275, 0.046, 0.3, 0.04);
  }
  return p;
}
const pieces = [pawn(0, 0), pawn(0, 1), pawn(1, 0), pawn(1, 1)];
pieces.forEach((p) => scene.add(p));
const props = new Map(),
  flames = [0, 1, 2].map(() => add(scene, new T.PointLight(0xff7824, 0, 3.4)));
const sparks = new T.BufferGeometry(),
  dust = Array.from({ length: 155 }, () => [
    rand() * 14 - 7,
    rand() * 4,
    rand() * 9 - 5,
  ]);
const coords = new T.Float32BufferAttribute(dust.flat(), 3);
sparks.setAttribute('position', coords);
const motes = add(
  scene,
  new T.Points(
    sparks,
    new T.PointsMaterial({
      color: 0xffcc59,
      size: 0.054,
      transparent: true,
      opacity: 0.78,
    }),
  ),
);
let climate = 0, weather;
const quality = document.getElementById('quality');
let graphicsLevel;
function configureGraphics() {
  graphicsLevel = Number(quality.querySelector(':checked').value);
  const level = graphicsLevel;
  renderer.setPixelRatio(Math.min(devicePixelRatio, [1, 1.6, 2][level]));
  renderer.shadowMap.enabled = level !== 0;
  sun.shadow.mapSize.setScalar([512, 1536, 2048][level]);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  sparks.setDrawRange(0, [40, 110, dust.length][level]);
}
quality.onchange = configureGraphics;
configureGraphics();
const haze = new T.Fog(0, 0, 1);

const bolt = add(
  scene,
  new T.Line(
    new T.BufferGeometry().setFromPoints(
      Array.from(
        { length: 18 },
        (_, i) => new T.Vector3(i ? (rand() - 0.5) * 0.45 : 0, i * 0.28, 0),
      ),
    ),
    new T.LineBasicMaterial({ color: 0xe5fcff }),
  ),
);
const flash = add(scene, new T.PointLight(0x89baff, 0, 4));
let flashTime = 0;
export function lightning(i) {
  bolt.position.copy(tiles[i].position);
  flash.position.copy(bolt.position);
  flash.position.y = 1.65;
  flashTime = performance.now() + 330;
}
const orb = glow(scene, blue, 0, 0, 0, 1);
const burst = glow(scene, 0xffed95, 0, 0, 0, 2);
const palettes = [0x40865b, 0x476990, 0xa47c43, 0x635084];
export function sync(s, seed, options, selected) {
  const rng = random(seed);
  climate = seed % 4;
  sky.color.set([0xd3ffec, 0x85bfff, 0xffcc77, 0xb496ff][climate]);
  motes.material.color.set([0xffed65, 0xfaffff, 0xff9627, 0xe3aeff][climate]);
  motes.material.size = [0.049, 0.071, 0.066, 0.045][climate];
  weather = s.depth == null ? null : biomes[zone(seed, s.depth)];
  if (weather) {
    sky.color.set(weather[1]);
    motes.material.color.set(weather[2]);
    motes.material.size = weather[3];
  }
  let lights = 0;
  for (const i of cells) {
    const tile = tiles[i],
      item = s.terrain.get(i),
      danger = s.danger.includes(i),
      mark = marks[i];
    tile.material.color
      .set(danger ? 0xaf54bf : weather ? biomes[zone(seed, s.depth - Math.floor(i/9))][0] : palettes[seed % 4])
      .multiplyScalar(0.81 + rng() * 0.48);
    mark.visible = options.has(i) || danger || i === selected;
    mark.material.color.set(
      i === selected ? gold : (options.get(i) ?? 0xff97ff),
    );
    tile.material.emissive
      .set(options.get(i) ?? (danger ? 0xaa26ce : 0))
      .multiplyScalar(0.16);
    const old = props.get(i);
    if (old?.type !== item) {
      if (old) {
        scene.remove(old.p);
        props.delete(i);
      }
      if (item) {
        const p = models.get(item).clone();
        scene.add(p);
        p.position.copy(tile.position);
        p.position.y = 0.1;
        if (item === 2 && i % 2) p.rotation.y = Math.PI / 2;
        props.set(i, { type: item, p });
      }
    }
    if (item === 3 && lights < 3) {
      const l = flames[lights++];
      l.position.copy(tile.position);
      l.position.y = 0.71;
      l.visible = true;
    }
  }
  flames.slice(lights).forEach((l) => (l.visible = false));
  potions.forEach(
    (p, t) =>
      (p.scale.y =
        0.13 +
        (0.87 * s.units.reduce((n, u) => n + (u.team === t ? u.hp : 0), 0)) /
          17),
  );
}
const shade = mat(0x08060a, {
  transparent: true,
  map: halo,
  depthWrite: false,
  opacity: 0.78,
});
const footmarks = pieces.map(() => {
  const f = part(scene, new T.PlaneGeometry(1.5, 1.5), shade, 0, 0, 0);
  f.rotation.x = -Math.PI / 2;
  return f;
});
const impact = add(scene, new T.PointLight(0xffcc88, 0, 3));
const ring = part(
  scene,
  new T.TorusGeometry(1, 0.026, 6, 40),
  lit(gold),
  0,
  0.17,
  0,
);
ring.rotation.x = -Math.PI / 2;
const motesGeo = new T.BufferGeometry();
const spray = new T.Float32BufferAttribute(new Float32Array(28 * 3), 3);
motesGeo.setAttribute('position', spray);
const shards = add(
  scene,
  new T.Points(
    motesGeo,
    new T.PointsMaterial({ size: 0.061, transparent: true, depthWrite: false }),
  ),
);
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
const direction = new T.Vector3();
const followControl = document.getElementById('follow');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let follow = !reduced.matches;
function setFollow(value) {
  follow = value;
  followControl.textContent = tr(follow ? '跟隨' : '全景');
  followControl.setAttribute('aria-pressed', String(follow));
  followControl.title = tr(follow ? '切換至全景' : '跟隨移動中的棋子');
}
setFollow(follow);
followControl.onclick = () => setFollow(!follow);
const tracking = new T.Vector3();
let strength = 0,
  previousTime = 0,
  lastBoard;
export function render(s, t, action, progress, closeup, slide) {
  orbit.update();
  pieces.forEach((p) => {
    p.visible = false;
    p.userData.hand.rotation.x = 0;
    p.rotation.set(0, 0, 0);
  });
  burst.visible = orb.visible = shards.visible = ring.visible = false;
  const remaining = Math.max(0, flashTime - performance.now());
  bolt.visible = remaining > 0;
  flash.intensity = remaining * 0.1;
  impact.intensity = 0;
  rays.material.opacity = 0.13 + 0.028 * Math.sin(t * 0.75);
  sconces.forEach(
    (lamp, i) =>
      (lamp.intensity = 12 + Math.sin(t * 7 + i) + 0.48 * Math.sin(t * 18 + i)),
  );
  const attack = action?.v;
  const phase = attack ? progress : 0;
  const focus = closeup
    ? smooth(phase, 0, 0.45) * (1 - smooth(phase, 0.66, 1))
    : 0;
  // Project from the unshifted camera so offsets never feed back into the next frame.
  if (camera.view?.enabled) camera.clearViewOffset();
  if (s !== lastBoard) {
    strength = 0;
    lastBoard = s;
  }
  const dt = Math.max(0, t - previousTime);
  previousTime = t;
  const moving = follow && action && !attack;
  if (moving) {
    const point = tiles[action.u.p].position
      .clone()
      .lerp(tiles[action.p].position, smooth(progress, 0, 1));
    if (!strength) tracking.copy(point);
    tracking.lerp(point, 1 - Math.exp(-18 * dt));
  }
  strength = follow
    ? T.MathUtils.damp(strength, moving ? 1 : 0, moving ? 10 : 9, dt)
    : 0;
  if (strength < 0.002) strength = 0;
  if (focus || strength) {
    const center = tracking.clone().project(camera);
    if (focus)
      center.lerp(
        tiles[action.u.p].position
          .clone()
          .lerp(tiles[attack.p].position, 0.5)
          .project(camera),
        focus,
      );
    const zoom = 1 + 0.24 * strength + 0.2 * focus;
    const w = innerWidth / zoom,
      h = innerHeight / zoom;
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      ((innerWidth - w) * (1 + T.MathUtils.clamp(center.x * 2, -1.55, 1.55))) /
        2,
      ((innerHeight - h) * (1 - T.MathUtils.clamp(center.y * 2, -1.55, 1.55))) /
        2,
      w,
      h,
    );
  }
  const hit = Math.max(0, (phase - 0.59) / 0.41);
  const recoil = Math.sin(Math.PI * hit) * (1 - hit);
  if (attack) {
    const from = tiles[action.u.p].position,
      to = tiles[attack.p].position;
    direction.subVectors(to, from).normalize();
    const color = attack.shield
      ? 0x85edff
      : action.u.mage
        ? action.u.team
          ? red
          : blue
        : 0xffb742;
    impact.color.setHex(color);
    if (action.u.mage && phase < 0.59) {
      const flight = smooth(phase, 0.22, 0.59);
      orb.visible = true;
      orb.material.color.setHex(color);
      orb.position.copy(from).lerp(to, flight);
      orb.position.y = 1.15 - 0.53 * flight + Math.sin(Math.PI * flight) * 0.68;
      orb.scale.setScalar(smooth(phase, 0, 0.25) * 1.67);
      impact.position.copy(orb.position);
      impact.intensity = 3 * phase;
    }
    if (hit > 0) {
      burst.visible = ring.visible = shards.visible = true;
      burst.position.copy(to);
      burst.position.y = 0.69;
      burst.material.color.setHex(color);
      burst.scale.setScalar(3 * (1 - hit) ** 2);
      ring.position.set(to.x, 0.17, to.z);
      ring.scale.setScalar(0.14 + hit * 0.72);
      ring.material.color.setHex(color).multiplyScalar(1 - hit);
      impact.position.copy(burst.position);
      impact.intensity = 10 * (1 - hit) ** 3;
      shards.material.color.setHex(color);
      shards.material.opacity = 1 - hit;
      for (let i = 0; i < spray.count; i++) {
        const a = i * 2.4,
          r = hit * (0.55 + (i % 7) * 0.14);
        spray.setXYZ(
          i,
          to.x + Math.sin(a) * r,
          0.64 + hit * ((i % 5) * 0.36 + 0.28) - 1.37 * hit * hit,
          to.z + Math.cos(a) * r,
        );
      }
      spray.needsUpdate = true;
      shards.frustumCulled = false;
    }
  }
  for (const u of s.units) {
    const p = pieces[u.team * 2 + u.mage];
    p.visible = true;
    p.scale.setScalar(u.boss ? 1.52 : 1);
    p.position.copy(tiles[u.p].position);
    p.position.y = 0.11;
    p.rotation.y = Math.sin(t * 2 + u.p) * 0.12 + (u.team ? -0.43 : 0.43);
    if (u === attack) {
      p.position.addScaledVector(direction, recoil * 0.33);
      p.rotation.z = -direction.x * recoil * 0.48;
      p.rotation.x = direction.z * recoil * 0.48;
    }
    if (action?.u !== u) continue;
    if (!attack) {
      p.position.lerp(tiles[action.p].position, smooth(progress, 0, 1));
      p.position.y = 0.11 + 1.2 * progress * (1 - progress);
      if(u.role===4 && tiles[action.p].position.distanceTo(tiles[u.p].position)>1.1){
        p.scale.setScalar(1-.94*Math.sin(Math.PI*progress));
        p.position.copy(tiles[progress<.5?u.p:action.p].position);
        p.position.y=.11;
      }
      p.rotation.z = 0.1 * Math.sin(progress * Math.PI * 2);
    } else {
      const draw = smooth(phase, 0, 0.29) - smooth(phase, 0.29, 0.55);
      const thrust = smooth(phase, 0.29, 0.59) - smooth(phase, 0.61, 1);
      const angle = Math.atan2(direction.x, direction.z);
      const turn = Math.atan2(
        Math.sin(angle - p.rotation.y),
        Math.cos(angle - p.rotation.y),
      );
      p.rotation.y +=
        turn * smooth(phase, 0, 0.25) * (1 - smooth(phase, 0.74, 1));
      p.position.addScaledVector(
        direction,
        thrust * (u.mage ? 0.075 : 0.38) - 0.1 * draw,
      );
      p.userData.hand.rotation.x =
        -draw * 0.87 + thrust * (u.mage ? 0.63 : 1.65);
      p.rotation.x += direction.z * (thrust - draw) * 0.14;
    }
  }
  footmarks.forEach((f, i) => {
    const p = pieces[i];
    f.visible = p.visible;
    f.position.set(p.position.x, 0.098, p.position.z);
  });
  for (const [i, { type, p }] of props) {
    if (type === 3) p.scale.y = 1 + 0.14 * Math.sin(i + t * 12);
    if (type === 9) p.rotation.y = t;
    if (type === 4 || type === 7) {
      p.rotation.y = t;
      p.position.y = 0.15 + 0.075 * Math.sin(t * 3 + i);
    }
  }
  candles.forEach((p, i) => (p.scale.y = 0.19 + 0.043 * Math.sin(t * 13 + i)));
  flames.forEach((l, i) => (l.intensity = 3 + 0.56 * Math.sin(t * 10 + i)));
  dust.forEach(([x, y, z], i) =>
    coords.setXYZ(
      i,
      x + 0.22 * Math.sin(i + t),
      weather ? 4 - ((y + t * weather[4] % 4 + 4) % 4) : climate === 1 || climate === 2
        ? 4 - ((y + t * 0.64) % 4)
        : (y + t * 0.14) % 4,
      z,
    ),
  );
  coords.needsUpdate = true;
  animateDie();
  const distance = camera.position.distanceTo(orbit.target);
  scene.fog = weather && graphicsLevel ? haze : null;
  if (scene.fog) {
    haze.color.copy(sky.color).multiplyScalar(.25);
    haze.near = distance - 2;
    haze.far = distance + (weather === biomes[1] ? 10 : 19);
  }
  slideFloor(slide, () => renderer.render(scene, camera));
}
const ray = new T.Raycaster();
export function picking(callback, hover) {
  let start;
  canvas.onpointerdown = (e) => (start = e.isPrimary ? e : null);
  canvas.onpointerleave = () => hover(-1);
  canvas.onpointermove = (e) => {
    if (e.pointerType === 'mouse' && !e.buttons) pick(e, hover);
  };
  canvas.onpointerup = (e) => {
    if (
      !start ||
      Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) > 6
    )
      return;
    pick(e, callback);
  };
  function pick(e, callback) {
    ray.setFromCamera(
      {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      },
      camera,
    );
    // First resolve the board plane. Decorative sprites and overhanging
    // scenery must never intercept the centre of a neighbouring square.
    const point = ray.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), -0.09),
      new T.Vector3(),
    );
    if (!point) return;
    const x = Math.round(point.x),
      z = Math.round(point.z);
    const square =
      Math.abs(x) <= 4 && Math.abs(z) <= 3 ? x + 4 + (z + 3) * 9 : -1;
    if (square >= 0 && Math.hypot(x - point.x, z - point.z) < 0.32)
      return callback(square);
    const hit = ray
      .intersectObjects(pieces.filter((p) => p.visible))
      .find((h) => h.object.isMesh);
    if (hit) {
      let node = hit.object;
      while (node.parent !== scene) node = node.parent;
      return callback(
        tiles.findIndex(
          (t) =>
            t.position.x === node.position.x &&
            t.position.z === node.position.z,
        ),
      );
    }
    callback(square);
  }
}

// Project a board position into CSS pixels after camera movement.
const labelAnchor = new T.Vector3();
export function anchor(node, cell, height) {
  labelAnchor.copy(tiles[cell].position);
  labelAnchor.y = height;
  labelAnchor.project(camera);
  node.style.left = ((labelAnchor.x + 1) * innerWidth) / 2 + 'px';
  node.style.top = ((1 - labelAnchor.y) * innerHeight) / 2 + 'px';
}

// Keep the table, camera and battle labels independent of the sliding meshes.
const outgoing = new T.Group();
scene.add(outgoing);
export function captureEdge(delta) {
  outgoing.clear();
  for (const i of cells) {
    if (delta === 9 ? i < 54 : i % 9 !== (delta === 1 ? 8 : 0)) continue;
    const tile = tiles[i].clone(false);
    tile.material = tiles[i].material.clone();
    outgoing.add(tile);
    const prop = props.get(i);
    if (prop) outgoing.add(prop.p.clone());
  }
}
export function clearEdge() {
  for (const child of outgoing.children)
    if (child.geometry === tileGeo) child.material.dispose();
  outgoing.clear();
}
function slideFloor(slide, draw) {
  if (!slide) return draw();
  const k = smooth(slide.time, 0, 1);
  const dx = slide.delta === 9 ? 0 : slide.delta,
    dz = dx ? 0 : 1;
  outgoing.position.set(dx * k, -Math.pow(k, 6) * 0.65, dz * k);
  const offset = (p, d) => {
    p.position.x += dx * d;
    p.position.z += dz * d;
  };
  const moving = [
    ...tiles,
    ...Array.from(props.values(), (v) => v.p),
    ...flames,
  ];
  for (const p of moving) offset(p, k - 1);
  for (const u of slide.carried) {
    const i = u.team * 2 + u.mage;
    offset(pieces[i], k - 1);
    offset(footmarks[i], k - 1);
  }
  draw();
  for (const p of moving) offset(p, 1 - k);
}
