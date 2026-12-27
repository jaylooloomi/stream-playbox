import { it, expect } from 'vitest';
import { letters } from './letters';
import { quiz, nextSeed, closeGuess } from './quiz';
import { detail, shot } from './director';
import { handwriting, choreograph } from './path';

it('keeps a matching prefix and at least twenty intervening answers across sets and wraps', () => {
  for (let seed of [452, 65531, 0xfffffffe, 1989903]) {
    const last = new Map<string, number>();
    let index = 0;
    for (let i = 0; i < 40; i++, seed = nextSeed(seed)) {
      const set = quiz(seed);
      expect(new Set(set.map((q) => q.name)).size).toBe(6);
      for (const { name, choices } of set) {
        expect(index - (last.get(name) ?? -100) - 1).toBeGreaterThanOrEqual(20);
        last.set(name, index++);
        const prefix = (n: string) => JSON.stringify(letters[n].slice(0, 2));
        expect(choices.some((n) => closeGuess(name, n) && prefix(n) === prefix(name))).toBe(true);
        expect(new Set(choices).size).toBe(6);
        expect(choices).toContain(name);
      }
    }
    expect(last.size).toBe(32);
  }
});
it('directs a real stroke in each new glyph and preserves stroke counts', () => {
  const names = '奏半星林村江河明時和秋打拍休住兄只字安王玉';
  const counts = [9, 5, 9, 8, 7, 6, 8, 8, 10, 8, 9, 5, 8, 6, 7, 5, 5, 6, 6, 4, 5];
  Array.from(names).forEach((name, i) => {
    const strokes = handwriting(letters[name]);
    expect(strokes.length).toBe(counts[i]);
    const point = shot(name, strokes, choreograph(strokes), 2).point;
    expect(strokes[detail[name]]).toContain(point);
  });
});
