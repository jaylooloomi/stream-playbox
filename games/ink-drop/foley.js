import { contactKind } from './contact.js';

// Procedural transients. Per-side register remains audible in mono.
export function voice(ctx, bus, side, offset = 0) {
  const pan = ctx.createStereoPanner();
  pan.pan.value = side === null ? 0 : side === 0 ? -0.64 : 0.64;
  pan.connect(bus);
  const ratio = side === 1 ? 0.78 : 1;
  const start = ctx.currentTime + offset;
  return (delay, from, to, duration, level, type = 'sine', attack = 0.004) => {
    const t = start + delay,
      osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from * ratio, t);
    osc.frequency.exponentialRampToValueAtTime(to * ratio, t + duration);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(env).connect(pan);
    osc.start(t);
    osc.stop(t + duration);
  };
}

export function impactSound(ctx, bus, event, side) {
  const tone = voice(ctx, bus, side);
  switch (contactKind(event)) {
    case 'light':
      tone(0, 295, 172, 0.087, 0.081, 'triangle');
      tone(0.004, 545, 330, 0.047, 0.031);
      break;
    case 'hard':
      tone(0, 710, 89, 0.062, 0.103, 'triangle');
      tone(0.005, 188, 49, 0.28, 0.29);
      tone(0.032, 117, 54, 0.16, 0.1);
      break;
    case 'single':
      tone(0, 390, 805, 0.24, 0.137, 'sine', 0.016);
      tone(0.006, 780, 1610, 0.18, 0.045);
      break;
    case 'triple':
      tone(0, 174, 62, 0.28, 0.22);
      for (let n = 0; n < 3; n++) {
        const hz = [355, 525, 750][n];
        tone(n * 0.103, hz, hz * 1.18, 0.24, 0.135, 'triangle');
        tone(n * 0.103, hz * 1.98, hz * 2.2, 0.19, 0.046);
      }
      break;
    case 'cancel':
      // Opposing glides meet, followed by a dry paired latch.
      tone(0, 1250, 410, 0.16, 0.115, 'sine', 0.089);
      tone(0, 145, 410, 0.16, 0.18, 'triangle', 0.089);
      tone(0.158, 750, 560, 0.06, 0.116);
      tone(0.206, 560, 480, 0.065, 0.106);
      break;
    case 'rise':
      // One piston per incoming row.
      for (let n = 0; n < Math.min(3, event.rise); n++) {
        tone(n * 0.144, 77, 172, 0.18, 0.181, 'triangle', 0.084);
        tone(n * 0.144, 154, 344, 0.16, 0.092, 'sine', 0.069);
      }
      break;
  }
}
