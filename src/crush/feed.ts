import * as T from 'three';
import type { Kind } from './props';
import { response } from './props';
import { impact } from './sound';

// Radius includes the tooth corners (0.81 + hypot(0.145,0.13)).
export const axis = 1.13,
  tooth = 1.01,
  axle = 0.52,
  cut = -0.83;
export function channel(y: number) {
  // A tangent to the shaft plus a tighter tooth limit keeps the mesh
  // outside the shafts as the two sides of the workpiece fold inward.
  const h = Math.max(0, y - cut);
  return Math.min(
    0.4 + 0.8 * h,
    h < 1.03 ? axis - Math.sqrt(1.03 ** 2 - h * h) : 1.8,
  );
}
const dt = 1 / 60;
export class Feed {
  advance = -1;
  angle = 0;
  jam = 0;
  hit = false;
  stalled = 0;
  last = 0;
  time = 0;
  count = 0;
  ejected = 0;
  minClearance = Infinity;
  violations = 0;
  matrix = new T.Object3D();
  released = new Float32Array(2200);
  reset() {
    this.advance = -1;
    this.angle =
      this.jam =
      this.time =
      this.count =
      this.ejected =
      this.stalled =
        0;
    this.hit = false;
    this.last = 0;
    this.minClearance = Infinity;
    this.violations = 0;
    this.released.fill(0);
  }
  update(
    model: T.Mesh,
    original: Float32Array,
    height: number,
    points: T.Vector3[],
    chips: T.InstancedMesh,
    kind: Kind,
    seed: number,
    muted: boolean,
  ) {
    this.time += dt;
    const resistance = response[kind][0];
    const depth = this.advance;
    const phase =
      depth < -0.18
        ? '進料'
        : depth < 0.15
          ? '咬入'
          : this.jam > 0
            ? '卡頓'
            : depth < height * 0.66
              ? '拉扯'
              : '吞入';
    const bite = Math.max(0, Math.cos(this.angle * 6));
    if (!this.hit && depth > 0.15 + height * 0.15) {
      this.hit = true;
      this.jam = 0.17 + 0.24 * resistance;
      if (!muted) impact(420, 0.22, 1.8);
    }
    const stuck = this.jam > 0;
    this.jam -= dt;
    const speed = stuck
      ? -0.32
      : depth < -0.18
        ? 1.45
        : (1.02 + 0.74 * bite) * (1.18 - 0.36 * resistance);
    this.angle += speed * 3.3 * dt;
    this.advance += speed * dt;
    if (
      !muted &&
      depth > -0.15 &&
      depth < height + 0.7 &&
      bite > 0.96 &&
      !stuck
    )
      impact(900 + seed * 1150, 0.08, 0.33);
    const bottom = -this.advance;
    const pos = model.geometry.attributes.position;
    const c = Math.cos(model.rotation.y),
      s = Math.sin(model.rotation.y);
    const pull = (stuck ? 0.075 : 0.024) * Math.sin(this.angle * 6);

    model.position.y = height / 2 + bottom;
    const twist = pull * Math.min(1, Math.max(0, depth + 0.27));
    model.visible = bottom + height > cut;
    if (model.visible) {
      for (let i = 0; i < pos.count; i++) {
        const x = original[3 * i],
          z = original[3 * i + 2],
          y = Math.max(cut, original[3 * i + 1] + model.position.y);
        const raw = z * c - x * s;
        const width = channel(y);
        const worldZ = Math.min(width, Math.max(-width, raw + twist));
        const worldX = x * c + z * s + twist * (1 - Math.min(1, y - cut));
        pos.setXYZ(
          i,
          worldX * c - worldZ * s,
          y - model.position.y,
          worldX * s + worldZ * c,
        );
        this.inspect(y, worldZ, 0);
      }
      pos.needsUpdate = true;
    }
    let count = 0,
      out = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (
        !this.released[i] &&
        bottom + Math.min(height, Math.max(0, p.y + height / 2)) <= cut + 0.025
      )
        this.released[i] = this.time;
      if (!this.released[i]) continue;
      const t = this.time - this.released[i];
      const y = Math.max(-2.91, cut - 1.9 * t - 4.9 * t * t);
      const spread = Math.max(0, Math.min(t, 0.48) - 0.32);
      const z =
        0.021 * Math.sin(i * 31) + spread * (p.z * 1.8 + Math.sin(i * 1.3));
      const size = 0.55;
      this.matrix.position.set(p.x + Math.sin(i) * spread, y, z);
      this.matrix.scale.setScalar(size);
      this.matrix.rotation.set(t * 7, i + t * 9, t * 5);
      if (y <= -2.91) {
        out++;
        this.matrix.position.set(p.x + 0.51 * Math.sin(i), -2.91, p.z * 0.93);
      }
      this.matrix.updateMatrix();
      chips.setMatrixAt(count++, this.matrix.matrix);
      this.inspect(y, this.matrix.position.z, 0.14 * size);
    }
    chips.count = count;
    chips.instanceMatrix.needsUpdate = true;
    this.count = count;
    this.ejected = out;
    if (this.advance > this.last) {
      this.last = this.advance;
      this.stalled = 0;
    } else this.stalled += dt;
    return {
      phase,
      load: stuck
        ? 0.99
        : depth < -0.18
          ? 0.08
          : model.visible
            ? 0.36 + resistance * 0.31 + bite * 0.23
            : 0.15,
      complete: !model.visible && out === points.length,
      failed: this.stalled > 1 || this.time > 8,
      shake: stuck ? 0.029 : 0,
    };
  }
  inspect(y: number, z: number, r: number) {
    const distance = Math.sqrt((y - cut) ** 2 + (Math.abs(z) - axis) ** 2) - r;
    this.minClearance = Math.min(this.minClearance, distance - tooth);
    if (distance < tooth) this.violations++;
  }
}
