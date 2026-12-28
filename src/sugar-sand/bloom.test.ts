import { expect, it } from 'vitest';
import { Trail, opening, cue } from './bloom';
import { GuessRun, reward } from './result';
import { quiz, nextSeed } from './quiz';

it('carries the flower, but never changes a card, path or score', () => {
  const seed = 452;
  const first = quiz(seed);
  const reference = quiz(nextSeed(seed));
  const trail = new Trail();
  for (const [hits, expected] of [
    [6, 'gold'],
    [3, 'rose'],
    [0, 'ice'],
    [6, 'gold'],
  ] as const) {
    trail.attempts.length = 0;
    first.forEach(({ name, choices }, i) => {
      trail.attempts.push({
        name,
        choices,
        picked: i < hits ? name : hits ? choices.find((c) => c !== name)! : '',
        points: i < hits ? 70 : 0,
        near: false,
      });
    });
    expect(trail.finish()).toBe(expected);
    expect(trail.last).toBe(expected);
    expect(quiz(nextSeed(seed))).toEqual(reference);
    expect(new GuessRun().submit(true, 0.3)).toBe(70);
  }
  expect(trail.keeps).toEqual(['rose', 'ice', 'gold']);
  expect(new Set(Object.values(opening).map((o) => o.flavor)).size).toBe(3);
  expect(new Trail().keeps).toEqual([]);
});
it('distinguishes a near miss with no retry from a completely unattended round', () => {
  const trail = new Trail();
  expect(trail.finish()).toBeUndefined();
  for (const { name, choices } of quiz(452))
    trail.attempts.push({ name, choices, picked: '', points: 0, near: !trail.attempts.length });
  expect(trail.finish()).toBe('rose');
});
it('uses the first distinguishing stroke or the end of a shorter answer', () => {
  expect(cue('木', ['木', '本'])).toEqual({ index: 3, finish: true });
  expect(cue('本', ['木', '本'])).toEqual({ index: 4, finish: false });
  expect(cue('果', ['星', '果', '江'])).toEqual({ index: 4, finish: false });
  expect(cue('只', ['只', '兄'])).toEqual({ index: 3, finish: false });
});
it('previews actual rewards including retry penalty and bonus', () => {
  for (const gold of [true, false])
    for (const elapsed of [0, 0.1, 0.35, 0.67, 0.99, 1]) {
      const progress = gold ? elapsed : 0.5 + 0.5 * elapsed;
      expect(reward(progress, gold)).toBe(new GuessRun().submit(true, progress, gold));
    }
  expect(reward(0.2)).toBeGreaterThan(reward(0.8));
});
