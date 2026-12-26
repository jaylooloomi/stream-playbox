import type { AmbientSpec, DrumLayer, GameSoundtrack, MusicTrack, Step, SynthLayer } from './types';

export const midiToHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

/** 驗證曲目規格；回傳錯誤訊息陣列（空陣列 = 合法）。供單元測試使用。 */
export function validateTrack(t: MusicTrack): string[] {
  const errs: string[] = [];
  if (!t.id) errs.push('missing id');
  if (!(t.bpm >= 50 && t.bpm <= 220)) errs.push(`${t.id}: bpm ${t.bpm} out of range`);
  if (!(t.steps >= 8 && t.steps <= 256)) errs.push(`${t.id}: steps ${t.steps} out of range`);
  if (!t.layers.length) errs.push(`${t.id}: no layers`);
  for (const l of t.layers) {
    if (l.pattern.length !== t.steps) errs.push(`${t.id}/${l.name}: pattern ${l.pattern.length} != steps ${t.steps}`);
    if (!(l.gain > 0 && l.gain <= 1)) errs.push(`${t.id}/${l.name}: gain ${l.gain}`);
  }
  return errs;
}

export function validateAmbient(a: AmbientSpec): string[] {
  const errs: string[] = [];
  if (!a.id) errs.push('missing id');
  if (!a.layers.length) errs.push(`${a.id}: no layers`);
  for (const l of a.layers) {
    if (!(l.gain > 0 && l.gain <= 1)) errs.push(`${a.id}/${l.name}: gain ${l.gain}`);
    if (l.kind === 'event' && !(l.every[0] > 0 && l.every[1] >= l.every[0])) errs.push(`${a.id}/${l.name}: bad every`);
  }
  return errs;
}

export function validateSoundtrack(s: GameSoundtrack): string[] {
  const errs = [...s.tracks.flatMap(validateTrack), ...s.ambients.flatMap(validateAmbient)];
  if (!s.tracks.some((t) => t.id === s.selectedTrack)) errs.push(`${s.game}: selectedTrack ${s.selectedTrack} not found`);
  if (!s.ambients.some((a) => a.id === s.selectedAmbient)) errs.push(`${s.game}: selectedAmbient ${s.selectedAmbient} not found`);
  if (new Set(s.tracks.map((t) => t.id)).size !== s.tracks.length) errs.push(`${s.game}: duplicate track id`);
  return errs;
}

export function pickSelected(s: GameSoundtrack): { track: MusicTrack; ambient: AmbientSpec } {
  return {
    track: s.tracks.find((t) => t.id === s.selectedTrack) ?? s.tracks[0],
    ambient: s.ambients.find((a) => a.id === s.selectedAmbient) ?? s.ambients[0],
  };
}

function makeNoiseBuffer(ctx: BaseAudioContext, color: 'white' | 'pink' | 'brown', seconds = 2): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (color === 'white') d[i] = w;
    else if (color === 'pink') {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
    } else {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
  }
  return buf;
}

/**
 * 程序化配樂播放器：一個 MusicTrack（情境音樂）＋一個 AmbientSpec（環境音）。
 * 以 lookahead 排程（25ms tick、0.12s 預排），切分頁自動靜音由呼叫端決定。
 */
export class ProceduralMusic {
  private ctx: AudioContext;
  private out: GainNode;
  private musicBus: GainNode;
  private ambBus: GainNode;
  private track: MusicTrack | null = null;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private intensity = 0;
  private ambNodes: AudioNode[] = [];
  private ambSources: (AudioScheduledSourceNode)[] = [];
  private ambTimers: number[] = [];
  private noiseCache = new Map<string, AudioBuffer>();

  constructor(ctx: AudioContext, destination: AudioNode, volume = 1) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = volume;
    this.out.connect(destination);
    this.musicBus = ctx.createGain();
    this.ambBus = ctx.createGain();
    this.musicBus.connect(this.out);
    this.ambBus.connect(this.out);
  }

  get playing(): boolean {
    return this.timer !== null;
  }

  setVolume(v: number): void {
    this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  /** 0 = 平靜，1 = 最緊張：控制帶 minIntensity/maxIntensity 的層 */
  setIntensity(v: number): void {
    this.intensity = Math.max(0, Math.min(1, v));
  }

  play(track: MusicTrack, ambient?: AmbientSpec): void {
    this.stop();
    this.track = track;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.musicBus.gain.setValueAtTime(track.volume ?? 0.8, this.ctx.currentTime);
    this.timer = window.setInterval(() => this.tick(), 25);
    if (ambient) this.startAmbient(ambient);
  }

  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.stopAmbient();
  }

  dispose(): void {
    this.stop();
    this.out.disconnect();
  }

  private tick(): void {
    const t = this.track;
    if (!t) return;
    const stepDur = 60 / t.bpm / 4;
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      const i = this.step % t.steps;
      const swing = i % 2 === 1 ? (t.swing ?? 0) * stepDur : 0;
      const when = this.nextTime + swing;
      for (const l of t.layers) {
        if (this.intensity < (l.minIntensity ?? 0) || this.intensity > (l.maxIntensity ?? 1.01)) continue;
        if (l.kind === 'synth') this.playSynth(l, l.pattern[i], when, stepDur, t.root);
        else {
          const v = l.pattern[i];
          if (v) this.playDrum(l, v, when);
        }
      }
      this.nextTime += stepDur;
      this.step++;
    }
  }

  private playSynth(l: SynthLayer, s: Step, when: number, stepDur: number, root: number): void {
    if (s === null || s === undefined) return;
    const notes = Array.isArray(s) ? s : [s];
    const dur = stepDur * (l.length ?? 1);
    const atk = l.attack ?? 0.008;
    const rel = l.release ?? 0.08;
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = l.cutoff ?? 6000;
    const peak = l.gain / Math.sqrt(notes.length);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(peak, when + atk);
    g.gain.setValueAtTime(peak, when + Math.max(atk, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + rel);
    f.connect(g);
    g.connect(this.musicBus);
    for (const n of notes) {
      const hz = midiToHz(root + n + 12 * (l.octave ?? 0));
      const oscs = l.detune ? [-l.detune, l.detune] : [0];
      for (const dt of oscs) {
        const o = this.ctx.createOscillator();
        o.type = l.wave;
        o.frequency.value = hz;
        o.detune.value = dt;
        o.connect(f);
        o.start(when);
        o.stop(when + dur + rel + 0.05);
      }
    }
  }

  private noise(color: 'white' | 'pink' | 'brown'): AudioBuffer {
    let b = this.noiseCache.get(color);
    if (!b) {
      b = makeNoiseBuffer(this.ctx, color);
      this.noiseCache.set(color, b);
    }
    return b;
  }

  private playDrum(l: DrumLayer, vel: number, when: number): void {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.connect(this.musicBus);
    const amp = l.gain * vel;
    if (l.drum === 'kick' || l.drum === 'tom') {
      const o = ctx.createOscillator();
      const base = l.drum === 'kick' ? 50 : 140;
      o.frequency.setValueAtTime(base * 3, when);
      o.frequency.exponentialRampToValueAtTime(base, when + 0.09);
      g.gain.setValueAtTime(amp, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + (l.drum === 'kick' ? 0.28 : 0.2));
      o.connect(g);
      o.start(when);
      o.stop(when + 0.32);
      return;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noise('white');
    const f = ctx.createBiquadFilter();
    const conf = {
      snare: { type: 'bandpass' as BiquadFilterType, freq: 1800, dur: 0.16 },
      clap: { type: 'bandpass' as BiquadFilterType, freq: 1200, dur: 0.12 },
      hat: { type: 'highpass' as BiquadFilterType, freq: 7500, dur: 0.045 },
      shaker: { type: 'highpass' as BiquadFilterType, freq: 5000, dur: 0.07 },
    }[l.drum];
    f.type = conf.type;
    f.frequency.value = conf.freq;
    g.gain.setValueAtTime(amp, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + conf.dur);
    src.connect(f);
    f.connect(g);
    src.start(when, Math.random());
    src.stop(when + conf.dur + 0.02);
  }

  private startAmbient(a: AmbientSpec): void {
    const ctx = this.ctx;
    this.ambBus.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.ambBus.gain.linearRampToValueAtTime(a.volume ?? 0.6, ctx.currentTime + 1.5);
    const lfo = (target: AudioParam, base: number, rate?: number, depth?: number) => {
      if (!rate || !depth) return;
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.frequency.value = rate;
      og.gain.value = base * depth;
      o.connect(og);
      og.connect(target);
      o.start();
      this.ambSources.push(o);
      this.ambNodes.push(og);
    };
    for (const l of a.layers) {
      if (l.kind === 'noise') {
        const src = ctx.createBufferSource();
        src.buffer = this.noise(l.color);
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = l.filter;
        f.frequency.value = l.freq;
        f.Q.value = l.q ?? 0.7;
        const g = ctx.createGain();
        g.gain.value = l.gain;
        src.connect(f);
        f.connect(g);
        g.connect(this.ambBus);
        lfo(g.gain, l.gain, l.lfoRate, l.lfoDepth);
        src.start(ctx.currentTime, Math.random() * 1.5);
        this.ambSources.push(src);
        this.ambNodes.push(f, g);
      } else if (l.kind === 'drone') {
        const g = ctx.createGain();
        g.gain.value = l.gain / Math.sqrt(l.freqs.length);
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = l.cutoff ?? 1200;
        f.connect(g);
        g.connect(this.ambBus);
        lfo(g.gain, l.gain / Math.sqrt(l.freqs.length), l.lfoRate, l.lfoDepth);
        for (const hz of l.freqs) {
          const o = ctx.createOscillator();
          o.type = l.wave;
          o.frequency.value = hz;
          o.connect(f);
          o.start();
          this.ambSources.push(o);
        }
        this.ambNodes.push(f, g);
      } else {
        const fire = () => {
          if (!this.playing) return;
          const t0 = ctx.currentTime + 0.02;
          const jit = l.jitter ?? 0;
          l.notes.forEach((hz, k) => {
            const when = t0 + k * (l.gap ?? l.dur);
            const freq = hz * (1 + (Math.random() * 2 - 1) * jit);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(l.gain, when + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, when + l.dur);
            g.connect(this.ambBus);
            if (l.noisy) {
              const src = ctx.createBufferSource();
              src.buffer = this.noise('white');
              const f = ctx.createBiquadFilter();
              f.type = 'bandpass';
              f.frequency.value = freq;
              f.Q.value = 2;
              src.connect(f);
              f.connect(g);
              src.start(when, Math.random());
              src.stop(when + l.dur + 0.02);
            } else {
              const o = ctx.createOscillator();
              o.type = l.wave;
              o.frequency.value = freq;
              o.connect(g);
              o.start(when);
              o.stop(when + l.dur + 0.02);
            }
          });
          schedule();
        };
        const schedule = () => {
          const [mn, mx] = l.every;
          this.ambTimers.push(window.setTimeout(fire, (mn + Math.random() * (mx - mn)) * 1000));
        };
        schedule();
      }
    }
  }

  private stopAmbient(): void {
    this.ambTimers.forEach((t) => clearTimeout(t));
    this.ambTimers = [];
    for (const s of this.ambSources) {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
      s.disconnect();
    }
    this.ambNodes.forEach((n) => n.disconnect());
    this.ambSources = [];
    this.ambNodes = [];
  }
}
