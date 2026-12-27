import { describe, expect, it } from 'vitest';
import { SeededRng } from '../engine/prng';
import { Banter, dailySeed, fire, riddleAnswer } from './banter';
import { GreedChallenge } from './challenge';
import { CatBankSimulation } from './simulation';

it('never repeats the same line twice in a row', () => {
  const rng = new SeededRng(4);
  const b = new Banter(() => rng.next());
  for (let i = 0, prev = ''; i < 300; i++) {
    const line = b.say('late');
    expect(line).toBeTruthy();
    expect(line).not.toBe(prev);
    prev = line;
  }
});

it('daily seed flips at midnight in Taiwan, not UTC', () => {
  expect(dailySeed(new Date('2026-12-26T15:59:00Z')).seed).toBe(20261226);
  expect(dailySeed(new Date('2026-12-26T16:01:00Z'))).toEqual({ seed: 20261227, label: '12/27', day: 20814 });
});

it('daily challenge deals the same coins in the same order no matter how each player plays', () => {
  const batches = (coins: 1 | 2): string[][] => {
    const sim = new CatBankSimulation(coins * 999);
    new GreedChallenge(sim, 20261227);
    const seen: string[][] = [];
    let known = new Set<unknown>();
    for (let i = 0; i < 60 * 400 && seen.length < 4; i++) {
      const fresh = sim.pile.filter((c) => !known.has(c));
      // 上一堆的幸運幣還在就不會多給一枚，那格換成一般硬幣，不列入比較
      if (fresh.length) seen.push(fresh.slice(1).map((c) => c.kind));
      known = new Set([...known, ...fresh]);
      if (sim.phase === 'stuck' && sim.doorOpenness > 0.6) sim.poke();
      else if (!sim.currentCycle) sim.feed(coins);
      sim.step(1 / 60);
    }
    return seen;
  };
  const [a, b] = [batches(1), batches(2)];
  expect(a).toHaveLength(4);
  a.forEach((kinds, i) => {
    const n = Math.min(kinds.length, b[i].length);
    expect(n).toBeGreaterThanOrEqual(8);
    expect(b[i].slice(0, n)).toEqual(kinds.slice(0, n));
  });
});

it('riddle answers match what the round really shows, from the viewer side', () => {
  const plan = { coins: 2, pawSide: 1, taps: 3, pokes: 2, patsFinger: true, jamStyle: 'side', tugs: 3, hesitate: 0 } as const;
  expect(riddleAnswer('taps', plan, ['gold', 'gold'])).toContain('3 下');
  expect(riddleAnswer('taps', { ...plan, taps: 0 }, ['gold', 'gold'])).toContain('0 下');
  expect(riddleAnswer('jam', plan, ['gold', 'gold'])).toContain('並排');
  expect(riddleAnswer('gold', plan, ['copper', 'silver'])).toContain('沒有');
  expect(riddleAnswer('tugs', plan, ['gold', 'gold'])).toContain('3 下');
  expect(riddleAnswer('hesitate', plan, ['gold'])).toContain('直接');
  expect(riddleAnswer('pokes', plan, ['gold', 'gold'])).toContain('第 2 下');
  expect(riddleAnswer('twins', plan, ['gold', 'gold'])).not.toContain('不一樣');
  expect(riddleAnswer('twins', plan, ['gold', 'silver'])).toContain('不一樣');
  expect(riddleAnswer('pat', { ...plan, patsFinger: false }, ['gold', 'gold'])).toContain('不會');
  expect(riddleAnswer('count', { ...plan, coins: 2, pawSide: 1 }, ['gold'])).toContain('2 枚');
  expect(riddleAnswer('count', { ...plan, coins: 1, pawSide: 1 }, ['gold'])).toContain('1 枚');
  expect(riddleAnswer('paw', { ...plan, coins: 1, pawSide: -1 }, ['gold'])).toContain('左');
  expect(riddleAnswer('paw', { ...plan, coins: 1, pawSide: 1 }, ['gold'])).toContain('右');
  expect(riddleAnswer('side', { ...plan, coins: 1, pawSide: 1 }, ['gold'], -1)).toContain('左');
  expect(riddleAnswer('side', { ...plan, coins: 1, pawSide: 1 }, ['gold'], 2)).toContain('右');
  expect(riddleAnswer('coin', { ...plan, coins: 1, pawSide: 1 }, ['copper'])).toContain('銅');
  expect(riddleAnswer('coin', { ...plan, coins: 1, pawSide: 1 }, ['lucky'])).toContain('幸運幣');
});

describe('fire', () => {
  it('keeps three lamps even when the cat is angrier than that', () => {
    expect([0, 2, 3, 8].map(fire)).toEqual(['○○○', '●●○', '●●●', '●●●']);
  });
});
