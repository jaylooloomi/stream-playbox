import type { Grade } from './rules';

/** Small synthesised effects, so the page needs no audio files. */
export class Sound {
  private ctx?: AudioContext;
  private noise?: AudioBuffer;
  muted = false;

  /** Must be called from a tap or key press. */
  wake() {
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      /* No audio device: play silently. */
    }
  }
  private tone(
    from: number,
    to: number,
    length: number,
    volume: number,
    type: OscillatorType = 'sine',
    delay = 0,
  ) {
    const c = this.ctx;
    if (!c || this.muted) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
  private chop(volume: number) {
    const c = this.ctx;
    if (!c || this.muted) return;
    if (!this.noise) {
      this.noise = c.createBuffer(1, c.sampleRate * 0.12, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++)
        d[i] = (Math.random() * 2 - 1) * Math.exp((-7 * i) / d.length);
    }
    const src = c.createBufferSource();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    src.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.value = 1900;
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
    this.tone(170, 65, 0.1, volume * 0.6, 'triangle');
  }
  swing() {
    this.chop(0.12);
  }
  grade(grade: Grade, combo: number) {
    // Climb a pentatonic scale with the combo.
    const steps = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    const note = 523 * 2 ** (steps[combo % 10] / 12);
    if (grade === 'perfect') {
      this.chop(0.5);
      this.tone(note, note, 0.28, 0.13);
      this.tone(note * 2, note * 2, 0.18, 0.05);
    } else if (grade === 'good') {
      this.chop(0.45);
      this.tone(note, note, 0.12, 0.05);
    } else if (grade === 'dodge') {
      this.tone(660, 990, 0.16, 0.1);
    } else if (grade === 'paw') {
      this.tone(620, 1050, 0.13, 0.13, 'sawtooth');
      this.tone(1050, 430, 0.32, 0.11, 'sawtooth', 0.13);
    } else {
      if (grade !== 'missed') this.chop(0.4);
      this.tone(210, 110, 0.3, 0.16, 'square');
    }
  }
  fanfare() {
    [0, 4, 7, 12].forEach((s, i) =>
      this.tone(523 * 2 ** (s / 12), 523 * 2 ** (s / 12), 0.22, 0.1, 'sine', i * 0.08),
    );
  }
  end() {
    [7, 4, 0].forEach((s, i) =>
      this.tone(392 * 2 ** (s / 12), 392 * 2 ** (s / 12), 0.3, 0.12, 'triangle', i * 0.17),
    );
  }
}
