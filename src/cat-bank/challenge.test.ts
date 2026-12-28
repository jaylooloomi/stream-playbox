import { afterEach, describe, expect, it } from 'vitest';
import { SeededRng } from '../engine/prng';
import { ACHIEVEMENTS, COIN_VALUE, dailyGoal, GreedChallenge, freshDeal, medalOf, RANKS, rankOf } from './challenge';
import { CatBankSimulation } from './simulation';

const DT = 1 / 60;

/** 模擬玩家：greed = 拿兩枚的比例；jitter = 戳的時機誤差（秒） */
function play(seed: number, greed: number | 'mixed' | 'menu' | 'smart' | { dare: number } | 'turns' | 'twice', jitter: number) {
  const sim = new CatBankSimulation(seed);
  const game = new GreedChallenge(sim, seed);
  const rng = new SeededRng(seed * 77);
  let think = 0.5;
  let stuckFor = 0;
  let pokeAt = -1;
  let t = 0;
  for (; game.state !== 'over' && t < 120; t += DT) {
    if (sim.phase === 'stuck') {
      if (sim.pinch > 0) {
        stuckFor = 0;
        pokeAt = -1;
      } else {
        const hz = sim.doorHz;
        // 剛卡住 0.25 秒不收輸入、門也關著，之後才開始擺
        if (pokeAt < 0) pokeAt = Math.max(0.27, 0.25 + 0.5 / hz + (rng.next() + rng.next() - 1) * jitter);
        stuckFor += DT;
        if (stuckFor >= pokeAt) {
          const r = sim.poke();
          if (r) game.onPoke(r);
          stuckFor = 0;
          pokeAt = -1;
        }
      }
    } else if (!sim.nextPick && sim.settled && sim.pile.length && (think -= DT) <= 0) {
      think = rng.range(0.3, 0.8);
      const free = sim.pile.filter((p) => sim.isFree(p));
      const pick = free.reduce((a, b) => (COIN_VALUE[b.kind] > COIN_VALUE[a.kind] ? b : a));
      const wanted = free.filter((c) => c.kind === game.order);
      const pairable = wanted.some((c) => sim.partner(c)?.kind === game.order);
      // menu：看貓要幾枚，1 或 2 都行時火氣不高就拿 2；turns：不看，一口穩拿一口貪心照輪。兩種都會挑對幣種
      const two = greed === 'menu' ? (game.want === 2 || (game.want === 0 && pairable)) && sim.heat < 3 : greed === 'smart' ? game.eventOn || game.want === 2 || (game.want === 0 && pairable && sim.heat < 2) : typeof greed === 'object' ? game.eventOn || game.want === 2 || (game.want === 0 && pairable && game.safeWorth < game.pairWorth * (greed.dare - 0.1 * sim.heat)) : greed === 'turns' ? sim.stats.cycles % 2 === 0 : greed === 'twice' ? sim.stats.cycles % 3 !== 2 : greed === 'mixed' ? sim.heat < 3 : rng.next() < greed;
      const choice = typeof greed === 'number' || greed === 'mixed' ? pick : ((two && wanted.find((c) => sim.partner(c)?.kind === game.order)) || wanted[0] || pick);
      if ((game.state === 'ready' || game.state === 'running') && sim.feed(two ? 2 : 1, choice)) game.onFeed();
    }
    sim.step(DT);
    game.step(DT);
  }
  return { score: game.score, t, pinches: game.pinches };
}

const median = (greed: Parameters<typeof play>[1], jitter: number): number =>
  Array.from({ length: 41 }, (_, i) => play(i + 1, greed, jitter).score).sort((a, b) => a - b)[20];

// 模擬跑滿整顆核心，不讓一下的話測試工具會以為卡死
afterEach(() => new Promise<void>((ok) => setTimeout(ok)));

describe('GreedChallenge', () => {
  it('greed is a real gamble: sloppy greed < playing safe < skilled greed', () => {
    expect(median(1, 1.3)).toBeLessThan(median(0, 0));
    expect(median('mixed', 0.15)).toBeGreaterThan(median(0, 0) * 1.5);
  }, 30_000);

  it('always being greedy loses to pacing yourself, at any human skill level', () => {
    for (const jitter of [0.03, 0.15, 0.4, 0.8]) expect(median('menu', jitter)).toBeGreaterThan(median(1, jitter));
  }, 30_000);

  it('reading what the cat wants clearly beats any fixed safe/greedy rhythm', () => {
    for (const jitter of [0.03, 0.15]) expect(median('menu', jitter)).toBeGreaterThan(median('turns', jitter) * 1.1);
    // 貪、貪、穩：火氣剛好不爆，是最強的固定節奏
    for (const jitter of [0.03, 0.15]) expect(median('smart', jitter)).toBeGreaterThan(median('twice', jitter) * 1.1);
  }, 30_000);

  it('tops the table up while the cat eats, so there is always a coin to line up', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const sim = new CatBankSimulation(seed);
      const game = new GreedChallenge(sim, seed);
      while (game.state !== 'over') {
        const before = [...sim.pile];
        if (!sim.nextPick && sim.settled && sim.feed(sim.stats.cycles % 2 ? 2 : 1, sim.pile.find((c) => sim.isFree(c)))) game.onFeed();
        const picked = sim.nextPick;
        if (sim.phase === 'stuck' && sim.doorOpenness > 0.9) sim.poke();
        sim.step(DT);
        game.step(DT);
        expect(sim.pile.length).toBeGreaterThanOrEqual(3);
        // 預選好的那枚和桌上原有的都不能被清掉
        if (picked && !sim.currentCycle) expect(sim.pile).toContain(picked);
        expect(before.filter((c) => !sim.pile.includes(c)).length).toBeLessThanOrEqual(2);
      }
    }
  }, 30_000);

  it('the cat only orders coins that can actually be picked up', () => {
    const sim = new CatBankSimulation(21);
    const game = new GreedChallenge(sim);
    let checked = 0;
    for (let i = 0; i < 60 * 60; i++) {
      if (!sim.currentCycle && sim.settled) sim.feed(1);
      if (i === 0) game.onFeed();
      sim.step(DT);
      game.step(DT);
      if (!game.order || !sim.settled) continue;
      checked++;
      expect(sim.pile.some((p) => p.kind === game.order && sim.isFree(p))).toBe(true);
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('always ends, whatever the player does', () => {
    for (let s = 1; s <= 30; s++) expect(play(s, 0.5, 0.8).t).toBeLessThan(80);
  });

  it('still ends when time runs out mid-jam and the player walks away', () => {
    const sim = new CatBankSimulation(3);
    const game = new GreedChallenge(sim);
    sim.feed(2);
    game.onFeed();
    for (let i = 0; i < 90 * 60; i++) {
      sim.step(DT);
      game.step(DT);
    }
    expect(game.state).toBe('over');
  });

  it('a pinch breaks the streak, costs time, and cannot be mashed through', () => {
    const sim = new CatBankSimulation(3);
    const game = new GreedChallenge(sim);
    sim.feed(2);
    game.onFeed();
    while (sim.phase !== 'stuck') sim.step(DT);
    expect(sim.poke()).toBeNull(); // 剛卡住的寬限時間內，手滑不算
    for (let i = 0; i < 17; i++) sim.step(DT);
    game.streak = 6;
    const before = game.timeLeft;
    game.onPoke(sim.poke()!);
    expect(game.pinches).toBe(1);
    expect(game.multiplier).toBe(1);
    expect(game.timeLeft).toBe(before - 2);
    expect(sim.poke()).toBeNull();
  });

  it('every refill hides exactly one lucky coin, and any coin on the table can be taken', () => {
    for (let s = 1; s <= 40; s++) {
      const sim = new CatBankSimulation(s);
      expect(sim.pile.filter((p) => p.kind === 'lucky')).toHaveLength(1);
      sim.auto = false;
      while (!sim.settled) sim.step(DT);
      const pick = sim.pile.find((p) => !sim.isFree(p)) ?? sim.pile[0];
      expect(sim.feed(1, pick)).toBe(true);
      for (let i = 0; i < 5; i++) sim.step(DT);
      expect(sim.pile).not.toContain(pick);
      expect(sim.currentCycle?.coinKinds).toEqual([pick.kind]);
    }
  });

  it('leaving restores the endless auto show', () => {
    const sim = new CatBankSimulation(9);
    new GreedChallenge(sim).dispose();
    sim.auto = true;
    for (let i = 0; i < 60 * 60; i++) sim.step(DT);
    expect(sim.speed).toBe(1);
    expect(sim.stats.cycles).toBeGreaterThan(4);
  });
});

it('tells the player whether an imperfect poke was early or late', () => {
  const poke = (phase: number): string | null => {
    const sim = new CatBankSimulation(8);
    new GreedChallenge(sim);
    sim.feed(2);
    while (sim.phase !== 'stuck') sim.step(DT);
    for (let t = 0; t < 0.25 + phase / sim.doorHz; t += DT) sim.step(DT);
    return sim.poke();
  };
  expect(poke(0.33)).toBe('early');
  expect(poke(0.5)).toBe('perfect');
  expect(poke(0.67)).toBe('late');
});

it('keeps the coin the player already picked, even when space is mashed', () => {
  const sim = new CatBankSimulation(8);
  new GreedChallenge(sim);
  while (!sim.settled) sim.step(DT);
  sim.feed(1);
  while (!sim.currentCycle) sim.step(DT);
  const pick = sim.pile.find((p) => sim.isFree(p))!;
  expect(sim.feed(1, pick)).toBe(true);
  expect(sim.feed(1)).toBe(false);
  expect(sim.nextPick).toBe(pick);
});

it('counts every coin as ordered during the mid-round feast', () => {
  const sim = new CatBankSimulation(4);
  const seed = Array.from({ length: 40 }, (_, i) => i).find((s) => new GreedChallenge(new CatBankSimulation(1), s).event === 'feast')!;
  const game = new GreedChallenge(sim, seed);
  sim.feed(1);
  game.onFeed();
  const feastBites: boolean[] = [];
  let feastTime = 0;
  let biteInFeast = false;
  let cycle = sim.currentCycle;
  while (game.state === 'running') {
    if (game.feast) feastTime += DT;
    if (!sim.currentCycle && !sim.nextPick) {
      // 故意挑貓沒點的
      const p = sim.pile.find((c) => sim.isFree(c) && c.kind !== game.order) ?? sim.pile.find((c) => sim.isFree(c));
      if (p) sim.feed(1, p);
    }
    sim.step(DT);
    if (sim.currentCycle !== cycle) {
      cycle = sim.currentCycle;
      if (cycle) biteInFeast = game.feast;
    }
    game.step(DT);
    for (const n of game.drainNotes()) if (n.type === 'score' && biteInFeast) feastBites.push(n.ordered);
  }
  expect(feastTime).toBeCloseTo(13, 0);
  expect(feastBites.length).toBeGreaterThan(1);
  expect(feastBites.every(Boolean)).toBe(true);
});

it('never throws when greed is chosen late with a single coin left', () => {
  const sim = new CatBankSimulation(6);
  new GreedChallenge(sim, 6);
  while (!sim.settled) sim.step(DT);
  sim.pile.length = 1;
  sim.feed(1, sim.pile[0]);
  sim.requeue(2);
  expect(() => sim.step(DT)).not.toThrow();
  expect(sim.currentCycle?.plan.coins).toBe(1);
});

it('previews exactly the second coin that greed takes', () => {
  for (let seed = 1; seed < 30; seed++) {
    const sim = new CatBankSimulation(seed);
    new GreedChallenge(sim, seed);
    while (!sim.settled) sim.step(DT);
    const pick = sim.pile.find((p) => sim.isFree(p))!;
    const second = sim.partner(pick)!;
    sim.feed(2, pick);
    while (!sim.currentCycle) sim.step(DT);
    expect(sim.pile.includes(second)).toBe(false);
  }
});

it('gives everyone the same feast time on the same seed', () => {
  const at = (seed: number): number => new GreedChallenge(new CatBankSimulation(1), seed).feastAt;
  expect(at(20261226)).toBe(at(20261226));
  expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(at)).size).toBeGreaterThan(3);
});

it('rewards consecutive correct orders and resets on a wrong pick', () => {
  const sim = new CatBankSimulation(9);
  const game = new GreedChallenge(sim, 9);
  const chains: number[] = [];
  let cycle: unknown = null;
  for (let i = 0; i < 60 * 60 && chains.length < 5; i++) {
    if (!sim.currentCycle && sim.settled && !sim.nextPick && game.order) {
      const right = chains.length < 4;
      const p = sim.pile.find((c) => sim.isFree(c) && (c.kind === game.order) === right);
      game.want = 1;
      if (p && sim.feed(1, p)) game.onFeed();
    }
    sim.step(DT);
    game.step(DT);
    if (sim.currentCycle && sim.currentCycle !== cycle) {
      cycle = sim.currentCycle;
      chains.push(game.chain);
    }
  }
  expect(chains).toEqual([1, 2, 3, 4, 0]);
});

it('greed pays less once the cat is fed up', () => {
  const sim = new CatBankSimulation(2);
  const game = new GreedChallenge(sim, 2);
  sim.heat = 2;
  expect(game.greedMult).toBe(2);
  sim.heat = 3;
  expect(game.greedMult).toBeLessThan(2);
});

it('counts both greedy coins when both are what the cat ordered', () => {
  // 找一堆「貓點的那種旁邊就是同一種」的錢
  for (let seed = 1; seed < 60; seed++) {
    const sim = new CatBankSimulation(seed);
    const game = new GreedChallenge(sim, seed);
    while (!sim.settled || !game.order) {
      sim.step(DT);
      game.step(DT);
    }
    const p = sim.pile.find((c) => c.kind === game.order && sim.isFree(c) && sim.partner(c)?.kind === game.order);
    if (!p) continue;
    game.want = 2;
    sim.feed(2, p);
    game.onFeed();
    const scores: { ordered: boolean; fit: boolean }[] = [];
    while (scores.length < 2 && game.state !== 'over') {
      if (sim.phase === 'stuck' && sim.doorOpenness > 0.9) sim.poke();
      sim.step(DT);
      game.step(DT);
      for (const n of game.drainNotes()) if (n.type === 'score') scores.push(n);
    }
    expect(scores.map((n) => n.ordered && n.fit)).toEqual([true, true]);
    expect(game.matched).toBeNull();
    return;
  }
  throw new Error('no pair found');
});

it('the clock waits until the first coin is really picked up', () => {
  const sim = new CatBankSimulation(5);
  const game = new GreedChallenge(sim, 5);
  sim.feed(1);
  game.onFeed();
  while (!sim.currentCycle) {
    expect(game.timeLeft).toBe(60);
    sim.step(DT);
    game.step(DT);
  }
  for (let i = 0; i < 30; i++) {
    sim.step(DT);
    game.step(DT);
  }
  expect(game.timeLeft).toBeLessThan(60);
});

it('achievements need skill: an empty round earns none', () => {
  const game = new GreedChallenge(new CatBankSimulation(5), 5);
  expect(ACHIEVEMENTS.filter((a) => medalOf(a, game))).toEqual([]);
  game.onPoke('perfect');
  game.onPoke('perfect');
  game.onPoke('early');
  game.onPoke('perfect');
  expect(game.bestPerfectRun).toBe(2);
});

it('medals go up one level at a time', () => {
  const steady = ACHIEVEMENTS.find((a) => a.id === 'steady')!;
  const game = new GreedChallenge(new CatBankSimulation(5), 5);
  const levels = Array.from({ length: 18 }, () => (game.onPoke('perfect'), medalOf(steady, game)));
  expect(levels).toEqual(levels.map((_, k) => steady.goals.filter((n) => k + 1 >= n).length));
  expect(levels.at(-1)).toBe(3);
});

it('mashing the button never pays, however fast the door swings', () => {
  for (let heat = 0; heat <= 8; heat++) {
    const sim = new CatBankSimulation(3);
    new GreedChallenge(sim, 3);
    while (!sim.settled) sim.step(DT);
    sim.heat = heat;
    sim.feed(2);
    while (sim.phase !== 'stuck') sim.step(DT);
    let result = sim.poke();
    while (!result) {
      sim.step(DT);
      result = sim.poke();
    }
    expect(result).toBe('pinch');
  }
});

it('the event countdown runs from 13 to 1 and never shows zero or less', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const sim = new CatBankSimulation(seed);
    const game = new GreedChallenge(sim, seed);
    const shown = new Set<number>();
    while (game.state !== 'over') {
      if (!sim.currentCycle && !sim.queued && sim.settled && sim.feed(1)) game.onFeed();
      sim.step(DT);
      game.step(DT);
      if (game.eventOn) shown.add(Math.ceil(game.eventLeft));
    }
    expect(Math.max(...shown)).toBe(13);
    expect(Math.min(...shown)).toBe(1);
  }
});

it('the door never jumps while the player is waiting to poke, even when an event ends', () => {
  let ended = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const sim = new CatBankSimulation(seed);
    const game = new GreedChallenge(sim, seed);
    if (game.event !== 'tips') continue;
    let last = -1;
    let wasOn = false;
    for (let i = 0; i < 80 * 60 && game.state !== 'over'; i++) {
      if (!sim.currentCycle && !sim.queued && sim.settled && sim.feed(2)) game.onFeed();
      // 時段快結束時故意不戳，讓它在等門途中結束
      if (sim.phase === 'stuck' && !(game.eventOn && game.eventLeft < 4) && sim.doorOpenness > 0.92) sim.poke();
      sim.step(DT);
      game.step(DT);
      if (wasOn && !game.eventOn && sim.phase === 'stuck') ended++;
      wasOn = game.eventOn;
      const open = sim.phase === 'stuck' && sim.pinch === 0 ? sim.doorOpenness : -1;
      if (open >= 0 && last >= 0) expect(Math.abs(open - last)).toBeLessThan(0.16);
      last = open;
    }
  }
  expect(ended).toBeGreaterThan(3);
});

it('choosing the next coin early makes the show go faster', () => {
  const steps = (early: boolean): number => {
    const sim = new CatBankSimulation(8);
    new GreedChallenge(sim, 8);
    sim.feed(1);
    while (!sim.currentCycle) sim.step(DT);
    if (early) sim.feed(1);
    let n = 0;
    for (; sim.stats.cycles === 0; n++) sim.step(DT);
    return n;
  };
  expect(steps(true)).toBeLessThan(steps(false) * 0.8);
});

it('during the feast, switching flavours pays more even with a full order chain', () => {
  const score = (kinds: ('silver' | 'gold' | 'copper')[]): number => {
    const sim = new CatBankSimulation(8);
    let seed = 1;
    let game = new GreedChallenge(sim, seed);
    while (game.event !== 'feast') game = new GreedChallenge(sim, ++seed);
    game.state = 'running';
    game.timeLeft = game.feastAt - 0.5;
    game.chain = 3;
    for (const kind of kinds) {
      while (!sim.settled) sim.step(DT);
      sim.feed(1);
      while (!sim.currentCycle) sim.step(DT);
      sim.currentCycle.coinKinds[0] = kind;
      const cycles = sim.stats.cycles;
      while (sim.stats.cycles === cycles) {
        sim.step(DT);
        game.step(DT);
        game.timeLeft = game.feastAt - 0.5;
      }
    }
    return game.score;
  };
  // 銅幣面額最低，換著吃仍然贏過一直吃金幣以外的同一種
  expect(score(['silver', 'copper', 'silver'])).toBeGreaterThan(score(['silver', 'silver', 'silver']));
});

it('pausing while waiting for the door gives no free look at the timing', () => {
  const sim = new CatBankSimulation(3);
  new GreedChallenge(sim, 3);
  sim.feed(2);
  while (sim.phase !== 'stuck') sim.step(DT);
  while (sim.doorOpenness < 0.9) sim.step(DT);
  sim.restartDoor();
  expect(sim.doorOpenness).toBe(0);
  expect(sim.poke()).toBeNull();
});

it('the cat asks for two only when some coin would bring its twin along', () => {
  let twos = 0;
  for (let seed = 1; seed < 12; seed++) {
    const sim = new CatBankSimulation(seed);
    const game = new GreedChallenge(sim, seed);
    for (let i = 0; i < 60 * 40; i++) {
      if (!sim.currentCycle && sim.settled && sim.feed(1)) game.onFeed();
      sim.step(DT);
      game.step(DT);
      if (game.want !== 2 || !game.order || !sim.settled) continue;
      twos++;
      expect(sim.pile.some((c) => c.kind === game.order && sim.isFree(c) && sim.partner(c)?.kind === game.order)).toBe(true);
    }
  }
  expect(twos).toBeGreaterThan(1000);
});

it('the forgiven first pinch costs nothing but is still counted', () => {
  const game = new GreedChallenge(new CatBankSimulation(5), 5, 0);
  const time = game.timeLeft;
  game.onPoke('pinch');
  expect(game.pinches).toBe(1);
  expect(game.timeLeft).toBe(time);
  game.onPoke('pinch');
  expect(game.pinches).toBe(2);
  expect(game.timeLeft).toBeLessThan(time);
});

it('the no-pinch medal counts only pairs the cat asked for', () => {
  const clean = ACHIEVEMENTS.find((a) => a.id === 'clean')!;
  const game = new GreedChallenge(new CatBankSimulation(5), 5);
  game.greedy = 30;
  expect(medalOf(clean, game)).toBe(0);
  game.fitPairs = clean.goals[0];
  expect(medalOf(clean, game)).toBe(1);
  game.pinches = 1;
  expect(medalOf(clean, game)).toBe(0);
});

it('every day has a goal that can be reached whatever event the round draws', () => {
  for (let d = 20260101; d < 20260131; d++) expect(['feast', 'calm', 'tips']).not.toContain(dailyGoal(d).goal.id);
});

it('every rank title is reachable and thresholds only go up', () => {
  RANKS.forEach(([min, name], i) => {
    if (i) expect(min).toBeGreaterThan(RANKS[i - 1][0]);
    expect(rankOf(min)).toBe(name);
    expect(rankOf((RANKS[i + 1]?.[0] ?? 1e9) - 1)).toBe(name);
  });
});

it('free play never gets the same special event twice in a row', () => {
  let last: string | undefined;
  const seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const { event } = new GreedChallenge(new CatBankSimulation(i), freshDeal(last));
    expect(event).not.toBe(last);
    seen.add((last = event));
  }
  expect(seen.size).toBe(3);
});

it('swallowing the lucky coin cools the door down', () => {
  for (let seed = 1; seed < 40; seed++) {
    const sim = new CatBankSimulation(seed);
    const g = new GreedChallenge(sim, seed);
    let eating = false;
    for (let i = 0; i < 60 * 200 && g.state !== 'over'; i++) {
      if (!sim.currentCycle && !sim.nextPick && sim.settled && sim.pile.length) {
        if (eating) {
          expect(sim.heat).toBe(0);
          return;
        }
        const free = sim.pile.filter((c) => sim.isFree(c));
        const lucky = free.find((c) => c.kind === 'lucky');
        if (sim.feed(1, lucky ?? free[0])) {
          g.onFeed();
          eating = !!lucky;
          sim.heat = 5;
        }
      }
      sim.step(1 / 60);
      g.step(1 / 60);
    }
  }
  throw new Error('never reached a lucky coin');
});

it('how daring to be depends on how steady your hand is, when 1 or 2 are both fine', () => {
  const mean = (dare: number, jitter: number): number => Array.from({ length: 80 }, (_, i) => play(i + 1, { dare }, jitter).score).reduce((a, b) => a + b) / 80;
  // 手準：敢賭才高分，但每次都賭（9）也不是最好
  expect(mean(0.7, 0.03)).toBeGreaterThan(mean(0.2, 0.03) * 1.05);
  expect(mean(0.7, 0.03)).toBeGreaterThan(mean(9, 0.03) * 1.02);
  // 普通手感：挑著賭最好；手不穩：穩拿最好
  expect(mean(0.2, 0.4)).toBeGreaterThan(mean(0.7, 0.4) * 1.1);
  expect(mean(0, 0.8)).toBeGreaterThan(mean(0.7, 0.8) * 1.2);
}, 60000);

it('the big prize needs a perfect first poke, and a pinch loses the fit bonus too', () => {
  const run = (how: 'perfect' | 'pinch'): number => {
    const sim = new CatBankSimulation(5);
    const game = new GreedChallenge(sim, 5, 9);
    game.want = 0;
    let bet = false;
    let points = 0;
    for (let t = 0; t < 40; t += DT) {
      if (sim.phase === 'stuck' && sim.pinch === 0 && (bet || (how === 'perfect' ? sim.doorOpenness > 0.95 : sim.doorOpenness < 0.1))) {
        const r = sim.poke();
        if (r) game.onPoke(r);
      }
      if (game.state === 'ready') game.want = 0;
      const c = sim.pile.find((p) => sim.isFree(p) && p.kind === game.order && sim.partner(p)?.kind === game.order);
      if (game.state === 'ready' && c && sim.feed(2, c)) game.onFeed();
      sim.step(DT);
      game.step(DT);
      for (const n of game.drainNotes()) {
        if ('bet' in n && n.bet) bet = true;
        if (n.type === 'score') points += n.points;
      }
      if (points && !sim.currentCycle) break;
    }
    expect(bet).toBe(true);
    return points;
  };
  expect(run('perfect')).toBeGreaterThan(run('pinch') * 1.5);
});

it('newcomers get a smaller daily goal', () => {
  for (let day = 0; day < 12; day++) {
    const easy = dailyGoal(20261200 + day, 1200).at;
    expect(easy).toBeGreaterThan(0);
    const middle = dailyGoal(20261200 + day, 7000).at;
    expect(middle).toBeGreaterThan(easy);
    expect(middle).toBeLessThanOrEqual(dailyGoal(20261200 + day, 9000).at);
  }
});

it('goals grow smoothly with recent scores, no cliff', () => {
  for (let day = 0; day < 12; day++) {
    for (let form = 5000; form < 32000; form += 500) {
      const [a, b] = [dailyGoal(20261200 + day, form), dailyGoal(20261200 + day, form + 500)];
      expect(b.at).toBeGreaterThanOrEqual(a.at);
      expect(b.at - a.at).toBeLessThanOrEqual(a.goal.id === 'rich' ? 750 : 1);
    }
  }
});

it('every daily goal is easier than silver', () => {
  for (let day = 0; day < 12; day++) {
    const { goal, at } = dailyGoal(20261200 + day);
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(goal.goals[1]);
  }
});

it('never asks for a single coin while the banner says to be greedy', () => {
  let checked = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const sim = new CatBankSimulation(seed);
    const game = new GreedChallenge(sim, seed);
    if (game.event === 'feast') continue;
    for (let t = 0; game.state !== 'over' && t < 90; t += DT) {
      if (sim.phase === 'stuck') {
        const hit = sim.doorOpenness >= 0.9 ? sim.poke() : null;
        if (hit) game.onPoke(hit);
      } else if (sim.settled && !sim.nextPick) {
        const pick = sim.pile.find((c) => sim.isFree(c));
        if (pick && sim.feed(1, pick)) game.onFeed();
      }
      sim.step(DT);
      game.step(DT);
      // 時段開始後下一格才換菜
      if (!game.eventOn || game.eventLeft > 12.9 || !game.order || !sim.settled) continue;
      const pairs = sim.pile.some((c) => c.kind !== 'lucky' && sim.isFree(c) && sim.partner(c)?.kind === c.kind);
      if (!pairs) continue;
      checked++;
      expect(game.want).toBe(2);
    }
  }
  expect(checked).toBeGreaterThan(100);
});

it('the anything-goes window never breaks the match chain', () => {
  let checked = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const sim = new CatBankSimulation(seed);
    const game = new GreedChallenge(sim, seed);
    if (game.event !== 'feast') continue;
    let before = 0;
    for (let t = 0; game.state !== 'over' && t < 90; t += DT) {
      if (sim.phase === 'stuck') {
        const hit = sim.doorOpenness >= 0.9 ? sim.poke() : null;
        if (hit) game.onPoke(hit);
      } else if (sim.settled && !sim.nextPick) {
        const free = sim.pile.filter((c) => sim.isFree(c));
        const pick = game.feast ? free[0] : (free.find((c) => c.kind === game.order) ?? free[0]);
        if (pick && sim.feed(game.feast ? 2 : 1, pick)) game.onFeed();
      }
      sim.step(DT);
      game.step(DT);
      // 時段開始前就拿起來的那一口還是照菜單算
      if (game.eventLeft > 0 && game.eventLeft < 10) {
        checked++;
        expect(game.chain).toBeGreaterThanOrEqual(before);
      }
      before = game.chain;
    }
  }
  expect(checked).toBeGreaterThan(100);
});

it('a full temper never orders two, and a calm single is worth more the angrier the door', () => {
  const sim = new CatBankSimulation(5);
  const game = new GreedChallenge(sim, 5);
  for (let i = 0; i < 200; i++) sim.step(1 / 60);
  game.step(0);
  game.want = 0;
  sim.heat = 1;
  const low = game.soothe;
  sim.heat = 3;
  expect(low).toBeGreaterThan(0);
  expect(game.soothe).toBeGreaterThan(low);
  for (let i = 0; i < 60; i++) {
    game.order = null;
    game.step(0);
    expect(game.want).toBe(1);
  }
});

it('deals the same menu however often a frame is checked, even while the table is empty', () => {
  // 多檢查幾次等於幀率更高；玩家動作的時間點固定，才不會把「剛好差一格點下去」算成抽籤不公平
  const menu = (seed: number, extra: number): string => {
    const sim = new CatBankSimulation(seed);
    const game = new GreedChallenge(sim, seed);
    const orders: string[] = [];
    let last: string | null = null;
    for (let i = 0; i < 60 * 50; i++) {
      if (sim.settled && !sim.nextPick && sim.pile.length && sim.feed(1, sim.pile.find((c) => sim.isFree(c)))) game.onFeed();
      sim.step(1 / 60);
      game.step(1 / 60);
      for (let k = 0; k < extra; k++) game.step(0);
      if (game.order && game.order !== last) orders.push(`${game.order}${game.want}`);
      last = game.order;
    }
    return orders.join();
  };
  for (let seed = 1; seed <= 12; seed++) expect(menu(seed, 3)).toBe(menu(seed, 0));
});

it('a calm round-one bite never burns the lucky multiplier', () => {
  const sim = new CatBankSimulation(5);
  const game = new GreedChallenge(sim, 5, 0);
  game.charged = true;
  Object.defineProperty(sim, 'calm', { get: () => true, set: () => undefined });
  for (let i = 0; i < 600 && !sim.currentCycle; i++) {
    if (sim.settled && sim.feed(2)) game.onFeed();
    sim.step(1 / 60);
    game.step(1 / 60);
  }
  expect(sim.currentCycle?.plan.coins).toBe(2);
  expect(game.charged).toBe(true);
});

it('a last jam nobody pokes earns no greedy reward', () => {
  const finish = (poke: boolean): number => {
    const sim = new CatBankSimulation(5);
    const g = new GreedChallenge(sim, 5);
    const dt = 1 / 60;
    let before = -1;
    for (let i = 0; i < 60 * 120 && g.state !== 'over'; i++) {
      if (g.state !== 'last' && !sim.currentCycle && sim.settled) {
        // 前面都空等，只在最後兩秒貪心一次
        if (g.state === 'ready' || g.timeLeft < 2) sim.feed(g.state === 'ready' ? 1 : 2) && g.onFeed();
      }
      if (g.state === 'last' && before < 0) before = g.score;
      if (poke && g.state === 'last' && sim.phase === 'stuck' && sim.doorOpenness > 0.6) {
        const r = sim.poke();
        if (r) g.onPoke(r);
      }
      sim.step(dt);
      g.step(dt);
    }
    expect(g.state).toBe('over');
    return g.score - before;
  };
  const lazy = finish(false);
  expect(lazy).toBeGreaterThan(0);
  expect(finish(true)).toBeGreaterThan(lazy * 1.8);
});

it('the round still ends when someone keeps mashing after time is up', () => {
  const sim = new CatBankSimulation(3);
  const game = new GreedChallenge(sim, 3);
  let t = 0;
  for (; game.state !== 'over' && t < 100; t += DT) {
    if (sim.phase === 'stuck') {
      // 每秒亂點六下
      if (Math.floor(t * 6) !== Math.floor((t - DT) * 6)) {
        const r = sim.poke();
        if (r) game.onPoke(r);
      }
    } else if (!sim.nextPick && sim.settled && sim.pile.length && (game.state === 'ready' || game.state === 'running') && sim.feed(2, sim.pile.find((p) => sim.isFree(p))!)) game.onFeed();
    sim.step(DT);
    game.step(DT);
  }
  expect(t).toBeLessThan(80);
});

it('a forgiven pinch keeps the big prize on the line', () => {
  const sim = new CatBankSimulation(5);
  const game = new GreedChallenge(sim, 5, 9, true);
  const inner = game as unknown as { bet: boolean; fit: number; rookie: boolean };
  inner.rookie = inner.bet = true;
  inner.fit = 13;
  game.onPoke('pinch');
  expect([inner.bet, inner.fit]).toEqual([true, 13]);
  game.onPoke('perfect');
  expect(inner.fit).toBeGreaterThan(13);
});

it('the lucky multiplier only covers the very next bite', () => {
  const sim = new CatBankSimulation(5);
  const game = new GreedChallenge(sim, 5);
  while (!sim.settled) sim.step(DT);
  game.step(DT);
  game.charged = true;
  sim.feed(1, sim.pile.find((c) => c.kind !== 'lucky' && sim.isFree(c))!);
  game.onFeed();
  for (let i = 0; i < 60 && !sim.currentCycle; i++) sim.step(DT);
  game.step(DT);
  expect(game.charged).toBe(false);
});
