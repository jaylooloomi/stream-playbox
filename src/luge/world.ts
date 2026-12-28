import { coast, atmosphere } from "./coast";
import { TrackSurface } from "./track";
import { gap, splitAt, gateCenter, type Fork } from "./race";
import { Luge } from "./vehicle";
import * as T from "three";
import {
  crowd,
  crowded,
  danger,
  favourite,
  particles,
  seatCrowd,
  cloud,
} from "./effects";
let forks: Fork[] = [];
export const colors = ["#ff3748", "#168aff", "#ffbf12"];
export const performanceMode =
  new URLSearchParams(location.search).get("quality") === "fast";
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(65, 1, 0.08, 1100),
  renderer = new T.WebGLRenderer({ antialias: false });
document.body.prepend(renderer.domElement);
let scale = 1,
  frames = 0,
  duration = 0,
  fastWindows = 0;
const nativeRatio = () => Math.min(1.6, devicePixelRatio);
export function adaptResolution(dt: number) {
  if (!performanceMode || dt <= 0 || dt > 0.25) return;
  frames++;
  duration += dt;
  if (duration < 2) return;
  const fps = frames / duration;
  frames = duration = 0;
  fastWindows = fps > 52 ? fastWindows + 1 : 0;
  const next =
    fps < 28
      ? Math.max(0.7, scale - 0.15)
      : fastWindows >= 3
        ? Math.min(1, scale + 0.15)
        : scale;
  if (next === scale) return;
  fastWindows = 0;
  scale = next;
  renderer.setPixelRatio(nativeRatio() * scale);
}
export function resize() {
  renderer.setPixelRatio(nativeRatio() * scale);
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize();
addEventListener("resize", resize);
const sun = new T.DirectionalLight(0xffe6bb, 2.1);
sun.position.set(-60, 80, -35);
// Vehicle contact shadows are local geometry. No second scene pass.
export function lightAt(s: number) {
  surface.frameAt(s);
  for (const [distance, sign] of signs) sign.visible = distance > s + 2;
  for (const chunk of sceneryChunks) {
    const ahead = chunk.center - s;
    chunk.mesh.visible =
      ahead >= -chunk.radius - 24 &&
      ahead <= chunk.radius + (chunk.trees ? 315 : 465);
    if (chunk.trees)
      chunk.mesh.geometry =
        ahead > 95 ? distantFoliage : ahead > 36 ? midFoliage : foliage;
  }
  sun.target.position.copy(point(s + 12));
  sun.position.copy(sun.target.position).add(new T.Vector3(22, 47, -56));
}
scene.add(
  coast,
  crowd,
  danger,
  favourite,
  cloud,
  particles,
  sun.target,
  sun,
  new T.HemisphereLight(0xe5fbff, 0x999abb, 1.65),
);
const cube = new T.BoxGeometry(),
  pine = new T.ConeGeometry(0.5, 1, 9),
  rock = new T.DodecahedronGeometry(0.5),
  wheel = new T.CylinderGeometry(0.5, 0.5, 1, 18);
// Stagger the branch tips and vary the pitch of each crown.
function crownGeometry(stride = 1) {
  const v: number[] = [];
  const ring = (j: number) => {
    const angle = (j * Math.PI) / 10;
    const radius = j % 2 ? 0.29 : 0.45 + 0.06 * Math.cos(3 * angle);
    return [
      radius * Math.cos(angle),
      -0.38 + 0.1 * Math.sin(angle * 7) + (j % 2 ? 0.17 : 0),
      radius * Math.sin(angle),
    ];
  };
  for (let j = 0; j < 20; j += stride) {
    const a = ring(j),
      b = ring(j + stride);
    v.push(...a, 0, 0.5, 0, ...b);
    if (stride === 1) v.push(...b, 0, -0.2, 0, ...a);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}
const foliage = crownGeometry();
const midFoliage = crownGeometry(2);
const distantFoliage = crownGeometry(4);
const mat = new T.MeshLambertMaterial();
const transform = new T.Matrix4();
export function cart(color: string, number: number) {
  const g = new Luge(color, number);
  scene.add(g);
  return g;
}
let phase = 0,
  amp = 1;
export function center(s: number) {
  return amp * (17 * Math.sin(s / 42 + phase) + 4 * Math.sin(s / 17));
}
export function point(s: number, x = 0) {
  return new T.Vector3(
    center(s) + x + Math.sign(x) * gap(s, forks),
    -0.135 * s + 2 * Math.sin(s / 29),
    -s,
  );
}
export function pose(o: T.Object3D, s: number, x: number) {
  o.position.copy(point(s, x));
  const dir = point(s + 1, x).sub(point(s - 1, x));
  o.rotation.set(
    Math.atan2(dir.y, Math.hypot(dir.x, dir.z)),
    -Math.atan2(dir.x, -dir.z),
    0,
    "YXZ",
  );
}
const sceneryChunks: {
  center: number;
  radius: number;
  trees: boolean;
  mesh: T.InstancedMesh;
}[] = [];
const surface = new TrackSurface(32768);
const scenery = new Map<T.BufferGeometry, Map<number, T.InstancedMesh>>();
// Reuse sign faces across rounds. Only their world positions follow the seed.
const signs = new Map<number, T.Mesh>();
const signPanel = new T.PlaneGeometry(9.8, 1.225);
function distanceSign(s: number, position: T.Vector3) {
  let sign = signs.get(s);
  if (!sign) {
    const face = document.createElement("canvas");
    face.width = 1024;
    face.height = 128;
    const ctx = face.getContext("2d")!;
    ctx.fillStyle = "#061b32";
    ctx.fillRect(0, 0, face.width, face.height);
    ctx.fillStyle = "#e0ff49";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = 512 + side * (234 + i * 86);
        ctx.beginPath();
        ctx.moveTo(x, 14);
        ctx.lineTo(x - side * 44, 64);
        ctx.lineTo(x, 114);
        ctx.lineTo(x + side * 48, 114);
        ctx.lineTo(x + side * 4, 64);
        ctx.lineTo(x + side * 48, 14);
        ctx.fill();
      }
    }
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "italic 900 110px Arial, sans-serif";
    ctx.fillText(900 - s + " m", 512, 103);
    const map = new T.CanvasTexture(face);
    map.colorSpace = T.SRGBColorSpace;
    sign = new T.Mesh(signPanel, new T.MeshBasicMaterial({ map }));
    signs.set(s, sign);
    scene.add(sign);
  }
  sign.position.copy(position);
  sign.position.y += 5;
  sign.position.z += 0.29;
}
const paints = new Map<number, T.Color>();
const capacity = new Map([
  [cube, 768],
  [rock, 256],
  [foliage, 576],
  [pine, 32],
  [wheel, 32],
] as [T.BufferGeometry, number][]);
function instances(shape: T.BufferGeometry, z: number) {
  let chunks = scenery.get(shape);
  if (!chunks) {
    chunks = new Map();
    scenery.set(shape, chunks);
  }
  // Allow an extra 70 m for islands in rock batches. They extend
  // much farther than the roadside rocks that share their geometry.
  const trees = shape === foliage;
  const span = trees ? 36 : shape === cube || shape === rock ? 90 : 0;
  const index = span ? Math.floor(-z / span) : 0;
  let mesh = chunks.get(index);
  if (!mesh) {
    mesh = new T.InstancedMesh(shape, mat, capacity.get(shape)!);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;

    chunks.set(index, mesh);
    if (span)
      sceneryChunks.push({
        center: (index + 0.5) * span,
        radius: span / 2 + (shape === rock ? 70 : 0),
        trees,
        mesh,
      });
    scene.add(mesh);
  }
  return mesh;
}
const bankWidths = [5, 9, 15, 23, 34, 50, 66];
function coastHeight(s: number, x: number) {
  const t = x - 5;
  const slope = T.MathUtils.smoothstep(Math.sin(s / 65 + phase), -0.18, 0.86);
  return (
    -0.04 +
    t * (0.33 * slope - 0.43 * (1 - slope)) -
    0.036 * Math.max(0, t - 19) ** 2 +
    Math.min(t * 0.15, 1.35) * Math.sin(s * 0.079 + x * 0.23) * slope
  );
}
const bankRows = [0, 1].map(() =>
  bankWidths.map(() => ({ height: 0, normal: new T.Vector3() })),
);
function sampleBank(s: number) {
  const row = bankRows[s & 1];
  const prev = point(s - 1, 1),
    next = point(s + 1, 1);
  for (let j = 0; j < row.length; j++) {
    const x = bankWidths[j],
      v = row[j];
    v.height = coastHeight(s, x);
    const dx = (coastHeight(s, x + 0.1) - coastHeight(s, x - 0.1)) * 5;
    const ds =
      (coastHeight(s + 1, x) -
        coastHeight(s - 1, x) +
        next.y -
        prev.y -
        dx * (next.x - prev.x)) *
      0.5;
    v.normal.set(-dx, 1, ds).normalize();
  }
}
type Part = { mesh: T.InstancedMesh; index: number; base: T.Matrix4 };
const markers: {
  parts: Part[];
  origin: T.Vector3;
  age?: number;
  hit: number;
  side: number;
}[] = [];
export function scatter(index: number, time: number, side: number) {
  const cone = markers[index];
  if (cone && cone.hit === Infinity) {
    cone.hit = time;
    cone.side = side;
  }
}
// Lift unhit cones out of a close shot, then put them back.
let cleared = "";
export function clearCones(from = 0, to = 0) {
  const near = (m: (typeof markers)[number]) =>
    m.hit === Infinity && -m.origin.z > from && -m.origin.z < to;
  const key = markers.map((m, i) => (near(m) ? i : "")).join("");
  if (key === cleared) return;
  cleared = key;
  for (const marker of markers) {
    if (marker.hit !== Infinity) continue;
    for (const { mesh, index, base } of marker.parts) {
      const m = base.clone();
      if (near(marker)) m.scale(new T.Vector3(0, 0, 0));
      mesh.setMatrixAt(index, m);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
export function fly(time: number) {
  for (const marker of markers) {
    const { parts, origin, hit, side } = marker;
    if (hit === Infinity) continue;
    const t = Math.max(0, Math.min(1.1, time - hit));
    if (marker.age === t) continue;
    marker.age = t;
    const transform = new T.Matrix4()
      .makeTranslation(
        origin.x + side * 6 * t,
        origin.y + 6 * t - 8 * t * t,
        origin.z - 9 * t,
      )
      .multiply(new T.Matrix4().makeRotationZ(side * t * 12))
      .multiply(
        new T.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z),
      );
    for (const { mesh, index, base } of parts) {
      mesh.setMatrixAt(
        index,
        new T.Matrix4().multiplyMatrices(transform, base),
      );
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
export function build(n: number, random: () => number, layout: Fork[]) {
  markers.length = 0;
  cleared = "";
  forks = layout;
  for (const chunks of scenery.values())
    for (const mesh of chunks.values()) mesh.count = 0;
  phase = random() * 6.28;
  amp = 0.7 + random() * 0.48;
  const theme = n % 3;
  const haze = [0xbbeaff, 0xffc395, 0xd6e4f4][theme];
  atmosphere(theme, haze);
  scene.fog = new T.FogExp2(haze, 0.004);
  sun.color.set([0xffebcf, 0xffab69, 0xffffff][theme]);

  function add(
    shape: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rot = 0,
  ) {
    const cos = Math.cos(rot),
      sin = Math.sin(rot);
    transform.set(
      w * cos,
      0,
      d * sin,
      x,
      0,
      h,
      0,
      y,
      -w * sin,
      0,
      d * cos,
      z,
      0,
      0,
      0,
      1,
    );
    let paint = paints.get(c);
    if (!paint) {
      paint = new T.Color(c);
      paints.set(c, paint);
    }
    const mesh = instances(shape, z);
    if (mesh.count >= mesh.instanceMatrix.count)
      throw new RangeError("Scenery instance capacity exceeded");
    mesh.setMatrixAt(mesh.count, transform);
    mesh.setColorAt(mesh.count++, paint);
    return { mesh, index: mesh.count - 1, base: transform };
  }

  for (let i = 0; i < 85; i++)
    add(
      rock,
      0x326273,
      random() * 700 - 350,
      -155,
      -random() * 1300,
      80,
      random() * 50,
      125,
    );
  surface.begin(point, (s) => gap(s, forks));
  const strip = surface.strip.bind(surface);
  const pads: number[] = [],
    cones: number[] = [];
  sampleBank(-40);
  for (let s = -40; s < 1040; s++) {
    surface.markRow(s);
    const p = point(s);
    if (s > 0 && s % 20 === 0 && !gap(s, forks))
      strip(s, -4.4, 4.4, 0.012, 0.012, 0x303945, 0.012, 0.012);
    if (s === 899 || s === 900) {
      for (let tile = -7; tile < 7; tile++) {
        strip(
          s,
          tile * 0.625,
          (tile + 1) * 0.625,
          0.022,
          0.022,
          (tile + s) % 2 ? 0xf8fafc : 0x101626,
        );
      }
    }
    const fork = splitAt(s, forks);
    const road = random() < 0.5 ? 0x475060 : 0x495261;
    if (fork) {
      strip(s, -5, -0.001, 0, 0, road);
      strip(s, 0.001, 5, 0, 0, road);
      strip(s, -0.001, 0.001, 0, 0, theme === 2 ? 0xe2ecff : 0x729944);
      if (gap(s, forks) > 1.65 && s % 6 === 0) {
        add(rock, 0x587362, p.x, p.y - 0.3, -s, 2.2, 1.7, 3, s);
        add(
          foliage,
          0x297451,
          p.x + Math.sin(s) * 0.63,
          p.y + 0.6,
          -s,
          2.8,
          1.6 + 0.6 * Math.cos(s * 1.3),
          2.8,
          s,
        );
      }
    } else {
      // Worn tyre lanes and a dashed centre line give the eye something to
      // measure speed against. Adjacent strips never overlap, so no z-fighting.
      const worn = s % 2 ? 0x3a424f : 0x3d4552;
      const dash = s % 9 < 4 && s > 2 && s < 896;
      strip(s, -5, -2.1, 0, 0, road);
      strip(s, -2.1, -1.2, 0, 0, worn);
      strip(s, -1.2, dash ? -0.09 : -0.001, 0, 0, road);
      if (dash) strip(s, -0.09, 0.09, 0, 0, 0xe9e6d8);
      strip(s, dash ? 0.09 : 0.001, 1.2, 0, 0, road);
      strip(s, 1.2, 2.1, 0, 0, worn);
      strip(s, 2.1, 5, 0, 0, road);
    }
    for (const k of [-1, 1]) {
      const approaching = forks.find(
        (f) => f.start - s > 0 && f.start - s < 26,
      );
      if (fork || approaching) {
        const fast = (fork || approaching)!.fast === k;
        const paint = fast ? 0xffb122 : 0x20f4bd;
        strip(s, k * 0.21, k * 0.34, 0.025, 0.025, paint);
        if (fork) {
          strip(s, k * 0.095, k * 0.095, 0, 0.49, 0x23334b);
          strip(
            s,
            k * 0.005,
            k * 0.115,
            0.49,
            0.49,
            s % 4 < 2 ? paint : 0xf1f7ff,
          );
          strip(s, k * 4.02, k * 4.18, 0.024, 0.024, paint);
        } else {
          strip(
            s,
            k * 1.25,
            k * 3.65,
            0.018,
            0.018,
            fast ? 0x895128 : 0x186b6e,
          );
          if (s % 6 === 0) {
            for (const dir of [-1, 1]) {
              for (const row of [0, 1]) {
                const q = point(s + row, k * 2.45 + dir * 0.47);
                add(
                  cube,
                  paint,
                  q.x,
                  q.y + 0.09,
                  q.z,
                  1.18,
                  0.055,
                  0.23,
                  dir * (fast ? -0.47 : row === 0 ? 0.47 : -0.47),
                );
              }
            }
          }
        }
      }
      strip(s, k * 4.22, k * 4.34, 0.012, 0.012, 0xffffff);
      strip(s, k * 4.45, k * 5, 0.015, 0.015, s % 4 < 2 ? 0xff5439 : 0xfff3de);
      strip(s, k * 4.96, k * 4.96, 0, 0.54, 0x203044);
      strip(s, k * 4.95, k * 5.15, 0.54, 0.54, 0xf8faff);
      const slope =
        k < 0
          ? 1
          : T.MathUtils.smoothstep(Math.sin(s / 65 + phase), 0.23, 0.73);
      const forest = slope > 0.8;
      const grass = theme === 2 ? 0xd9eaf1 : 0x78a849;
      if (k < 0) strip(s, -5, -55, -0.04, 17, grass);
      else {
        sampleBank(s + 1);
        const row = bankRows[s & 1],
          far = bankRows[(s + 1) & 1];
        for (let j = 1; j < bankWidths.length; j++) {
          const a = row[j - 1],
            b = row[j],
            c = far[j],
            d = far[j - 1];
          strip(
            s,
            bankWidths[j - 1],
            bankWidths[j],
            a.height,
            b.height,
            j >= 5 ? 0x526762 : grass,
            c.height,
            d.height,
          );
          surface.bankNormals(a.normal, b.normal, c.normal, d.normal);
        }
        const last = row.length - 1;
        strip(s, 66, 66, -175, row[last].height, 0x495d62, far[last].height);
      }
      if (s % 5 === 0) {
        const edge = point(s, k * 0.001);
        add(
          cube,
          0x25364a,
          edge.x + k * 4.92,
          p.y + 0.45,
          -s,
          0.14,
          0.92,
          0.14,
        );
        add(
          cube,
          0xffba12,
          edge.x + k * 4.92,
          p.y + 0.88,
          -s,
          0.18,
          0.15,
          0.18,
        );
        // Pennants close to the barrier sweep past the lens.
        if (s % 10 === 0 && !fork && !crowded(s)) {
          const tall = p.y + 1.25,
            hue = [
              [0xffffff, 0x15b8c9],
              [0xffe3b0, 0xff5a4a],
              [0xff5a4a, 0xffffff],
            ][theme][(s / 10) % 2];
          add(cube, 0xe8edf2, edge.x + k * 5.35, tall, -s, 0.07, 2.5, 0.07);
          add(cube, hue, edge.x + k * 5.72, tall + 0.72, -s, 0.7, 0.95, 0.05);
          add(
            cube,
            0x16304a,
            edge.x + k * 5.72,
            tall + 0.72,
            -s,
            0.71,
            0.2,
            0.07,
          );
        }
        // Tufts break up the flat verge.
        if (theme !== 2 && (k < 0 || forest) && !crowded(s))
          add(
            foliage,
            s % 3 ? 0x93c25a : 0xb7d468,
            edge.x + k * (6.1 + (s % 7) * 0.3),
            p.y + 0.3 + (s % 7) * 0.09,
            -s + 1.3,
            0.9,
            0.75,
            0.9,
            s,
          );
        if (forest) {
          for (let j = 0; j < 3; j++) {
            const dx = 7 + random() * 25,
              x = edge.x + k * dx,
              y = p.y + (k < 0 ? (dx - 5) * 0.34 : coastHeight(s, dx)),
              h = 4 + random() * 10;
            // Keep the first rows clear where spectators stand.
            if (crowded(s) && dx < 12) continue;
            add(cube, 0x674738, x, y, -s, 0.4, h * 0.52, 0.4);
            for (let t = 0; t < 6; t++)
              add(
                foliage,
                theme === 2 && t >= 4
                  ? 0xffffff
                  : [
                      0x123f37, 0x185041, 0x205e43, 0x286948, 0x357953,
                      0x538850,
                    ][t],
                x,
                y + h * (0.29 + 0.108 * t),
                -s,
                h * (0.5 - 0.056 * t),
                h * 0.39,
                h * (0.5 - 0.056 * t),
                t * 1.73 + x,
              );
          }
          const height = random() * 6,
            spin = random() * 3;
          if (!crowded(s)) {
            const x = edge.x + k * 8;
            add(
              rock,
              theme === 2 ? 0x8f9ea9 : 0x858d83,
              x,
              p.y,
              -s,
              5,
              height,
              6,
              spin,
            );
            // A sunlit or snowy cap gives each boulder a second plane.
            add(
              rock,
              theme === 2 ? 0xf6fbff : 0xb3baa4,
              x,
              p.y + height * 0.2,
              -s,
              4,
              height * 0.68,
              4.9,
              spin + 0.3,
            );
          }
        } else add(rock, 0x506773, edge.x + k * 6, p.y - 14, -s, 9, 26, 14);
      }
    }
    if (s > 0 && s < 880 && s % 80 === 0) {
      const lane = (Math.floor(random() * 3) - 1) * 2.8;
      const obstacle = fork ? fork.fast * (s === 160 ? 3.5 : 1.5) : lane;
      cones.push(obstacle);
      const cone = point(s, obstacle);
      const parts: Part[] = [];
      const take = (part: Part) =>
        parts.push({ ...part, base: part.base.clone() });
      take(add(cube, 0x22272c, cone.x, p.y + 0.06, -s, 0.8, 0.12, 0.8));
      take(add(pine, 0xff5511, cone.x, p.y + 0.57, -s, 0.72, 1.12, 0.72));
      take(add(wheel, 0xffffff, cone.x, p.y + 0.52, -s, 0.43, 0.14, 0.43));
      markers.push({ parts, origin: cone, hit: Infinity, side: 1 });
    }
    if (s % 80 === 40 && s < 880) {
      const lane = (Math.floor(random() * 3) - 1) * 2.8;
      pads.push(lane);
      if (forks.length && s === 120) continue;
      if (fork) {
        for (const k of [-1, 1]) {
          const fast = k === fork.fast;
          const offset = fast ? gateCenter(s) : 2.5;
          for (let j = 0; j < 4; j++) {
            const a = fast ? 0.84 : 1.7;
            const stripe = fast ? 0xffaf12 : 0x11ffbc;
            strip(
              s + j,
              k * (offset - a),
              k * (offset + a),
              0.035,
              0.035,
              fast && j % 2 ? 0x122039 : stripe,
            );
            if (fast) {
              strip(s + j, k * 0.35, k * (offset - a), 0.029, 0.029, 0x993d29);
              strip(s + j, k * (offset + a), k * 4, 0.029, 0.029, 0x993d29);
            }
          }
        }
        continue;
      }
      for (let j = 0; j < 4; j++)
        for (const k of [-1, 1]) {
          const q = point(s + j, lane + k * 0.52);
          add(
            cube,
            0x00fadc,
            q.x,
            q.y + 0.065,
            q.z,
            1.26,
            0.07,
            0.3,
            -k * 0.48,
          );
        }
    }
    if (s === 900 || s % 180 === 90) {
      for (let j = 0; j < (s === 900 ? 1 : 5); j++) {
        const q = point(s + j * 4);
        const c = s === 900 ? 0xffffff : theme === 1 ? 0xff5544 : 0x02c5bd;
        for (const k of [-1, 1])
          add(cube, c, q.x + k * 4.78, q.y + 2.45, q.z, 0.32, 5, 0.42);
        const entrance = s < 900 && j === 0;
        add(cube, c, q.x, q.y + 5, q.z, 10, entrance ? 1.4 : 0.45, 0.44);
        if (entrance) distanceSign(s, q);
        if (s === 900)
          for (let x = -5; x < 5; x += 0.5)
            for (let r = 0; r < 2; r++)
              add(
                cube,
                (x * 2 + r) % 2 ? 0xffffff : 0x101520,
                q.x + x + 0.25,
                q.y + 4.9 + r * 0.5,
                q.z + 0.25,
                0.5,
                0.5,
                0.1,
              );
      }
    }
  }
  surface.finish();
  seatCrowd((s, x) => {
    const p = point(s, x);
    p.y += x < 0 ? (-x - 5) * 0.34 : coastHeight(s, x);
    return p;
  });
  for (const chunks of scenery.values())
    for (const mesh of chunks.values()) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.boundingSphere = null;
    }
  return { pads, cones };
}
const noise = new Uint8Array(256 * 256 * 4);
for (let i = 0; i < noise.length; i += 4) {
  noise.fill(175 + Math.random() * 80, i, i + 3);
  noise[i + 3] = 255;
}
// Smear the grain along the direction of travel. Gritty static reads as a
// parked camera, long streaks read as speed.
for (let x = 0; x < 256; x++) {
  const column = Array.from(
    { length: 256 },
    (_, y) => noise[(y * 256 + x) * 4],
  );
  for (let y = 0; y < 256; y++) {
    let sum = 0;
    for (let k = 0; k < 24; k++) sum += column[(y + k) % 256];
    const v = 215 + (sum / 24 - 215) * 3.4;
    noise.fill(
      Math.max(165, Math.min(255, v)),
      (y * 256 + x) * 4,
      (y * 256 + x) * 4 + 3,
    );
  }
}
const grain = new T.DataTexture(noise, 256, 256);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.generateMipmaps = true;
grain.minFilter = T.LinearMipmapLinearFilter;
grain.needsUpdate = true;
const ground = new T.MeshLambertMaterial({
  map: grain,
  vertexColors: true,
  side: T.DoubleSide,
});

const track = new T.Mesh(surface.geometry, ground);
track.frustumCulled = false;

scene.add(track);
