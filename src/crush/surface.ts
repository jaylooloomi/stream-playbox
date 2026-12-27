import * as T from 'three';
import type { Hero } from './motion';

export function foldX(t: number, amount: number) {
  amount = Math.max(0, (amount - 0.091) / 0.909);
  return (
    (Math.sqrt(0.25 + 0.0025) - Math.sqrt((t - 0.5) ** 2 + 0.0025)) *
    Math.sqrt(2 * amount - amount * amount) *
    2.1
  );
}
export class Surface {
  group = new T.Group();
  lines = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xffffff }),
  );
  rest: T.Vector3[] = [];
  strips: T.Mesh[] = [];
  constructor() {
    this.group.add(this.lines);
    const green = new T.MeshStandardMaterial({
      color: 0xffffff,
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.34,
    });
    const pink = new T.MeshStandardMaterial({
      color: 0xf84648,
      side: T.DoubleSide,
    });
    for (let i = 0; i < 8; i++) {
      const rind = new T.Mesh(
        new T.SphereGeometry(1.06, 20, 16, -0.34, 0.68, 0.31, 2.48),
        green,
      );
      const at = rind.geometry.attributes.position,
        paint = new Float32Array(at.count * 3),
        tint = new T.Color();
      for (let k = 0; k < at.count; k++) {
        const a = Math.atan2(at.getZ(k), at.getX(k));
        tint.setHex(
          Math.sin(a * 18 + Math.sin(at.getY(k) * 9) * 0.7) > 0.1
            ? 0x1c5a1c
            : 0x86c838,
        );
        tint.toArray(paint, k * 3);
      }
      rind.geometry.setAttribute('color', new T.BufferAttribute(paint, 3));
      rind.add(
        new T.Mesh(
          new T.SphereGeometry(0.99, 9, 12, -0.34, 0.68, 0.31, 2.48),
          pink,
        ),
      );
      this.strips.push(rind);
      this.group.add(rind);
    }
  }
  reset(hero: Hero | undefined, seed: number, random = Math.random) {
    this.lines.visible = false;
    for (const part of this.strips) part.visible = false;
    this.rest = [];
    if (hero !== 'phone' && hero !== 'melon') return;
    const phone = hero === 'phone';
    this.lines.material.color.setHex(phone ? 0xf1fcff : 0xffc68b);
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4 + seed;
      const point = (k: number) => {
        const v = k / 14;
        if (phone)
          return new T.Vector3(
            T.MathUtils.clamp(
              0.065 + Math.cos(angle) * v * 0.8 + (k ? random() * 0.044 : 0),
              -0.47,
              0.47,
            ),
            T.MathUtils.clamp(0.31 + Math.sin(angle) * v * 1.26, -0.93, 0.93),
            0.124,
          );
        const theta =
          (i % 5) * 1.24 + seed * 0.63 + Math.sin(k * 2.7 + i) * 0.034;
        const y = (i < 5 ? 1 : -1) * v * 0.9;
        const r = 1.128 * Math.sqrt(1 - (y / 0.979) ** 2);
        return new T.Vector3(r * Math.sin(theta), y, r * Math.cos(theta));
      };
      let a = point(0);
      for (let k = 1; k <= 14; k++) {
        const b = point(k);
        this.rest.push(a, b);
        a = b;
      }
    }
    this.lines.geometry.dispose();
    this.lines.geometry = new T.BufferGeometry().setFromPoints(this.rest);
  }
  stress(
    model: T.Mesh,
    hero: Hero | undefined,
    amount: number,
    progress: number,
    offset = 0,
  ) {
    if (hero !== 'phone' && hero !== 'melon') return;
    const phone = hero === 'phone';
    this.lines.visible = progress > (phone ? 0.18 : 0.52);
    if (!this.lines.visible) return;
    this.lines.position.copy(model.position);
    this.lines.rotation.copy(model.rotation);
    const attr = this.lines.geometry.attributes.position;
    this.rest.forEach((p, i) => {
      const t = p.y / (phone ? 2.2 : 1.958) + 0.5;
      const q = phone ? 1 : 1 + amount * 0.58 * Math.sin(Math.PI * t);
      attr.setXYZ(
        i,
        p.x * q +
          (phone
            ? foldX(t, amount) + offset * amount * Math.sin(t * Math.PI) * 0.52
            : 0),
        p.y * (1 - amount),
        p.z * q,
      );
    });
    attr.needsUpdate = true;
    this.lines.geometry.setDrawRange(
      0,
      2 *
        Math.floor(
          (this.rest.length / 2) *
            Math.min(1, (progress - (phone ? 0.18 : 0.52)) * 2.85),
        ),
    );
  }
  burst(age: number, seed: number, gap: number, offset = 0) {
    this.lines.visible = false;
    const v = 1 - Math.exp(-age * 7);
    this.strips.forEach((part, i) => {
      const a = (i * Math.PI) / 4 + seed;
      const radius = 0.14 + v * (0.61 + 0.31 * Math.sin(i * 4 + seed));
      part.visible = true;
      part.rotation.order = 'YXZ';
      part.rotation.y = a;
      part.rotation.z = -v * 0.13;
      part.scale.set(
        1 - 0.28 * v,
        Math.min(0.7 - 0.52 * v, gap * 0.39),
        1 - v * 0.34,
      );
      part.position.set(
        offset - Math.cos(a) * radius,
        Math.min(gap * 0.5, 0.71 - 0.52 * v),
        Math.sin(a) * radius,
      );
    });
  }
}
