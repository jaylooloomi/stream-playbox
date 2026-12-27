import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import { landing } from './sound';

export type Shell = 'glass' | 'egg';
const V = T.Vector3;
// Shared jittered seams form closed rings. Render and collide the same thin prisms.
export function facets(type: Shell, h: number, random = Math.random) {
  const egg = type === 'egg';
  const profile = egg
    ? Array.from({ length: 10 }, (_, i) => [
        0.5 - 0.5 * Math.cos((i * Math.PI) / 9),
        0.365 * Math.sin((i * Math.PI) / 9),
      ])
    : [
        [0, 0],
        [0, 0.239],
        [0.08, 0.239],
        [0.21, 0.239],
        [0.46, 0.239],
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
        ((i + random() * (egg ? 0.55 : 0.87) + (j % 2) * 0.43) * 2 * Math.PI) /
        n;
      const y = t + (j >= 2 && j <= 4 ? (random() - 0.5) * 0.11 : 0);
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
  pieces: { body: R.RigidBody; basis: T.Matrix4; hit: boolean }[] = [];
  triangles: T.Vector3[][] = [];
  shell?: Shell;
  liquid = new T.Group();

  readonly stream = new T.Group();
  readonly shardMaterial = new T.MeshStandardMaterial({ side: T.DoubleSide });

  readonly batch = new T.InstancedMesh(
    new T.BufferGeometry(),
    this.shardMaterial,
    224,
  );
  private transform = new T.Object3D();
  age = 0;
  private active = false;
  private prepared = 0;
  constructor() {
    // One triangular prism transformed into each panel's local basis.
    const vertices = [-1, 1].flatMap((z) => [
      -1 / 3,
      -1 / 3,
      z,
      2 / 3,
      -1 / 3,
      z,
      -1 / 3,
      2 / 3,
      z,
    ]);
    const g = this.batch.geometry;
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    g.setIndex([
      0, 2, 1, 5, 3, 4, 0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4, 2, 0, 5, 0, 3, 5,
    ]);
    g.computeVertexNormals();
    this.batch.frustumCulled = false;
    this.batch.count = 0;
    this.group.add(this.batch);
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

    for (let i = 0; i < 11; i++) {
      const a = (i - 5) * 0.23;
      const stream = new T.Mesh(
        new T.SphereGeometry(1, 10, 8),
        this.liquid.children[i % 3 === 0 ? 1 : 0] instanceof T.Mesh
          ? (this.liquid.children[i % 3 === 0 ? 1 : 0] as T.Mesh).material
          : undefined,
      );
      stream.position.set(1.85 * Math.sin(a), 0, 1.85 * Math.cos(a));
      this.stream.add(stream);
    }
    this.liquid.add(this.stream);
    this.group.add(this.liquid, this.cracks);
  }
  private random = Math.random;
  reset(shell: Shell | undefined, h: number, random = Math.random) {
    this.random = random;
    this.shell = shell;
    this.age = 0;
    this.active = false;
    this.prepared = 0;
    this.batch.count = 0;
    this.pieces = [];
    this.cracks.visible = this.liquid.visible = false;
    this.cracks.geometry.dispose();
    this.triangles = shell ? facets(shell, h, random) : [];
    const lines = this.triangles
      .slice()
      .sort((a, b) => b[0].y - a[0].y)
      .flatMap(([a, b]) => [a, b]);
    this.cracks.geometry = new T.BufferGeometry().setFromPoints(lines);
    this.cracks.material.color.setHex(shell === 'egg' ? 0x542e14 : 0xd0fff9);
  }
  stress(model: T.Mesh, compression: number) {
    if (!this.shell || this.active) return;
    this.cracks.visible = compression > 0.008;
    this.cracks.position.copy(model.position);
    this.cracks.rotation.copy(model.rotation);
    const grow = 1.036 + compression * 0.07;
    this.cracks.scale.set(grow, 1 - compression, grow);
    this.cracks.geometry.setDrawRange(
      0,
      2 *
        Math.floor(
          this.triangles.length *
            compression *
            (this.shell === 'glass' ? 18 : 7),
        ),
    );
  }
  break() {
    this.active = true;
    this.cracks.visible = false;
    const egg = this.shell === 'egg';

    this.liquid.visible = egg;
    Object.assign(this.shardMaterial, {
      transparent: !egg,
      opacity: egg ? 1 : 0.72,
      roughness: egg ? 0.6 : 0.09,
    });
    this.shardMaterial.color.setHex(egg ? 0xe2b985 : 0x39dfc6);
    this.shardMaterial.needsUpdate = true;
    for (const { body } of this.pieces) body.setEnabled(true);
  }
  prepare(
    world: R.World,
    model: T.Mesh,
    h: number,
    compression: number,
    finish: boolean,
  ) {
    if (this.active || this.prepared === this.triangles.length) return;
    const egg = this.shell === 'egg';
    const origin = model.position.clone();
    origin.y = h * (1 - compression) * 0.5;
    const stop = finish
      ? this.triangles.length
      : Math.min(this.prepared + 5, this.triangles.length);
    while (this.prepared < stop) {
      const triangle = this.triangles[this.prepared++];
      const pts = triangle.map((v) =>
        v
          .clone()
          .multiply(new V(1, 1 - compression, 1))
          .applyQuaternion(model.quaternion)
          .add(origin),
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

      const basis = new T.Matrix4().makeBasis(
        pts[1].clone().sub(pts[0]).multiplyScalar(0.97),
        pts[2].clone().sub(pts[0]).multiplyScalar(0.97),
        normal,
      );

      const speed = egg ? 2.4 + this.random() * 3 : 3.7 + this.random() * 4;
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setEnabled(false)
          .setTranslation(center.x, center.y, center.z)
          .setLinvel(
            center.x * speed,
            this.random() * (egg ? 1 : 2.8),
            center.z * speed,
          )
          .setAngvel({
            x: 12 * this.random() - 6,
            y: 8 * this.random(),
            z: 9 * this.random() - 5,
          })
          .setCcdEnabled(true),
      );
      world.createCollider(
        // At separation the fresh cuts share edges. Keep CCD against the
        // steel but avoid resolving every neighbouring seam as an impact.
        collider
          .setRestitution(egg ? 0.1 : 0.32)
          .setFriction(0.55)
          .setCollisionGroups((2 << 16) | 1),
        body,
      );
      this.pieces.push({ body, basis, hit: false });
    }
  }
  update(muted: boolean, track?: (index: number, x: number) => void) {
    if (!this.active) return;
    this.age++;
    const t = 1 - Math.exp(-this.age / 14);

    this.liquid.children[0].scale.set(1.83 * t, 0.034, 1.87 * t);
    this.stream.children.forEach((m, i) => {
      const d = Math.min(1, Math.max(0, (this.age - 35 - i * 2) / 32));
      const length = d * (0.12 + 0.22 * Math.sin(i * 7) ** 2);
      m.visible = d > 0;
      m.position.y = -length / 2;
      m.scale.set(0.045 + d * 0.048, length / 2 + 0.025, 0.055);
    });

    this.liquid.children[1].scale.set(
      1.19 * t,
      0.047 + 0.36 * (1 - t),
      1.37 * t,
    );
    let sounded = false,
      index = 0;
    this.batch.count = this.pieces.length;
    this.batch.instanceMatrix.needsUpdate = true;
    for (const p of this.pieces) {
      // Rejoin the shard collision group in four interleaved batches.
      if (this.age === 7 + (index % 4))
        p.body.collider(0).setCollisionGroups((2 << 16) | 3);
      const pos = p.body.translation();
      track?.(index, pos.x);

      this.transform.position.copy(pos);
      this.transform.quaternion.copy(p.body.rotation());
      this.transform.updateMatrix();
      this.batch.setMatrixAt(index++, this.transform.matrix.multiply(p.basis));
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
