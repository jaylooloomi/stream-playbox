import { expect, it } from 'vitest';
import * as c from './career';
import { sequence } from './predictions';

it('rewards risk and gives nothing for a burst', () => {
  expect(c.points(100)).toBe(0);
  expect(c.points(0)).toBe(0);
  for (let i = 2; i < 100; i++)
    expect(c.points(i)).toBeGreaterThanOrEqual(c.points(i - 1));
  expect(c.points(95)).toBeGreaterThan(c.points(70) * 2);
  expect(c.points(99) * c.ROUNDS).toBeLessThanOrEqual(1000);
  expect(c.grade(c.points(95) * 5)).toBe('S');
  expect(c.grade(c.points(70) * 5)).toBe('C');
  expect(c.toNext(600)).toBe(50);
  expect(c.toNext(900)).toBe(0);
  expect(c.duel('?five=123&beat=640')).toEqual({ seed: 123, beat: 640 });
  expect(c.duel('?five=<b>&beat=1')).toBeUndefined();
  expect(c.duel('?lang=en')).toBeUndefined();
});
it('builds five distinct items, repeatable for one date', () => {
  const heroes = [0, 14, 32, 33, 39],
    others = [1, 2, 3, 4, 5, 6];
  for (let s = 0; s < 200; s++) {
    const a = c.lineup(
      heroes,
      others,
      sequence(s / 200),
      s % 2 ? 0 : undefined,
    );
    expect(new Set(a).size).toBe(5);
    expect(a.every((v) => v !== undefined)).toBe(true);
    expect(heroes).toContain(a[0]);
    expect(heroes).toContain(a[4]);
    expect(a).toEqual(
      c.lineup(heroes, others, sequence(s / 200), s % 2 ? 0 : undefined),
    );
  }
  expect(c.dayKey(new Date(2026, 11, 28))).toBe(20261228);
});
it('survives damaged or blocked storage', () => {
  const bad = (v: string) => c.read({ getItem: () => v });
  expect(bad('{oops').best).toBe(0);
  expect(bad('{"best":1e99,"items":{"3":200,"77":5,"__proto__":1}}')).toEqual({
    best: 1000,
    runs: 0,
    day: 0,
    items: { 3: 99 },
  });
  expect(
    c.read({
      getItem: () => {
        throw Error();
      },
    }).runs,
  ).toBe(0);
  let saved = '';
  const r = { best: 700, runs: 2, day: 20261228, items: { 0: 96 } };
  c.write(r, { setItem: (_, v) => (saved = v) });
  expect(bad(saved)).toEqual(r);
  expect([undefined, 0, 86, 97].map(c.stars)).toEqual([0, 1, 2, 3]);
});
