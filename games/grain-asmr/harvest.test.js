import { it, expect, beforeAll, vi } from 'vitest';
import { initPhysics, makeTray, stepTray } from './physics.js';
import R from '@dimforge/rapier3d-compat';
import { makeSounds, impulse, profiles } from './sounds.js';
import { lastPick, approach } from './finale.js';
beforeAll(initPhysics);
function context() {
  const starts = [];
  function node() {
    return {
      connect(n) {
        return n;
      },
      gain: { setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
      pan: {},
      playbackRate: {},
      start(t) {
        starts.push({ buf: this.buffer, t, rate: this.playbackRate.value });
      },
    };
  }
  return {
    sampleRate: 48000,
    currentTime: 0,
    starts,
    createGain: node,
    createWaveShaper: node,
    createBufferSource: node,
    createStereoPanner: node,
    createBuffer(_, n) {
      const x = new Float32Array(n);
      return { duration: n / 48000, getChannelData: () => x };
    },
  };
}
it('keeps the full world solver trajectory and collision events', () => {
  function run(step) {
    const tray = makeTray(), events = new R.EventQueue(true);
    try {
      const grains = [0, 1].map((k) =>
        tray.add(k, [0.12, 0.06, 0.05], [0, 0, 0.32 + k * 0.25], k));
      for (const b of grains)
        b.collider(0).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
      const contacts = [], poses = [];
      for (let i = 0; i < 160; i++) {
        step(tray, events);
        events.drainCollisionEvents((a,b,on) => contacts.push([i,a,b,on]));
        poses.push(grains.map(b => [b.translation(),b.rotation()]));
      }
      expect(contacts.length).toBeGreaterThan(0);
      return { contacts, poses };
    } finally {
      events.free();
      tray.world.free();
    }
  }
  expect(run(stepTray)).toEqual(run((tray, events) => tray.world.step(events)));
});
it('gives every ingredient and contact five distinct dry recordings', () => {
  const c = context(),
    seen = new Set();
  for (const k of profiles.keys())
    for (const a of ['table', 'brush', 'pair', 'bowl'])
      for (let i = 0; i < 5; i++) {
        const data = impulse(c, k, a, i).getChannelData(0);
        expect(data.every(Number.isFinite)).toBe(true);
        const sig = data.slice(1, 24).join(',');
        expect(seen.has(sig)).toBe(false);
        seen.add(sig);
      }
  expect(seen.size).toBe(160);
});
it('orders even a delayed pour without back-to-back identical source buffers', () => {
  const c = context(),
    s = makeSounds(c);
  try {
    for (let i = 0; i < 100; i++)
      s.play(1, 'bowl', 2, 4, 8, 1, i % 2 ? 0.08 : 0);
    for (let i = 1; i < c.starts.length; i++) {
      expect(c.starts[i].buf).not.toBe(c.starts[i - 1].buf);
      expect(c.starts[i].t).toBeGreaterThan(c.starts[i - 1].t);
    }
  } finally {
    s.prepare({}, []).free();
  }
});
it('damps and detunes an already full bowl, increases brightness with impact', () => {
  const c = context(),
    s = makeSounds(c);
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
  try {
    for (const [v, n] of [
      [1, 0],
      [1, 41],
      [4, 0],
    ])
      s.play(0, 'bowl', v, 1, n, -2);
    const [empty, full, loud] = c.starts;
    expect(full.rate).toBeLessThan(empty.rate);
    expect(loud.rate).toBeGreaterThan(empty.rate);
  } finally {
    random.mockRestore();
    s.prepare({}, []).free();
  }
});
it('only attempts rescue when the actual grain is in the wrong dish', () => {
  const p = { k: 0, body: { translation: () => ({ x: 2, y: -2 }) } };
  const loose = { k: 1, body: { translation: () => ({ x: 0, y: 1 }) } };
  const f = lastPick(1, [0, 1], [loose, p], () => 0.5);
  expect(f.rescue).toBe(true);
  expect(f.pick).toBe(p);
  expect(lastPick(1, [0, 1], [loose], () => 0.5).rescue).toBe(false);
  expect(
    new Set([0, 1, 2, 3].map((i) => JSON.stringify(approach(i, 1, 0.9, 0))))
      .size,
  ).toBe(4);
});
