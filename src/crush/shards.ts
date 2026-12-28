import * as T from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sequence } from './predictions';

type Shade = (x: number, y: number, z: number) => [number, number];
// Lookup sphere: RGB is the lit body, alpha is a white highlight added on top,
// so coloured juice can still flash white like a real wet surface.
function sphere(shade: Shade) {
  const n = 128,
    data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (2 * i) / n - 1,
        y = (2 * j) / n - 1,
        z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      const [body, glint] = shade(x, y, z),
        k = 4 * (i + j * n);
      // Warm key from the upper left, cool fill from the right.
      data[k] = Math.min(255, 255 * body * (1 - x * 0.05));
      data[k + 1] = Math.min(255, 255 * body);
      data[k + 2] = Math.min(255, 255 * body * (1 + x * 0.09));
      data[k + 3] = Math.min(255, 255 * glint);
    }
  const map = new T.DataTexture(data, n, n);
  map.colorSpace = T.SRGBColorSpace;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
const spot = (x: number, y: number, u: number, v: number, k: number) =>
  Math.exp(-((x - u) ** 2 + (y - v) ** 2) * k);
const lit = (x: number, y: number, z: number) =>
  Math.max(0, x * -0.42 + y * 0.72 + z * 0.55);
function shiny(shade: Shade) {
  const m = new T.MeshMatcapMaterial({ matcap: sphere(shade) });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      'vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;',
      'vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb * 1.5 + matcapColor.a;',
    );
  };
  return m;
}
export const wet = () =>
  shiny((x, y, z) => [
    0.3 + 0.5 * lit(x, y, z) + 0.3 * (1 - z) ** 3,
    0.95 * spot(x, y, -0.34, 0.46, 38) + 0.35 * spot(x, y, 0.55, 0.1, 60),
  ]);
const dry = shiny((x, y, z) => [0.3 + 0.62 * lit(x, y, z), 0]);
const glaze = shiny((x, y, z) => [
  0.36 + 0.56 * lit(x, y, z),
  0.4 * spot(x, y, -0.3, 0.5, 16),
]);
const metal = shiny((x, y, z) => [
  0.16 +
    0.6 * lit(x, y, z) +
    0.5 * Math.exp(-((x + 0.3) ** 2) * 60) -
    0.2 * Math.exp(-((y + 0.1) ** 2) * 30),
  0.55 * spot(x, y, -0.3, 0.5, 14) + 0.3 * Math.exp(-((x - 0.7) ** 2) * 90),
]);
// Clear bodies are dark face-on and bright at grazing angles.
const ice = shiny((x, y, z) => [
  0.24 + 0.3 * lit(x, y, z) + 0.65 * (1 - z) ** 1.4,
  0.75 * spot(x, y, -0.3, 0.45, 12) + 0.35 * (1 - z) ** 3,
]);

const random = sequence(0.731);
const R = 0.14;
function hull(w: number, h: number, d: number, n = 11) {
  const points = Array.from({ length: n }, () =>
    new T.Vector3(random() - 0.5, random() - 0.5, random() - 0.5)
      .normalize()
      .multiplyScalar(0.8 + random() * 0.3)
      .multiply(new T.Vector3(w, h, d))
      .multiplyScalar(R),
  );
  return new ConvexGeometry(points);
}
// Wall fragment: a jagged outline with real thickness and the curve of the
// vessel it came from.
function plate(size: number, thick: number, bend: number) {
  const n = 7;
  const outline = Array.from({ length: n }, (_, i) => {
    const a = ((i + (random() - 0.5) * 0.7) / n) * Math.PI * 2,
      r = R * size * (0.65 + random() * 0.6);
    return [r * Math.cos(a), r * Math.sin(a) * 0.78];
  });
  const at = (u: number, v: number, s: number) => [
    u,
    s * thick * R - (bend * u * u) / R,
    v,
  ];
  const p: number[] = [];
  const tri = (...v: number[][]) => v.forEach((q) => p.push(...q));
  for (let i = 0; i < n; i++) {
    const [a, b] = outline[i],
      [c, d] = outline[(i + 1) % n];
    const steps = 2;
    for (const s of [1, -1])
      for (let k = 0; k < steps; k++) {
        const f = k / steps,
          g = (k + 1) / steps;
        const q = [
          at(a * f, b * f, s),
          at(a * g, b * g, s),
          at(c * g, d * g, s),
          at(c * f, d * f, s),
        ];
        if (s < 0) q.reverse();
        tri(q[0], q[2], q[1]);
        if (k) tri(q[0], q[3], q[2]);
        else if (s < 0) tri(q[1], q[3], q[2]);
      }
    tri(at(a, b, 1), at(c, d, 1), at(c, d, -1));
    tri(at(a, b, 1), at(c, d, -1), at(a, b, -1));
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
function pulp() {
  const g = new T.IcosahedronGeometry(R, 1);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const m = mergeVertices(g, 1e-4),
    p = m.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.72 + random() * 0.5;
    p.setXYZ(i, p.getX(i) * k * 1.15, p.getY(i) * k * 0.8, p.getZ(i) * k);
  }
  m.computeVertexNormals();
  return m;
}
// Torn sheet: curls along its length and twists, with ragged ends.
function strip() {
  const g = new T.BoxGeometry(1, 1, 1, 9, 1, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i),
      end = Math.abs(t) > 0.49 ? 0.8 + 0.4 * Math.sin(p.getZ(i) * 9) : 1;
    const a = t * 2.5,
      r = R * 1.25 + p.getY(i) * R * 0.2,
      z = p.getZ(i) * R * (0.95 - 0.5 * Math.abs(t));
    p.setXYZ(
      i,
      r * Math.sin(a * end),
      r * Math.cos(a * end) - R + z * t * 0.9,
      z + t * R * 0.5,
    );
  }
  const flat = g.toNonIndexed();
  flat.deleteAttribute('uv');
  flat.computeVertexNormals();
  return flat;
}
type Part = [T.BufferGeometry, T.Material];
export type Kit = [Part, Part];
const chunk = hull(1.15, 0.9, 1),
  sliver = hull(1.3, 0.45, 0.7, 9),
  curved = plate(1.35, 0.13, 0.22),
  slab = plate(1.5, 0.2, 0.3);
const flesh = wet();
const stone: Kit = [
    [chunk, dry],
    [sliver, dry],
  ],
  fruit: Kit = [
    [pulp(), flesh],
    [slab, flesh],
  ],
  ceramic: Kit = [
    [curved, glaze],
    [sliver, glaze],
  ],
  frozen: Kit = [
    [hull(1.35, 0.7, 0.85, 8), ice],
    [sliver, ice],
  ],
  torn: Kit = [
    [strip(), metal],
    [hull(0.9, 0.5, 0.9, 9), metal],
  ],
  resin: Kit = [
    [chunk, glaze],
    [curved, glaze],
  ];
export const crumb = sliver;
export const milled = new T.DodecahedronGeometry(R);
export const milledSkin = dry;
// Which break belongs to which catalogue item. Everything else is stone.
const special: Record<number, Kit> = {
  9: ceramic,
  19: frozen,
  22: resin,
  24: resin,
  25: resin,
  26: resin,
  28: resin,
  34: ceramic,
  38: ceramic,
  42: torn,
  46: ceramic,
  49: torn,
};
export const kitFor = (id: number, juicy: boolean) =>
  juicy ? fruit : (special[id] ?? stone);
// A few heroes, some medium pieces and a lot of crumbs. Equal sizes read as
// gravel no matter how good each stone looks.
export function sizeOf(i: number) {
  const r = ((i * 29) % 17) / 17;
  if (i % 41 === 5) return 2.3 + r * 0.6;
  if (i % 7 === 2) return 1.2 + r * 0.45;
  return 0.42 + r * r * 0.5;
}
// Domed blob with an uneven shoreline, unit radius, lying on y = 0.
export function puddle() {
  const n = 26,
    p = [0, 0.16, 0],
    index: number[] = [];
  const shore = (a: number) =>
    0.72 +
    0.16 * Math.sin(a * 3 + 1) +
    0.13 * Math.sin(a * 5 + 2.2) +
    0.08 * Math.sin(a * 9);
  for (const [r, y] of [
    [0.72, 0.12],
    [0.94, 0.05],
    [1, 0],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        s = shore(a) * r;
      p.push(s * Math.cos(a), y, s * Math.sin(a));
    }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    index.push(0, 1 + j, 1 + i);
    for (const k of [0, 1]) {
      const a = 1 + k * n + i,
        b = 1 + k * n + j;
      index.push(a, b, b + n, a, b + n, a + n);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export function teardrop() {
  const g = new T.SphereGeometry(0.075, 12, 10).rotateX(Math.PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, -p.getZ(i) / 0.075);
    p.setXYZ(
      i,
      p.getX(i) * (1 - t * 0.55),
      p.getY(i) * (1 - t * 0.55),
      p.getZ(i) * (1 + t * 0.7),
    );
  }
  g.computeVertexNormals();
  return g;
}
