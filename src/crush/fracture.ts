import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import { landing } from './sound';

export type Shell = 'glass' | 'egg';
const V = T.Vector3;
// Shared jittered seams form closed rings. Render and collide the same thin prisms.
export function facets(type: Shell, h: number) {
  const egg = type === 'egg';
  const profile = egg
    ? Array.from({ length: 10 }, (_, i) => [
        0.5 - 0.5 * Math.cos((i * Math.PI) / 9),
        0.365 * Math.sin((i * Math.PI) / 9),
      ])
    : [
        [0, 0],
        [0, 0.239],
        [0.16, 0.239],
        [0.32, 0.239],
        [0.48, 0.239],
        [0.61, 0.239],
        [0.79, 0.097],
        [0.94, 0.097],
        [1, 0.11],
        [1, 0],
      ];
  const n = egg ? 12 : 14;
  const rings = profile.map(([t, r], j) =>
    Array.from({ length: n }, (_, i) => {
      const angle =
        ((i + Math.random() * 0.55 + (j % 2) * 0.43) * 2 * Math.PI) / n;
      const y = t + (j >= 2 && j <= 4 ? (Math.random() - 0.5) * 0.11 : 0);
      return new V(
        Math.cos(angle) * r * h,
        (y - 0.5) * h,
        Math.sin(angle) * r * h,
      );
    }),
  );
  const triangles: T.Vector3[][] = [];
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n,
        a = rings[j - 1],
        b = rings[j];
      if (j > 1) triangles.push([a[i], a[k], b[i]]);
      if (j < rings.length - 1) triangles.push([b[i], a[k], b[k]]);
    }
  return triangles;
}
export class Fracture {
  group = new T.Group();
  cracks = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xffffff }),
  );
  pieces: { body: R.RigidBody; mesh: T.Mesh; hit: boolean }[] = [];
  triangles: T.Vector3[][] = [];
  shell?: Shell;
  liquid = new T.Group();
  age = 0;
  constructor() {
    for (let i = 0; i < 2; i++) {
      const m = new T.Mesh(
        new T.SphereGeometry(1, 40, 16),
        new T.MeshPhysicalMaterial({
          color: i ? 0xffa000 : 0xfff3cf,
          roughness: 0.17,
          transparent: !i,
          opacity: i ? 1 : 0.64,
          clearcoat: 1,
        }),
      );
      m.position.set(i ? 0.23 : 0, i ? 0.05 : 0.016, i ? 0.16 : 0);
      this.liquid.add(m);
    }
    this.group.add(this.liquid, this.cracks);
  }
  reset(shell: Shell | undefined, h: number) {
    this.shell = shell;
    this.age = 0;
    for (const p of this.pieces) {
      this.group.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as T.Material).dispose();
    }
    this.pieces = [];
    this.cracks.visible = this.liquid.visible = false;
    this.cracks.geometry.dispose();
    this.triangles = shell ? facets(shell, h) : [];
    const lines = this.triangles
      .slice()
      .sort((a, b) => b[0].y - a[0].y)
      .flatMap(([a, b]) => [a, b]);
    this.cracks.geometry = new T.BufferGeometry().setFromPoints(lines);
    this.cracks.material.color.setHex(shell === 'egg' ? 0x542e14 : 0xd0fff9);
  }
  stress(model: T.Mesh, compression: number) {
    if (!this.shell || this.pieces.length) return;
    this.cracks.visible = compression > 0.015;
    this.cracks.position.copy(model.position);
    this.cracks.rotation.copy(model.rotation);
    this.cracks.scale.set(1.025, 1 - compression, 1.025);
    this.cracks.geometry.setDrawRange(
      0,
      2 * Math.floor(this.triangles.length * compression * 7),
    );
  }
  break(world: R.World, model: T.Mesh, compression: number) {
    this.cracks.visible = false;
    const egg = this.shell === 'egg';
    this.liquid.visible = egg;
    for (const triangle of this.triangles) {
      const pts = triangle.map((v) =>
        v
          .clone()
          .multiply(new V(1, 1 - compression, 1))
          .applyQuaternion(model.quaternion)
          .add(model.position),
      );
      const center = pts
        .reduce((a, b) => a.add(b), new V())
        .multiplyScalar(1 / 3);
      const normal = new T.Triangle(...pts)
        .getNormal(new V())
        .multiplyScalar(egg ? 0.009 : 0.013);
      const vertices = [-1, 1].flatMap((s) =>
        pts.flatMap((v) =>
          v
            .clone()
            .sub(center)
            .multiplyScalar(0.97)
            .addScaledVector(normal, s)
            .toArray(),
        ),
      );
      const collider = R.ColliderDesc.convexHull(new Float32Array(vertices));
      if (!collider) continue;
      const g = new T.BufferGeometry()
        .setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
        .setIndex([
          0, 1, 2, 5, 4, 3, 0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 2, 5, 0, 0, 5,
          3,
        ]);
      g.computeVertexNormals();
      const m = new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          color: egg ? 0xffe4ba : 0x39dfc6,
          roughness: egg ? 0.56 : 0.09,
          transparent: !egg,
          opacity: egg ? 1 : 0.78,
          side: T.DoubleSide,
        }),
      );
      this.group.add(m);
      const speed = 1 + Math.random() * 3;
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(center.x, center.y, center.z)
          .setLinvel(center.x * speed, Math.random() * 0.6, center.z * speed)
          .setAngvel({
            x: 12 * Math.random() - 6,
            y: 8 * Math.random(),
            z: 9 * Math.random() - 5,
          })
          .setCcdEnabled(true),
      );
      world.createCollider(
        collider.setRestitution(egg ? 0.1 : 0.32).setFriction(0.55),
        body,
      );
      this.pieces.push({ body, mesh: m, hit: false });
    }
  }
  update(muted: boolean) {
    if (!this.pieces.length) return;
    this.age++;
    const t = 1 - Math.exp(-this.age / 14);
    this.liquid.children[0].scale.set(1.48 * t, 0.028, 1.22 * t);
    this.liquid.children[1].scale.set(
      0.69 * t,
      0.05 + 0.36 * (1 - t),
      0.57 * t,
    );
    let sounded = false;
    for (const p of this.pieces) {
      const pos = p.body.translation();
      p.mesh.position.copy(pos);
      p.mesh.quaternion.copy(p.body.rotation());
      if (!p.hit && pos.y < 0.09) {
        p.hit = true;
        if (!muted && !sounded && this.age > 5 && Math.abs(pos.x) < 1.8) {
          landing(this.shell === 'egg', pos.x * 0.55);
          sounded = true;
        }
      }
    }
  }
}
