import R from '@dimforge/rapier3d-compat';
import * as T from 'three';
import { foods, menu } from './food';
import { section } from './profile';
import { GOOD, Run, speedAt, type Line, type Loaf, type Result } from './rules';

const ROUND = ['melon', 'citrus', 'kiwi', 'onion', 'dragon'];
const IDLE = 1.86;

interface View {
  loaf: Loaf;
  type: string;
  seed: number;
  r: number;
  height: number;
  rest: T.Mesh | null;
  /** Front of what is still on the loaf. */
  from: number;
  guides: { line: Line; group: T.Group; paw: T.Group | null; top: number }[];
}
interface Fallen {
  mesh: T.Mesh;
  body: R.RigidBody;
  age: number;
}

const glow = {
  edge: new T.MeshBasicMaterial({ color: 0x173c37 }),
  cut: new T.MeshBasicMaterial({ color: 0xffffff }),
  paw: new T.MeshBasicMaterial({ color: 0xff1f3d }),
};
const fur = new T.MeshStandardMaterial({ color: 0xff9a3c, roughness: 0.85 });
const sock = new T.MeshStandardMaterial({ color: 0xfff6e6, roughness: 0.85 });
const toe = new T.MeshStandardMaterial({ color: 0xc46a2b, roughness: 0.9 });
const ball = new T.SphereGeometry(1, 24, 16);
const limb = new T.CylinderGeometry(0.17, 0.24, 9, 20);

/** A cat's arm reaching in from behind the belt, paw flat on the food. */
function makePaw() {
  const g = new T.Group();
  const add = (geo: T.BufferGeometry, mat: T.Material) => {
    const m = new T.Mesh(geo, mat);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const arm = add(limb, fur);
  arm.position.set(0, 1.66, 4.36);
  arm.rotation.x = 1.22 - Math.PI;
  const hand = add(ball, sock);
  hand.scale.set(0.25, 0.16, 0.3);
  hand.position.set(0, 0.13, -0.02);
  for (const x of [-0.14, 0, 0.14]) {
    const t = add(ball, sock);
    t.scale.set(0.095, 0.1, 0.12);
    t.position.set(x, 0.1, -0.24 - (x ? 0 : 0.03));
  }
  for (const x of [-0.07, 0.07]) {
    const t = add(ball, toe);
    t.scale.set(0.012, 0.06, 0.07);
    t.position.set(x, 0.14, -0.29);
  }
  return g;
}

/** Draws a Run: loaves with guide lines, cut pieces, paws and the blade. */
export class Play {
  readonly run = new Run(menu.map((m) => ROUND.includes(m[3])));
  private views: View[] = [];
  private fallen: Fallen[] = [];
  private leaving: { paw: T.Group; age: number }[] = [];
  private swing = 9;
  private floor = 0.008;

  constructor(
    private readonly scene: T.Scene,
    private readonly world: R.World,
    private readonly blade: T.Object3D,
    private readonly crumbs: (food: number, y: number, z: number, r: number) => void,
  ) {
    this.sync();
  }

  private sync() {
    for (const loaf of this.run.loaves)
      if (!this.views.some((v) => v.loaf === loaf)) this.views.push(this.show(loaf));
  }

  private show(loaf: Loaf): View {
    const type = menu[loaf.food][3];
    const seed = Math.random() * 6;
    const r =
      (0.76 + Math.random() * 0.1) *
      (['veg', 'meat', 'sushi'].includes(type) ? 0.82 : 1);
    const whole = section(type, 0, 1, seed, 16);
    const height = whole.boundingBox!.max.x * r;
    const rest = new T.Mesh(whole, foods[loaf.food]);
    rest.castShadow = rest.receiveShadow = true;
    rest.rotation.z = -Math.PI / 2;
    this.scene.add(rest);
    const guides = loaf.lines.map((line) => {
      const group = new T.Group();
      const u = line.at / loaf.length;
      let top = 0;
      for (const [width, grow, mat] of [
        [0.1, 1.025, glow.edge],
        [0.05, 1.045, line.paw ? glow.paw : glow.cut],
      ] as const) {
        const half = width / 2 / loaf.length;
        const geo = section(type, u - half, u + half, seed, 1);
        const mesh = new T.Mesh(geo, mat);
        mesh.scale.set(r * grow, width, r * grow);
        mesh.rotation.z = -Math.PI / 2;
        group.add(mesh);
        top = geo.boundingBox!.max.x * r;
      }
      const paw = line.paw ? makePaw() : null;
      if (paw) this.scene.add(paw);
      this.scene.add(group);
      return { line, group, paw, top };
    });
    return { loaf, type, seed, r, height, rest, from: 0, guides };
  }

  private hideGuide(g: View['guides'][number]) {
    this.scene.remove(g.group);
    g.group.children.forEach((m) => (m as T.Mesh).geometry.dispose());
    if (g.paw) this.leaving.push({ paw: g.paw, age: 0 });
    g.paw = null;
  }

  private drop(v: View, mesh: T.Mesh, thick: number, x: number) {
    const box = mesh.geometry.boundingBox!;
    const rand = Math.random;
    const body = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, v.height + 0.012, 0)
        .setRotation({ x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 })
        .setLinvel(2.7 + rand() * 0.5, 0.5 + rand() * 0.6, (rand() - 0.5) * 0.8)
        .setAngvel({ x: rand() - 0.5, y: rand() - 0.5, z: -1.2 - rand() * 1.4 })
        .setAngularDamping(0.8),
    );
    this.world.createCollider(
      R.ColliderDesc.cuboid(
        box.max.x * v.r * 0.97,
        Math.max(0.02, thick * 0.49),
        box.max.z * v.r * 0.82,
      )
        .setRestitution(v.type === 'jelly' ? 0.48 : 0.09)
        .setFriction(0.24),
      body,
    );
    this.fallen.push({ mesh, body, age: 0 });
  }

  private cut(v: View, at: number) {
    const { loaf } = v;
    // Too thin to be a slice: the blade only grazes the end.
    if (!v.rest || at - v.from < 0.03 || loaf.length - at < 0.03) return;
    const piece = new T.Mesh(
      section(v.type, v.from / loaf.length, at / loaf.length, v.seed, 4),
      foods[loaf.food],
    );
    const thick = at - v.from;
    piece.castShadow = piece.receiveShadow = true;
    piece.scale.set(v.r, thick, v.r);
    this.scene.add(piece);
    this.drop(v, piece, thick, this.run.travel - loaf.start - (v.from + at) / 2);
    v.rest.geometry.dispose();
    v.rest.geometry = section(v.type, at / loaf.length, 1, v.seed, 12);
    v.from = at;
    this.crumbs(loaf.food, v.height, 0, v.r);
  }

  private apply(result: Result) {
    const v = this.views.find((x) => x.loaf === result.loaf);
    if (!v) return;
    if (result.cut !== null) this.cut(v, result.cut);
    const g = v.guides.find((x) => x.line === result.line);
    if (g) this.hideGuide(g);
  }

  tap() {
    if (this.run.over || this.swing < 0.07) return null;
    const result = this.run.tap();
    this.swing = 0;
    this.floor = 0.008;
    if (result?.grade === 'paw') {
      const v = this.views.find((x) => x.loaf === result.loaf)!;
      const g = v.guides.find((x) => x.line === result.line)!;
      // The blade stops short: the paw always gets away.
      this.floor = v.height + g.top + 0.34;
    }
    if (result) this.apply(result);
    return result;
  }

  advance(dt: number): Result[] {
    const results = this.run.advance(dt);
    results.forEach((x) => this.apply(x));
    this.sync();
    this.swing += dt;
    const { travel } = this.run;
    this.views = this.views.filter((v) => {
      const front = travel - v.loaf.start;
      if (v.rest) {
        const size = v.loaf.length - v.from;
        v.rest.scale.set(v.r, size, v.r);
        v.rest.position.set(front - v.from - size / 2, v.height, 0);
        v.rest.visible = v.rest.position.x > -11;
        // The heel follows the last slice off the belt.
        if (front > v.loaf.length) {
          this.drop(v, v.rest, size, v.rest.position.x);
          v.rest = null;
        }
      }
      for (const g of v.guides) {
        const x = front - g.line.at;
        g.group.position.set(x, v.height, 0);
        g.group.visible = x > -8;
        g.paw?.position.set(x, v.height + g.top, 0);
        if (g.paw) g.paw.visible = x > -8;
      }
      return v.rest || this.run.loaves.includes(v.loaf);
    });
    this.fallen = this.fallen.filter((f) => {
      f.age += dt;
      f.mesh.position.copy(f.body.translation());
      f.mesh.quaternion.copy(f.body.rotation());
      if (f.age < 6 && f.mesh.position.y > -5) return true;
      this.discard(f);
      return false;
    });
    this.leaving = this.leaving.filter((l) => {
      l.age += dt;
      l.paw.position.y += dt * 2.4;
      l.paw.position.z += dt * 6;
      if (l.age < 0.7) return true;
      this.scene.remove(l.paw);
      return false;
    });
    const s = this.swing;
    const down =
      s < 0.045 ? s / 0.045 : s < 0.09 ? 1 : 1 - T.MathUtils.smoothstep(s, 0.09, 0.24);
    const y = IDLE + (this.floor - IDLE) * down;
    this.blade.position.y = y;
    this.blade.rotation.x = 0.12 * y;
    this.blade.position.z = -0.085 * y;
    return results;
  }

  /** A paw line is close enough that the player should be warned. */
  get pawNear() {
    const loaf = this.run.current;
    const line = loaf.lines.find((l) => !l.done)!;
    const eta =
      (loaf.start + line.at - this.run.travel) / speedAt(loaf.index);
    return line.paw && eta < 1.2 && eta > -GOOD;
  }

  private discard(f: Fallen) {
    this.scene.remove(f.mesh);
    f.mesh.geometry.dispose();
    this.world.removeRigidBody(f.body);
  }
  dispose() {
    this.fallen.forEach((f) => this.discard(f));
    for (const v of this.views) {
      if (v.rest) {
        this.scene.remove(v.rest);
        v.rest.geometry.dispose();
      }
      for (const g of v.guides) if (g.group.parent) this.hideGuide(g);
    }
    this.leaving.forEach((l) => this.scene.remove(l.paw));
    this.views = [];
    this.fallen = [];
    this.leaving = [];
  }
}
