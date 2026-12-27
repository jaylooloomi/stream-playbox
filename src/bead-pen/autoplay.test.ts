import { describe, expect, it } from 'vitest';
import { autoplay } from './autoplay';
import { greetings } from './art';

describe('ambient writing', () => {
  it('interleaves types across group boundaries and cycles through all greetings', () => {
    let seed = 42;
    for (const random of [
      () => 0,
      () => 0.99999,
      () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32,
    ]) {
      const next = autoplay(random);
      let previous = 'number';
      const all: string[] = [];
      for (let i = 0; i < 100; i++) {
        const run = Array.from({ length: 37 }, () => next());
        expect(new Set(run).size).toBe(37);
        expect(run.filter((x) => typeof x === 'number')).toHaveLength(16);
        expect(
          run.filter((x) => /^\d+$/.test(String(x)) && typeof x === 'string'),
        ).toHaveLength(10);
        for (const item of run) {
          const type =
            typeof item === 'number'
              ? 'shape'
              : /^\d+$/.test(item)
                ? 'number'
                : 'text';
          if (previous === type) throw Error('Adjacent ' + type);
          previous = type;
          if (typeof item === 'string' && greetings.includes(item))
            all.push(item);
        }
      }
      expect(all).toHaveLength(300);
      expect(new Set(all.slice(0, 9))).toEqual(new Set(greetings));
    }
  });
});
