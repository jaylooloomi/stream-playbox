// A bounded set of edge grains carries real volume away from the ridge.
// Planar velocities are in tray cells per second, z is above the tray.
export class Spill {
  static readonly capacity = 256;
  readonly x = new Float32Array(Spill.capacity);
  readonly y = new Float32Array(Spill.capacity);
  readonly z = new Float32Array(Spill.capacity);
  private vx = new Float32Array(Spill.capacity);
  private vy = new Float32Array(Spill.capacity);
  private vz = new Float32Array(Spill.capacity);
  private channels = [this.x, this.y, this.z, this.vx, this.vy, this.vz];
  count = 0;
  constructor(private size: number) {}
  emit(h: Float32Array, x: number, y: number, nx: number, ny: number) {
    const i = this.count;
    if (i === Spill.capacity || x < 1 || y < 1 || x >= this.size - 1 || y >= this.size - 1) return;
    const k = y * this.size + x;
    if (h[k] < 1.35) return;
    h[k] -= 1;
    this.x[i] = x;
    this.y[i] = y;
    this.z[i] = h[k] + 0.6;
    const impulse = 29 + Math.random() * 43;
    this.vx[i] = nx * impulse;
    this.vy[i] = ny * impulse;
    this.vz[i] = 5 + Math.random() * 21;
    this.count++;
  }
  step(h: Float32Array, seconds: number, occupied?: import('./sand').Occupied) {
    const n = this.size;
    for (let left = Math.min(seconds, 0.2); left > 0; left -= 1 / 90) {
      const dt = Math.min(left, 1 / 90);
      for (let i = this.count - 1; i >= 0; i--) {
        const x = (this.x[i] = Math.min(n - 2, Math.max(1, this.x[i] + this.vx[i] * dt)));
        const y = (this.y[i] = Math.min(n - 2, Math.max(1, this.y[i] + this.vy[i] * dt)));
        this.vz[i] -= 460 * dt;
        this.z[i] += this.vz[i] * dt;
        const k = Math.round(y) * n + Math.round(x);
        if (this.z[i] > h[k] + 0.4) continue;
        this.z[i] = h[k] + 0.4;
        this.vz[i] = Math.max(0, -this.vz[i] * 0.23);
        this.vx[i] = this.vx[i] * 0.61 + Math.sign(h[k - 1] - h[k + 1]) * 4;
        this.vy[i] = this.vy[i] * 0.61 + Math.sign(h[k - n] - h[k + n]) * 4;
        if (Math.abs(this.vx[i]) + Math.abs(this.vy[i]) > 14 || this.vz[i] > 6) continue;
        occupied?.include(Math.round(x), Math.round(y));
        h[k]++;
        this.count--;
        for (const buffer of this.channels) buffer[i] = buffer[this.count];
      }
    }
  }
  settle(h: Float32Array) {
    while (this.count) {
      const i = --this.count;
      h[Math.round(this.y[i]) * this.size + Math.round(this.x[i])]++;
    }
  }
}
