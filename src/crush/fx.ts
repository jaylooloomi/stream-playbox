import * as T from 'three';
import { alloy } from './alloy';
import { wet as glossy, teardrop, puddle, crumb, milledSkin } from './shards';

const COUNT = 150;
const JUNK: [number, number, number, number][] = [
  [0x3b434d, 0.42, 0.07, 0.62],
  [0x2fa35c, 0.34, 0.03, 0.3],
  [0x2fa35c, 0.2, 0.03, 0.44],
  [0xe8b23a, 0.24, 0.03, 0.06],
  [0xe8b23a, 0.06, 0.03, 0.26],
  [0x20262d, 0.13, 0.09, 0.13],
  [0x20262d, 0.13, 0.09, 0.13],
  [0xcfd8df, 0.3, 0.035, 0.05],
  [0xcfd8df, 0.05, 0.035, 0.36],
  [0xd6452f, 0.08, 0.05, 0.12],
];
const CARDS = 10;
function picture(draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  draw(canvas.getContext('2d')!);
  return new T.CanvasTexture(canvas);
}
const glow = (stops: [number, number][]) =>
  picture((c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
// Sheet of liquid breaking into beads, thrown outwards from the lower edge.
const sheet = () =>
  picture((c) => {
    c.fillStyle = '#fff';
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI * (0.12 + (0.76 * i) / 14),
        reach = 34 + ((i * 37) % 26),
        x = 64 + Math.cos(a) * reach,
        y = 112 + Math.sin(a) * reach * 1.5;
      c.beginPath();
      c.moveTo(64 + Math.cos(a - 0.13) * 16, 118);
      c.quadraticCurveTo(64 + Math.cos(a) * 26, 112 + Math.sin(a) * 30, x, y);
      c.quadraticCurveTo(
        64 + Math.cos(a) * 30,
        112 + Math.sin(a) * 24,
        64 + Math.cos(a + 0.13) * 16,
        118,
      );
      c.fill();
      c.beginPath();
      c.arc(x, y, 2 + (i % 4), 0, 7);
      c.fill();
    }
  });
// Decorative ejecta only. Predictions never count these particles, so the
// burst is always symmetric and never hints at a winning side.
export class Burst {
  group = new T.Group();
  private chips: T.InstancedMesh;
  private ring: T.Mesh<T.RingGeometry, T.MeshBasicMaterial>;
  private p = new Float32Array(COUNT * 3);
  private v = new Float32Array(COUNT * 3);
  private size = new Float32Array(COUNT);
  private age = 9;
  private wet = false;
  private drops: T.InstancedMesh;
  private junk: T.InstancedMesh;
  private splats: T.InstancedMesh;
  private cards: T.Sprite[] = [];
  private sheet = new T.SpriteMaterial({ map: sheet(), depthWrite: false });
  private dust = new T.SpriteMaterial({
    map: glow([
      [0, 0.6],
      [0.5, 0.25],
      [1, 0],
    ]),
    depthWrite: false,
  });
  private blaze = new T.Sprite(
    new T.SpriteMaterial({
      map: glow([
        [0, 1],
        [0.2, 0.7],
        [1, 0],
      ]),
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  private dummy = new T.Object3D();
  constructor() {
    // Glossy beads for juice. They stretch in flight and flatten on landing.
    this.drops = new T.InstancedMesh(
      teardrop(),
      glossy(),
      COUNT,
    );
    this.splats = new T.InstancedMesh(puddle(), this.drops.material, COUNT);
    this.splats.frustumCulled = false;
    for (let i = 0; i < CARDS; i++) {
      const card = new T.Sprite(this.dust);
      this.cards.push(card);
      this.group.add(card);
    }
    this.blaze.position.y = 0.55;
    this.group.add(this.splats, this.blaze);
    // Machined internals for electronics: battery, boards, camera, screws.
    this.junk = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      alloy(0xffffff),
      JUNK.length,
    );
    JUNK.forEach(([color], i) => this.junk.setColorAt(i, new T.Color(color)));
    this.drops.frustumCulled = this.junk.frustumCulled = false;
    this.chips = new T.InstancedMesh(
      crumb,
      milledSkin,
      COUNT,
    );
    this.chips.frustumCulled = false;
    this.ring = new T.Mesh(
      new T.RingGeometry(0.955, 1, 72).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      }),
    );
    this.group.add(this.chips, this.drops, this.junk, this.ring);
    const c = new T.Color(1, 1, 1);
    for (let i = 0; i < COUNT; i++) {
      this.chips.setColorAt(i, c);
      this.drops.setColorAt(i, c);
      this.splats.setColorAt(i, c);
    }
    this.group.visible = false;
  }
  fire(
    color: number,
    pale: boolean,
    wet: boolean,
    count: number,
    electronic = false,
  ) {
    this.wet = wet;
    const active = wet ? this.drops : this.chips;
    this.chips.count = wet ? 0 : Math.min(COUNT, count);
    this.drops.count = wet ? Math.min(COUNT, count) : 0;
    this.splats.count = this.drops.count;
    this.junk.count = electronic && count ? JUNK.length : 0;
    const c = new T.Color(),
      base = new T.Color(color),
      // Pale juice has to stay luminous or it reads as mud.
      body = base.g > 0.3 ? 0.95 : 0.55;
    for (let i = 0; i < COUNT; i++) {
      // Mirror pairs keep left and right equal.
      const pair = i >> 1,
        side = i % 2 ? -1 : 1;
      const a = pair * 2.399,
        speed = 3.4 + 5.2 * Math.random();
      const x = Math.abs(Math.cos(a)) * side,
        z = Math.sin(a);
      this.p.set([x * 1.45, 0.16 + Math.random() * 0.2, z * 1.45], i * 3);
      this.v.set(
        [x * speed, 1.6 + Math.random() * (wet ? 5.4 : 4.4), z * speed],
        i * 3,
      );
      this.size[i] = 0.35 + Math.random() ** 2 * (wet ? 1.05 : 1.1);
      if (wet) {
        c.copy(base).multiplyScalar(body + Math.random() * 0.35);
        this.splats.setColorAt(i, c);
      } else
        c.copy(base).lerp(
          new T.Color(0xffffff),
          pale ? 0.35 + Math.random() * 0.6 : Math.random() * 0.24,
        );
      active.setColorAt(i, c);
    }
    active.instanceColor!.needsUpdate = true;
    this.splats.instanceColor!.needsUpdate = true;
    this.sheet.color.copy(base).multiplyScalar(0.75);
    this.dust.color.copy(base).lerp(new T.Color(0xcfc8bd), 0.7);
    this.cards.forEach((card) => {
      card.visible = count > 0;
      card.material = wet ? this.sheet : this.dust;
      card.center.set(0.5, wet ? 0.1 : 0.5);
    });
    this.blaze.material.color.copy(base).lerp(new T.Color(0xfff1d0), 0.75);
    this.ring.material.color.copy(base).lerp(new T.Color(0xffffff), 0.6);
    this.age = 0;
    this.group.visible = true;
  }
  clear() {
    this.age = 9;
    this.group.visible = false;
  }
  // Platen, machine bed, then the workshop floor.
  private level(x: number, z: number, platen: number) {
    if (x * x + z * z < 3.35) return platen;
    return Math.abs(x) < 2.5 && Math.abs(z) < 1.95 ? -0.3 : -0.71;
  }
  update(dt: number, floor: number) {
    if (!this.group.visible) return;
    this.age += dt;
    // Juice stays on the steel until the next item. Dry dust fades out.
    if (this.age > 1.5 && !this.wet && !this.junk.count) return this.clear();
    if (this.age > 2.6) return;
    const t = this.age;
    this.blaze.visible = t < 0.085;
    this.blaze.scale.set(4.2 + t * 34, 2 + t * 17, 1);
    this.blaze.material.opacity = 1 - t / 0.085;
    const life = this.wet ? 0.36 : 0.75;
    this.sheet.opacity = 0.9 * (1 - T.MathUtils.smoothstep(t, 0.16, life));
    this.dust.opacity = 0.55 * (1 - t / life);
    this.cards.forEach((card, i) => {
      if (t >= life) card.visible = false;
      if (!card.visible) return;
      const a = (i / CARDS) * Math.PI * 2 + 0.31,
        k = 1 - (1 - t / life) ** 2,
        reach = 1.35 + k * (this.wet ? 0.95 : 1.5);
      const x = Math.cos(a) * reach;
      card.position.set(x, this.wet ? 0.05 : 0.2 + k * 0.45, Math.sin(a) * reach);
      if (this.wet) {
        card.scale.set(0.9 + k * 0.7, 0.5 + k * (0.9 + (i % 3) * 0.4), 1);
        card.center.x = 0.5 - 0.25 * Math.cos(a);
      } else card.scale.setScalar(0.7 + k * (1.1 + (i % 3) * 0.35));
    });
    const { dummy, p, v } = this;
    const active = this.wet ? this.drops : this.chips;
    const fade = this.wet ? 1 : 1 - T.MathUtils.smoothstep(this.age, 0.9, 1.5);
    for (let i = 0; i < active.count; i++) {
      const k = i * 3;
      const rest = this.level(p[k], p[k + 2], floor);
      const landed = p[k + 1] <= rest + 0.001;
      if (!landed || !this.wet) {
        v[k + 1] -= 12 * dt;
        p[k] += v[k] * dt;
        p[k + 1] += v[k + 1] * dt;
        p[k + 2] += v[k + 2] * dt;
      }
      if (p[k + 1] < rest) {
        p[k + 1] = rest;
        v[k] *= 0.6;
        v[k + 1] *= -0.2;
        v[k + 2] *= 0.6;
      }
      dummy.position.set(p[k], p[k + 1], p[k + 2]);
      if (this.wet) {
        // A bead becomes a stain where it lands and leaves the air.
        const s = landed ? this.size[i] : 0;
        dummy.rotation.set(0, i, 0);
        dummy.scale.set(s * 0.24, s * 0.12, s * (0.15 + (i % 5) * 0.035));
        dummy.updateMatrix();
        this.splats.setMatrixAt(i, dummy.matrix);
      }
      const size = this.size[i] * fade;
      if (!this.wet) {
        dummy.rotation.set(i + this.age * 9, i * 2 + this.age * 7, 0);
        dummy.scale.setScalar(size * 0.62);
      } else if (landed) {
        dummy.scale.setScalar(0);
      } else {
        dummy.lookAt(p[k] + v[k], p[k + 1] + v[k + 1], p[k + 2] + v[k + 2]);
        const speed = Math.hypot(v[k], v[k + 1], v[k + 2]);
        dummy.scale.set(size * 0.8, size * 0.8, size * (1 + speed * 0.13));
      }
      dummy.updateMatrix();
      active.setMatrixAt(i, dummy.matrix);
    }
    active.instanceMatrix.needsUpdate = true;
    this.splats.instanceMatrix.needsUpdate = this.wet;
    for (let i = 0; i < this.junk.count; i++) {
      const a = i * 2.4 + 0.5,
        t = Math.min(this.age, 0.62 + (i % 3) * 0.08),
        reach = 1.5 + t * (0.9 + (i % 4) * 0.75);
      const x = Math.cos(a) * reach,
        z = Math.sin(a) * reach;
      const rest = this.level(x, z, floor) + 0.03;
      dummy.position.set(x, Math.max(rest, 0.5 + t * 4.2 - 7 * t * t), z);
      const flat = dummy.position.y <= rest + 0.001;
      dummy.rotation.set(flat ? 0 : t * (6 + i), a + t * 4, flat ? 0 : t * 5);
      const [, w, h, d] = JUNK[i];
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      this.junk.setMatrixAt(i, dummy.matrix);
    }
    if (this.junk.count) this.junk.instanceMatrix.needsUpdate = true;
    const r = Math.min(1, this.age / 0.24);
    this.ring.visible = r < 1;
    this.ring.position.y = 0.12;
    this.ring.scale.setScalar(1.4 + 3.6 * (1 - (1 - r) ** 3));
    this.ring.material.opacity = 0.5 * (1 - r) ** 1.5;
  }
}
