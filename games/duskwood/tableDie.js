import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const dots = [
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
const up = new T.Vector3(0, 1, 0);
export const normals = [
  up,
  new T.Vector3(1, 0, 0),
  new T.Vector3(0, 0, 1),
  new T.Vector3(0, 0, -1),
  new T.Vector3(-1, 0, 0),
  new T.Vector3(0, -1, 0),
];
export const landing = (face) =>
  new T.Quaternion().setFromUnitVectors(normals[face - 1], up);
export const impacts = [0.44, 0.72, 0.9, 1.02, 1.1];
export const duration = 1460;
const die = new T.Group();
const shadow = new T.Mesh(
  new T.CircleGeometry(0.55, 32),
  new T.MeshBasicMaterial({
    color: 0x130510,
    transparent: true,
    depthWrite: false,
  }),
);
shadow.rotation.x = -Math.PI / 2;
const sparks = new T.Group();
const group = new T.Group();
group.add(die, shadow, sparks);
group.visible = false;
export function installDie(scene) {
  scene.add(group);
  const body = new T.Mesh(
    new RoundedBoxGeometry(0.84, 0.84, 0.84, 4, 0.09),
    new T.MeshStandardMaterial({
      color: 0xffe2af,
      roughness: 0.32,
      emissive: 0x28180b,
    }),
  );
  die.add(body);
  const dot = new T.SphereGeometry(0.067, 12, 8);
  const inks = [0x9a1215, 0x231324].map(
    (color) => new T.MeshBasicMaterial({ color }),
  );
  dots.forEach((points, i) => {
    const face = new T.Group();
    face.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normals[i]);
    die.add(face);
    for (const j of points) {
      const pip = new T.Mesh(dot, inks[+!!i]);
      pip.scale.z = 0.16;
      pip.position.set(
        ((j % 3) - 1) * 0.22,
        (Math.floor(j / 3) - 1) * 0.22,
        0.42,
      );
      face.add(pip);
    }
  });
  const spark = new T.OctahedronGeometry(0.035);
  const light = new T.MeshBasicMaterial({ color: 0xffdb73 });
  for (let i = 0; i < 14; i++) sparks.add(new T.Mesh(spark, light));
}
let flight, gesture;
export function aimDie(dx, dy, elapsed) {
  gesture = {
    side: T.MathUtils.clamp(dx / Math.max(20, dy), -1, 1),
    power: T.MathUtils.clamp(dy / Math.max(40, elapsed), .35, 1.4),
  };
}
export function clearDie() {
  gesture = null;
  flight = null;
  group.visible = false;
}
export function tossDie(s) {
  const free = [
    31,
    30,
    32,
    40,
    22,
    39,
    41,
    21,
    23,
    ...Array.from({ length: 63 }, (_, i) => i),
  ].find((i) => !s.terrain.has(i) && !s.units.some((u) => u.p === i));
  flight = {
    start: performance.now(),
    x: (free % 9) - 4,
    z: Math.floor(free / 9) - 3,
    sign: s.side ? -1 : 1,
    drift: gesture ? gesture.side * 2.6 : s.side ? -2.1 : 2.1,
    power: gesture?.power ?? 1,
    end: landing(s.roll),
  };
  gesture = null;
  group.visible = true;
}
export function animateDie() {
  if (!flight) return;
  const { start, x, z, sign, end, drift, power } = flight;
  const t = (performance.now() - start) / 1000;
  if (t >= duration / 1000) return clearDie();
  const r = Math.max(0, 1 - t / 1.1);
  const spin = r * r * Math.PI * 4 * power;
  die.quaternion
    .setFromEuler(new T.Euler(spin, spin * 0.35, sign * spin * 0.75))
    .multiply(end);
  const scale = Math.min(1, (1.46 - t) / 0.18);
  die.scale.setScalar(scale);
  const m = die.matrix;
  die.updateMatrix();
  const support =
    0.42 *
    (Math.abs(m.elements[1]) +
      Math.abs(m.elements[5]) +
      Math.abs(m.elements[9]));
  let prev = 0,
    next = 0;
  for (const hit of impacts) {
    next = hit;
    if (t < hit) break;
    prev = hit;
  }
  const height =
    t < 0.44
      ? (1 - t / 0.44) * (1.15 + 6 * t)
      : Math.max(0, 20 * (t - prev) * (next - t));
  die.position.set(
    x - drift * r * r,
    0.105 + support + height * power,
    z + (1.6 + 1.25 * power) * r * r,
  );
  shadow.position.copy(die.position);
  shadow.position.y = 0.102;
  shadow.material.opacity = 0.55 / (1 + height * 3);
  shadow.scale.setScalar(scale);
  const age = t - prev;
  sparks.visible = prev > 0 && age < 0.23;
  if (sparks.visible)
    sparks.children.forEach((p, i) => {
      const a = i * 2.4,
        d = 0.34 + age * 3;
      p.position.set(
        x - drift * (1 - prev / 1.1) ** 2 + d * Math.cos(a),
        0.15 + age * (0.23 - age) * (10 + i),
        z + (1.6 + 1.25 * power) * (1 - prev / 1.1) ** 2 + d * Math.sin(a),
      );
      p.scale.setScalar(1 - age / 0.23);
    });
}
