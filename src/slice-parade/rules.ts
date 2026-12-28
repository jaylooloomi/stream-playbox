/** Timing rules for the slicing challenge. Pure logic: no Three.js, no DOM. */

/** Seconds either side of the blade that still count, on the first loaves. */
export const GOOD = 0.14;
/** The margin narrows once the belt is near full speed, so every run ends. */
export const goodAt = (index: number) =>
  Math.max(0.06, GOOD - 0.0022 * Math.max(0, index - 8));
export const perfectAt = (index: number) => goodAt(index) * 0.43;
/** Tapping this close to a paw counts as hitting it. */
export const PAW = 0.2;
/** An early cut inside this window uses up the line it was aimed at. */
const REACH = 0.5;
export const HEARTS = 3;

export type Grade =
  | 'perfect'
  | 'good'
  | 'early'
  | 'late'
  | 'missed'
  | 'paw'
  | 'dodge';
export interface Line {
  /** Distance from the front of the loaf. */
  at: number;
  paw: boolean;
  done: Grade | null;
}
export interface Loaf {
  index: number;
  food: number;
  /** Belt travel at which the front of the loaf reaches the blade. */
  start: number;
  length: number;
  lines: Line[];
  spoiled: boolean;
}
export interface Result {
  grade: Grade;
  loaf: Loaf;
  line: Line | null;
  points: number;
  /** Where the blade went through the loaf; null when nothing was cut. */
  cut: number | null;
  /** Every line of this loaf was perfect. */
  flawless: boolean;
  healed: boolean;
}

export const speedAt = (index: number) => Math.min(1, 0.5 + 0.03 * index);
export const beatAt = (index: number) => Math.max(0.4, 0.82 - 0.035 * index);
const HURT: Grade[] = ['early', 'late', 'missed', 'paw'];
const ROUND_FOODS_MAX = 5;

export class Run {
  travel = 0;
  time = 0;
  hearts = HEARTS;
  score = 0;
  combo = 0;
  bestCombo = 0;
  cuts = 0;
  perfects = 0;
  dodges = 0;
  over = false;
  readonly loaves: Loaf[] = [];
  private made = 0;
  private locked = 0;
  private bag: number[] = [];

  constructor(
    /** For each food: true when it is ball-shaped and looks wrong when long. */
    private readonly foods: readonly boolean[],
    private readonly rand: () => number = Math.random,
  ) {
    while (this.loaves.length < 4) this.add();
  }

  /** The loaf being cut now, or the next one on its way. */
  get current() {
    return this.loaves.find((l) => l.lines.some((x) => !x.done))!;
  }
  get speed() {
    return speedAt(this.current.index);
  }
  get multiplier() {
    return Math.min(5, 1 + Math.floor(this.combo / 10));
  }

  private add() {
    const index = this.made++;
    const prev = this.loaves.at(-1);
    if (!this.bag.length) this.bag = this.foods.map((_, i) => i);
    let pick = Math.floor(this.rand() * this.bag.length);
    if (this.bag.length > 1 && this.bag[pick] === prev?.food)
      pick = (pick + 1) % this.bag.length;
    const food = this.bag.splice(pick, 1)[0];
    const speed = speedAt(index);
    const beat = beatAt(index);
    const count = Math.min(
      this.foods[food] ? ROUND_FOODS_MAX : 8,
      4 + Math.floor(index / 2),
    );
    // The first two loaves teach the timing; paws arrive on the third.
    const paws = index < 2 ? 0 : index < 7 ? 1 : 2;
    const paw = new Set<number>();
    while (paw.size < paws) paw.add(1 + Math.floor(this.rand() * (count - 1)));
    const lines: Line[] = [];
    let at = beat * speed * 0.8;
    for (let i = 0; i < count; i++) {
      lines.push({ at, paw: paw.has(i), done: null });
      const uneven = index > 0 && this.rand() < Math.min(0.5, 0.2 + index / 30);
      at += beat * speed * (uneven ? 1.5 : 1);
    }
    this.loaves.push({
      index,
      food,
      start: prev
        ? prev.start + prev.length + 0.35 + speed * 0.9
        : speed * 2.6,
      length: lines.at(-1)!.at + beat * speed * 0.8,
      lines,
      spoiled: false,
    });
  }

  private settle(
    grade: Grade,
    loaf: Loaf,
    line: Line | null,
    cut: number | null,
  ): Result {
    let points = 0;
    let healed = false;
    if (line) line.done = grade;
    if (HURT.includes(grade)) {
      this.hearts--;
      this.combo = 0;
      loaf.spoiled = true;
      this.locked = this.time + 0.3;
      if (this.hearts <= 0) this.over = true;
    } else {
      points =
        { perfect: 100, good: 50, dodge: 80 }[
          grade as 'perfect' | 'good' | 'dodge'
        ] * this.multiplier;
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      if (grade === 'dodge') this.dodges++;
      else this.cuts++;
      if (grade === 'perfect') this.perfects++;
      if (grade === 'good') loaf.spoiled = true;
      this.locked = this.time + 0.08;
    }
    const flawless = !loaf.spoiled && loaf.lines.every((l) => l.done);
    if (flawless) {
      points += 300;
      if (this.hearts < HEARTS) {
        this.hearts++;
        healed = true;
      }
    }
    this.score += points;
    return { grade, loaf, line, points, cut, flawless, healed };
  }

  /** Moves the belt; returns lines that went past the blade untouched. */
  advance(dt: number): Result[] {
    if (this.over) return [];
    this.time += dt;
    this.travel += this.speed * dt;
    const results: Result[] = [];
    for (const loaf of this.loaves) {
      for (const line of loaf.lines) {
        if (line.done || this.over) continue;
        const late =
          (this.travel - loaf.start - line.at) / speedAt(loaf.index);
        if (late > goodAt(loaf.index))
          results.push(
            this.settle(line.paw ? 'dodge' : 'missed', loaf, line, null),
          );
      }
    }
    const first = this.loaves[0];
    if (this.travel > first.start + first.length + 1) {
      this.loaves.shift();
      this.add();
    }
    return results;
  }

  /** One chop. Null means the blade met no food, which costs nothing. */
  tap(): Result | null {
    if (this.over || this.time < this.locked) return null;
    const loaf = this.current;
    const cut = this.travel - loaf.start;
    if (cut < 0 || cut > loaf.length) return null;
    const line = loaf.lines.find((l) => !l.done)!;
    const late = (cut - line.at) / speedAt(loaf.index);
    if (line.paw)
      return late >= -PAW
        ? this.settle('paw', loaf, line, null)
        : this.settle('early', loaf, null, cut);
    const off = Math.abs(late);
    if (off <= perfectAt(loaf.index)) return this.settle('perfect', loaf, line, line.at);
    if (off <= goodAt(loaf.index)) return this.settle('good', loaf, line, cut);
    return this.settle(
      late > 0 ? 'late' : 'early',
      loaf,
      late > 0 || late > -REACH ? line : null,
      cut,
    );
  }
}

/** 0 (apprentice) to 4 (legend). */
export const rankOf = (score: number) =>
  [1500, 8000, 30000, 80000].filter((x) => score >= x).length;
