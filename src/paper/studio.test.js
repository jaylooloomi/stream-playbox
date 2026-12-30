import { describe, it, expect } from 'vitest';
import { noteLines, remember, restoredStories } from './studio';

const legacy = { child: 'Sky', age: '5', feeling: 'happy', pal: '小熊' };
describe('personal books', () => {
  it('keeps old bookmarks whether the reader had the story or the original open', () => {
    const custom = { page: 12, profile: legacy };
    const original = { page: 4, profile: null };
    const a = restoredStories({ ...custom, other: original });
    const b = restoredStories({ ...original, other: custom });
    expect(a).toEqual(b);
    expect(a[0]).toEqual({ ...custom, fullPage: 12, format: 'full' });
    expect(remember(a, original)).toBe(a);
  });
  it('preserves distinct copies even when their names match and does not nest shelves', () => {
    const first = { profile: legacy, page: 2 };
    const second = { page: 6, profile: { ...legacy, id: 'second', note: 'Good night!' } };
    const shelf = remember(remember([], first), second);
    const edited = { ...second.profile, coat: 'blue' };
    const result = remember(shelf, { profile: edited, page: 8, stories: shelf, other: first });
    expect(result).toEqual([
      { profile: edited, page: 8, fullPage: 8, format: 'full' },
      { profile: legacy, page: 2, fullPage: 2, format: 'full' },
    ]);
    expect(restoredStories({ stories: result, ...first })).toHaveLength(2);
  });
  it('splits private notes for subtitles, including astral characters', () => {
    expect(noteLines(legacy)).toEqual([]);
    const note = '晚安🌙'.repeat(20);
    const lines = noteLines({ note });
    expect(lines.join('')).toBe(note);
    expect(lines.every(s => Array.from(s).length <= 22)).toBe(true);
  });
});
