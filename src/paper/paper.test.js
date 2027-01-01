import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCALES, parseTable, translator } from '../i18n/tr';
import { paperGames } from '../portal/paperCatalog';
import { books } from './books';
import { labels, translatedBook } from './languages.js';
import { particles, table } from './lang.js';

const HAN = /[\u3400-\u9fff]/;
const KANA = /[\u3040-\u30ff]/;
const HANGUL = /[\uac00-\ud7a3]/;

describe('interactive view', () => {
  it('uses the same titles as the catalog', () => {
    const map = parseTable(table);
    for (const game of paperGames) {
      const html = readFileSync(resolve(__dirname, '../..', game.route, 'index.html'), 'utf8');
      const title = html.match(/<title>(.*?)<\/title>/)[1];
      expect(map.get(title), game.id).toEqual(LOCALES.map((l) => game.copy[l].title));
    }
  });
  it('fits Korean particles to the inserted name', () => {
    const { tr } = translator(table, 'ko');
    const cover = (name) => particles(tr('《{0}與{1}》', name, '달토끼'));
    expect(cover('미미')).toBe('《미미와 달토끼》');
    expect(cover('지훈')).toBe('《지훈과 달토끼》');
  });
});

it('translates the how-to guide of every book', () => {
  for (const { id, copy } of paperGames)
    for (const l of LOCALES) {
      const { howToSteps, ...rest } = copy[l];
      const texts = [...Object.values(rest), ...howToSteps];
      expect(howToSteps, id).toHaveLength(3);
      for (const text of texts) {
        expect(text, `${id} ${l}`).toBeTruthy();
        expect(text).not.toMatch(/Traditional Chinese|中国語|중국어/);
        if (l === 'en' || l === 'ko') expect(text, `${id} ${l}`).not.toMatch(HAN);
        if (l === 'en' || l === 'zh-TW') expect(text, `${id} ${l}`).not.toMatch(KANA);
        if (l !== 'ko') expect(text, `${id} ${l}`).not.toMatch(HANGUL);
      }
      // A whole guide without kana would be Chinese.
      if (l === 'ja') expect(howToSteps.join(''), id).toMatch(KANA);
    }
});

it('translates every page and button of the reader', () => {
  const zh = labels('zh-TW');
  for (const l of ['en', 'ja', 'ko']) {
    const t = labels(l);
    for (const key of Object.keys(zh))
      // English writes an age without a unit.
      if (!(l === 'en' && key === 'years')) expect(t[key], `${key} ${l}`).toBeTruthy();
    books.forEach(([, , ...story], i) => {
      const book = translatedBook(l, i + 1);
      expect(book.title).toBeTruthy();
      expect(book.pages, `book ${i + 1} ${l}`).toHaveLength(story.length);
      expect(book.tasks, `book ${i + 1} ${l}`).toHaveLength(story.length);
      for (const text of [...book.pages.flat(), ...book.tasks]) {
        expect(text, `book ${i + 1} ${l}`).toBeTruthy();
        if (l !== 'ja') expect(text).not.toMatch(HAN);
      }
    });
  }
});

describe('language of both views', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  it.each([
    ['?lang=ko', 'ja', 'en', 'ko'],
    ['?play&lang=xx', 'ja', 'en', 'ja'],
    ['?play', null, 'en', 'en'],
    ['', null, null, 'zh-TW'],
  ])('%s with lobby %s and game %s is %s', async (search, lobby, game, wanted) => {
    vi.resetModules();
    vi.stubGlobal('location', { search });
    vi.stubGlobal('localStorage', {
      getItem: (k) => ({ pawty_portal_locale: lobby, pawty_locale: game })[k] ?? null,
    });
    const { currentLanguage } = await import('./languages.js');
    expect(currentLanguage()).toBe(wanted);
  });
});
