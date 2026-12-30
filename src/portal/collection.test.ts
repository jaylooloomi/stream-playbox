import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRecent, entries, favoriteKey, forgetBook, recentKey, toggleFavorite } from '../paper/collection';

describe('story shelf', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
      removeItem: (key: string) => data.delete(key),
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); });
  it('shares favorites across languages and removes them without duplicates', () => {
    toggleFavorite(20, 'zh-TW');
    toggleFavorite(2, 'en');
    toggleFavorite(20, 'ja');
    expect(entries(favoriteKey)).toEqual([2]);
    toggleFavorite(2, 'ko');
    expect(entries(favoriteKey)).toEqual([]);
  });
  it('keeps saved books when recent history is cleared', () => {
    localStorage.setItem(recentKey, '[1,2,1,3]');
    toggleFavorite(2, 'ja');
    forgetBook(2);
    expect(entries(recentKey)).toEqual([1,3]);
    clearRecent('en');
    expect(entries(recentKey)).toEqual([]);
    expect(entries(favoriteKey)).toEqual([2]);
  });
  it('discards corrupt data and tolerates restricted storage', () => {
    localStorage.setItem(recentKey, 'not JSON');
    expect(entries(recentKey)).toEqual([]);
    localStorage.setItem(recentKey, '[0,2,3,2,21,"1",1.4]');
    expect(entries(recentKey)).toEqual([2,3]);
    vi.stubGlobal('localStorage', undefined);
    expect(entries(recentKey)).toEqual([]);
    expect(() => forgetBook(1)).not.toThrow();
  });
});
