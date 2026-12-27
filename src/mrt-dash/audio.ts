import { ProceduralMusic, pickSelected } from '../shared/music/engine';
import { soundtrack } from './music';
import { CrowdKind } from './types';

/**
 * Pure Web Audio synthesizer for 《搶上捷運》:
 * - Iconic Taipei MRT door-closing chime ("逼—逼—逼—")
 * - Bouncy cartoon crowd bump pops (pitch varies by commuter mass!)
 * - Subtle pass-by chime, danger beep, and procedural BGM + ambient via ProceduralMusic
 */
export class MrtSoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: ProceduralMusic | null = null;
  private bgmActive = false;
  private bgmPaused = false;
  private passTickCount = 0;
  public muted = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);
      this.music = new ProceduralMusic(this.ctx, this.master, 0.72);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.22,
    delay = 0,
    endFreq?: number
  ): void {
    if (this.muted || !this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** Taipei MRT arrival / start chime ("叮咚— 列車即將關門！") */
  playMrtStartChime(): void {
    this.unlock();
    this.tone(659.25, 0.16, 'sine', 0.24, 0);
    this.tone(880.0, 0.24, 'sine', 0.26, 0.14);
    this.tone(1174.66, 0.34, 'triangle', 0.2, 0.3);
  }

  /** Iconic Taipei MRT door-closing beep ("逼—逼—逼— 碰！") */
  playDoorCloseGameOver(): void {
    this.unlock();
    this.tone(988, 0.11, 'square', 0.16, 0);
    this.tone(988, 0.11, 'square', 0.16, 0.17);
    this.tone(988, 0.13, 'square', 0.18, 0.34);
    // Heavy pneumatic sliding door slam!
    this.tone(180, 0.24, 'sawtooth', 0.28, 0.54, 52);
  }

  /** Bouncy cartoon shove SFX pitched by commuter mass */
  playBump(kind: CrowdKind): void {
    if (kind === 'luggage') {
      this.tone(155, 0.17, 'triangle', 0.36, 0, 68);
      this.tone(240, 0.09, 'square', 0.1, 0, 110);
    } else if (kind === 'backpacker') {
      this.tone(220, 0.14, 'triangle', 0.28, 0, 95);
    } else if (kind === 'phone_dasher') {
      this.tone(520, 0.12, 'sawtooth', 0.16, 0, 210);
    } else {
      this.tone(320, 0.11, 'sine', 0.24, 0, 145);
    }
  }

  playPassTick(): void {
    this.tone(740 + (this.passTickCount % 4) * 55, 0.045, 'sine', 0.055, 0);
    this.passTickCount += 1;
  }

  /** Crisp cartoon whoosh when swinging a punch */
  playPunchSwing(): void {
    this.unlock();
    this.tone(420, 0.09, 'triangle', 0.16, 0, 140);
  }

  /** Juicy comic punch impact ("啪咻—咚！") with celebratory chime on multi-KO */
  playPunchHit(hitCount = 1): void {
    this.unlock();
    this.tone(190, 0.16, 'triangle', 0.42, 0, 56);
    this.tone(620, 0.075, 'sawtooth', 0.18, 0, 180);
    if (hitCount >= 2) {
      this.tone(880, 0.12, 'triangle', 0.22, 0.05, 1320);
    } else {
      this.tone(540, 0.08, 'sine', 0.16, 0.04, 780);
    }
  }

  playUiClick(): void {
    this.unlock();
    this.tone(560, 0.06, 'triangle', 0.16, 0, 740);
  }

  /** Energizing gulp + chime when grabbing Morning Iced Coffee */
  playCoffeePickup(): void {
    this.unlock();
    this.tone(523.25, 0.08, 'triangle', 0.24, 0, 659.25);
    this.tone(659.25, 0.09, 'triangle', 0.26, 0.07, 880);
    this.tone(1046.5, 0.22, 'sine', 0.24, 0.14, 1318.5);
  }

  /** Bouncy shield-ram sound when barreling through commuters during Caffeine Rush */
  playCoffeeRam(): void {
    this.unlock();
    this.tone(260, 0.12, 'triangle', 0.3, 0, 120);
    this.tone(720, 0.08, 'sine', 0.16, 0.02, 1080);
  }

  private startSelectedMusic(): void {
    if (!this.music || (typeof document !== 'undefined' && document.hidden)) return;
    const { track, ambient } = pickSelected(soundtrack);
    this.music.play(track, ambient);
  }

  startBgm(): void {
    if (typeof window === 'undefined') return;
    this.unlock();
    this.bgmActive = true;
    this.bgmPaused = false;
    this.startSelectedMusic();
  }

  pauseBgm(): void {
    this.bgmPaused = true;
    this.music?.stop();
  }

  resumeBgm(): void {
    this.bgmPaused = false;
    if (this.bgmActive) {
      this.unlock();
      this.startSelectedMusic();
    }
  }

  setHidden(hidden: boolean): void {
    if (hidden) {
      this.music?.stop();
    } else if (this.bgmActive && !this.bgmPaused) {
      this.unlock();
      this.startSelectedMusic();
    }
  }

  setIntensity(v: number): void {
    this.music?.setIntensity(v);
  }

  stopBgm(): void {
    this.bgmActive = false;
    this.bgmPaused = false;
    this.music?.stop();
  }

  dispose(): void {
    this.stopBgm();
    this.music?.dispose();
    this.music = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
