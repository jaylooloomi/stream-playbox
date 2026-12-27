import R from '@dimforge/rapier3d-compat';
import { scoreGrain } from './physics.js';

// Fundamental, contact decay, noise proportion. The order follows the tray.
export const profiles = [
  [4870, 0.006, 0.72],
  [1210, 0.012, 0.31],
  [3140, 0.009, 0.48],
  [2190, 0.012, 0.37],
  [1650, 0.016, 0.25],
  [3950, 0.008, 0.62],
  [990, 0.023, 0.22],
  [2590, 0.012, 0.3],
];
const actions = ['brush', 'pair', 'bowl', 'table'];
export function impulse(ctx, k, action, variant) {
  const [pitch, decay, hiss] = profiles[k];
  const rate = ctx.sampleRate;
  const duration = [0.116, 0.09, 0.36, 0.17][actions.indexOf(action)];
  const buf = ctx.createBuffer(1, Math.ceil(rate * duration), rate);
  const pcm = buf.getChannelData(0);
  let seed = (variant + 2) * 473 + k * 1579 + 7867;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const f = pitch * (0.93 + rand() * 0.14),
    ring = 648 + rand() * 90;
  const bursts = action === 'brush' ? 6 : action === 'pair' ? 2 : 1;
  for (let j = 0; j < bursts; j++) {
    const start = Math.floor(
      rate * j * (action === 'brush' ? 0.012 : 0.018) * (0.84 + rand() * 0.28),
    );
    const hz = f * (1 + rand() * 0.085),
      amp = (0.76 + rand() * 0.24) * (j ? 0.65 : 1);
    for (let i = start; i < pcm.length; i++) {
      const t = (i - start) / rate,
        a = 2 * Math.PI * t;
      const env = Math.exp(-t / (decay * (action === 'brush' ? 0.53 : 0.86)));
      const noise = rand() * 2 - 1;
      const core =
        0.5 * Math.sin(a * hz) +
        0.3 * Math.sin(a * hz * 1.59) +
        0.17 * Math.sin(a * hz * 2.23);
      let y = env * ((1 - hiss) * core + hiss * noise);
      if (action === 'brush')
        y = 0.48 * y + 0.31 * noise * Math.exp(-t / 0.009);
      if (action === 'bowl')
        y +=
          0.14 *
          Math.exp(-t / 0.072) *
          (Math.sin(a * ring) + 0.48 * Math.sin(a * ring * 2.71));
      if (action === 'table')
        y +=
          0.42 *
          Math.exp(-t / 0.022) *
          (Math.sin(a * 218) + 0.34 * Math.sin(a * 417));
      pcm[i] +=
        amp * y * Math.min(1, t * 11000) * Math.min(1, (pcm.length - i) / 100);
    }
  }
  return buf;
}
export function makeSounds(ctx) {
  const output = ctx.createGain(),
    safety = ctx.createWaveShaper();
  safety.curve = Float32Array.from(
    { length: 4097 },
    (_, i) => 0.76 * Math.tanh((i / 2048 - 1) * 1.25),
  );
  output.gain.value = 0.73;
  output.connect(safety).connect(ctx.destination);
  const cache = new Map(),
    last = new Map();
  let nextDrop = 0;
  const latest = new Float64Array(32);
  // AudioBufferSource is one-shot. Reuse its downstream nodes once the
  // buffer has played through, without registering thousands of callbacks.
  const voices = [];
  function channel() {
    for (const voice of voices) {
      if (voice.until > ctx.currentTime) continue;
      voice.gain.gain.cancelScheduledValues(0);
      return voice;
    }
    const gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    gain.connect(pan).connect(output);
    const voice = { gain, pan, until: 0 };
    if (voices.length < 64) voices.push(voice);
    return voice;
  }
  function play(k, action, speed, count, fill, x, delay = 0) {
    const id = k * 4 + actions.indexOf(action);
    const variant =
      ((last.get(id) ?? 0) + 1 + Math.floor(Math.random() * 4)) % 5;
    last.set(id, variant);
    const index = id * 5 + variant;
    if (!cache.has(index)) cache.set(index, impulse(ctx, k, action, variant));
    const source = ctx.createBufferSource();
    const voice = channel();
    const { gain, pan } = voice;
    source.buffer = cache.get(index);
    const power = Math.min(1, Math.sqrt(Math.max(0, speed) / 4));
    const load = Math.min(1, fill / 42);
    source.playbackRate.value =
      (0.88 + 0.16 * Math.random() + power * 0.13) * (1 - 0.09 * load);
    const amount = Math.min(1.55, 1 + 0.19 * Math.log2(count));
    const start = Math.max(ctx.currentTime + delay, latest[id] + 0.004);
    latest[id] = start;
    gain.gain.value = (0.07 + 0.34 * power) * amount * (1 - load * 0.38);
    if (action === 'bowl')
      gain.gain.setTargetAtTime(0, start + 0.026, 0.15 - load * 0.119);
    pan.pan.value = Math.max(-0.8, Math.min(0.8, x * 0.17));
    source.connect(gain);
    voice.until = start + source.buffer.duration / source.playbackRate.value + 0.01;
    source.start(start);
  }
  const queue = new R.EventQueue(true);
  const hits = new Map();
  let current,
    next = 0;
  function prepare(tray, particles) {
    if (current !== tray) {
      current = tray;
      hits.clear();
      for (const p of particles)
        p.body.collider(0).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
    }
    return queue;
  }
  function contacts({ world }, bins) {
    queue.drainCollisionEvents((a, b, started) => {
      if (!started) return;
      const ca = world.getCollider(a),
        cb = world.getCollider(b);
      if (!ca || !cb) return;
      const u = ca.parent(),
        v = cb.parent();
      const body = u?.isDynamic() ? u : v?.isDynamic() ? v : null;
      if (!body) return;
      const other = body === u ? v : u;
      const q = body.translation(),
        k = body.userData;
      const side = q.x < 0 ? 0 : 1;
      const action = other
        ? other.userData == null
          ? 'brush'
          : 'pair'
        : scoreGrain(0, q.x, q.y)
          ? 'bowl'
          : 'table';
      let force = 0;
      world.contactPair(ca, cb, (m) => {
        for (let j = 0; j < m.numContacts(); j++) force += m.contactImpulse(j);
      });
      const speed = force / body.mass();
      if (
        speed < (other?.userData == null && other?.isKinematic() ? 0.065 : 0.33)
      )
        return;
      const key = k * 8 + 2 * actions.indexOf(action) + side;
      const hit = hits.get(key) ?? {
        k,
        action,
        speed: 0,
        count: 0,
        side,
        x: q.x,
        y: q.y,
      };
      hit.speed = Math.max(speed, hit.speed);
      hit.count++;
      hits.set(key, hit);
    });
    if (ctx.currentTime < next || !hits.size) return;
    next = ctx.currentTime + 0.029;
    let count = 0;
    for (const hit of hits.values()) {
      const { k, action, speed, side, x } = hit;
      const fill = scoreGrain(0, x, hit.y) ? bins()[side] : 0;
      const n = Math.min(action === 'bowl' ? 7 : 3, hit.count);
      for (let j = 0; j < n && count < 10; j++, count++) {
        const delay =
          action === 'bowl'
            ? Math.max(0, Math.min(0.19, nextDrop - ctx.currentTime))
            : j * (0.012 + 0.011 * Math.random());
        if (action === 'bowl')
          nextDrop = ctx.currentTime + delay + 0.021 + Math.random() * 0.024;
        play(k, action, speed / (1 + j * 0.23), hit.count, fill, x, delay);
      }
    }
    hits.clear();
  }
  return {
    prepare,
    contacts,
    play,
    cue(kind, level, k, x, watch) {
      if (kind === 'bowl') return;
      if (kind === 'hold' || kind === 'slip') {
        play(
          k,
          kind === 'hold' ? 'brush' : 'pair',
          kind === 'hold' ? 0.6 : 1,
          1,
          0,
          x,
        );
        if (kind === 'slip') play(k, 'brush', 0.22, 1, 0, x, 0.063);
        return;
      }
      if (!watch) feedback(ctx, output, kind, level);
    },
    mute(on) {
      output.gain.setTargetAtTime(on ? 0 : 0.73, ctx.currentTime, 0.008);
    },
  };
}
export function feedback(ctx, output, kind, level) {
  const tones = {
    tick: [860 + level * 90],
    hold: [820, 1090],
    served: [784, 988, 1175],
    slip: [690, 420],
    crush: [185, 135, 100],
    bowl: [410, 610, 790],
    break: [440, 330],
    right: [523, 659, 784, 880, 1047, 1319].slice(
      Math.min(5, level - 1),
      Math.min(6, level),
    ),
  };
  const notes = tones[kind] || [];
  notes.forEach((hz, i) => {
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    const start = ctx.currentTime + i * (kind === 'crush' ? 0.024 : 0.06);
    osc.type =
      kind === 'crush' ? 'sawtooth' : kind === 'hold' || kind === 'tick' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(hz, start);
    if (kind === 'slip')
      osc.frequency.exponentialRampToValueAtTime(hz * 0.55, start + 0.12);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(
      kind === 'break' || kind === 'tick' ? 0.065 : 0.135,
      start + 0.006,
    );
    env.gain.exponentialRampToValueAtTime(
      0.0001,
      start + (kind === 'crush' || kind === 'tick' ? 0.05 : 0.25),
    );
    osc.connect(env).connect(output);
    osc.start(start);
    osc.stop(start + 0.27);
  });
}
