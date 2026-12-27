import { expect, describe, it } from 'vitest';
import { Playlist, parseRequests, caption, loopPosition } from './playlist';

describe('live request playlist', () => {
  it('offers every other position even when the page returns after a full list', () => {
    for (let last = 0; last < 9; last++) {
      const options = new Set<number>();
      for (let i = 0; i < 8; i++) {
        let roll = (last + 0.5) / 9;
        const place = loopPosition(() => roll);
        expect(place('73')).toBe(last);
        for (let j = 0; j < 95; j++) place(j);
        roll = (i + 0.5) / 8;
        options.add(place('73'));
      }
      expect(options.has(last)).toBe(false);
      expect(options.size).toBe(8);
      expect([...options].every((slot) => slot >= 0 && slot < 9)).toBe(true);
    }
  });
  it('keeps emoji sequences intact across playback and restoration', () => {
    const list = new Playlist();
    list.set(parseRequests('👩‍🎨加油❤️，𠮷野加油，🐱⭐🌈❤️', 3));
    expect(list.next()).toBe('👩‍🎨');
    expect(list.next()).toBe('加油');
    const restored = new Playlist();
    expect(restored.restore(list.checkpoint()!)).toBe(true);
    expect(Array.from({ length: 8 }, () => restored.next())).toEqual([
      '加油',
      '❤️',
      '𠮷野',
      '加油',
      '🐱',
      '⭐',
      '🌈',
      '❤️',
    ]);
    expect(() => parseRequests('👩‍🎨加油❤️！', 1)).toThrow();
  });
  it('replays the exact visible page across refresh, append and wrap', () => {
    const list = new Playlist();
    list.set(['新年快樂', 0]);
    list.next();
    list.next();
    const restored = new Playlist();
    expect(restored.restore(list.checkpoint()!)).toBe(true);
    expect(restored.next()).toBe('快樂');
    expect(restored.next()).toBe(0);
    list.restore(restored.checkpoint()!);
    expect(list.next()).toBe(0);
    list.set(['新年快樂', 0, '007'], true);
    restored.restore(list.checkpoint()!);
    expect(restored.next()).toBe(0);
    expect(restored.next()).toBe('007');
    expect(restored.next()).toBe('新年');
    restored.stop();
    expect(restored.checkpoint()).toBeUndefined();
  });
  it('rejects broken saved requests without replacing the active list', () => {
    const list = new Playlist();
    list.set(['HI']);
    for (const raw of [
      '{',
      'null',
      ...[[99], [''], ['12345'], [{}], Array(25).fill('A')].map((items) =>
        JSON.stringify({ items, page: 0 }),
      ),
      '{"items":[0],"page":1}',
    ]) {
      expect(list.restore(raw)).toBe(false);
      expect(list.next()).toBe('HI');
    }
  });
  it('accepts pasted lists and preserves leading zeros', () => {
    expect(parseRequests(' 007，星、HI\n福,', 4)).toEqual([
      '007',
      '星',
      'HI',
      '福',
    ]);
    expect(() => parseRequests('12345', 4)).toThrow();
    expect(() => parseRequests('1,2', 1)).toThrow();
    expect(() => parseRequests(' , ', 2)).toThrow();
  });
  it('keeps the request number through multiple pages and wraps at the end', () => {
    const list = new Playlist();
    list.set(['新年快樂', 0, '2027']);
    expect(list.next()).toBe('新年');
    expect(list.current).toBe(0);
    expect(list.next()).toBe('快樂');
    expect(list.current).toBe(0);
    expect(caption(list.next()!)).toBe('愛心');
    expect(list.next()).toBe('2027');
    expect(list.next()).toBe('新年');
  });
  it('appends after the last entry without losing the place', () => {
    const list = new Playlist();
    list.set(['73', 1]);
    list.next();
    list.next();
    list.set(['73', 1, 'HI'], true);
    expect(list.next()).toBe('HI');
    list.stop();
    expect(list.next()).toBeUndefined();
    list.set(['73', 1, 'HI'], true);
    expect(list.next()).toBe('73');
  });
  it('continues a split entry on append and restarts a reordered list', () => {
    const list = new Playlist();
    list.set(['你好朋友']);
    list.next();
    list.set(['你好朋友', 'GO'], true);
    expect(list.next()).toBe('朋友');
    list.set(['GO', '你好朋友'], true);
    expect(list.next()).toBe('GO');
    list.set([]);
    expect(list.active).toBe(false);
  });
});
