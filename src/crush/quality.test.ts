import { expect, it } from 'vitest';
import { Governor, modest } from './quality';
it('steps down for sustained slow frames only', () => {
  const g = new Governor();
  for (let i = 0; i < 3000; i++) g.sample(i % 40 ? 16.7 : 200);
  expect(g.level).toBe(0);
  for (let i = 0; i < 150; i++) g.sample(33);
  expect(g.level).toBe(1);
  for (let i = 0; i < 900; i++) g.sample(33);
  expect(g.level).toBe(2);
});
it('recognises modest GPUs', () => {
  expect(
    modest('ANGLE (NVIDIA, NVIDIA GeForce GT 710 (0x0000128B) Direct3D11)'),
  ).toBe(true);
  expect(modest('ANGLE (Intel, Intel(R) UHD Graphics 620)')).toBe(true);
  expect(modest('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)')).toBe(false);
  expect(modest('ANGLE (NVIDIA, NVIDIA GeForce GTX 1060)')).toBe(false);
  expect(modest('Apple GPU')).toBe(false);
});
