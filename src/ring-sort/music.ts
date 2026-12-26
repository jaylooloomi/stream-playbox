import { SeededRng } from '../engine/prng';

/**
 * 情境音樂引擎：5 種風格＋各自的環境音，全部即時合成，沒有外部音檔（也就沒有授權問題）。
 * 旋律用「動機 → 重複 → 對比 → 收尾」的樂句結構發展，每次種子不同，所以能無限播放又不像亂彈。
 * 只依賴 BaseAudioContext，因此可用 OfflineAudioContext 渲染成音檔來檢查。
 */

export type MusicId = 'lofi' | 'workshop' | 'forest' | 'theatre' | 'morning';

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

interface NoteOpt {
  pan?: number;
  /** 送往殘響的比例 */
  wet?: number;
}

/** 一組樂器；所有聲音走同一個輸出與殘響。 */
export class Band {
  readonly out: GainNode;
  private reverb: ConvolverNode;
  private white: AudioBuffer;
  private pinkBuffer: AudioBuffer | null = null;

  constructor(
    readonly ctx: BaseAudioContext,
    dest: AudioNode,
    roomSeconds: number
  ) {
    this.out = ctx.createGain();
    this.out.connect(dest);
    this.reverb = ctx.createConvolver();
    const sr = ctx.sampleRate;
    const ir = ctx.createBuffer(2, Math.floor(sr * roomSeconds), sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < d.length; i++) {
        const k = i / d.length;
        // 尾音越後面越暗，像真實空間
        low += (Math.random() * 2 - 1 - low) * (0.75 - 0.6 * k);
        d[i] = low * (1 - k) ** 2.6;
      }
    }
    this.reverb.buffer = ir;
    const back = ctx.createGain();
    back.gain.value = 0.55;
    this.reverb.connect(back).connect(this.out);

    this.white = ctx.createBuffer(1, sr, sr);
    const w = this.white.getChannelData(0);
    for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
  }

  /** 環境底噪用的粉紅噪音，用到才產生 */
  get pink(): AudioBuffer {
    if (this.pinkBuffer) return this.pinkBuffer;
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(2, sr * 7, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let [a, b, c] = [0, 0, 0];
      for (let i = 0; i < d.length; i++) {
        const x = Math.random() * 2 - 1;
        a = 0.99765 * a + x * 0.099046;
        b = 0.963 * b + x * 0.2965164;
        c = 0.57 * c + x * 1.0526913;
        d[i] = (a + b + c + x * 0.1848) * 0.16;
      }
    }
    return (this.pinkBuffer = buf);
  }

  dispose(): void {
    this.out.disconnect();
    this.reverb.disconnect();
  }

  /** 建立一個有起音與衰減的音量包絡，傳回要接進去的節點。 */
  private env(t: number, attack: number, dur: number, peak: number, o: NoteOpt, hold = 0): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    if (hold > 0) g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + dur);
    const p = this.ctx.createStereoPanner();
    p.pan.value = o.pan ?? 0;
    g.connect(p).connect(this.out);
    if (o.wet) {
      // 反向聲道加短延遲，讓樂器有寬度但中央仍清楚
      const d = this.ctx.createDelay(0.05);
      const far = this.ctx.createStereoPanner();
      const w = this.ctx.createGain();
      d.delayTime.value = 0.017;
      far.pan.value = (o.pan ?? 0) > 0 ? -0.9 : 0.9;
      w.gain.value = 0.38;
      p.connect(d).connect(w).connect(far).connect(this.out);
      const s = this.ctx.createGain();
      s.gain.value = o.wet;
      p.connect(s).connect(this.reverb);
    }
    return g;
  }

  private osc(type: OscillatorType, f: number, t: number, end: number, to: AudioNode, gain = 1, detune = 0): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    o.connect(g).connect(to);
    o.start(t);
    o.stop(end + 0.05);
    return o;
  }

  private filter(type: BiquadFilterType, f: number, q: number, to: AudioNode): BiquadFilterNode {
    const n = this.ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    n.connect(to);
    return n;
  }

  /** 電鋼琴：FM 合成，敲得重時音色較亮 */
  ep(m: number, t: number, dur: number, v: number, o: NoteOpt = {}): void {
    const f = hz(m);
    const e = this.env(t, 0.006, dur, v, o);
    const car = this.osc('sine', f, t, t + dur, e);
    const mod = this.ctx.createOscillator();
    const idx = this.ctx.createGain();
    mod.frequency.value = f;
    idx.gain.setValueAtTime(f * (0.9 + v * 4), t);
    idx.gain.exponentialRampToValueAtTime(f * 0.08, t + Math.min(dur, 0.9));
    mod.connect(idx).connect(car.frequency);
    mod.start(t);
    mod.stop(t + dur + 0.05);
    this.osc('sine', f * 4, t, t + 0.25, this.env(t, 0.003, 0.2, v * 0.1, o));
  }

  /** 尼龍弦／撥弦：亮度隨時間快速變暗 */
  pluck(m: number, t: number, dur: number, v: number, o: NoteOpt = {}): void {
    const f = hz(m);
    const e = this.env(t, 0.004, dur, v, o);
    const lp = this.filter('lowpass', f * 7, 0.8, e);
    lp.frequency.setValueAtTime(Math.min(7000, f * 9), t);
    lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + dur * 0.6);
    this.osc('sawtooth', f, t, t + dur, lp, 0.45);
    this.osc('triangle', f, t, t + dur, lp, 0.75, 3);
  }

  /** 木質敲擊旋律（馬林巴／卡林巴） */
  wood(m: number, t: number, dur: number, v: number, o: NoteOpt = {}): void {
    const f = hz(m);
    this.osc('sine', f, t, t + dur, this.env(t, 0.003, dur, v, o));
    this.osc('sine', f * 3.93, t, t + 0.12, this.env(t, 0.002, 0.1, v * 0.28, o));
  }

  /** 鐘琴／音樂盒 */
  bell(m: number, t: number, dur: number, v: number, o: NoteOpt = {}): void {
    const f = hz(m);
    this.osc('sine', f, t, t + dur, this.env(t, 0.003, dur, v, o));
    this.osc('sine', f * 2, t, t + dur * 0.5, this.env(t, 0.003, dur * 0.45, v * 0.3, o));
    this.osc('sine', f * 5.4, t, t + 0.2, this.env(t, 0.002, 0.16, v * 0.12, o));
  }

  bass(m: number, t: number, dur: number, v: number): void {
    const f = hz(m);
    const e = this.env(t, 0.012, dur, v, {});
    const lp = this.filter('lowpass', 700, 0.6, e);
    this.osc('triangle', f, t, t + dur, lp, 0.9);
    this.osc('sawtooth', f, t, t + dur, lp, 0.34);
  }

  /** 鋪底和弦 */
  pad(notes: readonly number[], t: number, dur: number, v: number, cut: number, wet = 0.5): void {
    notes.forEach((m, i) => {
      const e = this.env(t, Math.min(1.4, dur * 0.35), dur * 0.55, v, { pan: (i - (notes.length - 1) / 2) * 0.35, wet }, dur * 0.35);
      const lp = this.filter('lowpass', cut, 0.5, e);
      for (const d of [-7, 6]) this.osc('sawtooth', hz(m), t, t + dur * 1.3, lp, 0.5, d);
    });
  }

  flute(m: number, t: number, dur: number, v: number, o: NoteOpt = {}): void {
    const f = hz(m);
    const e = this.env(t, 0.07, 0.22, v, o, Math.max(0.05, dur - 0.2));
    const main = this.osc('sine', f, t, t + dur + 0.3, e);
    const lfo = this.ctx.createOscillator();
    const depth = this.ctx.createGain();
    lfo.frequency.value = 4.8;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.5, dur));
    lfo.connect(depth).connect(main.frequency);
    lfo.start(t);
    lfo.stop(t + dur + 0.35);
    this.osc('triangle', f * 2, t, t + dur + 0.3, e, 0.09);
    this.hiss(t, dur, v * 0.12, 'bandpass', f * 2, 2, o);
  }

  hiss(t: number, dur: number, v: number, type: BiquadFilterType, f: number, q = 1, o: NoteOpt = {}): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.white;
    src.loop = true;
    src.connect(this.filter(type, f, q, this.env(t, 0.002, dur, v, o)));
    src.start(t, Math.random() * 0.8);
    src.stop(t + dur + 0.05);
  }

  kick(t: number, v: number): void {
    const o = this.osc('sine', 150, t, t + 0.25, this.env(t, 0.003, 0.22, v, {}));
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.09);
  }

  /** 音高滑動的短音：鳥鳴、水滴 */
  chirp(t: number, from: number, to: number, dur: number, v: number, o: NoteOpt): void {
    const n = this.osc('sine', from, t, t + dur, this.env(t, dur * 0.25, dur * 0.75, v, o));
    n.frequency.setValueAtTime(from, t);
    n.frequency.exponentialRampToValueAtTime(to, t + dur);
  }
}

// ───────────────────────── 作曲 ─────────────────────────

export interface MelodyNote {
  step: number;
  /** 相對於主音的半音數 */
  semi: number;
  /** 長度（步） */
  len: number;
}

export interface MelodyPlan {
  scale: readonly number[];
  stepsPerBar: number;
  /** 兩小節一句的節奏型 */
  rhythms: ReadonlyArray<readonly number[]>;
  /** 旋律音域中心（音階級數） */
  center: number;
}

const degree = (scale: readonly number[], d: number): number => {
  const n = scale.length;
  return scale[((d % n) + n) % n] + 12 * Math.floor(d / n);
};

/**
 * 寫一段 8 小節旋律：動機 A → A 的變奏 → 對比 B → A 收尾。
 * 強拍與句尾落在當下的和弦音，其餘級進，聽起來才像「一句話」。
 */
export function composePhrase(plan: MelodyPlan, chords: ReadonlyArray<readonly number[]>, rng: SeededRng): MelodyNote[] {
  const { scale, stepsPerBar, rhythms, center } = plan;
  const span = stepsPerBar * 2;
  const make = (): { r: readonly number[]; c: number[] } => {
    const r = rhythms[rng.int(0, rhythms.length - 1)];
    let d = center + rng.int(-1, 2);
    const dir = rng.next() < 0.5 ? 1 : -1;
    const c = r.map((_, i) => {
      if (i > 0) d += rng.next() < 0.75 ? (i < r.length / 2 ? dir : -dir) : rng.int(-2, 2);
      d = Math.max(center - 4, Math.min(center + 5, d));
      return d;
    });
    return { r, c };
  };
  const a = make();
  const b = make();
  const lift = rng.int(1, 2);
  const parts = [a, { r: a.r, c: a.c.map((d, i) => (i >= a.c.length - 2 ? d + lift : d)) }, { r: b.r, c: b.c.map((d) => d + 1) }, a];
  const out: MelodyNote[] = [];
  parts.forEach((p, part) => {
    p.r.forEach((at, i) => {
      const chord = chords[(part * 2 + Math.floor(at / stepsPerBar)) % chords.length];
      let semi = degree(scale, p.c[i]);
      const last = part === 3 && i === p.r.length - 1;
      // 比和弦音高半音的經過音最刺耳，一律靠回和弦音
      const harsh = chord.some((c) => (((semi - c) % 12) + 12) % 12 === 1);
      if (last || harsh || at % (stepsPerBar / 2) === 0) semi = nearest(semi, chord);
      // 跨句大跳就移到最近的八度，保持好唱
      const prev = out[out.length - 1];
      if (prev && semi - prev.semi > 9) semi -= 12;
      else if (prev && prev.semi - semi > 9) semi += 12;
      const next = i + 1 < p.r.length ? p.r[i + 1] : span;
      out.push({ step: part * span + at, semi, len: next - at });
    });
  });
  return out;
}

function nearest(semi: number, chord: readonly number[]): number {
  let best = semi;
  let dist = Infinity;
  for (const c of chord)
    for (let o = -24; o <= 36; o += 12) {
      const d = Math.abs(c + o - semi);
      if (d < dist) [best, dist] = [c + o, d];
    }
  return best;
}

interface Beat {
  t: number;
  step: number;
  bar: number;
  /** 一步的秒數 */
  s: number;
  chord: readonly number[];
  nextChord: readonly number[];
  note: MelodyNote | null;
  /** 0 前奏／留白、1 主段、2 滿編 */
  section: number;
  energy: number;
  rng: SeededRng;
}

export interface MusicStyle {
  id: MusicId;
  name: string;
  ambience: string;
  bpm: number;
  stepsPerBar: number;
  /** 後半拍延後比例，0 為平直 */
  swing: number;
  root: number;
  room: number;
  level: number;
  airLevel: number;
  chordsA: ReadonlyArray<readonly number[]>;
  chordsB: ReadonlyArray<readonly number[]>;
  plan: MelodyPlan;
  play: (b: Band, k: Beat) => void;
  /** 持續的環境底噪：[濾波類型, 頻率, Q, 音量, 起伏週期秒] */
  bed: ReadonlyArray<readonly [BiquadFilterType, number, number, number, number]>;
  /** 每 0.25 秒呼叫一次，隨機放點綴音 */
  detail: (b: Band, t: number, rng: SeededRng) => void;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const PENTA = [0, 2, 4, 7, 9];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const vary = (k: Beat, v: number): number => v * (0.86 + k.rng.next() * 0.28);

function bird(b: Band, t: number, rng: SeededRng, base: number, v: number): void {
  const pan = rng.range(-0.8, 0.8);
  const n = rng.int(2, 5);
  const up = rng.next() < 0.5;
  for (let i = 0; i < n; i++) {
    const f = base * rng.range(0.92, 1.1);
    b.chirp(t + i * rng.range(0.1, 0.16), f, f * (up ? 1.25 : 0.8), rng.range(0.05, 0.1), v, { pan, wet: 0.5 });
  }
}

export const STYLES: readonly MusicStyle[] = [
  {
    id: 'lofi',
    name: '深夜 Lo-fi',
    ambience: '窗外細雨與唱片雜訊',
    bpm: 74, stepsPerBar: 16, swing: 0.24, root: 53, room: 1.6, level: 1.25, airLevel: 1,
    chordsA: [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]],
    chordsB: [[5, 9, 12, 16], [4, 7, 11, 14], [2, 5, 9, 12], [7, 11, 14, 17]],
    plan: { scale: PENTA, stepsPerBar: 16, center: 6, rhythms: [[0, 6, 10, 16, 22], [2, 6, 12, 18, 24], [0, 4, 10, 20], [6, 8, 14, 22, 26]] },
    play: (b, k) => {
      const s = k.step % 16;
      if (s === 0 || (s === 10 && k.section > 0))
        k.chord.forEach((c, i) => b.ep(53 + c, k.t + i * 0.012, s === 0 ? 2.2 : 1.1, vary(k, s === 0 ? 0.075 : 0.045), { pan: (i - 1.5) * 0.2, wet: 0.3 }));
      if (s === 0) b.bass(41 + (k.chord[0] % 12), k.t, 0.9, 0.18);
      if (s === 7 && k.section > 0) b.bass(41 + (k.chord[0] % 12) + (k.rng.next() < 0.3 ? 7 : 0), k.t, 0.5, 0.16);
      if (s === 14 && k.rng.next() < 0.4) b.bass(40 + (k.nextChord[0] % 12), k.t, 0.25, 0.12);
      if (k.section > 0) {
        if (s === 0 || s === 9) b.kick(k.t, 0.2);
        if (s === 4 || s === 12) b.hiss(k.t, 0.11, 0.06, 'bandpass', 4500, 0.8, { wet: 0.25 });
        if (s % 2 === 0) b.hiss(k.t, 0.035, vary(k, s % 4 === 2 ? 0.035 : 0.02), 'highpass', 7500, 0.7, { pan: 0.25 });
      }
      if (k.note) b.ep(65 + k.note.semi, k.t, Math.min(1.8, k.note.len * k.s * 1.4), vary(k, 0.1), { pan: -0.15, wet: 0.45 });
    },
    bed: [['bandpass', 1400, 0.35, 0.034, 11], ['lowpass', 320, 0.4, 0.05, 17]],
    detail: (b, t, rng) => {
      if (rng.next() < 0.15) b.hiss(t + rng.next() * 0.2, 0.006, rng.range(0.01, 0.02), 'highpass', 3500, 0.7, { pan: rng.range(-0.5, 0.5) });
      if (rng.next() < 0.1) b.chirp(t, 1500, 800, 0.05, 0.012, { pan: rng.range(-0.8, 0.8), wet: 0.7 });
    },
  },
  {
    id: 'workshop',
    name: '木工坊小爵士',
    ambience: '爐火劈啪聲',
    bpm: 96, stepsPerBar: 16, swing: 0.3, root: 55, room: 1.1, level: 1.55, airLevel: 1.1,
    chordsA: [[0, 4, 7, 9], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]],
    chordsB: [[5, 9, 12, 14], [6, 9, 12, 15], [0, 4, 7, 9], [7, 11, 14, 17]],
    plan: { scale: MAJOR, stepsPerBar: 16, center: 8, rhythms: [[0, 4, 6, 10, 16, 20], [2, 4, 8, 14, 16, 22], [0, 6, 8, 12, 20, 24], [4, 6, 8, 18, 20, 24]] },
    play: (b, k) => {
      const s = k.step % 16;
      // 走路低音：根音、五度、三度、經過音
      if (s % 4 === 0) {
        const walk = [k.chord[0], k.chord[2], k.chord[1], k.nextChord[0] + (k.rng.next() < 0.5 ? 1 : -1)][s / 4];
        b.bass(43 + (((walk % 12) + 12) % 12), k.t, 0.34, vary(k, 0.24));
      }
      if (s === 6 || (s === 14 && k.section > 0)) k.chord.slice(1).forEach((c, i) => b.pluck(55 + c, k.t + i * 0.01, 0.28, vary(k, 0.05), { pan: 0.3, wet: 0.15 }));
      if (k.section > 0) {
        if (s === 4 || s === 12) b.hiss(k.t, 0.16, 0.05, 'bandpass', 3000, 0.6, { pan: -0.2, wet: 0.15 });
        if (s % 4 === 0 || s % 8 === 6) b.hiss(k.t, 0.05, vary(k, 0.028), 'highpass', 6500, 0.7, { pan: 0.2 });
        if (k.section > 1 && s === 10) b.wood(84, k.t, 0.05, 0.05, { pan: 0.5 });
      }
      if (k.note) b.wood(55 + k.note.semi, k.t, 0.6, vary(k, 0.15), { pan: -0.1, wet: 0.25 });
    },
    bed: [['lowpass', 220, 0.5, 0.11, 5], ['bandpass', 900, 0.4, 0.025, 7]],
    detail: (b, t, rng) => {
      const n = rng.next() < 0.18 ? rng.int(2, 5) : rng.next() < 0.5 ? 1 : 0;
      for (let i = 0; i < n; i++) b.hiss(t + rng.next() * 0.24, rng.range(0.005, 0.02), rng.range(0.02, 0.09), 'bandpass', rng.range(1200, 4200), 1.5, { pan: rng.range(-0.4, 0.4), wet: 0.1 });
    },
  },
  {
    id: 'forest',
    name: '森林冥想',
    ambience: '溪流、微風與鳥鳴',
    bpm: 66, stepsPerBar: 16, swing: 0, root: 50, room: 3.4, level: 1.2, airLevel: 0.8,
    chordsA: [[0, 7, 14, 16], [5, 12, 16, 21], [9, 16, 19, 24], [7, 14, 17, 21]],
    chordsB: [[5, 12, 16, 21], [0, 7, 14, 16], [2, 9, 16, 17], [7, 14, 19, 21]],
    plan: { scale: PENTA, stepsPerBar: 16, center: 6, rhythms: [[0, 8, 12, 20], [4, 8, 16, 24], [0, 6, 16, 22], [0, 12, 16]] },
    play: (b, k) => {
      const s = k.step % 16;
      if (s === 0) b.pad(k.chord.map((c) => 50 + c), k.t, 16 * k.s, 0.026, 1000, 0.7);
      if (s === 0) b.bass(38 + (k.chord[0] % 12), k.t, 2.6, 0.15);
      // 卡林巴琶音
      if (s % 4 === 0 || (k.section > 0 && s % 4 === 2 && k.rng.next() < 0.6))
        b.wood(62 + k.chord[[0, 2, 1, 3, 2, 1, 3, 2][(s / 2) % 8]], k.t, 1.2, vary(k, 0.075), { pan: s % 8 < 4 ? -0.35 : 0.35, wet: 0.6 });
      if (k.note) b.flute(50 + k.note.semi, k.t, Math.min(2.4, k.note.len * k.s * 0.92), vary(k, 0.06), { pan: 0.1, wet: 0.8 });
    },
    bed: [['bandpass', 1300, 0.5, 0.07, 9], ['lowpass', 480, 0.3, 0.07, 14]],
    detail: (b, t, rng) => {
      if (rng.next() < 0.055) bird(b, t, rng, rng.range(2600, 4200), 0.016);
      if (rng.next() < 0.18) b.chirp(t + rng.next() * 0.2, rng.range(500, 900), rng.range(900, 1500), 0.05, 0.012, { pan: rng.range(-0.6, 0.6), wet: 0.5 });
    },
  },
  {
    id: 'theatre',
    name: '劇院圓舞曲',
    ambience: '開演前的觀眾席',
    bpm: 108, stepsPerBar: 12, swing: 0, root: 57, room: 2.6, level: 1.45, airLevel: 1.1,
    chordsA: [[0, 3, 7, 12], [5, 8, 12, 17], [7, 11, 14, 17], [0, 3, 7, 12]],
    chordsB: [[8, 12, 15, 20], [3, 7, 10, 15], [5, 8, 12, 17], [7, 11, 14, 17]],
    plan: { scale: MINOR, stepsPerBar: 12, center: 9, rhythms: [[0, 4, 8, 12, 20], [0, 6, 8, 12, 16], [0, 8, 12, 14, 16, 20], [4, 8, 12, 20]] },
    play: (b, k) => {
      const s = k.step % 12;
      // 圓舞曲「蹦恰恰」
      if (s === 0) b.bass(45 + ((k.chord[0] + 3) % 12) - 3, k.t, 0.55, 0.24);
      if (s === 4 || s === 8) k.chord.slice(1).forEach((c, i) => b.pluck(57 + c, k.t + i * 0.006, 0.3, vary(k, 0.045), { pan: (i - 1) * 0.3, wet: 0.4 }));
      if (s === 0 && k.bar % 2 === 0 && k.section > 0) b.pad(k.chord.slice(0, 3).map((c) => 57 + c), k.t, 24 * k.s, 0.022, 1500, 0.6);
      if (k.note) {
        b.bell(57 + k.note.semi, k.t, 1.3, vary(k, 0.11), { pan: 0.15, wet: 0.5 });
        if (k.section > 1) b.bell(69 + k.note.semi, k.t, 0.9, 0.025, { pan: -0.25, wet: 0.5 });
      }
    },
    bed: [['bandpass', 480, 0.7, 0.07, 3.1], ['bandpass', 900, 1.1, 0.028, 1.9], ['lowpass', 180, 0.4, 0.05, 13]],
    detail: (b, t, rng) => {
      // 模糊的人聲起伏與椅子聲
      if (rng.next() < 0.45) b.hiss(t + rng.next() * 0.2, rng.range(0.08, 0.22), rng.range(0.008, 0.022), 'bandpass', rng.range(350, 1100), 4, { pan: rng.range(-0.9, 0.9), wet: 0.8 });
      if (rng.next() < 0.012) b.wood(45, t, 0.09, 0.03, { pan: rng.range(-0.8, 0.8), wet: 0.9 });
    },
  },
  {
    id: 'morning',
    name: '晨光 Bossa',
    ambience: '遠方海浪與麻雀',
    bpm: 112, stepsPerBar: 16, swing: 0.04, root: 52, room: 1.4, level: 1.7, airLevel: 0.65,
    chordsA: [[0, 4, 7, 11], [0, 4, 7, 9], [2, 5, 9, 12], [7, 11, 14, 16]],
    chordsB: [[5, 9, 12, 16], [5, 8, 12, 14], [4, 7, 11, 14], [2, 5, 9, 12]],
    plan: { scale: MAJOR, stepsPerBar: 16, center: 8, rhythms: [[0, 6, 12, 16, 22], [3, 6, 10, 16, 19, 22], [0, 3, 6, 16, 24], [6, 10, 12, 19, 26]] },
    play: (b, k) => {
      const s = k.step % 16;
      const clave = [0, 3, 6, 10, 12];
      if (clave.includes(s)) k.chord.slice(1).forEach((c, i) => b.pluck(52 + c, k.t + i * 0.008, 0.42, vary(k, 0.055), { pan: -0.25, wet: 0.2 }));
      if (s === 0 || s === 8) b.bass(40 + (s === 0 ? k.chord[0] : k.chord[2]) % 12, k.t, 0.6, 0.22);
      if ((s === 6 || s === 14) && k.section > 0) b.bass(40 + k.chord[2] % 12, k.t, 0.22, 0.13);
      if (k.section > 0) {
        b.hiss(k.t, 0.045, vary(k, s % 4 === 0 ? 0.022 : 0.012), 'highpass', 6000, 0.6, { pan: 0.35 });
        if ([0, 3, 6, 10, 13].includes(s) && k.section > 1) b.wood(79, k.t, 0.04, 0.04, { pan: 0.45 });
      }
      if (k.note) b.ep(64 + k.note.semi, k.t, Math.min(1.4, k.note.len * k.s * 1.2), vary(k, 0.1), { pan: 0.1, wet: 0.35 });
    },
    bed: [['lowpass', 700, 0.3, 0.09, 11], ['lowpass', 900, 0.3, 0.07, 17], ['bandpass', 3200, 0.4, 0.018, 13]],
    detail: (b, t, rng) => {
      if (rng.next() < 0.045) bird(b, t, rng, rng.range(3400, 5000), 0.012);
    },
  },
];

export const styleById = (id: MusicId): MusicStyle => STYLES.find((s) => s.id === id)!;

/** 播放一種風格：音樂與環境音分開兩條音軌，可各自調音量、淡入淡出。 */
export class MusicPlayer {
  private band: Band;
  private airBand: Band;
  readonly music: GainNode;
  readonly air: GainNode;
  private beds: AudioBufferSourceNode[] = [];
  private lfos: OscillatorNode[] = [];
  private step = 0;
  private next: number;
  private nextDetail: number;
  private melody = new Map<number, MelodyNote>();
  private theme: MelodyNote[] = [];
  private rng: SeededRng;
  /** 0 平靜 → 1 緊張：越高編制越滿 */
  energy = 0.4;

  constructor(
    private ctx: BaseAudioContext,
    musicOut: AudioNode,
    airOut: AudioNode,
    readonly style: MusicStyle,
    seed: number,
    startAt: number
  ) {
    this.rng = new SeededRng(seed);
    this.music = ctx.createGain();
    this.air = ctx.createGain();
    this.music.connect(musicOut);
    // 去掉聽不清、只會讓喇叭悶住的低頻
    const cut = ctx.createBiquadFilter();
    cut.type = 'highpass';
    cut.frequency.value = 130;
    this.air.connect(cut).connect(airOut);
    this.air.gain.value = style.airLevel;
    this.music.gain.value = style.level;
    this.band = new Band(ctx, this.music, style.room);
    this.airBand = new Band(ctx, this.air, style.room);
    this.next = startAt;
    this.nextDetail = startAt;
    for (const [type, f, q, v, period] of style.bed) {
      const src = ctx.createBufferSource();
      src.buffer = this.airBand.pink;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = f;
      filter.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = v;
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 1 / period;
      depth.gain.value = v * 0.32;
      lfo.connect(depth).connect(g.gain);
      src.connect(filter).connect(g).connect(this.airBand.out);
      src.start(startAt, this.rng.next() * 6);
      lfo.start(startAt);
      this.beds.push(src);
      this.lfos.push(lfo);
    }
  }

  /** 把 until 秒以前的音符都排進去 */
  schedule(until: number): void {
    const st = this.style;
    const s = 60 / st.bpm / 4;
    const phrase = st.stepsPerBar * 8;
    // 分頁暫停後回來：跳過錯過的拍子，不要一次全部爆出來
    while (this.next < this.ctx.currentTime - 0.05 && this.ctx.currentTime > 0) {
      this.next += s;
      this.step++;
    }
    while (this.next < until) {
      const inPhrase = this.step % phrase;
      const round = Math.floor(this.step / phrase);
      const chords = round % 4 === 2 ? st.chordsB : st.chordsA;
      if (inPhrase === 0 || this.melody.size === 0) {
        this.melody.clear();
        // 主題會反覆再現才有記憶點；每 4 段中有一段對比句，每 8 段換新主題
        const bridge = round % 4 === 2;
        if (!bridge && (round % 8 === 0 || this.theme.length === 0)) this.theme = composePhrase(st.plan, chords, this.rng);
        for (const n of bridge ? composePhrase(st.plan, chords, this.rng) : this.theme) this.melody.set(n.step, n);
      }
      const bar = Math.floor(inPhrase / st.stepsPerBar);
      // 前 4 小節是前奏；每 4 段留一段沒有旋律，避免聽膩
      const intro = round === 0 && bar < 4;
      const breath = round % 4 === 3 && bar < 4;
      const section = intro ? 0 : breath ? (this.energy > 0.7 ? 1 : 0) : this.energy > 0.6 || round % 4 === 2 ? 2 : 1;
      const swing = this.step % 2 === 1 ? st.swing * s : 0;
      st.play(this.band, {
        t: Math.max(this.next + swing + this.rng.next() * 0.006, this.ctx.currentTime),
        step: this.step, bar, s,
        chord: chords[bar % chords.length],
        nextChord: chords[(bar + 1) % chords.length],
        note: intro || breath ? null : (this.melody.get(inPhrase) ?? null),
        section, energy: this.energy, rng: this.rng,
      });
      this.step++;
      this.next += s;
    }
    if (this.nextDetail < this.ctx.currentTime) this.nextDetail = this.ctx.currentTime;
    while (this.nextDetail < until) {
      st.detail(this.airBand, this.nextDetail, this.rng);
      this.nextDetail += 0.25;
    }
  }

  fadeIn(at: number, seconds: number): void {
    for (const [g, v] of [[this.music, this.style.level], [this.air, this.style.airLevel]] as const) {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(v, at + seconds);
    }
  }

  stop(seconds: number): void {
    const t = this.ctx.currentTime;
    for (const g of [this.music, this.air]) {
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0, t, seconds / 4);
    }
    for (const n of [...this.beds, ...this.lfos]) n.stop(t + seconds + 0.2);
    this.beds[0].onended = () => {
      this.band.dispose();
      this.airBand.dispose();
      this.music.disconnect();
      this.air.disconnect();
    };
  }
}
