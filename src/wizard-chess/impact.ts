import type { Sample } from './samples';
// Swing filter (start/end Hz), contact resonance, decay, secondary hit delay.
const voices: Record<Sample, [number, number, number, number, number]> = {
  wk: [480, 3200, 2280, 0.52, 0],
  bk: [350, 92, 181, 0.55, 0.16],
  wq: [900, 5200, 3460, 0.44, 0.14],
  bq: [3800, 560, 2670, 0.19, 0.112],
  wb: [340, 1950, 1240, 0.72, 0.18],
  bb: [6200, 820, 88, 0.7, 0.075],
  wn: [3400, 305, 1880, 0.34, 0],
  bn: [96, 750, 282, 0.34, 0.094],
  wr: [720, 65, 69, 0.61, 0.15],
  br: [310, 93, 54, 0.34, 0.063],
  wp: [1350, 5900, 3710, 0.16, 0],
  bp: [1930, 240, 972, 0.22, 0.19],
};
// Non-musical Web Audio effects. Audio is only initialized during a user gesture.
let audio: AudioContext | undefined;
let enabled = true;
export function unlockEffects() {
  if (!enabled || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
  } catch {
    enabled = false;
  }
}
export function soundEnabled() {
  return enabled;
}
export function toggleSound() {
  enabled = !enabled;
  if (enabled) unlockEffects();
}

export function impactSound(
  force: number,
  white: boolean,
  key: Sample,
  windup = false,
) {
  const ctx = audio;
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  function burst(
    delay: number,
    seconds: number,
    frequency: number,
    volume: number,
    end = frequency,
  ) {
    if (!ctx) return;
    const t = now + delay;
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(seconds * ctx.sampleRate),
      ctx.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++)
      samples[i] =
        (Math.random() * 2 - 1) * Math.exp((-5 * i) / samples.length);
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + seconds * 0.65);
    filter.Q.value = 0.66;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t);
  }
  const [from, to, hz, tail, echo] = voices[key];
  if (windup) {
    burst(0, 0.24, from, 0.24, to);
    if (key === 'bn' || key === 'bq') burst(0.086, 0.19, to, 0.18, from);
    return;
  }
  if (echo) burst(echo, tail, hz * 1.6, 0.32, hz * 0.6);
  if (key === 'bb' || key === 'bk')
    for (let i = 0; i < 7; i++) burst(i * 0.043, 0.093, 4400 - i * 390, 0.16);
  const ring = ctx.createOscillator(),
    decay = ctx.createGain();
  ring.frequency.setValueAtTime(hz, now);
  ring.frequency.exponentialRampToValueAtTime(
    hz * (hz > 900 ? 0.97 : 0.44),
    now + tail,
  );
  decay.gain.setValueAtTime(hz > 900 ? 0.045 : 0.18, now);
  decay.gain.exponentialRampToValueAtTime(0.0001, now + tail);
  ring.connect(decay).connect(ctx.destination);
  ring.start(now);
  ring.stop(now + tail);
  const thump = ctx.createOscillator(),
    envelope = ctx.createGain();
  thump.frequency.setValueAtTime(148 / force, now);
  thump.frequency.exponentialRampToValueAtTime(37, now + 0.13);
  envelope.gain.setValueAtTime(0.18 * force, now);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);
  thump.connect(envelope).connect(ctx.destination);
  thump.start(now);
  thump.stop(now + 0.3);
  burst(0, 0.125, white ? 2400 : 1700, 0.38);
  burst(0.032, 0.37, 480, 0.5);
  for (let i = 0; i < 14; i++)
    burst(
      0.09 + Math.random() * 0.64,
      0.05 + Math.random() * 0.09,
      850 + Math.random() * 3200,
      0.1,
    );
}
