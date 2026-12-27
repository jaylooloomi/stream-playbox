import { it, expect } from 'vitest';
import { letters } from './letters';
import { quiz, nextSeed, closeGuess } from './quiz';
import { detail, shot } from './director';
import { handwriting, animate } from './path';
import { Sand } from './sand';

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
    const point = shot(name, strokes, animate(strokes), 2).point;
    expect(strokes[detail[name]]).toContain(point);
  });
});
it('splits on an old ridge, sticks then sheds a clump without creating sugar', () => {
  const sand = new Sand();
  const stroke = Array.from({ length: 80 }, (_, i) => ({ x: 60 + i, y: 120, r: 8 }));
  sand.prepare([stroke]);
  const bank = sand.bank;
  const initial = sand.load;
  const sum = () => bank.cells.reduce((a, b) => a + b, 0) / 100;
  sand.height[120 * 500 + 66] = 7;
  const start = bank.cells.slice();
  const drag = (i: number) => sand.drag(stroke[i], stroke[i - 1]);
  drag(1);
  expect(bank.cells).not.toEqual(start);
  const edge = 110 * 500;
  expect(sand.height[edge + 61]).toBe(0);
  for (let i = 2; i <= 15; i++) drag(i);
  expect(sand.height.slice(edge + 69, edge + 74).some((v) => v > 0)).toBe(true);
  const cut = bank.cells.slice();
  for (let i = 16; i < 80; i++) drag(i);
  expect(bank.cells).not.toEqual(cut);
  expect(Math.min(...bank.cells)).toBeGreaterThanOrEqual(0);
  expect(sum()).toBeCloseTo(bank.volume, 9);
  expect(sum() * sand.bankRadius ** 3 + sand.height.reduce((a, b) => a + b, 0)).toBeCloseTo(initial + 7, 2);
});
