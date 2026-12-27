import { AMBIENCE_GAIN, AmbienceId, MusicId, THEMES, Theme, barNotes, chord } from './themes';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const panned = (ctx: BaseAudioContext, pan: number, to: AudioNode): StereoPannerNode => {
  const p = ctx.createStereoPanner();
  p.pan.value = pan;
  p.connect(to);
  return p;
};
/** 根音放進指定八度附近 */
const near = (root: number, low: number) => low + ((root - low) % 12 + 12) % 12;

/** 一首曲子：可以在即時或離線的 AudioContext 上演奏，兩者用同一份程式 */
export class ThemePlayer {
  /** 0–1；賽程越後面越快、配器越滿 */
  level = 0;
  private racing = false;
  readonly bus: GainNode;
  private readonly wet: GainNode;
  private readonly left: Out;
  private readonly center: Out;
  private readonly right: Out;
  private readonly theme: Theme;
  private readonly melody: Record<string, (number | null)[][]>;
  private step = 0;
  private next: number;

  constructor(
    private readonly kit: Kit,
    private readonly id: MusicId,
    start: number
  ) {
    const ctx = kit.ctx;
    this.theme = THEMES[id];
    this.melody = { A: this.theme.phrases.A.map(barNotes), B: this.theme.phrases.B.map(barNotes) };
    this.bus = ctx.createGain();
    this.wet = ctx.createGain();
    // 濾掉聽不見卻佔音量的次低頻
    const mix = ctx.createGain();
    const cut = ctx.createBiquadFilter();
    cut.type = 'highpass';
    cut.frequency.value = 32;
    mix.connect(cut).connect(this.bus);
    this.wet.gain.value = id === 'musicbox' ? 0.4 : id === 'midnight' ? 0.3 : 0.22;
    // 每首各有殘響，換曲時尾音才不會跑到下一首
    const room = ctx.createConvolver();
    room.buffer = kit.room;
    this.wet.connect(room).connect(mix);
    const seat = (pan: number): Out => ({ dry: panned(ctx, pan, mix), wet: this.wet, trim: this.theme.gain });
    this.left = seat(-0.42);
    this.center = seat(0);
    this.right = seat(0.42);
    this.next = start;
  }

  /** 比賽從旋律段開始，且全程不留空段，衝線時才不會剛好沒有旋律 */
  race(on: boolean): void {
    if (on && !this.racing) this.step = 0;
    this.racing = on;
  }

  /** 排到 until 為止；背景分頁停太久就直接跳到現在，不會一次補播一串 */
  schedule(until: number): void {
    const now = this.kit.ctx.currentTime;
    if (this.next < now - 0.3) this.next = now + 0.05;
    const t = this.theme;
    while (this.next < until) {
      const bar = Math.floor(this.step / t.steps);
      const i = this.step % t.steps;
      const len = 60 / (t.bpm * (1 + t.rush * this.level)) / 4;
      const late = i % 4 === 2 ? t.swing * len * 2 : 0;
      this.play(bar, i, this.next + late, len);
      this.step += 1;
      this.next += len;
    }
  }

  private play(bar: number, i: number, t: number, len: number): void {
    const th = this.theme;
    const c = chord(th.chords[bar % th.chords.length]);
    const form = this.racing ? th.form.replace('-', '') : th.form;
    const part = form[Math.floor(bar / th.chords.length) % form.length];
    const tune = part === '-' ? null : this.melody[part][bar % th.chords.length][i];
    const lv = this.level;
    const bass = near(c.root, 40);
    const mid = near(c.root, 55);
    const at = (n: number) => mid + c.tones[n % c.tones.length] + 12 * Math.floor(n / c.tones.length);
    const k = this.kit;
    // 舞台座位：旋律與低音在中間，伴奏分兩側
    const { left, center, right } = this;
    const sway = i % 4 < 2 ? left : right;
    // 力度帶一點人味
    const feel = 0.9 + Math.random() * 0.2;

    if (this.id === 'workshop') {
      const arp = [0, 2, 3, 1, 2, 4, 3, 2];
      if (i % 2 === 0) k.pluck(left, t, at(arp[i / 2]), (i % 8 === 0 ? 0.2 : 0.13) * feel, 0.35);
      if (i === 0 || (i === 8 && lv > 0.2)) k.bass(center, t, bass, 0.2 * feel, len * 7);
      if (tune !== null) k.mallet(center, t, tune, 0.2 * feel, 0.9);
      if (i % 4 === 2 && lv > 0.35) k.shaker(right, t, 0.05 + lv * 0.04);
      if ((i === 4 || i === 12) && lv > 0.6) k.block(right, t, 1150, 0.1);
    } else if (this.id === 'midnight') {
      if (i === 0 || i === 10) c.tones.forEach((n, j) => k.epiano(j % 2 ? right : left, t + j * 0.012, near(c.root, 52) + n, (i ? 0.055 : 0.08) * feel, len * (i ? 5 : 9)));
      if (i === 0 || i === 7 || (i === 10 && lv > 0.3)) k.bass(center, t, bass - (bass > 47 ? 12 : 0) + (i === 7 ? 7 : 0), 0.22 * feel, len * 5);
      if (i === 0 || i === 10) k.kick(center, t, 0.3);
      if (i === 4 || i === 12) k.brush(left, t, 0.1);
      if (i % 2 === 0) k.shaker(right, t, (i % 4 === 2 ? 0.045 : 0.025) * (1 + lv));
      if (tune !== null) k.kalimba(center, t, tune, 0.17 * feel);
    } else if (this.id === 'musicbox') {
      if (i === 0) k.pluck(center, t, bass + 12, 0.2 * feel, 0.3);
      if (i === 4 || i === 8) for (const n of [1, 2]) k.box(i === 4 ? left : right, t, at(n) + 12, 0.045 * feel, 0.8);
      if (i === 0) c.tones.forEach((n, j) => k.pad(j % 2 ? right : left, t, mid + n, 0.022, len * 12));
      if (tune !== null) k.box(center, t, tune, 0.12 * feel, 1.6);
      if (lv > 0.4 && i % 2 === 0) k.box(sway, t, at(i / 2) + 12, 0.03, 0.5);
      if (lv > 0.6 && i % 4 === 0) k.block(right, t, i ? 1500 : 1000, 0.08);
    } else if (this.id === 'bossa') {
      const bar2 = bar % 2 === 1;
      const hits = bar2 ? [2, 5, 8, 12] : [0, 3, 6, 10, 13];
      if (hits.includes(i)) c.tones.slice(1).forEach((n, j) => k.pluck(left, t + j * 0.007, near(c.root, 50) + n, 0.085 * feel, 0.45));
      if (i % 8 === 0) k.bass(center, t, bass, 0.2 * feel, len * 5);
      if (i % 8 === 6) k.bass(center, t, bass + 7, 0.15 * feel, len * 2);
      k.shaker(right, t, (i % 4 === 0 ? 0.045 : 0.022) * (1 + lv * 0.8));
      if ((bar2 ? [2, 6, 12] : [0, 3, 10]).includes(i)) k.block(right, t, 1700, 0.045 + lv * 0.04);
      if (lv > 0.35 && (i === 4 || i === 12)) k.brush(left, t, 0.04 + lv * 0.06);
      if (lv > 0.55 && i % 8 === 0) k.kick(center, t, 0.2);
      if (lv > 0.75 && tune !== null) k.mallet(right, t, tune, 0.07, 0.5);
      if (tune !== null) k.whistle(center, t, tune + 12, 0.055 * feel, len * 4);
    } else {
      const low = bass + (i === 8 ? 7 : 0) - (bass > 45 ? 12 : 0);
      if (i === 0 || i === 8) {
        k.pluck(center, t, low + 12, 0.2 * feel, 0.2);
        k.bass(center, t, low + (low < 36 ? 12 : 0), 0.14 * feel, len * 3);
      }
      // 三個音錯開幾毫秒，像真的手指撥過，也避免同時起音衝高峰值
      if (i === 4 || i === 12) for (const n of [0, 1, 2]) k.pluck(left, t + n * 0.008, at(n), 0.08 * feel, 0.15);
      if (lv > 0.8 && i % 4 === 2) k.bass(center, t, low + (low < 36 ? 12 : 0), 0.1, len * 1.5);
      if (i === 4 || i === 12) k.brush(left, t, 0.06 + lv * 0.05);
      if (i % 8 === 6) k.block(right, t, 900, 0.09);
      if (i % 8 === 7) k.block(right, t, 1250, 0.07);
      if (lv > 0.3 && i % 2 === 0) k.mallet(right, t, at((i / 2) % 4) + 12, 0.05 + lv * 0.03, 0.3);
      if (lv > 0.6 && (i === 0 || i === 6 || i === 8)) k.kick(center, t, 0.26);
      if (tune !== null) {
        k.pluck(center, t, tune, 0.17 * feel, 0.4);
        if (lv > 0.8) k.mallet(right, t, tune + 12, 0.05, 0.35);
        k.reed(center, t, tune, 0.035 * feel, len * 1.8);
      }
    }
  }

  /** 淡出後拆線 */
  stop(fade: number): void {
    const now = this.kit.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setTargetAtTime(0, now, fade / 3);
    setTimeout(() => {
      this.wet.disconnect();
      this.bus.disconnect();
    }, fade * 1000 + 400);
  }
}

interface Out {
  readonly dry: AudioNode;
  readonly wet: AudioNode;
  readonly trim: number;
}

/** 所有樂器。全部即時合成，不載入音檔。 */
export class Kit {
  readonly room: AudioBuffer;
  readonly noise: AudioBuffer;
  private readonly strings = new Map<number, AudioBuffer>();

  constructor(readonly ctx: BaseAudioContext) {
    const sr = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, sr * 3, sr);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // 小木屋的殘響
    const ir = ctx.createBuffer(2, Math.floor(sr * 1.7), sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < d.length; i++) {
        const x = i / sr;
        lp += (Math.random() * 2 - 1 - lp) * (0.12 + 0.4 * Math.exp(-x * 3));
        d[i] = lp * Math.exp(-x * 3.6) * Math.min(1, x / 0.012);
      }
    }
    this.room = ir;
  }

  private env(o: Out, t: number, gain: number, attack: number, decay: number, wet = 1): GainNode {
    const g = this.ctx.createGain();
    // 預設增益是 1：不先歸零，起音前會漏出一個全音量取樣，變成爆音
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain * o.trim, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(o.dry);
    if (wet > 0) g.connect(o.wet);
    return g;
  }

  private tone(to: AudioNode, type: OscillatorType, freq: number, t: number, dur: number): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.connect(to);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  private burst(o: Out, t: number, type: BiquadFilterType, freq: number, q: number, gain: number, attack: number, decay: number, wet = 0): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    src.connect(f).connect(this.env(o, t, gain, attack, decay, wet));
    src.start(t, Math.random() * 2);
    src.stop(t + attack + decay + 0.05);
  }

  mallet(o: Out, t: number, m: number, gain: number, decay: number): void {
    this.tone(this.env(o, t, gain, 0.003, decay), 'sine', hz(m), t, decay);
    this.tone(this.env(o, t, gain * 0.2, 0.002, decay * 0.25), 'sine', hz(m) * 3.93, t, decay * 0.25);
    this.burst(o, t, 'bandpass', 1400, 1.5, gain * 0.18, 0.001, 0.025);
  }

  kalimba(o: Out, t: number, m: number, gain: number): void {
    this.tone(this.env(o, t, gain, 0.002, 1.3), 'sine', hz(m), t, 1.3);
    this.tone(this.env(o, t, gain * 0.13, 0.002, 0.18), 'sine', hz(m) * 5.4, t, 0.18);
  }

  box(o: Out, t: number, m: number, gain: number, decay: number): void {
    this.tone(this.env(o, t, gain, 0.002, decay), 'sine', hz(m), t, decay);
    this.tone(this.env(o, t, gain * 0.22, 0.001, decay * 0.35), 'sine', hz(m) * 2.76, t, decay * 0.35);
    this.tone(this.env(o, t, gain * 0.06, 0.001, 0.08), 'sine', Math.min(9000, hz(m) * 5.4), t, 0.08);
  }

  epiano(o: Out, t: number, m: number, gain: number, dur: number): void {
    const car = this.tone(this.env(o, t, gain, 0.006, dur), 'sine', hz(m), t, dur);
    const depth = this.ctx.createGain();
    depth.gain.setValueAtTime(hz(m) * 1.3, t);
    depth.gain.exponentialRampToValueAtTime(hz(m) * 0.12, t + 0.5);
    this.tone(depth, 'sine', hz(m), t, dur);
    depth.connect(car.frequency);
  }

  pad(o: Out, t: number, m: number, gain: number, dur: number): void {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    f.connect(this.env(o, t, gain, dur * 0.4, dur * 0.9));
    for (const cents of [-5, 5]) this.tone(f, 'triangle', hz(m) * 2 ** (cents / 1200), t, dur * 1.3);
  }

  whistle(o: Out, t: number, m: number, gain: number, dur: number): void {
    const osc = this.tone(this.env(o, t, gain, 0.05, dur), 'sine', hz(m), t, dur + 0.05);
    osc.frequency.setValueAtTime(hz(m) * 0.985, t);
    osc.frequency.linearRampToValueAtTime(hz(m), t + 0.07);
    const vib = this.ctx.createGain();
    vib.gain.setValueAtTime(0, t);
    vib.gain.linearRampToValueAtTime(hz(m) * 0.006, t + dur * 0.6);
    this.tone(vib, 'sine', 5.4, t, dur + 0.05);
    vib.connect(osc.frequency);
    this.burst(o, t, 'bandpass', hz(m), 6, gain * 0.35, 0.04, dur * 0.7, 1);
  }

  reed(o: Out, t: number, m: number, gain: number, dur: number): void {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1500;
    f.connect(this.env(o, t, gain, 0.015, dur));
    this.tone(f, 'square', hz(m), t, dur);
  }

  bass(o: Out, t: number, m: number, gain: number, dur: number): void {
    this.tone(this.env(o, t, gain, 0.008, dur, 0), 'triangle', hz(m), t, dur);
  }

  kick(o: Out, t: number, gain: number): void {
    const osc = this.tone(this.env(o, t, gain, 0.004, 0.2, 0), 'sine', 100, t, 0.2);
    osc.frequency.setValueAtTime(105, t);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.1);
  }

  brush(o: Out, t: number, gain: number): void {
    this.burst(o, t, 'bandpass', 2400, 0.6, gain, 0.012, 0.16, 0.5);
  }
  shaker(o: Out, t: number, gain: number): void {
    this.burst(o, t, 'highpass', 6000, 0.5, gain, 0.012, 0.045);
  }
  block(o: Out, t: number, freq: number, gain: number): void {
    this.tone(this.env(o, t, gain, 0.001, 0.06), 'sine', freq, t, 0.06);
  }

  /** 撥弦：Karplus–Strong；每個音高只算一次 */
  pluck(o: Out, t: number, m: number, gain: number, bright: number): void {
    const key = m * 100 + Math.round(bright * 20);
    const sr = this.ctx.sampleRate;
    const n = Math.max(2, Math.round(sr / hz(m)));
    let buf = this.strings.get(key);
    if (!buf) {
      buf = this.ctx.createBuffer(1, Math.floor(sr * 1.8), sr);
      const d = buf.getChannelData(0);
      // 固定的撥弦波形：在弦長 21% 處撥動的諧波，每次開啟音色都一樣
      const top = Math.min(40, Math.floor(sr / 2.2 / hz(m)));
      let power = 0;
      for (let h = 1; h <= top; h++) {
        const amp = Math.sin(h * Math.PI * 0.21) / h ** (1.9 - bright * 1.4);
        power += (amp * amp) / 2;
        for (let i = 0; i < n; i++) d[i] += amp * Math.sin((2 * Math.PI * h * i) / n);
      }
      for (let i = 0; i < n; i++) d[i] *= 0.4 / Math.sqrt(power);
      const keep = 0.994 ** (hz(m) < 200 ? 0.6 : 1);
      for (let i = n; i < d.length; i++) d[i] = keep * 0.5 * (d[i - n] + d[i - n - 1 < 0 ? 0 : i - n - 1]);
      this.strings.set(key, buf);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    // 平均濾波讓週期多半個取樣，用播放速度校準音準
    src.playbackRate.value = (hz(m) * (n + 0.5)) / sr;
    src.connect(this.env(o, t, gain, 0.002, 1.5));
    src.start(t);
    src.stop(t + 1.55);
  }
}

/** 環境聲：持續的底噪加上隨機事件，永遠不會循環出同一段 */
export class AmbiencePlayer {
  readonly bus: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private next: number;
  private readonly crickets = [
    { spot: 1, freq: 4100, gain: 0.0045, next: 0 },
    { spot: 4, freq: 3500, gain: 0.003, next: 1.3 },
  ];
  private readonly talkers: { gain: GainNode; pitch: AudioParam; base: number; next: number; left: number }[] = [];
  private readonly spots: readonly Out[];

  constructor(private readonly kit: Kit, private readonly id: AmbienceId, start: number) {
    this.bus = kit.ctx.createGain();
    this.bus.gain.value = AMBIENCE_GAIN[id];
    const none = kit.ctx.createGain();
    this.spots = [-0.8, -0.4, 0, 0.4, 0.8].map((pan) => ({ dry: panned(kit.ctx, pan, this.bus), wet: none, trim: 1 }));
    this.next = start;
    const bed: Record<AmbienceId, readonly (readonly [BiquadFilterType, number, number, number])[]> = {
      birds: [['lowpass', 320, 0.3, 0.03]],
      rain: [['bandpass', 1500, 0.25, 0.034], ['highpass', 5200, 0.3, 0.011], ['lowpass', 260, 0.3, 0.03]],
      night: [['lowpass', 260, 0.3, 0.03]],
      cafe: [['lowpass', 300, 0.3, 0.025]],
      fire: [['lowpass', 170, 0.4, 0.085], ['bandpass', 650, 0.4, 0.012]],
    };
    // 左右各放一份不同起點的底噪，聽起來才有空間
    for (const pan of [0, 4]) bed[id].forEach(([type, f, q, g]) => this.bed(type, f, q, g * 0.75, start, pan));
    if (id === 'cafe') [[108, 0], [132, 1], [186, 3], [208, 4]].forEach(([f, spot]) => this.talkers.push(this.talker(f, spot, start)));
    this.crickets.forEach((c) => (c.next += start));
  }

  /** 遠處說話的人：只有語調和節奏，聽不出內容 */
  private talker(base: number, spot: number, t: number) {
    const ctx = this.kit.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = base;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 1100;
    for (const f of [480 + base, 1250 + base * 1.5]) {
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = f;
      formant.Q.value = 2.5;
      osc.connect(formant).connect(muffle);
    }
    muffle.connect(gain).connect(this.spots[spot].dry);
    osc.start(t);
    this.sources.push(osc);
    return { gain, pitch: osc.frequency, base, next: t + Math.random() * 1.5, left: 3 };
  }

  private bed(type: BiquadFilterType, freq: number, q: number, gain: number, t: number, spot: number): GainNode {
    const ctx = this.kit.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.kit.noise;
    src.loop = true;
    src.playbackRate.value = 0.93 + Math.random() * 0.14;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(this.spots[spot].dry);
    src.start(t, Math.random() * 3);
    this.sources.push(src);
    return g;
  }

  schedule(until: number): void {
    const now = this.kit.ctx.currentTime;
    if (this.next < now - 0.3) this.next = now + 0.05;
    while (this.next < until) {
      this.event(this.next);
      this.next += 0.1;
    }
  }

  private event(t: number): void {
    const k = this.kit;
    const r = Math.random();
    const spot = this.spots[Math.floor(Math.random() * 5)];
    if (this.id === 'birds') {
      if (r < 0.045) {
        const base = 2300 + Math.random() * 1700;
        const n = 2 + Math.floor(Math.random() * 4);
        const g = 0.006 + Math.random() * 0.012;
        let at = t;
        for (let i = 0; i < n; i++) {
          this.chirp(spot, at, base * (0.93 + Math.random() * 0.14), 0.85 + Math.random() * 0.5, 0.05 + Math.random() * 0.05, g * (0.6 + Math.random() * 0.4));
          at += 0.09 + Math.random() * 0.1;
        }
      }
    } else if (this.id === 'rain') {
      if (r < 0.6) k.block(spot, t + Math.random() * 0.1, 700 + Math.random() * 1500, 0.012 + Math.random() ** 2 * 0.03);
    } else if (this.id === 'night') {
      // 兩隻蟋蟀各有固定位置，叫聲間隔隨機
      this.crickets.forEach((c) => {
        if (t < c.next) return;
        const n = 3 + Math.floor(Math.random() * 3);
        const f = c.freq * (0.98 + Math.random() * 0.04);
        for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) this.chirp(this.spots[c.spot], t + i * 0.16 + j * 0.032, f, 1, 0.024, c.gain * (j === 1 ? 1 : 0.7));
        c.next = t + n * 0.16 + 0.8 + Math.random() * 2.2;
      });
    } else if (this.id === 'cafe') {
      this.talkers.forEach((v) => {
        if (t < v.next) return;
        // 一句 4–12 個音節，句間停頓
        if (v.left <= 0) {
          v.left = 4 + Math.floor(Math.random() * 9);
          v.next = t + 0.5 + Math.random() * 2.5;
          v.gain.gain.setTargetAtTime(0, t, 0.06);
          return;
        }
        v.left -= 1;
        const dur = 0.17 + Math.random() * 0.14;
        v.pitch.setTargetAtTime(v.base * (0.88 + Math.random() * 0.3), t, 0.05);
        v.gain.gain.setTargetAtTime(0.011 + Math.random() * 0.015, t, 0.03);
        v.gain.gain.setTargetAtTime(0.0015, t + dur * 0.6, 0.04);
        v.next = t + dur;
      });
      if (r < 0.01) for (const m of [3.1, 4.7]) k.block(spot, t, 900 * m, 0.01);
    } else {
      if (r < 0.42) this.crackle(spot, t + Math.random() * 0.1, 0.02 + Math.random() ** 3 * 0.12);
    }
  }

  private chirp(spot: Out, t: number, f: number, sweep: number, dur: number, gain: number): void {
    const ctx = this.kit.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * sweep, t + dur);
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(spot.dry);
    o.start(t);
    o.stop(t + dur + 0.01);
  }

  private crackle(spot: Out, t: number, gain: number): void {
    const ctx = this.kit.ctx;
    const s = ctx.createBufferSource();
    s.buffer = this.kit.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1200 + Math.random() * 2600;
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012 + Math.random() * 0.02);
    s.connect(f).connect(g).connect(spot.dry);
    s.start(t, Math.random() * 2.5);
    s.stop(t + 0.04);
  }

  stop(fade: number): void {
    const now = this.kit.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setTargetAtTime(0, now, fade / 3);
    this.sources.forEach((s) => s.stop(now + fade + 0.3));
    setTimeout(() => this.bus.disconnect(), fade * 1000 + 400);
  }
}
