import { it, expect } from 'vitest';
import { moodOf, moodAfter } from './mood';
import { createDeck } from './pen';
import { Board } from './board';
const pair = () => [0, 1].map(() => new Board(false, [0, 1, 2]));
it('never warns a safe player and addresses the side actually in danger', () => {
  const boards = pair();
  for (const left of [60000, 40000, 5000])
    expect(moodOf(boards, left).words).not.toContain('小心');
  boards[1].grid[3][0] = 1;
  boards[0].score = 900;
  expect(moodOf(boards, 40000)).toMatchObject({ side: 1 });
  expect(moodOf(boards, 40000).words).toContain('小心');
});
it('follows the leader in midgame and stays neutral in the final rush', () => {
  const boards = pair();
  boards[0].score = 300;
  expect(moodOf(boards, 40000).side).toBe(0);
  expect(moodOf(boards, 9000).side).toBe(-1);
});
it('only comments on the result once a round is over', () => {
  const boards = pair();
  boards[0].score = 900;
  boards[0].dead = true;
  expect(moodAfter(boards, 0)).toMatchObject({ side: 1 });
  expect(moodAfter(boards, 0).words).toContain('太漂亮');
  expect(moodAfter(boards, 1)).toMatchObject({ side: 0 });
  expect(moodAfter(boards, 1).words).toContain('再來');
  boards[1].dead = true;
  expect(moodAfter(boards, 0).side).toBe(-1);
});
it('keeps varying inside one mood without immediate repeats', () => {
  const draw = createDeck(() => 0.4);
  const { words } = moodOf(pair(), 5000);
  let last;
  for (let i = 0; i < 40; i++) {
    const next = draw(null, words);
    expect(words).toContain(next);
    expect(next).not.toBe(last);
    last = next;
  }
});
