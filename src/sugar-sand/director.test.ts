import { expect, it, vi } from 'vitest';
import { lens, pickup, shot } from './director';
import { letters } from './letters';
import { handwriting, animate, sampleKnots } from './path';
import { closeGuess, quizFrame, quiz } from './quiz';
import { Sand } from './sand';
import { GuessRun } from './result';

it('arrives empty before taking the single bank to the first stroke', () => {
  const tip = { x: 93, y: 74, r: 1 };
  const stock = pickup(1, tip);
  expect(stock.gap).toBeGreaterThan(90);
  expect(pickup(0.55, tip)).toEqual({ ...stock, gap: 0 });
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
    sand.sweep(200);
    expect(sand.spill.count).toBe(0);
    expect(mass()).toBeCloseTo(initial, 1);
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

it('keeps the last stretch in motion without moving the scoring mark', () => {
  for (let i = 0; i < 30; i++) {
    const { name, knots } = quiz(452 + Math.floor(i / 6))[i % 6];
    const strokes = sampleKnots(knots);
    const path = animate(strokes);
    const plan = shot(name, strokes, path, i);
    const moments = [plan.key, ...plan.beats.map((b) => b.at), 1].sort((a, b) => a - b);
    expect(plan.point).toBe(path[Math.round(plan.key * path.length)]);
    for (const beat of plan.beats) {
      expect(beat.focus.lift).toBeUndefined();
      expect(lens(plan, beat.at, 0, 0, 0).zoom).toBeGreaterThan(1.35);
    }
    for (let j = 1; j < moments.length; j++)
      expect((moments[j] - moments[j - 1]) * (12 - plan.lead)).toBeLessThan(3);
    expect(lens(plan, 1, 0, 1, 0).zoom).toBe(1);
  }
});

it('matches a dense scan cell for cell through bank cuts, falls and clearing', () => {
  const strokes = handwriting(letters.福, () => 0.5);
  const random = vi.spyOn(Math, 'random');
  function simulate(dense: boolean) {
    let seed = 931;
    random.mockImplementation(() => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    const sand = new Sand();
    sand.rolling = true;
    sand.prepare(strokes);
    if (dense) sand.occupied = undefined;
    const frames: Float32Array[] = [];
    let step = 0;
    for (const stroke of strokes)
      for (let i = 1; i < stroke.length; i++) {
        sand.drag(stroke[i], stroke[i - 1]);
        if (++step % 18) continue;
        sand.spill.step(sand.height, 0.06, sand.occupied);
        sand.relax();
        if (step % 90 === 0) frames.push(sand.height.slice());
      }
    sand.sweep(240);
    expect(sand.occupied).toBeUndefined();
    frames.push(sand.height);
    return frames;
  }
  try {
    const sparse = simulate(false);
    simulate(true).forEach((frame, i) => expect(frame.every((z, j) => z === sparse[i][j])).toBe(true));
  } finally {
    random.mockRestore();
  }
});
