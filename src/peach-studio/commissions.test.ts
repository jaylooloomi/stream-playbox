import { describe, expect, it } from 'vitest';
import {
  caseCommissions, filmCommissions, fulfilled, Guestbook, nailCommissions, progress, shelfLimit,
} from './commissions';
import { streamStory } from './guests';

function memory(initial?: string) {
  let value = initial ?? null;
  return { getItem: () => value, setItem: (_: string, next: string) => { value = next; }, read: () => value };
}
const photo = 'data:image/webp;base64,AAAA';

describe('commissions', () => {
  it('has unique ids and starts every request unfinished', () => {
    const all = [...caseCommissions, ...filmCommissions, ...nailCommissions];
    expect(new Set(all.map(c => c.id)).size).toBe(all.length);
    for (const c of caseCommissions)
      expect(fulfilled(progress(c, { layers: [], theme: -1 }))).toBe(false);
    for (const c of filmCommissions)
      expect(fulfilled(progress(c, { swipes: 0, paperChanges: 0, complete: false }))).toBe(false);
    for (const c of nailCommissions) expect(fulfilled(progress(c, []))).toBe(false);
  });
  it('counts matching stickers and caps the readout', () => {
    const moon = caseCommissions.find(c => c.id === 'c-moon')!;
    const layers = [24, 27, 27, 27].map(k => ({ k, r: 76 }));
    expect(progress(moon, { layers, theme: 0 }).map(s => s.text))
      .toEqual(['貼上月兔', '貼 2 顆流星 2/2', '換成紫色手機殼']);
    expect(fulfilled(progress(moon, { layers, theme: 0 }))).toBe(false);
    expect(fulfilled(progress(moon, { layers, theme: 2 }))).toBe(true);
  });
  it('uses the latest base coat for gradient requests', () => {
    const sunset = nailCommissions.find(c => c.id === 'n-star')!;
    const fade = { finish: 'gel', coat: true, gradient: 2 };
    expect(fulfilled(progress(sunset, [fade]))).toBe(true);
    expect(fulfilled(progress(sunset, [fade, { finish: 'gel', coat: true }]))).toBe(false);
  });
});

describe('guestbook', () => {
  it('persists turns, served guests and the shelf', () => {
    const store = memory();
    const book = new Guestbook(store);
    book.serve(0);
    book.keep({ image: photo, hash: '#a', mode: 0, guest: 3 });
    const again = new Guestbook(store);
    expect(again.served).toBe(1);
    expect(again.current(0, caseCommissions)).toBe(caseCommissions[1]);
    expect(again.shelf).toEqual([{ image: photo, hash: '#a', mode: 0, guest: 3 }]);
  });
  it('keeps one copy per work and drops the oldest', () => {
    const book = new Guestbook(memory());
    for (let i = 0; i < shelfLimit + 3; i++) book.keep({ image: photo, hash: '#' + i, mode: 1 });
    book.keep({ image: photo, hash: '#9', mode: 1 });
    expect(book.shelf).toHaveLength(shelfLimit);
    expect(book.shelf[0].hash).toBe('#9');
    expect(book.shelf.some(s => s.hash === '#0')).toBe(false);
  });
  it('survives damaged or blocked storage', () => {
    expect(new Guestbook(memory('{oops')).shelf).toEqual([]);
    const odd = JSON.stringify({ turns: 'x', served: -4, shelf: [null, { image: 'javascript:1', hash: '#x', mode: 0 }] });
    expect(new Guestbook(memory(odd)).shelf).toEqual([]);
    const blocked = new Guestbook({ getItem() { throw new Error(); }, setItem() { throw new Error(); } });
    expect(blocked.keep({ image: photo, hash: '#a', mode: 0 })).toBe(false);
    expect(blocked.shelf).toHaveLength(1);
  });
});

describe('stream caption', () => {
  const look = { version: 5 as const, mode: 1, palette: 0, pack: 1, style: 0, seed: 25 };
  it('waits for the liner before thanking the studio', () => {
    const ending = { look, time: 7, duration: 7, total: 0 };
    expect(streamStory({ ...ending, covered: true }).done).toBe(false);
    expect(streamStory({ ...ending, covered: false }).done).toBe(true);
  });
  it('names the series that dominates a handmade case', () => {
    const layers = [24, 25, 8].map(k => ({ k, x: 300, y: 600, r: 76, a: 0 }));
    const story = streamStory({ look: { ...look, version: 2, mode: 0, layers }, time: 0, duration: 7, total: 3, covered: false });
    expect(story.text).toBe('想住進星空裡');
  });
});
