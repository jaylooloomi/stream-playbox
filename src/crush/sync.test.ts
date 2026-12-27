import { expect, it } from 'vitest';
import { releaseTime } from './sync';

it('keeps release layers together on the audio clock', () => {
  const stamp = { performanceTime: 1000, contextTime: 1 };
  const t = releaseTime(1000, 1000 / 60, 1.047, stamp);
  expect(t).toBeCloseTo(1.060667, 5);
  for (const latency of [33.3, 50, 66.7, 83.3, 100]) {
    expect(Math.abs(t * 1000 + 6 - 1000 - latency)).toBeLessThan(40);
  }
  expect(releaseTime(1000, 8, 1.047, stamp)).toBe(1.047);
  expect(releaseTime(1000, 200, 1.001, stamp)).toBeCloseTo(1.021);
  expect(releaseTime(1000, 16, 1.08, stamp)).toBe(1.08);
  expect(releaseTime(1000, 16, 1, {})).toBe(1);
});
