import { it, expect, vi, afterEach } from 'vitest';
import { createPair, tick, DURATION, STEP } from './duel.js';
import { earn, savedStars, stars, equip, goalRows } from './goals.js';
import { H, W } from './board.js';
import { copyPair } from './retry.js';
afterEach(() => vi.unstubAllGlobals());

it('keeps stars earned in different runs, separately per difficulty', () => {
  const store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  });
  expect(earn(0, { cleared: 5, attacks: 0 }, false)).toMatchObject({ now: 1, fresh: 1 });
  const next = earn(0, { cleared: 1, attacks: 0 }, true);
  expect(next).toEqual({ now: 4, fresh: 4, all: 5 });
  expect(goalRows(0, { cleared: 1, attacks: 0 }, next).map((g) => [g.progress, g.done, g.kept])).toEqual([
    ['1/5', false, true],
    ['0/1', false, false],
    ['1/1', true, true],
  ]);
  expect(savedStars(1)).toBe(0);
  expect([stars(0), stars(5), stars(7)]).toEqual(['☆☆☆', '★★☆', '★★★']);
});
it('uses the visible shield once, clears the lower half and awards no score', () => {
  const pair = equip(createPair(1, 37, false, 1), 1);
  const b = pair[0];
  for (let y = 1; y < H; y++) b.grid[y].fill(1, 0, W - 1);
  b.grid[0].fill(0);
  b.y = 0;
  b.shape = [[2]];
  b.x = 4;
  const [event] = tick(pair, DURATION - STEP, [true, false]);
  expect(event).toMatchObject({ rescued: true, gain: 5, sent: 0 });
  expect([b.dead, b.rescue, b.score, b.attacks]).toEqual([false, 0, 5, 0]);
  expect(b.grid.slice(0, H / 2).flat().every((v) => v === 0)).toBe(true);
  for (let y = 1; y < H; y++) b.grid[y].fill(1, 0, W - 1);
  b.grid[0][4] = 1;
  b.y = 0;
  b.shape = [[2]];
  b.x = 0;
  tick(pair, DURATION - 2 * STEP, [true, false]);
  expect(b.dead).toBe(true);
});
it('gives no shield on expert or to either exhibition player, and survives a retry copy', () => {
  expect(equip(createPair(1, 1, false, 2), 2)[0].rescue).toBe(0);
  expect(createPair(0, 1).map((b) => b.rescue)).toEqual([0, 0]);
  const pair = equip(createPair(1, 1, false, 0), 0);
  expect(copyPair(pair)[0].rescue).toBe(1);
  expect(pair[1].rescue).toBe(0);
});
