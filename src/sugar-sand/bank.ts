// Lagrangian cells carried by the ruler. Horizontal and vertical units are
// scaled by the cube root of the remaining supply. At any scale r the
// physical volume of each column is height * r³ / 100.
const stride = 52,
  rows = 24;
// The sound projection looks at the same ridge as the moving bank.
export function ridge(x: number, y: number, tx: number, ty: number, ground: Float32Array, size: number) {
  return ground[Math.round(y + ty * 5) * size + Math.round(x + tx * 5)] || 0;
}
export class Bank {
  readonly cells = new Float64Array(stride * rows);
  volume = 0;
  private tx = 0;
  private ty = 0;
  private distance = 0;
  private split = 0;
  private tack = 0;
  reset() {
    this.cells.fill(0);
    this.volume = this.tx = this.ty = this.distance = this.split = this.tack = 0;
    for (let j = 0; j < rows - 1; j++)
      for (let i = 1; i < stride - 1; i++) {
        const q = (i - 23) / 24;
        const z = Math.max(
          0,
          1 -
            q * q -
            j * 0.069 +
            0.021 * Math.sin(i * 0.49 + j * 0.32) +
            0.012 * Math.cos(i * 0.87 - j * 0.72),
        );
        this.cells[j * stride + i] = z;
        this.volume += z / 100;
      }
  }
  // Cut a trench at the contact and send each half to its own shoulder.
  // The unyielded fraction sticks until another disturbance steepens it.
  private cut(center: number, force: number) {
    const h = this.cells;
    for (let j = 0; j < 18; j++) {
      const c = center + Math.round(j * 0.32 + Math.sin(j * 0.65));
      for (let d = -3; d <= 3; d++) {
        const k = j * stride + c + d;
        const loose = h[k] * force * (1 - Math.abs(d) * 0.24) * (1 - j / 23);
        h[k] -= loose;
        const side = d < 0 ? -1 : 1;
        const dest = k + side * 2 + stride;
        h[dest] += loose * 0.42;
        h[dest + stride - side] += loose * 0.32;
        h[dest + 2 * stride] += loose * 0.26;
      }
    }
  }
  private settle() {
    const h = this.cells;
    for (let k = (rows - 1) * stride - 2; k >= 1; k--) {
      const x = k % stride;
      if (!x || x === stride - 1 || !h[k]) continue;
      // Sideways creep breaks up the ridges left by repeated cuts. Allow
      // a collapsed pocket behind the crest to fill back up as well.
      if (x > 1) {
        const creep = (h[k] - h[k - 1]) * 0.075;
        h[k] -= creep;
        h[k - 1] += creep;
      }
      let low = k;
      if (k >= stride && h[k - stride] < h[low]) low = k - stride;
      if (x > 1 && h[k - 1] < h[low]) low = k - 1;
      if (x < stride - 2 && h[k + 1] < h[low]) low = k + 1;
      if (k < (rows - 2) * stride && h[k + stride] < h[low]) low = k + stride;
      // A small yield threshold retains settled islands after the avalanche.
      const flow = (h[k] - h[low] - 0.078) * 0.38;
      if (flow > 0) {
        h[k] -= flow;
        h[low] += flow;
      }
    }
  }
  move(
    x: number,
    y: number,
    dx: number,
    dy: number,
    step: number,
    r: number,
    oldR: number,
    ground: Float32Array,
    size: number,
  ) {
    const tx = dx / step,
      ty = dy / step;
    const turn = this.tx || this.ty ? 1 - tx * this.tx - ty * this.ty : 0;
    const sign = this.tx * ty - this.ty * tx;
    this.tx = tx;
    this.ty = ty;
    const ahead = ridge(x, y, tx, ty, ground, size);
    this.split = Math.max(0, this.split - step);
    if (turn > 0.19 || (ahead > 3.5 && !this.split) || (oldR >= 3 && r < 3)) {
      const center = ahead > 3.5 ? 19 : sign < 0 ? 13 : 9;
      this.cut(center + Math.round(2 * ty), Math.min(0.65, 0.42 + turn * 0.19));
      this.split = 22;
      this.tack = 12;
    }
    this.distance += step;
    if (this.distance >= 4) {
      this.settle();
      this.distance %= 4;
    }
    if (this.tack > 0) {
      this.tack -= step;
      return this.tack > 3 ? 0 : 1;
    }
    return 0;
  }
  sample(u: number, v: number) {
    const x = u * 10 + 3,
      y = v * 10;
    if (x < 0 || x >= stride - 1 || y < 0 || y >= rows - 1) return 0;
    const i = Math.floor(x),
      j = Math.floor(y),
      k = j * stride + i,
      h = this.cells;
    const a = h[k] + (h[k + 1] - h[k]) * (x - i);
    const b = h[k + stride] + (h[k + stride + 1] - h[k + stride]) * (x - i);
    return a + (b - a) * (y - j);
  }
}
