import { expect, it } from 'vitest';
import { COPY, LOCALES, pickLocale } from './i18n';

it('fills every string in all four languages', () => {
  const shape = (o: object): string[] =>
    Object.entries(o).flatMap(([k, v]) => {
      if (typeof v === 'string') {
        expect(v.trim(), k).not.toBe('');
        return [k];
      }
      return shape(v).map((x) => k + '.' + x);
    });
  const base = shape(COPY['zh-TW']);
  for (const l of LOCALES) {
    expect(shape(COPY[l])).toEqual(base);
    expect(COPY[l].foods).toHaveLength(21);
  }
});
it('falls back to Traditional Chinese for unknown languages', () => {
  expect(pickLocale(null, 'fr', 'ja')).toBe('ja');
  expect(pickLocale('fr', null)).toBe('zh-TW');
});
