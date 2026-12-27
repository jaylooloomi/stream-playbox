import { expect, it } from 'vitest';
import { nailWidth } from './design';
import { lookHash, nailDesign, readLook } from './look';

it('bounds editable case links and rejects corrupt or misplaced layers', () => {
  const recipe = readLook('#look=20310-p')!;
  const sticker = { k: 23, x: 254, y: 682, r: 76, a: 0.125 };
  const hash = lookHash({ ...recipe, layers: Array(80).fill(sticker) });
  expect(readLook(hash)?.layers).toHaveLength(80);
  expect(readLook(hash.replace('20310', '21310'))).toBeUndefined();
  for (const bad of [
    { k: 24 },
    { r: 191 },
    { x: -1 },
    { y: NaN },
    { a: Infinity },
  ])
    expect(
      readLook(lookHash({ ...recipe, layers: [{ ...sticker, ...bad }] })),
    ).toBeUndefined();
  for (const suffix of [
    '~',
    '#',
    '~!',
    '~abc',
    '~'.repeat(2),
    '~' + 'A'.repeat(2000),
  ])
    expect(readLook(lookHash(recipe) + suffix)).toBeUndefined();
});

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
