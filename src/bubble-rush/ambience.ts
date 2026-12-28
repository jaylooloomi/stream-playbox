import type { HouseId } from './houses';
import type { Mood } from './shells';

interface Layer {
  /** 噪音色彩：濾波型式、中心頻率、音量 */
  type: BiquadFilterType;
  freq: number;
  gain: number;
  /** 起伏週期（秒）與深度 0..1，海浪和風靠它呼吸 */
  sway?: readonly [number, number];
}

interface Bed {
  layers: readonly Layer[];
  hum?: readonly (readonly [number, number])[];
  events: readonly { name: EventName; every: readonly [number, number]; when?: 'day' | 'night' }[];
}

type EventName = 'cricket' | 'bird' | 'gull' | 'chime' | 'bamboo' | 'crackle' | 'blip' | 'owl' | 'creak' | 'horn' | 'bell' | 'twinkle';

/** 八間房子各自的環境聲；全部即時合成，沒有外部素材。 */
export const BEDS: Record<HouseId, Bed> = {
  taiwan: { layers: [{ type: 'lowpass', freq: 420, gain: 0.07, sway: [9, 0.35] }], events: [{ name: 'horn', every: [9, 18] }, { name: 'cricket', every: [1.2, 3], when: 'night' }, { name: 'bird', every: [4, 9], when: 'day' }] },
  japan: { layers: [{ type: 'bandpass', freq: 1500, gain: 0.03, sway: [6, 0.5] }], events: [{ name: 'bamboo', every: [8, 14] }, { name: 'chime', every: [4, 9] }, { name: 'cricket', every: [1.5, 4], when: 'night' }] },
  candy: { layers: [{ type: 'highpass', freq: 5000, gain: 0.006, sway: [5, 0.6] }], events: [{ name: 'twinkle', every: [2.5, 6] }] },
  cabin: { layers: [{ type: 'lowpass', freq: 300, gain: 0.07, sway: [7, 0.4] }], events: [{ name: 'crackle', every: [0.12, 0.7] }, { name: 'owl', every: [9, 17], when: 'night' }, { name: 'bird', every: [3, 7], when: 'day' }] },
  space: { layers: [{ type: 'lowpass', freq: 180, gain: 0.025 }, { type: 'bandpass', freq: 900, gain: 0.022, sway: [11, 0.6] }], hum: [[110, 0.008], [165, 0.006]], events: [{ name: 'blip', every: [2.5, 7] }] },
  beach: { layers: [{ type: 'lowpass', freq: 700, gain: 0.07, sway: [7.5, 0.6] }, { type: 'highpass', freq: 3000, gain: 0.012, sway: [7.5, 0.9] }], events: [{ name: 'gull', every: [6, 13] }] },
  castle: { layers: [{ type: 'lowpass', freq: 350, gain: 0.05, sway: [10, 0.5] }], events: [{ name: 'bell', every: [11, 20] }, { name: 'crackle', every: [0.3, 1.4] }] },
  haunted: { layers: [{ type: 'bandpass', freq: 480, gain: 0.06, sway: [6, 0.85] }], hum: [[49, 0.012]], events: [{ name: 'creak', every: [6, 12] }, { name: 'owl', every: [7, 14] }, { name: 'cricket', every: [2, 5] }] },
};

export class Ambience {
  private gain: GainNode | null = null;
  private live: { stop(when?: number): void }[] = [];
  private events: { name: EventName; every: readonly [number, number]; next: number }[] = [];
  private key = '';
  /** 有音高的聲音跟著音樂移調 */
  transpose = 0;

  constructor(private readonly ctx: BaseAudioContext, private readonly out: AudioNode, private readonly noise: AudioBuffer) {}

  /** 換房子時舊的淡出、新的淡入。 */
  set(house: HouseId, mood: Mood): void {
    const key = `${house}|${mood}`;
    if (key === this.key) return;
    this.stop();
    this.key = key;
    const t = this.ctx.currentTime;
    const bed = BEDS[house];
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 1.2);
    g.connect(this.out);
    this.gain = g;
    bed.layers.forEach((l, i) => {
      const s = this.ctx.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = l.type;
      f.frequency.value = l.freq;
      f.Q.value = l.type === 'bandpass' ? 1.4 : 0.5;
      const v = this.ctx.createGain();
      const [period, depth] = l.sway ?? [1, 0];
      v.gain.value = l.gain * (1 - depth / 2);
      s.connect(f).connect(v).connect(g);
      s.start(t, i * 2.7);
      this.live.push(s);
      if (depth > 0) {
        const lfo = this.ctx.createOscillator();
        const d = this.ctx.createGain();
        lfo.frequency.value = 1 / period;
        d.gain.value = (l.gain * depth) / 2;
        lfo.connect(d).connect(v.gain);
        lfo.start(t);
        this.live.push(lfo);
      }
    });
    bed.hum?.forEach(([freq, vol]) => {
      const o = this.ctx.createOscillator();
      const v = this.ctx.createGain();
      o.frequency.value = freq;
      v.gain.value = vol;
      o.connect(v).connect(g);
      o.start(t);
      this.live.push(o);
    });
    this.events = bed.events
      .filter((e) => !e.when || e.when === mood || mood === 'sunset')
      .map((e) => ({ name: e.name, every: e.every, next: t + 0.8 + Math.random() * e.every[0] }));
  }

  stop(): void {
    this.key = '';
    this.events = [];
    if (!this.gain) return;
    const t = this.ctx.currentTime;
    this.gain.gain.cancelScheduledValues(t);
    this.gain.gain.setTargetAtTime(0, t, 0.25);
    this.live.forEach((n) => n.stop(t + 1.5));
    this.live = [];
    this.gain = null;
  }

  schedule(until: number): void {
    for (const e of this.events) {
      // 分頁睡著再醒來時不補播
      if (e.next < this.ctx.currentTime - 0.3) e.next = this.ctx.currentTime;
      while (e.next < until) {
        this.play(e.name, e.next);
        e.next += e.every[0] + Math.random() * (e.every[1] - e.every[0]);
      }
    }
  }

  private beep(f: number, f2: number, dur: number, vol: number, t: number, type: OscillatorType = 'sine', attack = 0.01): void {
    if (!this.gain) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(vol * 0.02, t + dur);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.02);
    o.connect(g).connect(this.gain);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  private tick(freq: number, dur: number, vol: number, t: number): void {
    if (!this.gain) return;
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 2;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(vol * 0.02, t + dur);
    s.connect(f).connect(g).connect(this.gain);
    s.start(t, Math.random() * 7, dur);
  }

  private play(name: EventName, t: number): void {
    const r = (a: number, b: number): number => a + Math.random() * (b - a);
    const up = 2 ** (this.transpose / 12);
    switch (name) {
      case 'cricket': for (let i = 0; i < 4; i++) this.beep(4300, 4200, 0.035, 0.018, t + i * 0.055); break;
      case 'bird': { const f = r(2300, 3200); for (let i = 0; i < 3; i++) this.beep(f, f * r(1.1, 1.4), 0.08, 0.03, t + i * r(0.11, 0.17)); break; }
      case 'gull': for (let i = 0; i < 3; i++) this.beep(1350, 820, 0.26, 0.045, t + i * 0.32, 'triangle', 0.04); break;
      case 'chime': [0, 1, 2].forEach((i) => this.beep([1568, 1760, 2093][i] * up, [1568, 1760, 2093][i] * up, 1.4, 0.011, t + i * r(0.08, 0.3))); break;
      case 'bamboo': this.beep(420, 300, 0.09, 0.08, t, 'triangle', 0.002); this.tick(1300, 0.05, 0.06, t); break;
      case 'crackle': this.tick(r(1400, 4200), r(0.008, 0.03), r(0.05, 0.22), t); break;
      case 'blip': { const f = [880, 1175, 1480][Math.floor(r(0, 3))]; this.beep(f, f, 0.07, 0.028, t); this.beep(f * 1.5, f * 1.5, 0.07, 0.022, t + 0.1); break; }
      case 'owl': [0, 0.42, 0.62].forEach((d, i) => this.beep(390, 340, i ? 0.16 : 0.3, 0.06, t + d, 'sine', 0.05)); break;
      case 'creak': for (let i = 0; i < 9; i++) this.beep(170 + i * 13, 160 + i * 13, 0.04, 0.07, t + i * r(0.05, 0.075), 'sawtooth', 0.004); break;
      case 'horn': this.beep(415, 405, 0.13, 0.022, t, 'square', 0.02); this.beep(415, 400, 0.22, 0.022, t + 0.2, 'square', 0.02); break;
      case 'bell': [1, 2.01, 2.98].forEach((k, i) => this.beep(392 * k * up, 391 * k * up, 2.8 - i * 0.7, 0.026 / (i + 1), t, 'sine', 0.004)); break;
      case 'twinkle': [0, 4, 7, 9, 14].forEach((n, i) => { const f = 1046 * up * 2 ** (n / 12); this.beep(f, f, 0.5, 0.018, t + i * 0.09); }); break;
    }
  }
}
