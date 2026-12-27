// Tool sounds are synthesized independently of the music and rain.
// The cues are mixed against each other, then lifted together so they carry on
// a phone speaker. scripts/peach-levels.cjs keeps the sum clear of clipping.
const loudness = 2.4;
export class Foley {
  private context?: AudioContext;
  private noise?: AudioBuffer;
  private nextRub = 0;
  private nextPop = 0;

  private output?: GainNode;

  setLevel(level: number) {
    if (this.output && this.context)
      this.output.gain.setTargetAtTime(level * loudness, this.context.currentTime, 0.02);
  }

  async toggle(ctx: AudioContext, level: number) {
    if (!this.context) {
      await ctx.resume();
      this.output = ctx.createGain();
      this.output.gain.value = level * loudness;
      this.output.connect(ctx.destination);
      this.context = ctx;
      this.noise = ctx.createBuffer(
        1,
        Math.ceil(ctx.sampleRate * 0.25),
        ctx.sampleRate,
      );
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    } else {
      this.output?.disconnect();
      this.output = undefined;
      this.context = undefined;
      this.noise = undefined;
      this.nextRub = this.nextPop = 0;
      return false;
    }
    this.tap(false);
    return true;
  }

  rub(distance: number, brush: boolean) {
    const ctx = this.context;
    if (
      !ctx ||
      ctx.state !== 'running' ||
      distance < 0.2 ||
      ctx.currentTime < this.nextRub
    )
      return;
    const now = ctx.currentTime;
    this.nextRub = now + 0.045;
    const src = ctx.createBufferSource();
    src.buffer = this.noise!;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (brush ? 740 : 1840) + Math.random() * 260;
    filter.Q.value = 0.85;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(
      0.035 + Math.min(0.06, distance / 550),
      now + 0.024,
    );
    gain.gain.linearRampToValueAtTime(0, now + 0.115);
    src.connect(filter).connect(gain).connect(this.output!);
    src.start(now, Math.random() * 0.1, 0.12);
  }

  // Rising progress walks up a pentatonic scale, so clearing the glass plays a tune.
  tap(bubble: boolean, progress = -1) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || ctx.currentTime < this.nextPop)
      return;
    const now = ctx.currentTime;
    this.nextPop = now + 0.055;
    const src = ctx.createOscillator();
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    const pitch = progress >= 0
      ? 392 * 2 ** (scale[Math.min(9, Math.floor(progress * 10))] / 12)
      : (bubble ? 390 : 235) + Math.random() * 80;
    src.frequency.setValueAtTime(pitch, now);
    src.frequency.exponentialRampToValueAtTime(
      pitch * (bubble ? 2.2 : 0.43),
      now + 0.045,
    );
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(bubble ? 0.07 : 0.09, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    src.connect(gain).connect(this.output!);
    src.start(now);
    src.stop(now + 0.085);
  }

  // Tape letting go: gritty noise that brightens as the sheet lifts.
  peel(amount: number) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || ctx.currentTime < this.nextRub) return;
    const now = ctx.currentTime;
    this.nextRub = now + 0.03;
    const src = ctx.createBufferSource();
    src.buffer = this.noise!;
    src.playbackRate.value = 0.7 + amount * 0.8;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1300 + amount * 2600 + Math.random() * 500;
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.13 + Math.random() * 0.11, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    src.connect(filter).connect(gain).connect(this.output!);
    src.start(now, Math.random() * 0.15, 0.07);
  }

  chime(happy: boolean) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running') return;
    for (const [i, step] of (happy ? [0, 4, 7, 12, 16] : [0, 7, 12]).entries()) {
      const at = ctx.currentTime + i * 0.085;
      for (const [partial, level] of [[1, 0.06], [3.01, 0.012]]) {
        const src = ctx.createOscillator(), gain = ctx.createGain();
        src.frequency.value = 587 * 2 ** (step / 12) * partial;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(level, at + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.75);
        src.connect(gain).connect(this.output!);
        src.start(at);
        src.stop(at + 0.8);
      }
    }
  }
}
