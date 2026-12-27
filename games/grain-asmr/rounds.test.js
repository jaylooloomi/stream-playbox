import { describe, it, expect } from 'vitest';
import { award, layout, recipes } from './rounds.js';
import { scoreGrain } from './physics.js';

describe('streaks and dishes', () => {
  it('rewards the third and later correct picks, keeping earned bonuses after a miss', () => {
    let run = { chain: 0, bonus: 0 };
    for (const [correct, chain, bonus] of [
      [true, 1, 0],
      [true, 2, 0],
      [true, 3, 1],
      [true, 4, 2],
      [false, 0, 2],
      [true, 1, 2],
    ]) {
      run = award(run, correct);
      expect(run).toEqual({ chain, bonus });
    }
  });
  it('excludes the corners outside the visible dishes', () => {
    expect(scoreGrain(0, -3.8, -3.7)).toBe(0);
    expect(scoreGrain(0, -2.04, -2.14)).toBe(2);
    expect(scoreGrain(0, 2.04, -2.14)).toBe(-1);
  });
});
it('has twenty distinct pair and layout combinations without spawning inside a dish', () => {
  const configurations = new Set();
  for (let i = 0; i < 20; i++) {
    const cells = layout(i + 1);
    configurations.add(JSON.stringify([recipes[i % recipes.length], cells]));
    expect(cells.length).toBeGreaterThan(110);
    expect(cells.every(([x, y]) => Math.abs(x) < 4 && y > 0 && y < 4.12)).toBe(
      true,
    );
  }
  expect(configurations.size).toBe(20);
});
