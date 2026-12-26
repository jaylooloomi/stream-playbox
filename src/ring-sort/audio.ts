import { ProceduralMusic, pickSelected } from '../shared/music/engine';
import { soundtrack } from './music';

export type SoundMode = 'all' | 'sfx' | 'off';

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = (semi: number, root = 261.63): number => root * 2 ** (semi / 12);

/** 全部用 Web Audio 即時合成：木頭敲擊聲、過關琴音、共用程序化配樂與環境音，沒有外部音檔。 */
export class RingSound {
  private ctx: AudioContext | null = null;
  private sfx: GainNode | null = null;
  private music: GainNode | null = null;
  private bgm: ProceduralMusic | null = null;
  private bgmActive = false;
  private intensity = 0;
  private noise: AudioBuffer | null = null;
  private lastTap = 0;
  private root = 196;
  mode: SoundMode = 'all';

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
      this.music.connect(comp);
      this.bgm = new ProceduralMusic(ctx, this.music, 1);
      document.addEventListener('visibilitychange', () => this.syncBgm());
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      this.applyMode();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.syncBgm();
  }

  setMode(mode: SoundMode): void {
    this.mode = mode;
    this.applyMode();
    this.syncBgm();
  }

  startMusic(): void {
    this.bgmActive = true;
    this.syncBgm();
  }

  stopMusic(): void {
    this.bgmActive = false;
    this.syncBgm();
  }

  setIntensity(v: number): void {
    this.intensity = Math.max(0, Math.min(1, v));
    this.bgm?.setIntensity(this.intensity);
  }

  private syncBgm(): void {
    if (!this.bgm) return;
    const shouldPlay = this.bgmActive && this.mode === 'all' && !document.hidden;
    if (shouldPlay && !this.bgm.playing) {
      const { track, ambient } = pickSelected(soundtrack);
      this.bgm.play(track, ambient);
      this.bgm.setIntensity(this.intensity);
    } else if (!shouldPlay && this.bgm.playing) {
      this.bgm.stop();
    }
  }

  private applyMode(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfx!.gain.setTargetAtTime(this.mode === 'off' ? 0 : 0.8, t, 0.03);
    this.music!.gain.setTargetAtTime(this.mode === 'all' ? 0.55 : 0, t, 0.2);
  }

  /** 每關換一個調性 */
  setKey(r: number): void {
    this.root = hz([0, 2, 3, 5, 7, -2][Math.floor(r * 6) % 6], 196);
  }

  private ping(out: GainNode, freq: number, dur: number, gain: number, at = 0, type: OscillatorType = 'sine'): void {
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
    if (!this.ctx || this.mode === 'off') return;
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
    if (!this.ctx || this.mode === 'off') return;
    this.ping(this.sfx!, 780, 0.07, 0.12);
    this.ping(this.sfx!, 1170, 0.09, 0.1, 0.035);
  }

  deny(): void {
    if (!this.ctx || this.mode === 'off') return;
    this.ping(this.sfx!, 170, 0.12, 0.3, 0, 'triangle');
    this.ping(this.sfx!, 140, 0.16, 0.3, 0.09, 'triangle');
  }

  reveal(): void {
    if (!this.ctx || this.mode === 'off') return;
    [12, 16, 21].forEach((s, i) => this.ping(this.sfx!, hz(s, 523), 0.2, 0.07, i * 0.04));
  }

  /** 完成一根桿；nth 越後面音越高 */
  pegDone(nth: number): void {
    if (!this.ctx || this.mode === 'off') return;
    for (let i = 0; i < 5; i++) {
      const f = hz(SCALE[Math.min(SCALE.length - 1, nth + i)], this.root * 2);
      this.ping(this.sfx!, f, 0.7, 0.2, i * 0.065);
      this.ping(this.sfx!, f * 3.98, 0.16, 0.05, i * 0.065);
    }
  }

  win(): void {
    if (!this.ctx || this.mode === 'off') return;
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => {
      this.ping(this.sfx!, hz(s, this.root * 2), 1.4, 0.17, i * 0.09);
      this.ping(this.sfx!, hz(s, this.root * 4), 0.5, 0.05, i * 0.09);
    });
  }
}
