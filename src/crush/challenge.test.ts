import { it, expect } from 'vitest';
import { timing, targetFor, verdict } from './challenge';
import { recipes } from './props';
import { stroke } from './motion';
it('keeps the target band reachable before rupture across materials', () => {
  for (const [, kind] of recipes)
    for (const seed of [0, 0.2, 0.5, 0.999]) {
      const { contact, critical } = timing(2.2, kind, seed);
      const target = targetFor(seed);
      const time = contact + ((critical - contact) * (target + 5)) / 100;
      const frame = stroke(time, 2.2, kind, seed);
      expect(frame.broken).toBe(false);
      expect(frame.compression).toBeGreaterThan(0);
    }
});
it('accepts both inclusive bounds and distinguishes overrun from a late stop', () => {
  expect(verdict(75, 80)).toContain('命中');
  expect(verdict(85, 80)).toContain('命中');
  expect(verdict(80, 80)).toContain('完美');
  expect(verdict(74, 80)).toContain('太早');
  expect(verdict(86, 80)).toContain('太晚');
  expect(verdict(100, 80)).toContain('超過');
});
