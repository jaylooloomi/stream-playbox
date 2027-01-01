import { expect, test } from 'vitest';
import { shot, printSet } from './scenery';
import { original } from './original';

import { loadEdition } from './edition';
import { voyage } from './voyage';

for (let book = 1; book <= 20; book++) {
  test(`book ${book} has twenty individually staged spreads across all narrations`, async () => {
    const { night: chapters, leads } = await loadEdition(book);
    for (const lang of ['zh', 'en', 'ja', 'ko']) {
      const route = voyage(leads, lang === 'zh' ? 'zh-TW' : lang,
        { pal: '小熊', age: 5, child: 'Ava', feeling: 'happy' });
      expect(route).toHaveLength(20);
      expect(route.map(page => page.at(-1).script)).toEqual(leads[lang].map(line => line.script));
      expect(route.flat().every(line => line.captions.length && line.size > 0)).toBe(true);
    }
    const blocking = new Set();
    const pages = original(book, chapters.zh, 'zh');
    expect(pages).toHaveLength(20);
    for (const [i, lines] of pages.entries()) {
      const cues = shot(book, i);
      expect(cues).toHaveLength(7);
      // Ignore gesture, random seed and camera position when comparing the sets.
      blocking.add(cues.slice(0, 6).join(' '));
      const plate = decodeURIComponent(printSet(book, i, lines[0]));
      expect(plate).toContain('viewBox="0 0 960 540"');
      expect(plate).not.toMatch(/NaN|undefined|Infinity/);
    }
    expect(blocking.size).toBe(20);
    const cast = (page) => page.map(([r]) => [r.actor, r.partner, r.action, r.prop]);
    for (const lang of ['en', 'ja', 'ko']) {
      const translated = original(book, chapters[lang], lang);
      expect(cast(translated)).toEqual(cast(pages));
      const phrases = (list) => list.flat().flatMap((r) => r.captions.map(([, text]) => text));
      expect(phrases(translated)).toEqual(phrases(chapters[lang]));
    }
  });
}
