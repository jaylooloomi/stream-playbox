import { expect, test } from 'vitest';
import { longPage } from './bookmark';

test.each([4, 5])('preserves every exact page in a %i-chapter edition', (chapters) => {
  const stride = 20 / chapters;
  for (let fullPage = 0; fullPage < 20; fullPage++) {
    const page = Math.floor(fullPage / stride);
    expect(longPage({ page, fullPage, format: 'short' }, chapters)).toBe(fullPage);
    const next = (page + 1) % chapters;
    expect(longPage({ page: next, fullPage }, chapters)).toBe(next * stride);
  }
});

test('reads old bookmarks and rejects invalid positions', () => {
  expect(longPage({ page: 2 }, 4)).toBe(10);
  expect(longPage({ page: 2, format: 'full' }, 4)).toBe(2);
  expect(longPage({ page: 19, profile: {} }, 4)).toBe(19);
  for (const page of [undefined, -1, 1.2, 20, Infinity])
    expect(longPage({ page, format: 'full' }, 4)).toBe(0);
});
