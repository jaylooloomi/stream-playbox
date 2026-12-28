import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { PORTAL_GAMES } from './gamesCatalog';

const base = 'https://jaylooloomi.github.io/vtuber-playbox/';
const games = PORTAL_GAMES.filter((game) => game.status === 'playable');
const isPaper = (game: (typeof games)[number]) => game.coverImage.startsWith('portal/paper/');
// 紙雕封面原本就同尺寸；其他遊戲的封面比例不一，README 改用 scripts/readme-thumbs.py 產生的縮圖。
const readmeCover = (game: (typeof games)[number]) =>
  isPaper(game) ? 'public/' + game.coverImage : `docs/readme/games/${game.id}.webp`;

it.each(['README.md', 'README.en.md', 'README.ja.md'])(
  '%s lists every playable game once with its matching cover and destination',
  (file) => {
    const markdown = readFileSync(resolve(__dirname, '../..', file), 'utf8');
    const tables = [...markdown.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)];
    const cards = tables.flatMap(([, table]) =>
      [...table.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(([, cell]) => cell),
    );
    expect(cards).toHaveLength(games.length);
    for (const game of games) {
      const cover = readmeCover(game);
      const matches = cards.filter((card) => card.includes('src="' + cover + '"'));
      expect(matches, game.id).toHaveLength(1);
      const links = [...matches[0].matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map((m) => m[1]);
      const url = base + game.route;
      expect(links.slice(0, 2), game.id).toEqual([url, url]);
    }
  },
);

it('gives every game outside the paper series a README thumbnail of one identical size', () => {
  const thumbs = games.filter((game) => !isPaper(game));
  expect(thumbs.length).toBeGreaterThan(0);
  for (const game of thumbs) {
    const file = readFileSync(resolve(__dirname, '../..', readmeCover(game)));
    // 有損 WebP：RIFF 標頭後接 'VP8 ' 區塊，寬高在位移 26 與 28，各取低 14 位元。
    expect(file.toString('latin1', 8, 16), game.id).toBe('WEBPVP8 ');
    const size = [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff];
    expect(size, game.id).toEqual([720, 405]);
  }
});
