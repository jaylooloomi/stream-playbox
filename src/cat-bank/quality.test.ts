import { expect, it } from 'vitest';
import { QualityGovernor } from './quality';

const run = (cost: (ratio: number) => number): number => {
  const q = new QualityGovernor(2);
  for (let i = 0; i < 2000; i++) q.sample(cost(q.ratio));
  return q.ratio;
};

it('keeps full quality at 60 fps', () => expect(run(() => 1 / 60)).toBe(2));
it('does not blur a device that is merely capped at 30 fps', () => expect(run(() => 1 / 30)).toBe(2));
it('lowers resolution when the GPU is the bottleneck', () => {
  const r = run((x) => Math.max(1 / 60, 0.011 * x * x));
  expect(r).toBeLessThan(1.7);
  expect(r).toBeGreaterThanOrEqual(0.75);
});
it('also rescues devices slower than 10 fps', () => expect(run((x) => 0.09 * x * x)).toBe(0.75));
it('recovers after a temporary slowdown', () => {
  const q = new QualityGovernor(2);
  for (let i = 0; i < 100; i++) q.sample(0.015 * q.ratio);
  expect(q.ratio).toBeLessThan(2);
  for (let i = 0; i < 9000; i++) q.sample(1 / 60);
  expect(q.ratio).toBe(2);
});
it('sees through vsync: a 30 ms GPU on a 60 Hz screen ends up at 60 fps', () => {
  const vsync = (x: number): number => Math.ceil((0.03 * (x / 2) ** 2) / (1 / 60)) / 60;
  const q = new QualityGovernor(2);
  let changes = 0;
  for (let i = 0; i < 9000; i++) if (q.sample(vsync(q.ratio))) changes++;
  expect(vsync(q.ratio)).toBeCloseTo(1 / 60, 5);
  expect(changes).toBeLessThan(6);
});
it('drops shadows too on ordinary 1x screens', () => {
  const q = new QualityGovernor(1);
  expect(q.low).toBe(false);
  for (let i = 0; i < 100; i++) q.sample(0.04 * q.ratio);
  expect(q.low).toBe(true);
});
it.each([1, 2])('a day-long stream with occasional hiccups gets its sharpness back (%sx)', (max) => {
  const q = new QualityGovernor(max);
  for (let n = 0; n < 8; n++) {
    for (let i = 0; i < 180; i++) q.sample(0.035 * q.ratio / max + 0.01);
    for (let i = 0; i < 72000; i++) q.sample(1 / 60);
  }
  expect(q.ratio).toBe(max);
  expect(q.low).toBe(false);
});
