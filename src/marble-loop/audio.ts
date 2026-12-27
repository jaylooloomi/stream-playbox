import { AmbiencePlayer, Kit, ThemePlayer } from './music';
import type { SimEvent } from './simulation';
import { AmbienceId, MusicId, RACE_MUSIC, SCENE_MUSIC, THEMES } from './themes';
import { SOUND_KEY, SoundSettings, cleanSettings, loadSettings } from './soundSettings';

/** 全程以 Web Audio 合成的木軌 ASMR：滾動聲、木頭敲擊、鋼珠互碰。 */
export class MarbleAudio {
  muted = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  /** 珠子聲是主角，獨立一軌，比音樂先調大 */
  private sfx: GainNode | null = null;
  private rollGain: GainNode | null = null;
  private rollTone: BiquadFilterNode | null = null;
  private noise: AudioBuffer | null = null;
  private lastHit = 0;
  private level: number | null = null;
  private kit: Kit | null = null;
  private musicVol: GainNode | null = null;
  private ambVol: GainNode | null = null;
  private track: { id: MusicId; player: ThemePlayer } | null = null;
  private place: { id: AmbienceId; player: AmbiencePlayer } | null = null;
  private sound = loadSettings();

  /** 瀏覽器要求使用者操作後才能出聲 */
  unlock(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      // 壓縮器避免敲擊、配樂與提示音疊在一起時爆音
      this.sfx = this.ctx.createGain();
      this.sfx.gain.value = 2.1;
      this.sfx.connect(this.master);
      const limit = this.ctx.createDynamicsCompressor();
      limit.threshold.value = -8;
      limit.ratio.value = 8;
      this.master.connect(limit).connect(this.ctx.destination);
      this.kit = new Kit(this.ctx);
      this.musicVol = this.ctx.createGain();
      this.ambVol = this.ctx.createGain();
      this.musicVol.gain.value = 0;
      this.ambVol.gain.value = 0;
      this.musicVol.connect(this.master);
      this.ambVol.connect(this.master);
      this.applyVolume();
      const len = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      this.rollTone = this.ctx.createBiquadFilter();
      this.rollTone.type = 'bandpass';
      this.rollTone.frequency.value = 300;
      this.rollTone.Q.value = 0.8;
      this.rollGain = this.ctx.createGain();
      this.rollGain.gain.value = 0;
      src.connect(this.rollTone).connect(this.rollGain).connect(this.sfx);
      src.start();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.03);
  }

  update(speeds: readonly number[], events: readonly SimEvent[], paused: boolean): void {
    if (!this.ctx || !this.rollGain || !this.rollTone) return;
    this.playScore();
    const now = this.ctx.currentTime;
    const energy = paused ? 0 : Math.sqrt(speeds.reduce((s, v) => s + v * v, 0));
    this.rollGain.gain.setTargetAtTime(Math.min(0.16, energy * 0.017), now, 0.08);
    this.rollTone.frequency.setTargetAtTime(210 + Math.min(700, energy * 55), now, 0.1);
    for (const e of events) {
      if (now - this.lastHit < 0.012) continue;
      this.lastHit = now;
      if (e.type === 'click') this.hit(2600 + Math.random() * 1500, 0.035, 0.22 * e.strength, 9);
      else {
        this.hit(420 + Math.random() * 260, 0.07, 0.6 * e.strength, 5);
        this.hit(1300 + Math.random() * 400, 0.025, 0.2 * e.strength, 4);
      }
    }
  }

  /** 比賽進度 0–1；null 代表不在比賽中，回到平時的曲子 */
  music(level: number | null): void {
    this.level = level;
  }

  get settings(): Readonly<SoundSettings> {
    return this.sound;
  }
  /** 目前實際在播的曲子與環境聲（「自動」會換成真正的那一首） */
  get playing(): { music: MusicId | null; ambience: AmbienceId | null } {
    const { music, ambience } = this.sound;
    const auto = this.level === null ? SCENE_MUSIC : RACE_MUSIC;
    const id = music === 'auto' ? auto : music === 'off' ? null : music;
    // 自動環境聲跟著平時的曲子走，比賽時不換場景
    const place = music === 'auto' || music === 'off' ? SCENE_MUSIC : music;
    return { music: id, ambience: ambience === 'auto' ? THEMES[place].ambience : ambience === 'off' ? null : ambience };
  }

  configure(change: Partial<SoundSettings>): void {
    this.sound = cleanSettings({ ...this.sound, ...change });
    try {
      localStorage.setItem(SOUND_KEY, JSON.stringify(this.sound));
    } catch {
      // 無痕模式等情況存不了，只影響下次開啟
    }
    this.applyVolume();
  }

  /** 網址指定的曲子只影響這次，不覆蓋使用者存下的選擇 */
  preset(music: string | null, ambience: string | null): void {
    this.sound = cleanSettings({ ...this.sound, ...(music && { music }), ...(ambience && { ambience }) });
  }

  setHidden(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  private applyVolume(): void {
    if (!this.ctx) return;
    this.musicVol?.gain.setTargetAtTime(this.sound.musicVolume ** 2 * 1.5, this.ctx.currentTime, 0.05);
    this.ambVol?.gain.setTargetAtTime(this.sound.ambienceVolume ** 2 * 3, this.ctx.currentTime, 0.05);
  }

  /** 換曲時交叉淡化，並把接下來 0.35 秒的音符排好 */
  private playScore(): void {
    if (!this.ctx || !this.kit || !this.musicVol || !this.ambVol || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const want = this.playing;
    if (want.music !== this.track?.id) {
      this.track?.player.stop(1.2);
      this.track = null;
      if (want.music) {
        const player = new ThemePlayer(this.kit, want.music, now + 0.25);
        player.bus.connect(this.musicVol);
        this.track = { id: want.music, player };
      }
    }
    if (want.ambience !== this.place?.id) {
      this.place?.player.stop(1.5);
      this.place = null;
      if (want.ambience) {
        const player = new AmbiencePlayer(this.kit, want.ambience, now + 0.05);
        player.bus.connect(this.ambVol);
        this.place = { id: want.ambience, player };
      }
    }
    if (this.track) {
      this.track.player.race(this.level !== null);
      this.track.player.level = this.level ?? 0;
      this.track.player.schedule(now + 0.35);
    }
    this.place?.player.schedule(now + 0.35);
  }

  /** 倒數、起跑與衝線的提示音 */
  chime(kind: 'tick' | 'go' | 'lead' | 'star' | 'win'): void {
    if (!this.ctx || !this.master) return;
    const notes = { tick: [440], go: [880], lead: [660, 880], star: [988, 1319, 1568], win: [523, 659, 784, 1047] }[kind];
    notes.forEach((freq, i) => {
      const t = this.ctx!.currentTime + i * 0.11;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(kind === 'lead' ? 0.05 : 0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'tick' ? 0.18 : 0.5));
      osc.connect(g).connect(this.master!);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  private hit(freq: number, decay: number, gain: number, q: number): void {
    if (!this.ctx || !this.master || gain < 0.005) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain * 2.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay * 3);
    src.connect(f).connect(g).connect(this.sfx!);
    src.start(t, Math.random());
    src.stop(t + decay * 3 + 0.02);
  }
}
