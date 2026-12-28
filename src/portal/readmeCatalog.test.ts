import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { PORTAL_GAMES } from './gamesCatalog';

const base = 'https://jaylooloomi.github.io/vtuber-playbox/';
const games = PORTAL_GAMES.filter((game) => game.status === 'playable');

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
      const cover = 'public/' + game.coverImage;
      const matches = cards.filter((card) => card.includes('src="' + cover + '"'));
      expect(matches, game.id).toHaveLength(1);
      const links = [...matches[0].matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map((m) => m[1]);
      const url = base + game.route;
      expect(links.slice(0, 2), game.id).toEqual([url, url]);
    }
  },
);
