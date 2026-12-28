import { describe, expect, it } from 'vitest';
import { beatAt, GOOD, goodAt, HEARTS, PAW, perfectAt, rankOf, Run, speedAt } from './rules';

const foods = [true, false, false, true, false];
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
const DT = 1 / 240;
/** Plays with a fixed timing error in seconds. */
function bot(run: Run, error: number, seconds: number, respectPaws = true) {
  const seen = [];
  for (let t = 0; t < seconds && !run.over; t += DT) {
    seen.push(...run.advance(DT));
    if (run.over) break;
    const loaf = run.current;
    const line = loaf.lines.find((l) => !l.done)!;
    const late = (run.travel - loaf.start - line.at) / speedAt(loaf.index);
    if ((!line.paw || !respectPaws) && late >= error) {
      const r = run.tap();
      if (r) seen.push(r);
    }
  }
  return seen;
}

describe('slicing challenge rules', () => {
  it('lets a precise player run for minutes without losing a heart', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const run = new Run(foods, seeded(seed));
      const seen = bot(run, 0, 180);
      expect(run.over).toBe(false);
      expect(run.hearts).toBe(HEARTS);
      expect(new Set(seen.map((r) => r.grade))).toEqual(
        new Set(['perfect', 'dodge']),
      );
      expect(seen.some((r) => r.flawless)).toBe(true);
    }
  });
  it('grades a slightly late cut as good, without a flawless bonus', () => {
    const run = new Run(foods, seeded(4));
    const seen = bot(run, 0.1, 20);
    expect(run.hearts).toBe(HEARTS);
    expect(seen.filter((r) => r.grade === 'good').length).toBeGreaterThan(5);
    expect(seen.some((r) => r.flawless)).toBe(false);
  });
  it('ends after three lines slip past', () => {
    const run = new Run(foods, seeded(2));
    const seen = [];
    for (let i = 0; i < 6000; i++) seen.push(...run.advance(DT));
    expect(run.over).toBe(true);
    expect(seen.map((r) => r.grade)).toEqual(['missed', 'missed', 'missed']);
    expect(run.score).toBe(0);
  });
  it('costs a heart to hit a paw and rewards leaving it alone', () => {
    const run = new Run(foods, seeded(3));
    const seen = bot(run, 0, 60, false);
    expect(seen.filter((r) => r.grade === 'paw')).toHaveLength(3);
    expect(run.over).toBe(true);
  });
  it('does not punish a chop at the empty belt', () => {
    const run = new Run(foods, seeded(5));
    expect(run.tap()).toBeNull();
    expect(run.hearts).toBe(HEARTS);
  });
  it('makes mashing a losing strategy', () => {
    const run = new Run(foods, seeded(6));
    for (let i = 0; i < 240 * 20 && !run.over; i++) {
      run.advance(DT);
      if (i % 24 === 0) run.tap();
    }
    expect(run.over).toBe(true);
  });
  it('gives a lost heart back after a flawless loaf, up to three', () => {
    const run = new Run(foods, seeded(7));
    while (run.travel < run.current.start + 0.02) run.advance(DT);
    expect(run.tap()?.grade).toBe('early');
    expect(run.hearts).toBe(2);
    expect(bot(run, 0, 40).filter((r) => r.healed)).toHaveLength(1);
    expect(run.hearts).toBe(HEARTS);
  });
  it('speeds up but always leaves time to tell a paw from the next line', () => {
    expect(speedAt(50)).toBeGreaterThan(speedAt(0));
    for (let i = 0; i < 100; i++) {
      expect(beatAt(i)).toBeGreaterThan(GOOD + PAW);
    }
  });
  it('keeps upcoming loaves in order and apart', () => {
    const run = new Run(foods, seeded(8));
    bot(run, 0, 60);
    for (let i = 1; i < run.loaves.length; i++) {
      const [a, b] = [run.loaves[i - 1], run.loaves[i]];
      expect(b.start).toBeGreaterThan(a.start + a.length);
      expect(b.food).not.toBe(a.food);
    }
  });
  it('asks for tighter timing later on, within human reach', () => {
    expect(goodAt(0)).toBe(GOOD);
    expect(goodAt(30)).toBeLessThan(GOOD);
    expect(goodAt(999)).toBe(0.06);
    expect(perfectAt(999)).toBeGreaterThan(1 / 60);
  });
  it('ranks scores', () => {
    expect([0, 1500, 8000, 30000, 99999].map(rankOf)).toEqual([0, 1, 2, 3, 4]);
  });
});
