import { Composer, STYLES, type Instrument, type MusicStyle, type Note } from './composer';

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** 每種弦的明亮度（越大越亮）與延音 */
const STRINGS: Partial<Record<Instrument, { bright: number; ring: number; gain: number }>> = {
  uke: { bright: 0.26, ring: 0.991, gain: 0.5 },
  nylon: { bright: 0.36, ring: 0.994, gain: 0.55 },
  zither: { bright: 0.45, ring: 0.9975, gain: 0.5 },
};
/** 敲擊音色：各泛音的倍率、音量與衰減秒數 */
const MALLETS: Partial<Record<Instrument, readonly (readonly [number, number, number])[]>> = {
  marimba: [[1, 0.42, 0.5], [2, 0.1, 0.25], [3.93, 0.13, 0.12], [9.2, 0.03, 0.04]],
  bell: [[1, 0.26, 1.3], [2.76, 0.07, 0.6], [5.4, 0.025, 0.25]],
  pan: [[1, 0.36, 0.7], [2, 0.18, 0.5], [3.01, 0.07, 0.3], [4.2, 0.02, 0.12]],
};

/** 把音符變成聲音。接受 BaseAudioContext，所以離線渲染與現場播放共用同一份。 */
export class Band {
  readonly out: GainNode;
  readonly drive: GainNode;
  private readonly dry: GainNode;
  private readonly noise: AudioBuffer;
  private readonly strings = new Map<string, AudioBuffer>();

  constructor(private readonly ctx: BaseAudioContext, target: AudioNode) {
    this.out = ctx.createGain();
    this.out.connect(target);
    this.dry = ctx.createGain();
    // 在切割聲的主要頻段挖一個凹槽，讓刀聲永遠是主角
    const carve = ctx.createBiquadFilter();
    carve.type = 'peaking';
    carve.frequency.value = 3000;
    carve.Q.value = 0.6;
    carve.gain.value = -4;
    this.dry.connect(carve).connect(this.out);
    this.drive = ctx.createGain();
    this.drive.gain.value = 0;
    this.drive.connect(this.dry);
    const room = ctx.createConvolver();
    room.buffer = makeRoom(ctx);
    const send = ctx.createGain();
    send.gain.value = 0.2;
    this.dry.connect(send).connect(room).connect(this.out);
    this.noise = makeNoise(ctx, 1);
  }

  play(note: Note, time: number, beat: number): void {
    const { ctx } = this;
    const target = note.drive ? this.drive : this.dry;
    const length = note.len * beat;
    const string = STRINGS[note.inst];
    if (string) {
      const src = ctx.createBufferSource();
      src.buffer = this.pluck(note.midi, note.inst, string);
      const end = time + Math.min(src.buffer.duration, Math.max(length, 0.35) + 0.4);
      const g = this.envelope(target, time, note.vel * string.gain, 0.002, end - time);
      src.connect(g);
      src.start(time);
      src.stop(end);
      return;
    }
    const partials = MALLETS[note.inst];
    if (partials) {
      for (const [ratio, gain, decay] of partials) this.osc('sine', hz(note.midi) * ratio, target, time, note.vel * gain, 0.002, decay);
      return;
    }
    switch (note.inst) {
      case 'keys': {
        // FM 電鋼琴：敲擊瞬間較亮，隨後變柔
        const f = hz(note.midi);
        const g = this.envelope(target, time, note.vel * 0.34, 0.006, Math.max(0.6, length + 0.5));
        const car = ctx.createOscillator();
        const mod = ctx.createOscillator();
        const depth = ctx.createGain();
        car.frequency.value = f;
        mod.frequency.value = f * 2;
        depth.gain.setValueAtTime(f * 1.3 * note.vel, time);
        depth.gain.exponentialRampToValueAtTime(f * 0.08, time + 0.5);
        mod.connect(depth).connect(car.frequency);
        car.connect(g);
        const end = time + Math.max(0.6, length + 0.5);
        for (const o of [car, mod]) { o.start(time); o.stop(end); }
        return;
      }
      case 'flute': {
        const end = time + length * 0.95 + 0.12;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(note.vel * 0.3, time + 0.07);
        g.gain.setValueAtTime(note.vel * 0.3, Math.max(time + 0.07, end - 0.12));
        g.gain.linearRampToValueAtTime(0, end);
        g.connect(target);
        const vibrato = ctx.createOscillator();
        const amount = ctx.createGain();
        vibrato.frequency.value = 5;
        amount.gain.setValueAtTime(0, time);
        amount.gain.linearRampToValueAtTime(hz(note.midi) * 0.006, time + 0.4);
        vibrato.connect(amount);
        [[1, 1], [2, 0.22], [3, 0.08]].forEach(([ratio, level]) => {
          const o = ctx.createOscillator();
          const l = ctx.createGain();
          o.frequency.value = hz(note.midi) * ratio;
          l.gain.value = level;
          amount.connect(o.frequency);
          o.connect(l).connect(g);
          o.start(time);
          o.stop(end);
        });
        vibrato.start(time);
        vibrato.stop(end);
        return;
      }
      case 'pad': {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(note.vel * 0.1, time + length * 0.4);
        g.gain.linearRampToValueAtTime(0, time + length * 1.25);
        const soft = ctx.createBiquadFilter();
        soft.type = 'lowpass';
        soft.frequency.value = 850;
        soft.connect(g).connect(target);
        for (const detune of [-6, 6]) {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = hz(note.midi);
          o.detune.value = detune;
          o.connect(soft);
          o.start(time);
          o.stop(time + length * 1.25);
        }
        return;
      }
      case 'bass':
        this.osc('sine', hz(note.midi), target, time, note.vel * 0.42, 0.012, length + 0.12);
        // 小喇叭放不出低音，加一點泛音才聽得到
        this.osc('triangle', hz(note.midi) * 2, target, time, note.vel * 0.15, 0.012, length);
        return;
      case 'kick':
        this.osc('sine', 118, target, time, note.vel * 0.6, 0.002, 0.2, 46);
        return;
      case 'conga':
        this.osc('sine', note.midi ? 285 : 205, target, time, note.vel * 0.42, 0.002, 0.18, note.midi ? 250 : 178);
        this.hiss(target, time, 1400, 1.5, note.vel * 0.07, 0.03);
        return;
      case 'rim':
        this.osc('triangle', 1650, target, time, note.vel * 0.12, 0.001, 0.035, 1200);
        this.hiss(target, time, 2300, 3, note.vel * 0.14, 0.025);
        return;
      case 'snare':
        this.osc('triangle', 190, target, time, note.vel * 0.16, 0.002, 0.09, 150);
        this.hiss(target, time, 2600, 0.6, note.vel * 0.26, 0.14);
        return;
      case 'hat':
        this.hiss(target, time, 8200, 0.9, note.vel * 0.2, 0.04);
        return;
      case 'shaker':
        this.hiss(target, time, 6200, 0.8, note.vel * 0.2, 0.07, 0.02);
    }
  }

  private envelope(target: AudioNode, time: number, gain: number, attack: number, length: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), time + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(length, attack + 0.01));
    g.connect(target);
    return g;
  }

  private osc(type: OscillatorType, from: number, target: AudioNode, time: number, gain: number, attack: number, length: number, to = from): void {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, time);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, time + length * 0.6);
    o.connect(this.envelope(target, time, gain, attack, length));
    o.start(time);
    o.stop(time + length + 0.02);
  }

  private hiss(target: AudioNode, time: number, freq: number, q: number, gain: number, length: number, attack = 0.002): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    src.connect(filter).connect(this.envelope(target, time, gain, attack, length));
    src.start(time, Math.random() * 0.8, length + 0.05);
  }

  /** Karplus–Strong 撥弦：一小段雜訊在延遲線裡循環衰減；算好就快取 */
  private pluck(midi: number, inst: Instrument, { bright, ring }: { bright: number; ring: number }): AudioBuffer {
    const key = `${inst}${midi}`;
    const cached = this.strings.get(key);
    if (cached) return cached;
    const rate = this.ctx.sampleRate;
    const exact = rate / hz(midi) - 0.5;
    const period = Math.floor(exact);
    const buffer = this.ctx.createBuffer(1, Math.floor(rate * 1.8), rate);
    const data = buffer.getChannelData(0);
    let smooth = 0;
    let mean = 0;
    for (let i = 0; i <= period; i++) {
      smooth += (Math.random() * 2 - 1 - smooth) * bright;
      data[i] = smooth;
      mean += smooth / (period + 1);
    }
    for (let i = 0; i <= period; i++) data[i] -= mean;
    // 小數延遲用線性內插，高音才不會走音
    const frac = exact - period;
    let last = 0;
    for (let i = period + 1; i < data.length; i++) {
      const delayed = data[i - period] * (1 - frac) + data[i - period - 1] * frac;
      data[i] = ring * 0.5 * (delayed + last);
      last = delayed;
    }
    let peak = 0;
    for (const v of data) peak = Math.max(peak, Math.abs(v));
    for (let i = 0; i < data.length; i++) data[i] /= peak || 1;
    this.strings.set(key, buffer);
    return buffer;
  }
}

/** 環境聲：持續的風、水、浪、唱片雜訊，加上隨機的鳥叫與蟲鳴。 */
export class Nature {
  readonly out: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private nextCall = 0;

  constructor(private readonly ctx: BaseAudioContext, target: AudioNode, private readonly mix: MusicStyle['ambience']) {
    this.out = ctx.createGain();
    this.out.connect(target);
    const bed = makeNoise(ctx, 5);
    if (mix.wind) this.loop(bed, 'lowpass', 520, 0.4, mix.wind * 0.13, 0.11, 0.6);
    if (mix.water) {
      this.loop(bed, 'bandpass', 1100, 0.8, mix.water * 0.045, 0.31, 0.3);
      this.loop(bed, 'bandpass', 2600, 1.4, mix.water * 0.014, 0.47, 0.5);
    }
    if (mix.waves) this.loop(bed, 'lowpass', 900, 0.3, mix.waves * 0.13, 0.1, 0.85);
    if (mix.crackle) this.loop(makeCrackle(ctx), 'highpass', 1200, 0.5, mix.crackle * 0.2, 0, 0);
  }

  /** 安排到 until 秒為止的鳥叫蟲鳴 */
  schedule(now: number, until: number): void {
    const { birds, crickets } = this.mix;
    if (!birds && !crickets) return;
    if (this.nextCall < now) this.nextCall = now + 0.4;
    while (this.nextCall < until) {
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.6 - 0.8;
      pan.connect(this.out);
      if (birds && Math.random() < birds / (birds + crickets)) {
        this.bird(pan, this.nextCall, birds);
        this.nextCall += (1.6 + Math.random() * 4.5) / birds;
      } else {
        this.cricket(pan, this.nextCall, crickets);
        this.nextCall += (0.7 + Math.random() * 1.8) / crickets;
      }
    }
  }

  stop(at: number): void {
    for (const s of this.sources) s.stop(at);
  }

  private bird(target: AudioNode, start: number, level: number): void {
    const base = 2300 + Math.random() * 1900;
    const count = 2 + Math.floor(Math.random() * 5);
    const up = Math.random() < 0.5 ? 1.22 : 0.8;
    const gap = 0.09 + Math.random() * 0.12;
    const gain = (0.025 + Math.random() * 0.04) * Math.min(1, level + 0.3);
    for (let i = 0; i < count; i++) this.chirp(target, start + i * gap, base * (0.95 + Math.random() * 0.1), up, gain, 0.07);
  }

  private cricket(target: AudioNode, start: number, level: number): void {
    const f = 4100 + Math.random() * 500;
    for (let i = 0; i < 4; i++) this.chirp(target, start + i * 0.055, f, 1.01, 0.022 * level, 0.04);
  }

  private chirp(target: AudioNode, t: number, from: number, ratio: number, gain: number, length: number): void {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(from * ratio, t + length);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + length * 0.3);
    g.gain.linearRampToValueAtTime(0, t + length);
    o.connect(g).connect(target);
    o.start(t);
    o.stop(t + length + 0.01);
  }

  /** 循環播放一段雜訊，並讓音量緩慢起伏 */
  private loop(buffer: AudioBuffer, type: BiquadFilterType, freq: number, q: number, gain: number, sway: number, depth: number): void {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.out);
    src.start(0, Math.random() * 2);
    this.sources.push(src);
    if (!sway) return;
    const lfo = this.ctx.createOscillator();
    const amount = this.ctx.createGain();
    lfo.frequency.value = sway;
    amount.gain.value = gain * depth;
    lfo.connect(amount).connect(g.gain);
    lfo.start();
    this.sources.push(lfo);
  }
}

function makeNoise(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  // 頭尾交疊，循環接點才不會有喀聲
  const fade = Math.floor(ctx.sampleRate * 0.02);
  for (let i = 0; i < fade; i++) data[data.length - fade + i] = data[data.length - fade + i] * (1 - i / fade) + data[i] * (i / fade);
  return buffer;
}

function makeCrackle(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    if (Math.random() < 9 / ctx.sampleRate) {
      const v = (Math.random() * 2 - 1) * Math.random();
      for (let k = 0; k < 30 && i + k < data.length; k++) data[i + k] += v * Math.exp(-k / 7) * (k % 2 ? -1 : 1);
    }
  }
  return buffer;
}

function makeRoom(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 1.5);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      smooth += (Math.random() * 2 - 1 - smooth) * 0.45;
      data[i] = smooth * (1 - i / length) ** 3;
    }
  }
  return buffer;
}

export type MusicChoice = string;
export const NATURE_ONLY = 'nature';
export const OFF = 'off';
export const isChoice = (value: string | null): value is MusicChoice =>
  value === NATURE_ONLY || value === OFF || STYLES.some((s) => s.id === value);

const AHEAD = 1.2;
/** 音樂退到切割聲後面；環境音本來就小，不再壓低 */
const MUSIC_LEVEL = 0.4;

/** 現場播放：提前排好下一小節，切換曲風時淡出淡入。 */
export class MusicPlayer {
  private ctx: AudioContext | null = null;
  private target: AudioNode | null = null;
  private live: { band: Band | null; nature: Nature; composer: Composer; nextBar: number } | null = null;
  private driving = false;

  constructor(public choice: MusicChoice, private readonly seed: () => number) {}

  attach(ctx: AudioContext, target: AudioNode): void {
    if (this.ctx) return;
    this.ctx = ctx;
    this.target = target;
    setInterval(() => this.tick(), 200);
    this.start();
  }

  select(choice: MusicChoice): void {
    this.choice = choice;
    this.start();
  }

  /** 挑戰進行中：疊上打擊層，讓氣氛變緊張 */
  setDrive(on: boolean): void {
    this.driving = on;
    if (this.live?.band && this.ctx) this.live.band.drive.gain.setTargetAtTime(on ? 1.1 : 0, this.ctx.currentTime, on ? 0.15 : 0.6);
  }

  private start(): void {
    const { ctx, target } = this;
    if (!ctx || !target) return;
    const now = ctx.currentTime;
    const old = this.live;
    this.live = null;
    if (old) {
      for (const part of [old.band, old.nature]) part?.out.gain.setTargetAtTime(0, now, 0.25);
      old.nature.stop(now + 2);
      setTimeout(() => { old.band?.out.disconnect(); old.nature.out.disconnect(); }, 2200);
    }
    if (this.choice === OFF) return;
    const style = STYLES.find((s) => s.id === this.choice) ?? STYLES[0];
    const music = this.choice !== NATURE_ONLY;
    const band = music ? new Band(ctx, target) : null;
    const nature = new Nature(ctx, target, style.ambience);
    for (const part of [band, nature]) {
      if (!part) continue;
      part.out.gain.setValueAtTime(0, now);
      part.out.gain.linearRampToValueAtTime(part === band ? MUSIC_LEVEL * style.gain : 1, now + 1.5);
    }
    this.live = { band, nature, composer: new Composer(style, this.seed()), nextBar: now + 0.3 };
    this.setDrive(this.driving);
  }

  private tick(): void {
    const { ctx, live } = this;
    if (!ctx || !live || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    live.nature.schedule(now, now + AHEAD);
    if (!live.band) return;
    // 分頁被凍結過就從現在重新接上，不補播漏掉的小節
    if (live.nextBar < now) live.nextBar = now + 0.1;
    const beat = 60 / live.composer.style.bpm;
    while (live.nextBar < now + AHEAD) {
      for (const note of live.composer.next()) live.band.play(note, live.nextBar + note.at * beat, beat);
      live.nextBar += 4 * beat;
    }
  }
}
