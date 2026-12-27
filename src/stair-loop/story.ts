import { smooth } from "./motion";

type Runner = { phase: number; id: number };
export const events = [
  ["踉蹌危機", "腳下打滑！能穩住嗎？"],
  ["蓄力衝刺", "後方起跳！追得上嗎？"],
  ["逆風對決", "頂住風！誰還有力氣？"],
] as const;

// A pair occupies two adjacent slots in the moving queue. The signed gap
// changes on the passing lanes. Merge back into the occupied slots in order.
export class Derby {
  round = 0;
  kind = -1;
  rear = 0;
  front = 1;
  winner = -1;
  progress = 0;
  gap = 2;
  split = 1;
  private from = 1;
  private target = 1;
  private stage = 0;
  private merged = false;
  private energy = 0;
  private markers = [1.35, 3.55, 4.65, 5.85, 7.95];

  constructor(private random = Math.random) {}

  begin(rear: number, front: number, gap: number, progress = 0) {
    this.kind =
      this.kind < 0
        ? 0
        : (this.kind + 1 + Math.floor(this.random() * 2)) % events.length;
    this.round++;
    this.rear = rear;
    this.front = front;
    this.winner = -1;
    this.progress = progress;
    this.gap = gap;
    this.split = this.from = this.target = 1;
    this.stage = this.energy = 0;
    this.merged = false;
  }

  advance(team: Runner[], count: number, dt: number) {
    if (count < 2 || !dt) return;
    const p = (this.progress += dt);
    if (p >= (count < 10 ? 19 : 15)) {
      const next = team.find((b) => b.id < count && b.phase < dt);
      if (next) {
        const gap = Math.min(2, 20 / count);
        const ahead = team.find(
          (b) => b.id < count && Math.abs(b.phase - next.phase - gap) < 0.001,
        );
        if (ahead) this.begin(next.id, ahead.id, gap, next.phase);
      }
      return;
    }
    if (this.merged) return;
    while (this.stage < 4 && p >= this.markers[this.stage]) {
      this.from = this.target;
      // Independent pushes at successive landings. A slip costs the front
      // runner momentum, a crouch delays the challenger until the next jump.
      const push = this.random() - this.random();
      const bias = [
        [-0.45, 0.27, 0.18],
        [0.32, -0.52, 0.2],
        [0, -0.16, 0.16],
      ][this.kind];
      this.energy += push + (bias[this.stage] ?? 0);
      this.target =
        this.stage === 3
          ? Math.sign(this.energy || this.from || 1)
          : Math.tanh(this.energy) * 0.31 + (this.stage === 0 ? 0.25 : 0);
      this.stage++;
    }
    if (this.stage) {
      const start = this.markers[this.stage - 1];
      this.split =
        this.from +
        (this.target - this.from) *
          smooth((p - start) / (this.markers[this.stage] - start));
    }
    if (p >= this.markers[4]) {
      if (this.split < 0) {
        const a = team[this.rear],
          b = team[this.front];
        [a.phase, b.phase] = [b.phase, a.phase];
      }
      this.merged = true;
    }
  }

  phase(b: Runner) {
    if (this.merged) return b.phase;
    const shift = (this.gap * (1 - this.split)) / 2;
    return (
      b.phase + (b.id === this.rear ? shift : b.id === this.front ? -shift : 0)
    );
  }

  finish(id: number) {
    if (this.winner < 0 && (id === this.front || id === this.rear))
      this.winner = id;
  }

  pose(id: number, step: number) {
    const rear = id === this.rear;
    if (!rear && id !== this.front) return;
    const lane =
      smooth((step - (rear ? 0 : this.gap)) / 1.5) * smooth((10 - step) / 2);
    const t = this.progress;
    const pulse = smooth((t - 1.4) / 1.1) * smooth((4 - t) / 1.3);
    const stumble = !rear && this.kind === 0 ? pulse : 0;
    const dash =
      rear && this.kind === 1
        ? smooth((t - 2) / 1.4) * smooth((5.5 - t) / 1.2)
        : 0;
    const gust = this.kind === 2 ? pulse * Math.sin(t * 12 + id) : 0;
    return {
      z: lane * (rear ? -1.08 : 0.24),
      pitch:
        0.42 * stumble * Math.sin(9 * t) + 0.31 * dash - 0.23 * Math.abs(gust),
      flap: 0.66 * stumble + 0.52 * Math.abs(gust) + 0.45 * dash,
      lift: 0.32 * dash,
    };
  }
}
