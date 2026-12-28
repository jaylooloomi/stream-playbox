// A height field of sugar columns. Each transfer conserves volume.
import { Spill } from './spill';
import { Ridge } from './ridge';
import { grip, type Sample } from './path';
export const SIZE = 500;
const N = SIZE;
const repose = 1.22;
// Monotone bounds until the next sweep. Never infer rest from a small
// height change: even a single returning air-borne grain can wake a row.
export class Occupied {
  left = new Int16Array(N).fill(N);
  right = new Int16Array(N).fill(-1);
  include(x: number, y: number) {
    if (x < this.left[y]) this.left[y] = x;
    if (x > this.right[y]) this.right[y] = x;
  }
}
export class Sand {
  occupied?: Occupied;
  readonly spill = new Spill(N);
  readonly ridge = new Ridge();
  private view = new Float32Array(N * N);
  rolling = false;
  height = new Float32Array(N * N);
  // Zero uses the board-wide flavor. Positive indices select a flavor
  // for the exposed surface of each column in a multicolor drawing.
  tints = new Uint8Array(N * N);
  tint = 0;
  // Sugar not yet written. While rolling, the ridge on the tray holds all of it.
  load = 0;
  // The hand stays at the right of the board. The wrist follows the local
  // stroke tangent, with damping measured by distance rather than frame count.
  angle = 0.32;
  lean = 0;
  travel = 0;
  private swept = 0;

  // One finite supply per character. Bound each triangular slice by its
  // discrete area and maximum jitter so the final stroke cannot run dry.
  prepare(strokes: Sample[][]) {
    this.occupied = this.rolling ? new Occupied() : undefined;
    this.load = 0;
    this.ridge.reset();
    for (const stroke of strokes) {
      for (let i = 1; i < stroke.length; i++) {
        const a = stroke[i - 1],
          b = stroke[i];
        this.load += (b.r * b.r + 0.25) * Math.hypot(b.x - a.x, b.y - a.y) * 1.06;
      }
    }
  }

  // Lay the whole supply on the tray beside the first stroke.
  prime(p: Sample) {
    this.angle = grip;
    this.ridge.place(p, this.angle, p.side ?? 1, this.load);
  }

  // What the eye sees: written sugar with the spare pile lying over it.
  surface() {
    this.view.set(this.height);
    this.ridge.pour(this.view, N, this.load);
    return this.view;
  }

  refill(stroke: Sample[], tint = 0) {
    this.occupied = undefined;
    this.tint = tint;
    if (tint && stroke.length) {
      const p = stroke[0];
      const radius = Math.ceil(p.r);
      for (let j = -radius; j <= radius; j++)
        for (let i = -radius; i <= radius; i++) {
          const x = Math.round(p.x) + i,
            y = Math.round(p.y) + j;
          if (x < 0 || x >= N || y < 0 || y >= N) continue;
          const k = y * N + x;
          const z = p.r - Math.hypot(i, j);
          if (z <= 0) continue;
          this.height[k] = Math.max(this.height[k], z);
          this.tints[k] = tint;
        }
    }
    this.load = stroke.reduce((sum, p) => sum + p.r * p.r, 0) * 1.22 + 400;
  }
  // Only the part of the ridge that actually meets the lower corner rolls
  // forward. Sample a line across the stroke, moving excess one cell at most.
  // The normal component compresses the ridge; a grazing pass barely moves it.
  private press(a: Sample, b: Sample, nx: number, ny: number, side: number) {
    const x = Math.round(a.x),
      y = Math.round(a.y);
    const dx = Math.sign(Math.round(b.x) - x),
      dy = Math.sign(Math.round(b.y) - y);
    if (!dx && !dy) return;
    // (ny, -nx) is the direction of travel. Only faces moving into the
    // sugar can displace it. Sliding away must not pull a ridge backwards.
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle);
    const normal = (-ny * s - nx * c) * side;
    const end = -ny * c + nx * s;
    const pressure = Math.max(normal, end);
    if (pressure <= 0) return;
    const reach = Math.ceil(Math.min(14, b.r));
    let last = -1;
    for (let u = -reach; u <= reach; u++) {
      const i = x + Math.round(nx * u),
        j = y + Math.round(ny * u);
      if (i < 1 || i >= N - 1 || j < 1 || j >= N - 1) continue;
      const k = i + j * N;
      if (last === k) continue;
      last = k;
      const to = k + dx + dy * N;
      const loose = this.height[k] - Math.max(0, b.r - Math.abs(u)) * 0.72;
      if (loose <= 0) continue;
      const moved = Math.min(loose * 0.8 * pressure, Math.max(0, 1.6 * b.r - this.height[to]));
      this.height[k] -= moved;
      this.occupied?.include(to % N, Math.floor(to / N));
      this.height[to] += moved;
      if (this.tint && moved > this.height[to] * 0.5) this.tints[to] = this.tints[k];
    }
  }
  drag(p: Sample, previous: Sample) {
    const dx = p.x - previous.x,
      dy = p.y - previous.y;
    const step = Math.hypot(dx, dy);
    const piled = this.ridge.width > 0;
    const side = Math.sign(p.side ?? 1);
    if (piled && p.lift && p.lane && !previous.lane) this.ridge.survey(p, this.angle, Math.sign(p.lane));
    if (p.contact && piled) {
      const lane = p.lane ?? 0;
      const shift = Math.abs(lane - (previous.lane ?? 0)) * this.ridge.span;
      this.ridge.push(p, this.angle, side, lane, step + shift, false);
      return;
    }
    if (!step || p.r <= 0 || p.lift || previous.lift) return;
    const response = 1 - Math.exp(-step / 22);
    const wrist = piled
      ? grip + (0.16 * dy - 0.12 * dx) / step
      : 0.31 + (0.39 * dy) / step - (0.67 * dx) / step;
    this.angle += (wrist - this.angle) * response;
    this.lean += ((dy * Math.cos(this.angle) - dx * Math.sin(this.angle)) / step - this.lean) * response;
    this.travel += step;
    const nx = -dy / step,
      ny = dx / step;
    this.press(previous, p, nx, ny, side);
    if (!this.load) return;
    // Feed a narrow section at contact, leaving surplus in reserve on crossings.
    for (let u = -Math.ceil(p.r); u <= p.r; u++) {
      const offset = u + (Math.random() < 0.008 ? Math.sign(u) * Math.random() * 5 : 0);
      // A sloping front fans out slightly beyond the moving corner. This is
      // a deposit on the tray, so any excess can settle when the ruler stops.
      const front = this.rolling ? Math.max(0, p.r - Math.abs(u)) * Math.max(0, this.lean) * 0.52 : 0;
      const x = Math.round(p.x + nx * offset + ny * front),
        y = Math.round(p.y + ny * offset - nx * front);
      if (x < 0 || x >= N || y < 0 || y >= N) continue;
      const k = y * N + x;
      const dose = Math.min(
        this.load,
        Math.max(0, p.r - Math.abs(u)) * step * (0.94 + Math.random() * 0.12),
        Math.max(0, p.r + 1 - this.height[k]),
      );
      this.occupied?.include(x, y);
      this.height[k] += dose;
      if (this.tint && Math.abs(u) < p.r) this.tints[k] = this.tint;
      this.load -= dose;
    }
    if (piled) {
      this.ridge.resize(this.load);
      this.ridge.push(p, this.angle, side, 0, step, true);
    }
    if (this.rolling && p.r > 4 && Math.random() < 0.34 * step) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const edge = (p.r - 2 - Math.random() * 2) * side;
      this.spill.emit(
        this.height,
        Math.round(p.x + nx * edge),
        Math.round(p.y + ny * edge),
        side * nx,
        side * ny,
      );
    }
  }
  clear() {
    this.occupied = undefined;
    this.ridge.reset();
    this.spill.count = 0;
    this.load = 0;
    this.angle = 0.32;
    this.lean = this.travel = this.swept = 0;
    this.height.fill(0);
    this.tint = 0;
    this.tints.fill(0);
  }
  relax() {
    const h = this.height;
    const offset = Math.floor(Math.random() * 4);
    // Most columns already rest below the yield threshold. Read the four
    // neighbours once and only break ties in the original rotating order.
    const occupied = this.occupied;
    for (let row = N; row < h.length - N; row += N) {
      const y = row / N;
      // The leftmost moving cell can wake its right neighbour. Only
      // skip the leading prefix, never trim the tail before transfers.
      let i = row + Math.max(1, occupied?.left[y] ?? 1);
      let end = row + Math.min(N - 1, (occupied?.right[y] ?? N - 2) + 1);
      while (i < end && h[i] < 1.3) i++;
      for (; i < end; i++) {
        const z = h[i];
        if (z < 1.3) continue;
        const right = h[i + 1],
          up = h[i - N],
          left = h[i - 1],
          down = h[i + N];
        const floor = Math.min(right, up, left, down);
        const excess = z - floor - repose;
        if (excess <= 0) continue;
        let low = i;
        for (let j = 0; j < 4; j++) {
          const d = (offset + j) & 3;
          low = i + (d === 0 ? 1 : d === 1 ? -N : d === 2 ? -1 : N);
          if (h[low] === floor) break;
        }
        const moved = excess * 0.42;
        if (this.tint && floor < moved) this.tints[low] = this.tints[i];
        if (occupied) {
          const dest = Math.floor(low / N);
          occupied.include(low - dest * N, dest);
          if (low === end && low === i + 1 && end < row + N - 1) end++;
        }
        h[low] += moved;
        h[i] -= moved;
      }
    }
  }
  push(x: number, y: number, dx: number, dy: number) {
    this.occupied = undefined;
    const h = this.height;
    const moved: number[] = [];
    for (let j = -17; j <= 17; j++)
      for (let i = -17; i <= 17; i++) {
        const a = Math.round(x) + i,
          b = Math.round(y) + j,
          d = Math.hypot(i, j);
        if (a < 0 || a >= N || b < 0 || b >= N || d >= 17) continue;
        const k = a + b * N;
        if (!h[k]) continue;
        const clamp = (v: number) => Math.min(N - 1, Math.max(0, Math.round(v)));
        const f = (18 - d) / (d || 1);
        moved.push(clamp(a + i * f + dx) + N * clamp(b + j * f + dy), h[k]);
        h[k] = 0;
      }
    for (let i = 0; i < moved.length; i += 2) h[moved[i]] += moved[i + 1];
  }
  sweep(row: number) {
    this.occupied = undefined;
    this.spill.settle(this.height);
    if (this.ridge.width) {
      this.ridge.pour(this.height, N, this.load);
      this.ridge.reset();
      this.load = 0;
    }
    // Collect only the strip traversed since the last step. Each column
    // spills forward until its free face reaches the angle of repose.
    const front = Math.min(N - 1, Math.max(this.swept, Math.floor(row)));
    const h = this.height;
    if (front === this.swept) return;
    for (let x = 0; x < N; x++) {
      let carried = 0,
        pigment = 0,
        tallest = 0;
      for (let y = this.swept; y < front; y++) {
        const k = y * N + x;
        if (this.tint && h[k] > tallest) {
          pigment = this.tints[k];
          tallest = h[k];
        }
        carried += h[k];
        h[k] = 0;
      }
      if (!carried) continue;
      const start = front * N + x;
      let peak = h[start] + carried;
      let width = 1;
      // Pool adjoining cells in slope-adjusted coordinates. This preserves
      // the sum without letting a thin blade compress the entire pile to a line.
      while (front + width < N) {
        const next = h[start + width * N] + width * repose;
        if (peak <= next) break;
        peak += (next - peak) / (width + 1);
        width++;
      }
      for (let j = 0; j < width; j++) {
        const k = start + j * N;
        if (this.tint && h[k] < (peak - j * repose) * 0.5) this.tints[k] = pigment;
        h[k] = peak - j * repose;
      }
    }
    this.swept = front;
  }
}
