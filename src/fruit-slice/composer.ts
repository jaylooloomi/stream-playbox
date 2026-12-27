import { SeededRng } from '../engine/prng';

/** 即時作曲：只產生音符資料，不碰 WebAudio，方便測試與離線渲染。 */
export type Instrument =
  | 'uke' | 'nylon' | 'zither' | 'marimba' | 'pan' | 'bell' | 'keys' | 'flute' | 'pad' | 'bass'
  | 'kick' | 'snare' | 'rim' | 'shaker' | 'hat' | 'conga';

export interface Note {
  /** 小節內的位置與長度（拍） */
  at: number;
  len: number;
  midi: number;
  vel: number;
  inst: Instrument;
  /** 只在挑戰進行時聽得到的加強層 */
  drive?: boolean;
}

export interface Ambience {
  wind: number;
  birds: number;
  crickets: number;
  water: number;
  waves: number;
  crackle: number;
}

/** 和弦：根音（相對主音的半音）與組成音 */
type Chord = readonly [number, readonly number[]];
/** 伴奏一格：位置、長度、彈法（chord 整組、數字為琶音第幾音）、力度 */
type Hit = readonly [number, number, 'chord' | number, number];

export interface MusicStyle {
  id: string;
  zh: string;
  bpm: number;
  /** 讓五首聽起來一樣大聲 */
  gain: number;
  swing: number;
  /** 主音 */
  key: number;
  scale: readonly number[];
  progressions: readonly (readonly Chord[])[];
  comp: { inst: Instrument; low: number; patterns: readonly (readonly Hit[])[] };
  bass: readonly (readonly [number, number, number])[];
  lead: { insts: readonly Instrument[]; low: number; high: number; density: number; vel: number };
  pad: number;
  /** 打擊樂：樂器、位置、力度、是否只屬於挑戰層 */
  drums: readonly (readonly [Instrument, readonly number[], number, boolean])[];
  ambience: Ambience;
}

const MAJ = [0, 4, 7];
const MIN = [0, 3, 7];
const MAJ7 = [0, 4, 7, 11];
const MIN7 = [0, 3, 7, 10];
const DOM9 = [0, 4, 10, 14];
const MIN9 = [0, 3, 10, 14];
const MAJ9 = [0, 4, 11, 14];
const FIFTH = [0, 7, 12];
const OPEN = [0, 7, 14];
const EIGHTHS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const PENTA = [0, 2, 4, 7, 9];

export const STYLES: readonly MusicStyle[] = [
  {
    id: 'orchard', zh: '熱帶果園', bpm: 98, gain: 0.95, swing: 0.03, key: 55, scale: PENTA,
    progressions: [
      [[0, MAJ], [5, MAJ], [7, MAJ], [0, MAJ]],
      [[0, MAJ], [7, MAJ], [9, MIN], [5, MAJ]],
      [[5, MAJ], [0, MAJ], [7, MAJ], [9, MIN]],
    ],
    comp: { inst: 'marimba', low: 55, patterns: [
      [[0, 0.5, 0, 0.75], [0.75, 0.5, 1, 0.6], [1.5, 0.5, 2, 0.7], [2.75, 0.5, 1, 0.6], [3.5, 0.5, 2, 0.6]],
      [[0.5, 0.4, 'chord', 0.6], [1.5, 0.4, 'chord', 0.5], [2.5, 0.4, 'chord', 0.6]],
      [[0, 0.5, 'chord', 0.6], [1.5, 0.5, 2, 0.6], [2, 0.5, 1, 0.5], [3, 0.5, 2, 0.6]],
    ] },
    bass: [[0, 0.7, 0], [1.5, 0.5, 7], [2, 0.7, 0], [3, 0.7, 7]],
    lead: { insts: ['pan', 'marimba'], low: 67, high: 84, density: 0.6, vel: 0.5 },
    pad: 0,
    drums: [['shaker', EIGHTHS, 0.24, false], ['conga', [1.5, 3, 3.5], 0.4, false], ['kick', [0, 1.5, 3], 0.45, true], ['rim', [1, 2.5], 0.5, true]],
    ambience: { wind: 0.6, birds: 0.9, crickets: 0, water: 0, waves: 0.15, crackle: 0 },
  },
  {
    id: 'picnic', zh: '草地野餐', bpm: 104, gain: 1, swing: 0.06, key: 60, scale: PENTA,
    progressions: [
      [[0, MAJ], [9, MIN], [5, MAJ], [7, MAJ]],
      [[0, MAJ], [4, MIN], [5, MAJ], [7, MAJ]],
      [[5, MAJ], [7, MAJ], [0, MAJ], [9, MIN]],
    ],
    comp: { inst: 'uke', low: 60, patterns: [
      [[0, 1.4, 'chord', 0.7], [1.5, 0.9, 'chord', 0.5], [2.5, 0.5, 'chord', 0.5], [3.5, 0.5, 'chord', 0.4]],
      [[0, 1, 0, 0.8], [0.5, 1, 1, 0.55], [1, 1, 2, 0.65], [1.5, 1, 1, 0.5], [2, 1, 0, 0.75], [2.5, 1, 1, 0.55], [3, 1, 2, 0.65], [3.5, 1, 1, 0.5]],
    ] },
    bass: [[0, 1.4, 0], [2, 1.4, 7]],
    lead: { insts: ['bell', 'marimba'], low: 72, high: 88, density: 0.6, vel: 0.55 },
    pad: 0,
    drums: [['shaker', EIGHTHS, 0.3, false], ['kick', [0, 2], 0.5, true], ['rim', [1, 3], 0.6, true]],
    ambience: { wind: 0.5, birds: 1, crickets: 0, water: 0, waves: 0, crackle: 0 },
  },
  {
    id: 'lofi', zh: '深夜直播', bpm: 76, gain: 1, swing: 0.13, key: 57, scale: PENTA,
    progressions: [
      [[5, MAJ9], [4, MIN7], [2, MIN9], [0, MAJ7]],
      [[2, MIN9], [7, DOM9], [0, MAJ9], [9, MIN7]],
      [[0, MAJ9], [9, MIN9], [5, MAJ7], [7, DOM9]],
    ],
    comp: { inst: 'keys', low: 54, patterns: [
      [[0, 2.2, 'chord', 0.7], [2.5, 1.2, 'chord', 0.45]],
      [[0, 1.4, 'chord', 0.65], [1.5, 0.8, 'chord', 0.4], [3, 0.9, 'chord', 0.45]],
    ] },
    bass: [[0, 1.6, 0], [2.5, 1.2, 0]],
    lead: { insts: ['keys', 'bell'], low: 66, high: 81, density: 0.4, vel: 0.42 },
    pad: 0.25,
    drums: [['kick', [0, 2.5], 0.6, false], ['snare', [1, 3], 0.4, false], ['hat', EIGHTHS, 0.2, false], ['shaker', [0.5, 1.5, 2.5, 3.5], 0.35, true], ['kick', [1.5, 3.5], 0.4, true]],
    ambience: { wind: 0.25, birds: 0, crickets: 0.8, water: 0, waves: 0, crackle: 0.8 },
  },
  {
    id: 'tea', zh: '竹林茶席', bpm: 66, gain: 1.6, swing: 0, key: 62, scale: PENTA,
    progressions: [
      [[0, OPEN], [9, FIFTH], [7, OPEN], [2, FIFTH]],
      [[9, FIFTH], [7, FIFTH], [4, FIFTH], [0, FIFTH]],
    ],
    comp: { inst: 'zither', low: 50, patterns: [
      [[0, 3, 0, 0.8], [0.5, 3, 1, 0.5], [1, 3, 2, 0.6], [2.5, 2, 1, 0.4]],
      [[0, 3, 0, 0.75], [1.5, 2, 2, 0.5], [2, 2, 1, 0.45], [3, 1, 2, 0.45]],
    ] },
    bass: [],
    lead: { insts: ['flute', 'zither'], low: 69, high: 86, density: 0.55, vel: 0.36 },
    pad: 0.3,
    drums: [['conga', [0, 1.5, 3], 0.5, true], ['rim', [1, 2, 3.5], 0.35, true]],
    ambience: { wind: 0.7, birds: 0.35, crickets: 0, water: 0.8, waves: 0, crackle: 0 },
  },
  {
    id: 'cafe', zh: '午後咖啡', bpm: 122, gain: 0.9, swing: 0, key: 65, scale: MAJOR,
    progressions: [
      [[0, MAJ7], [2, MIN9], [7, DOM9], [0, MAJ9]],
      [[2, MIN9], [7, DOM9], [4, MIN7], [9, MIN7]],
      [[5, MAJ7], [4, MIN7], [2, MIN9], [7, DOM9]],
    ],
    comp: { inst: 'nylon', low: 53, patterns: [
      [[0, 0.8, 'chord', 0.6], [1.5, 0.8, 'chord', 0.6], [3, 0.8, 'chord', 0.6]],
      [[0.5, 0.8, 'chord', 0.55], [2, 0.8, 'chord', 0.5], [3.5, 0.5, 'chord', 0.5]],
    ] },
    bass: [[0, 1.4, 0], [1.5, 0.5, 7], [2, 1.4, 7], [3.5, 0.5, 0]],
    lead: { insts: ['keys', 'flute'], low: 69, high: 84, density: 0.5, vel: 0.45 },
    pad: 0,
    drums: [['shaker', [0.5, 1, 1.5, 2.5, 3, 3.5], 0.22, false], ['rim', [0, 1.5, 3], 0.28, false], ['kick', [0, 2], 0.45, true], ['conga', [1, 2.5, 3.5], 0.5, true]],
    ambience: { wind: 0.4, birds: 0.7, crickets: 0, water: 0, waves: 0, crackle: 0 },
  },
];

/** 挑戰進行時所有曲風共用的緊張感：四拍大鼓加上時鐘般的邊擊 */
const CHALLENGE: readonly (readonly [Instrument, readonly number[], number])[] = [
  ['kick', [0, 1, 2, 3], 0.65],
  ['rim', [0.5, 1.5, 2.5, 3.5], 0.7],
  ['conga', [2.75, 3.25, 3.75], 0.55],
];

const PHRASE = 8;

interface MotifNote {
  at: number;
  len: number;
  step: number;
}

/** 每 8 小節重新選和弦、伴奏與動機；動機會重複再變奏，聽起來像旋律而不是亂數。 */
export class Composer {
  private readonly rng: SeededRng;
  private bar = 0;
  private progression: readonly Chord[] = [];
  private shift = 0;
  private lead: Instrument | null = null;
  private motif: MotifNote[] = [];
  private degree = 0;

  constructor(readonly style: MusicStyle, seed: number) {
    this.rng = new SeededRng(seed);
  }

  next(): Note[] {
    const { style, rng } = this;
    const at = this.bar % PHRASE;
    if (at === 0) this.newPhrase();
    const [root, tones] = this.progression[at % this.progression.length];
    const notes: Note[] = [];

    const voicing = tones.map((t) => fold(style.key + root + t, style.comp.low)).sort((a, b) => a - b);
    // 兩音相差不到小三度時把較低的移高八度（半音變大七度），和聲才不混濁
    for (let i = 1; i < voicing.length; i++) if (voicing[i] - voicing[i - 1] < 3) voicing[i - 1] += 12;
    voicing.sort((a, b) => a - b);
    // 每兩小節換一次伴奏型，避免機械感
    for (const [when, len, what, vel] of style.comp.patterns[(this.shift + (at >> 1)) % style.comp.patterns.length]) {
      const picked = what === 'chord' ? voicing : [voicing[what % voicing.length]];
      // 撥弦依序刷下去，不會像鍵盤同時落下
      picked.forEach((midi, i) => notes.push({ at: when + i * 0.018, len, midi, vel: (vel * (0.9 + rng.next() * 0.2)) / Math.sqrt(picked.length), inst: style.comp.inst }));
    }
    for (const [when, len, up] of style.bass) notes.push({ at: when, len, midi: fold(style.key + root + up, 36), vel: 0.7, inst: 'bass' });
    if (style.pad) for (const midi of voicing) notes.push({ at: 0, len: 4, midi, vel: style.pad, inst: 'pad' });
    for (const [inst, hits, vel, drive] of style.drums)
      for (const when of hits) notes.push({ at: when, len: 0.2, midi: when % 1 ? 1 : 0, vel: vel * (when % 1 ? 0.7 : 1) * (0.85 + rng.next() * 0.3), inst, ...(drive && { drive }) });
    for (const [inst, hits, vel] of CHALLENGE) for (const when of hits) notes.push({ at: when, len: 0.2, midi: when % 1 ? 1 : 0, vel, inst, drive: true });
    if (this.lead) this.addLead(notes, at, root, tones);

    for (const n of notes) if (n.at % 1 >= 0.5 && n.at % 1 < 0.6) n.at += style.swing;
    this.bar++;
    return notes;
  }

  private newPhrase(): void {
    const { style, rng } = this;
    const pick = <T>(list: readonly T[]): T => list[rng.int(0, list.length - 1)];
    this.progression = pick(style.progressions);
    this.shift = rng.int(0, style.comp.patterns.length - 1);
    // 每三段留一段沒有主旋律，久聽才不會累
    this.lead = Math.floor(this.bar / PHRASE) % 3 === 2 ? null : pick(style.lead.insts);
    // 挑戰隨時可能開始，主旋律休息的段落也由打擊層撐住
    this.motif = [];
    for (let t = 0; t < 7; ) {
      const len = pick([0.5, 0.5, 1, 1, 1.5, 2]);
      if (t === 0 || rng.next() < style.lead.density) this.motif.push({ at: t, len, step: pick([-2, -1, -1, 1, 1, 2]) });
      t += len;
    }
  }

  private addLead(notes: Note[], at: number, root: number, tones: readonly number[]): void {
    const { style, rng } = this;
    const { low, high, vel } = style.lead;
    // 第 5、6 小節休息，讓樂句有呼吸
    if (at === 4 || at === 5) return;
    const ladder: number[] = [];
    for (let m = low; m <= high; m++) if (style.scale.includes((((m - style.key) % 12) + 12) % 12)) ladder.push(m);
    const chord = new Set(tones.map((t) => (style.key + root + t) % 12));
    if (at % 2 === 0) this.degree = Math.floor(ladder.length * (at === 6 ? 0.35 : 0.5));
    for (const m of this.motif) {
      const when = m.at - (at % 2) * 4;
      if (when < 0 || when >= 4) continue;
      const step = at >= 2 && rng.next() < 0.25 ? -m.step : m.step;
      this.degree = Math.max(0, Math.min(ladder.length - 1, this.degree + step));
      if (when % 2 === 0) this.degree = nearest(ladder, this.degree, (midi) => chord.has(midi % 12));
      // 比和弦音高半音會刺耳，改用最近的和弦音
      if (chord.has((ladder[this.degree] + 11) % 12)) this.degree = nearest(ladder, this.degree, (midi) => chord.has(midi % 12));
      notes.push({ at: when, len: m.len, midi: ladder[this.degree], vel: vel * (0.85 + rng.next() * 0.3), inst: this.lead! });
    }
  }
}

/** 把音高移到 low 起算的一個八度內 */
function fold(midi: number, low: number): number {
  return low + ((((midi - low) % 12) + 12) % 12);
}

function nearest(ladder: readonly number[], from: number, ok: (midi: number) => boolean): number {
  for (let d = 0; d < ladder.length; d++) {
    if (from - d >= 0 && ok(ladder[from - d])) return from - d;
    if (from + d < ladder.length && ok(ladder[from + d])) return from + d;
  }
  return from;
}
