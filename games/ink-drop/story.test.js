import { it, expect } from 'vitest';
import { createPair, tick, DURATION, STEP, winner } from './duel.js';
import { createStory, episode, streakAfter } from './story.js';
import { copyPair } from './retry.js';

it('only changes the human fall interval in solo, with the same hands', () => {
  const all = [0, 1, 2].map((level) => createPair(1, 42, false, level));
  for (let i = 0; i < 30; i++)
    for (const b of all) tick(b, DURATION - i * STEP, [false, false]);
  expect(all.map((pair) => pair[0].y)).toEqual([0, 0, 1]);
  expect(all[0][0].sequence).toEqual(all[2][0].sequence);
  expect(all[1][1].y).toEqual(all[0][1].y);
  const ordinary = all[1][0];
  ordinary.index = 21;
  ordinary.elapsed = 0;
  for (let i = 0; i < 24; i++) tick(all[1], DURATION, [false, false]);
  expect(ordinary.y).toBe(1);
});
it('tracks the actual marked row through rises and clears, without credit for a different row', () => {
  const boards = createPair(0, 37),
    b = boards[1],
    run = createStory();
  boards[0].score = 500;
  b.grid[14].fill(8, 0, 8);
  expect(episode(run(boards, [{}, null], 0))).toBe('破灰牆\n缺1格 · 5手');
  b.grid.unshift(b.grid.pop());
  const hit = (rows, rise) => [null, { rows, rise }];
  expect(run(boards, hit([15], 0), 1000).row).toBe(15);
  b.grid.push(b.grid.shift());
  expect(run(boards, hit([], 1), 2000).row).toBe(14);
  expect(run(boards, hit([14], 0), 3000).success).toBe(true);
});
it('cannot award a top-out or award the wrong side for surviving a wave', () => {
  const b = createPair(0, 47),
    run = createStory();
  b[1].score = 750;
  b[0].pending = 2;
  expect(episode(run(b, [null, {}], 2000))).toBe('守住 +2\n下一手');
  b[0].dead = true;
  expect(run(b, [{ rise: 2 }, null], 2700).success).toBe(false);
});
it('resets streaks on draws and turns around after a run of losses', () => {
  expect([0, 0, 1, 1, 1].reduce(streakAfter, 0)).toBe(-3);
  expect(streakAfter(4, -1)).toBe(0);
});
it('keeps every decision and result unchanged when observing the live boards', () => {
  const pair = createPair(0, 80397),
    clone = copyPair(pair),
    run = createStory();
  for (let t = STEP; t <= DURATION; t += STEP) {
    const left = DURATION - t;
    const ev = tick(pair, left, [false, false]);
    run(pair, ev, t);
    const control = tick(clone, left, [false, false]);
    if (ev || control) expect(ev).toEqual(control);
    if (winner(pair, left) !== null) break;
  }
  expect(pair.map((b) => [b.grid, b.score, b.random()])).toEqual(
    clone.map((b) => [b.grid, b.score, b.random()]),
  );
});
