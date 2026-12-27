// The spare sugar: one long pile lying on the tray, held as a chain of heaps.
// A blade can only push it. Lifting or backing off leaves every heap in place.
import type { Point } from './path';

const count = 32;
const aspect = 7;
// A blunt head beside the corner and a longer, thinner tail.
const profile = Array.from({ length: count }, (_, i) => {
  const t = i / (count - 1);
  // Uneven shoulders, as scraped sugar never settles into a clean arc.
  return ((t ** 0.8 * (1 - t)) / 0.29) * (1 + 0.022 * Math.sin(i * 0.93) + 0.018 * Math.cos(i * 0.41));
});
const area = profile.reduce((sum, f) => sum + f * f, 0) / count;

export class Ridge {
  readonly x = new Float64Array(count);
  readonly y = new Float64Array(count);
  width = 0;
  span = 0;
  // Tray cells covered by the last pour, for the renderer to scan.
  readonly box = { left: 0, right: -1, top: 0, bottom: -1 };
  private cells = new Float32Array(0);

  reset() {
    this.width = this.span = 0;
  }
  // Similar piles: length, breadth and height all follow the cube root of volume.
  resize(volume: number) {
    this.width = Math.cbrt(Math.max(0, volume) / (aspect * area));
  }
  // Before a hop, find clear tray past the farthest shoulder. The pile may have
  // drifted from the edge, so its nominal breadth is not enough.
  survey(tip: Point, angle: number, side: number) {
    const c = Math.cos(angle), s = Math.sin(angle);
    this.span = 0;
    for (let i = 0; i < count; i++) {
      const out = ((this.y[i] - tip.y) * c - (this.x[i] - tip.x) * s) * side;
      this.span = Math.max(this.span, this.width * profile[i] - out + 6);
    }
  }
  place(tip: Point, angle: number, side: number, volume: number) {
    this.resize(volume);
    const c = Math.cos(angle), s = Math.sin(angle);
    for (let i = 0; i < count; i++) {
      const along = (this.width * aspect * i) / (count - 1), out = this.width * profile[i] * side;
      this.x[i] = tip.x + c * along - s * out;
      this.y[i] = tip.y + s * along + c * out;
    }
  }
  // `lane` moves the edge off the pen line while it works around the pile.
  push(tip: Point, angle: number, side: number, lane: number, step: number, writing: boolean) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const ex = tip.x + s * lane * this.span, ey = tip.y - c * lane * this.span;
    const slip = 1 - Math.exp(-step / 10);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1), clear = this.width * profile[i];
      const dx = this.x[i] - ex, dy = this.y[i] - ey;
      let along = dx * c + dy * s, out = (dy * c - dx * s) * side;
      const contact = out <= clear + 0.5;
      // Friction carries touching sugar along the edge, with some lag.
      // Sugar cannot outrun the edge by much, however far it has to catch up.
      if (contact || writing) {
        const pull = (this.width * aspect * t - along) * slip * (contact ? 1 : (1 - t) ** 2);
        along += Math.max(-1.6 * step, Math.min(1.6 * step, pull));
      }
      if (out < clear) out = clear;
      // The corner keeps gathering the head of the pile as it feeds the line.
      else if (writing) out += (clear - out) * slip * (1 - t) ** 2;
      this.x[i] = ex + c * along - s * out * side;
      this.y[i] = ey + s * along + c * out * side;
    }
  }
  // Add the pile to a tray surface. Scaling to the exact volume keeps the
  // drawn sugar equal to the sugar left, including any part past the rim.
  pour(surface: Float32Array, size: number, volume: number) {
    this.box.bottom = this.box.right = -1;
    if (volume <= 0 || !this.width) return;
    const pad = Math.ceil(this.width) + 1;
    const left = Math.floor(Math.min(...this.x)) - pad, top = Math.floor(Math.min(...this.y)) - pad;
    const w = Math.ceil(Math.max(...this.x)) + pad - left + 1,
      h = Math.ceil(Math.max(...this.y)) + pad - top + 1;
    this.box.left = Math.max(0, left);
    this.box.right = Math.min(size, left + w) - 1;
    this.box.top = Math.max(0, top);
    this.box.bottom = Math.min(size, top + h) - 1;
    if (this.cells.length < w * h) this.cells = new Float32Array(w * h);
    const cells = this.cells.fill(0, 0, w * h);
    for (let i = 1; i < count; i++) {
      const x0 = this.x[i - 1], y0 = this.y[i - 1], r0 = this.width * profile[i - 1];
      const dx = this.x[i] - x0, dy = this.y[i] - y0, dr = this.width * profile[i] - r0;
      const parts = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2.5));
      for (let j = 0; j < parts; j++) {
        const x = x0 + (dx * j) / parts - left, y = y0 + (dy * j) / parts - top;
        const r = r0 + (dr * j) / parts;
        for (let b = Math.max(0, Math.ceil(y - r)); b <= y + r; b++)
          for (let a = Math.max(0, Math.ceil(x - r)); a <= x + r; a++) {
            const z = r - Math.sqrt((a - x) * (a - x) + (b - y) * (b - y));
            const k = b * w + a;
            if (z > cells[k]) cells[k] = z;
          }
      }
    }
    let sum = 0;
    for (let k = 0; k < w * h; k++) sum += cells[k];
    if (!sum) return;
    const scale = volume / sum;
    for (let b = Math.max(0, -top); b < Math.min(h, size - top); b++)
      for (let a = Math.max(0, -left); a < Math.min(w, size - left); a++) {
        const z = cells[b * w + a];
        if (!z) continue;
        const k = (b + top) * size + a + left;
        // Loose crystals roughen the faces. The hash is balanced around one.
        const rough = 0.97 + 0.06 * (((Math.imul(k, 0x9e3779b1) ^ (k >>> 3)) >>> 16) / 65535);
        surface[k] += z * scale * rough;
      }
  }
}
