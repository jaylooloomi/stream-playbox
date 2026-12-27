import { expect, it } from 'vitest';
import { lookHash, nailDesign, readLook } from './look';
import { colors, colorNames, nailColors } from './polish';

it('uses all 24 tray colors in 15 distinct reproducible gradients', () => {
  const used = new Set<string>();
  const gradients = new Set<string>();
  for (let i = 0; i < 15; i++) {
    const code = '#look=42' + (i % 5) + Math.floor(i / 5) + '1-p';
    const look = readLook(code)!;
    expect(lookHash(look)).toBe(code);
    const { shades, french, pearl } = nailColors(look, []);
    gradients.add(shades.join());
    for (const color of [...shades, french, pearl]) used.add(color);
    expect(nailDesign(look)).toEqual(nailDesign({ ...look, version: 3 }));
  }
  expect(gradients.size).toBe(15);
  expect(used).toEqual(new Set(colors));
  expect(colorNames.length).toBe(colors.length);
  expect(readLook('#look=40101-p')).toBeUndefined();
  expect(readLook('#look=41101-p')).toBeUndefined();
});
