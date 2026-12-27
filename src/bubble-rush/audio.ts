import { Ambience } from './ambience';
import type { HouseId } from './houses';
import { MusicEngine, StyleId } from './music';
import type { Mood } from './shells';
import { ProceduralMusic } from '../shared/music/engine';
import type { MusicTrack } from '../shared/music/types';

const SCALE = [0, 2, 4, 7, 9];
const hz = (semi: number): number => 261.63 * 2 ** (semi / 12);

/** 全部用 Web Audio 即時合成：矽膠啵聲與玩具嗶聲；音樂與環境聲各有自己的模組。 */
export class BubbleAudio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  /** 音樂獨立一條音量，啵聲永遠要在音樂前面 */
  private music!: GainNode;
  private ambient!: GainNode;
  private sfx!: GainNode;
  private volMusic = 1;
  private volSfx = 1;
  private aheadUntil = 0;
  private noise!: AudioBuffer;
  private engine!: MusicEngine;
  private ambience!: Ambience;
  private timer: number | null = null;
  private playing = false;
  /** 共用配樂引擎；選了那五首才會用到 */
  private shared!: ProceduralMusic;
  private track: MusicTrack | null = null;
  muted = false;

  unlock(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      this.music = this.ctx.createGain();
      this.music.gain.value = 0.42 * this.volMusic;
      this.music.connect(this.master);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 8, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.ambient = this.ctx.createGain();
      this.ambient.gain.value = 1.7 * this.volMusic;
      this.sfx = this.ctx.createGain();
      this.sfx.gain.value = this.volSfx;
      this.sfx.connect(this.master);
      this.ambient.connect(this.master);
      this.shared = new ProceduralMusic(this.ctx, this.music, 1.2);
      this.engine = new MusicEngine(this.ctx, this.music, this.noise);
      this.ambience = new Ambience(this.ctx, this.ambient, this.noise);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** 切到別的分頁時整個停掉，環境聲才不會在背景一直響。 */
  sleep(on: boolean): void {
    if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume());
  }

  /** 0..1；音樂那條同時管環境聲。 */
  setVolumes(music: number, sfx: number): void {
    this.volMusic = music;
    this.volSfx = sfx;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(0.42 * music, t, 0.02);
    this.ambient.gain.setTargetAtTime(1.7 * music, t, 0.02);
    this.sfx.gain.setTargetAtTime(sfx, t, 0.02);
  }

  /** 換機要建一整台新模型，先多排半秒音樂，主執行緒忙的時候才不會斷拍。 */
  cushion(): void {
    if (!this.ctx) return;
    this.aheadUntil = this.ctx.currentTime + 0.3;
    if (this.playing) this.schedule();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  private tone(f: number, dur: number, type: OscillatorType, vol: number, delay = 0, endF = f): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (endF !== f) o.frequency.exponentialRampToValueAtTime(endF, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    // 只衰減到 4% 再收尾：直接降到趨近零的話，聽起來只剩一聲「喀」
    g.gain.exponentialRampToValueAtTime(vol * 0.04, t + dur);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.015);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private hiss(dur: number, freq: number, vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 1.1;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(vol * 0.03, t + dur);
    s.connect(f).connect(g).connect(this.sfx);
    s.start(t, 0, dur);
  }

  /** 「啵」：低頻快速上滑＋一點橡膠摩擦聲，連擊越高音階越高。 */
  pop(combo: number): void {
    const k = Math.min(combo - 1, 19);
    const f = hz(SCALE[k % 5] + 12 * Math.floor(k / 5));
    const wobble = 0.94 + Math.random() * 0.12;
    this.tone(170 * wobble, 0.075, 'sine', 0.95, 0, 620 * wobble);
    this.hiss(0.028, 2300 * wobble, 0.5);
    this.tone(f, 0.17, 'triangle', 0.13, 0.018);
  }

  /** 投幣聲；越值錢越高越長 */
  coin(v: number): void { for (let i = 0; i <= v; i++) this.tone(hz(19 + i * 4), 0.16, 'square', 0.13, i * 0.055); }
  /** 膨脹時每漲一級的吱聲 */
  squeak(v: number): void { this.tone(380 + v * 130, 0.1, 'sine', 0.22, 0, 520 + v * 170); }
  deflate(): void { this.hiss(0.16, 900, 0.5); this.tone(520, 0.4, 'sawtooth', 0.13, 0, 90); }
  dud(): void { this.tone(150, 0.12, 'square', 0.2, 0, 85); this.hiss(0.05, 500, 0.3); }
  trap(): void { this.tone(330, 0.3, 'sawtooth', 0.22, 0, 60); this.hiss(0.2, 900, 0.5); }
  go(): void { this.tone(880, 0.09, 'square', 0.12); this.tone(1320, 0.12, 'square', 0.12, 0.08); }
  wave(): void { this.tone(988, 0.09, 'square', 0.24); }
  tick(): void { this.tone(1250, 0.06, 'square', 0.38); }
  ui(): void { this.tone(520, 0.06, 'triangle', 0.2, 0, 760); }
  flip(): void { this.tone(210, 0.42, 'sine', 0.2, 0, 900); this.tone(130, 0.14, 'sine', 0.6, 0.98, 60); }
  tier(m: number): void { for (let i = 0; i < 4; i++) this.tone(hz(12 + i * 4 + m), 0.12, 'square', 0.07, i * 0.05); }
  clear(big: boolean): void {
    const notes = big ? [0, 4, 7, 12, 16, 19, 24] : [7, 12, 16];
    notes.forEach((n, i) => this.tone(hz(n + 12), 0.2, 'triangle', 0.2, i * 0.065));
  }
  timeout(): void { [400, 320, 200].forEach((f, i) => this.tone(f, 0.22, 'sawtooth', 0.14, i * 0.17, f * 0.85)); }
  over(): void { [12, 9, 5, 0].forEach((n, i) => this.tone(hz(n), 0.36, 'triangle', 0.24, i * 0.2)); }

  /** 每台機器一首新曲子；關卡越高速度越快。 */
  setSong(style: StyleId, seed: number, shell: number, level: number): void {
    if (!this.ctx) return;
    this.engine.setSong(style, seed, shell, level);
    this.ambience.transpose = this.engine.key;
  }

  /** 指定共用曲目；null 代表用隨房子搭配的曲子。 */
  setTrack(track: MusicTrack | null): void {
    if (track === this.track) return;
    this.track = track;
    if (!this.ctx || !this.playing) return;
    this.shared.stop();
    if (track) this.shared.play(track);
    else this.engine.reset(this.ctx.currentTime + 0.05);
  }

  setPlace(house: HouseId, mood: Mood): void {
    if (this.ctx) this.ambience.set(house, mood);
  }

  /** 魔王登場：低吼加兩下重擊。 */
  bossIntro(): void {
    this.tone(62, 0.9, 'sawtooth', 0.26, 0, 41);
    this.tone(66, 0.9, 'sawtooth', 0.2, 0, 43);
    [0.45, 0.72].forEach((d) => this.tone(120, 0.24, 'sine', 0.7, d, 38));
  }

  bossHit(): void {
    this.tone(190, 0.2, 'square', 0.16, 0, 55);
    this.tone(95, 0.22, 'sine', 0.6, 0, 40);
    this.hiss(0.12, 1400, 0.4);
  }

  clutch(): void {
    this.tone(70, 0.7, 'sine', 0.8, 0, 38);
    [0, 7, 12, 19, 24].forEach((n, i) => this.tone(hz(n + 12), 0.32, 'triangle', 0.2, 0.22 + i * 0.07));
  }

  record(): void { [12, 16, 19, 24, 19, 24].forEach((n, i) => this.tone(hz(n + 7), 0.18, 'square', 0.08, i * 0.08)); }

  /** 音樂跟著場上狀況疊層：連擊越高越熱鬧，快沒時間時加速並拿掉旋律。 */
  setIntensity(heat: number, danger: boolean, boss: boolean): void {
    if (!this.ctx) return;
    Object.assign(this.engine, { heat, danger, boss });
    this.shared.setIntensity(Math.min(1, heat * 0.45 + (danger ? 0.45 : 0) + (boss ? 0.45 : 0)));
  }

  /** 開始後環境聲會一直在，stopMusic 只停音樂，房間才不會突然變死寂。 */
  startMusic(): void {
    if (!this.ctx || this.playing) return;
    this.playing = true;
    if (this.track) this.shared.play(this.track);
    this.engine.reset(this.ctx.currentTime + 0.05);
    this.timer ??= window.setInterval(() => this.schedule(), 40);
  }

  stopMusic(): void {
    this.playing = false;
    if (this.ctx) this.shared.stop();
  }

  private schedule(): void {
    if (!this.ctx) return;
    const until = this.ctx.currentTime + (this.ctx.currentTime < this.aheadUntil ? 0.6 : 0.12);
    if (this.playing && !this.track) this.engine.schedule(until);
    this.ambience.schedule(until);
  }
}
