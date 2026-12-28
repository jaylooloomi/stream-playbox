import { cadence, tableTime } from "./cadence.js";
import { support, clearPlateEdges } from "./contact.js";
import { tableLayers } from "./layers.js";
import { kitchenLight } from "./light.js";
import { flourPuff, bounce } from "./puff.js";
import { chefStatus } from "./chef.js";
import { blossoms } from "./serving.js";
import { tableSetting, steam, sesame } from "./serving.js";
import { menu, techniqueMenu, clearance, exchange } from "./service.js";
import { readPace, challengeLink, comparePace, finalStep, replayHistory } from "./pace.js";
import { recordMotion, rollStroke, rollingPose, fitGrip } from "./rolling.js";
import { renderer, showFallback } from "./boot.js";
import { tr } from "./lang.js";
import {
  displaySettings,
  adaptiveQuality,
  trayIndices,
} from "./performance.js";
import {
  readStamps,
  stampKey,
  completePiece,
  recipeId,
  summarize,
  practiceCode,
  shuffleCode,
  advice,
  correction,
} from "./review.js";
import {
  N,
  M,
  createPattern,
  shape,
  deform,
  liftSheet,
  depositPose,
  seamPose,
  pouchContact,
} from "./dough.js";
import { contact, filling, flourMap, glaze, moistureMap, wrapperGeometry } from "./food.js";
import { kitchenAudio } from "./kitchen.js";
import { sealDuration, orderFor, progressFor, previewTime } from "./order.js";
import { createHand } from "./hand.js";
import { vertexNormals } from "./normals.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { judge, cursor, timingDelta, goodRadius, perfectRadius } from "./timing.js";
// Bundlers can inline the lazy module. Initialise only after WebGL succeeds.
export function setupTable() {
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(36, 1, 0.1, 80);
document.body.append(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = 1.06;
// Reflections go only on props drawn into the cached layers, where they cost
// nothing per frame. Hands and dough are lit by the lamps alone.
const reflections = { envMap: kitchenLight(renderer), envMapIntensity: 0.62 };
const quality = adaptiveQuality(
  new URLSearchParams(location.search).get("quality"),
);
function settings() {
  const display = displaySettings(
    quality.displayTier,
    innerWidth,
    innerHeight,
    devicePixelRatio,
  );
  const floor = Math.min(
    devicePixelRatio, 1, Math.sqrt(921600 / (innerWidth * innerHeight)),
  );
  return { ratio: Math.max(display.ratio, floor), shadow: Math.min(1024, display.shadow) };
}
let portrait = false;
function resize() {
  portrait = innerWidth / innerHeight < 0.79;
  quality.reset();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const d = Math.max(13, (portrait ? 13.4 : 11.8) / camera.aspect);
  camera.position.set(0, d * 0.84, d * 0.54);
  camera.lookAt(0, 0.45, portrait ? -1.42 : -0.55);
  renderer.setPixelRatio(settings().ratio);
  renderer.setSize(innerWidth, innerHeight);
  renderer.render(scene, camera);
}
onresize = resize;
resize();
scene.add(new T.HemisphereLight(0xfffaf4, 0xe8c8b0, 1.22));
const rimLight = new T.DirectionalLight(0xfff7df, 1.08);
rimLight.position.set(3, 2, -6);
scene.add(rimLight);
const sun = new T.DirectionalLight(0xfff0da, 2.4);
sun.position.set(-5, 9, -4);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8 });
sun.shadow.mapSize.setScalar(settings().shadow);
sun.shadow.normalBias = 0.014;
scene.add(sun);
const { sin, cos, PI, random: R } = Math;
function put(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
function mesh(parent, g, color, x, y, z, opts = {}) {
  const m = put(
    parent,
    new T.Mesh(g, new T.MeshStandardMaterial({ color, ...opts })),
    x,
    y,
    z,
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}
// Long grain and fine flour noise
function woodTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d"),
    data = ctx.createImageData(1024, 1024);
  for (let i = 0; i < data.data.length; i += 4) {
    const x = (i % 4096) / 4,
      y = i >> 12,
      t = y + 6 * sin(x * 0.009 + y * 0.02) + 3 * sin(x * 0.017 + y * 0.06);
    const n =
      155 +
      12 * sin(t * 0.34 + 2 * sin(t * 0.099 + x * 0.005)) +
      11 * sin(0.031 * t + sin(0.016 * x)) +
      6 * sin(0.64 * t + 0.11 * sin(x * 0.1)) +
      10 * sin(t * 2) +
      8 * sin(t * 0.08) +
      38 * R();
    data.data.set([n, n, n, 255], i);
  }
  ctx.putImageData(data, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(2, 1.2);
  return map;
}
const grain = woodTexture();
function board(p, x, y, z, w, h, d, c) {
  return mesh(p, new RoundedBoxGeometry(w, h, d, 3, 0.09), c, x, y, z, {
    map: grain,
    bumpMap: grain,
    bumpScale: 0.05,
    roughness: 0.62,
    ...reflections,
  });
}
board(scene, 0, -0.2, 0, 60, 0.4, 42, 0x6b4636);
board(scene, 0, 0.11, 1, 8, 0.22, 5.8, 0xdcae82);
const tray = put(scene, new T.Group(), 0, 0.15, -3.55);
board(tray, 0, 0, 0, 9.4, 0.29, 3.27, 0x7a452b);
board(tray, 0, 0.15, 0, 9, 0.05, 2.94, 0xf3e7d2);
for (const s of [-1, 1]) {
  board(tray, 0, 0.19, s * 1.54, 9.4, 0.32, 0.19, 0x885236);
  board(tray, s * 4.6, 0.19, 0, 0.2, 0.32, 3.15, 0x885236);
}
const incoming = tray.clone();
scene.add(incoming);
incoming.visible = false;
const ivory = 0xffe6b7;
function dish(x, z, r) {
  const p = put(scene, new T.Group(), x, 0, z);
  mesh(p, new T.CylinderGeometry(r, r * 0.74, 0.59, 80), 0x264e50, 0, 0.3, 0, { roughness: 0.25, ...reflections });
  mesh(
    p,
    new T.CylinderGeometry(r - 0.06, r - 0.06, 0.03, 80),
    0xf5ebd2,
    0,
    0.6,
    0,
    { roughness: 0.22, ...reflections },
  );
  const rim = mesh(
    p,
    new T.TorusGeometry(r, 0.045, 12, 96),
    0xe9bc77,
    0,
    0.61,
    0,
    { roughness: 0.3, ...reflections },
  );
  rim.rotation.x = PI / 2;
  return p;
}
const bowl = dish(-5.65, 0.25, 1.95),
  stack = dish(5.65, 0.25, 1.88);
function arrangeDishes() {
  const side = portrait ? 2.08 : 5.65;
  const depth = portrait ? -7.2 : 0.25;
  bowl.position.set(-side, 0, depth);
  stack.position.set(side, 0, depth);
}
arrangeDishes();
const wrappers = new T.InstancedMesh(
  wrapperGeometry(),
  new T.MeshStandardMaterial({ color: ivory, vertexColors: true, roughness: 0.76 }),
  15,
);
wrappers.castShadow = wrappers.receiveShadow = true;
for (let i = 0; i < 15; i++)
  wrappers.setMatrixAt(
    i,
    new T.Matrix4().makeRotationY(i * 2.4).setPosition(R() * 0.08, 0.65 + i * 0.052, R() * 0.08),
  );
stack.add(wrappers);
const recipes = [
  ["韭菜鮮肉", ivory],
  ["菠菜鮮蝦", 0xb5d580],
  ["南瓜玉米", 0xffbd52],
  ["紅麴干貝", 0xffa699],
  ["紫薯芋泥", 0xcaa7df],
  ["竹炭香菇", 0x514a49],
];
const ingredients = filling(bowl, 1650, 1.62);
ingredients.position.y = 0.59;
const flour = new T.InstancedMesh(
  new T.PlaneGeometry(0.014, 0.014).rotateX(-PI / 2),
  new T.MeshBasicMaterial({ color: ivory, transparent: true, opacity: 0.53 }),
  2200,
);
for (let i = 0; i < flour.count; i++) {
  const a = R() * PI * 2,
    r = 1 + R() * 1.65;
  flour.setMatrixAt(
    i,
    new T.Matrix4().makeTranslation(1.32 * r * cos(a), 0.228, 1 + r * sin(a)),
  );
}
scene.add(flour);
const work = put(scene, new T.Group());
const stuffing = put(work, new T.Group());
// A shallow bamboo server supports the flat base of the mince. Its handle
// rises away from the wrapper so the fingers clear the board on release.
const paddle = put(scene, new T.Group());
const bamboo = { map: grain, roughness: 0.42 };
const blade = new T.CylinderGeometry(0.84, 0.82, 0.075, 48);
const vertices = blade.attributes.position;
for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i), z = vertices.getZ(i);
  vertices.setXYZ(i, x * 1.12, vertices.getY(i) + 0.105 * z * z, z);
}
blade.computeVertexNormals();
mesh(paddle, blade, 0xffcc83, 0, 0, 0, bamboo);
const handle = mesh(
  paddle,
  new RoundedBoxGeometry(1.85, 0.16, 0.174, 3, 0.07),
  0xdb9154, -1.55, 0.16, 0, bamboo,
);
handle.rotation.z = -0.2;
const handleGrip = new T.Vector3(), toolRotation = new T.Quaternion();
const mince = filling(stuffing, 305, 0.64);
const fillingShadow = contact(work);
fillingShadow.position.y = 0.036;
// A rolled edge catches the light on the single sheet as the two lips meet.
function rolledEdge(parent) {
  const g = new T.BufferGeometry(),
    indices = [];
  g.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(N * 8 * 3), 3),
  );
  for (let i = 0; i < N; i++)
    for (let k = 0; k < 8; k++) {
      const next = (i + 1) % N;
      const a = i * 8 + k,
        b = i * 8 + ((k + 1) % 8),
        c = next * 8 + k,
        d = next * 8 + ((k + 1) % 8);
      indices.push(a, b, c, b, d, c);
    }
  g.setIndex(indices);
  const lip = new T.Mesh(g, parent.material.clone());
  lip.material.vertexColors = false;
  lip.material.bumpMap = null;
  lip.material.map = null;
  lip.material.color = parent.material.color;
  lip.castShadow = lip.receiveShadow = true;
  parent.add(lip);
  return lip;
}
const lipCircle = Array.from({ length: 8 }, (_, k) => [cos((k * PI) / 4), sin((k * PI) / 4)]);
function updateEdge(m, f) {
  const { position: p, normal: n } = m.geometry.attributes;
  const edge = m.userData.lip.geometry;
  const dst = edge.attributes.position;
  const P = p.array, Q = n.array, D = dst.array, r = 0.022 + 0.012 * f;
  const base = M * (N + 1);
  for (let i = 0; i < N; i++) {
    const j = base + i;
    const prev = base + ((i + N - 1) % N),
      next = base + ((i + 1) % N);
    // across = tangent x normal, normalised. Its length absorbs the tangent's.
    const tx = P[3 * next] - P[3 * prev],
      ty = P[3 * next + 1] - P[3 * prev + 1],
      tz = P[3 * next + 2] - P[3 * prev + 2];
    const nx = Q[3 * j], ny = Q[3 * j + 1], nz = Q[3 * j + 2];
    let ax = ty * nz - tz * ny, ay = tz * nx - tx * nz, az = tx * ny - ty * nx;
    const scale = 1 / (Math.sqrt(ax * ax + ay * ay + az * az) || 1);
    ax *= scale; ay *= scale; az *= scale;
    for (let k = 0; k < 8; k++) {
      const c = r * lipCircle[k][0], s = r * lipCircle[k][1];
      const o = 3 * (i * 8 + k);
      D[o] = P[3 * j] + c * nx + s * ax;
      D[o + 1] = P[3 * j + 1] + c * ny + s * ay;
      D[o + 2] = P[3 * j + 2] + c * nz + s * az;
    }
  }
  dst.needsUpdate = true;
  vertexNormals(edge);
  if (m !== skin) edge.computeBoundingSphere();
}
const flourSkin = flourMap();
wrappers.material.map = wrappers.material.bumpMap = flourSkin;
wrappers.material.bumpScale = 0.046;

function wrapper(parent) {
  const g = new T.PlaneGeometry(1, 1, N, M);
  const colors = new T.Float32BufferAttribute(
    new Float32Array((N + 1) * (M + 1) * 3),
    3,
  );
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * 2 * PI,
        r = j / M;
      g.attributes.uv.setXY(
        j * (N + 1) + i,
        0.5 + 0.49 * r * cos(a),
        0.5 + 0.49 * r * sin(a),
      );
      const light =
        0.84 +
        0.15 * r +
        0.016 * sin(17 * r * cos(a) + sin(9 * r * sin(a))) +
        0.014 * cos(25 * r * sin(a) + cos(8 * r * cos(a)));
      colors.setXYZ(j * (N + 1) + i, light + 0.05, light, light - 0.045);
    }
  g.setAttribute("color", colors);
  const sheet = mesh(parent, g, ivory, 0, 0, 0, {
    side: T.DoubleSide,
    map: flourSkin,
    bumpMap: flourSkin,
    bumpScale: 0.046,
    roughness: 0.44,
    vertexColors: true,
  });
  sheet.userData.lip = rolledEdge(sheet);
  // Diffuse warm light through the thin outer rim. Avoid a transparency
  // pass, which would reveal the far wall of the folded wrapper.
  sheet.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying float edgeLight;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n edgeLight=smoothstep(.33,.49,length(uv-.5));",
      );
    shader.fragmentShader =
      "varying float edgeLight;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float backLight = pow(1.0 - abs(dot(normal,normalize(vViewPosition))),2.0);
      outgoingLight += diffuseColor.rgb*vec3(1.0,.75,.49)*(.13*edgeLight + .19*backLight);
      #include <opaque_fragment>
    `,
      );
  };
  if (parent === tray) sheet.userData.shadow = contact(sheet);
  return sheet;
}
const coarseTray = new T.Uint16BufferAttribute(trayIndices(N, M), 1);
const activePattern = createPattern(),
  trayPattern = createPattern();
function fold(m, s, f, bend = 0) {
  const g = m.geometry,
    pos = g.attributes.position;
  const pattern = m === skin ? activePattern : trayPattern;
  if (
    m !== skin ||
    skin.userData.state !== s ||
    skin.userData.lastFold === null
  )
    shape(pattern, s);
  if (bend) liftSheet(pattern.flat, pos.array, bend);
  else deform(pattern, pos.array, f);
  pos.needsUpdate = true;
  // Normals are also used by the high-detail result plate after a quality switch.
  const coarse = g.index === coarseTray;
  if (coarse) g.setIndex(fullIndices[slots.indexOf(m)]);
  vertexNormals(g);
  if (coarse) g.setIndex(coarseTray);
  if (m !== skin) g.computeBoundingSphere();
  m.userData.lip.visible = !s.round || f < 0.985;
  if (m.userData.lip.visible) updateEdge(m, f);
}
const skin = wrapper(work),
  slots = Array.from({ length: 8 }, () => wrapper(tray));
// Always on camera, so it needs no bounds while its shape changes each frame.
skin.frustumCulled = skin.userData.lip.frustumCulled = false;
const fullIndices = slots.map((slot) => slot.geometry.index);
// Restock the top sheet off camera. At the loop boundary the moving
// wrapper replaces this stationary one with the same mesh profile and UVs.
const readySkin = wrapper(stack);
const pickupHeight = 0.65 + (wrappers.count - 1) * 0.052 + 0.026 + 0.022;
readySkin.position.y = pickupHeight - 0.03;
fold(readySkin, { count: 12, seed: 0 }, 0);
readySkin.visible = false;
const fullStack = wrappers.geometry;
let lowStack;
function applyQuality() {
  const tier = quality.tier;
  const { shadow, ratio } = settings();
  if (sun.shadow.mapSize.x !== shadow) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.setScalar(shadow);
  }
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
  if (tier === 2) lowStack ??= wrapperGeometry(true);
  wrappers.geometry = tier === 2 ? lowStack : fullStack;
  slots.forEach((item, i) => {
    item.geometry.setIndex(tier === 0 ? fullIndices[i] : coarseTray);
    item.userData.lip.castShadow = tier === 0;
  });
  ingredients.userData.setDetail(tier);
  mince.userData.setDetail(tier);
}
applyQuality();
const method = document.getElementById("method");
method.value = new URLSearchParams(location.search).get("style") ?? "mix";
if (method.selectedIndex < 0) method.value = "mix";
method.onchange = () => {
  const url = new URL(location.href);
  if (method.value === "mix") url.searchParams.delete("style");
  else url.searchParams.set("style", method.value);
  history.replaceState(null, "", url);
  document.getElementById("dish").textContent =
    tr`下一顆起・${method.selectedOptions[0].textContent}`;
  method.blur();
};
const flavors = menu(recipes.length);
function sample(technique = nextTechnique) {
  const { rolled, round } = technique(method.value);
  return {
    rolled,
    round,
    count: 9 + Math.floor(R() * 6),
    seed: R() * 6,
    angle: R() * 0.36 - 0.18,
    recipe: recipes[flavors.take()],
    duration: (rolled ? 7 : 5.5) + R() * 1.4,
  };
}
// Keep each slot's GPU buffers and index resolution. Only the dynamic
// attributes of the finished wrapper and its rolled edge need transferring.
function settle(source, target) {
  const from = source.geometry,
    to = target.geometry;
  for (const name of ["position", "normal"]) {
    if (!to.attributes[name]) {
      to.setAttribute(name, from.attributes[name].clone());
      continue;
    }
    const attribute = to.attributes[name];
    attribute.array.set(from.attributes[name].array);
    attribute.needsUpdate = true;
  }
  to.computeBoundingSphere();
}
function seat(i, s) {
  const m = slots[i];
  m.userData.spec = s;
  m.visible = true;
  m.position.set(((i % 4) - 1.5) * 2.24, 0.19, i < 4 ? -0.71 : 0.71);
  m.rotation.y = s.angle;
  m.userData.shadow.scale.set(s.round ? 1.1 : 1.47, s.round ? 1.06 : 0.83, 1);
  m.userData.shadow.position.set(0, -0.012, s.round ? 0 : -0.08);
  m.scale.setScalar(0.72);
  m.material.color.set(s.recipe[1]);
  if (skin.userData.state === s && skin.userData.lastFold === 1) {
    settle(skin, m);
    m.userData.lip.visible = skin.userData.lip.visible;
    if (m.userData.lip.visible) settle(skin.userData.lip, m.userData.lip);
  } else fold(m, s, 1);
}
slots.forEach((m) => (m.visible = false));
// Prefilled props must not advance the first on-camera trio.
const trayTechnique = techniqueMenu();
for (let i = 0; i < 5; i++) seat(i, sample(trayTechnique));
const nextTechnique = techniqueMenu();
let total = 5,
  slot = 5,
  state,
  time = 0,
  paused = false,
  speed = 1;
let beat;
let stockVersion = 0;
let prepared, nextFlavor, savedAuto;
function stock(index, seed) {
  if (prepared === index && seed === undefined) return;
  stockVersion++;
  prepared = index;
  ingredients.userData.prepare(index, seed);
  wrappers.material.color.set(recipes[index][1]);
  readySkin.material.color.copy(wrappers.material.color);
}
function begin(resume) {
  work.visible = true;
  hands.forEach((hand) => (hand.visible = true));
  if (run) {
    const spec = run.order[run.piece - 1];
    state = { ...spec, recipe: recipes[spec.flavor] };
  } else state = resume ?? sample();
  if (!run) {
    beat = cadence(total,state);
    performance.clearMarks("dumpling-start");
    performance.mark("dumpling-start", { detail: { ...beat, piece: total - 4 } });
  }
  nextFlavor = run ? run.order[run.piece]?.flavor : flavors.peek();
  const dough = state.recipe[1];
  skin.material.color.set(dough);
  const index = recipes.indexOf(state.recipe);
  mince.userData.prepare(index, Math.floor(state.seed * 1e8));
  if (resume) stock(savedAuto.prepared, savedAuto.seed);
  else stock(index);
  document.querySelector("#dish").textContent =
    dishName() + "　" + tr`${total - 4} 顆`;
}
function dishName() {
  const name = tr(state.recipe[0]);
  return state.rolled
    ? tr`${name}・手搓圓餃`
    : state.round
      ? tr`${name}・福袋`
      : tr`${name}・月牙`;
}
const puff = flourPuff(scene), puffAt = new T.Vector3();
let springiness = 0;
// Flour jumps off the board and the dough springs under the fingers.
function impact(amount, radius, spring) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  puffAt.copy(work.position);
  puffAt.y += 0.04;
  puff.burst(puffAt, amount, radius);
  springiness = spring;
}
const hands = [-1, 1].map((sign) => createHand(scene, sign));
const smooth = T.MathUtils.smoothstep;
const ballCenter = new T.Vector3(),
  ballSize = new T.Vector3();
const rimTarget = new T.Vector3(),
  padOffset = new T.Vector3();
function frame(t) {
  const step = (a, b) => smooth(t, a, b);
  const lift = step(0.7, 0.88),
    release = step(0.87, 0.98),
    f = step(0.26, state.rolled ? 0.603 : 0.67);
  const {
    contact: rolling,
    slide,
    turn,
  } = state.rolled
    ? rollingPose(t, state.seed)
    : { contact: 0, slide: 0, turn: 0 };

  const x = ((slot % 4) - 1.5) * 2.24 * lift,
    z = 1 + ((slot < 4 ? -4.26 : -2.84) - 1) * lift;
  const y =
    0.23 +
    0.14 * step(0.26, 0.42) * (1 - lift) +
    0.98 * sin(lift * PI) +
    0.11 * lift;
  work.position.set(x, y + 0.43 * rolling, z);
  // Rotate around the centre of the ball, rather than its bottom vertex.
  const pivot = 0.74 * (state.height ?? 1);
  skin.rotation.x = 0.33 * turn;
  skin.rotation.z = 0.27 * slide;
  const straighten = !run && beat.align ? step(.74,.84)-step(.84,.887) : 0;
  work.rotation.y = .14 * straighten + state.angle * f + 0.09 * sin(f * PI * 2) + 0.54 * slide;
  work.scale.setScalar(1 - 0.28 * lift);
  const pickup = 1 - step(0, 0.16);
  const scoop = 1 - step(0.015, 0.205);
  const extraHeight = portrait ? 1.24 : 0;
  // Move both dishes clear of the camera before restocking. All preparation
  // starts after the last gesture preview so scrubbing never swaps the food.
  const change = nextFlavor !== undefined && t > 0.67 && t < 0.89;
  arrangeDishes();
  if (change) {
    const offset = clearance(camera, portrait ? 9.2 : 2, 2) - stack.position.x;
    const shift = offset * (step(0.67, 0.765) - step(0.795, 0.89));
    stack.position.x += shift;
    bowl.position.x -= shift;
  }
  if (nextFlavor !== undefined && t >= 0.78) stock(nextFlavor);
  readySkin.visible = nextFlavor !== undefined && t >= 0.78;
  const stackZ = (stack.position.z - 1) * pickup;
  const bowlZ = (bowl.position.z - 1) * scoop;
  skin.position.set(
    stack.position.x * pickup + pivot * sin(skin.rotation.z),
    (pickupHeight - 0.23 - 0.03) * pickup + (0.48 + extraHeight) * sin(PI * pickup),
    stackZ - pivot * sin(skin.rotation.x),
  );
  skin.rotation.y = -work.rotation.y * pickup;
  const bend = 4 * pickup * (1 - pickup);
  if (skin.userData.lastFold !== f || skin.userData.state !== state ||
      skin.userData.bend !== bend) {
    fold(skin, state, f, bend);
    skin.userData.bend = bend;
    skin.userData.lastFold = f;
    skin.userData.state = state;
  }
  stuffing.position.set(
    (bowl.position.x + 0.75) * scoop,
    1.55 * (1 - step(0.12, 0.23)) + 0.07 + extraHeight * sin(PI * scoop),
    bowlZ,
  );
  // Slide level until the blade clears the mound, then arc over the tray.
  // At the loop boundary the next portion is still inside the mixing bowl.
  const slideOut = step(0.215, 0.251);
  const withdraw = step(0.238, 0.307);
  const carry = 1 - step(0.302, 0.369) + step(0.889, 1);
  const dip = 1 - step(0, 0.047) + step(0.288, 0.313);
  const home = scoop + withdraw;
  stuffing.position.x -= 0.48 * dip * scoop;
  stuffing.position.y += 0.095 - 0.91 * dip * scoop;
  const restingHeight = 1.88;
  paddle.position.set(
    (bowl.position.x + 0.75) * home - 1.84 * slideOut * (1 - withdraw) - 0.48 * dip,
    t < 0.23
      ? y + stuffing.position.y - 0.065
      : 0.33 + (restingHeight - 0.33) * withdraw +
        (0.46 + extraHeight) * sin(PI * withdraw) - 0.91 * dip,
    1 + (bowl.position.z - 1) * home,
  );
  paddle.rotation.y = 0.36 + 0.18 * sin(PI * home);
  paddle.rotation.z = -0.49 * dip - 0.39 * (step(0.205,0.243)-step(0.267,0.309));
  const deposit = depositPose(t, state.seed);
  stuffing.position.x += deposit.drag;
  stuffing.position.y -= deposit.drop;
  stuffing.rotation.z = deposit.tilt;
  handleGrip.set(-2.32, 0.316, 0).applyQuaternion(paddle.quaternion).add(paddle.position);
  const pouch = state.round && !state.rolled;
  const squeeze =
    state.round || state.rolled ? step(0.42, 0.605) : step(0.36, 0.567);
  const fullness = 1 + ((state.fullness ?? 1) - 1) * step(0.215, 0.34);
  stuffing.scale.set(
    deposit.width * fullness * (1 - (pouch ? 0.18 : 0.32) * squeeze),
    deposit.height * (1 - (pouch ? 0.08 : 0.4) * squeeze),
    deposit.depth * fullness * (1 - (pouch ? 0.18 : 0.86) * squeeze),
  );
  stuffing.visible = f < 0.975;
  const grounded = step(0.15, 0.23) * (1 - step(0.32, 0.49));
  fillingShadow.visible = grounded > 0.01;
  fillingShadow.scale.set(0.85 * grounded * deposit.width, 0.77 * grounded * deposit.depth, 1);
  fillingShadow.position.x = stuffing.position.x;
  if (state.rolled) {
    ballCenter.copy(work.position);
    ballCenter.y += pivot * work.scale.y;
    ballSize.set(0.79, pivot, 0.79 * fullness).multiplyScalar(work.scale.y);
  }
  const seam = state.round || state.rolled ? null : seamPose(f);
  const track = seam ? seam.weight * (1 - step(0.87, 0.97)) : 0;
  const gather = pouch ? step(0.295, 0.39) * (1 - step(0.86, 0.955)) : 0;
  if (track || gather) skin.updateWorldMatrix(true, false);
  hands.forEach((p, i) => {
    const sign = i * 2 - 1;
    const picking = i ? 1 - step(0.16, 0.232) : 0;
    const reach = i ? 0 : 1 - step(0.215, 0.292);
    const returning = step(0.885, 1);
    const pinch = seam
      ? track * seam.press
      : pouch
        ? gather * (0.58 + 0.42 * cos(6 * PI * f))
        : sin(f * PI) * sin(f * 31);
    const lead = run ? 0 : beat.lead * sign;
    const rub = sign * slide * (1 + .28*lead);
    const close = step(0.18, 0.34) * (1 - release);
    const grip =
      (close * (0.47 + 0.45 * f + 0.08 * pinch) + 0.42 * reach) *
        (1 - returning) +
      returning * (i ? 0 : 0.42);
    const take = i ? pickup : scoop;
    const baseYaw = 0.85 + (portrait ? 0.47 : 0);
    const yaw =
      0.85 +
      (baseYaw - 0.85) * (take + returning) -
      0.21 * close +
      0.72 * rolling +
      (0.69 + sign * x * 0.089) * lift * (1 - returning);
    // Anchor the pinch between the index finger and thumb to the folding edge.
    const edge = 1.45 * (1 - f) + (state.round ? 0.62 : 1.04) * f;
    const gripDistance =
      (edge - (state.round ? 0.4 : 0.27) * sin(PI * f)) * (1 - 0.28 * lift);
    const grasp = gripDistance * (1 - reach) + 0.41 * reach;
    const toBowl = i ? 0 : stuffing.position.x;
    const toStack = stack.position.x * pickup;
    const handY = i ? skin.position.y : stuffing.position.y * reach;
    p.position.set(
      x + sign * (grasp + 0.47 * sin(yaw) - 0.17) + toBowl + i * toStack,
      y +
        0.21 +
        0.43 * f * (state.height ?? 1) +
        0.08 * pinch +
        handY +
        0.22 * reach +
        release * 0.25,
      z - 0.51 * cos(yaw) - 0.12 + 0.12 * pinch + (i ? stackZ : bowlZ),
    );
    // Return along an elevated arc to the same position used on the next pickup.
    p.position.x +=
      ((i ? stack.position.x + 1.45 : bowl.position.x + 0.34) +
        sign * (0.47 * sin(baseYaw) - 0.17) -
        p.position.x) *
      returning;
    p.position.y +=
      ((i ? 1.66 : 2.28) - p.position.y) * returning +
      0.86 * sin(PI * returning);
    p.position.z +=
      (stack.position.z - 0.51 * cos(baseYaw) - 0.12 - p.position.z) *
      returning;
    p.position.x -= sign * 0.34 * rolling;
    p.position.z += rub * 0.33 - 0.49 * rolling;
    p.position.y += 0.72 * rolling + 0.14 * turn * sign;
    p.rotation.set(
      0.12 * pinch + .28 * lift * (1-returning) - 0.57 * rolling + sign * 0.19 * turn + 0.7 * bend * i,
      -sign *
        (yaw +
          track * (0.38 + 0.38 * lift - yaw) +
          gather * (0.34 + 0.38 * lift - yaw)),
      sign * (0.055 + 0.09 * lift * (1 - returning)),
      "YXZ",
    );
    const wrapGrip = grip + track * (1 - grip) * (0.68 + 0.32 * (seam?.press ?? 0));
    const sheetGrip = i * (picking + returning);
    p.userData.pose(
      wrapGrip + (0.94 - wrapGrip) * sheetGrip,
      pinch + (1 - pinch) * sheetGrip,
      rolling,
    );
    // Turn the palms in, so the fingers reach the ball along with the thumb.
    const hold = step(.29,.37)*(1-step(.85,.9));
    if (state.rolled) p.rotation.y += sign * 0.34 * hold;
    if (track) {
      const angle = (Math.acos(sign * seam.u) * N) / (2 * PI);
      const j = Math.floor(angle);
      const positions = skin.geometry.attributes.position;
      const base = M * (N + 1);
      // Interpolate the two lips independently, including the work rotation.
      rimTarget.set(0, 0, 0);
      for (let k = 0; k <= 1; k++) {
        const w = 0.5 * (k ? angle - j : 1 - angle + j);
        for (const idx of [base + j + k, base + N - j - k])
          rimTarget.addScaledVector(
            padOffset.fromBufferAttribute(positions, idx),
            w,
          );
      }
      rimTarget.applyMatrix4(skin.matrixWorld);
      rimTarget.y += 0.035 - 0.065 * seam.press;
      padOffset
        .copy(p.userData.pad)
        .multiply(p.scale)
        .applyQuaternion(p.quaternion);
      p.position.lerp(rimTarget.sub(padOffset), track);
      p.position.y += 0.16 * sin(PI * seam.weight);
    }
    if (gather) {
      pouchContact(
        skin.geometry.attributes.position.array,
        sign,
        f,
        rimTarget,
      ).applyMatrix4(skin.matrixWorld);
      padOffset
        .copy(p.userData.pad)
        .multiply(p.scale)
        .applyQuaternion(p.quaternion);
      p.position.lerp(rimTarget.sub(padOffset), gather);
    }
    // Keep the handle constraint until the left hand releases the server.
    if (!i && carry > 0) {
      // Put the server between the thumb and index along its actual axis.
      p.quaternion.slerp(handle.getWorldQuaternion(toolRotation), carry);
      padOffset.copy(p.userData.pad).multiply(p.scale).applyQuaternion(p.quaternion);
      p.position.lerp(handleGrip.sub(padOffset), carry);
      p.position.y += 1.66 * sin(PI * carry);
    }
    if (i && (picking || returning)) {
      if (picking) {
        rimTarget.fromBufferAttribute(skin.geometry.attributes.position, M * (N + 1));
        skin.localToWorld(rimTarget);
      } else {
        // Approach the next sheet without following the plated dumpling.
        rimTarget.set(stack.position.x + 1.58, pickupHeight, stack.position.z);
      }
      padOffset.copy(p.userData.pad).multiply(p.scale).applyQuaternion(p.quaternion);
      const weight = picking || returning;
      rimTarget.y += 0.139 - 0.094 * bend;
      p.position.lerp(rimTarget.sub(padOffset), weight);
      if (returning) p.position.y += 0.86 * weight * sin(PI * returning);
    }
    if (state.rolled)
      fitGrip(
        p,
        sign,
        ballCenter,
        ballSize,
        step(0.51, 0.58) * (1 - step(0.875, 0.92)),
      );
    // The loaded palm stays lower. Release the guiding hand first.
    p.position.y += lead * (0.145 * rolling + 0.082 * close * (1 - lift));
    p.position.z -= sign*.115*straighten;
    const off = .866 - lead*.009;
    p.position.y += .60 * (step(off,.9)-step(.9,.95));
    const touch = (i ? 1 : step(0.296,0.355)) * (1-step(0.9,0.96));
    const side = step(0.28,0.43) * (1-track*.78) * (1-step(0.84,0.88));
    const gripWeight = Math.max(track,gather,rolling,picking,hold);
    support(p, skin, sign, 1.34 * side, gripWeight, touch, 0.055 * hold * (1-track) * (1-gather));
    clearPlateEdges(p, slots, step(.73,.79) * (1-step(.95,1)));
  });
  if (!run && slot === 0 && t < 0.22) {
    const rail = exchange(t, clearance(camera, 5.2, 4.7));
    tray.position.x = rail.full;
    incoming.visible = true;
    incoming.position.x = rail.empty;
  } else {
    incoming.visible = false;
    tray.position.x = 0;
    if (slot === 0) slots.forEach((m) => (m.visible = false));
  }
}

const $ = (id) => document.getElementById(id);
const landing = $("landing");
for (const track of [$("guideTrack"), landing]) {
  track.style.setProperty("--good-width", 200 * goodRadius + "%");
  track.style.setProperty("--perfect-width", 200 * perfectRadius + "%");
}
let landingTimer;
function clearLanding() {
  clearTimeout(landingTimer);
  landing.hidden = true;
}
window.addEventListener("resize", clearLanding);
function showLanding(position, center) {
  const { left, top, width } = $("guideTrack").getBoundingClientRect();
  Object.assign(landing.style, {
    left: left + "px",
    top: top + "px",
    width: width + "px",
  });
  landing.style.setProperty("--target", center * 100 + "%");
  landing.style.setProperty("--position", position * 100 + "%");
  landing.hidden = false;
  landingTimer = setTimeout(clearLanding, 350);
}
const playSound = kitchenAudio($("sound"));
const actions = ["放餡", "捏褶", "封口"];
function rollingStep() {
  return state.rolled && run.stage === 2;
}
function action(index, rolled = state.rolled) {
  return tr(rolled && index === 2 ? "搓圓" : actions[index]);
}
function instruction() {
  return tr(rollingStep() ? "來回搓圓，直線進框放開" : instructions[run.stage]);
}
const stops = [0.215, 0.38, 0.55];
let run = null;
const recordKey = "dumpling.best.v2";
let stamps = new Set(),
  canSave = true;
function refreshStamps() {
  try {
    for (const id of readStamps(localStorage.getItem(stampKey))) stamps.add(id);
  } catch {
    canSave = false;
  }
}
refreshStamps();
function bookLabel() {
  $("bookLabel").textContent = tr`集章冊 ${stamps.size}/18`;
}
bookLabel();
function nameFor(id) {
  if (id >= 12) return tr`${tr(recipes[id - 12][0])}・圓餃`;
  const name = tr(recipes[Math.floor(id / 2)][0]);
  return id % 2 ? tr`${name}・福袋` : tr`${name}・月牙`;
}
function showBook() {
  refreshStamps();
  bookLabel();
  $("albumTitle").textContent = tr("手作金印") + "　" + stamps.size + " / 18";
  $("storage").textContent = canSave
    ? tr("進度保存在這個瀏覽器。")
    : tr("無法寫入瀏覽器，目前只保留本次進度。");
  $("stamps").replaceChildren(
    ...Array.from({ length: 18 }, (_, id) => {
      const btn = document.createElement("button");
      btn.dataset.earned = String(stamps.has(id));
      btn.textContent = (stamps.has(id) ? "★ " : "○ ") + nameFor(id);
      btn.onclick = () => {
        $("album").close();
        start(practiceCode(id));
      };
      return btn;
    }),
  );
  $("album").showModal();
}
$("book").onclick = $("openBook").onclick = showBook;
$("closeBook").onclick = () => $("album").close();
const replays = replayHistory();
const gradeButtons = servingsButtons();
function servingsButtons() {
  return Array.from({ length: 4 }, (_, index) => {
    const btn = document.createElement("button");
    btn.onclick = () => choose(index);
    $("grades").append(btn);
    return btn;
  });
}
function choose(index) {
  run.selected = index;
  const row = run.review.rows[index];
  gradeButtons.forEach((btn, i) =>
    btn.setAttribute("aria-pressed", String(index === i)),
  );
  $("steps").textContent =
    nameFor(row.id) +
    "　" +
    row.steps
      .map((step, i) => action(i, row.id >= 12) + " " + step.points)
      .join(" · ");
  if (run.pace) {
    const benchmark = run.pace
      .slice(index * 3, index * 3 + 3)
      .reduce((a, b) => a + b, 0);
    $("steps").textContent += "　" + tr`這顆${gapText(row.score - benchmark)}`;
  }
  $("advice").textContent = advice(row.steps);
  $("practice").hidden = row.score === 300;
  $("practice").onclick = () => start(practiceCode(row.id));
}
function positionGrades() {
  // The height and silhouette depend on the player's actual three actions.
  // Project the cooked skin only once after arrival or a viewport change.
  const point = new T.Vector3();
  const matrix = new T.Matrix4();
  plate.updateMatrixWorld(true);
  camera.updateMatrixWorld();
  $("grades").hidden = false;
  const bounds = gradeButtons.map((btn) => btn.getBoundingClientRect());
  const receipt = $("receipt").getBoundingClientRect();
  servings.forEach((copy, i) => {
    const pos = copy.geometry.attributes.position;
    matrix
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(copy.matrixWorld);
    let left = innerWidth,
      right = 0,
      top = innerHeight,
      bottom = 0;
    for (let k = 0; k < pos.count; k++) {
      point.fromBufferAttribute(pos, k).applyMatrix4(matrix);
      const x = ((point.x + 1) * innerWidth) / 2,
        y = ((1 - point.y) * innerHeight) / 2;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    const { height, width } = bounds[i];
    const x = (left + right) / 2;
    let y = i < 2 ? top - height / 2 - 6 : bottom + height / 2 + 6;
    if (i >= 2 && x + width / 2 > receipt.left)
      y = Math.min(y, receipt.top - height / 2 - 5);
    gradeButtons[i].style.left =
      T.MathUtils.clamp(x, width / 2 + 2, innerWidth - width / 2 - 2) + "px";
    gradeButtons[i].style.top = Math.max(height / 2 + 2, y) + "px";
  });
}
function recordPiece() {
  // Include stamps earned in another tab before updating the collection.
  refreshStamps();
  const row = completePiece(run.order[run.piece - 1], run.attempts.slice(-3), stamps);
  run.rows.push(row);
  bookLabel();
  if (!row.fresh) return false;
  try {
    localStorage.setItem(stampKey, JSON.stringify([...stamps]));
    canSave = true;
  } catch {
    canSave = false;
  }
  return true;
}
function reviewPlate(best) {
  run.review = summarize(run.rows);
  $("openBook").textContent =
    "★ " +
    stamps.size +
    "/18" +
    (run.review.added ? "　+" + run.review.added : "") +
    "　›";
  $("openBook").setAttribute(
    "aria-label",
    tr`集章冊 ${stamps.size} 枚，這盤新增 ${run.review.added}`,
  );
  replays.finish(run.code, run.attempts.map((a) => a.points));
  updateJoinLabel();
  showShareLabel();
  $("summary").textContent = run.score + " / 1200　" + tr`最佳 ${best}`;
  updateComparison();
  $("receipt").hidden = false;
  document.body.classList.add("finished");
  run.review.rows.forEach((row, i) => {
    const btn = gradeButtons[i];
    btn.textContent = (row.score === 300 ? "★ " : "") + row.score;
    btn.setAttribute(
      "aria-label",
      tr`${nameFor(row.id)} ${row.score} 分，查看步驟`,
    );
  });
  choose(run.review.weakest);
}
function hideReview() {
  document.body.classList.remove("finished");
  $("grades").hidden = $("receipt").hidden = true;
}
const query = new URLSearchParams(location.search);
const shared = query.get("order");
const fixedOrder = /^R?[0-9]{6}$/.test(shared ?? "");
if (fixedOrder) {
  $("play").textContent = tr("原題");
  $("play").setAttribute("aria-label", tr`挑戰原題 ${shared}`);
  $("shuffle").hidden = false;
  $("shuffle").setAttribute("aria-label", tr("換一題，從不同口味開始"));
}
function setBenchmark() {
  const target = run.code === shared ? readPace(location.hash) : null;
  run.sharedTarget = !!target;
  run.pace = target ?? run.lastPlate?.points ?? null;
}
function updateComparison() {
  const change = run.lastPlate ? run.score - run.lastPlate.score : null;
  const retry = change === null
    ? ""
    : change === 0
      ? tr("同題平手")
      : tr`比上次 ${(change > 0 ? "+" : "") + change} 分`;
  if (run.sharedTarget) {
    const { total, delta } = comparePace(run.pace, 12, run.score);
    $("comparison").textContent =
      tr`目標 ${total} · ${gapText(delta)}` + (retry ? "　" + retry : "");
    return;
  }
  $("comparison").textContent = retry || tr("點餃子看分數");
}
// Opening a new score for the same order changes only the fragment.
// Keep the current plate, including the selected dumpling on the receipt.
window.addEventListener("hashchange", () => {
  if (!run || run.code !== shared) return;
  setBenchmark();
  if (run.done) {
    updateComparison();
    choose(run.selected);
  } else {
    if (shareDialog.open) shareDialog.close();
    showShareLabel();
    updateScore();
  }
});
const instructions = [
  "直線進框點按放餡",
  "滑動捏褶，直線進框放開",
  "按住料理台，直線進框放開",
];
let gesture = null;
let toast;
let shareRequest = 0;
const offline = location.protocol === "file:";
function shareTarget() {
  if (run.done) return run.score;
  return run.sharedTarget ? comparePace(run.pace, 0, 0).total : null;
}
function showShareLabel() {
  shareRequest++;
  clearTimeout(toast);
  const target = shareTarget();
  $("copyLabel").textContent = offline ? tr("複製題號") : target === null
    ? tr("複製同題連結")
    : run.done ? tr`分享 ${target} 分挑戰` : tr`轉傳 ${target} 分挑戰`;
  $("copy").title = tr`同題 #${run.code}`;
}
const joinDialog = $("joinDialog");
if (offline) $("joinHint").textContent = tr("輸入六位數題號，開頭有 R 也要輸入。離線版只分享題號，不含分數。");
const orderCode = $("orderCode");
function updateJoinLabel() {
  $("join").textContent = replays.recentCodes().length ? tr("題號／重玩") : tr("輸入題號");
}
updateJoinLabel();
function joinOrder(code) {
  orderCode.value = code;
  joinDialog.close();
  start(code);
}
function clearCodeError() {
  $("joinError").textContent = "";
  orderCode.removeAttribute("aria-invalid");
}
$("join").onclick = () => {
  clearCodeError();
  const codes = replays.recentCodes();
  $("recent").hidden = !codes.length;
  $("recentOrders").replaceChildren(...codes.map(code => {
    const button = document.createElement("button");
    const recipe = document.createElement("span");
    recipe.textContent = nameFor(recipeId(orderFor(code)[0]));
    const score = document.createElement("strong");
    score.textContent = tr`${replays.last(code).score} 分`;
    button.append("#" + code, recipe, score);
    button.onclick = () => joinOrder(code);
    return button;
  }));
  // Leave the list uncovered by the on-screen keyboard for returning players.
  const browse = codes.length > 0 && matchMedia("(pointer: coarse)").matches;
  $("joinTitle").autofocus = browse;
  orderCode.autofocus = !browse;
  joinDialog.showModal();
  joinDialog.scrollTop = $("recentOrders").scrollTop = 0;
  if (!browse) orderCode.select();
};
$("cancelJoin").onclick = () => joinDialog.close();
orderCode.oninput = clearCodeError;
$("joinForm").onsubmit = (event) => {
  event.preventDefault();
  const code = orderCode.value.normalize("NFKC").trim().replace(/^#\s*/, "").toUpperCase();
  if (!/^R?[0-9]{6}$/.test(code)) {
    $("joinError").textContent = tr("請輸入六位數，例如 001234 或 R001234");
    orderCode.setAttribute("aria-invalid", "true");
    orderCode.focus();
    return;
  }
  joinOrder(code);
};
const shareDialog = $("shareDialog");
const shareLink = $("shareLink");
shareLink.onclick = () => shareLink.select();
// WebKit can collapse the selection after a tap on a focused readonly field.
// Restore it after native caret placement, leaving long-press menus alone.
let linkTouchStart;
shareLink.onpointerdown = (event) => {
  if (event.isPrimary && event.pointerType === "touch")
    linkTouchStart = event.timeStamp;
};
shareLink.onpointerup = (event) => {
  if (event.isPrimary && event.pointerType === "touch" &&
      event.timeStamp - linkTouchStart < 350) {
    requestAnimationFrame(() => {
      if (shareDialog.open && document.activeElement === shareLink)
        shareLink.select();
    });
  }
};
$("copy").onclick = async () => {
  $("copy").blur();
  const source = run;
  const points = run.done
    ? run.attempts.map((a) => a.points)
    : run.sharedTarget
      ? run.pace
      : null;
  const link = offline ? run.code : challengeLink(location.href, run.code, points);
  const target = shareTarget();
  showShareLabel();
  const request = shareRequest;
  const current = () => run === source && request === shareRequest;
  try {
    await navigator.clipboard.writeText(link);
    if (!current()) return;
    $("copyLabel").textContent = offline ? tr("題號已複製") : target !== null
      ? tr`已複製 ${target} 分挑戰`
      : tr("同題連結已複製");
    toast = setTimeout(() => {
      if (source === run) showShareLabel();
    }, 2200);
  } catch {
    if (!current() || document.querySelector("dialog[open]")) return;
    resetGesture();
    $("shareTitle").textContent = target === null ? tr("分享同題") : tr`目標 ${target} 分`;
    if (offline) {
      $("shareTitle").textContent = tr("分享題號");
      $("shareHelp").textContent = tr("複製下方題號，讓朋友在「輸入題號」開啟同一盤。");
      shareLink.setAttribute("aria-label", tr("題號"));
    }
    shareLink.value = link;
    shareDialog.showModal();
    shareLink.select();
  }
};
// Show the four actual folds on a smaller serving plate without mutating the
// automatic tray. The cooked skins keep their own material and share geometry.
const plate = dish(0, 0, 2.86);
plate.visible = false;
plate.position.y = 0.23;
plate.children[1].material.color.set(0x23565a);
plate.children[1].material.roughness = 0.29;
for (const radius of [2.52, 2.59]) {
  const band = mesh(
    plate,
    new T.TorusGeometry(radius, 0.012, 6, 96),
    0xf1c37a,
    0,
    0.619,
    0,
  );
  band.rotation.x = PI / 2;
}
let moisture;
const servings = slots.slice(0, 4).map((source, i) => {
  const cooked = source.material.clone();
  cooked.onBeforeCompile = glaze;
  cooked.roughness = 0.35;
  cooked.bumpScale = 0.095;
  const copy = new T.Mesh(source.geometry, cooked);
  const lip = source.userData.lip.clone();
  lip.material = lip.material.clone();
  lip.material.color = cooked.color;
  lip.material.roughness = 0.33;
  copy.add(lip);
  copy.userData.sesame = sesame(copy);
  copy.userData.shadow = contact(copy);
  copy.castShadow = copy.receiveShadow = true;
  const surface = plate.children[1];
  const plateTop = surface.position.y + surface.geometry.parameters.height / 2;
  copy.position.set(((i % 2) - 0.5) * 2.24, plateTop, i < 2 ? -0.91 : 0.91);
  plate.add(copy);
  return copy;
});
const setting = tableSetting(scene),
  vapor = steam(plate, servings);
const flowers = blossoms(plate);
function clearPlate() {
  paddle.visible = true;
  $("chef").hidden = true;
  setting.root.visible = false;
  hideReview();
  plate.visible = false;
  bowl.visible = stack.visible = true;
  tray.visible = true;
}
function present() {
  paddle.visible = false;
  moisture ??= moistureMap();
  tray.visible = false;
  setting.root.visible = true;
  flowers.visible = chefStatus(run.code, run.attempts).won;
  $("chef").hidden = true;
  if (flowers.visible)
    $("dish").textContent = tr`完美 ${run.perfect}/12 · ✿ 花漾拼盤`;
  bowl.visible = stack.visible = false;
  plate.visible = true;
  servings.forEach((copy, i) => {
    copy.material.bumpMap = moisture;
    copy.material.color
      .copy(slots[i].material.color)
      .lerp(new T.Color(0xffe3af), 0.045);
    copy.userData.sesame(run.order[i]);
    copy.children[0].visible = slots[i].userData.lip.visible;
    copy.userData.shadow.scale.copy(slots[i].userData.shadow.scale);
    copy.userData.shadow.position.copy(slots[i].userData.shadow.position);
    // The pleats are on the +Z face. Keep them toward the diner in both rows.
    const round = run.order[i].round;
    copy.rotation.y = slots[i].rotation.y + (round && i >= 2 ? PI : 0);
    copy.scale.setScalar(round ? 0.98 : 0.79);
    // The tray shadow sits below its parent. Keep this one just above the glaze.
    copy.userData.shadow.position.y = 0.002 / copy.scale.y;
  });
  run.reveal = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0;
  run.heat = run.reveal === 1 ? 6 : 0;
  reveal(0);
}
function reveal(dt) {
  run.reveal = Math.min(1, run.reveal + dt * 1.8);
  const progress = smooth(run.reveal, 0, 1);
  plate.position.z = -3.8 * (1 - progress) - 0.06;
  plate.rotation.y = (progress - 1) * 0.22;
  const wideShort = innerHeight <= 500 && innerWidth >= 570;
  setting.arrange(portrait, wideShort, camera.aspect);
  vapor(run.heat);
  plate.position.x = wideShort ? (-innerWidth / innerHeight) * 1.93 : 0;
  if (!wideShort && innerHeight >= 720) plate.position.z -= 0.4 * progress;
  if (!wideShort && innerHeight < 720) plate.position.z -= 0.68 * progress;
  if (run.reveal === 1) {
    positionGrades();
  }
}
window.addEventListener("resize", () => {
  arrangeDishes();
  if (!run?.done) {
    if (gesture) resetGesture();
    frame(run ? time : tableTime(time,beat));
    renderer.render(scene, camera);
  }
  if (run?.done) {
    reveal(0);
    renderer.render(scene, camera);
  }
});
let lastOrder;
function start(code) {
  code ??= shuffleCode(fixedOrder ? shared : null, lastOrder);
  lastOrder = code;
  if (!run)
    savedAuto = {
      prepared,
      seed: ingredients.userData.seed,
      slot,
      state,
      time,
      paused,
      puff: puff.save(),
      springiness,
      items: slots.map((m) => (m.visible ? m.userData.spec : null)),
    };
  puff.stop();
  incoming.visible = false;
  clearPlate();
  run = { piece: 1, stage: 0, score: 0, chain: 0, waiting: false, done: false };
  run.code = code;
  run.lastPlate = replays.last(run.code);
  setBenchmark();
  run.attempts = [];
  run.rows = [];
  run.order = orderFor(run.code);
  run.perfect = 0;
  $("ticket").hidden = false;
  $("ticketCode").textContent = "#" + run.code;
  showShareLabel();
  document.body.classList.add("playing");
  $("panel").hidden = false;

  delete $("result").dataset.miss;
  $("result").textContent = tr("直線進框時點按，或按空白鍵");
  paused = false;
  $("pause").setAttribute("aria-pressed", "false");
  $("pauseLabel").textContent = tr("暫停");
  slots.forEach((m) => (m.visible = false));
  slot = 0;
  time = 0;
  begin();
  updateScore();
  $("tap").disabled = true;
  $("tap").textContent = tr("取皮中…");
  $("play").blur();
  syncAnimation();
}
function paintSteps() {
  const done = run.attempts.length - (run.piece - 1) * 3;
  for (let i = 0; i < 3; i++) {
    const element = $("stages").children[i];
    const points = run.attempts[(run.piece - 1) * 3 + i]?.points;
    element.textContent = action(i) + (points ? " +" + points : "");
    element.dataset.state = i < done ? "done" : i === done ? "now" : "later";
  }
}
function gapText(delta) {
  return delta === 0
    ? tr("平手")
    : delta > 0 ? tr`領先 ${delta}` : tr`落後 ${-delta}`;
}
function updateScore() {
  const chef = chefStatus(run.code, run.attempts);
  const badge = $("chef");
  const current = run.piece === chef.piece;
  const cue = $("chefGuide");
  cue.hidden = !current || chef.miss || chef.won;
  cue.textContent = tr("✿ 指定餃 · 每步至少 70 分換花盤") + "　" + chef.hits + "/3";
  badge.hidden = run.piece > chef.piece && !chef.won;
  badge.dataset.won = String(chef.won);
  badge.textContent = chef.won
    ? tr("✿ 花漾拼盤已解鎖")
    : chef.miss
      ? tr("✿ 未達標 · 繼續拚高分")
      : current
        ? tr("✿ 主廚指定餃")
        : tr`✿ 主廚指定第 ${chef.piece} 顆`;
  $("pace").hidden = !run.pace;
  if (run.pace) {
    const { total, delta, next } = comparePace(
      run.pace,
      run.attempts.length,
      run.score,
    );
    $("goalScore").textContent = run.sharedTarget ? tr`目標 ${total}` : tr`上次 ${total}`;
    const last = run.attempts.length === 11;
    $("gap").textContent = last ? finalStep(total, run.score) : gapText(delta);
    $("gap").dataset.lead = String(delta > 0);
    $("nextScore").textContent = !next || last
      ? ""
      : next === 100
        ? tr("拚滿分")
        : delta < 0 ? tr`可追 ${100 - next}` : tr`可多拿 ${100 - next}`;
  }
  paintSteps();
  $("score").textContent = tr`${run.score} 分` + "  " + tr`${run.chain} 連擊`;
  $("dish").textContent =
    dishName() +
    "　" +
    run.piece +
    " / 4";
}
function finish() {
  puff.stop();
  playSound(3);
  run.done = true;
  seat(slot, state);
  slot++;
  work.visible = false;
  hands.forEach((hand) => (hand.visible = false));
  let best = run.score;
  try {
    best = Math.max(best, Number(localStorage.getItem(recordKey)) || 0);
    localStorage.setItem(recordKey, String(best));
  } catch {}
  $("score").textContent = tr`出餐！ ${run.score} / 1200 分`;
  $("result").textContent = tr`個人最佳 ${best} 分`;
  reviewPlate(best);
  $("tap").disabled = false;
  $("dish").textContent =
    run.perfect === 12
      ? tr("十二次完美・滿分出餐")
      : tr`完美 ${run.perfect} / 12` + "　・　" + tr("四味拼盤");
  present();
  // The action button disappears on completion. Keep keyboard navigation
  // at the results without stealing focus from the sound or share controls.
  if (document.activeElement === document.body || $("panel").contains(document.activeElement))
    $("receipt").focus({ preventScroll: true });
}
function advance(dt, now = performance.now()) {
  if (run.done) return;
  if (!run.waiting) {
    // Plating and fetching need no input. Keep that stretch short, and leave
    // the approach to a scored step at its usual pace.
    time += dt / (run.stage === 3 || time < 0.14 ? 2.5 : 3.5);
    if (run.stage < stops.length && time >= stops[run.stage]) {
      time = stops[run.stage];
      run.waiting = true;
      run.elapsed = 0;
      run.center = state.targets[run.stage];
      clearLanding();
      $("guide").hidden = false;
      $("guide").style.setProperty("--target", run.center * 100 + "%");
      $("scoreKey").hidden = run.piece !== 1 || run.stage !== 0;
      $("instruction").textContent = instruction();
      if (!$("result").dataset.miss)
        $("result").textContent = matchMedia("(pointer:coarse)").matches
          ? tr("也可直接點下方按鈕")
          : tr("也可按空白鍵");

      $("tap").disabled = false;
      $("tap").textContent =
        action(run.stage) + " · " + (run.stage + 1) + "/3";
    } else return;
  }
  if (gesture) {
    // Score a hold on the pointer event timeline. A slow WebGL frame
    // must neither truncate a hold nor count time before pointerdown.
    const seconds = Math.max(0, now - gesture.start) / 1000;
    run.position = gesture.roll
      ? gesture.roll(gesture.dx)
      : progressFor(run.stage, gesture.dx, seconds, innerWidth, run.piece);
    $("guide").style.setProperty("--position", run.position * 100 + "%");
    return;
  }
  run.elapsed += dt;
  run.position = cursor(run.elapsed, run.piece);
  $("guide").style.setProperty("--position", run.position * 100 + "%");
}
const canvas = renderer.domElement;
const picker = new T.Raycaster();
canvas.onclick = (e) => {
  if (!run?.done || run.reveal !== 1) return;
  picker.setFromCamera(
    {
      x: (2 * e.clientX) / innerWidth - 1,
      y: 1 - (2 * e.clientY) / innerHeight,
    },
    camera,
  );
  const hit = picker.intersectObjects(servings, false)[0];
  if (hit) choose(servings.indexOf(hit.object));
};
canvas.onpointerdown = (e) => {
  if (
    lost ||
    document.hidden ||
    !run?.waiting ||
    gesture ||
    !e.isPrimary ||
    e.button !== 0
  )
    return;
  e.preventDefault();
  if (run.stage === 0) return tap();
  canvas.setPointerCapture(e.pointerId);
  gesture = {
    id: e.pointerId,
    x: e.clientX,
    dx: 0,
    start: e.timeStamp,
    roll: rollingStep() ? rollStroke(0, innerWidth) : null,
  };
  $("instruction").textContent = rollingStep()
    ? tr("來回滑動，直線進框放開")
    : run.stage === 1
      ? tr("直線進框就放開")
      : tr("保持按壓，直線進框放開");
  $("tap").disabled = true;
  delete $("result").dataset.miss;
  $("result").textContent = tr("直線進到框內時放開");
  advance(0, gesture.start);
  if (run.stage === 2 && !gesture.roll) {
    const width = $("guideTrack").getBoundingClientRect().width;
    const marker = $("guideCursor");
    marker.style.left = "0px";
    gesture.animation = marker.animate(
      [
        { transform: "translateX(-50%)" },
        { transform: "translateX(calc(" + width + "px - 50%))" },
      ],
      { duration: 1000 * sealDuration(run.piece), fill: "forwards" },
    );
    gesture.animation.startTime = gesture.start;
  }
};
canvas.onpointermove = (e) => {
  if (gesture?.id === e.pointerId) {
    recordMotion(gesture, e);
  }
};
function clearGesture() {
  if (gesture?.animation) {
    gesture.animation.cancel();
    $("guideCursor").style.removeProperty("left");
  }
  gesture = null;
}
function resetGesture() {
  if (!gesture) return;
  clearGesture();
  run.position = cursor(run.elapsed, run.piece);
  $("guide").style.setProperty("--position", run.position * 100 + "%");
  $("tap").disabled = false;
  $("instruction").textContent = instruction();
  $("result").textContent = tr("動作已取消，再試一次");
  if (lost) return;
  frame(run ? time : tableTime(time,beat));
  draw();
}
canvas.onpointerup = (e) => {
  if (gesture?.id !== e.pointerId) return;
  // Pointer capture also delivers releases outside the visible table.
  // Allow a return stroke, but don't spend a step on an off-screen release.
  const bounds = canvas.getBoundingClientRect();
  if (
    e.clientX < bounds.left || e.clientX >= bounds.right ||
    e.clientY < bounds.top || e.clientY >= bounds.bottom
  ) {
    resetGesture();
    return;
  }
  recordMotion(gesture, e);
  advance(0, e.timeStamp);
  if (run.position < 0.04) {
    resetGesture();
    $("result").textContent = tr("再試一次，或用下方按鈕");
    return;
  }
  time = previewTime(run.stage, run.position);
  clearGesture();
  tap(true);
};
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (gesture?.id === e.pointerId) resetGesture();
};
window.addEventListener("blur", resetGesture);
$("sound").addEventListener("click", resetGesture);
// Native dialogs return focus to their launcher. During a challenge that
// would send the next Space press back to the mixer instead of the table.
let returningFromMixer = false;
$("sound").addEventListener("click", () => {
  returningFromMixer = $("mixer").open;
});
$("sound").addEventListener("focus", () => {
  if (!returningFromMixer || $("mixer").open || !run) return;
  returningFromMixer = false;
  if (run.done) $("retry").focus({ preventScroll: true });
  else if (run.waiting) $("tap").focus({ preventScroll: true });
  else $("sound").blur();
});
$("mixer").addEventListener("close", () => {
  if (!$("mixer").open) returningFromMixer = false;
});
function tap(byGesture = false) {
  if (lost || document.hidden) return;
  if (!run) return;
  if (run.done) return start(run.code);
  if (!run.waiting || gesture) return;
  showLanding(run.position, run.center);
  $("guide").hidden = true;
  const points = judge(run.position, run.center);
  playSound(run.stage, points);
  run.chain = points >= 70 ? run.chain + 1 : 0;
  run.score += points;
  const attempt = {
    points,
    gesture: byGesture,
    rolled: state.rolled,
    delta: byGesture
      ? run.position - run.center
      : timingDelta(run.elapsed, run.piece, run.center),
  };
  run.attempts.push(attempt);
  const newStamp = run.stage === 2 && recordPiece();
  if (points === 100) run.perfect++;
  const quality = points / 100;
  if (run.stage === 0) state.fullness = 0.68 + 0.38 * quality;
  if (run.stage === 1) state.count = Math.round(5 + 8 * quality);
  if (run.stage === 2) state.height = 0.75 + 0.29 * quality;
  skin.userData.lastFold = null;
  // A clean streak kicks up more flour. A miss stays flat.
  if (points >= 70)
    impact(
      (points === 100 ? 0.95 : 0.6) + 0.04 * Math.min(8, run.chain),
      run.stage === 0 ? 1.35 : 0.8,
      points === 100 ? 0.11 : 0.06,
    );
  const result = $("result");
  const feedback = newStamp
    ? tr`★ 新金印 ${stamps.size}/18`
    : points === 20
      ? correction(attempt, run.stage)
      : points === 100 ? tr`${action(run.stage)} 完美！` : tr`${action(run.stage)} 漂亮！`;
  if (points === 20) {
    result.dataset.miss = "true";
    result.textContent = tr`上一步 · ${feedback}`;
  } else {
    delete result.dataset.miss;
    result.textContent = feedback + "　+" + points;
  }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const flash = $("flash");
    const bonus = chefStatus(run.code, run.attempts);
    flash.textContent =
      bonus.won && bonus.piece === run.piece
        ? tr("✿ 花漾拼盤解鎖！")
        : feedback + "　+" + points;
    flash.dataset.grade = points;
    flash.getAnimations().forEach((animation) => animation.cancel());
    flash.animate(
      [
        { opacity: 0, transform: "translate(-50%,10px) scale(.8)" },
        { opacity: 1, transform: "translate(-50%,0) scale(1.08)", offset: 0.1 },
        { opacity: 1, transform: "translate(-50%,0) scale(1)", offset: 0.2 },
        { opacity: 1, transform: "translate(-50%,0) scale(1)", offset: 0.75 },
        { opacity: 0, transform: "translate(-50%,-16px) scale(1)" },
      ],
      { duration: 850 },
    );
    $("result").animate(
      [{ transform: "scale(1.18)", color: "white" }, { transform: "scale(1)" }],
      { duration: 360 },
    );
    $("tap").animate(
      [
        {
          boxShadow:
            "0 0 20px " +
            (points === 100
              ? "#ffce41"
              : points === 70
                ? "#b9fa86"
                : "#ff7338"),
        },
        { boxShadow: "none" },
      ],
      { duration: 440 },
    );
  }
  run.stage++;
  run.waiting = false;
  $("tap").disabled = true;
  $("tap").textContent =
    run.stage === 3 ? tr("裝盤中…") : tr`準備${action(run.stage)}`;
  updateScore();
}
// Match the play surface and Space. A pointer click arrives only on release,
// potentially after the next step has already started.
$("tap").onpointerdown = (event) => {
  if (event.isPrimary && event.button === 0) tap();
};
$("tap").onclick = (event) => {
  // Keyboard and assistive technology can activate without a pointer.
  if (event.detail === 0) tap();
};
$("play").onclick = () => start(fixedOrder ? shared : undefined);
$("shuffle").onclick = () => start();
$("watch").onclick = () => $("exit").click();
$("retry").onclick = () => start(run.code);
$("next").onclick = () => start();
$("exit").onclick = () => {
  clearLanding();
  clearPlate();
  clearGesture();
  $("ticket").hidden = true;
  $("guide").hidden = true;
  run = null;
  document.body.classList.remove("playing");
  $("panel").hidden = true;
  ({ time, slot, paused } = savedAuto);
  if (document.activeElement !== $("sound"))
    $("play").focus({ preventScroll: true });
  savedAuto.items.forEach((spec, i) => {
    if (spec) seat(i, spec);
    else slots[i].visible = false;
  });
  begin(savedAuto.state);
  puff.restore(savedAuto.puff);
  puff.update(0, camera);
  springiness = savedAuto.springiness;
  savedAuto = null;
  $("pause").setAttribute("aria-pressed", String(paused));
  $("pauseLabel").textContent = paused ? tr("繼續") : tr("暫停");
  frame(run ? time : tableTime(time,beat));
  spring();
  draw();
  syncAnimation();
};
begin();
const drawTable = tableLayers(renderer, scene, camera, sun,
  [...hands, work, paddle, puff.mesh], [bowl, stack], tray, incoming);
function draw() {
  if (run?.done) renderer.render(scene, camera);
  else drawTable(run ? -run.piece : total, stockVersion * 2 + Number(readySkin.visible), portrait ? 2.08 : 5.65);
}
const clock = new T.Clock();
let lost = false,
  wasRendered = false,
  recovery;
function restartClock() {
  clock.start();
  wasRendered = false;
  quality.reset();
}
let animating = false;
function syncAnimation() {
  const needed = !lost && !document.hidden && !paused &&
    !joinDialog.open && !shareDialog.open && !$("album").open && !$("mixer").open &&
    !(run?.done && run.heat >= 6);
  if (needed === animating) return;
  animating = needed;
  if (needed) restartClock();
  renderer.setAnimationLoop(needed ? animate : null);
}
const dialogChanges = new MutationObserver(syncAnimation);
for (const dialog of [joinDialog, shareDialog, $("album"), $("mixer")])
  dialogChanges.observe(dialog, { attributes: true, attributeFilter: ["open"] });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) resetGesture();
  syncAnimation();
});
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  lost = true;
  syncAnimation();
  $("graphics").hidden = false;
  $("graphics").querySelector("span").textContent = tr("正在恢復 3D 場景…");
  $("graphics").querySelector("div").hidden = true;
  recovery = setTimeout(showFallback, 8000);
  resetGesture();
});
canvas.addEventListener("webglcontextrestored", () => {
  clearTimeout(recovery);
  lost = false;
  if (!run?.done) frame(run ? time : tableTime(time,beat));
  syncAnimation();
  resize();
  $("graphics").hidden = true;
});

function spring() {
  if (!puff.active) return;
  const { y, side } = bounce(puff.age, springiness);
  work.scale.x *= side;
  work.scale.y *= y;
  work.scale.z *= side;
}
function animate() {
  const elapsed = clock.getDelta();
  const dt = Math.min(elapsed, 0.08);
  const active = wasRendered;
  wasRendered = false;
  const changed = active && quality.sample(elapsed);
  if (changed) applyQuality();
  if (run?.done) {
    if (changed || run.heat < 6) {
      run.heat = Math.min(6, run.heat + dt);
      if (run.reveal < 1) reveal(dt);
      else vapor(run.heat);
      draw();
    }
    // Three schedules its next frame after returning from this callback.
    if (run.heat >= 6) queueMicrotask(syncAnimation);
    return;
  }
  const holding = run?.waiting;
  if (run) advance(dt);
  else {
    const before = tableTime(time,beat);
    time += (dt * speed) / beat.duration;
    const progress = tableTime(time,beat);
    for (const [index, mark] of [0.23, 0.45, 0.65, 0.88].entries()) {
      if (before < mark && progress >= mark) {
        playSound(index);
        if (index === 0) impact(0.5, 1.35, 0.03);
        if (index === 3) impact(0.42, 0.55, 0.05);
      }
    }
  }
  if (gesture) {
    const preview = previewTime(run.stage, run.position);
    wasRendered = true;
    frame(preview);
    draw();
    return;
  }
  if (holding) {
    // Let the last flour settle while the marker is already moving.
    if (changed || puff.active) {
      puff.update(dt, camera);
      frame(time);
      spring();
      draw();
    }
    return;
  }
  if (run && !run.done && time >= 0.98 && run.piece === 4) {
    time = 0.98;
    finish();
  }
  if (time >= 1) {
    seat(slot, state);
    slot = (slot + 1) % 8;

    if (!run) total++;
    else run.piece++;
    time %= 1;
    begin();
    if (run) {
      run.stage = 0;
      updateScore();
      $("tap").textContent = tr("取皮中…");
    }
  }
  wasRendered = true;
  puff.update(dt, camera);
  if (!run?.done) {
    frame(run ? time : tableTime(time,beat));
    spring();
  }
  draw();
  if (run?.done && run.heat >= 6) queueMicrotask(syncAnimation);
}
drawTable.compile();
syncAnimation();
document.querySelector("#pause").onclick = (e) => {
  paused = !paused;
  syncAnimation();
  $("pauseLabel").textContent = paused ? tr("繼續") : tr("暫停");
  $("pause").setAttribute("aria-pressed", String(paused));
};
document.querySelector("#speed").onclick = (e) => {
  speed = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
  e.target.textContent = speed + "×";
};
const toggle = () => document.body.classList.toggle("clean");
document.querySelector("#hide").onclick = toggle;
// Touch browsers may emit two independent clicks, or both taps and a
// synthetic dblclick. Handle touch once and keep native mouse timing.
let touchInput = false, contactStart, lastTap;
canvas.addEventListener("pointerdown", e => {
  touchInput = e.pointerType === "touch";
  if (!touchInput || run || !e.isPrimary) {
    lastTap = contactStart = null;
    return;
  }
  contactStart = e;
});
canvas.addEventListener("pointercancel", () => {
  lastTap = contactStart = null;
});
canvas.addEventListener("pointerup", e => {
  const start = contactStart;
  contactStart = null;
  if (!start || run || start.pointerId !== e.pointerId) return;
  const distance = point => Math.hypot(e.clientX - point.clientX, e.clientY - point.clientY);
  if (e.timeStamp - start.timeStamp > 300 || distance(start) > 16) {
    lastTap = null;
  } else if (lastTap && e.timeStamp - lastTap.timeStamp <= 400 && distance(lastTap) <= 36) {
    lastTap = null;
    toggle();
  } else {
    lastTap = e;
  }
});
canvas.ondblclick = () => {
  if (!run && !touchInput) toggle();
};
onkeydown = (e) => {
  if (lost || joinDialog.open || shareDialog.open || $("album").open || $("mixer").open) return;
  if (run) {
    if (
      e.code === "Space" &&
      (e.target.tagName !== "BUTTON" || e.target === $("tap"))
    ) {
      e.preventDefault();
      if (!e.repeat) tap();
    }
    if (e.key === "Escape") $("exit").click();
    return;
  }
  if (!e.repeat && e.key.toLowerCase() === "h") toggle();
};
if (query.get("clean") === "1") toggle();
else if (fixedOrder) start(shared);
else if (query.get("join") === "1") {
  // Draw the table before the modal pauses the animation loop.
  frame(run ? time : tableTime(time,beat));
  draw();
  $("join").click();
}
// End of the table scope used by the preview recorder.
}
