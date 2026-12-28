import { expect, it } from 'vitest';
import { nailWidth } from './design';
import { compactCaseHash, lookHash, nailDesign, readLook } from './look';

it('round trips all 20 ribbon gradients without changing legacy nail recipes', () => {
  for (let pack = 0; pack < 4; pack++) {
    for (let palette = 0; palette < 5; palette++) {
      const hash = '#look=42' + palette + pack + '3-p';
      expect(lookHash(readLook(hash)!)).toBe(hash);
    }
  }
  for (const version of [1, 2, 3])
    expect(readLook('#look=' + version + '2323-p')).toBeUndefined();
});

it('limits wallpaper recipes to film and preserves the exact look on share', () => {
  expect(readLook('#look=32330-p')).toBeUndefined();
  expect(readLook('#look=21330-p')).toBeUndefined();
  for (let pack = 0; pack < 4; pack++) {
    for (let style = 0; style < 3; style++) {
      for (let palette = 0; palette < 5; palette++) {
        const hash = '#look=51' + palette + pack + style + '-p';
        expect(lookHash(readLook(hash)!)).toBe(hash);
      }
    }
  }
  expect(readLook('#look=50310-p')).toBeUndefined();
  expect(readLook('#look=52310-p')).toBeUndefined();
  expect(readLook('#look=21310-p')?.version).toBe(2);
});

it('fits a 13-piece case into 200 characters without drifting on repeated shares', () => {
  const recipe = readLook('#look=20310-p')!;
  const layers = Array.from({ length: 13 }, (_, i) => ({
    k: (i * 7) % 32,
    x: 600 - i * 42.87,
    y: i * 99.997,
    r: 190 - i * 12.37,
    a: i * 0.713 - 3,
  }));
  const look = { ...recipe, seed: 0xffffffff, layers };
  const hash = compactCaseHash(look)!;
  const zigzag = compactCaseHash({ ...look, style: 3, layers: layers.slice(0, 8) })!;
  const edited = readLook(zigzag)!;
  expect(edited.style).toBe(3);
  expect(edited.layers?.map(d => d.k)).toEqual(layers.slice(0, 8).map(d => d.k));
  expect(compactCaseHash(edited)).toBe(zigzag);
  const base =
    'https://jaylooloomi.github.io/vtuber-playbox/games/peach-studio/';
  expect((base + hash).length).toBeLessThanOrEqual(200);
  expect(readLook(hash.slice(0, -9))).toBeUndefined();
  expect(readLook(hash.slice(0, -1))).toBeUndefined();
  const result = readLook(hash)!;
  expect(compactCaseHash(result)).toBe(hash);
  expect(result.seed).toBe(look.seed);
  for (const [i, d] of result.layers!.entries()) {
    const src = layers[i];
    expect(d.k).toBe(src.k);
    expect(Math.hypot(d.x - src.x, d.y - src.y)).toBeLessThan(0.055);
    expect(Math.abs(d.r - src.r)).toBeLessThan(0.101);
    expect(Math.abs(Math.sin((d.a - src.a) / 2)) * 2).toBeLessThan(0.00077);
  }
});

it('bounds editable case links and rejects corrupt or misplaced layers', () => {
  const recipe = readLook('#look=20310-p')!;
  const sticker = { k: 23, x: 254, y: 682, r: 76, a: 0.125 };
  const hash = lookHash({ ...recipe, layers: Array(80).fill(sticker) });
  expect(readLook(hash)?.layers).toHaveLength(80);
  expect(readLook(hash.replace('20310', '21310'))).toBeUndefined();
  for (const bad of [
    { k: 32 },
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

it('round trips film wallpaper overrides without changing the seed or style', () => {
  for (const version of [1, 2, 5]) {
    const base = '#look=' + version + '1310-p';
    expect(lookHash(readLook(base)!)).toBe(base);
    for (const paper of [0, 1, 2, 3]) {
      const hash = base + '.w' + paper;
      expect(readLook(hash)).toEqual({ ...readLook(base), paper });
      expect(lookHash(readLook(hash)!)).toBe(hash);
    }
  }
  for (const code of ['51310-p.w4', '20310-p.w1', '42310-p.w0', '51310-p.w2.w1'])
    expect(readLook('#look=' + code)).toBeUndefined();
});

it('detects missing whole sticker records and preserves legacy draw order', () => {
  const recipe = readLook('#look=20310-p')!;
  const layers = Array.from({ length: 6 }, (_, k) => ({ k, x: 300, y: 700, r: 80, a: 0 }));
  const full = lookHash({ ...recipe, layers });
  // Three 17-byte stickers occupy exactly 68 base64 characters.
  expect(readLook(full.slice(0, -68))).toBeUndefined();
  expect(readLook(full)?.layers).toEqual(layers);
  const legacy = full.replace('~6.', '~');
  expect(readLook(legacy)?.layers).toEqual(layers);
  expect(readLook(legacy.slice(0, -68))?.layers).toEqual(layers.slice(0, 3));
});
