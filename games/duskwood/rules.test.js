import { it, expect } from 'vitest';
import { create, choose, apply, next, connected, resolve } from './rules.js';
it('replays seeded boards with reachable objectives', () => {
  for (let seed = 0; seed < 150; seed++) {
    const s = create(seed, true);
    expect(s.terrain).toEqual(create(seed, true).terrain);
    expect(connected(s.walls)).toBe(true);
    expect([...s.terrain.values()].filter((t) => t === 7)).toHaveLength(3);
  }
});
it('runs 100 battles without crossing walls or stacking units', () => {
  let victories = 0;
  for (let i = 1; i <= 100; i++) {
    const s = create(i * 50001, false);
    for (let j = 0; j < 240 && !s.win; j++) {
      const a = choose(s);
      if (a) apply(s, a);
      else next(s);
      if (
        s.units.some((u) => s.walls.has(u.p)) ||
        new Set(s.units.map((u) => u.p)).size !== s.units.length
      )
        throw Error('invalid position');
    }
    if (s.win) victories++;
  }
  expect(victories).toBeGreaterThan(95);
});
it('allows exploration after guards fall and requires all shards', () => {
  const s = create(1, true);
  s.units.splice(2);
  s.units[0].p = 8;
  resolve(s);
  expect(s.win).toBe('');
  next(s);
  expect(s.side).toBe(0);
  s.count = 3;
  resolve(s);
  expect(s.win).toBe('探索成功');
});
it('protects each second-player piece exactly once and advances after both turns', () => {
  const starters = new Set();
  for (let i = 0; i < 20; i++) {
    const s = create(i * 50001, false);
    starters.add(s.first);
    const u = s.units.find((v) => v.team === s.first && v.mage);
    const v = s.units.find((v) => v.team !== s.first);
    expect(u.shield).toBe(false);
    expect(v.shield).toBe(true);
    const hp = v.hp;
    apply(s, { u, v });
    expect(v.hp).toBe(hp);
    apply(s, { u, v });
    expect(v.hp).toBe(hp - 2);
    next(s);
    expect(s.round).toBe(1);
    next(s);
    expect(s.round).toBe(2);
  }
  expect(starters.size).toBe(2);
  expect(create(71, true).units.every((u) => !u.shield)).toBe(true);
});
import { journey, damage, vote, tally, bless } from './rules.js';
it('keeps expedition health, revives allies and gates the last portal', () => {
  const first = journey(20);
  first.units[0].hp = 2;
  first.units.splice(1, 1);
  first.count = 3;
  first.units[0].p = 8;
  resolve(first);
  expect(first.win).toBe('穿越光門');
  const second = journey(21, 2, first.units, 'spring');
  expect(second.units.slice(0, 2).map((u) => u.hp)).toEqual([6, 7]);
  const final = journey(22, 3, second.units, 'ward');
  expect(final.units[0].shield).toBe(true);
  expect(
    damage(
      final.units.find((u) => u.boss),
      final.units[0],
    ),
  ).toBe(2);
  final.units[0].p = 8;
  final.count = 3;
  resolve(final);
  expect(final.win).toBe('');
  final.units.find((u) => u.boss).hp = 0;
  resolve(final);
  expect(final.win).toBe('遠征成功');
});
it('grants one shield for the winning chat vote only once', () => {
  const votes = new Map();
  vote(votes, 'a', '!blue');
  vote(votes, 'a', '!red');
  vote(votes, 'b', 'noise');
  expect(tally(votes)).toEqual([0, 1]);
  const s = create(3, false);
  s.round = 3;
  s.units.forEach((u) => (u.shield = false));
  bless(s, tally(votes));
  expect(s.units[3].shield).toBe(true);
  s.units[3].shield = false;
  bless(s, tally(votes));
  expect(s.units[3].shield).toBe(false);
});
it('spawns a temporary healing altar and expires it after a round', () => {
  const s = create(43, false);
  s.events = true;
  for (let i = 0; i < 4; i++) next(s);
  expect(s.terrain.get(s.altar)).toBe(9);
  const copy = structuredClone({ ...s, rng: null });
  copy.units[1].hp = 2;
  apply(copy, { u: copy.units[0], p: copy.altar });
  expect(copy.units[1].hp).toBe(5);
  const pos = s.altar;
  next(s);
  next(s);
  expect(s.terrain.has(pos)).toBe(false);
});
