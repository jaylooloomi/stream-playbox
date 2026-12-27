import { expect, it } from 'vitest';
import { nailWidth } from './design';
import { lookHash, nailDesign, readLook } from './look';

it('preserves legacy nails and keeps seeded pearl borders on the nail', () => {
  const legacy = readLook('#look=22311-p')!;
  expect(nailDesign(legacy)).toMatchObject({
    reverse: false,
    depth: 345,
    charm: { x: 310, y: 596 },
    pearls: [
      { x: 162, y: 825 },
      { x: 231, y: 870 },
      { x: 300, y: 885 },
      { x: 369, y: 870 },
      { x: 438, y: 825 },
    ],
  });
  const variants = new Set<string>();
  for (let seed = 0; seed < 600; seed++) {
    const look = { ...legacy, seed, version: 3 as const };
    const plan = nailDesign(look);
    expect(nailDesign(readLook(lookHash(look))!)).toEqual(plan);
    variants.add([plan.reverse, seed % 3].join());
    for (const [i, p] of plan.pearls.entries()) {
      for (const q of plan.pearls.slice(0, i))
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(64);
      const halfWidth = Math.min(nailWidth(p.y - 32), nailWidth(p.y + 32));
      expect(Math.abs(p.x - 300) + 32).toBeLessThan(halfWidth);
    }
  }
  expect(variants.size).toBe(6);
});
