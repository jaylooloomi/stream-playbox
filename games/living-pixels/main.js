import { t, localizeTour } from "./locale.js";
import { createWeather } from "./weather.js";
import { qualityMonitor } from "./quality.js";
import { unlock } from "./collection.js";
import { shootingStar } from "./star.js";
import { setLabel } from "./hud.js";
import { mapLink, readGrove } from "./share.js";
import { setupGuide } from "./guide.js";
import { bindMusic } from "./music.js";
import { createNeighbors } from "./neighbors.js";
import { workshop } from "./workshop.js";
import { makeMoths } from "./moths.js";
import { bindAudio } from "./sound.js";
import { createRiver, lightHarbor, quay, harborPasses } from "./harbor.js";
import { bridge, bridges, sites, waypoint, tourOrder, navigationHint, nearestLamp } from "./routes.js";
import { landmarks, makeRescue } from "./rescue.js";
import * as T from "three";
import { blooms, createFestival, encore } from "./festival.js";
localizeTour();
const $ = (id) => document.getElementById(id);
const recovery = $("recover");
// Restore levels before creating either audio graph. Playback still needs a gesture.
for (const id of ["musicLevel", "waterLevel", "fxLevel"]) {
  const control = $(id);
  const key = "glyph-harbor.mix.v1." + id;
  try {
    const value = localStorage.getItem(key);
    if (value !== null && /^\d+$/.test(value) && Number(value) <= Number(control.max))
      control.value = value;
  } catch {}
  control.addEventListener("change", () => {
    try {
      localStorage.setItem(key, control.value);
    } catch {}
  });
}
const music = bindMusic(recovery);
const audio = bindAudio($("sound"), recovery, $("fxLevel"));
// Only the full-screen glyph quad reaches the canvas. The 3D scene keeps
// its own depth attachment. The quad writes opaque alpha to every pixel.
const r = new T.WebGLRenderer({ depth: false, alpha: true }),
  scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 150);
document.body.append(r.domElement);
scene.background = new T.Color(0x0b1326);
const sun = new T.DirectionalLight(0xffedcd, 1.65);
sun.position.set(6, 12, 5);
scene.add(sun, new T.HemisphereLight(0xc1dbff, 0x987da0, 0.81));
const cube = new T.BoxGeometry(),
  leaf = new T.IcosahedronGeometry(1, 0),
  round = new T.CylinderGeometry(0.75, 1, 1, 12);
function mesh(parent, x, y, z, w, h, d, color, geo = cube, lit = true) {
  const obj = new T.Mesh(
    geo,
    lit
      ? new T.MeshLambertMaterial({ color })
      : new T.MeshBasicMaterial({ color }),
  );
  obj.position.set(x, y, z);
  obj.scale.set(w, h, d);
  obj.castShadow = lit;
  obj.receiveShadow = lit;
  parent.add(obj);
  return obj;
}
import { makeRandom, nextSeed } from "./night.js";
const params = new URLSearchParams(location.search);
let reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
try {
  const stored = localStorage.getItem("glyph-harbor.motion.v1");
  if (stored !== null) reduceMotion = stored === "reduced";
} catch {}
function updateMotion() {
  $("motion").textContent = reduceMotion ? t("減少動態：開", "Reduced motion on", "動きを減らす・オン", "동작 줄이기 켬") : t("減少動態：關", "Reduced motion off", "動きを減らす・オフ", "동작 줄이기 끔");
  $("motion").setAttribute("aria-pressed", String(reduceMotion));
}
updateMotion();
$("motion").onclick = () => {
  reduceMotion = !reduceMotion;
  try {
    localStorage.setItem(
      "glyph-harbor.motion.v1",
      reduceMotion ? "reduced" : "normal",
    );
  } catch {}
  updateMotion();
};
let quality = params.get("mode") || "auto";
let lite = quality === "lite";
let autoTier = 0, sampleQuality = qualityMonitor();
function adaptQuality(dt, newNight = false) {
  if (quality !== "auto") return;
  const nextTier = sampleQuality(dt, newNight);
  if (nextTier === autoTier) return;
  autoTier = nextTier;
  lite = autoTier > 0;
  resize();
}
function updateQuality() {
  $("quality").textContent =
    quality === "auto" ? t("自動畫質", "Auto quality", "自動画質", "자동 화질") : lite ? t("流暢", "Smooth", "軽量", "저사양") : t("精緻", "Detailed", "高画質", "고화질");
  $("quality").title = lite ? t("流暢模式", "Smooth", "軽量", "저사양") : t("精緻模式", "Detailed", "高画質", "고화질");
}
$("quality").onclick = () => {
  quality = quality === "auto" ? "lite" : quality === "lite" ? "full" : "auto";
  lite = quality === "lite";
  autoTier = 0;
  sampleQuality = qualityMonitor();
  resize();
};

let seed = /^\d{1,10}$/.test(params.get("seed"))
  ? Number(params.get("seed")) >>> 0
  : Math.floor(Math.random() * 4294967296);
let rand = makeRandom(seed);
document.body.classList.toggle("clean", params.get("clean") === "1");
const currentMap = () => mapLink(location.href, seed, studio.plan, trees);
const copyLabel = t("複製地圖", "Copy map", "地図をコピー", "지도 복사");
const manualCopy = document.createElement("label");
manualCopy.id = "manualCopy";
manualCopy.textContent = t("請手動複製連結", "Copy this link manually", "リンクを手動でコピー", "링크를 직접 복사하세요");
const linkField = document.createElement("input");
linkField.readOnly = true;
linkField.type = "text";
linkField.onclick = () => linkField.select();
manualCopy.append(linkField);
let copyRequest = 0;
let copyFeedback;
function resetCopyFeedback() {
  if (copyFeedback) {
    clearTimeout(copyFeedback.timer);
    copyFeedback.button.textContent = copyLabel;
    copyFeedback = null;
  }
  manualCopy.remove();
}
async function copyMap(button, url) {
  const request = ++copyRequest;
  resetCopyFeedback();
  try {
    await navigator.clipboard.writeText(url);
    if (request !== copyRequest) return;
    button.textContent = t("連結已複製", "Copied", "コピー済み", "복사 완료");
    copyFeedback = { button, timer: setTimeout(resetCopyFeedback, 1800) };
  } catch {
    if (request !== copyRequest || !guide.open) return;
    linkField.value = url;
    if (button === $("share")) button.parentElement.after(manualCopy);
    else button.after(manualCopy);
    linkField.focus();
    linkField.select();
    manualCopy.scrollIntoView({ block: "nearest" });
  }
}
$("share").onclick = () => copyMap($("share"), currentMap());
const recent = $("recentNights");
recent.querySelector("summary").textContent = t("最近五夜", "Last five nights", "最近の五夜", "최근 다섯 밤");
recent.querySelector("small").textContent = t(
  "點夜景另開分頁從頭玩。關閉本頁後紀錄會消失。",
  "Open a night in a new tab to restart it. History lasts until you leave this page.",
  "別タブで最初から遊べます。このページを離れると履歴は消えます。",
  "새 탭에서 처음부터 시작해요. 이 페이지를 떠나면 기록이 사라져요.",
);
function nightTitle() {
  return t("第 " + night + " 夜", "N" + night, night + "夜", night + "일") + " ・ " + weather.name;
}
function rememberNight() {
  const list = recent.querySelector("ol");
  const row = document.createElement("li");
  const replay = document.createElement("a");
  replay.href = currentMap();
  replay.target = "_blank";
  replay.rel = "noopener noreferrer";
  const kind = trees.at(-1)?.userData.kind ?? seed % 3;
  replay.textContent = nightTitle() + " · " + blooms[kind].event + " ↗";
  const copy = document.createElement("button");
  copy.textContent = copyLabel;
  copy.setAttribute("aria-label", copyLabel + " " + nightTitle());
  copy.onclick = () => copyMap(copy, replay.href);
  row.append(replay, copy);
  list.prepend(row);
  if (list.children.length > 5) list.lastElementChild.remove();
  recent.hidden = false;
}
const V = T.Vector3,
  pick = (a) => a[Math.floor(rand() * a.length)];
const arch = new T.CircleGeometry(0.5, 16, 0, Math.PI);
const hero = new T.Group(),
  body = new T.Group();
scene.add(hero);
hero.scale.setScalar(1.32);
// Keep a contact shadow even when the low-cost renderer skips shadow maps.
const contact = new T.Mesh(
  new T.PlaneGeometry(1.6, 1.24),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 offset;
      void main(){
        offset = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 offset;
      void main(){
        float fade = 1. - smoothstep(.04, 1., dot(offset, offset));
        gl_FragColor = vec4(.002, .001, .008, fade * .84);
      }`,
  }),
);
contact.rotation.x = -Math.PI / 2;
contact.position.y = 0.035;
hero.add(contact);
hero.add(body);
const coat = mesh(body, 0, 0.88, 0, 0.43, 0.88, 0.38, 0xfff2cd, round);
coat.material.emissive.set(0x735038);
mesh(body, 0, 1.48, 0, 0.32, 0.34, 0.32, 0x372134, leaf);
mesh(body, 0, 1.75, 0, 0.64, 0.09, 0.64, 0xffcd5a, round).material.emissive.set(0xad610d);
mesh(body, 0, 1.88, 0, 0.38, 0.24, 0.38, 0xf99337, round);
mesh(body, 0, 1.3, 0, 0.38, 0.16, 0.38, 0xf72a42, round).material.emissive.set(0x961027);
// Keep the hat ribbon, belt and coat edging in a single draw.
const bands = [
  [1.84, 0.37, 0.37, 0.085, 0x282344],
  [0.91, 0.393, 0.35, 0.115, 0x17465b],
  [0.59, 0.426, 0.379, 0.045, 0xe79b32],
  [0.49, 0.44, 0.39, 0.095, 0x17465b],
];
const trim = new T.InstancedMesh(
  new T.CylinderGeometry(1, 1, 1, 12),
  new T.MeshLambertMaterial(),
  bands.length,
);
bands.forEach(([y, x, z, height, color], i) => {
  trim.setMatrixAt(i, new T.Matrix4().makeScale(x, height, z).setPosition(0, y, 0));
  trim.setColorAt(i, new T.Color(color));
});
body.add(trim);
const lantern = new T.Group();
body.add(lantern);
lantern.position.set(0.62, 1.07, 0.27);
mesh(lantern, 0, -0.24, 0, 0.185, 0.33, 0.185, 0xffdf71, round, false);
for (const y of [-0.43, -0.05])
  mesh(lantern, 0, y, 0, 0.21, 0.07, 0.21, 0x67311b, round);
mesh(body, 0.44, 1.12, 0.12, 0.23, 0.48, 0.22, 0xdda567, round).rotation.z =
  0.97;
const arm = mesh(body, -0.39, 0.97, 0, 0.2, 0.54, 0.23, 0xdda567, round);
const scarf = mesh(body, 0, 1.22, -0.63, 0.26, 0.1, 0.72, 0xde2321);
for (const sign of [-1, 1])
  mesh(
    body,
    0.113 * sign,
    1.49,
    0.294,
    0.055,
    0.092,
    0.055,
    0xffed8a,
    leaf,
    false,
  );
let stride = 0;
const legs = [-1, 1].map((sign) => {
  const hip = new T.Group();
  hip.position.set(0.155 * sign, 0.54, 0);
  mesh(hip, 0, -0.24, 0, 0.17, 0.5, 0.2, 0x53435b);
  mesh(hip, 0, -0.46, 0.06, 0.2, 0.14, 0.32, 0x392730);
  hero.add(hip);
  return hip;
});
const river = createRiver(scene, r);
const atmosphere = createWeather(scene);
const lighting = lightHarbor(scene, r, sun, lantern);
const world = new T.Group();
// District materials, streets and bulbs survive a night change. Only their
// transforms and colors vary. Keep each batch at its largest required size.
const districts = new Map();
const bulbs = [];
for (const side of [-1, 1]) {
  const road = mesh(scene, 0, -0.5, side * 9, 72, 1, 14, 0x566078);
  road.castShadow = false;
  quay(road.material);
}
const plantHistory = [];
scene.add(world);
let hush = 0;
let nightStarted = 0, reveal = false, manualLens = false;
// Dim enough to look unlit, bright enough to find.
const unlitGlass = 0x2f9fa3;
const flameTime = 0.36;
let lights = [],
  tour = [],
  trees = [],
  night = 0,
  weather,
  clock = 0,
  win = 0,
  auto = true,
  near = false,
  frameFinale = false,
  goal = null;
const keys = new Set(),
  pos = hero.position;
const festival = createFestival(scene);
const moths = makeMoths(scene);
let ending = 0;
const journalKey = "glyph-harbor.events.v1";
let seen = 0;
let encoreUnlocked = false;
try {
  seen = Number(localStorage.getItem(journalKey)) & 7;
} catch {}
blooms.forEach((b, i) => $("seed").add(new Option(b.name, i)));
function updateJournal() {
  const choices = document.createElement("div");
  choices.id = "journalChoices";
  let count = 0;
  blooms.forEach((b, i) => {
    const unlocked = !!(seen & (1 << i));
    if (unlocked) count++;
    const button = document.createElement("button");
    button.disabled = !unlocked;
    button.textContent = (unlocked ? "◆ " : "◇ ") + b.event;
    const action = document.createElement("span");
    action.textContent = unlocked ? t("▶ 重演", "▶ Replay", "▶ 再演", "▶ 다시 보기") : t("種", "Plant ", "植える・", "심기 · ") + b.name;
    button.append(action);
    button.onclick = () => playMemory(i, button);
    choices.append(button);
  });
  $("journal").replaceChildren(t("夜景冊　", "Album · ", "夜景帳　", "야경첩 · ") + count + "/3", choices);
  if (count === blooms.length) {
    const bonus = document.createElement("button");
    bonus.id = "encore";
    bonus.textContent = "✦ " + encore.name + " ▶";
    bonus.onclick = () => playMemory(encore.id, bonus);
    $("journal").append(bonus);
  }
}
updateJournal();
function foliage(add, x, z, color, canopy) {
  add(x, 1, z, 0.18, 2, 0.18, 0x764936, round);
  for (let i = 0; i < 7; i++)
    add(x + (canopy() * 1.6 - 0.8), 2 + canopy() * 1.4,
      z + (canopy() * 1.6 - 0.8), 1, 1, 1, color, leaf);
}
function tree(x, z, kind) {
  const g = new T.Group();
  world.add(g);
  g.position.set(x, 0, z);
  g.userData = { kind, born: clock };
  const canopy = makeRandom(seed ^ (Math.round(x * 100) << 16) ^ Math.round(z * 100));
  foliage((...args) => mesh(g, ...args), 0, 0, blooms[kind].color, canopy);
  return g;
}
const climates = [
  { name: t("楓火", "Maple", "紅葉", "단풍"), colors: [0xe55d36, 0xf89b37, 0xbf3844], sky: 0xffcb98 },
  { name: t("霜雪", "Snow", "雪", "눈"), colors: [0x78beca, 0xbbe3fa, 0x59939d], sky: 0xaadfff },
  { name: t("花雨", "Petals", "桜", "꽃비"), colors: [0xff98ba, 0xef658c, 0xffcbb2], sky: 0xffc3de },
  { name: t("流螢", "Glow", "蛍", "반딧불"), colors: [0x19836f, 0x56af83, 0x35909d], sky: 0x92deff },
];
// Keep moving lights and player-grown trees independent of the static scenery.
function staticScenery() {
  // Record transforms directly. Only the final batches need meshes and materials.
  const groups = new Map();
  function box(x, y, z, w, h, d, color, geometry = cube, lit = true) {
    // Bound large batches to districts so the camera and reflection can
    // reject the unseen half of the waterfront, especially during close-ups.
    const district = Math.floor((x + 40) / 20);
    const key = (geometry.id * 2 + Number(lit)) * 16 + district;
    if (!groups.has(key)) groups.set(key, { geometry, lit, items: [] });
    const item = { x, y, z, w, h, d, color, rotation: { z: 0 } };
    groups.get(key).items.push(item);
    return item;
  }
  function build() {
    const matrix = new T.Matrix4(), scale = new V(), tint = new T.Color();
    for (const [key, { geometry, lit, items }] of groups) {
      let batch = districts.get(key);
      if (!batch || batch.instanceMatrix.count < items.length) {
        const material = batch?.material ??
          (lit ? new T.MeshLambertMaterial() : new T.MeshBasicMaterial());
        batch?.dispose();
        batch = new T.InstancedMesh(geometry, material, T.MathUtils.ceilPowerOfTwo(items.length));
        districts.set(key, batch);
      }
      batch.count = items.length;
      items.forEach(({ x, y, z, w, h, d, color, rotation }, i) => {
        matrix.makeRotationZ(rotation.z).scale(scale.set(w, h, d)).setPosition(x, y, z);
        batch.setMatrixAt(i, matrix);
        batch.setColorAt(i, tint.set(color));
      });
      batch.instanceMatrix.needsUpdate = true;
      batch.instanceColor.needsUpdate = true;
      batch.boundingSphere = null;
      batch.castShadow = batch.receiveShadow = lit;
      world.add(batch);
    }
  }
  return { box, build };
}
const star = shootingStar(scene, $("shootingStar"), audio);
const rescue = makeRescue(scene, mesh, leaf, round);
const chart = $("chart");
const neighbors = createNeighbors(scene);
neighbors.reset(seed);
const studio = workshop(scene, audio, neighbors, () =>
  rescue.following ? t("先送貓回家", "Escort first", "先に猫を送る", "귀가 먼저") : win ? t("即將換夜", "Night ending", "夜明け間近", "곧 다음 밤") : "",
);
let resumeTour = false;
$("studio").onclick = () => {
  $("mix").hidden = true;
  resumeTour = auto;
  keys.clear();
  toggle(false);
  chart.hidden = true;
  studio.open(pos);
  resize();
};
$("done").onclick = () => {
  studio.close();
  toggle(resumeTour);
  resize();
};
$("visit").onclick = () => {
  const target = studio.destination();
  if (!target) return;
  studio.close();
  toggle(false);
  goal = new V(target.x, 0, target.z);
  resize();
};
$("quest").onclick = () => {
  $("mix").hidden = true;
  if (chart.hidden) toggle(false);
  chart.hidden = !chart.hidden;
};
sites.forEach((site) => {
  const b = document.createElement("button");
  b.textContent = site.name;
  b.onclick = () => {
    toggle(false);
    goal = new V(site.x, 0, site.z);
    chart.hidden = true;
  };
  chart.append(b);
});
// Only reveal the destination once the player has solved the first clue.
function markCatHome() {
  const home = rescue.following ? rescue.target() : null;
  sites.forEach((site, i) => {
    const stop = chart.children[i];
    const visited = rescue.hasVisited(i);
    stop.classList.toggle("cat-visited", visited);
    stop.classList.toggle("cat-home", site === home);
    const description = [
      site === home && t("小橘的家", "Cat’s home", "猫の家", "고양이 집"),
      visited && t("曾送達", "Visited home", "送迎済み", "귀가 완료"),
    ].filter(Boolean);
    if (description.length) stop.setAttribute("aria-description", description.join(" · "));
    else stop.removeAttribute("aria-description");
  });
}
function reset() {
  if (night) {
    rememberNight();
    seed = nextSeed(seed, win ? ending : undefined);
    adaptQuality(0, true);
  }
  for (const planted of trees) planted.traverse(o => o.material?.dispose());
  world.clear();
  encoreUnlocked = false;
  plantHistory.length = 0;
  $("undoPlant").hidden = true;
  trees = [];
  lights = [];

  win = 0;
  goal = null;
  rand = makeRandom(seed);
  night++;
  nightStarted = clock;
  manualLens = false;
  atmosphere.reset(seed, clock);
  rescue.reset(seed);
  markCatHome();
  star.reset(seed, clock);
  neighbors.reset(seed);
  chart.hidden = true;
  weather = climates[seed & 3];
  sun.color.set(weather.sky);
  pos.set(-4, 0, -4);
  const { box, build } = staticScenery();
  for (const side of [-1, 1]) {
    for (let x = -22; x <= 22; x += 4) {
      if (side > 0) {
        // Cargo piers, mooring lamps and skiffs along the south bank.
        for (let i = 0; i < 16; i++)
          box(
            x - 1.875 + i * 0.25,
            0.015,
            12,
            0.235,
            0.05,
            8,
            pick([0x70494a, 0x825949, 0x925b48]),
          );
        for (const dx of [-1.8, 1.8]) {
          box(x + dx, 0.38, 15.8, 0.19, 1.45, 0.19, 0x473036, round);
          box(x + dx, 1.2, 15.8, 0.21, 0.36, 0.21, 0xffc466, round, false);
        }
        if (rand() < 0.55) {
          for (let i = 0; i < 4; i++) {
            const a = x + (i % 2),
              b = 10 + Math.floor(i / 2);
            box(a, 0.52, b, 0.95, 0.95, 0.95, 0xa96637);
            for (const dx of [-0.31, 0.31])
              box(a + dx, 0.54, b, 0.07, 1, 0.97, 0x3a2a35);
          }
        } else {
          for (let i = 0; i < 7; i++) {
            const w = 1.6 - 0.12 * (i - 3) ** 2;
            box(x, 0.07, 16.5 + i * 0.58, w, 0.5, 0.6, 0x9c5940);
            box(x, 0.32, 16.5 + i * 0.58, w * 0.75, 0.06, 0.58, 0x442a31);
          }
          box(x, 0.93, 18.3, 0.09, 1.7, 0.09, 0xffc573);
          box(x + 0.38, 1.4, 18.3, 0.72, 0.47, 0.1, 0xe05436);
        }
        continue;
      }
      const h = 3 + rand() * 4,
        z = side * 12;
      box(
        x,
        h / 2,
        z,
        3.95,
        h,
        5,
        pick([0x68536a, 0x45607a, 0x874753, 0x427578]),
      );
      for (let j = 0; j < 5; j++)
        box(x, h + j * 0.34, z, 4.1, 0.38, 5.8 - j, 0x263752);
      box(x + 1, h + 1.5, z, 0.6, 3, 0.65, 0x4e475b);
      for (let y = 1.4; y < h - 0.4; y += 2)
        for (const a of [-1, 1]) {
          const c = rand() < 0.8 ? 0xffbd62 : 0x406685;
          box(x + a, y - 0.18, -9.47, 1, 1.08, 0.1, c, cube, false);
          box(x + a, y + 0.35, -9.47, 1, 1, 0.1, c, arch, false);
          box(x + a, y - 0.76, -9.35, 1.24, 0.12, 0.35, 0x93684c);
          box(x + a, y, side * 9.38, 0.09, 1.5, 0.1, 0x34293e);
          box(x + a, y + 0.22, side * 9.38, 1, 0.09, 0.1, 0x34293e);
        }
      if (rand() < 0.68) foliage(box, x, side * 8.4, pick(weather.colors), rand);
    }
    for (let x = -35; x <= 35; x++)
      if (Math.abs(x) % 14 > 2 && Math.abs(x) % 14 < 12) {
        box(x, 0.42, side * 2, 0.12, 0.84, 0.12, 0x997254);
        box(x, 0.8, side * 2, 1, 0.09, 0.1, 0xc39b76);
      }
    for (let i = -1; i <= 1; i++) {
      // Flank the bridge mouth. A lamp on its axis hides whoever is crossing.
      // The first lamp goes on the far side, clear of the starting position
      // but close enough to show on a 320 px wide phone.
      const roll = rand() * 3 - 1.5;
      const shift = side < 0 && i === 0 ? 0.2 * Math.abs(roll) - 0.3 : roll;
      const x = i * 14 + shift + (shift < 0 && !(side < 0 && i === 0) ? -3.05 : 3.05),
        // Leave room to walk past in front without the hat covering the light.
        z = side < 0 ? -5.4 - rand() * 0.6 : 3 + rand() * 1.7;
      box(x, 1, z, 0.11, 2, 0.11, 0x543547);
      const bulb = bulbs[lights.length] ??=
        mesh(scene, x, 2, z, 0.44, 0.78, 0.44, unlitGlass, round, false);
      bulb.position.set(x, 2, z);
      bulb.material.color.set(unlitGlass);
      box(x, 2.45, z, 0.5, 0.16, 0.5, 0x413444, round);
      lights.push({ x, z, bulb, on: false, caught: false });
    }
  }
  tour = tourOrder(seed, lights);
  landmarks(box, round, leaf);
  for (const x of bridges) {
    for (const side of [-1.94, 1.94])
      box(x + side, 0.05, 0, 0.17, 0.24, 4.3, 0xe0ac70);
    for (let i = -8; i <= 8; i++)
      box(x, -0.09, i * 0.25, 4, 0.2, 0.235, (i + 8) % 4 < 2 ? 0x74483f : 0xb88a68);
  }
  build();
}
reset();
for (const { x, z, kind } of readGrove(params.get("grove"))) {
  const guestTree = tree(x, z, kind);
  guestTree.userData.shared = true;
  trees.push(guestTree);
}
function toggle(v) {
  auto = v;
  if (v) chart.hidden = true;
  goal = null;
  $("auto").textContent = v ? t("自由探索", "Explore", "自由散策", "탐험") : t("自動巡遊", "Tour", "自動散策", "자동 산책");
}
toggle(true);
$("auto").onclick = () => toggle(!auto);
const guide = setupGuide(
  () => ({ lights, pos, trees }),
  (x, z) => {
    toggle(false);
    chart.hidden = true;
    goal = new V(x, 0, z);
  },
  () => toggle(true),
);
guide.addEventListener("close", () => {
  copyRequest++;
  resetCopyFeedback();
  last = 0;
});
$("next").onclick = () => {
  guide.close();
  reset();
};
function setCloseView(value) {
  near = value;
  $("zoom").textContent = near ? t("回到遠景", "Wide", "縮小", "축소") : t("放大字元", "Zoom", "拡大", "확대");
  resize();
}
let restoreClose = false;
$("zoom").onclick = () => {
  frameFinale = restoreClose = false;
  manualLens = true;
  setCloseView(!near);
};
let previewUntil = 0;
$("seed").onchange = () => {
  previewUntil = clock + 3;
};
function nearbyTree() {
  let nearest, distance = 1.3;
  for (const tree of trees) {
    const d = tree.position.distanceTo(pos);
    if (d < distance) {
      distance = d;
      nearest = tree;
    }
  }
  return nearest;
}
function detachTree(old) {
  world.remove(old);
  old.traverse((o) => o.material?.dispose());
  trees.splice(trees.indexOf(old), 1);
}
$("undoPlant").onclick = () => {
  if (win || !plantHistory.length) return;
  const { added, previous } = plantHistory.pop();
  if (added) detachTree(trees.at(-1));
  if (previous) {
    const { index, x, z, kind, shared } = previous;
    const restored = tree(x, z, kind);
    restored.userData.shared = shared;
    trees.splice(index, 0, restored);
  }
  previewUntil = 0;
  $("undoPlant").hidden = !plantHistory.length;
  $("mapTab").click();
  if ($("undoPlant").hidden) $("mapTab").focus();
};
$("build").onclick = () => {
  if (win || Math.abs(pos.z) < 2.5) return;
  previewUntil = 0;
  const old = nearbyTree();
  const kind = Number($("seed").value);
  if (!old && trees.length >= 25) return;
  // Edits append the new tree. Keep only the displaced tree's data, never its GPU resources.
  const added = old?.userData.kind !== kind;
  plantHistory.push({
    added,
    previous: old && {
      index: trees.indexOf(old), x: old.position.x, z: old.position.z,
      kind: old.userData.kind, shared: old.userData.shared,
    },
  });
  if (plantHistory.length > 25) plantHistory.shift();
  $("undoPlant").hidden = false;
  $("undoPlant").textContent = t("↶ 復原樹木變更", "↶ Undo tree edit", "↶ 木の変更を戻す", "↶ 나무 변경 취소");
  if (old) {
    detachTree(old);
    if (!added) {
      audio.play("remove");
      return;
    }
  }
  if (trees.length < 25) {
    const spot = old?.position ?? pos;
    trees.push(tree(spot.x, spot.z, kind));
    audio.play("plant");
  }
};
onkeydown = (e) => {
  if (recovery.open || guide.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape" && !studio.active) {
    $("mix").hidden = true;
    chart.hidden = true;
    document.body.classList.remove("clean");
    return;
  }
  if (!studio.active && e.key.toLowerCase() === "m" && !e.repeat) {
    document.body.classList.remove("clean");
    $("mapOpen").click();
    return;
  }
  if (e.target.tagName === "INPUT" && !(e.target.type === "range" && e.key.toLowerCase() === "h")) return;
  if (e.target.id === "track") return;
  if (studio.active) {
    if (e.key === "Escape") $("done").click();
    return;
  }
  if (e.key.toLowerCase() === "f" && !e.repeat) star.catchStar();
  if (e.key.toLowerCase() === "h" && !e.repeat) {
    $("mix").hidden = true;
    chart.hidden = true;
    document.body.classList.toggle("clean");
  }
  if (e.target.tagName === "SELECT" && e.key.startsWith("Arrow")) return;
  if (/^(w|a|s|d|arrow(up|down|left|right))$/i.test(e.key)) {
    // Reveal navigation on tour handoff, but respect H during manual walking.
    if (auto) document.body.classList.remove("clean");
    toggle(false);
    keys.add(e.key.toLowerCase());
  }
};
onkeyup = (e) => keys.delete(e.key.toLowerCase());
onblur = () => keys.clear();
const ray = new T.Raycaster();
const lampScreen = new V();
let lampContact = null;
function nearbyTouchLamp(e) {
  if (e.pointerType !== "touch" || e.type !== "pointerdown") return;
  let closest, distance = 24;
  for (const lamp of lights) {
    if (lamp.on) continue;
    lamp.bulb.getWorldPosition(lampScreen).project(cam);
    if (Math.max(Math.abs(lampScreen.x), Math.abs(lampScreen.y), Math.abs(lampScreen.z)) > 1) continue;
    const dx = (1 + lampScreen.x) * innerWidth / 2 - e.clientX;
    const dy = (1 - lampScreen.y) * innerHeight / 2 - e.clientY;
    const d = Math.hypot(dx, dy);
    if (d <= distance) {
      closest = lamp;
      distance = d;
    }
  }
  return closest;
}
function point(e) {
  toggle(false);
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    cam,
  );
  if (studio.active) {
    studio.point(ray);
    return;
  }
  const lamp = lights.find((l) => ray.intersectObject(l.bulb).length) ?? nearbyTouchLamp(e);
  if (lamp) {
    goal = new V(lamp.x, 0, lamp.z);
    if (e.type === "pointerdown" && e.pointerType === "touch")
      lampContact = { id: e.pointerId, x: e.clientX, y: e.clientY };
    return;
  }
  goal = ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0)), new V());
}
let dismissing = false;
r.domElement.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  lampContact = null;
  dismissing = document.body.classList.contains("clean") || !$("mix").hidden;
  if (dismissing) {
    document.body.classList.remove("clean");
    $("mix").hidden = true;
    return;
  }
  r.domElement.setPointerCapture(e.pointerId);
  point(e);
};
r.domElement.onpointermove = (e) => {
  // Touch pointers get implicit capture even when their down event was ignored.
  if (!e.isPrimary || !(e.buttons & 1)) return;
  if (lampContact?.id === e.pointerId) {
    // Ignore small finger movements during a tap, then hand control to dragging.
    if (Math.hypot(e.clientX - lampContact.x, e.clientY - lampContact.y) < 8) return;
    lampContact = null;
  }
  if (r.domElement.hasPointerCapture(e.pointerId) && !studio.active && !dismissing) point(e);
};
r.domElement.onlostpointercapture = (e) => {
  if (lampContact?.id === e.pointerId) lampContact = null;
};
const tourGoal = new V(), walkDirection = new V(), nextPosition = new V();
const walkMin = new V(-34, 0, -7), walkMax = new V(34, 0, 7);
const unlit = lamp => !lamp.on;
const down = (a, b) => Number(keys.has(a) || keys.has(b));
// Stop beside a lamp, slightly towards the camera, on the side that leads to
// the following stop. The traveller never walks back through a lit lamp.
function lampStop(lamp) {
  const lit = lights.filter(l => l.on).length;
  if (lamp.stop?.lit === lit) return lamp.stop;
  const next = tour.slice(tour.indexOf(lamp) + 1).find(unlit);
  const target = next && lampStop(next);
  const stop = new V(0, 0, lamp.z < 0 ? Math.min(-2.25, lamp.z + 0.45) : lamp.z + 0.45);
  const home = Math.sign(bridge(lamp.x) - lamp.x);
  const side = [home, -home].find(s => target &&
    (waypoint(stop.setX(lamp.x + 2.5 * s), target).x - lamp.x) * s > 0) ?? home;
  stop.setX(lamp.x + 2.5 * side);
  stop.lit = lit;
  return lamp.stop = stop;
}
// Arriving from the far side, pass along a lane in front of the lamp, as far
// from it as the bank allows, and only then turn in towards the stop.
const detour = new V();
function approach(lamp) {
  const stop = lampStop(lamp);
  const side = Math.sign(stop.x - lamp.x);
  const past = (pos.x - lamp.x) * side;
  if (pos.z * lamp.z <= 0 || Math.abs(pos.z) < 2 || past > 1.9) return stop;
  const lane = Math.min(lamp.z < 0 ? -2.25 : 6.9, lamp.z + 2.2);
  const entering = past < -2.05 && Math.abs(pos.z - lane) > 0.05;
  return detour.set(lamp.x + (entering ? -2 : 2) * side, 0, lane);
}
function walk(dt) {
  const upcoming = auto && !rescue.following ? tour.find(unlit) : null;
  if (auto) {
    const next = rescue.following ? rescue.target() : upcoming;
    // Let a new night settle before the first step.
    // Pause for a breath after each lamp catches.
    const settling = (night > 1 && clock - nightStarted < 0.9) ||
      tour.some(l => l.on && clock - l.litAt < 0.3);
    goal = next && !rescue.celebrating && !settling
      ? tourGoal.copy(rescue.following ? next : approach(next)) : null;
    goal?.setY(0);
  }
  const dir = walkDirection.set(
    down("d", "arrowright") - down("a", "arrowleft"),
    0,
    down("s", "arrowdown") - down("w", "arrowup"),
  );
  if (goal) {
    const target = waypoint(pos, goal);
    dir.subVectors(target, pos);
    if (dir.length() < 0.001) goal = null;
  }
  const startX = pos.x,
    startZ = pos.z;
  if (dir.length()) {
    hero.rotation.y = Math.atan2(dir.x, dir.z);
    const speed = 4 - 1.5 * hush;
    const step = goal ? Math.min(dir.length(), dt * speed) : dt * speed;
    const next = nextPosition.copy(pos).addScaledVector(dir.normalize(), step);
    if (Math.abs(next.z) < 2 && Math.abs(next.x - bridge(next.x)) > 1.85) {
      if (Math.abs(pos.z) < 2) next.x = pos.x;
      else next.z = pos.z;
    }
    pos.copy(next).clamp(walkMin, walkMax);
  }
  const distance = Math.hypot(pos.x - startX, pos.z - startZ);
  const moving = distance > 0.00001;
  const previousStep = Math.floor(stride / Math.PI);
  stride += distance * 2.75;
  if (Math.floor(stride / Math.PI) !== previousStep)
    audio.play(
      Math.abs(pos.z) < 2 ? "wood" : "stone",
      previousStep % 2 ? 0.16 : -0.16,
    );
  audio.ambience(pos.z, seed & 3);
  const swing = moving ? Math.sin(stride) : 0;
  legs[0].rotation.x = 0.58 * swing;
  legs[1].rotation.x = -0.58 * swing;
  body.position.y = moving
    ? 0.058 * Math.abs(swing)
    : 0.018 * Math.sin(clock * 3);
  arm.rotation.x = -0.48 * swing;
  lantern.rotation.x = 0.25 * swing + 0.06 * Math.cos(clock * 3);
  scarf.rotation.x = (moving ? -0.12 : -0.78) + 0.14 * Math.sin(clock * 6);
  scarf.position.z = -0.34 - 0.31 * Math.cos(scarf.rotation.x);
  scarf.position.y = 1.27 + 0.31 * Math.sin(scarf.rotation.x);
  const following = rescue.following;
  rescue.update(pos, clock, dt, auto);
  if (following !== rescue.following) {
    audio.play(following ? "home" : "found");
    markCatHome();
  }
  for (const l of tour)
    if (!l.on && (auto && !rescue.following
      ? l === upcoming && lampStop(l).distanceTo(pos) < 0.15
      : Math.hypot(l.x - pos.x, l.z - pos.z) < 1.2)) {
      l.on = true;
      // The moment the thrown flame lands.
      l.litAt = clock + (reduceMotion ? 0 : flameTime);
      if (lights.every((o) => o.on)) {
        $("undoPlant").hidden = true;
        win = clock;
        frameFinale = true;
        restoreClose = near;
        if (near) setCloseView(false);
        audio.play("festival");
        ending = trees.at(-1)?.userData.kind ?? seed % 3;
        if (trees.length && !trees.at(-1).userData.shared) {
          const previous = seen;
          seen = unlock(journalKey, seen, ending, 7);
          encoreUnlocked = previous !== 7 && seen === 7;
          updateJournal();
        }
      }
    }
  if (
    win &&
    clock - win > 5 &&
    !rescue.following &&
    !rescue.celebrating
  )
    reset();
}
// The traveller lifts the lantern and tosses a flame. The glass turns warm
// only when it lands, so the audience sees who lit the lamp.
const flame = mesh(scene, 0, 0, 0, 0.3, 0.3, 0.3, 0xffa62e, round, false);
const flameFrom = new V();
function catchFire(dt) {
  flame.visible = false;
  let raised = 0;
  for (const l of lights) {
    if (!l.on) continue;
    const age = clock - l.litAt;
    if (!l.caught && age >= 0) {
      l.caught = true;
      audio.play("lamp");
      // Deeper than the straw hat, so the two never read as one shape.
      l.bulb.material.color.set(0xf4480c);
    }
    if (reduceMotion || age > 0.3) continue;
    raised = 1;
    if (!goal && !walkDirection.lengthSq())
      hero.rotation.y = Math.atan2(l.x - pos.x, l.z - pos.z + 1.2);
    if (l.caught) continue;
    const t = 1 + age / flameTime;
    lantern.getWorldPosition(flameFrom);
    flame.position.lerpVectors(flameFrom, l.bulb.position, t);
    flame.position.y += 1.1 * Math.sin(Math.PI * t);
    flame.scale.setScalar(0.24 + 0.08 * Math.sin(Math.PI * t));
    flame.visible = true;
  }
  lantern.position.y = T.MathUtils.damp(lantern.position.y, 1.07 + 0.62 * raised, 16, dt);
}
const atlas = document.createElement("canvas");
atlas.width = 256;
atlas.height = 24;
const ctx = atlas.getContext("2d");
ctx.font = "bold 22px monospace";
ctx.fillStyle = "white";
Array.from(" .:-=+<>*/x%@MW#").forEach((c, i) =>
  ctx.fillText(c, i * 16 + 1, 19),
);
const wideScene = new T.WebGLRenderTarget(1, 1),
  filtered = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  }),
  bloom = new T.Scene(),
  post = new T.Scene(),
  screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
// Reusing both grids avoids reallocating three GPU attachments twice a night.
const wideGrid = [wideScene, filtered, filtered.clone()];
const detailGrid = wideGrid.map(target => target.clone());
let [rt, halo, history] = wideGrid;
let historyNight = -1;
const uniforms = {
  lite: { value: false },
  cell: { value: new T.Vector2() },
  viewport: { value: new T.Vector2() },
  tex: { value: rt.texture },
  halo: { value: halo.texture },
  previous: { value: history.texture },
  reuse: { value: false },
  curtain: { value: 1 },
  hush: { value: 0 },
  atlas: { value: new T.CanvasTexture(atlas) },
  grid: { value: new T.Vector2() },
};
// Resolve tone, glow and ink density once per cell before drawing the atlas.
const quad = new T.PlaneGeometry(2, 2);
const vertexShader = "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
bloom.add(new T.Mesh(quad, new T.ShaderMaterial({
  uniforms: {
    tex: uniforms.tex, grid: uniforms.grid, previous: uniforms.previous,
    reuse: uniforms.reuse, lite: uniforms.lite, curtain: uniforms.curtain,
  },
  vertexShader,
  fragmentShader: `uniform sampler2D tex,previous; uniform vec2 grid;
uniform bool reuse,lite; uniform float curtain;
void main(){
 vec2 uv=gl_FragCoord.xy/grid;
 vec3 c=texture2D(tex,uv).rgb;
 vec3 glow=vec3(0.);
 if(!lite){
   for(int i=0;i<6;i++){
     float angle=float(i)*2.39996;
     vec2 offset=vec2(cos(angle),sin(angle))*(1.+float(i)*.46);
     vec3 neighbor=texture2D(tex,uv+offset/grid).rgb;
     glow+=max(neighbor-.42,vec3(0.))*.061;
   }
 }
 // A dead band around the current ink density absorbs lamp shimmer.
 // Only the glyph index has memory. Edges and colors use this frame.
 float density=pow(max(c.r,max(c.g,c.b)),.45)*15.;
 float candidate=floor(density);
 float id=candidate;
 if(reuse){
   // Two nibbles in alpha hold the displayed and proposed glyphs. A
   // one-frame sparkle still changes the color, without retyping the cell.
   float packedInk=floor(texture2D(previous,uv).a*255.+.5);
   float last=floor(packedInk/16.);
   float pending=mod(packedInk,16.);
   if(abs(density-last-.5)<1.45 || (abs(candidate-pending)>1. && abs(candidate-last)<11.))id=last;
 }
 // Scatter the letters between nights instead of cutting to a new street.
 float order=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
 float shown=smoothstep(order*.8,order*.8+.2,curtain);
 gl_FragColor=vec4(sqrt(c+glow)*shown,(id*16.+candidate)/255.);
}`,
})));
post.add(
  new T.Mesh(
    quad,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: `varying vec2 v; uniform sampler2D atlas,halo;uniform vec2 grid,cell,viewport;uniform float hush;
void main(){
 vec2 p=(gl_FragCoord.xy+floor(.5*(grid*cell-viewport)))/cell;
 vec4 tone=texelFetch(halo,ivec2(p),0);
 float id=floor((tone.a*255.+.5)/16.);
 ivec2 glyph=ivec2((fract(p)+vec2(id,0.))*cell);
 float ink=texelFetch(atlas,glyph,cell.x>6.?1:2).a;
 vec3 c=tone.rgb*(.40+ink*1.97)+vec3(.009,.016,.032);
 gl_FragColor=vec4(c*(1.-(.65+1.05*hush)*dot(v-.5,v-.5)),1.);
}`,
    }),
  ),
);
let schedulePasses;
let memory = null;
function updateGrid() {
  const close = (near || reveal) && !studio.active && !memory;
  [rt, halo, history] = close ? detailGrid : wideGrid;
  uniforms.tex.value = rt.texture;
  uniforms.cell.value.set(close ? 8 : 4, close ? 12 : 6);
  uniforms.grid.value
    .copy(uniforms.viewport.value)
    .divide(uniforms.cell.value)
    .ceil();
  const factor = lite ? 1 : 2;
  rt.setSize(uniforms.grid.value.x * factor, uniforms.grid.value.y * factor);
  halo.setSize(uniforms.grid.value.x, uniforms.grid.value.y);
  history.setSize(uniforms.grid.value.x, uniforms.grid.value.y);
  historyNight = -1;
}
function resize() {
  schedulePasses = harborPasses();
  updateQuality();
  uniforms.lite.value = lite;
  const widthLimit = autoTier === 1 ? 1200 : 1100;
  r.setPixelRatio(lite ? Math.min(1, widthLimit / innerWidth) : 1);
  r.setSize(innerWidth, innerHeight);

  r.getDrawingBufferSize(uniforms.viewport.value);
  updateGrid();
  const h = studio.active
    ? Math.max(
        10,
        (5.8 * innerHeight) / innerWidth,
        Math.min(16, 6600 / innerHeight),
      )
    : Math.max(9.5, (6.6 * innerHeight) / innerWidth);
  cam.top = h;
  cam.bottom = -h;
  cam.right = (h * innerWidth) / innerHeight;
  cam.left = -cam.right;
  cam.updateProjectionMatrix();
  if (memory) {
    const view = memory.view;
    const aspect = innerWidth / innerHeight;
    // Leave room above the lanterns and below the flock for the replay controls.
    view.top = festivalHeight(aspect);
    view.bottom = -view.top;
    view.right = view.top * aspect;
    view.left = -view.right;
    view.zoom = 1;
    view.position.set(6, 23, 26).add(pos);
    view.lookAt(pos.x, pos.y + 2, pos.z);
    view.updateProjectionMatrix();
    memory.lastReflection = -Infinity;
  }
}
function festivalHeight(aspect) {
  return Math.max(9, 9.5 / aspect);
}
onresize = resize;
resize();
let last = 0, closeBlend = 0, celebrationZoom = 1;
let festivalBlend = 0;
const cameraFocus = new V();
const walkTarget = $("walkTarget");
const garland = $("garland");
function showTourProgress(count, kind, age) {
  const watching = auto && document.body.classList.contains("clean");
  if (garland.hidden === watching) garland.hidden = !watching;
  if (!watching) return;
  if (garland.dataset.count !== String(count)) {
    garland.dataset.count = count;
    for (let i = 0; i < 6; i++) garland.children[i].classList.toggle("on", i < count);
  }
  if (garland.dataset.kind !== String(kind)) {
    garland.dataset.kind = kind;
    garland.style.setProperty("--spark", ["#bafe86", "#bceeff", "#ffb559"][kind]);
  }
  setLabel(garland.lastElementChild, age < 2.6 || count === 5 || (win && clock - win < 1.6)
    ? blooms[kind].event
    : age < 6.5 ? t("點一下，換你點燈", "Tap to take over", "タップで交代", "탭해서 직접 걷기") : "");
}
let revealBlend = 0;
function playMemory(kind, origin) {
  if (kind === encore.id ? seen !== 7 : !(seen & (1 << kind))) return;
  memory = { kind, origin, age: 0, view: cam.clone() };
  resize();
  last = 0;
  $("replayTitle").textContent = kind === encore.id ? encore.name : blooms[kind].event;
  $("replayControls").hidden = false;
  guide.classList.add("replaying");
  $("returnJournal").focus();
}
function endMemory() {
  if (!memory) return;
  const { origin } = memory;
  memory = null;
  resize();
  last = 0;
  guide.classList.remove("replaying");
  $("replayControls").hidden = true;
  if (guide.open) origin.focus();
}
$("returnJournal").onclick = endMemory;
guide.addEventListener("cancel", (event) => {
  if (memory) {
    event.preventDefault();
    endMemory();
  }
});
guide.addEventListener("close", endMemory);
function renderHarbor(view = cam) {
  r.setRenderTarget(rt);
  r.render(scene, view);
  uniforms.previous.value = history.texture;
  uniforms.reuse.value = historyNight === night;
  r.setRenderTarget(halo);
  r.render(bloom, screen);
  uniforms.halo.value = halo.texture;
  historyNight = night;
  const swap = history;
  history = halo;
  halo = swap;
  r.setRenderTarget(null);
  r.autoClear = false;
  r.render(post, screen);
  r.autoClear = true;
}
recovery.oncancel = (event) => event.preventDefault();
r.domElement.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  keys.clear();
  last = 0;
  recovery.showModal();
  recovery.dispatchEvent(new Event("renderstatechange"));
});
r.domElement.addEventListener("webglcontextrestored", () => {
  resize();
  last = 0;
  recovery.close();
  recovery.dispatchEvent(new Event("renderstatechange"));
});
document.addEventListener("visibilitychange", () => {
  last = 0;
});
r.setAnimationLoop((ms) => {
  if (recovery.open || (guide.open && !memory) || document.hidden) {
    keys.clear();
    last = 0;
    return;
  }
  const dt = last ? Math.min(0.25, (ms - last) / 1000) : 0;
  last = ms;
  if (memory) {
    keys.clear();
    memory.age += dt;
    if (memory.age >= (memory.kind === encore.id ? encore.duration : 5)) {
      endMemory();
      return;
    }
    // Draw only the festival over the paused scene. Leave the tour clock,
    // awards, tree growth, quest state and soundtrack untouched.
    festival([], 1 + memory.age, 1, pos, memory.kind, reduceMotion);
    if (memory.age - memory.lastReflection >= 1 / 24) {
      river(memory.view, clock, lite || reduceMotion, true, seed & 3, reduceMotion);
      memory.lastReflection = memory.age;
    }
    renderHarbor(memory.view);
    return;
  }
  adaptQuality(dt);
  // Keep movement and bridge collision checks stable during slow renders.
  const steps = Math.max(1, Math.ceil(dt / 0.06));
  for (let i = 0; i < steps; i++) {
    if (!studio.active) {
      clock += dt / steps;
      walk(dt / steps);
    }
  }
  const performing = !!win && clock - win < 5;
  if (!performing && frameFinale) {
    frameFinale = false;
    if (restoreClose) setCloseView(true);
    restoreClose = false;
  }
  music(
    {
      editing: studio.active,
      rescue: rescue.following || !chart.hidden,
      festival: !!win,
      nearFinale: lights.filter((light) => light.on).length >= 4,
      snow: (seed & 3) === 1,
    },
    pos.z,
  );
  studio.update(pos);
  star.update(
    clock,
    pos,
    reduceMotion,
    studio.active || !$("mix").hidden || !chart.hidden,
    document.body.classList.contains("clean"),
    !!win,
  );
  neighbors.update(
    studio.plan,
    pos,
    clock,
    dt,
    !auto && !win,
    studio.active,
    rescue.following,
  );
  const guideFlight = auto && goal && !reduceMotion && !studio.active && !win
    ? waypoint(pos, goal)
    : null;
  moths(reduceMotion ? [] : lights, clock, pos, guideFlight);
  const litCount = lights.filter(l => l.on).length;
  const previewKind = trees.at(-1)?.userData.kind ?? seed % 3;
  const age = clock - nightStarted;
  showTourProgress(lights.filter(l => l.caught).length, previewKind, age);
  festival(trees, clock, win, pos, win ? ending : previewKind, reduceMotion,
    auto && !trees.length && !studio.active ? litCount : 0);
  for (const t of trees) {
    const dx = t.position.x - pos.x,
      dz = t.position.z - pos.z;
    const hide = dz > -0.6 && dz < 4.6 && Math.abs(dx - 0.23 * dz) < 1.55;
    t.scale.multiplyScalar(hide ? 0.28 : 1);
  }
  const selected = (item) => goal && item.x === goal.x && item.z === goal.z;
  const site = sites.find(selected);
  const nextStop = !auto && goal && !studio.active ? waypoint(pos, goal) : null;
  const destination = auto
    ? tour.find(unlit)
    : site ?? lights.find(selected) ?? nextStop ?? nearestLamp(pos, lights);
  const tourLens = auto && !near && !manualLens && !reduceMotion && !studio.active && !win;
  // Open with a full close-up and repeat it every fourth night. Other nights
  // use a slower, wider push so a long stream does not keep lurching.
  const portrait = night % 4 === 1;
  const desired = !tourLens ? 0 : portrait
    ? T.MathUtils.smoothstep(age, 1.1, 4.2) * (1 - T.MathUtils.smoothstep(age, 5.7, 9.2))
    : T.MathUtils.smoothstep(age, 2, 7) * (1 - T.MathUtils.smoothstep(age, 9, 14));
  // Gather attention around the traveller as they approach the last lamp.
  const finalLamp = litCount === 5 && auto && !win ? tour.find(unlit) : null;
  const approach = finalLamp
    ? 1 - T.MathUtils.smoothstep(Math.hypot(finalLamp.x - pos.x, finalLamp.z - pos.z), 2, 7) : 0;
  hush = reduceMotion || studio.active ? 0 : T.MathUtils.damp(hush, approach, win ? 7 : 3, dt);
  uniforms.hush.value = hush;
  const leaving = win && !rescue.following && !rescue.celebrating
    ? 1 - T.MathUtils.smoothstep(clock - win, 4.35, 4.95) : 1;
  uniforms.curtain.value = reduceMotion || studio.active ? 1
    : Math.min(leaving, night > 1 ? T.MathUtils.smoothstep(age, 0, 0.8) : 1);
  revealBlend = reduceMotion || studio.active ? 0 :
    T.MathUtils.damp(revealBlend, desired, tourLens ? 10 : 5, dt);
  const push = revealBlend;
  if (reveal !== (push > 0.55)) {
    reveal = push > 0.55;
    updateGrid();
  }
  const closeTarget = near && !studio.active ? 1 : 0;
  closeBlend = reduceMotion || studio.active
    ? closeTarget
    : T.MathUtils.damp(closeBlend, closeTarget, 8, dt);
  const cameraHeight = 21 - 9 * closeBlend;
  const direction = navigationHint(
    pos,
    destination,
    destination === nextStop && nextStop
      ? t("落點", "Target", "目的地", "목적지")
      : site?.name ?? (destination?.on ? t("已亮燈", "Lit", "点灯済み", "켜짐") : t("青燈", "Light", "青い灯り", "등불")),
    cameraHeight,
  );
  const nearby = nearbyTree();
  const selectedKind = Number($("seed").value);
  const replace = nearby && nearby.userData.kind !== selectedKind;
  const full = !nearby && trees.length >= 25;
  const blocked = !!win || Math.abs(pos.z) < 2.5 || full;
  if ($("build").disabled !== blocked) $("build").disabled = blocked;
  if ($("seed").disabled !== !!win) $("seed").disabled = !!win;
  const plantLabel = nearby
    ? replace ? t("改種", "Swap", "植替え", "교체") : t("移除樹", "Remove", "抜く", "뽑기")
    : full
      ? t("已種滿", "Full", "満杯", "가득 참")
      : t("種樹", "Plant", "植える", "심기");
  setLabel($("build"), plantLabel);
  catchFire(dt);
  atmosphere.update(clock, win, blooms[ending].spark, lite, reduceMotion);
  lights.forEach(
    (l) =>
      (l.bulb.scale.x = l.bulb.scale.z =
        l.caught ? 0.42 + (reduceMotion ? 0 : 0.2 * Math.exp(-7 * (clock - l.litAt)) + (win ? 0.08 * Math.exp(-1.1 * (clock - win)) : 0)) : reduceMotion ? 0.49 : 0.49 + 0.09 * Math.sin(clock * 5)),
  );
  const zoomTarget = frameFinale
    ? cam.top / festivalHeight(innerWidth / innerHeight)
    : !reduceMotion &&
    !near &&
    (rescue.celebrating || neighbors.celebrating(clock))
      ? 1.75
      : 1 + 0.4 * hush;
  celebrationZoom = reduceMotion || studio.active
    ? zoomTarget
    : T.MathUtils.damp(celebrationZoom, zoomTarget, frameFinale ? 6 : 4, dt);
  const closeHeight = Math.max(2.45, 1.32 * innerHeight / innerWidth, 1050 / innerHeight);
  const lens = Math.max(closeBlend, push * (portrait ? 0.82 : 0.36));
  cam.zoom = T.MathUtils.lerp(celebrationZoom, cam.top / closeHeight, lens);
  cam.updateProjectionMatrix();
  cameraFocus.copy(pos);
  festivalBlend = reduceMotion
    ? Number(frameFinale)
    : T.MathUtils.damp(festivalBlend, Number(frameFinale), 6, dt);
  cameraFocus.y += T.MathUtils.lerp(2 * festivalBlend, 1.15, lens);
  // Trade empty dock for skyline in wide shots.
  cameraFocus.z -= 1.5 * (1 - lens) * (1 - festivalBlend);
  cam.position.set(6, cameraHeight, 26).add(cameraFocus);
  cam.lookAt(cameraFocus);
  // Show the next reachable step, including a detour to the bridge entrance.
  if (nextStop) {
    cam.updateMatrixWorld();
    const projected = nextStop.project(cam);
    const x = (1 + projected.x) * innerWidth / 2;
    const y = (1 - projected.y) * innerHeight / 2;
    const outside = x < 18 || x > innerWidth - 18 || y < 14 || y > innerHeight - 14;
    if (walkTarget.hidden !== outside) walkTarget.hidden = outside;
    walkTarget.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  } else if (!walkTarget.hidden) {
    walkTarget.hidden = true;
  }
  if (studio.active) {
    cam.zoom = 1;
    cam.updateProjectionMatrix();
    cam.position.copy(studio.focus).add(new V(0, 27, 22));
    cam.lookAt(studio.focus);
  }
  const progress =
    nightTitle() +
    "　✦ " +
    litCount +
    "/6";
  setLabel($("score"), progress);
  let message;
  if (rescue.celebrating) {
    message = t("小橘已回到", "Cat home at ", "猫が帰宅・", "귀가 완료 · ") + rescue.target().name + "　♥";
  } else if (rescue.following && auto) {
    message = t("正送小橘回", "Escorting to ", "猫を送迎中・", "동행 중 · ") + rescue.target().name + t("，到家後繼續巡遊", " · Tour resumes after", "、到着後に散策再開", " · 도착 후 산책 재개");
  } else if (win) {
    message =
      rescue.following && !auto
        ? navigationHint(pos, rescue.target(), rescue.target().name, cameraHeight) +
          t(" ｜ 六燈齊明，送小橘回家後換夜", " · Six lights! Escort the cat to finish.", " ・ 六灯点灯！猫を送ると次の夜へ", " · 등불 완성! 고양이를 데려다주세요")
        : blooms[ending].event +
          (trees.length && !trees.at(-1).userData.shared
            ? t(" ✦ 已收入夜景冊", " ✦ Saved to your album", " ✦ 夜景帳に登録", " ✦ 야경첩에 저장됨") : t(" ✦ 親手種樹可收藏", " ✦ Plant a tree to collect", " ✦ 木を植えて集めよう", " ✦ 직접 심어 수집하세요"));
  } else if (rescue.following && !auto) {
    message = navigationHint(pos, rescue.target(), rescue.target().name, cameraHeight) +
      t(" ｜ 點「帶貓回家」選地標", " · Tap Escort to pick a stop", " ・「送る」で行き先を選択", " · 데려가기로 목적지 선택");
  } else {
    const nextEnding = blooms[selectedKind].event;
    const planted = trees.at(-1);
    const endingHint = full
      ? t("已種滿，靠近樹可改種", "Full · approach a tree to swap", "木のそばで植替え", "나무 옆에서 교체")
      : planted
        ? t("今夜 ", "Tonight · ", "今夜 ", "오늘 밤 ") + blooms[planted.userData.kind].event
        : t("種樹看", "Plant for ", "植えると", "심으면 ") + nextEnding;
    message =
      (auto ? t("點地面接手", "Tap to explore", "タップで散策", "눌러서 탐험") : t("點地面移動", "Tap to walk", "タップで移動", "눌러서 이동")) +
      "　" +
      direction +
      " ｜ " +
      endingHint;
    if (night === 1 && auto && !planted && clock < 5) {
      const kind = blooms[selectedKind].name;
      message = t(
        "點地面接手，靠近青燈點亮六盞",
        "Tap to take over. Walk up to all six lights.",
        "タップで操作。青い灯り6つに近づこう",
        "탭해서 조작하고 푸른 등불 6개에 다가가세요",
      ) + "\n" + t("在岸上種", "Plant on shore · ", "岸に植える木：", "강가에 심기 · ") + kind + " → " + nextEnding;
    } else if (Math.abs(pos.z) < 2.5) message = direction + t(" ｜ 到岸上就能種樹", " · Plant on shore", " ・ 岸で植えよう", " · 강가에서 심기");
    else if (replace) message = endingHint + t(" ｜ 改種看", " → Swap for ", " → 植替えで", " → 교체하면 ") + nextEnding;
    else if (clock < previewUntil && !nearby && !full && planted)
      message = endingHint + t(" ｜ 種樹看", " → Plant for ", " → 植えると", " → 심으면 ") + nextEnding;
  }
  if (encoreUnlocked && !rescue.following && !rescue.celebrating)
    message = blooms[ending].event + t(" ✦ 集滿 3/3！開地圖看", " ✦ 3/3! Open map for ", " ✦ 3/3！地図で見る・", " ✦ 3/3! 지도에서 보기 · ") + encore.name;
  if (star.caught && !win && !rescue.following && !rescue.celebrating)
    message = t("✦ 接住了！星光會陪你 9 秒", "✦ Caught! Starlight for 9 seconds", "✦ 9秒間、星がついてくる！", "✦ 성공! 9초 동안 별빛이 따라와요");
  setLabel($("hint"), message);
  const budget = schedulePasses(clock, night, !reduceMotion);
  lighting(lights, clock, lite || studio.active, budget.shadow);
  river(cam, clock, lite || studio.active || reduceMotion, budget.mirror, seed & 3, reduceMotion);
  renderHarbor();
});
