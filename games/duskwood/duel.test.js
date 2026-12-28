import { it, expect } from 'vitest';
import {
  create,
  createDuel,
  apply,
  next,
  rollTurn,
  choose,
  random,
} from './rules.js';

it.each([2, 2, 3, 3, 4, 4].map((ap, i) => [i + 1, ap]))(
  'roll %i gives %i actions exactly once',
  (face, ap) => {
    const s = createDuel(42);
    const side = s.side;
    next(s);
    expect(s.side).toBe(side);
    expect(apply(s, choose(s))).toBe(false);
    expect(rollTurn(s, () => (face - 0.5) / 6)).toBe(true);
    expect(rollTurn(s)).toBe(false);
    expect(s).toMatchObject({ roll: face, ap });
    next(s);
    expect(s).toMatchObject({ side: 1 - side, roll: 0, ap: 0 });
  },
);
it('rejects enemy actions, teleports and a third attack across the team', () => {
  const s = createDuel(4);
  const [u, m] = s.units.filter((t) => t.team === s.side);
  const v = s.units.find((t) => t.team !== s.side);
  u.p = 30;
  m.p = 32;
  v.p = 31;
  rollTurn(s, () => 0.99);
  expect(apply(s, { u: v, v: u })).toBe(false);
  expect(apply(s, { u, p: 0 })).toBe(false);
  apply(s, { u, v });
  apply(s, { u: m, v });
  expect(apply(s, { u, v })).toBe(false);
  expect(s).toMatchObject({ attacks: 2, ap: 2 });
  expect(v.hp).toBe(7);
});
it('automatically hands over or ends the match on seeded maps', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = createDuel(seed),
      rng = random(seed);
    for (let i = 0; i < 500 && !s.win; i++) {
      if (!s.roll) rollTurn(s, rng);
      const { ap, side } = s;
      const a = choose(s);
      if (!a) {
        next(s);
        continue;
      }
      expect(apply(s, a)).not.toBe(false);
      if (ap === 1 && !s.win)
        expect(s).toMatchObject({ side: 1 - side, roll: 0, ap: 0, attacks: 0 });
    }
    expect(s.win).toBeTruthy();
  }
});
it('keeps fixed actions outside duels', () => {
  for (const solo of [false, true]) {
    const s = create(5, solo);
    expect(rollTurn(s)).toBe(false);
    expect(s.ap).toBe(3);
  }
});
