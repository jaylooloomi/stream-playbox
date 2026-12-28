import { tr } from "./lang";
import { smooth } from "./motion";

type Runner = { phase: number; id: number };
export const events = [
  [tr("踉蹌危機"), tr("腳下打滑！能穩住嗎？")],
  [tr("蓄力衝刺"), tr("後方起跳！追得上嗎？")],
  [tr("逆風對決"), tr("頂住風！誰還有力氣？")],
] as const;

// A pair occupies two adjacent slots in the moving queue. The signed gap
// changes on the passing lanes. Merge back into the occupied slots in order.
export class Derby {
  wins = new Uint32Array(15);
  streaks = new Uint32Array(15);
  lastWinner = -1;
  revenge = -1;
  support = -1;
  nextSupport = -1;
  next?: { rear: number; front: number; revenge: number };
  private recent: number[] = [];

  private key(a: number, b: number) {
    return Math.min(a, b) * 16 + Math.max(a, b);
  }

  // Reserve neighbouring slots in the actual moving queue. The leader
  // returns one slot before the defeated bird, so neither needs to teleport.
  private schedule(team: Runner[], count: number) {
    const loser = this.winner === this.rear ? this.front : this.rear;
    const rematch = { rear: loser, front: this.winner, revenge: loser };
    if (this.revenge < 0 && this.streaks[this.winner] >= 2) return rematch;
    const options = [];
    for (const a of team) {
      if (a.id >= count || a.phase < 9 || a.phase > 14.5) continue;
      const b = team.find(
        (b) => b.id < count && Math.abs(b.phase - a.phase - this.gap) < 0.001,
      );
      if (!b || this.recent.includes(this.key(a.id, b.id))) continue;
      const priority = a.id === this.winner && this.revenge < 0 ? 100 : 0;
      options.push({
        rear: a.id,
        front: b.id,
        revenge: -1,
        score: priority + this.random(),
      });
    }
    return options.sort((a, b) => b.score - a.score)[0] ?? rematch;
  }

  get open() {
    return this.progress < 1.35 && this.winner === -1;
  }
  back(id: number) {
    if (this.next && (id === this.next.rear || id === this.next.front)) {
      this.nextSupport = id;
      return true;
    }
    if (this.open && (id === this.rear || id === this.front)) {
      this.support = id;
      return true;
    }
    return false;
  }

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
    this.revenge = this.next?.revenge ?? -1;
    this.support = this.nextSupport;
    this.nextSupport = -1;
    this.next = undefined;
    this.recent.push(this.key(rear, front));
    if (this.recent.length > 4) this.recent.shift();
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
    if (this.winner >= 0) {
      this.next ??= this.schedule(team, count);
      const { rear, front } = this.next;
      if (team[rear].phase < dt)
        this.begin(rear, front, this.gap, team[rear].phase);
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
    if (this.winner < 0 && (id === this.front || id === this.rear)) {
      const loser = id === this.front ? this.rear : this.front;
      this.winner = this.lastWinner = id;
      this.wins[id]++;
      this.streaks[id]++;
      this.streaks[loser] = 0;
    }
  }

  pose(id: number, step: number) {
    if (this.progress >= 12) return;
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
