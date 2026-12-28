import { comma, languagePicker, list, localize, tr } from "./lang.js";
import { radarTarget, radarAlternate, drawRadar, bearingTo } from "./radar.js";
import { grassTuft, wildflower } from "./botany.js";
import { audienceLink, canScan, worldQR } from "./share.js";
import { trail } from "./trail.js";
import {
  pickDestination,
  routeDistance,
  routeLabel,
  towerRoutes,
} from "./navigation.js";
import { landscape } from "./landscape.js";
import { tourTransition } from "./transition.js";
import { spellSeal } from "./spellSeal.js";
import { starGame, starRecap } from "./star.js";
import { resolutionController } from "./resolution.js";
import { capturePhoto } from "./photo.js";
import { finish } from "./post.js";
import { habitatReveal, openingShot } from "./reveal.js";
import { ballot, channelName, poll, twitchChat } from "./audience.js";
import { valleyFinale } from "./finale.js";
import { horizon } from "./horizon.js";
import { scatterLights, fireflyMotion } from "./fireflies.js";
import { musicPlayer, soundtrack } from "./music.js";
import { weather } from "./weather.js";
import { stream, seedFrom, label, following } from "./seasons.js";
import { shrinePlan } from "./shrines.js";
import { shrineBands } from "./inlay.js";
import { shrineCrystal, crystalMaterial, beaconMaterial } from "./crystal.js";
import { valleyAudio } from "./sound.js";
import { phase, towerGuide, towerPreview } from "./seals.js";
import { villageLayout, createVillage } from "./village.js";
import { createMage } from "./mage.js";
import { meadowTexture, meadowPath } from "./meadow.js";
import { decodeLayout, habitats, recipes } from "./habitats.js";
import { gardenFiles, layoutTitles } from "./gardenFiles.js";
import { lakeTextures } from "./lake.js";
import { foxEncounter } from "./fox.js";
import { firTier, leafCrown, leafPaint, weathered } from "./craft.js";
import * as T from "three";
// Translate the fixed page text before anything reads or replaces it.
localize();
const nativeQuality =
  new URL(location.href).searchParams.get("quality") === "native";
const $ = (id) => document.getElementById(id),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.1, 180),
  r = new T.WebGLRenderer({
    powerPreference: "high-performance",
  });
document.body.append(r.domElement);
const score = musicPlayer(
  $("music"),
  $("jukebox"),
  $("level"),
  $("track"),
  $("playing"),
  $("mute"),
);
let playTime = 0,
  cameraTime = 0,
  idleTime = 0,
  nightTime = 0;
const sound = valleyAudio($("volume"));
$("music").addEventListener("click", () => sound.pause(true));
$("jukebox").addEventListener("close", () => sound.pause(false));
$("book").addEventListener("close", () => sound.pause(false));
const resolution = resolutionController(r, nativeQuality);
const post = finish(r);
// Once the controller lowers resolution, stop paying for multisampling too.
const drawFrame = () =>
  post.render(
    scene,
    cam,
    resolution.low ||
      (!nativeQuality && r.getPixelRatio() < Math.min(1, devicePixelRatio)),
    night,
  );
let pausedPhoto = null;
onresize = () => {
  pausedPhoto = null;
  resolution.reset();
  r.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
};
onresize();
const climate = weather(scene);
const invitation = new URL(location.href).searchParams;
const invitedSeed = seedFrom(invitation.get("seed"));
let starChallenge = false;
let seed = invitedSeed ?? Math.floor(Math.random() * 1000000);
let R = stream(94759),
  foxRandom,
  gardenRandom;
const { sin, cos, PI } = Math,
  V = T.Vector3,
  tau = 2 * PI,
  pick = (a) => a[Math.floor(R() * a.length)];
scene.fog = new T.FogExp2(0xffd6bc, 0.026);
scene.background = scene.fog.color;
const mountains = horizon(scene);
const sun = new T.DirectionalLight(0xffdec0, 2.4);
sun.position.set(-24, 28, 14);
r.shadowMap.enabled = true;
r.shadowMap.autoUpdate = nativeQuality;
r.shadowMap.type = T.PCFSoftShadowMap;
sun.castShadow = true;
const res = nativeQuality ? 1536 : 1024;
sun.shadow.mapSize.set(res, res);
Object.assign(sun.shadow.camera, {
  left: -34,
  right: 34,
  top: 34,
  bottom: -34,
  near: 0.1,
  far: 92,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.025;
sun.shadow.bias = -0.00024;
scene.add(sun, new T.HemisphereLight(0xfff3ec, 0x9487ba, 1.22));
const ball = new T.IcosahedronGeometry(1, 1),
  cone = new T.ConeGeometry(1, 1, 10),
  tube = new T.CylinderGeometry(1, 1, 1, 16),
  gem = new T.OctahedronGeometry(),
  ring = new T.TorusGeometry(1, 0.035, 6, 48);
const flower = wildflower(),
  blade = grassTuft();
const meadowVariants = new Map([
  [blade, grassTuft(true)],
  [flower, wildflower(true)],
]);
const breeze = { value: new T.Vector4() };
const foliage = new T.MeshLambertMaterial({
  side: T.DoubleSide,
});
foliage.onBeforeCompile = (shader) => {
  shader.uniforms.breeze = breeze;
  shader.uniforms.walker = { value: pos };
  // Thin leaves receive sky light on both faces.
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <normal_fragment_begin>",
    `#include <normal_fragment_begin>
    normal = normalize(normal*.38 + viewMatrix[1].xyz*.62);`,
  );
  shader.vertexShader =
    "uniform vec4 breeze; uniform vec3 walker; attribute vec4 plantTint;\n" +
    shader.vertexShader
      .replace(
        "#include <color_vertex>",
        `#include <color_vertex>
    vColor.rgb = plantTint.rgb * mix(vec3(1.), instanceColor, plantTint.a);`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
 vec3 wp=(instanceMatrix*vec4(transformed,1.)).xyz;
 float wave=dot(wp.xz,breeze.xy)*.79-breeze.w*2.3;
 float sway=(.105+.055*sin(wave)+.02*sin(wp.z*1.7+breeze.w*3.))*breeze.z;
 vec2 delta=instanceMatrix[3].xz-walker.xz;
 float press=(1.-smoothstep(.08,.8,dot(delta,delta)))*(1.-smoothstep(.15,.9,walker.y));
 vec3 bend=vec3(breeze.x,0.,breeze.y)*sway + vec3(delta.x,-.23,delta.y)*press;
 mvPosition.xyz+=mat3(viewMatrix)*bend*max(wp.y,0.);
 gl_Position=projectionMatrix*mvPosition;`,
      );
};
const matte = new T.MeshLambertMaterial(),
  lit = (c) => new T.MeshBasicMaterial({ color: c });
function part(parent, g, c, x, y, z, w, h = w, d = w) {
  const m = new T.Mesh(
    g,
    typeof c === "number" ? new T.MeshStandardMaterial({ color: c }) : c,
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
const hero = new T.Group(),
  pos = hero.position;
scene.add(hero);
const { pose, jewel, crown } = createMage(hero, part, { gem, tube });
const movingCasters = [];
hero.traverse((object) => {
  if (object.castShadow) movingCasters.push(object);
});
const floor = part(scene, tube, 0x7da458, 0, -0.2, 0, 55, 0.4);
floor.renderOrder = -2;
floor.receiveShadow = true;
floor.material.map = meadowTexture();
const resetPath = meadowPath(floor.material, pos);
const cobble = new T.IcosahedronGeometry(1, 0);
const crownLeaves = leafCrown(),
  fir = firTier();
// Slim trunks sit on opaque root mounds. Keep the sides and top only.
const trunk = new T.CylinderGeometry(1, 1, 1, 10);
trunk.setDrawRange(0, trunk.groups[2].start);
const colors = [0xff825e, 0x70ffff, 0xffdf68, 0xd799ff, 0x92ff86, 0xff91cc],
  names = ["焰", "泉", "日", "星", "森", "夢"];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let tourBlend = reduced.matches ? 0 : 1;
let round = 0,
  auto = true,
  target,
  angle = 0.26,
  time = 0,
  transition = tourTransition(),
  sky,
  magic = 0,
  zoom = 9;
const treeDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
const terrainBatches = landscape(
    scene,
    new Set([blade, flower]),
    foliage,
    matte,
    treeDepth,
    crownLeaves,
    cobble,
  ),
  dummy = new T.Object3D();
function plant(g, c, x, y, z, w, h = w, d = w, tilt = 0, rotation = R()) {
  dummy.position.set(x, y, z);
  dummy.scale.set(w, h, d);
  dummy.rotation.set(0, rotation * tau, tilt);
  dummy.updateMatrix();
  terrainBatches.append(g, c, dummy.matrix);
}
const sparks = new T.InstancedMesh(gem, lit(0xffffff), 144);
sparks.material.color.multiplyScalar(2.1);
// Keep the caster readable even when the camera swings behind a spell.
sparks.material.onBeforeCompile = (shader) => {
  shader.uniforms.caster = { value: pos };
  shader.vertexShader =
    "uniform vec3 caster;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
    vec3 centre = (modelViewMatrix * instanceMatrix[3]).xyz;
    vec3 focus = (viewMatrix * vec4(caster + vec3(0.,1.18,0.),1.)).xyz;
    vec2 delta = centre.xy * (-focus.z / max(.01,-centre.z)) - focus.xy;
    float clearance = length(delta * vec2(1.,.58));
    float cover = smoothstep(-.3,.35,centre.z-focus.z);
    transformed *= smoothstep(.3,2.,-centre.z) *
      mix(1.,smoothstep(.38,.93,clearance),cover);`,
    );
};
const sparkRandom = stream(731, 21);
const sparkTraits = Array.from({ length: 144 }, () => ({
  turn: (sparkRandom() - 0.5) * 0.48,
  speed: 0.84 + sparkRandom() * 0.32,
  size: 0.34 + sparkRandom() ** 2 * 0.77,
  rise: (sparkRandom() - 0.5) * 0.45,
}));
sparks.frustumCulled = false;
scene.add(sparks);
const sparkColor = new T.Color();
let ambientColors = false;
let origin = new V(),
  born = -10;
const star = starGame($("catch"), hero, part, gem, sound);
const garden = habitats(scene, {
  ball,
  cone,
  gem,
  tube,
  distantBall: cobble,
  surfaces: lakeTextures(),
  updateLakes: terrainBatches.updateLakes,
});
window.addEventListener("storage", ({ key }) => {
  if (key?.startsWith("wild-magic.discoveries.")) garden.refreshDiscoveries();
  if (key?.startsWith("wild-magic.weather.")) climate.refreshDiscoveries();
});
const sealEffect = spellSeal(scene, colors);
const reveal = habitatReveal(scene, $("reveal"));
const finale = valleyFinale(scene, gem, tube);
let celebration = { shot: 0, dusk: 0 };
const flashColor = new T.Color(),
  lanternColor = new T.Color(0xffbd68);
let openingAge = Infinity;
let demo = null;
// Viewer polls drive the same movement and spells as a player.
const votes = poll();
let polling = false,
  stopChat = null,
  errand = null;
let combo = false;
function cast(i, terrain = true, manual = false) {
  sound.effect("spell", i);
  if (terrain && garden.cast(i, pos, time, names, gardenRandom, manual)) {
    saveLayout();
    const created = garden.takeCreated();
    if (created) {
      reveal.start(created, pos, time);
      if (created.complete) finale.start(garden.markers, time);
      sound.effect("habitat");
    }
  }
  combo = i !== magic && time - born < 2.5;
  magic = i;
  born = time;
  sealEffect.cast(i, pos, lift);
  jewel.getWorldPosition(origin);
  ambientColors = false;
  for (let j = 0; j < 144; j++) {
    // Consume the same seeded draw for every spell, including rainbow combos.
    const tint = R() < 0.3 ? 0xfffeca : colors[i];
    sparks.setColorAt(
      j,
      combo ? sparkColor.setHSL(j / 144, 1, 0.65) : sparkColor.set(tint),
    );
  }
  sparks.instanceColor.needsUpdate = true;
}
const layout = villageLayout();
const fox = foxEncounter(
  scene,
  part,
  { ball, cone, gem, ring },
  colors,
  names,
  layout,
);
let destination,
  clearingTarget,
  practice,
  path = [],
  night = 0;
const storm = new T.Color(),
  dayColor = new T.Color(),
  nightColor = new T.Color(0x232455);
const glow = document.createElement("canvas");
glow.width = glow.height = 64;
const brush = glow.getContext("2d"),
  gradient = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
gradient.addColorStop(0, "#ffffff");
gradient.addColorStop(0.1, "#fffcc9");
gradient.addColorStop(0.24, "#ffca6d77");
gradient.addColorStop(1, "#ffae3700");
brush.fillStyle = gradient;
brush.fillRect(0, 0, 64, 64);
const lights = new Float32Array(720 * 3);
const field = new T.BufferGeometry();
field.setAttribute("position", new T.BufferAttribute(lights, 3));
const stars = new T.Points(
  field,
  new T.PointsMaterial({
    map: new T.CanvasTexture(glow),
    size: 0.78,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  }),
);
const flight = fireflyMotion(stars.material);
const village = createVillage(
  scene,
  layout,
  { tube, cone, gem, ring, glow: stars.material.map },
  part,
  colors,
  names,
);
const navigation = new T.Group();
scene.add(navigation);
const showTrail = trail(navigation, stars.material.map);
const lantern = new T.PointLight(0xffbd68, 0, 8);
scene.add(stars, lantern);
// Apply the same bend before projecting the colour and sun shadow passes.
// Terrain instances have orthogonal axes with nonuniform scale.
function bendTrees(shader) {
  shader.uniforms.treeWind = breeze;
  shader.vertexShader =
    "uniform vec4 treeWind;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
 vec3 worldTree=(instanceMatrix*vec4(transformed,1.)).xyz;
 // Plinths, rocks, roots and ground cover are below this height.
 if(worldTree.y>.8 && treeWind.z>0.) {
   float height=worldTree.y-.8;
   float wave=dot(worldTree.xz,treeWind.xy)*.36-treeWind.w*1.45;
   float bend=height*height*(.0021+.0009*sin(wave))*treeWind.z;
   vec3 offset=vec3(treeWind.x,0.,treeWind.y)*bend;
   mat3 axes=mat3(instanceMatrix);
   transformed+=transpose(axes)*offset/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
 }`,
    );
}
treeDepth.onBeforeCompile = bendTrees;
// Fade obstructing branches by clipping whole instances in the camera corridor.
matte.onBeforeCompile = (shader) => {
  bendTrees(shader);
  shader.uniforms.walker = { value: pos };
  shader.vertexShader =
    "uniform vec3 walker;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      "" +
        `#include <project_vertex>
 vec3 center=instanceMatrix[3].xyz;
 vec2 segment=cameraPosition.xz-walker.xz;
 float along=clamp(dot(center.xz-walker.xz,segment)/max(dot(segment,segment),0.01),0.0,1.0);
 if(center.y>0.8 && length(center.xz-walker.xz-along*segment)<2.7)gl_Position=vec4(2.,2.,2.,1.);
 `,
    );
  weathered(shader, leafPaint);
};
const velocity = new V();
let lift = 0;
// Shrine visuals live for the scene lifetime. Only placement and activation change.
const crystal = shrineCrystal();
const bands = shrineBands(sealEffect.marks);
scene.add(bands);
const shrines = colors.map((c, i) => {
  const stone = part(
    scene,
    crystal,
    crystalMaterial(c),
    0,
    2,
    0,
    0.52,
    1,
    0.52,
  );
  const halo = part(scene, ring, lit(c), 0, 2, 0, 1.28);
  // Brighter than paper white, so the finishing pass lets it glow.
  halo.material.color.multiplyScalar(1.7);
  const beam = part(scene, tube, beaconMaterial(c), 0, 6, 0, 0.17, 12);
  // Detached pick meshes share the batched steps' geometry and transforms.
  const steps = Array.from(
    { length: 3 },
    () => new T.Mesh(tube, stone.material),
  );
  return { stone, halo, beam, steps, p: new V(), i, done: false, order: 0 };
});
let lastTour = null;
let recordedRound = 0;
let retrySeed = null;
function rememberTour(result) {
  // Opening the menu and then leaving the valley can report the same run twice.
  if (!result || recordedRound === round) return;
  recordedRound = round;
  const previous = lastTour?.seed === result.seed ? lastTour : null;
  lastTour = result;
  $("lastTour").hidden = false;
  const comparison = $("starComparison");
  comparison.hidden = !previous;
  comparison.textContent = previous
    ? tr("同圖再戰") +
      "　" +
      tr`上次 ${previous.stars}/3 → 本次 ${result.stars}/3`
    : "";
  $("starRecap").replaceChildren(
    ...result.timings.map((error, index) => {
      const cell = document.createElement("span");
      const title = document.createElement("b");
      title.textContent = tr`第 ${(index + 1) * 2} 壇`;
      cell.append(title, starRecap(error));
      if (previous) {
        const prior = document.createElement("small");
        prior.textContent = tr`上次 ${starRecap(previous.timings[index])}`;
        cell.append(prior);
      }
      return cell;
    }),
  );
  $("replayStars").textContent =
    tr`✦ ${result.stars}/3 · 重玩 ${label(result.seed)}`;
}
const backupKey = "wild-magic.last-layout.v1";
let backup = "";
try {
  const saved = sessionStorage.getItem(backupKey);
  if (
    saved &&
    seedFrom(saved.slice(0, 6)) !== null &&
    decodeLayout(saved.slice(6))
  )
    backup = saved;
} catch {
  // The in-memory copy still works with storage disabled.
}
// Keep the previous world's restore button usable while edits in this world
// update the reload snapshot. Undoing the only edit falls back to that world.
function saveLayout() {
  const current = garden.hasEdits ? label(seed) + garden.fragment() : "";
  const snapshot = current || backup;
  try {
    if (snapshot) sessionStorage.setItem(backupKey, snapshot);
    else sessionStorage.removeItem(backupKey);
  } catch {
    // In-memory recovery across rounds remains available.
  }
  return current;
}
function reset(
  value,
  automatic = false,
  challenge = false,
  layoutHash = "",
  local = false,
) {
  if (garden.hasEdits) backup = saveLayout();
  const result = star.completed;
  // Let an invited spectator retry without creating a score or replacing
  // the last played tour in the sharing menu.
  retrySeed =
    automatic && (result || (starChallenge && star.progress.attempts === 3))
      ? seed
      : null;
  starChallenge = challenge;
  rememberTour(result);
  $("retryStars").textContent = result
    ? tr`✦ ${result.stars}/3 · 再挑戰`
    : tr("✦ 再試一次接星");
  $("retryStars").hidden =
    retrySeed === null || document.body.classList.contains("clean");
  seed = value ?? (round ? following(seed) : seed);
  R = stream(seed);
  foxRandom = stream(seed, 1);
  gardenRandom = stream(seed, 4);
  climate.reset(seed);
  mountains.reset(seed);
  scatterLights(lights, seed);
  field.attributes.position.needsUpdate = true;
  field.boundingSphere = null;
  magic = 0;
  night = 0;
  idleTime = nightTime = 0;
  time = 0;
  $("worldCode").value = label(seed);
  fox.clear();
  velocity.set(0, 0, 0);
  lift = 0;
  round++;
  if (round === 1) tourBlend = auto && !reduced.matches ? 1 : 0;
  terrainBatches.clear();
  garden.clear(seed);
  reveal.clear();
  finale.clear();
  demo = null;
  errand = null;
  votes.reset();
  star.reset(
    seed,
    starChallenge,
    lastTour?.seed === seed ? lastTour.timings : null,
  );
  combo = false;
  if (!automatic) {
    transition.clear();
    document.body.style.removeProperty("--mist");
  }
  born = -10;
  target = null;
  pos.set(0, 0, 6);
  sky = pick([0xffc89f, 0xa1def0, 0xe2b5ea, 0x94acde]);
  floor.material.color.set(pick([0x84ae61, 0x689f77, 0x98ad54]));
  const leaves = pick([
    [0x277b61, 0x539f50, 0xb6c846],
    [0xb54a36, 0xe58035, 0xffba40],
    [0xbd6192, 0xf68699, 0x577f70],
  ]);
  for (let j = 0; j < 470; j++) {
    let a = R() * tau,
      b = R() * 45 + 3,
      x = b * cos(a),
      z = b * sin(a),
      h = 2 + R() * 5;
    if (b > 39) {
      // Keep the original landscape stream aligned for existing shared seeds.
      R();
      continue;
    }
    if (b < 24 || (b < 31 && Math.abs(sin(a * 5)) < 0.46)) continue;
    if (layout.towers.some((t) => Math.hypot(x - t.p.x, z - t.p.z) < 5))
      continue;
    plant(cobble, 0x476b41, x, 0.01, z, 1.7, 0.04);
    plant(trunk, 0x633f36, x, h * 0.3, z, 0.18, h * 0.6);
    let c = pick(leaves);
    if (R() < 0.45)
      for (let k = 0; k < 3; k++)
        plant(
          fir,
          c,
          x,
          h * (0.45 + k * 0.22),
          z,
          h * (0.33 - k * 0.055),
          h * 0.63,
        );
    else
      for (let k = 0; k < 5; k++)
        plant(
          crownLeaves,
          c,
          x + sin(k * 2) * 0.84,
          h * 0.68 + R() * 1.7,
          z + cos(k * 2) * 0.84,
          1.45,
          1.65,
        );
  }
  for (let j = 0; j < 6500; j++) {
    let x = R() * 70 - 35,
      z = R() * 70 - 35,
      b = Math.hypot(x, z);
    if (
      b > 22 &&
      layout.towers.some((t) => Math.hypot(x - t.p.x, z - t.p.z) < 3.4)
    )
      continue;
    if (Math.abs(b - 14) < 1.45 || Math.abs(x) < 1.5) continue;
    plant(
      blade,
      pick([0x568442, 0x98c843, 0xbadb66]),
      x,
      0,
      z,
      1,
      0.17 + R() * 0.38,
      1,
      (R() - 0.5) * 0.18,
    );
    if (R() < 0.25) {
      const h = 0.23 + R() * 0.33,
        c = pick([0xffcc35, 0xfaf4e9, 0xff785f, 0xba8fff]);
      plant(flower, c, x, 0, z, 1, h, 1);
      // Retain the six former petal/centre rotations in the shared seed sequence.
      for (let i = 0; i < 6; i++) R();
    }
  }
  const pathRandom = stream(seed, 7);
  resetPath(pathRandom);
  const stoneTints = [0xccab88, 0xf0d4a8, 0xb5937a, 0xd7b790];
  for (let j = 0; j < 290; j++) {
    const a = pathRandom() * tau;
    const across = pathRandom() * 2 - 1;
    const radius = 14 + 1.19 * across;
    const size =
      (0.045 + 0.155 * pathRandom() ** 2) * (Math.abs(across) < 0.4 ? 1.5 : 1);
    plant(
      cobble,
      stoneTints[Math.floor(pathRandom() * stoneTints.length)],
      radius * cos(a),
      0.009,
      radius * sin(a),
      size,
      0.018 + 0.12 * size,
      size * 0.73,
    );
  }
  village.reset(stream(seed, 5));
  crown.visible = false;
  destination = null;
  for (const { i, angle, radius, rotations, order } of shrinePlan(seed)) {
    const shrine = shrines[i];
    const { stone, halo, beam } = shrine;
    const x = radius * sin(angle),
      z = -radius * cos(angle);
    for (let k = 0; k < shrine.steps.length; k++) {
      plant(
        tube,
        0x65506a,
        x,
        0.12 + k * 0.25,
        z,
        1.3 - k * 0.22,
        0.25,
        undefined,
        0,
        rotations[k],
      );
      shrine.steps[k].matrixWorld.copy(dummy.matrix);
    }
    dummy.position.set(x, 0.37, z);
    dummy.rotation.set(0, rotations[1] * tau, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bands.setMatrixAt(i, dummy.matrix);
    stone.position.set(x, 2, z);
    stone.rotation.y = 0;
    stone.material.color.set(colors[i]);
    halo.position.set(x, 2, z);
    halo.rotation.set(0, 0, 0);
    beam.position.set(x, 6, z);
    beam.visible = true;
    shrine.p.set(x, 0, z);
    shrine.done = false;
    shrine.order = order;
  }
  bands.instanceMatrix.needsUpdate = true;
  bands.boundingSphere = null;
  // Reframe behind the transition mist, unless the viewer is composing a shot.
  const frameStart =
    round === 1 ||
    (!automatic && challenge) ||
    (auto && !pointers.size && playTime >= holdView);
  if (frameStart && innerWidth < innerHeight) {
    cameraTime = 0;
    const first = remainingShrines()[0].p;
    const offset = innerWidth < 360 && reduced.matches ? 0.13 : 0.065;
    angle = Math.atan2(pos.x - first.x, pos.z - first.z) + offset;
  }
  terrainBatches.flush();
  if (layoutHash && !challenge && garden.importLayout(layoutHash, local)) {
    if (local) saveLayout();
    auto = false;
    tourBlend = 0;
    target = garden.newestSite;
    angle = Math.atan2(pos.x - target.x, pos.z - target.z);
  }
  prepareInvite();
}
const indicators = colors.map((c) => {
  const bar = document.createElement("i");
  bar.style.setProperty("--gem", "#" + c.toString(16));
  $("mission").append(bar);
  return bar;
});
let keys = {},
  down,
  pinch = 0,
  tilt = 0,
  holdView = 0;
const canvas = r.domElement,
  pointers = new Map();
reset(
  invitedSeed,
  false,
  invitation.get("challenge") === "stars" && invitedSeed !== null,
  invitedSeed === null ? "" : location.hash,
);
function cleanView(active) {
  const wasClean = document.body.classList.contains("clean");
  document.body.classList.toggle("clean", active);
  if (wasClean && !active && starChallenge && star.showing) {
    transition.clear();
    document.body.style.removeProperty("--mist");
  }
  if (active) {
    document.activeElement.blur();
    keys = {};
  }
}
$("hide").onclick = () => cleanView(true);
const photo = $("photo");
async function takePhoto(card = null) {
  const button = card ? $(card.link ? "inviteCard" : "postcard") : photo;
  if (photo.disabled || r.getContext().isContextLost()) return;
  const name =
    "wild-magic-" +
    label(seed) +
    (card ? "-postcard" : "") +
    (card?.link ? "-qr" : "") +
    (crown.visible ? "-crown" : "") +
    "-" +
    Date.now() +
    ".png";
  button.disabled = photo.disabled = true;
  try {
    if (card?.link) {
      const qr = new Image();
      qr.src = await worldQR(card.link);
      await qr.decode();
      card.qr = qr;
    }
    // Reuse the exact frozen frame until the menu closes or the viewport changes.
    const frozen = !card && $("world").open;
    const snapshot =
      (frozen && pausedPhoto) ||
      capturePhoto(r, scene, cam, card, navigation, drawFrame);
    if (frozen) pausedPhoto = snapshot;
    const blob = await snapshot;
    if (!blob) throw new Error("PNG unavailable");
    const a = document.createElement("a");
    a.download = name;
    a.href = URL.createObjectURL(blob);
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    a.click();
    button.textContent = card?.link
      ? tr("再存一張掃碼明信片")
      : card
        ? tr("再存一張明信片")
        : tr("再存一張");
  } catch {
    pausedPhoto = null;
    button.textContent = tr("存圖失敗，重試");
  } finally {
    button.disabled = photo.disabled = false;
  }
}
photo.onclick = () => takePhoto();
cleanView(new URL(location.href).searchParams.get("clean") === "1");
function gap() {
  const [a, b] = pointers.values();
  return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
}
function anchorGesture(dragged) {
  down = null;
  if (pointers.size === 1) {
    const [e] = pointers.values();
    down = { x: e.clientX, y: e.clientY, angle, tilt, dragged };
  } else if (pointers.size === 2) {
    pinch = gap();
  }
}
canvas.onpointerdown = (e) => {
  pointers.set(e.pointerId, e);
  canvas.setPointerCapture(e.pointerId);
  anchorGesture(false);
};
canvas.onpointermove = (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, e);
  if (pointers.size === 2) {
    const distance = gap();
    zoom = T.MathUtils.clamp((zoom * pinch) / distance, 5, 21);
    holdView = playTime + 6;
    pinch = distance;
  } else if (down) {
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y;
    if (!down.dragged && Math.hypot(dx, dy) < 8) return;
    down.dragged = true;
    angle = down.angle - dx * 0.008;
    tilt = T.MathUtils.clamp(down.tilt + dy * 0.004, -0.45, 0.62);
    holdView = playTime + 6;
  }
};
canvas.onwheel = (e) => {
  zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.01, 5, 21);
  holdView = playTime + 6;
};
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (pointers.delete(e.pointerId)) anchorGesture(true);
};
canvas.onpointerup = (e) => {
  if (!pointers.delete(e.pointerId)) return;
  // Continue orbiting from the remaining finger without turning its release
  // into a walk command or reusing the previous pair's pinch distance.
  if (pointers.size) return anchorGesture(true);
  if (!down) return;
  if (down.dragged) holdView = playTime + 6;
  const tap =
    !down.dragged && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8;
  down = null;
  if (!tap) return;
  if (document.body.classList.contains("clean")) {
    cleanView(false);
    return;
  }
  const ray = new T.Raycaster();
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    cam,
  );
  const selected = pickDestination(ray, floor, shrines, village.chambers);
  if (selected) {
    auto = false;
    target = selected;
  }
};
function controlKey(e) {
  // Releasing Shift before the zoom key changes "+" back to "=" on keyup.
  if (e.code === "Equal" || e.code === "NumpadAdd") return "+";
  if (e.code === "Minus" || e.code === "NumpadSubtract") return "-";
  return e.key.toLowerCase();
}
onkeydown = (e) => {
  if (
    e.isComposing ||
    document.querySelector("dialog[open]") ||
    e.defaultPrevented ||
    e.target.isContentEditable ||
    e.target.matches?.("input, textarea, select") ||
    e.altKey
  )
    return;
  const key = controlKey(e);
  if (e.ctrlKey || e.metaKey) {
    if (e.repeat || e.ctrlKey === e.metaKey) return;
    const redo =
      (key === "z" && e.shiftKey) || (key === "y" && e.ctrlKey && !e.shiftKey);
    if (
      (key === "z" || redo) &&
      changeHabitat(redo ? garden.redo : garden.undo)
    )
      e.preventDefault();
    return;
  }
  if (key === "p") {
    if (!e.repeat) takePhoto();
    return;
  }
  if (/^[1-6]$/.test(key)) {
    if (!e.repeat) manualSpell(+key - 1);
    return;
  }
  if (key === "e" && !e.repeat) {
    const next = remainingShrines()[0];
    if (next) {
      auto = false;
      target = next.p;
    }
    return;
  }
  if (key.startsWith("arrow")) e.preventDefault();
  if (key === "h" && !e.repeat) {
    cleanView(!document.body.classList.contains("clean"));
    return;
  }
  if (key === "escape") cleanView(false);
  keys[key] = true;
};
onkeyup = (e) => (keys[controlKey(e)] = false);
function cancelInput() {
  keys = {};
  down = null;
  for (const id of pointers.keys()) {
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  pointers.clear();
}
window.addEventListener("blur", cancelInput);
$("auto").onclick = () => {
  auto = !auto;
  target = null;
};
function manualSpell(i) {
  if (village.inside && village.inside.step < 2 && star.showing) return;
  auto = false;
  target = null;
  if (village.inside && village.inside.step < 2) {
    const step = village.inside.step;
    sound.effect(village.cast(i, time));
    crown.visible = village.crowned;
    if (village.inside.step > step) cast(i, false);
    return;
  }
  if (!village.inside) climate.activate(i, pos, angle);
  const bonded = fox.cast(i, pos);
  if (bonded) sound.effect("bond");
  cast(i, !bonded, true);
}
$("quest").onclick = () => {
  if (!fox.active) return;
  auto = false;
  if (fox.canBond(pos)) manualSpell(fox.element);
  else target = fox.point;
};
names.forEach((name, i) => {
  const button = document.createElement("button");
  button.textContent = name;
  // The seal stays a glyph. Readers without Han characters get its meaning below.
  const meaning = tr(name).split("\u00a0")[1];
  if (meaning) {
    const caption = document.createElement("small");
    caption.textContent = meaning;
    button.append(caption);
  }
  button.title = i + 1 + " · " + tr`${tr(name)}之術`;
  button.style.setProperty("--gem", "#" + colors[i].toString(16));
  button.onclick = () => manualSpell(i);
  $("spells").append(button);
});
function remainingShrines() {
  return shrines.filter((s) => !s.done).sort((a, b) => a.order - b.order);
}
$("next").onclick = () => reset();
function prepareInvite(tour = null) {
  const code = tour ? tour.seed : seedFrom($("worldCode").value);
  $("shareLink").hidden = true;
  $("worldQR").hidden = true;
  $("share").disabled = code === null;
  if (code === null) {
    $("shareLink").value = "";
    $("inviteCode").textContent = tr("請輸入六位數字");
    $("share").textContent = tr("請填完整代碼");
    return;
  }
  const challenge =
    starChallenge || !!tour || $("world").classList.contains("starsMenu");
  const layoutHash = !challenge && code === seed ? garden.fragment() : "";
  $("shareLink").value =
    audienceLink(location.href, code, challenge) + layoutHash;
  if (layoutHash) {
    $("share").textContent = tr("複製地景連結");
    $("inviteCode").textContent = label(code);
    $("inviteNote").textContent = canScan($("shareLink").value)
      ? tr("掃碼探訪我的地景。六位代碼只載入原始谷地。")
      : tr("地景已包含在本機連結中。六位代碼只載入原始谷地。");
    return;
  }
  $("share").textContent = challenge
    ? tr("複製挑戰連結")
    : code === seed
      ? tr("複製本輪連結")
      : tr("複製探索連結");
  $("inviteCode").textContent = label(code);
  const prompt = tour ? tr`我接到 ${tour.stars}/3 顆星，你能接幾顆？ ` : "";
  $("inviteNote").textContent =
    prompt +
    (canScan($("shareLink").value)
      ? challenge
        ? tr("掃碼加入接星挑戰，從同一張地圖出發。")
        : tr("掃碼一起探索，從同一張地圖出發。")
      : challenge
        ? tr("在遊戲輸入六位代碼，選「接星挑戰」。")
        : tr("這是本機網址，請用六位代碼分享。"));
}
$("inviteStars").onclick = () => {
  if (!lastTour) return;
  prepareInvite(lastTour);
  $("invite").open = true;
  $("invite").querySelector("summary").focus();
};
$("world").querySelector(".weatherIntro").before(languagePicker());
$("weather").onclick = () => openWorld(false);
$("challengeMenu").onclick = () => openWorld(true);
function worldTitle() {
  return $("world").classList.contains("starsMenu") ? tr("接星挑戰") : tr("氣候圖鑑");
}
function openWorld(stars) {
  pausedPhoto = null;
  resetFiles();
  const restore = $("restoreGarden");
  restore.hidden = !backup || backup === label(seed) + garden.fragment();
  if (!restore.hidden) {
    const sites = decodeLayout(backup.slice(6));
    restore.textContent =
      tr`↶ 找回地景 ${backup.slice(0, 6)}` +
      " · " +
      tr`${sites.length} 片地景` +
      " · " +
      layoutTitles(sites) +
      " · " +
      tr("從頭探索");
  }
  photo.textContent = tr("儲存畫面");
  $("world").classList.toggle("starsMenu", stars);
  // The first submit button is also the default for Enter on the code field.
  if (stars) $("exploreWorld").before($("joinStars"));
  else $("joinStars").before($("exploreWorld"));
  $("worldHeading").textContent = worldTitle();
  // Free exploration stays on this map after the sixth shrine.
  rememberTour(star.completed);
  $("worldCode").value = label(seed);
  $("invite").open = false;
  prepareInvite();
  $("weatherList").replaceChildren(
    ...climate.entries().map((text) => {
      const entry = document.createElement("div");
      entry.textContent = text;
      return entry;
    }),
  );
  sound.pause(true);
  $("world").showModal();
  $("world").scrollTop = 0;
}
$("invite").ontoggle = async () => {
  const open = $("invite").open;
  $("worldHeading").textContent = open ? tr("夢幻谷地") : worldTitle();
  $("invite").querySelector("span").textContent = open
    ? tr("世界代碼")
    : tr("分享給觀眾");
  $("world").scrollTop = 0;
  if (!open) return prepareInvite();
  const link = $("shareLink").value;
  if (!canScan(link)) return;
  try {
    const image = await worldQR(link);
    if (link !== $("shareLink").value) return;
    $("worldQR").src = image;
    $("worldQR").hidden = false;
  } catch {
    $("inviteNote").textContent = tr("無法顯示 QR Code，請使用代碼或連結。");
  }
};
$("world").onclose = () => {
  pausedPhoto = null;
  sound.pause(false);
};
const worldCode = $("worldCode");
$("invite").querySelector("summary").onclick = (event) => {
  if (!$("invite").open && !worldCode.reportValidity()) event.preventDefault();
};
worldCode.onfocus = () => worldCode.select();
worldCode.onpaste = (event) => {
  const text = event.clipboardData?.getData("text/plain").trim();
  if (!/^[0-9０-９]{6}$/.test(text)) return;
  event.preventDefault();
  worldCode.value = text.normalize("NFKC");
  prepareInvite();
};
worldCode.oncompositionend = worldCode.oninput = (e) => {
  if (e.isComposing || !/[０-９]/.test(worldCode.value)) return prepareInvite();
  const cursor = worldCode.selectionStart;
  worldCode.value = worldCode.value.replace(/[０-９]/g, (digit) =>
    String.fromCharCode(digit.charCodeAt(0) - 0xfee0),
  );
  worldCode.setSelectionRange(cursor, cursor);
  prepareInvite();
};
$("loadWorld").onsubmit = (e) => {
  e.preventDefault();
  const value = seedFrom(worldCode.value);
  if (value === null) return;
  replay(value, e.submitter === $("joinStars"));
};
$("retryStars").onclick = () => {
  if (retrySeed !== null) replay(retrySeed, true);
};
$("replayStars").onclick = () => {
  if (lastTour) replay(lastTour.seed, true);
};
window.addEventListener("hashchange", (event) => {
  if (
    invitedSeed === null ||
    invitation.get("challenge") === "stars" ||
    recovery.open
  )
    return;
  const hash = new URL(event.newURL).hash;
  if (hash !== location.hash) return;
  // Validate before discarding edits. Back to a bare seed restores the original valley.
  if (
    !decodeLayout(hash) &&
    (hash || !decodeLayout(new URL(event.oldURL).hash))
  )
    return;
  cancelInput();
  for (const dialog of document.querySelectorAll("dialog[open]"))
    dialog.close();
  replay(invitedSeed, false, hash);
});
const resetFiles = gardenFiles(
  $,
  () => ({ world: label(seed), layout: garden.fragment() }),
  (code, hash, local) => replay(code, false, hash, local),
);
$("restoreGarden").onclick = () => {
  if (backup)
    replay(seedFrom(backup.slice(0, 6)), false, backup.slice(6), true);
};
function replay(value, challenge = false, layoutHash = "", local = false) {
  cameraTime = 0;
  tourBlend = reduced.matches ? 0 : 1;
  holdView = 0;
  auto = true;
  angle = 0.26;
  zoom = 9;
  tilt = 0;
  keys = {};
  hero.rotation.y = 0;
  reset(value, false, challenge, layoutHash, local);
  $("world").close();
}
$("share").onclick = async () => {
  const field = $("shareLink");
  const link = field.value;
  try {
    await navigator.clipboard.writeText(link);
    if (field.value !== link) return;
    $("share").textContent = tr("已複製");
  } catch {
    if (field.value !== link) return;
    field.hidden = false;
    field.select();
    $("share").textContent = tr("請複製下方網址");
  }
};
const radar = $("radar"),
  ctx = radar.getContext("2d");
let radarChoice = null;
radar.onclick = (e) => {
  const rect = radar.getBoundingClientRect();
  // radarTarget resolves ties in favour of the last marker drawn.
  const sites = garden.markers.map((m) => m.point);
  for (const site of [...shrines, ...layout.towers]) sites.push(site.p);
  const fixed = sites.slice();
  if (fox.active) sites.push(fox.point);
  const casting = garden.castingWindow(time, pos);
  if (casting && !casting.inside) sites.push(casting.center);
  const selected = radarTarget(
    ((e.clientX - rect.left) * 120) / rect.width,
    ((e.clientY - rect.top) * 120) / rect.height,
    angle,
    sites,
  );
  const previous = radarChoice;
  radarChoice = null;
  if (!selected) return;
  const alternate = radarAlternate(selected, fixed, garden.markers.length);
  const repeat =
    alternate &&
    previous &&
    previous.point === target &&
    playTime < previous.until &&
    Math.hypot(e.clientX - previous.x, e.clientY - previous.y) < 10;
  target = repeat && target === selected ? alternate : selected;
  if (alternate)
    radarChoice = {
      point: target,
      x: e.clientX,
      y: e.clientY,
      until: playTime + 3,
    };
  auto = false;
};
$("tower").onclick = () => {
  const sites = village.chambers.filter(
    (c) => c.step < 2 && c !== village.inside,
  );
  const nearest = sites.sort(
    (a, b) =>
      a.tower.p.distanceToSquared(pos) - b.tower.p.distanceToSquared(pos),
  )[0];
  auto = false;
  target = nearest?.tower.p ?? new V();
};
let previewTower;
function changeHabitat(action) {
  if (garden.castingWindow(time, pos) || !action(time)) return false;
  saveLayout();
  auto = false;
  target = null;
  if ($("book").open) $("book").close();
  return true;
}
$("undoHabitat").onclick = () => changeHabitat(garden.undo);
$("redoHabitat").onclick = () => changeHabitat(garden.redo);
$("hint").onclick = () => {
  $("bookHeading").textContent = tr("魔法圖鑑") + " · " + garden.scenery.label;
  const find = $("findClearing");
  const spot = garden.clearing(pos, shrines);
  find.hidden =
    (!spot && !garden.full) ||
    !!garden.castingWindow(time, pos) ||
    (auto && starChallenge);
  find.disabled = !spot;
  const expand = $("expandGarden");
  const destination = garden.full ? garden.clearing(pos, shrines, true) : spot;
  expand.hidden = find.hidden || !destination || !garden.needsSpace(pos);
  expand.textContent = garden.full
    ? tr`找空地 · 新建將取代${garden.spareTitle}`
    : tr("找空地 · 探索新組合");
  expand.onclick = () => {
    if (!destination) return;
    auto = false;
    target = clearingTarget = destination;
    practice = null;
    $("book").close();
  };
  find.textContent = spot
    ? tr("找空地 · 保留原景") +
      " ↗ " +
      Math.ceil(routeDistance(pos, layout.route(pos, spot))) +
      " m"
    : tr`地景已滿 · 空地新建將取代${garden.spareTitle}`;
  if (!expand.hidden && garden.full) find.hidden = true;
  find.onclick = spot
    ? () => {
        auto = false;
        target = clearingTarget = spot;
        practice = garden.practiceRecipe(pos);
        $("book").close();
      }
    : null;
  const undoTitle = garden.undoTitle;
  $("undoHabitat").hidden = !undoTitle || !!garden.castingWindow(time, pos);
  $("undoHabitat").textContent = tr`↶ 撤回「${undoTitle}」`;
  const redoTitle = garden.redoTitle;
  $("redoHabitat").hidden = !redoTitle || !!garden.castingWindow(time, pos);
  $("redoHabitat").textContent = tr`↷ 重做「${redoTitle}」`;
  const guide = towerGuide(previewTower ?? village.inside);
  $("towerGuide").textContent = guide;
  $("towerGuide").hidden = !guide;
  $("towerMap").open = false;
  $("towerMap").querySelector("summary").textContent = village.crowned
    ? tr("十塔全亮 · 本輪已獲得十星冠")
    : village.night
      ? tr("選擇星塔 · 點亮十座獲得十星冠")
      : tr("選擇星塔 · 解開三座召喚星夜");
  $("towerRoutes").replaceChildren(
    ...towerRoutes(pos, village.chambers, layout.route).map(
      ({ title, progress, goal, distance, resume }) => {
        const visit = document.createElement("button");
        if (resume) visit.classList.add("resume");
        const here = goal === village.inside?.tower.p;
        visit.disabled = !goal || here;
        const action = !goal
          ? tr("已全亮")
          : here
            ? tr("目前位置")
            : "↗ " + Math.ceil(distance) + " m";
        visit.textContent =
          title + (resume ? "" : "　" + progress) + "　" + action;
        visit.onclick = () => {
          auto = false;
          target = goal;
          $("book").close();
        };
        return visit;
      },
    ),
  );
  const stamps = [];
  let nearestSite = null;
  $("entries").replaceChildren(
    ...garden.entries(names).map((text, id) => {
      const el = document.createElement("div");
      const sites = garden.sites(id, pos, (from, to) =>
        routeDistance(from, layout.route(from, to)),
      );
      const opener = garden.opener(id, time);
      if (
        !sites.length &&
        opener &&
        !village.inside &&
        !fox.active &&
        !star.showing &&
        !(auto && starChallenge)
      ) {
        const start = document.createElement("button");
        start.textContent = text + " · " + tr("起手");
        start.setAttribute("aria-label", text + " · " + tr`施放「${tr(opener)}」`);
        start.onclick = () => {
          $("book").close();
          manualSpell(names.indexOf(opener));
        };
        el.append(start);
        return el;
      }
      if (!sites.length || sites[0].numbered) el.textContent = text;
      for (const { point, distance, numbered, visiting, visited } of sites) {
        if (visiting && visited) stamps.push({ id });
        if (
          visiting &&
          !visited &&
          (!nearestSite || distance < nearestSite.distance)
        )
          nearestSite = { point, distance };
        const title = numbered ? garden.titleAt(point) : text;
        if (distance <= 0.35) {
          const here = document.createElement("p");
          here.textContent = title + " · " + tr("目前位置");
          el.append(here);
          continue;
        }
        const visit = document.createElement("button");
        visit.textContent =
          (visited ? "✓ " : "") +
          title +
          " ↗ " +
          tr("前往") +
          (numbered ? " · " + tr`約 ${Math.ceil(distance)} m` : "");
        visit.onclick = () => {
          auto = false;
          target = point;
          $("book").close();
        };
        el.append(visit);
      }
      return el;
    }),
  );
  const postcard = $("postcard");
  const showcase = garden.missingScenery === -1;
  postcard.hidden =
    !showcase && (!!nearestSite || !stamps.length || garden.hasEdits);
  postcard.textContent = showcase
    ? tr("✦ 六景同堂 · 存下明信片")
    : tr`✦ 探訪完成 · 存下 ${stamps.length} 站明信片`;
  const card = {
    showcase,
    world: label(seed),
    count: stamps.length,
    names: layoutTitles(showcase ? decodeLayout(garden.fragment()) : stamps),
  };
  postcard.onclick = () => takePhoto(card);
  const inviteCard = $("inviteCard");
  inviteCard.hidden = postcard.hidden || !canScan(location.href);
  inviteCard.textContent = tr("另存可掃碼探訪的明信片");
  inviteCard.onclick = () =>
    takePhoto({
      ...card,
      link: audienceLink(location.href, seed) + garden.fragment(),
    });
  const visitNext = $("visitNext");
  visitNext.hidden = !nearestSite;
  visitNext.onclick = null;
  if (nearestSite) {
    const { point, distance } = nearestSite;
    visitNext.textContent =
      tr`下一站 · ${garden.titleAt(point)}` + " ↗ " + Math.ceil(distance) + " m";
    visitNext.onclick = () => {
      auto = false;
      target = point;
      $("book").close();
    };
  }
  sound.pause(true);
  $("book").showModal();
  $("book").scrollTop = 0;
};
let revealBlend = 0,
  finaleBlend = 0;
// Nobody touching the controls means viewers are watching. Quiet the panels
// they cannot use, and restore them on the first sign of a player.
let lastInput = performance.now();
for (const type of ["pointermove", "pointerdown", "keydown", "focusin"])
  window.addEventListener(
    type,
    () => {
      lastInput = performance.now();
      document.body.classList.remove("watching");
    },
    { capture: true, passive: true },
  );
function endOpening() {
  $("opening").hidden = true;
  document.body.classList.remove("opening");
}
if (auto && !starChallenge && !document.body.classList.contains("clean")) {
  openingAge = 0;
  $("opening").hidden = false;
  document.body.classList.add("opening");
  // Input still reaches the game, so an eager player never waits for the title.
  for (const type of ["pointerdown", "keydown"])
    window.addEventListener(type, endOpening, { capture: true, once: true });
}
const pollButtons = [0, 1, 2].map((i) => {
  const button = document.createElement("button");
  const bar = document.createElement("i"),
    text = document.createElement("span"),
    count = document.createElement("b");
  button.append(bar, text, count);
  button.onclick = () => votes.add(i);
  $("pollOptions").append(button);
  return { button, bar, text, count };
});
function chatStatus(state) {
  $("audienceNote").textContent = {
    connecting: tr("正在連線到聊天室…"),
    online: tr("已連上聊天室，觀眾可以留言 1、2、3。"),
    offline: tr("聊天室斷線，正在重試。仍可點選項計票。"),
  }[state];
}
function endPoll() {
  polling = false;
  errand = null;
  stopChat?.();
  stopChat = null;
  votes.reset();
  $("poll").hidden = true;
  $("startPoll").textContent = tr("開始投票");
}
$("startPoll").onclick = () => {
  if (polling) {
    endPoll();
    $("audienceNote").textContent = tr("投票已結束。");
    return;
  }
  const typed = $("channel").value.trim();
  const channel = channelName(typed);
  if (typed && !channel) {
    $("audienceNote").textContent = tr("請確認 Twitch 頻道名稱或網址。");
    return;
  }
  if (starChallenge) {
    $("audienceNote").textContent = tr("請先結束接星挑戰，再開始投票。");
    return;
  }
  polling = true;
  $("startPoll").textContent = tr("結束投票");
  if (channel)
    stopChat = twitchChat(
      channel,
      ({ user, text }) => votes.vote(user, text),
      chatStatus,
    );
  $("world").close();
};
function pollOptions(turn) {
  return ballot(garden.missingKinds, turn).map((id) => ({
    id,
    title: recipes[id][1],
  }));
}
function updatePoll(dt) {
  if (!polling) return;
  // Finish a tower or an invited challenge before asking viewers again.
  const busy = starChallenge || (village.inside && village.inside.step < 2);
  if (!busy && !errand) {
    const winner = votes.tick(dt, pollOptions);
    if (winner) {
      const spot = garden.clearing(pos, shrines, true);
      errand = { ...winner, spot, resume: auto, step: 0, at: 0, age: 0 };
      auto = false;
      demo = null;
      target = clearingTarget = spot;
    }
  }
  if (errand) {
    errand.age += dt;
    const { spot, id } = errand;
    if (errand.step === 0) {
      if (spot && target !== spot) {
        // The host took over the walk. Respect it and ask again.
        errand = null;
        votes.done();
      } else if (!spot || pos.distanceTo(spot) <= 0.4 || errand.age > 20) {
        manualSpell(names.indexOf(recipes[id][0]));
        errand.step = 1;
        errand.at = errand.age + 1.3;
      }
    } else if (errand.step === 1 && errand.age >= errand.at) {
      manualSpell(id);
      errand.step = 2;
      errand.at = errand.age + 3.2;
    } else if (errand.step === 2 && errand.age >= errand.at) {
      auto = errand.resume;
      errand = null;
      votes.done();
    }
  }
  const { phase, options, counts } = votes;
  const complete = !garden.missingKinds.length;
  $("poll").hidden = !!busy || (phase === "rest" && !complete);
  $("poll").classList.toggle("voting", phase === "vote");
  hudText(
    "pollTitle",
    phase === "act"
      ? tr`觀眾選了 ${tr(errand?.title ?? "")}`
      : phase === "vote"
        ? options.length === 1
          ? tr("最後一片！一起施法")
          : tr("下一片風景？")
        : tr("✦ 觀眾完成六景同堂"),
  );
  hudText(
    "pollNote",
    phase === "vote"
      ? (stopChat
          ? tr`聊天室留言 ${list(options.map((_, i) => i + 1))}`
          : tr("點選項計票")) +
          " · " +
          tr`${Math.ceil(votes.left)} 秒`
      : phase === "rest"
        ? tr("點「新一輪」再種一座谷地")
        : "",
  );
  $("pollTime").style.setProperty("--left", votes.fraction);
  const most = Math.max(1, ...counts);
  pollButtons.forEach(({ button, bar, text, count }, i) => {
    const option = options[i];
    button.hidden = phase !== "vote" || !option;
    if (button.hidden) return;
    bar.style.setProperty("--share", counts[i] / most);
    const name = i + 1 + "　" + tr(option.title);
    if (text.textContent !== name) text.textContent = name;
    if (count.textContent !== String(counts[i])) count.textContent = counts[i];
  });
}
const spellButtons = Array.from($("spells").children);
function hudText(id, value) {
  const node = $(id);
  if (node.textContent !== value) node.textContent = value;
}
let lastShadow = -1;
let cachedShadows = false;
let shadowRevision = -1;
let prev = performance.now();
const recovery = $("recovery");
let recoveryTimer;
recovery.oncancel = (event) => event.preventDefault();
$("reloadWorld").onclick = () => {
  const url = new URL(location.href);
  url.searchParams.set("seed", label(seed));
  url.hash = starChallenge ? "" : garden.fragment();
  if (starChallenge) url.searchParams.set("challenge", "stars");
  else url.searchParams.delete("challenge");
  if (document.body.classList.contains("clean"))
    url.searchParams.set("clean", "1");
  else url.searchParams.delete("clean");
  location.replace(url.href);
};
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  cancelInput();
  sound.pause(true);
  recovery.showModal();
  recoveryTimer = setTimeout(() => {
    $("reloadWorld").hidden = false;
  }, 12000);
});
canvas.addEventListener("webglcontextrestored", () => {
  clearTimeout(recoveryTimer);
  $("reloadWorld").hidden = true;
  r.shadowMap.needsUpdate = true;
  // A menu may keep the animation loop paused after the context returns.
  drawFrame();
  recovery.close();
  sound.pause(!!document.querySelector("dialog[open]"));
  prev = performance.now();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancelInput();
  else prev = performance.now();
});
r.setAnimationLoop((now) => {
  if (document.hidden || recovery.open) return;
  const frameMs = now - prev;
  const dt = T.MathUtils.clamp(frameMs / 1000, 0, 0.08);
  prev = now;
  if ($("book").open || $("world").open || $("jukebox").open) return;
  resolution.frame(frameMs);
  time += dt;
  if (!$("retryStars").hidden && (time >= 8 || !auto || fox.active))
    $("retryStars").hidden = true;
  celebration = finale.update(time, angle, reduced.matches, (i) =>
    sound.effect("firework", i, (((i * 5) % 9) - 4) / 5),
  );
  // Borrow the dusk of a solved valley so the finale lights can glow.
  night = T.MathUtils.damp(
    night,
    village.night ? 1 : celebration.dusk * 0.8,
    2,
    dt,
  );
  const conditions = climate.update(dt, pos, village.inside);
  if (reduced.matches) breeze.value.set(0, 0, 0, 0);
  else breeze.value.copy(climate.wind);
  const rain = conditions.index === 0 ? conditions.intensity : 0;
  scene.fog.density = 0.0165 + 0.007 * conditions.intensity;
  scene.background.lerp(
    dayColor
      .set(sky)
      .lerp(storm.set(conditions.color), conditions.intensity * 0.6)
      .lerp(nightColor, night),
    dt * 2,
  );
  floor.material.roughness = 1 - 0.64 * rain;
  sun.intensity = (2.4 - night * 1.83) * (1 - rain * 0.54);
  sun.color.set(0xffdec0).lerp(nightColor, night * 0.75);
  stars.visible = night > 0.03;
  flight.value = reduced.matches ? 0 : time;
  lantern.position.copy(pos);
  lantern.position.y += 2.7;
  const show = reveal.update(time, reduced.matches);
  lantern.intensity = night * 18 + show.flash * 60;
  lantern.color
    .copy(lanternColor)
    .lerp(flashColor.copy(show.color), Math.min(1, show.flash * 1.4));
  stars.material.opacity = night;
  const left = remainingShrines();
  if (!pointers.size) {
    const turn = Number(!!keys.arrowleft) - Number(!!keys.arrowright);
    const pitch = Number(!!keys.arrowup) - Number(!!keys.arrowdown);
    const pull = Number(!!keys["-"]) - Number(!!(keys["+"] || keys["="]));
    if (turn || pitch || pull) {
      angle += turn * dt * 1.8;
      tilt = T.MathUtils.clamp(tilt + pitch * dt * 0.75, -0.45, 0.62);
      zoom = T.MathUtils.clamp(zoom + pull * dt * 8, 5, 21);
      holdView = playTime + 6;
    }
  }

  let dir = new V(+!!keys.d - !!keys.a, 0, +!!keys.s - !!keys.w);
  if (dir.length()) {
    auto = false;
    target = null;
    dir.applyAxisAngle(new V(0, 1, 0), angle);
  }
  const fade = transition.step(
    dt,
    // Keep the valley viewers are building until the host starts another.
    !left.length && auto && !polling,
    star.showing,
    reduced.matches,
  );
  if (fade.opacity > 0)
    document.body.style.setProperty("--mist", String(fade.opacity));
  else if (document.body.style.getPropertyValue("--mist"))
    document.body.style.removeProperty("--mist");
  if (fade.swap) return reset(undefined, true);
  updatePoll(dt);
  if (auto) target = left[0]?.p ?? null;
  if (target === fox.point && !fox.active) target = null;
  if (destination !== target) {
    destination = target;
    path = target ? layout.route(pos, target) : [];
  }
  if (target) {
    if (
      path.length > 1 &&
      Math.hypot(path[0].x - pos.x, path[0].z - pos.z) < 0.12
    )
      path.shift();
    dir.subVectors(path[0], pos).setY(0);
  }
  if (target === fox.point && path.length === 1)
    dir.setLength(Math.max(0, dir.length() - 2.1));
  // Give viewers time to read the two spells before the tour walks on.
  if (demo && auto) dir.set(0, 0, 0);
  const surface = garden.surface(pos);
  const speed =
    (auto ? 3 : fox.friend ? 8 : 6) *
    (surface === 1 ? 1.65 : surface === 3 ? 1.4 : 1);
  if (dir.length() > 0.09) {
    const diff = Math.atan2(dir.x, dir.z) - hero.rotation.y;
    hero.rotation.y +=
      Math.atan2(sin(diff), cos(diff)) * (1 - Math.exp(-dt * 14));
    const speedLimit = target
      ? Math.min(speed, dir.length() / Math.max(dt, 0.001))
      : speed;
    dir.normalize().multiplyScalar(speedLimit);
  } else dir.set(0, 0, 0);
  if (surface === 1 && !target) velocity.lerp(dir, 1 - Math.exp(-dt * 4));
  else velocity.copy(dir);
  const oldX = pos.x,
    oldZ = pos.z;
  const steps = Math.max(1, Math.ceil((velocity.length() * dt) / 0.22));
  for (let i = 0; i < steps; i++) {
    pos
      .addScaledVector(velocity, dt / steps)
      .setY(0)
      .clampLength(0, 33);
    layout.collide(pos);
  }
  lift = T.MathUtils.damp(lift, surface === 3 ? 1.9 : 0, 5, dt);
  pos.y = lift + 0.012;
  const actualSpeed =
    Math.hypot(pos.x - oldX, pos.z - oldZ) / Math.max(dt, 0.001);
  const foot = pose(
    dt,
    time,
    actualSpeed,
    time - born,
    colors[magic],
    lift > 0.1 || surface === 1,
  );

  for (const s of shrines) {
    s.stone.rotation.y = time;
    s.halo.rotation.y = time * 0.72;
    s.stone.position.y = 2 + 0.23 * sin(time * 2 + s.i);
    if (!s.done && Math.hypot(pos.x - s.p.x, pos.z - s.p.z) < 1.9) {
      s.done = true;
      star.begin(shrines.filter((item) => item.done).length, time);
      fox.start(pos, time, foxRandom);
      s.beam.visible = false;
      s.stone.material.color.set(0xffffff);
      if (auto) climate.activate(s.i, pos, angle, true);
      // A shrine on a habitat route still lights up, but must not prime
      // a recipe that overwrites the destination on the visitor's first tap.
      cast(
        s.i,
        !(target && target === clearingTarget) && !garden.titleAt(target),
      );
      s.halo.rotation.x = PI / 2;
      // Leave the even shrines, which carry a star cue, uncluttered.
      if (auto && !starChallenge && remainingShrines().length % 2)
        demo = { shrine: s, at: time + 1.3, end: time + 3.4 };
    }
  }
  if (demo && (!auto || time >= demo.end)) demo = null;
  if (demo?.shrine && time >= demo.at) {
    const { p, i } = demo.shrine;
    demo.shrine = null;
    const shown = garden.demonstrate(i, p, time, names, gardenRandom);
    if (shown) {
      cast(shown.id, false);
      reveal.start(shown, p, time);
      sound.effect("habitat");
    } else demo = null;
  }
  const quest = fox.update(pos, time, dt);
  const questButton = $("quest");
  if (questButton.hidden !== !quest) questButton.hidden = !quest;
  if (questButton.disabled !== !fox.active) questButton.disabled = !fox.active;
  if (
    target === fox.point &&
    fox.active &&
    !pointers.size &&
    playTime >= holdView &&
    !reduced.matches
  ) {
    const yaw = Math.atan2(pos.x - fox.point.x, pos.z - fox.point.z);
    const delta = yaw + 1.08 - angle;
    if (Math.hypot(pos.x - fox.point.x, pos.z - fox.point.z) > 1)
      angle += Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-dt * 6));
  }
  // Let the viewer override the follow camera without interrupting the tour.
  if (
    auto &&
    !demo &&
    target &&
    playTime >= holdView &&
    !pointers.size &&
    !reduced.matches
  ) {
    const yaw = Math.atan2(pos.x - target.x, pos.z - target.z);
    const turn = yaw - angle + 0.23 * sin(cameraTime * 0.32);
    angle += T.MathUtils.clamp(
      Math.atan2(sin(turn), cos(turn)),
      -0.84 * dt,
      0.84 * dt,
    );
  }
  const dx = fox.point.x - pos.x,
    dz = fox.point.z - pos.z;
  const right = dx * cos(angle) - dz * sin(angle);
  if (fox.active && !fox.canBond(pos)) {
    const [arrow, direction] = bearingTo(pos, fox.point, angle);
    hudText("quest", arrow + " " + quest);
    const label = tr`${quest}，星狐在${tr(direction)}`;
    if (questButton.getAttribute("aria-label") !== label)
      questButton.setAttribute("aria-label", label);
  } else {
    hudText("quest", quest);
    if (questButton.hasAttribute("aria-label"))
      questButton.removeAttribute("aria-label");
  }
  const age = time - born;
  const casting = garden.castingWindow(time, pos);
  sealEffect.update(age, reduced.matches, casting);
  if (age < 0.32) jewel.getWorldPosition(origin);
  const t = Math.max(0, age - 0.26);
  sparks.count = t < 2.5 ? 144 : 95;
  if (t >= 2.5 && !ambientColors) {
    sparkColor.set(0xffef85);
    for (let j = 0; j < sparks.count; j++) sparks.setColorAt(j, sparkColor);
    sparks.instanceColor.needsUpdate = true;
    ambientColors = true;
  }
  const m = dummy;
  m.rotation.set(0, 0, 0);
  for (let j = 0; j < sparks.count; j++) {
    let a = j * 2.4 + t * (magic + 1),
      u = j / 144,
      b = t * (1 + u * 2);
    if (t < 2.5) {
      const trait = sparkTraits[j];
      a += trait.turn;
      b *= trait.speed;
      let h = [
        6 * t - 3 * t * t,
        9 * t - 5 * t * t,
        0.3,
        5 - t * 2,
        u * 3,
        t * 2,
      ][magic];
      if (combo) {
        b = t * 4 * trait.speed;
        h = 2 + sin(a * 3) * 1.4;
      } else if (magic === 3) b = 5 * u * Math.min(1, t * 2);
      m.position.set(
        origin.x + b * cos(a),
        Math.max(
          0.1,
          h +
            (u + trait.rise) * Math.min(1, 3 * t) +
            origin.y * Math.exp(-t * 2),
        ),
        origin.z + b * sin(a),
      );
      m.scale
        .set(0.09, 0.09 + (magic % 2) * 0.12, 0.09)
        .multiplyScalar(trait.size * (1 - t / 2.5) * Math.min(1, t * 6));
    } else {
      m.scale.setScalar(0.034);
      m.position.set(
        17 * sin(j * 74 + time * 0.04),
        1.6 + sin(time + j),
        17 * cos(j * 32 + time * 0.03),
      );
    }
    m.updateMatrix();
    sparks.setMatrixAt(j, m.matrix);
  }
  sparks.instanceMatrix.needsUpdate = true;
  const clean = document.body.classList.contains("clean");
  showTrail(
    pos,
    !clean && !auto && target && target !== fox.point ? path : null,
    time,
    reduced.matches,
    cam,
  );
  if (!clean)
    drawRadar(
      ctx,
      angle,
      pos,
      path,
      target,
      shrines,
      colors,
      village.chambers,
      fox,
      casting && !casting.inside ? casting.center : null,
      garden.markers,
    );
  const watching =
    now - lastInput > (celebration.dusk > 0.2 ? 2500 : 7000) &&
    (celebration.dusk > 0.2 || (auto && !fox.friend));
  if (document.body.classList.contains("watching") !== watching)
    document.body.classList.toggle("watching", watching);
  const touring = auto && !reduced.matches;
  if (touring && playTime >= holdView && !pointers.size)
    tilt = T.MathUtils.damp(tilt, 0, 2, dt);
  // Blend the automatic dolly and height together when control changes hands.
  tourBlend = reduced.matches
    ? 0
    : T.MathUtils.damp(tourBlend, Number(auto), 6, dt);
  openingAge += dt * (openingAge < 4.6 && !auto ? 6 : 1);
  const opening = reduced.matches ? 0 : openingShot(openingAge);
  if (!$("opening").hidden && openingAge >= 4.6) endOpening();
  // A viewer composing a shot keeps their framing during the reveal.
  revealBlend = T.MathUtils.damp(
    revealBlend,
    playTime < holdView || pointers.size ? 0 : show.shot,
    8,
    dt,
  );
  finaleBlend = T.MathUtils.damp(
    finaleBlend,
    playTime < holdView || pointers.size ? 0 : celebration.shot,
    6,
    dt,
  );
  const span =
    (1 + 0.2 * revealBlend + 1.75 * opening + 1.25 * finaleBlend) *
    zoom *
    T.MathUtils.lerp(1, 0.9 + 0.065 * cos(cameraTime * 0.36), tourBlend);
  const rise =
    span *
      T.MathUtils.lerp(0.66, 0.54 + 0.08 * sin(cameraTime * 0.24), tourBlend) -
    1.25;
  // Orbit around the focus instead of changing apparent zoom with pitch.
  const pitch = T.MathUtils.clamp(Math.atan2(rise, span) + tilt, 0.05, 1.12);
  const radius = Math.hypot(span, rise);
  // Swing around the subject without changing the player's movement axes.
  const bearing = angle + 0.38 * revealBlend - 0.95 * opening;
  const distance = radius * cos(pitch);
  cam.position.set(
    pos.x + distance * sin(bearing),
    lift + 1.25 + radius * sin(pitch),
    pos.z + distance * cos(bearing),
  );
  const focus =
    target === fox.point
      ? Math.max(
          0,
          1 - Math.hypot(pos.x - fox.point.x, pos.z - fox.point.z) / 7,
        ) * 0.68
      : 0;
  cam.lookAt(
    pos.x + (fox.point.x - pos.x) * focus,
    1.25 + lift + 2.6 * opening + 6.5 * finaleBlend,
    pos.z + (fox.point.z - pos.z) * focus,
  );
  climate.cullPrecipitation(cam);
  star.update(time);
  const showing = star.showing;
  hudText("tower", village.update(pos, cam.position, time, showing));
  hudText("weather", village.inside ? tr("氣候圖鑑 · 戶外施法") : climate.text);
  const solving = village.inside && village.inside.step < 2;
  const waitingForStar = !!solving && showing;
  if ($("tower").disabled !== !!solving) $("tower").disabled = !!solving;
  const completed = shrines.filter((s) => s.done).length;
  const challengeRoute = auto && starChallenge;
  $("mission").classList.toggle("challengeRoute", challengeRoute);
  shrines.forEach((s, i) => {
    const classes = indicators[i].classList;
    classes.toggle("lit", challengeRoute ? i < completed : s.done);
    if (i % 2)
      classes.toggle("caught", challengeRoute && star.caught((i - 1) / 2));
  });
  const action =
    completed === 6
      ? auto
        ? tr("星河重生")
        : tr("六壇全亮")
      : combo && t < 2.5
        ? tr("虹光共鳴")
        : surface === 1
          ? tr("冰面滑行")
          : surface === 3
            ? tr("浮空飛行")
            : auto && left.length
              ? tr`前往${tr(names[left[0].i])}壇`
              : tr`${tr(names[magic])}之術`;
  let statusText = tr`第 ${round} 輪 · 祭壇 ${completed}/6` + " · " + action;
  if (!auto && target && target !== fox.point) {
    const label = routeLabel(
      pos,
      path,
      shrines,
      village.chambers,
      names,
      target === clearingTarget ? tr("施法空地") : garden.titleAt(target),
    );
    if (label) statusText = tr`第 ${round} 輪` + " · " + label;
  }
  const bondSpell = !solving && fox.canBond(pos) ? fox.element : -1;
  const readyToPractice =
    practice &&
    target === clearingTarget &&
    !casting &&
    !showing &&
    !solving &&
    bondSpell < 0 &&
    pos.distanceTo(target) <= 0.35;
  for (const [i, button] of spellButtons.entries()) {
    if (button.disabled !== waitingForStar) button.disabled = waitingForStar;
    button.classList.toggle("bond", i === bondSpell);
    const followUp =
      casting?.inside &&
      casting.next === i &&
      !solving &&
      !showing &&
      i !== bondSpell;
    button.classList.toggle("followUp", !!followUp);
    if (followUp) {
      const arc = reduced.matches ? 100 : Math.ceil(casting.fraction * 100);
      if (button.style.getPropertyValue("--arc") !== arc + "%")
        button.style.setProperty("--arc", arc + "%");
    }
    const pressed = i === magic && age < 2.5;
    if (button.getAttribute("aria-pressed") !== String(pressed))
      button.setAttribute("aria-pressed", String(pressed));
  }
  hudText(
    "auto",
    tr(
      auto ? "Ⅱ 接手探索" : completed === 6 ? "▷ 巡遊下一輪" : "▷ 自動巡遊",
    ),
  );
  if (challengeRoute) {
    const { stars, attempts, active } = star.progress;
    const nextShrine = 2 * (attempts + 1);
    statusText = active
      ? tr`接星挑戰 · 第 ${attempts} 顆 · 已接 ${stars}`
      : nextShrine <= 6
        ? tr`✦ ${stars}/3 · 第 ${nextShrine} 壇接星`
        : tr("接星挑戰") +
          ` · ${stars}/3 · ` +
          tr(stars === 3 ? "全接！" : "巡禮結束");
  }
  hudText("status", waitingForStar ? tr("接星後開始解謎") : statusText);
  if ($("hint").hidden !== showing) $("hint").hidden = showing;
  const hint = garden.update(time, pos, names, reduced.matches, cam);
  const back =
    casting && !casting.inside && !solving
      ? bearingTo(pos, casting.center, angle)
      : null;
  previewTower =
    !auto && target && !solving && !casting && !showing
      ? village.chambers.find((c) => c.step < 2 && c.tower.p === target)
      : null;
  const clearingHint =
    !auto &&
    !casting &&
    garden.suggestingDiscovery &&
    !fox.active &&
    (target && target === clearingTarget && pos.distanceTo(target) > 0.35
      ? tr("前往空地 · 抵達後再施法")
      : garden.needsSpace(pos)
        ? garden.scenery.label + " · " + tr("點圖鑑找空地")
        : "");
  const message = solving
    ? village.clue(time)
    : back
      ? back[0] + " " + hint
      : auto && starChallenge && completed < 2
        ? tr("接星挑戰 · 星入金框時點一下")
        : (!casting &&
            radarChoice &&
            radarChoice.point === target &&
            playTime < radarChoice.until &&
            tr("再點小地圖同一處切換目的地")) ||
          towerPreview(previewTower) ||
          (readyToPractice &&
            tr(practice.title) + " · " + tr`先施放「${tr(practice.first)}」`) ||
          (!casting && village.victory(time)) ||
          clearingHint ||
          hint;
  const firstSpell = readyToPractice
    ? practice.first
    : message === hint &&
        !showing &&
        !solving &&
        bondSpell < 0 &&
        (!fox.active || garden.inviting(time))
      ? garden.suggestedSpell
      : null;
  for (const [i, button] of spellButtons.entries())
    button.classList.toggle("opener", names[i] === firstSpell);
  if ($("hint").textContent !== message) {
    const guide = !!(solving || previewTower);
    $("hint").classList.toggle("guide", guide);
    $("hint").textContent = message;
    $("hint").setAttribute(
      "aria-label",
      (back ? tr`施法點在${tr(back[1])}` + comma : "") +
        message +
        comma +
        tr(guide ? "查看解謎說明" : "開啟魔法圖鑑"),
    );
  }
  const inside = village.inside;
  const beat = solving && !waitingForStar ? phase(inside, time) : -1;
  const cue = inside
    ? beat < 0
      ? ""
      : inside.kind === 1
        ? "echo" + inside.clues[beat]
        : inside.kind === 3
          ? "clock"
          : ""
    : fox.active
      ? "fox"
      : "";
  sound.update({
    foot,
    rain,
    gust: climate.wind.z,
    windSide: climate.wind.x * cos(angle) - climate.wind.y * sin(angle),
    night,
    inside,
    speed: actualSpeed,
    surface,
    height: lift,
    cue,
    foxTime: time,
    trackFox: !auto && !star.showing && !fox.canBond(pos),
    pan: right / Math.max(1, Math.hypot(dx, dz)),
  });
  // Resume the camera sway from its held phase without skipping ahead.
  if (playTime >= holdView && !pointers.size) cameraTime += dt;
  playTime += dt;
  idleTime = actualSpeed > 0.2 || age < 2 ? 0 : idleTime + dt;
  nightTime = village.night ? nightTime + dt : 0;
  score(
    soundtrack({
      inside,
      chasing: fox.active && target === fox.point,
      night: village.night,
      nightAge: nightTime,
      idle: idleTime,
      auto,
      time: playTime,
    }),
  );
  mountains.update(cam, playTime, night);
  terrainBatches.updateCanopy(cam.position, resolution.low);
  terrainBatches.updateMeadow(cam.position, resolution.low, meadowVariants);
  // At sustained low FPS, the ground shader still follows the mage's feet.
  // Exclude the moving silhouette before caching the stationary shadows.
  const switched = cachedShadows !== resolution.low;
  if (switched) {
    cachedShadows = resolution.low;
    for (const mesh of movingCasters) mesh.castShadow = !cachedShadows;
  }
  if (
    !r.shadowMap.autoUpdate &&
    (switched ||
      shadowRevision !== village.shadowRevision ||
      (!cachedShadows && (time < lastShadow || time - lastShadow >= 1 / 30)))
  ) {
    r.shadowMap.needsUpdate = true;
    shadowRevision = village.shadowRevision;
    lastShadow = time;
  }
  drawFrame();
});
