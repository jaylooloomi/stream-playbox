import { expect, it } from 'vitest';
import { lens, pickup, shot } from './director';
import { letters } from './letters';
import { handwriting, animate } from './path';
import { closeGuess, quizFrame } from './quiz';
import { Sand } from './sand';
import { GuessRun } from './result';

it('closes the gap without moving the starting point before contact', () => {
  const tip = { x: 93, y: 74, r: 1 };
  const stock = pickup(1, tip);
  expect(stock.gap).toBeGreaterThan(90);
  expect(pickup(0.55, tip).gap).toBeGreaterThan(0);
  expect(pickup(0.55, tip).gap).toBeLessThan(stock.gap);
  expect(pickup(0, tip)).toEqual({ x: 93, y: 74, gap: 0 });
});

it('all characters transfer a single finite supply and conserve escaped grains', () => {
  const sand = new Sand();
  sand.rolling = true;
  for (const lines of Object.values(letters)) {
    sand.clear();
    const strokes = handwriting(lines, () => 0.5);
    sand.prepare(strokes);
    const initial = sand.load;
    sand.prime(strokes[0][0]);
    for (const stroke of strokes) {
      const before = sand.load;
      for (let i = 1; i < stroke.length; i++) {
        sand.drag(stroke[i], stroke[i - 1]);
        if (i % 10 === 0) sand.spill.step(sand.height, 1 / 30);
      }
      expect(sand.load).toBeLessThan(before);
    }
    expect(sand.load).toBeGreaterThan(0);
    expect(sand.load).toBeLessThan(initial * 0.35);
    const mass = () => sand.height.reduce((a, b) => a + b, 0) + sand.load + sand.spill.count;
    expect(mass()).toBeCloseTo(initial, 1);
    // Sugar already past the rim has left the tray by the time it is swept.
    const onTray = sand.surface().reduce((a, b) => a + b, 0) + sand.spill.count;
    sand.sweep(200);
    expect(sand.spill.count).toBe(0);
    expect(sand.load).toBe(0);
    expect(Math.abs(mass() / onTray - 1)).toBeLessThan(1e-4);
  }
});

it('offers twenty different approaches even for a repeated character', () => {
  const strokes = handwriting(letters.福),
    path = animate(strokes);
  const plans = Array.from({ length: 20 }, (_, i) => shot('福', strokes, path, i));
  expect(new Set(plans.map((p) => [p.lead, p.sweepTime].join())).size).toBe(20);
  for (const p of plans) {
    expect(lens(p, p.key, 0, 0, 0).zoom).toBeGreaterThan(1.8);
    expect(lens(p, 1, 0, 2, 0).zoom).toBe(1);
    expect(quizFrame(14.49, path.length, false, p.sweepTime).sweep).toBe(0);
    expect(quizFrame(15.6, path.length, false, p.sweepTime).sweep).toBe(1);
  }
});

it('distinguishes a similar glyph, an unrelated miss and a gold hit', () => {
  expect(closeGuess('祝', '福')).toBe(true);
  expect(closeGuess('本', '木')).toBe(true);
  for (const name of ['祝', '心', '']) expect(closeGuess('祝', name)).toBe(false);
  const score = new GuessRun();
  expect(score.submit(true, 0.63, true)).toBe(62);
  expect(score.submit(false, 0.5, true)).toBe(0);
});
