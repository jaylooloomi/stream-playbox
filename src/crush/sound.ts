import { releaseTime } from './sync';

let ctx: AudioContext | undefined,
  motor: OscillatorNode,
  level: GainNode,
  bus: GainNode;
const buffers = new Map<string, AudioBuffer>();
const music = document.querySelector<HTMLSelectElement>('#track')!;
const room = document.querySelector<HTMLInputElement>('#room')!;
const volume = document.querySelector<HTMLInputElement>('#volume')!;
const loops = new Map<string, AudioBufferSourceNode>();
let playing = false,
  duckUntil = 0;
const root = import.meta.env.BASE_URL + 'crush-audio/';

const preload = new Map(
  ['glass', 'egg', 'can'].map((id) => [
    id,
    fetch(root + id + '.mp3')
      .then((r) => r.arrayBuffer())
      .catch(() => null),
  ]),
);
const pending = new Set<string>();
export function waiting(id: string) {
  return pending.has(id);
}
export function enable() {
  if (!window.AudioContext) return;
  if (!ctx) {
    const c = (ctx = new AudioContext());
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.connect(c.destination);
    bus = c.createGain();
    bus.connect(limiter);
    motor = c.createOscillator();
    motor.type = 'triangle';
    level = c.createGain();
    level.gain.value = 0;
    motor.connect(level).connect(bus);
    motor.start();
    for (const id of ['glass', 'egg', 'can', 'room', '1', '2', '3', '4', '5']) {
      pending.add(id);
      const data =
        preload.get(id) ??
        fetch(root + id + '.mp3').then((r) => r.arrayBuffer());
      data
        .then((b) => {
          if (!b) throw Error();
          return c.decodeAudioData(b);
        })
        .then((b) => buffers.set(id, b))
        .catch(() => console.warn('Audio unavailable', id))
        .finally(() => pending.delete(id));
    }
  }
  void ctx.resume();
}
const gains = new Map<string, GainNode>();
function loop(id: string, gain: number) {
  if (!ctx) return;
  const buffer = buffers.get(id);
  if (!buffer) return;
  let node = gains.get(id);
  if (!node && gain > 0) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    node = ctx.createGain();
    node.gain.value = 0;
    src.connect(node).connect(bus);
    src.start(0, ctx.currentTime % buffer.duration);
    gains.set(id, node);
    loops.set(id, src);
  }
  if (!node) return;
  node.gain.setTargetAtTime(gain, ctx.currentTime, 0.055);
  if (!gain && node.gain.value < 0.0001) {
    loops.get(id)?.stop();
    loops.delete(id);
    gains.delete(id);
  }
}
export function hum(on: boolean, load: number) {
  if (!ctx) return;
  if (on !== playing) {
    playing = on;
    bus.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.015);
  }
  motor.frequency.setTargetAtTime(54 + load * 34, ctx.currentTime, 0.06);
  level.gain.setTargetAtTime(
    on ? 0.013 + load * 0.024 : 0,
    ctx.currentTime,
    0.04,
  );
  loop('room', on && room.checked ? 0.33 : 0);
  for (let i = 1; i <= 5; i++)
    loop(
      String(i),
      on && music.value === String(i)
        ? Number(volume.value) * (ctx.currentTime < duckUntil ? 0.055 : 0.24)
        : 0,
    );
}
let nextPing = 0;
export function landing(egg: boolean, pan: number) {
  if (!ctx || ctx.currentTime < nextPing) return;
  const now = ctx.currentTime;
  nextPing = now + 0.065 + 0.06 * Math.random();
  impact(egg ? 1500 : 4200, 0.024, 0.065, pan);
  if (egg) return;
  const tone = ctx.createOscillator(),
    amp = ctx.createGain(),
    pos = ctx.createStereoPanner();
  tone.frequency.value = 2450 + Math.random() * 1550;
  pos.pan.value = pan;
  amp.gain.setValueAtTime(0.013, now);
  amp.gain.exponentialRampToValueAtTime(0.00001, now + 0.145);
  tone.connect(amp).connect(pos).connect(bus);
  tone.start();
  tone.stop(now + 0.15);
}
export function alignRelease(frame: number, interval: number) {
  if (!ctx?.getOutputTimestamp) return 0;
  return releaseTime(
    frame,
    interval,
    ctx.currentTime,
    ctx.getOutputTimestamp(),
  );
}

export function foley(id: string, pan = 0, rate = 1, when = 0) {
  if (!ctx) return false;
  const b = buffers.get(id);
  if (!b) return false;
  const src = ctx.createBufferSource(),
    p = ctx.createStereoPanner();
  src.buffer = b;
  src.playbackRate.value = rate * (0.97 + 0.06 * Math.random());
  p.pan.value = Math.max(-1, Math.min(1, pan));
  src.connect(p).connect(bus);
  src.start(when);
  duckUntil = ctx.currentTime + 0.85;
  return true;
}
export function impact(
  hz: number,
  duration: number,
  volume: number,
  pan = 0,
  when = 0,
) {
  if (!ctx) return;
  const src = ctx.createBufferSource(),
    buf = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate,
    );
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() - 0.5) * Math.exp((-5 * i) / data.length);
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.frequency.value = hz;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  const stereo = ctx.createStereoPanner();
  stereo.pan.value = Math.max(-1, Math.min(1, pan));
  src.connect(filter).connect(gain).connect(stereo).connect(bus);
  src.start(when);
}

import { families, rate, synth } from './timbre';
const voices = new Map<string, AudioBuffer>();
const baked = new Map<string, Float32Array>();
export function cacheVoice(key: string, wave: Float32Array) {
  if (!voices.has(key)) baked.set(key, wave);
}
let spatial: StereoPannerNode | undefined;
export function prepareVoice(id: number) {
  if (!ctx) return;
  const family = families[id] ?? 'steel';
  for (let i = 0; i < 3; i++) {
    const key = family + i;
    if (voices.has(key)) continue;
    const data = baked.get(key) ?? synth(family, i);
    baked.delete(key);
    const b = ctx.createBuffer(1, data.length, rate);
    b.getChannelData(0).set(data);
    voices.set(key, b);
  }
}
export function materialSound(
  id: number,
  stage: number,
  load: number,
  count: number,
  pan: number,
  when = 0,
) {
  if (!ctx) return;
  const family = families[id] ?? 'steel';
  const b = voices.get(family + stage);
  if (!b) return;
  const src = ctx.createBufferSource(),
    gain = ctx.createGain(),
    pos = ctx.createStereoPanner();
  src.buffer = b;
  src.playbackRate.value =
    (0.89 + Math.random() * 0.19 + load * 0.08) * (1 + (id % 5) * 0.021);
  gain.gain.value =
    ([0.21, 0.29, 0.63][stage] + load * 0.1 + Math.min(0.12, count / 4800)) *
    (family === 'glass' || family === 'egg' || family === 'can' ? 0.46 : 1);
  pos.pan.value = Math.max(-1, Math.min(1, pan));
  spatial = pos;
  src.connect(gain).connect(pos).connect(bus);
  src.start(when);
  if (stage === 2) duckUntil = ctx.currentTime + 1;
}
export function flySound(balance: number) {
  if (ctx && spatial)
    spatial.pan.setTargetAtTime(
      Math.max(-1, Math.min(1, balance)),
      ctx.currentTime,
      0.04,
    );
}

// Two rising notes confirm a banked stop. A closer call lands higher.
export function chime(quality: number) {
  if (!ctx) return;
  for (const [i, step] of [1, 1.5].entries()) {
    const tone = ctx.createOscillator(),
      amp = ctx.createGain(),
      at = ctx.currentTime + i * 0.075;
    tone.type = 'triangle';
    tone.frequency.value = (430 + 340 * quality) * step;
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(0.13, at + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.34);
    tone.connect(amp).connect(bus);
    tone.start(at);
    tone.stop(at + 0.36);
  }
}
