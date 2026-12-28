import * as T from "three";
import { trackPoint, type Route } from "./routes";

// Set dressing for each board. Everything is submitted as vertex-coloured
// parts of the existing stage batch, so it adds triangles but no draw calls.
const drum = new T.CylinderGeometry(1, 1, 1, 9);
const mound = new T.SphereGeometry(1, 14, 5, 0, 2 * Math.PI, 0, Math.PI / 2);
const ball = new T.SphereGeometry(1, 11, 8);
const slab = new T.BoxGeometry(1, 1, 1);
const spike = new T.ConeGeometry(1, 1, 9);
const pennant = new T.ConeGeometry(1, 1, 3);
const disc = new T.CylinderGeometry(1, 1, 1, 28);
export const ground = -0.05;
const snow = 0xffffff,
  drift = 0xe9f5ff,
  wood = 0xa8643a,
  bark = 0x7c4a30,
  coal = 0x163148,
  carrot = 0xff8a2b;

type Put = (
  geometry: T.BufferGeometry,
  color: number,
  at: [number, number, number],
  size: [number, number, number],
  turn?: [number, number, number],
  lit?: boolean,
) => void;

function snowman(put: Put, x: number, z: number, scarf: number) {
  put(ball, snow, [x, 0.24, z], [0.33, 0.31, 0.33]);
  put(ball, snow, [x, 0.67, z], [0.23, 0.22, 0.23]);
  put(drum, scarf, [x, 0.51, z], [0.21, 0.07, 0.21]);
  put(spike, carrot, [x, 0.68, z + 0.29], [0.045, 0.2, 0.045], [1.57, 0, 0]);
  for (const s of [-1, 1]) {
    put(ball, coal, [x + s * 0.08, 0.74, z + 0.2], [0.03, 0.035, 0.03]);
    put(
      drum,
      bark,
      [x + s * 0.38, 0.45, z],
      [0.018, 0.38, 0.018],
      [0, 0, s * -0.95],
    );
  }
  put(drum, coal, [x, 0.87, z], [0.2, 0.03, 0.2]);
  put(drum, coal, [x, 0.98, z], [0.13, 0.2, 0.13]);
}
function lantern(put: Put, x: number, z: number) {
  put(drum, coal, [x, 0.36, z], [0.03, 0.82, 0.03]);
  put(ball, snow, [x, 0.84, z], [0.11, 0.12, 0.11], undefined, true);
  put(spike, coal, [x, 0.98, z], [0.13, 0.1, 0.13]);
}
function forest(put: Put) {
  // A log cabin in the front corner, with its window lit after dark.
  const x = -5.02,
    z = 2.42;
  for (let i = 0; i < 4; i++)
    put(
      slab,
      i % 2 ? wood : 0xbb7545,
      [x, 0.06 + i * 0.15, z],
      [0.92, 0.14, 0.76],
    );
  for (const s of [-1, 1])
    put(
      slab,
      snow,
      [x + s * 0.27, 0.79, z],
      [0.72, 0.09, 0.98],
      [0, 0, s * -0.66],
    );
  put(slab, wood, [x, 0.64, z], [0.62, 0.22, 0.7]);
  put(slab, bark, [x - 0.2, 0.16, z + 0.39], [0.22, 0.4, 0.03]);
  put(
    slab,
    snow,
    [x + 0.2, 0.32, z + 0.39],
    [0.2, 0.18, 0.03],
    undefined,
    true,
  );
  put(slab, 0x9c4a3c, [x + 0.26, 1.02, z - 0.2], [0.16, 0.36, 0.16]);
  for (const [dx, y] of [
    [-0.14, 0.05],
    [0.14, 0.05],
    [0, 0.26],
  ]) {
    put(drum, bark, [1.35 + dx, y, 2.72], [0.12, 0.62, 0.12], [1.57, 0, 0]);
    put(
      drum,
      0xe2b27c,
      [1.35 + dx, y, 3.035],
      [0.095, 0.02, 0.095],
      [1.57, 0, 0],
    );
  }
  snowman(put, 5.28, 2.6, 0xff5540);
}
function spiral(put: Put) {
  // An igloo and a skating rink ringed by lanterns.
  put(mound, 0xf1faff, [-5.02, ground, 2.35], [0.66, 0.68, 0.62]);
  for (const y of [0.14, 0.36])
    put(
      disc,
      0xc3dcec,
      [-5.02, y, 2.35],
      [0.66 - y * 0.24, 0.018, 0.62 - y * 0.24],
    );
  put(drum, 0xf1faff, [-4.72, 0.13, 2.76], [0.25, 0.4, 0.25], [1.57, 0, 0.5]);
  put(drum, coal, [-4.63, 0.12, 2.94], [0.17, 0.04, 0.17], [1.57, 0, 0.5]);
  put(disc, snow, [-0.45, ground, 2.52], [0.94, 0.05, 0.54]);
  put(disc, 0x9be3f4, [-0.45, ground + 0.01, 2.52], [0.84, 0.05, 0.45]);
  put(
    slab,
    0xd8f7ff,
    [-0.62, ground + 0.037, 2.5],
    [0.6, 0.004, 0.025],
    [0, 0.4, 0],
  );
  put(
    slab,
    0xd8f7ff,
    [-0.24, ground + 0.037, 2.6],
    [0.5, 0.004, 0.025],
    [0, -0.3, 0],
  );
  lantern(put, -1.38, 2.9);
  lantern(put, 0.6, 2.88);
}
function wave(put: Put) {
  // Bunting between two poles, over berry bushes.
  const left = -1.1,
    right = 2.2,
    colors = [0xff5b8d, 0xffce53, 0x35c3b4, 0x9b6bff];
  for (const x of [left, right]) {
    put(drum, 0x934696, [x, 0.5, 2.92], [0.035, 1.1, 0.035]);
    put(ball, snow, [x, 1.1, 2.92], [0.08, 0.08, 0.08], undefined, true);
  }
  const sag = (k: number) => 1.02 - 1.1 * k * (1 - k);
  for (let i = 0; i < 9; i++) {
    const k = (i + 0.5) / 9,
      x = left + (right - left) * k;
    put(
      pennant,
      colors[i % 4],
      [x, sag(k) - 0.1, 2.92],
      [0.12, 0.2, 0.02],
      [Math.PI, 0, 0],
    );
    put(
      slab,
      snow,
      [x, sag(k), 2.92],
      [0.4, 0.018, 0.018],
      [0, 0, Math.atan((-1.1 * (1 - 2 * k)) / (right - left))],
    );
  }
  for (const [x, z, s] of [
    [-0.72, 2.2, 1],
    [4.25, 2.82, 0.8],
    [-5.3, 2.66, 1.05],
    [-1.35, -0.3, 0.9],
  ]) {
    put(ball, 0x11806f, [x, 0.13 * s, z], [0.34 * s, 0.27 * s, 0.3 * s]);
    put(
      ball,
      0x18aa97,
      [x + 0.21 * s, 0.09 * s, z + 0.1],
      [0.22 * s, 0.2 * s, 0.22 * s],
    );
    put(
      mound,
      snow,
      [x - 0.03, 0.27 * s, z - 0.03],
      [0.24 * s, 0.14 * s, 0.21 * s],
    );
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1 - 0.7;
      put(
        ball,
        i % 2 ? 0xff4f86 : 0xff85a8,
        [
          x + Math.sin(a) * 0.32 * s,
          (0.1 + 0.09 * (i % 3)) * s,
          z + Math.cos(a) * 0.29 * s,
        ],
        [0.055 * s, 0.055 * s, 0.055 * s],
      );
    }
  }
}
const drifts = [
  [-5.5, -2.55, 0.6, 0.3],
  [5.3, -2.7, 0.62, 0.36],
  [-1.7, -0.45, 0.5, 0.2],
  [1.2, -0.42, 0.62, 0.24],
  [3.2, 2.86, 0.5, 0.2],
  [-2.4, 2.88, 0.44, 0.18],
];
export function dress(route: Route, put: Put) {
  for (const [x, z, r, h] of drifts)
    put(mound, drift, [x, ground - 0.01, z], [r, h, r * 0.42]);
  if (route.id === "forest") forest(put);
  else if (route.id === "spiral") spiral(put);
  else wave(put);
}

// The slide's soft footprint on the snow: one flat strip below the deck,
// displaced with height along the key light and kept inside the board.
export function deckShade(path: T.CatmullRomCurve3) {
  const verts: number[] = [],
    faces: number[] = [];
  for (let i = 0; i <= 90; i++) {
    for (const side of [0.6, -0.6]) {
      const p = trackPoint(path, i / 90, side);
      verts.push(
        T.MathUtils.clamp(p.x + p.y * 0.17, -5.68, 5.68),
        ground + 0.004,
        T.MathUtils.clamp(p.z - p.y * 0.12, -2.98, 2.98),
      );
    }
    const k = i * 2;
    if (i) faces.push(k - 2, k, k - 1, k, k + 1, k - 1);
  }
  const strip = new T.BufferGeometry();
  strip.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  strip.setIndex(faces);
  strip.setAttribute(
    "normal",
    new T.Float32BufferAttribute(
      verts.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  return strip;
}
