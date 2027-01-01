import * as T from 'three';
export const cube = new T.BoxGeometry(),
  diamond = new T.OctahedronGeometry(0.5),
  ball = new T.SphereGeometry(0.5, 14, 10),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  taper = new T.CylinderGeometry(0.34, 0.5, 1, 10),
  spike = new T.ConeGeometry(0.5, 1, 8);
const ring = new T.TorusGeometry(0.48, 0.02, 6, 24);
export const stone = (color: number, metalness = 0.12) =>
  new T.MeshStandardMaterial({
    color,
    roughness: 0.45,
    metalness,
    flatShading: false,
  });
export const gold = stone(0xdba252, 0.48),
  bronze = stone(0xcf7632, 0.42),
  ivory = stone(0xe8d5b0),
  basalt = stone(0x2c2430),
  voidMat = stone(0x131322),
  silk = stone(0x142142);
export const lava = new T.MeshBasicMaterial({ color: 0xff6011 }),
  ice = new T.MeshBasicMaterial({ color: 0x60faff });
export function part(
  o: T.Object3D,
  g: T.BufferGeometry,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const a = new T.Mesh(g, m);
  a.position.set(x, y, z);
  a.scale.set(w, h, d);
  o.add(a);
  return a;
}
function joint(o: T.Object3D, x: number, y: number, z: number) {
  const a = new T.Group();
  o.add(a);
  a.position.set(x, y, z);
  return a;
}
const V = T.Vector3,
  pi = Math.PI;
type Node = T.Object3D;
type Mat = T.Material;
type Row = [number, number, number, number?, number?];
const bone = stone(0xf9e1bd),
  hair = stone(0xb08d64),
  iron = stone(0x191723),
  azure = stone(0x075da4, 0.34);
// Veins and mineral speckling use a shared repeatable stone texture.
function patina() {
  const n = 256,
    data = new Uint8Array(n * n * 4);
  let seed = 91;
  for (let i = 0; i < n * n; i++) {
    const u = ((i % n) / n) * 2 * pi,
      v = (Math.floor(i / n) / n) * 2 * pi;
    const f = Math.sin(
      u * 4 +
        v * 3 +
        1.3 * Math.sin(5 * v + 3 * u) +
        0.3 * Math.cos(12 * u + 17 * v),
    );
    seed = (seed * 16807) % 2147483647;
    const value =
      202 +
      (seed / 2147483647) * 47 -
      39 * Math.exp(-Math.abs(f) * 21) +
      5 * Math.cos(v * 7 - u);
    data.set([value, value, value, 255], 4 * i);
  }
  const tex = new T.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
const mineral = patina();
for (const material of [ivory, basalt, iron, silk, bone, hair]) {
  material.map = mineral;
  material.bumpMap = mineral;
  material.bumpScale = 0.007;
}
for (const material of [gold, bronze]) {
  material.roughness = 0.31;
  material.metalness = 0.42;
}
const cuts = new Map<string, T.BufferGeometry>();
function shape(key: string, make: () => T.BufferGeometry) {
  if (!cuts.has(key)) cuts.set(key, make());
  return cuts.get(key)!;
}
// Cross sections describe height, left/right radius, depth, and optional offsets.
function loft(o: Node, m: Mat, rows: Row[], n = 12, folds = 0) {
  const geo = shape(JSON.stringify([rows, n, folds]), () => {
    const p = [],
      idx = [],
      uv = [];
    for (let j = 0; j < rows.length; j++) {
      const [y, a, b, z = 0, x = 0] = rows[j];
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          theta = u * pi * 2,
          f = 1 + folds * Math.cos(theta * 10);
        p.push(x + a * f * Math.sin(theta), y, z + b * f * Math.cos(theta));
        uv.push(u, j / (rows.length - 1));
        const k = j * (n + 1) + i;
        if (i < n && j > 0) idx.push(k - n - 1, k - n, k, k, k - n, k + 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
  return part(o, geo, m, 0, 0, 0, 1, 1, 1);
}
type Point = [number, number, number];
function cord(o: Node, m: Mat, r: number, ...points: Point[]) {
  const geo = shape(
    JSON.stringify([points, r]),
    () =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((a) => new V(...a))),
        points.length * 3,
        r,
        5,
      ),
  );
  return part(o, geo, m, 0, 0, 0, 1, 1, 1);
}
function plate(o: Node, m: Mat, xy: number[], z: number, thick = 0.014) {
  const geo = shape(JSON.stringify([xy, thick]), () => {
    const s = new T.Shape();
    for (let j = 0; j < xy.length; j += 2)
      if (j) s.lineTo(xy[j], xy[j + 1]);
      else s.moveTo(xy[j], xy[j + 1]);
    s.closePath();
    return new T.ExtrudeGeometry(s, {
      depth: thick,
      bevelSegments: 1,
      bevelSize: 0.003,
      bevelThickness: 0.003,
    });
  });
  return part(o, geo, m, 0, 0, z, 1, 1, 1);
}
function oval(
  o: Node,
  m: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return part(o, ball, m, x, y, z, w, h, d);
}
function band(
  o: Node,
  m: Mat,
  y: number,
  r: number,
  d: number,
  h = 0.015,
  z = 0,
) {
  return part(o, tube, m, 0, y, z, 2 * r, h, 2 * d);
}
function jewel(o: Node, edge: Mat, gem: Mat, y: number, z: number, w = 0.09) {
  part(o, diamond, edge, 0, y, z, w, w * 1.61, w * 0.56);
  part(o, diamond, gem, 0, y, z + w * 0.2, w * 0.65, w * 1.09, w * 0.47);
}
function star(
  o: Node,
  m: Mat,
  r: number,
  points: number,
  z: number,
  inner = 0.6,
) {
  const xy = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i * pi) / points,
      l = i % 2 ? r * inner : r;
    xy.push(Math.sin(a) * l, Math.cos(a) * l);
  }
  return plate(o, m, xy, z, 0.009);
}
function battlements(o: Node, rock: Mat, edge: Mat, y: number, r: number) {
  band(o, rock, y, r, r, 0.09);
  band(o, edge, y - 0.043, r * 1.01, r * 1.01, 0.014);
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4;
    part(
      o,
      cube,
      rock,
      r * 0.83 * Math.sin(a),
      y + 0.068,
      r * 0.83 * Math.cos(a),
      0.39 * r,
      0.056,
      0.314 * r,
    ).rotation.y = a;
  }
}
function arch(
  o: Node,
  edge: Mat,
  fill: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const pane = joint(o, x, y, z);
  const outline = [
    -w,
    -h,
    w,
    -h,
    w,
    h * 0.53,
    w * 0.72,
    h * 0.775,
    0,
    h,
    -w * 0.72,
    h * 0.775,
    -w,
    h * 0.53,
  ];
  plate(pane, edge, outline, 0, 0.006);
  plate(pane, fill, outline, 0.009, 0.005).scale.set(0.76, 0.88, 1);
  part(pane, cube, edge, 0, -h * 0.2, 0.018, 0.007, h * 1.28, 0.007);
}
export {
  joint,
  V,
  pi,
  bone,
  hair,
  iron,
  azure,
  ring,
  shape,
  loft,
  cord,
  plate,
  oval,
  band,
  jewel,
  star,
  battlements,
  arch,
};
export type { Node, Mat, Point };
