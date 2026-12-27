import { describe, expect, it } from 'vitest';
import { LOCALE_NAMES, STRINGS, matchLocale } from './strings';

describe('marble loop languages', () => {
  it.each([
    ['zh-TW', 'zh-TW'], ['zh', 'zh-TW'], ['zh-CN', 'zh-TW'], ['en-US', 'en'], ['ja', 'ja'], ['ja-JP', 'ja'], ['ko-KR', 'ko'], ['fr', 'en'],
  ])('maps %s to %s', (code, want) => expect(matchLocale(code)).toBe(want));

  it('offers every translated language in the switcher', () => {
    expect(Object.keys(LOCALE_NAMES).sort()).toEqual(Object.keys(STRINGS).sort());
  });
});
