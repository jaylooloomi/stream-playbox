import { expect, test } from 'vitest';
import { longPage } from './bookmark';

test('preserves every exact page within its short chapter', () => {
  for (let fullPage = 0; fullPage < 20; fullPage++) {
    const page = Math.floor(fullPage / 5);
    expect(longPage({ page, fullPage, format: 'short' }, 4)).toBe(fullPage);
    const next = (page + 1) % 4;
    expect(longPage({ page: next, fullPage }, 4)).toBe(next * 5);
  }
});

test('reads old bookmarks and rejects invalid positions', () => {
  expect(longPage({ page: 2 }, 4)).toBe(10);
  expect(longPage({ page: 2, format: 'full' }, 4)).toBe(2);
  expect(longPage({ page: 19, profile: {} }, 4)).toBe(19);
  for (const page of [undefined, -1, 1.2, 20, Infinity])
    expect(longPage({ page, format: 'full' }, 4)).toBe(0);
});
