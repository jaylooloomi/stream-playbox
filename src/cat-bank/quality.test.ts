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
it('climbs back after a temporary slowdown when recovery is on', () => {
  const q = new QualityGovernor(1, 0.6, 60);
  for (let i = 0; i < 400; i++) q.sample(0.02 + 0.03 * q.ratio);
  expect(q.ratio).toBeLessThan(1);
  for (let i = 0; i < 60 * 130; i++) q.sample(1 / 60);
  expect(q.ratio).toBe(1);
});
it('retries less and less often on a device that is really too slow', () => {
  const q = new QualityGovernor(1, 0.6, 60);
  let ups = 0;
  for (let t = 0; t < 3600; ) {
    const before = q.ratio;
    const dt = q.ratio > 0.8 ? 0.04 : 1 / 60;
    q.sample(dt);
    if (q.ratio > before) ups++;
    t += dt;
  }
  expect(ups).toBeLessThanOrEqual(7);
});
