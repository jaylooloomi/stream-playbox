import { tr } from "./lang";
// Measure browser frame intervals before the simulation's 150 ms time clamp.
export class RaceTiming {
  private last?: number;
  private intervals: number[] = [];
  private elapsed = 0;
  private stalls = 0;

  interrupt() {
    this.last = undefined;
  }

  frame(now: number) {
    if (this.last !== undefined && now > this.last) {
      const dt = now - this.last;
      this.intervals.push(dt);
      this.elapsed += dt;
      if (dt > 150) this.stalls++;
    }
    this.last = now;
  }

  summary() {
    const n = this.intervals.length;
    if (!n) return tr("等待取樣");
    const sorted = this.intervals.slice().sort((a, b) => a - b);
    const fps = (n * 1000 / this.elapsed).toFixed(1);
    const p95 = sorted[Math.ceil(0.95 * n) - 1].toFixed(1);
    return tr`${fps} FPS · P95 ${p95} ms · 停頓 ${this.stalls}`;
  }
}
