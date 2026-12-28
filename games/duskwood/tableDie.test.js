import { it, expect } from 'vitest';
import { normals, landing, dots, impacts, duration } from './tableDie.js';
it.each([1, 2, 3, 4, 5, 6])('lands with %i pips pointing up', (face) => {
  const top = normals[face - 1];
  expect(top.clone().applyQuaternion(landing(face)).y).toBeCloseTo(1);
  expect(top.dot(normals[6 - face])).toBe(-1);
  expect(new Set(dots[face - 1]).size).toBe(face);
});
it('finishes bouncing before controls unlock', () => {
  expect(impacts.at(-1) * 1000).toBeLessThan(duration);
});
