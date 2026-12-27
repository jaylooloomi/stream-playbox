import { SeededRng } from '../../src/engine/prng';
import type { MusicStyle } from '../../src/cat-bank/music';

/**
 * 五種情境音樂＋各自的環境音，全部由程式合成（原創旋律，無外部素材，直播可用）。
 * 只在開發時使用：算成可無縫循環的音檔放進 public/audio/cat-bank/，玩家端不跑這份程式。
 */
export type { MusicStyle };

interface Score {
  bpm: number;
  /** 後半拍延後的比例，0 = 平均八分音符 */
  swing: number;
  /** 每小節一個和弦：低音＋和聲音 */
  chords: string[];
  /** 每小節 8 個八分音符，「.」為休止或延續 */
  melody: string[];
}

/** 每首寫 24 小節：A 段、B 段、過門各 8 小節；演奏時最後再回到 A 段（換樂器），共 32 小節 */
export const SCORES: Record<MusicStyle, Score> = {
  toybox: {
    bpm: 116,
    swing: 0,
    chords: [
      'C3 E4 G4 C5', 'B2 D4 G4 B4', 'A2 C4 E4 A4', 'F2 C4 F4 A4', 'C3 E4 G4 C5', 'F2 C4 F4 A4', 'G2 D4 F4 B4', 'C3 E4 G4 C5',
      'F2 C4 F4 A4', 'E2 C4 E4 G4', 'D3 D4 F4 A4', 'G2 D4 G4 B4', 'E2 B3 E4 G4', 'A2 C4 E4 A4', 'D3 D4 F4 A4', 'G2 D4 F4 B4',
      'A2 C4 E4 A4', 'E2 B3 E4 G4', 'F2 C4 F4 A4', 'C3 E4 G4 C5', 'D3 D4 F4 A4', 'A2 C4 E4 A4', 'D3 D4 F#4 A4', 'G2 D4 F4 B4',
    ],
    melody: [
      'E5 . G5 . C6 . G5 .', 'D5 . G5 . B5 A5 G5 .', 'C5 . E5 . A5 . E5 .', 'F5 G5 A5 . F5 . . .',
      'E5 . G5 . C6 . G5 .', 'A5 . C6 . A5 F5 . .', 'G5 . F5 . D5 E5 F5 .', 'E5 . C5 . C6 . . .',
      'A5 . . F5 A5 . C6 .', 'G5 . . E5 G5 . . .', 'F5 . A5 . D5 . F5 .', 'G5 A5 B5 . G5 . . .',
      'B5 . G5 . E5 . G5 .', 'A5 . C6 . E5 . A5 .', 'F5 . E5 . D5 . A5 .', 'G5 . D5 . G5 . . .',
      'A5 . . . E5 . . .', 'G5 . . . B4 . . .', 'C5 . F5 . A5 . . .', 'G5 . . . . . E5 .',
      'D5 . F5 . A5 . . .', 'C6 . A5 . E5 . . .', 'D5 . F#5 . A5 . F#5 .', 'G5 . . . B5 . . .',
    ],
  },
  lofi: {
    bpm: 76,
    swing: 0.22,
    chords: [
      'F2 A3 C4 E4', 'E2 G3 B3 D4', 'D2 F3 A3 C4', 'C2 G3 B3 E4', 'F2 A3 C4 E4', 'E2 G3 B3 D4', 'A2 G3 C#4 E4', 'D2 F3 A3 C4',
      'Bb2 A3 D4 F4', 'A2 G3 C4 E4', 'G2 F3 Bb3 D4', 'C2 E3 Bb3 D4', 'F2 A3 C4 E4', 'D2 F3 A3 C4', 'G2 F3 Bb3 D4', 'C2 E3 Bb3 D4',
      'Bb2 A3 D4 F4', 'C2 G3 Bb3 E4', 'A2 G3 C4 E4', 'D2 F3 A3 C4', 'G2 F3 Bb3 D4', 'A2 G3 C4 E4', 'Bb2 A3 D4 F4', 'C2 E3 Bb3 D4',
    ],
    melody: [
      'C5 . . A4 . . G4 .', 'B4 . . . G4 . . .', 'A4 . C5 . D5 . C5 .', 'E5 . . . . . . .',
      'C5 . . A4 . . E5 .', 'D5 . . B4 . . . .', 'C#5 . E5 . G5 . E5 .', 'F5 . . . D5 . . .',
      'D5 . F5 . A5 . . .', 'G5 . E5 . C5 . . .', 'Bb4 . D5 . F5 . D5 .', 'E5 . . . . . . .',
      'A4 . C5 . E5 . . .', 'F5 . D5 . A4 . . .', 'Bb4 . . D5 . . F5 .', 'E5 . . . . . . .',
      'F5 . . . D5 . . .', 'E5 . . . . . G5 .', 'E5 . . . C5 . . .', 'A4 . . . . . . .',
      'D5 . . F5 . . . .', 'E5 . . . C5 . . .', 'D5 . . F5 . . A5 .', 'G5 . . . . . . .',
    ],
  },
  bossa: {
    bpm: 126,
    swing: 0,
    chords: [
      'D2 F3 A3 C4', 'G2 F3 B3 D4', 'C2 E3 B3 D4', 'A2 G3 C#4 E4', 'D2 F3 A3 C4', 'G2 F3 B3 D4', 'C2 E3 G3 D4', 'A2 G3 C#4 E4',
      'F2 E3 A3 C4', 'F2 D3 Ab3 C4', 'E2 D3 G3 B3', 'A2 G3 C#4 E4', 'D2 F3 A3 C4', 'G2 F3 B3 D4', 'C2 E3 A3 D4', 'C2 E3 A3 D4',
      'A2 E3 G3 C4', 'D2 F#3 A3 C4', 'G2 D3 F#3 B3', 'E2 D3 G3 B3', 'F2 E3 A3 C4', 'E2 D3 G3 B3', 'D2 F3 A3 C4', 'A2 G3 C#4 E4',
    ],
    melody: [
      'F5 . . E5 . . D5 .', 'B4 . . D5 . . F5 .', 'E5 . . . G5 . . .', 'C#5 . . E5 . . G5 .',
      'F5 . . A5 . . F5 .', 'D5 . . F5 . . B4 .', 'C5 . . . E5 . . .', 'G5 . E5 . C#5 . . .',
      'A5 . . G5 . . E5 .', 'Ab5 . . F5 . . D5 .', 'G5 . . . B4 . . .', 'C#5 . E5 . G5 . . .',
      'F5 . . D5 . . A4 .', 'B4 . . D5 . . F5 .', 'E5 . . . C5 . . .', '. . G4 . C5 . . .',
      'C5 . . E5 . . G5 .', 'F#5 . . . A5 . . .', 'B5 . . F#5 . . D5 .', 'B4 . . . . . . .',
      'A4 . . C5 . . E5 .', 'D5 . . . B4 . . .', 'C5 . . A4 . . F5 .', 'E5 . . . C#5 . . .',
    ],
  },
  sneaky: {
    bpm: 108,
    swing: 0.28,
    chords: [
      'A2 C4 E4', 'A2 C4 E4', 'D2 F3 A3', 'E2 G#3 D4', 'A2 C4 E4', 'F2 A3 C4', 'E2 G#3 D4', 'A2 C4 E4',
      'D2 F3 A3', 'A2 C4 E4', 'E2 G#3 D4', 'A2 C4 E4', 'D2 F3 A3', 'A2 C4 E4', 'B2 F3 A3', 'E2 G#3 D4',
      'F2 A3 C4', 'C2 G3 C4', 'F2 A3 C4', 'E2 G#3 D4', 'D2 F3 A3', 'A2 C4 E4', 'B2 F3 A3', 'E2 G#3 D4',
    ],
    melody: [
      'A4 . C5 . B4 . C5 A4', '. . E4 . A4 . . .', 'D5 . F5 . E5 . D5 .', 'G#4 . B4 . E4 . . .',
      'A4 . C5 . B4 . C5 A4', 'F4 . A4 . C5 . . .', 'B4 . G#4 . E4 . F#4 G#4', 'A4 . . . . . A4 .',
      'D5 . . F5 . . A5 .', 'E5 . . C5 . . A4 .', 'B4 . D5 . G#4 . B4 .', 'C5 . A4 . . . . .',
      'F5 . E5 . D5 . A4 .', 'C5 . E5 . A4 . . .', 'D5 . F5 . A5 . F5 .', 'E5 . B4 . G#4 . . .',
      'C5 . . . A4 . . .', 'E5 . . . G5 . . .', 'F5 . E5 . C5 . . .', 'G#4 . . . B4 . . .',
      'A4 . . . D5 . . .', 'C5 . . . E5 . . .', 'D5 . . F5 . . A5 .', 'G#5 . . . E5 . . .',
    ],
  },
  maneki: {
    bpm: 100,
    swing: 0,
    chords: [
      'D3 A3 D4', 'D3 A3 D4', 'G2 D4 G4', 'A2 E4 A4', 'G2 D4 G4', 'E2 B3 E4', 'A2 E4 A4', 'D3 A3 D4',
      'G2 D4 G4', 'G2 D4 G4', 'E2 B3 E4', 'D3 A3 D4', 'G2 D4 G4', 'E2 B3 E4', 'A2 E4 A4', 'A2 E4 A4',
      'E2 B3 E4', 'A2 E4 A4', 'D3 A3 D4', 'G2 D4 G4', 'E2 B3 E4', 'G2 D4 G4', 'A2 E4 A4', 'A2 E4 A4',
    ],
    melody: [
      'D5 . E5 G5 A5 . G5 E5', 'D5 . B4 . A4 . . .', 'B4 . D5 . E5 G5 E5 D5', 'E5 . . . . . A5 .',
      'B5 . A5 G5 A5 . E5 .', 'G5 . E5 D5 B4 . . .', 'A4 B4 D5 . E5 . B4 .', 'D5 . . . . . . .',
      'G5 . . A5 B5 . D6 .', 'B5 . A5 . G5 . . .', 'E5 . G5 . A5 . G5 E5', 'D5 . . . E5 . . .',
      'G5 . . A5 B5 . A5 .', 'G5 . E5 . D5 . B4 .', 'A4 . B4 . D5 E5 G5 .', 'A5 . . . . . . .',
      'E5 . . . G5 . . .', 'A5 . . . E5 . . .', 'D5 . . . A4 . . .', 'B4 . D5 . G5 . . .',
      'E5 . . . B5 . . .', 'D6 . . . B5 . . .', 'A5 . . . E5 . . .', 'A4 . . . . . . .',
    ],
  },
};

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToHz(n: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(n);
  if (!m) throw new Error(`bad note ${n}`);
  const midi = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((midi - 69) / 12);
}

/** 沿著音階往上或往下一個音，裝飾音才不會跑出調外 */
function neighbour(f: number, scale: number[], dir: 1 | -1): number {
  const midi = Math.round(69 + 12 * Math.log2(f / 440));
  let m = midi + dir;
  while (!scale.includes(((m % 12) + 12) % 12)) m += dir;
  return f * 2 ** ((m - midi) / 12);
}

/** 和弦裡真的有純五度音，低音才彈五度 */
function isFifth(f: number, bass: number): boolean {
  return Math.round(12 * Math.log2(f / bass)) % 12 === 7;
}

const BARS = 32;

export function loopSeconds(style: MusicStyle): number {
  return (BARS * 4 * 60) / SCORES[style].bpm;
}

const RATE = 32000;
const TAIL = 3;
const AMBIENT_SECONDS = 23;

/** 玩具盒的時鐘要跟音樂對拍，環境音長度取整數拍 */
export function ambientSeconds(style: MusicStyle): number {
  return style === 'toybox' ? (44 * 60) / SCORES.toybox.bpm : AMBIENT_SECONDS;
}

class Synth {
  readonly out: GainNode;
  /** 鼓組音量倍率 */
  drums = 1;
  private noise: AudioBuffer;

  constructor(readonly c: OfflineAudioContext, readonly rng: SeededRng, wet: number, bright = 0) {
    this.out = c.createGain();
    // 整體往上提亮；左右殘響各自獨立，聽起來才有寬度
    const air = c.createBiquadFilter();
    air.type = 'highshelf';
    air.frequency.value = 1400;
    air.gain.value = bright;
    air.connect(c.destination);
    this.out.connect(air);
    this.noise = c.createBuffer(1, RATE * 2, RATE);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rng.next() * 2 - 1;
    if (wet > 0) {
      const ir = c.createBuffer(2, RATE * 1.6, RATE);
      for (let ch = 0; ch < 2; ch++) {
        const x = ir.getChannelData(ch);
        for (let i = 0; i < x.length; i++) x[i] = (rng.next() * 2 - 1) * Math.exp((-i / x.length) * 6);
      }
      const rev = c.createConvolver();
      rev.buffer = ir;
      const send = c.createGain();
      send.gain.value = wet;
      this.out.connect(send).connect(rev).connect(air);
    }
  }

  private place(node: AudioNode, pan: number): void {
    const p = this.c.createStereoPanner();
    p.pan.value = pan;
    node.connect(p).connect(this.out);
  }

  /** 泛音加總的撥奏／敲擊音色：partials 是 [倍率, 音量, 衰減秒數] */
  pluck(t: number, f: number, vol: number, partials: [number, number, number][], pan = 0, attack = 0.004): void {
    // 開頭的裝飾音會早於第一拍，不能排到時間 0 之前
    t = Math.max(0, t);
    const g = this.c.createGain();
    g.gain.value = vol;
    this.place(g, pan);
    for (const [r, a, d] of partials) {
      if (f * r > RATE * 0.45) continue;
      const o = this.c.createOscillator();
      const e = this.c.createGain();
      o.frequency.value = f * r;
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(a, t + attack);
      e.gain.setTargetAtTime(0, t + attack, d / 4);
      o.connect(e).connect(g);
      o.start(t);
      o.stop(t + d * 1.8);
    }
  }

  /** 持續音（長笛、單簧管類） */
  reed(t: number, f: number, dur: number, vol: number, type: OscillatorType, cutoff: number, pan = 0): void {
    const o = this.c.createOscillator();
    const vib = this.c.createOscillator();
    const vg = this.c.createGain();
    const lp = this.c.createBiquadFilter();
    const g = this.c.createGain();
    o.type = type;
    o.frequency.value = f;
    vib.frequency.value = 5.1;
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(f * 0.006, t + 0.35);
    vib.connect(vg).connect(o.frequency);
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.035);
    g.gain.setValueAtTime(vol, t + Math.max(0.04, dur - 0.06));
    g.gain.linearRampToValueAtTime(0, t + dur + 0.04);
    o.connect(lp).connect(g);
    this.place(g, pan);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.1);
    vib.stop(t + dur + 0.1);
  }

  hit(t: number, freq: number, q: number, dur: number, vol: number, type: BiquadFilterType = 'bandpass', pan = 0): void {
    const s = this.c.createBufferSource();
    const f = this.c.createBiquadFilter();
    const g = this.c.createGain();
    s.buffer = this.noise;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(vol * this.drums, t);
    g.gain.setTargetAtTime(0, t, dur / 4);
    s.connect(f).connect(g);
    this.place(g, pan);
    s.start(t, this.rng.next() * 1.5);
    s.stop(t + dur * 1.6);
  }

  kick(t: number, vol: number): void {
    const o = this.c.createOscillator();
    const g = this.c.createGain();
    o.frequency.setValueAtTime(115, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    g.gain.setValueAtTime(vol * this.drums, t);
    g.gain.setTargetAtTime(0, t, 0.06);
    o.connect(g);
    this.place(g, 0);
    o.start(t);
    o.stop(t + 0.4);
  }

  /** 持續的底噪（雨、風、人聲），音量緩慢起伏 */
  bed(freq: number, q: number, vol: number, wobble: number, dur: number, type: BiquadFilterType = 'bandpass'): void {
    for (const pan of [-0.7, 0.7]) {
      const s = this.c.createBufferSource();
      const f = this.c.createBiquadFilter();
      const g = this.c.createGain();
      s.buffer = this.noise;
      s.loop = true;
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      g.gain.setValueAtTime(vol, 0);
      for (let t = 1.3; t < dur; t += 1.3) g.gain.linearRampToValueAtTime(vol * (1 + (this.rng.next() * 2 - 1) * wobble), t);
      s.connect(f).connect(g);
      this.place(g, pan);
      s.start(0, this.rng.next() * 1.9);
    }
  }
}

const PIZZ: [number, number, number][] = [[1, 1, 0.45], [2, 0.45, 0.25], [3, 0.22, 0.14], [4, 0.08, 0.08]];
const GLOCK: [number, number, number][] = [[1, 1, 1.3], [2.76, 0.28, 0.5], [5.4, 0.1, 0.2]];
const RHODES: [number, number, number][] = [[1, 1, 2.4], [2, 0.22, 1.2], [3, 0.08, 0.5], [7, 0.03, 0.12]];
const NYLON: [number, number, number][] = [[1, 1, 0.9], [2, 0.5, 0.55], [3, 0.28, 0.32], [4, 0.14, 0.2], [5, 0.07, 0.12]];
const VIBES: [number, number, number][] = [[1, 1, 1.8], [4, 0.16, 0.5], [10, 0.03, 0.1]];
const KOTO: [number, number, number][] = [[1, 1, 1.1], [2, 0.7, 0.8], [3, 0.42, 0.5], [4, 0.26, 0.34], [5, 0.16, 0.22], [6, 0.1, 0.15]];
const BASS: [number, number, number][] = [[1, 1, 0.7], [2, 0.5, 0.4], [3, 0.2, 0.2]];

function compose(s: Synth, style: MusicStyle): void {
  const { bpm, swing, chords, melody } = SCORES[style];
  const e8 = 30 / bpm;
  const rng = s.rng;
  for (let bar = 0; bar < BARS; bar++) {
    const chord = chords[bar % 24];
    const [bass, ...harm] = chord.split(' ').map(noteToHz);
    /** 第 i 個八分音符的時間（含搖擺與極小的人性化誤差） */
    const at = (i: number): number => (bar * 8 + i + (i % 2 ? swing : 0)) * e8 + rng.next() * 0.008;
    const notes = melody[bar % 24].split(' ');
    // B 段與最後再現的 A 段換一組樂器；過門把鼓收小，聽起來有呼吸
    const second = Math.floor(bar / 8) % 2 === 1;
    const bridge = bar >= 16 && bar < 24;
    s.drums = bridge ? 0.4 : 1;
    const tune = (fn: (t: number, f: number, dur: number, i: number) => void): void =>
      notes.forEach((n, i) => {
        if (n === '.') return;
        let len = 1;
        while (i + len < 8 && notes[i + len] === '.') len++;
        fn(at(i), noteToHz(n), len * e8, i);
      });
    // 每次進場用不同 seed，裝飾音和鼓的小變化就會不同
    const chance = (p: number): boolean => rng.next() < p;

    if (style === 'toybox') {
      for (const i of [0, 4]) s.pluck(at(i), i && harm.some((f) => isFifth(f, bass)) ? bass * 1.5 : bass, 0.3, PIZZ, -0.1);
      for (const i of [2, 6]) harm.forEach((f, k) => s.pluck(at(i), f, 0.1, PIZZ, -0.35 + k * 0.2));
      tune((t, f, _d, i) => {
        s.pluck(t, f, second ? 0.2 : 0.13, second ? PIZZ : GLOCK, 0.2);
        if (second) s.pluck(t, f, 0.09, GLOCK, 0.35);
        if (i === 0 && chance(0.25)) s.pluck(t - 0.06, neighbour(f, [0, 2, 4, 5, 7, 9, 11], 1), 0.06, GLOCK, 0.2);
      });
      for (let i = 0; i < 8; i++) s.hit(at(i), 5200, 1.2, 0.05, i % 2 ? 0.05 : 0.025, 'bandpass', 0.4);
      if (bar % 4 === 3) s.hit(at(6), 1700, 9, 0.09, 0.25, 'bandpass', -0.3);
    } else if (style === 'lofi') {
      harm.forEach((f, k) => s.pluck(at(0) + k * 0.018, f, 0.13, RHODES, -0.25 + k * 0.2, 0.012));
      if (chance(0.7)) harm.slice(1).forEach((f) => s.pluck(at(5), f, 0.07, RHODES, 0.15, 0.012));
      s.pluck(at(0), bass, 0.34, BASS, 0, 0.012);
      s.pluck(at(chance(0.5) ? 5 : 4), bass, 0.22, BASS, 0, 0.012);
      tune((t, f) => {
        s.pluck(t + 0.015, f, 0.11, VIBES, 0.3, 0.008);
        s.pluck(t + 0.02, f * 2, 0.03, GLOCK, -0.4, 0.008);
      });
      s.kick(at(0), 0.4);
      s.kick(at(5), 0.26);
      for (const i of [2, 6]) s.hit(at(i), 1500, 0.8, 0.13, 0.16);
      for (let i = 0; i < 8; i++) s.hit(at(i), 6000, 0.7, 0.04, i % 2 ? 0.02 : 0.035, 'highpass', 0.3);
    } else if (style === 'bossa') {
      for (const i of bar % 2 ? [1, 3, 6] : [0, 3, 6]) harm.forEach((f, k) => s.pluck(at(i) + k * 0.006, f, 0.11, NYLON, -0.3));
      for (const [i, m] of [[0, 1], [3, 1.5], [4, 1.5], [7, 1]]) s.pluck(at(i), bass * m, 0.24, BASS, 0, 0.008);
      tune((t, f, d) => (second ? s.reed(t, f, Math.min(d, 1.1), 0.09, 'triangle', 3600, 0.25) : s.pluck(t, f, 0.16, VIBES, 0.3)));
      tune((t, f) => s.pluck(t, f * 2, 0.035, GLOCK, -0.4));
      for (let i = 0; i < 8; i++) s.hit(at(i), 5600, 0.8, 0.05, i % 2 ? 0.022 : 0.04, 'highpass', 0.35);
      for (const i of bar % 2 ? [2, 5] : [0, 3, 6]) s.hit(at(i), 1900, 12, 0.05, 0.3, 'bandpass', -0.4);
    } else if (style === 'sneaky') {
      // 減和弦的低音要彈減五度，不然跟和聲差半音
      const fifth = bass * (harm.some((f) => Math.round(12 * Math.log2(f / bass)) % 12 === 6) ? Math.SQRT2 : 1.5);
      [bass, fifth, bass * 2, fifth].forEach((f, k) => s.pluck(at(k * 2), f, 0.3, BASS, -0.1, 0.006));
      for (const i of [3, 7]) harm.forEach((f) => s.pluck(at(i), f, 0.08, PIZZ, 0.3));
      tune((t, f, d) => {
        // A 段低八度讓位給貓叫，疊一層輕撥奏讓手機喇叭也聽得到旋律
        s.reed(t, second ? f : f / 2, Math.min(d * 0.55, 0.3), second ? 0.09 : 0.13, 'square', second ? 800 : 1100, 0.1);
        s.pluck(t, f, second ? 0.05 : 0.09, PIZZ, -0.35);
        // 高八度的小鐵琴：旋律在手機喇叭上才跳得出來
        s.pluck(t, f * 2, 0.045, GLOCK, 0.5);
      });
      for (const i of [2, 6]) s.hit(at(i), 2300, 4, 0.08, 0.3, 'bandpass', 0.45);
      if (chance(0.3)) s.hit(at(7), 2300, 4, 0.05, 0.14, 'bandpass', -0.45);
    } else {
      s.pluck(at(0), bass, 0.26, KOTO, -0.2);
      for (const [i, k] of [[2, 0], [3, 1], [6, 0], [7, 1]]) s.pluck(at(i), harm[k], 0.09, KOTO, -0.35);
      tune((t, f, d, i) => {
        s.pluck(t, f, 0.17, KOTO, 0.15);
        if (second) s.reed(t, f, Math.min(d, 0.9), 0.05, 'triangle', 3000, 0.4);
        if (d > e8 * 3 && chance(0.6)) for (let r = 1; r < 4; r++) s.pluck(t + e8 * (1 + r * 0.5), f, 0.06, KOTO, 0.15);
        if (i === 0 && chance(0.3)) s.pluck(t - 0.07, neighbour(f, [2, 4, 7, 9, 11], -1), 0.07, KOTO, 0.15);
      });
      s.kick(at(0), 0.32);
      if (bar % 2) s.kick(at(5), 0.2);
      for (const i of [4, 6]) s.hit(at(i), 2600, 14, 0.06, 0.2, 'bandpass', 0.35);
      if (bar % 8 === 0) s.pluck(at(0), 1975, 0.07, [[1, 1, 2.6], [2.4, 0.4, 1.4], [3.9, 0.2, 0.7]], 0.5);
    }
  }
  s.drums = 1;
}

function ambience(s: Synth, style: MusicStyle, dur: number): void {
  const rng = s.rng;
  const scatter = (gap: number, fn: (t: number) => void): void => {
    for (let t = rng.next() * gap; t < dur; t += gap * (0.5 + rng.next())) fn(t);
  };
  if (style === 'toybox') {
    // 發條玩具房：時鐘滴答、暖氣低鳴、偶爾一聲木頭聲
    s.bed(180, 0.7, 0.05, 0.3, dur, 'lowpass');
    const beat = 60 / SCORES.toybox.bpm;
    for (let i = 0; i * beat < dur; i++) s.hit(i * beat, i % 2 ? 2100 : 2700, 9, 0.03, 0.09, 'bandpass', -0.5);
    scatter(6, (t) => s.hit(t, 420, 5, 0.09, 0.2, 'bandpass', 0.6));
  } else if (style === 'lofi') {
    // 窗外下雨、貓在打呼嚕
    s.bed(900, 0.4, 0.06, 0.25, dur);
    s.bed(5200, 0.5, 0.015, 0.3, dur, 'highpass');
    scatter(0.09, (t) => s.hit(t, 2200 + rng.next() * 3000, 6, 0.02, 0.1 * rng.next(), 'bandpass', rng.next() * 1.6 - 0.8));
    purr(s, dur, 0.22);
  } else if (style === 'bossa') {
    // 咖啡店：聽不清楚的人聲、杯盤輕碰
    s.bed(420, 1.1, 0.12, 0.6, dur);
    s.bed(950, 1.6, 0.05, 0.8, dur);
    scatter(3.4, (t) => {
      const f = 2400 + rng.next() * 1500;
      s.pluck(t, f, 0.035, [[1, 1, 0.5], [2.6, 0.4, 0.25]], rng.next() * 1.4 - 0.7);
      if (rng.next() < 0.5) s.pluck(t + 0.09, f * 1.07, 0.02, [[1, 1, 0.4]], 0.3);
    });
  } else if (style === 'sneaky') {
    // 夜裡：蟋蟀、遠方的風、地板嘎吱
    s.bed(300, 0.6, 0.06, 0.6, dur, 'lowpass');
    scatter(1.5, (t) => {
      const pan = rng.next() < 0.5 ? -0.7 : 0.6;
      for (let i = 0; i < 4; i++) s.pluck(t + i * 0.055, 4300 + pan * 200, 0.02, [[1, 1, 0.05]], pan);
    });
    scatter(14, (t) => s.hit(t, 260, 16, 0.3, 0.12, 'bandpass', -0.4));
  } else {
    // 神社午後：微風、風鈴、遠處水琴
    s.bed(650, 0.5, 0.06, 0.7, dur);
    scatter(3.6, (t) => {
      const f = [2093, 2349, 2637, 3136][rng.int(0, 3)];
      for (let i = 0; i < rng.int(1, 3); i++) s.pluck(t + i * 0.17, f, 0.035 / (i + 1), [[1, 1, 2], [2.7, 0.3, 0.8]], 0.5);
    });
    scatter(4.5, (t) => s.pluck(t, 880 + rng.next() * 500, 0.03, [[1, 1, 0.25]], -0.6));
  }
}

/** 貓的呼嚕：約 25 Hz 的低頻脈動，吸氣呼氣交替 */
function purr(s: Synth, dur: number, vol: number): void {
  for (let t = 0, inhale = true; t < dur; t += 1.25, inhale = !inhale) {
    for (let i = 0; i < 27; i++) {
      const env = Math.sin((i / 27) * Math.PI);
      s.hit(t + i * 0.04, inhale ? 300 : 230, 1.4, 0.035, vol * 5 * env, 'bandpass', -0.15);
    }
  }
}

/** 把尾巴折回開頭：音樂用相加（殘響接續），環境音用等功率交叉淡化 */
function foldLoop(buf: AudioBuffer, len: number, crossfade: boolean): AudioBuffer {
  const n = Math.round(len * buf.sampleRate);
  const out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: buf.sampleRate });
  for (let ch = 0; ch < 2; ch++) {
    const src = buf.getChannelData(ch);
    const dst = out.getChannelData(ch);
    dst.set(src.subarray(0, n));
    const tail = src.length - n;
    for (let i = 0; i < tail; i++) {
      const k = i / tail;
      dst[i] = crossfade ? dst[i] * Math.sqrt(k) + src[n + i] * Math.sqrt(1 - k) : dst[i] + src[n + i];
    }
  }
  return out;
}

/** 不同曲子調到同樣的平均響度，並保證不破音 */
function level(buf: AudioBuffer, rms: number): AudioBuffer {
  let sum = 0;
  let peak = 0;
  for (let ch = 0; ch < 2; ch++) {
    for (const v of buf.getChannelData(ch)) {
      sum += v * v;
      peak = Math.max(peak, Math.abs(v));
    }
  }
  const g = Math.min(rms / Math.sqrt(sum / (buf.length * 2)), 0.89 / peak);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < d.length; i++) d[i] *= g;
  }
  return buf;
}

export async function renderMusic(style: MusicStyle, seed: number): Promise<AudioBuffer> {
  const len = loopSeconds(style);
  const ctx = new OfflineAudioContext(2, Math.ceil((len + TAIL) * RATE), RATE);
  compose(new Synth(ctx, new SeededRng(seed), style === 'lofi' || style === 'maneki' ? 0.14 : 0.1, style === 'maneki' || style === 'toybox' ? 1 : 7), style);
  return level(foldLoop(await ctx.startRendering(), len, false), 0.1);
}

export async function renderAmbience(style: MusicStyle, seed: number): Promise<AudioBuffer> {
  const len = ambientSeconds(style);
  const ctx = new OfflineAudioContext(2, Math.ceil((len + TAIL) * RATE), RATE);
  ambience(new Synth(ctx, new SeededRng(seed ^ 0x51ed), 0.03), style, len + TAIL);
  return level(foldLoop(await ctx.startRendering(), len, true), 0.035);
}
