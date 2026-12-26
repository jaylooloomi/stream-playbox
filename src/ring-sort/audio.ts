import { MusicId, MusicPlayer, styleById } from './music';

export interface Volumes {
  music: number;
  air: number;
  sfx: number;
}

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = (semi: number, root = 261.63): number => root * 2 ** (semi / 12);
/** 音效的主音跟著曲子走，過關琴音才不會和背景音樂打架（小調曲用關係大調） */
const KEYS: Record<MusicId, number> = { lofi: 53, workshop: 55, forest: 50, theatre: 60, morning: 52 };

/** 全部用 Web Audio 即時合成：木頭敲擊聲、過關琴音、情境音樂與環境音，沒有外部音檔。 */
export class RingSound {
  private ctx: AudioContext | null = null;
  private sfx: GainNode | null = null;
  private music: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private air: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private player: MusicPlayer | null = null;
  private track: MusicId | null = null;
  private lastTap = 0;
  private root = 196;
  private volumes: Volumes = { music: 0.6, air: 0.6, sfx: 0.8 };
  muted = false;

  /** 瀏覽器規定要有使用者手勢才能出聲 */
  unlock(): void {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.connect(ctx.destination);
      this.sfx = ctx.createGain();
      this.sfx.connect(comp);
      this.music = ctx.createGain();
      this.duckGain = ctx.createGain();
      // 音樂用自己的壓縮器，大鼓才不會連帶把「叩」聲壓小
      const bed = ctx.createDynamicsCompressor();
      bed.connect(ctx.destination);
      this.music.connect(this.duckGain).connect(bed);
      this.air = ctx.createGain();
      this.air.connect(bed);
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      this.applyVolumes(0.01);
      this.startTrack();
      // 分頁切走時整個暫停，回來從原處接續
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) void ctx.suspend();
        else void ctx.resume();
      });
    }
    if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
  }

  setVolumes(v: Volumes, muted: boolean): void {
    this.volumes = { ...v };
    this.muted = muted;
    this.applyVolumes(0.05);
  }

  private applyVolumes(time: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const v = this.volumes;
    const set = (g: GainNode, x: number): void => void g.gain.setTargetAtTime(this.muted ? 0 : x, t, time);
    // 平方曲線：滑桿走一半，聽起來才像一半
    set(this.sfx!, v.sfx ** 2 * 1.25);
    set(this.music!, v.music ** 2 * 1.9);
    set(this.air!, v.air ** 2 * 3.4);
  }

  /** 換曲：舊曲淡出、新曲淡入。null 為不放音樂 */
  setTrack(id: MusicId | null): void {
    if (this.track === id) return;
    this.track = id;
    if (id) this.root = hz(KEYS[id] - 60);
    this.startTrack();
  }

  private startTrack(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.player?.stop(2);
    this.player = null;
    if (!this.track) return;
    const at = ctx.currentTime + 0.1;
    this.player = new MusicPlayer(ctx, this.music!, this.air!, styleById(this.track), Math.floor(Math.random() * 2 ** 31), at);
    this.player.fadeIn(at, 2);
  }

  /** 過關琴音響起時，讓背景音樂暫時退後 */
  private duck(seconds: number): void {
    // 還沒解鎖時先不排：否則會全部擠在第一次點擊時一起響
    if (this.ctx?.state !== 'running') return;
    const t = this.ctx!.currentTime;
    const g = this.duckGain!.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.4, t, 0.04);
    g.setTargetAtTime(1, t + seconds, 0.5);
  }

  private ping(out: GainNode, freq: number, dur: number, gain: number, at = 0, type: OscillatorType = 'sine'): void {
    // 還沒解鎖時先不排：否則會全部擠在第一次點擊時一起響
    if (this.ctx?.state !== 'running') return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** 木環相碰「叩」。height 0..1：疊越高聲音越亮。 */
  clack(height: number, volume = 1): void {
    // 還沒解鎖時先不排：否則會全部擠在第一次點擊時一起響
    if (this.ctx?.state !== 'running') return;
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastTap < 0.018) return;
    this.lastTap = now;
    const f = (520 + height * 620) * (0.96 + Math.random() * 0.08);
    this.ping(this.sfx!, f, 0.09, 0.34 * volume);
    this.ping(this.sfx!, f * 2.71, 0.045, 0.16 * volume);
    this.ping(this.sfx!, f * 0.42, 0.11, 0.26 * volume);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f * 3;
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.5 * volume, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    src.connect(bp).connect(g).connect(this.sfx!);
    src.start(now);
    src.stop(now + 0.05);
  }

  /** 環沿著桿子滑起 */
  pick(): void {
    if (!this.ctx || this.muted) return;
    this.ping(this.sfx!, 780, 0.07, 0.12);
    this.ping(this.sfx!, 1170, 0.09, 0.1, 0.035);
  }

  /** 連擊音：越連越高 */
  combo(n: number): void {
    if (!this.ctx || this.muted) return;
    const f = hz(SCALE[Math.min(SCALE.length - 1, n)], this.root * 2);
    this.ping(this.sfx!, f, 0.35, 0.16);
    this.ping(this.sfx!, f * 2, 0.2, 0.06, 0.03);
  }

  lose(): void {
    if (!this.ctx || this.muted) return;
    [7, 4, 0, -5].forEach((s, i) => this.ping(this.sfx!, hz(s, this.root), 0.5, 0.2, i * 0.14, 'triangle'));
  }

  deny(): void {
    if (!this.ctx || this.muted) return;
    this.ping(this.sfx!, 170, 0.12, 0.3, 0, 'triangle');
    this.ping(this.sfx!, 140, 0.16, 0.3, 0.09, 'triangle');
  }

  reveal(): void {
    if (!this.ctx || this.muted) return;
    [12, 16, 21].forEach((s, i) => this.ping(this.sfx!, hz(s, 523), 0.2, 0.07, i * 0.04));
  }

  /** 完成一根桿；nth 越後面音越高 */
  pegDone(nth: number): void {
    if (!this.ctx || this.muted) return;
    this.duck(0.5);
    for (let i = 0; i < 5; i++) {
      const f = hz(SCALE[Math.min(SCALE.length - 1, nth + i)], this.root * 2);
      this.ping(this.sfx!, f, 0.7, 0.2, i * 0.065);
      this.ping(this.sfx!, f * 3.98, 0.16, 0.05, i * 0.065);
    }
  }

  win(): void {
    if (!this.ctx || this.muted) return;
    this.duck(1.4);
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => {
      this.ping(this.sfx!, hz(s, this.root * 2), 1.4, 0.17, i * 0.09);
      this.ping(this.sfx!, hz(s, this.root * 4), 0.5, 0.05, i * 0.09);
    });
  }

  /** 每幀呼叫：把接下來的音符排進去 */
  update(energy: number): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.player) return;
    this.player.energy = energy;
    this.player.schedule(ctx.currentTime + 0.3);
  }
}
