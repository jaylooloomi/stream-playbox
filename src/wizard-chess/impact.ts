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

export function impactSound(force: number, white: boolean) {
  const ctx = audio;
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  function burst(
    delay: number,
    seconds: number,
    frequency: number,
    volume: number,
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
    filter.frequency.value = frequency;
    filter.Q.value = 0.66;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t);
  }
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
