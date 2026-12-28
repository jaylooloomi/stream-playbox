import type { HouseId } from './houses';
import { rngFor } from './levels';
import { SeededRng } from '../engine/prng';

export type StyleId = 'arcade' | 'lofi' | 'toybox' | 'citypop' | 'matsuri';
type Voice = 'square' | 'pluck' | 'ep' | 'marimba' | 'koto' | 'brass' | 'bass' | 'sub';
type Drum = 'kick' | 'snare' | 'hat' | 'rim' | 'taiko' | 'shaker' | 'clap';

/** 一種曲風的完整樂譜規則。十六分音符為一格，一小節 16 格。 */
export interface MusicStyle {
  id: StyleId;
  name: string;
  bpm: number;
  /** 0 為正拍，0.33 為明顯搖擺 */
  swing: number;
  /** 旋律音階（半音） */
  scale: readonly number[];
  /** 可抽選的四小節和弦進行；每個和弦為半音陣列，第一個是根音 */
  progressions: readonly (readonly (readonly number[])[])[];
  /** 每小節一組；字元 x 為重拍、o 為輕拍 */
  drums: Partial<Record<Drum, string>>;
  /** 連擊熱度高時才加入的鼓 */
  hotDrums: Partial<Record<Drum, string>>;
  bass: { voice: Voice; line: string; gain: number }; // 數字為和弦音索引
  comp: { voice: Voice; line: string; gain: number; len: number }; // x 整組和弦、數字為單音分解
  lead: { voice: Voice; gain: number; octave: number; rhythms: readonly string[] };
  /** 殘響量與整體亮度（低通頻率） */
  room: number;
  tone: number;
  /** 五首實測後拉齊響度的倍率 */
  level: number;
}

const C = (root: number, ...rest: number[]): number[] => [root, ...rest.map((n) => root + n)];

export const STYLES: readonly MusicStyle[] = [
  {
    id: 'arcade', name: '夜市電玩', bpm: 128, swing: 0, scale: [0, 2, 4, 7, 9],
    progressions: [
      [C(0, 4, 7), C(7, 4, 7), C(9, 3, 7), C(5, 4, 7)],
      [C(9, 3, 7), C(5, 4, 7), C(0, 4, 7), C(7, 4, 7)],
      [C(0, 4, 7), C(9, 3, 7), C(5, 4, 7), C(7, 4, 7)],
    ],
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.' },
    hotDrums: { kick: '..o...o...o...oo', hat: 'o.o.o.o.o.o.o.oo', clap: '....x.......x..o' },
    bass: { voice: 'bass', line: '0.0.0.0.0.0.0.2.', gain: 0.24 },
    comp: { voice: 'square', line: '0.1.2.1.0.1.2.1.', gain: 0.051, len: 0.09 },
    lead: { voice: 'square', gain: 0.104, octave: 1, rhythms: ['x..x..x.x...x...', 'x.x.x..x..x.....', 'x...x.x.x.x.....'] },
    room: 0.08, tone: 9000, level: 1.35,
  },
  {
    id: 'lofi', name: '午後慵懶', bpm: 84, swing: 0.3, scale: [0, 2, 4, 7, 9],
    progressions: [
      [C(2, 3, 7, 10), C(7, 4, 7, 10), C(0, 4, 7, 11), C(9, 3, 7, 10)],
      [C(5, 4, 7, 11), C(4, 3, 7, 10), C(2, 3, 7, 10), C(0, 4, 7, 11)],
    ],
    drums: { kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' },
    hotDrums: { kick: '..o.......o..o..', rim: '..o...o..o....o.', shaker: 'oooooooooooooooo' },
    bass: { voice: 'sub', line: '0.....0...2.....', gain: 0.34 },
    comp: { voice: 'ep', line: 'x.....x.........', gain: 0.128, len: 0.9 },
    lead: { voice: 'ep', gain: 0.19, octave: 1, rhythms: ['..x..x....x.....', 'x.....x..x......', '....x..x........'] },
    room: 0.22, tone: 3400, level: 1.05,
  },
  {
    id: 'toybox', name: '玩具遊行', bpm: 116, swing: 0.12, scale: [0, 2, 4, 7, 9, 11],
    progressions: [
      [C(0, 4, 7), C(5, 4, 7), C(7, 4, 7, 10), C(0, 4, 7)],
      [C(0, 4, 7), C(9, 3, 7), C(2, 3, 7), C(7, 4, 7, 10)],
    ],
    drums: { kick: 'x.......x.......', rim: '....x..o....x...', shaker: 'o.o.o.o.o.o.o.o.' },
    hotDrums: { kick: '....x.......x.o.', snare: 'o..oo..oo..oo.oo', clap: '....x.......x...' },
    bass: { voice: 'pluck', line: '0.......2.......', gain: 0.32 },
    comp: { voice: 'marimba', line: '....x.......x...', gain: 0.145, len: 0.16 },
    lead: { voice: 'marimba', gain: 0.21, octave: 1, rhythms: ['x.x.x...x.x.x...', 'x..xx.x.x...x...', 'x.xxx.x.x.x.....'] },
    room: 0.16, tone: 8000, level: 0.95,
  },
  {
    id: 'citypop', name: '霓虹城市', bpm: 112, swing: 0.08, scale: [0, 2, 4, 7, 9, 11],
    progressions: [
      [C(5, 4, 7, 11), C(7, 4, 7, 10), C(4, 3, 7, 10), C(9, 3, 7, 10)],
      [C(2, 3, 7, 10), C(7, 4, 7, 10), C(0, 4, 7, 11), C(9, 3, 7, 10)],
    ],
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.' },
    hotDrums: { kick: '......o...o....o', clap: '....x.......x...', shaker: 'oxoooxoooxoooxoo' },
    bass: { voice: 'bass', line: '0..0..0.2.0..1..', gain: 0.27 },
    comp: { voice: 'ep', line: 'x..x......x.....', gain: 0.119, len: 0.26 },
    lead: { voice: 'brass', gain: 0.114, octave: 1, rhythms: ['x..x..x.........', '..x.x..x..x.....', 'x.....x.x..x....'] },
    room: 0.2, tone: 7500, level: 1.35,
  },
  {
    id: 'matsuri', name: '祭典太鼓', bpm: 120, swing: 0, scale: [0, 2, 5, 7, 9],
    progressions: [
      [C(0, 7, 12), C(0, 7, 12), C(5, 7, 12), C(7, 5, 12)],
      [C(9, 7, 12), C(5, 7, 12), C(7, 5, 12), C(0, 7, 12)],
    ],
    drums: { taiko: 'x..x..x.x...o.o.', rim: '....x..o....x..o' },
    hotDrums: { taiko: 'x.oxo.x.xoo.xoxo', shaker: 'x...x...x...x...' },
    bass: { voice: 'sub', line: '0.......0...0...', gain: 0.26 },
    comp: { voice: 'koto', line: '0...1...2...1...', gain: 0.153, len: 0.4 },
    lead: { voice: 'koto', gain: 0.323, octave: 1, rhythms: ['x...x.x.x.......', 'x.x.x...x..x....', 'x......xx.x.x...'] },
    room: 0.24, tone: 7000, level: 0.75,
  },
];

/**
 * 每間房子的預設曲風：五位評審（混音、直播、作曲、玩家體驗、場景）各房平均最高者，
 * 分數與評語見 docs/bubble-rush-audio.md。
 */
export const HOUSE_STYLE: Record<HouseId, StyleId> = {
  taiwan: 'arcade', japan: 'matsuri', candy: 'toybox', cabin: 'lofi',
  space: 'arcade', beach: 'citypop', castle: 'toybox', haunted: 'matsuri',
};

export const styleById = (id: StyleId): MusicStyle => STYLES.find((s) => s.id === id)!;

interface Note { step: number; semi: number }

/** 旋律最高到這裡，再高會壓到啵聲的 2.3kHz */
const LEAD_TOP = 12;

/**
 * 八小節旋律：A A B A｜A C B' A。後半換節奏與收尾，重複才不會太密。
 * 強拍與每小節最後一音落在和弦音，聽起來才像一首歌而不是亂數。
 */
export function composeLead(st: MusicStyle, prog: readonly (readonly number[])[], rng: SeededRng): Note[] {
  const pick = (): string => st.lead.rhythms[rng.int(0, st.lead.rhythms.length - 1)];
  const ra = pick(), rb = pick(), rc = pick();
  const n = st.scale.length;
  const semiOf = (deg: number): number => st.scale[((deg % n) + n) % n] + 12 * Math.floor(deg / n);
  const contour = Array.from({ length: 12 }, () => [-2, -1, -1, 1, 1, 2][rng.int(0, 5)]);
  const out: Note[] = [];
  [ra, ra, rb, ra, ra, rc, rb, ra].forEach((rhythm, bar) => {
    const tones = prog[bar % 4].flatMap((c) => [c - 12, c, c + 12]);
    const near = (semi: number): number => tones.reduce((a, b) => (Math.abs(b - semi) < Math.abs(a - semi) ? b : a));
    const shift = bar === 2 ? 4 : bar === 5 ? 8 : bar === 6 ? 6 : 0;
    let deg = Math.floor(n / 2) + (shift ? 2 : 0);
    let k = 0;
    const last = rhythm.lastIndexOf('x');
    for (let s = 0; s < 16; s++) {
      if (rhythm[s] !== 'x') continue;
      deg = Math.max(-1, Math.min(n + 2, deg + (k ? contour[(k + shift) % 12] : 0)));
      let semi = s % 8 === 0 || s === last ? near(semiOf(deg)) : semiOf(deg);
      if (semi > LEAD_TOP) semi -= 12;
      out.push({ step: bar * 16 + s, semi });
      k++;
    }
  });
  return out;
}

const hz = (semi: number): number => 261.63 * 2 ** (semi / 12);

/** 排程播放一種曲風；輸出接到呼叫端給的節點。 */
export class MusicEngine {
  private readonly bus: GainNode;
  private readonly lp: BiquadFilterNode;
  private readonly send: GainNode;
  private st: MusicStyle = STYLES[0];
  private prog: readonly (readonly number[])[] = STYLES[0].progressions[0];
  private lead: Note[] = [];
  private leadKey = '';
  private step = 0;
  private nextT = 0;
  private speed = 1;
  private transpose = 0;
  /** 目前這首歌的移調，環境聲的鐘和風鈴要跟著走才不會撞音 */
  get key(): number {
    return this.transpose;
  }

  heat = 0;
  danger = false;
  boss = false;

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode, private readonly noise: AudioBuffer) {
    this.bus = ctx.createGain();
    this.lp = ctx.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.Q.value = 0.4;
    this.send = ctx.createGain();
    const rev = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.3);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
    }
    rev.buffer = ir;
    this.bus.connect(this.lp).connect(out);
    this.lp.connect(this.send).connect(rev).connect(out);
    this.apply();
  }

  private apply(): void {
    const t = this.ctx.currentTime;
    this.lp.frequency.setValueAtTime(this.st.tone, t);
    this.send.gain.setValueAtTime(this.st.room, t);
    this.bus.gain.setValueAtTime(this.st.level, t);
  }

  /** 同一台機器內維持同一首歌，只有速度隨關卡爬升。 */
  setSong(id: StyleId, seed: number, shell: number, level: number): void {
    this.speed = Math.min(1.28, 1 + (level - 1) * 0.009);
    const key = `${id}|${seed}|${shell}`;
    if (key === this.leadKey) return;
    this.leadKey = key;
    this.st = styleById(id);
    const rng = rngFor(seed, 9, shell);
    this.prog = this.st.progressions[rng.int(0, this.st.progressions.length - 1)];
    this.transpose = rng.int(-3, 3);
    this.lead = composeLead(this.st, this.prog, rng);
    this.step = 0;
    this.apply();
  }

  reset(at: number): void {
    this.nextT = at;
  }

  /** 把 until 之前的音符全部排進時間軸。 */
  schedule(until: number): void {
    const now = this.ctx.currentTime;
    // 分頁被節流後直接跳到現在，避免一次補播一大串
    if (this.nextT < now - 0.2) this.nextT = now;
    while (this.nextT < until) {
      const len = 15 / (this.st.bpm * this.speed * (this.danger ? 1.2 : 1));
      this.playStep(this.step % 128, this.nextT + (this.step % 2 ? len * this.st.swing : 0), len);
      this.nextT += len;
      this.step++;
    }
  }

  private playStep(s: number, t: number, len: number): void {
    const st = this.st;
    if (s % 4 === 0) {
      // 越熱越響越亮；快沒時間時補回被抽掉的旋律音量
      const lift = 1 + this.heat * 0.22 + (this.danger ? 0.12 : 0);
      this.bus.gain.setTargetAtTime(st.level * lift, t, 0.15);
      this.lp.frequency.setTargetAtTime(st.tone * (1 + this.heat * 0.6), t, 0.2);
    }
    const beat = s % 16;
    const chord = this.prog[Math.floor(s / 16) % 4];
    const drums = (set: Partial<Record<Drum, string>>): void => {
      for (const [d, p] of Object.entries(set)) if (p[beat] !== '.') this.drum(d as Drum, t, p[beat] === 'x' ? 1 : 0.45);
    };
    drums(st.drums);
    if (this.heat > 0.3 || this.danger) drums(st.hotDrums);
    const tone = (i: number): number => chord[i % chord.length] + this.transpose;

    const b = st.bass.line[beat];
    if (b !== '.') this.note(st.bass.voice, tone(+b) - (chord[0] > 7 ? 36 : 24), len * 2.4, st.bass.gain, t);
    // 伴奏轉位到旋律下方，兩條線才分得開
    const under = (i: number): number => tone(i) - (chord[i % chord.length] > 9 ? 12 : 0) - (st.comp.voice === 'koto' ? 12 : 0);
    const c = st.comp.line[beat];
    if (c === 'x') chord.forEach((_, i) => this.note(st.comp.voice, under(i), st.comp.len, st.comp.gain, t + i * 0.006));
    else if (c !== '.') this.note(st.comp.voice, under(+c), st.comp.len, st.comp.gain, t);

    // 快沒時間：拿掉旋律換成急促的單音，讓耳朵知道要快
    if (this.danger) {
      if (s % 2 === 0) this.note('pluck', under(0) + (s % 4 === 0 ? 24 : 12), 0.08, 0.2, t);
    } else {
      const n = this.lead.find((x) => x.step === s);
      if (n) {
        this.note(st.lead.voice, n.semi + this.transpose + st.lead.octave * 12, len * 2.6, st.lead.gain, t);
        if (this.heat > 0.6 && n.semi <= 4) this.note(st.lead.voice, n.semi + this.transpose + st.lead.octave * 12 + 12, len * 1.4, st.lead.gain * 0.35, t);
      }
    }
    // 魔王動機：半音下行，放在小喇叭也發得出的音域
    if (this.boss && s % 2 === 0) this.note('brass', this.transpose - 12 + [0, 0, 1, 0, 0, 3, 1, 0][beat / 2], 0.13, 0.13, t);
  }

  private env(t: number, dur: number, vol: number, attack = 0.004): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(vol * 0.04, t + attack + dur);
    g.gain.linearRampToValueAtTime(0, t + attack + dur + 0.03);
    g.connect(this.bus);
    return g;
  }

  private osc(type: OscillatorType, f: number, t: number, dur: number, to: AudioNode): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.connect(to);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  private filtered(to: AudioNode, t: number, from: number, end: number, dur: number): BiquadFilterNode {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(end, t + dur);
    f.connect(to);
    return f;
  }

  private note(v: Voice, semi: number, dur: number, vol: number, t: number): void {
    const f = hz(semi);
    switch (v) {
      case 'square':
        this.osc('square', f, t, dur, this.env(t, dur, vol));
        break;
      case 'sub':
        this.osc('sine', f, t, dur, this.env(t, dur, vol, 0.012));
        this.osc('triangle', f, t, dur, this.env(t, dur, vol * 0.35, 0.012));
        break;
      case 'bass':
        this.osc('sawtooth', f, t, dur, this.filtered(this.env(t, dur, vol), t, Math.min(2200, f * 12), f * 2.5, dur));
        break;
      case 'pluck':
        this.osc('triangle', f, t, dur, this.env(t, dur, vol));
        break;
      case 'marimba':
        this.osc('sine', f, t, dur + 0.12, this.env(t, dur + 0.12, vol));
        this.osc('sine', f * 3.93, t, 0.06, this.env(t, 0.06, vol * 0.4, 0.002));
        break;
      case 'koto': {
        const e = this.env(t, dur + 0.25, vol, 0.002);
        const o = this.osc('sawtooth', f, t, dur + 0.25, this.filtered(e, t, Math.min(7000, f * 9), f * 1.3, 0.22));
        // 撥弦瞬間音高微微偏高再落下
        o.frequency.setValueAtTime(f * 1.012, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
        break;
      }
      case 'brass': {
        const flt = this.filtered(this.env(t, dur, vol, 0.02), t, f * 6, f * 2, dur);
        this.osc('sawtooth', f * 1.004, t, dur, flt);
        this.osc('sawtooth', f * 0.996, t, dur, flt);
        break;
      }
      case 'ep': {
        // FM 電鋼琴
        const o = this.osc('sine', f, t, dur, this.env(t, dur, vol, 0.006));
        const depth = this.ctx.createGain();
        depth.gain.setValueAtTime(f * 1.6, t);
        depth.gain.exponentialRampToValueAtTime(f * 0.08, t + Math.min(0.5, dur));
        depth.connect(o.frequency);
        this.osc('sine', f * 2, t, dur, depth);
        break;
      }
    }
  }

  private hit(t: number, dur: number, type: BiquadFilterType, freq: number, vol: number): void {
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    s.buffer = this.noise;
    f.type = type;
    f.frequency.value = freq;
    s.connect(f).connect(this.env(t, dur, vol, 0.001));
    s.start(t, Math.random() * 0.05, dur + 0.05);
  }

  private drum(d: Drum, t: number, k: number): void {
    const thump = (from: number, to: number, dur: number, vol: number): void => {
      const o = this.osc('sine', from, t, dur, this.env(t, dur, vol * k, 0.002));
      o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6);
    };
    switch (d) {
      case 'kick': thump(125, 46, 0.16, 0.27); break;
      case 'taiko': thump(150, 62, 0.34, 0.26); this.hit(t, 0.05, 'lowpass', 900, 0.16 * k); break;
      case 'snare': thump(210, 150, 0.08, 0.13); this.hit(t, 0.11, 'highpass', 1500, 0.15 * k); break;
      case 'clap': this.hit(t, 0.09, 'bandpass', 1700, 0.24 * k); break;
      case 'hat': this.hit(t, 0.035, 'highpass', 7500, 0.1 * k); break;
      case 'shaker': this.hit(t, 0.03, 'bandpass', 5200, 0.08 * k); break;
      case 'rim': this.osc('triangle', 820, t, 0.03, this.env(t, 0.03, 0.14 * k, 0.001)); this.hit(t, 0.02, 'bandpass', 2600, 0.12 * k); break;
    }
  }
}
