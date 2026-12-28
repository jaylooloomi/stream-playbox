import { expect, it } from 'vitest';
import { families, synth } from './timbre';
import { recipes } from './props';
it('assigns each recipe and keeps signature voices distinct', () => {
  expect(families).toHaveLength(recipes.length);
  expect(new Set(families).size).toBeGreaterThanOrEqual(8);
  for (const signature of ['melon', 'phone'])
    expect(families.filter((x) => x === signature)).toHaveLength(1);
});
it('renders a bounded voice for every stage of each family', () => {
  for (const family of new Set(families)) {
    const energies = [0, 1, 2].map((stage) => {
      const data = synth(family, stage, () => 0.7);
      expect(data.every((x) => Number.isFinite(x) && Math.abs(x) < 0.7)).toBe(
        true,
      );
      return data.reduce((s, v) => s + v * v, 0);
    });
    expect(Math.min(...energies)).toBeGreaterThan(0);
    expect(new Set(energies).size).toBe(3);
  }
});
