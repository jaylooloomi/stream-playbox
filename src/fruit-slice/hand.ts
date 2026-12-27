import * as THREE from 'three';

/** 右手骨架：手心朝下、指尖朝 -z、拇指在 -x。單位約為「手掌寬 1」。 */
type Bone = [a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const FINGERS = [
  { root: v(-0.42, 0.02, -0.25), spread: -0.1, size: [0.46, 0.3, 0.22], r: 0.135 },
  { root: v(-0.14, 0.05, -0.33), spread: -0.02, size: [0.52, 0.34, 0.23], r: 0.138 },
  { root: v(0.14, 0.03, -0.28), spread: 0.05, size: [0.48, 0.31, 0.22], r: 0.13 },
  { root: v(0.4, -0.03, -0.12), spread: 0.14, size: [0.37, 0.23, 0.2], r: 0.112 },
];
/** 各指節累積下彎角度，像捧東西一樣微微收攏 */
const CURL = [0.2, 0.62, 0.95];

function skeleton(): { palm: Bone[]; digits: Bone[]; nails: { at: THREE.Vector3; dir: THREE.Vector3; r: number }[] } {
  const palm: Bone[] = [];
  const digits: Bone[] = [];
  const nails: { at: THREE.Vector3; dir: THREE.Vector3; r: number }[] = [];
  const digit = (points: THREE.Vector3[], r: number) => {
    for (let i = 0; i < points.length - 1; i++) digits.push([points[i], points[i + 1], r * (1 - i * 0.09), r * (1 - (i + 1) * 0.09)]);
    const [p, q] = points.slice(-2);
    nails.push({ at: q.clone(), dir: q.clone().sub(p).normalize(), r: r * 0.75 });
  };
  for (const { root, spread, size, r } of FINGERS) {
    palm.push([v(root.x * 0.5, 0, 0.9), root, 0.2, 0.185]);
    const points = [root];
    size.forEach((length, i) => {
      const dir = v(Math.sin(spread) * Math.cos(CURL[i]), -Math.sin(CURL[i]), -Math.cos(spread) * Math.cos(CURL[i]));
      points.push(points[i].clone().addScaledVector(dir, length));
    });
    digit(points, r);
  }
  palm.push([v(-0.22, -0.08, 0.85), v(-0.5, -0.12, 0.42), 0.2, 0.19]);
  digit([v(-0.5, -0.12, 0.42), v(-0.72, -0.2, 0.08), v(-0.76, -0.3, -0.2)], 0.155);
  palm.push([v(0, 0, 0.9), v(0, 0.02, 1.5), 0.25, 0.27], [v(0, 0.02, 1.5), v(0, 0.04, 2.9), 0.27, 0.36]);
  return { palm, digits, nails };
}

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** 用圓滑融合的膠囊描述手的外形，再取等值面成網格，關節與虎口才會自然相連。 */
export function buildHandGeometry(cell = 0.055): THREE.BufferGeometry {
  const { palm, digits } = skeleton();
  const bones = [...palm.map((b) => ({ b, k: 0.16 })), ...digits.map((b) => ({ b, k: 0.055 }))].map(({ b: [a, b, ra, rb], k }) => {
    const d = b.clone().sub(a);
    return { ax: a.x, ay: a.y, az: a.z, dx: d.x, dy: d.y, dz: d.z, l: d.lengthSq(), ra, rb, k };
  });
  const field = (x: number, y: number, z: number) => {
    let best = 9;
    for (const s of bones) {
      const [px, py, pz] = [x - s.ax, y - s.ay, z - s.az];
      const t = Math.min(1, Math.max(0, (px * s.dx + py * s.dy + pz * s.dz) / s.l));
      const d = Math.hypot(px - s.dx * t, py - s.dy * t, pz - s.dz * t) - (s.ra + (s.rb - s.ra) * t);
      best = smin(best, d, s.k);
    }
    return best;
  };
  const min = [-1.05, -1.25, -1.55];
  const n = [1.8, 1.75, 4.2].map((size) => Math.ceil(size / cell));
  const [nx, ny, nz] = n;
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const value = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) value[id(i, j, k)] = field(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);

  // surface nets：每個跨越表面的格子放一個頂點，再把相鄰格子連成四邊形
  const vertex = new Int32Array(value.length).fill(-1);
  const position: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  const tips = [...digits.filter((_, i) => i % 3 === 2 || i === digits.length - 1).map(([, b]) => b), ...FINGERS.map((f) => f.root)];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let [x, y, z, hits] = [0, 0, 0, 0];
        for (let e = 0; e < 12; e++) {
          const axis = e >> 2;
          const c = [0, 0, 0];
          c[(axis + 1) % 3] = e & 1;
          c[(axis + 2) % 3] = (e >> 1) & 1;
          const a = value[id(i + c[0], j + c[1], k + c[2])];
          const o = [...c];
          o[axis] = 1;
          const b = value[id(i + o[0], j + o[1], k + o[2])];
          if (a < 0 === b < 0) continue;
          c[axis] = a / (a - b);
          x += c[0];
          y += c[1];
          z += c[2];
          hits++;
        }
        if (!hits) continue;
        const p = v(min[0] + (i + x / hits) * cell, min[1] + (j + y / hits) * cell, min[2] + (k + z / hits) * cell);
        const e = 0.02;
        const g = v(field(p.x + e, p.y, p.z) - field(p.x - e, p.y, p.z), field(p.x, p.y + e, p.z) - field(p.x, p.y - e, p.z), field(p.x, p.y, p.z + e) - field(p.x, p.y, p.z - e)).normalize();
        vertex[id(i, j, k)] = position.length / 3;
        position.push(p.x, p.y, p.z);
        normal.push(g.x, g.y, g.z);
        // 指尖與指節血色較紅
        const flush = Math.max(...tips.map((t) => Math.max(0, 1 - t.distanceTo(p) / 0.26)));
        color.push(1, 1 - 0.17 * flush, 1 - 0.2 * flush);
      }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const inside = value[id(i, j, k)] < 0;
        const quad = (other: number, a: number, b: number, c: number, d: number) => {
          if (inside === value[other] < 0) return;
          if (inside) index.push(a, b, c, a, c, d);
          else index.push(a, c, b, a, d, c);
        };
        const at = (x: number, y: number, z: number) => vertex[id(x, y, z)];
        quad(id(i + 1, j, k), at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k));
        quad(id(i, j + 1, k), at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1));
        quad(id(i, j, k + 1), at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k));
      }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}

/** 一雙手（左手為右手的鏡像），含指甲與袖子。 */
export function makeHands(): { right: THREE.Group; left: THREE.Group } {
  const right = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    right.add(mesh);
    return mesh;
  };
  add(buildHandGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xe9ae88, vertexColors: true, roughness: 0.52, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xff9a80) }));
  const nail = new THREE.SphereGeometry(1, 14, 10);
  const polish = new THREE.MeshPhysicalMaterial({ color: 0xf6c3b4, roughness: 0.25, clearcoat: 0.6 });
  for (const { at, dir, r } of skeleton().nails) {
    const up = v(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
    const mesh = add(nail, polish);
    mesh.position.copy(at).addScaledVector(up, r * 0.78).addScaledVector(dir, r * 0.35);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(dir), up, dir));
    mesh.scale.set(r * 0.72, r * 0.3, r * 0.95);
  }
  // 袖口有翻摺厚度，手臂末端永遠藏在袖子裡
  const profile = [[0.36, 1.98], [0.42, 1.9], [0.48, 1.94], [0.5, 2.2], [0.49, 2.36], [0.46, 2.4], [0.5, 2.6], [0.6, 4.2], [0.68, 7]].map(([r, z]) => new THREE.Vector2(r, z));
  add(new THREE.LatheGeometry(profile, 36).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.9, side: THREE.DoubleSide }));
  const left = new THREE.Group();
  const mirror = right.clone();
  mirror.scale.x = -1;
  left.add(mirror);
  const outer = new THREE.Group();
  outer.add(right);
  return { right: outer, left };
}
