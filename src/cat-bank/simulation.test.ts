import { describe, expect, it } from 'vitest';
import { SeededRng } from '../engine/prng';
import { buildCycle, CoinRest, createPlan, JAM_Z, neutralPose, Pose } from './choreography';
import { COIN_H, COIN_R, DECK_Y, DOOR_X, SLOT_W, SLOT_Z } from './layout';
import { CatBankSimulation } from './simulation';

const DT = 1 / 60;
const rest = (x: number): CoinRest => ({ x, y: 0.025, z: 2.4, rx: 0, ry: 0, rz: 0, kind: 'silver' });
const make = (seed: number, coins: 1 | 2) => {
  const rng = new SeededRng(seed);
  return buildCycle(rng, createPlan(rng, coins), coins === 1 ? [rest(1)] : [rest(1), rest(1.2)]);
};

describe('CatBankSimulation', () => {
  it('places each stacked coin with its center of mass over the coin below', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const { pile } = new CatBankSimulation(seed);
      for (const coin of pile) {
        if (coin.y < COIN_H) continue;
        expect(pile.some((below) =>
          Math.abs(coin.y - below.y - COIN_H) < 1e-6 &&
          Math.hypot(coin.x - below.x, coin.z - below.z) <= COIN_R
        )).toBe(true);
      }
    }
  });

  it('keeps the stack in order as coins land and bounce during a refill', () => {
    const sim = new CatBankSimulation(5);
    sim.auto = false;
    const lift = () => sim.pile.map((_, i) => sim.pileLift(i));
    let prev = lift();
    let smallestGap = Infinity;
    let largestJump = 0;
    while (!sim.settled) {
      sim.step(DT);
      const now = lift();
      sim.pile.forEach((a, i) => {
        largestJump = Math.max(largestJump, Math.abs(now[i] - prev[i]));
        for (let j = 0; j < i; j++) {
          const b = sim.pile[j];
          if (Math.hypot(a.x - b.x, a.z - b.z) < COIN_R * 2)
            smallestGap = Math.min(smallestGap, (a.y + now[i]) - (b.y + now[j]));
        }
      });
      prev = now;
    }
    expect(smallestGap).toBeGreaterThanOrEqual(COIN_H - 1e-6);
    expect(largestJump).toBeLessThan(0.5);
    expect(prev.every((v) => v === 0)).toBe(true);
  });

  it('keeps the door shut and the cat inside until the coins are on the tray', () => {
    for (const coins of [1, 2] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const cycle = make(seed, coins);
        const drops = cycle.events.filter((e) => e.name === 'drop').map((e) => e.t);
        expect(drops.length).toBeGreaterThan(0);
        for (let t = 0; t <= Math.max(...drops); t += DT) {
          const p = cycle.pose(t);
          expect([p.door, p.cat]).toEqual([0, 0]);
        }
      }
    }
  });

  it('loops forever unattended: 30 simulated minutes without stalling', () => {
    const sim = new CatBankSimulation(7);
    let sinceCycle = 0;
    let last = 0;
    let longest = 0;
    for (let i = 0; i < 30 * 60 * 60; i++) {
      sim.step(DT);
      sinceCycle = sim.stats.cycles === last ? sinceCycle + DT : 0;
      last = sim.stats.cycles;
      longest = Math.max(longest, sinceCycle);
    }
    expect(longest).toBeLessThan(25);
    expect(sim.stats.cycles).toBeGreaterThan(150);
    expect(sim.stats.jams / sim.stats.cycles).toBeGreaterThan(0.3);
    expect(sim.stats.jams / sim.stats.cycles).toBeLessThan(0.37);
  });

  it('eats exactly every coin it is given', () => {
    const sim = new CatBankSimulation(11);
    while (sim.stats.cycles < 60) sim.step(DT);
    expect(sim.stats.eaten).toBe(sim.stats.cycles + sim.stats.jams);
  });

  it('replays identically for the same seed and differs for another', () => {
    const run = (seed: number): string => {
      const sim = new CatBankSimulation(seed);
      const log: string[] = [];
      for (let i = 0; i < 3000; i++) {
        sim.step(DT);
        if (i % 50 === 0) log.push(JSON.stringify([sim.pose(), sim.coins()]));
      }
      return log.join();
    };
    expect(run(5)).toBe(run(5));
    expect(run(5)).not.toBe(run(6));
  });

  it('coins never pass through each other or the pile, and nothing in the pile floats', () => {
    const bad: string[] = [];
    const flatHit = (a: { x: number; y: number; z: number }, b: typeof a): boolean =>
      Math.hypot(a.x - b.x, a.z - b.z) < COIN_R * 2 - 0.03 && Math.abs(a.y - b.y) < COIN_H * 0.6;
    for (let seed = 1; seed <= 20; seed++) {
      const sim = new CatBankSimulation(seed);
      // 選好但手還沒抽走的那幾枚，仍然撐著上面的
      let before = [...sim.pile];
      let propping: typeof before = [];
      for (let i = 0; i < 60 * 120; i++) {
        sim.step(DT);
        const gone = before.filter((c) => !sim.pile.includes(c));
        if (gone.length && gone.length < 3) propping = gone;
        if (sim.drainEvents().includes('pick')) propping = [];
        before = [...sim.pile];
        const held = sim.coins().map((c) => c.pose);
        const at = `seed ${seed} frame ${i}`;
        if (held.length === 2 && held.every((c) => c.y > DECK_Y - 0.05) && flatHit(held[0], held[1])) bad.push(`pair ${at}`);
        for (const c of held) if (sim.pile.some((q, n) => flatHit(c, { ...q, y: q.y + sim.pileLift(n) }))) bad.push(`pile ${at}`);
        for (const q of sim.pile) {
          const supported = [...sim.pile, ...propping].some(
            (r) => Math.abs(q.y - r.y - COIN_H) < 1e-6 && Math.hypot(q.x - r.x, q.z - r.z) < COIN_R * 2
          );
          if (q.y > COIN_H * 0.6 && !supported) bad.push(`floating ${at}`);
        }
      }
    }
    expect(bad.slice(0, 3)).toEqual([]);
    // 每一格都要重算硬幣姿態與支撐（共 20 局、每局 120 秒演出），單獨約 4 秒；整套並行跑時會超過預設 5 秒
  }, 20_000);

  it('the endless show reaches all over the table, buried coins included', () => {
    let buried = 0;
    const xs: number[] = [];
    for (let seed = 1; seed <= 10; seed++) {
      const sim = new CatBankSimulation(seed);
      let last: unknown = null;
      for (let i = 0; i < 60 * 120; i++) {
        sim.step(DT);
        const c = sim.currentCycle;
        if (!c || c === last) continue;
        last = c;
        xs.push(c.coins(0)[0].x);
        if (c.plan.dig) buried++;
      }
    }
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(3);
    expect(buried / xs.length).toBeGreaterThan(0.15);
  });

  it('manual mode waits for the player when idle and when jammed', () => {
    const sim = new CatBankSimulation(3);
    sim.auto = false;
    for (let i = 0; i < 600; i++) sim.step(DT);
    expect(sim.phase).toBe('idle');
    expect(sim.act(2)).toBe(true);
    let guard = 0;
    while (sim.phase !== 'stuck' && guard++ < 5000) sim.step(DT);
    for (let i = 0; i < 1200; i++) sim.step(DT);
    expect(sim.phase).toBe('stuck');
    expect(sim.stats.eaten).toBe(0);
    guard = 0;
    while (sim.stats.cycles === 0 && guard++ < 9000) {
      if (sim.phase === 'stuck') sim.act();
      sim.step(DT);
    }
    expect(sim.stats).toEqual({ eaten: 2, jams: 1, cycles: 1 });
  });
});

describe('cycle choreography', () => {
  it('starts and ends on the same neutral pose so the loop seam is invisible', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const c = make(seed, seed % 2 ? 1 : 2);
      const n = neutralPose();
      const end = c.pose(c.duration);
      for (const k of Object.keys(n) as (keyof Pose)[]) {
        expect(c.pose(0)[k]).toBeCloseTo(n[k], 6);
        expect(end[k], `${seed} ${k}`).toBeCloseTo(n[k], 6);
      }
    }
  });

  it('never teleports: hand, paw and coins move smoothly every frame', () => {
    let hand = 0;
    let paw = 0;
    let coin = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const c = make(seed, seed % 2 ? 1 : 2);
      let p = c.pose(0);
      let q = c.coins(0);
      for (let t = DT; t <= c.duration; t += DT) {
        const p2 = c.pose(t);
        const q2 = c.coins(t);
        hand = Math.max(hand, Math.hypot(p2.hx - p.hx, p2.hy - p.hy, p2.hz - p.hz));
        paw = Math.max(paw, Math.hypot(p2.px - p.px, p2.py - p.py, p2.pz - p.pz));
        q2.forEach((b, i) => {
          coin = Math.max(coin, Math.hypot(b.x - q[i].x, b.y - q[i].y, b.z - q[i].z));
        });
        p = p2;
        q = q2;
      }
    }
    expect(hand).toBeLessThan(0.75);
    expect(paw).toBeLessThan(0.3);
    expect(coin).toBeLessThan(0.35);
  });

  it('one coin fits through the slot, two side by side physically cannot', () => {
    expect(COIN_R * 2).toBeLessThan(SLOT_W);
    expect(COIN_R * 4).toBeGreaterThan(SLOT_W);
    for (let seed = 1; seed <= 100; seed++) {
      const c = make(seed, 2);
      const wedged = c.coins(c.gates[0].t);
      for (const w of wedged) expect(Math.abs(w.z - JAM_Z)).toBeLessThan(0.03);
      expect(Math.abs(wedged[0].x - wedged[1].x) + COIN_R * 2).toBeGreaterThan(SLOT_W);
    }
  });

  it('coins never clip through the guide rails', () => {
    let widest = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const c = make(seed, seed % 2 ? 1 : 2);
      for (let t = 0; t <= c.duration; t += DT) {
        for (const w of c.coins(t)) {
          if (w.z < SLOT_Z && w.y > 0.55 && w.y < 0.75) {
            widest = Math.max(widest, Math.abs(w.x - DOOR_X) + COIN_R);
          }
        }
      }
    }
    expect(widest).toBeLessThan(SLOT_W / 2 + 0.02);
  });

  it('only jams with two coins, and only frees them after a push', () => {
    for (let seed = 1; seed <= 60; seed++) {
      expect(make(seed, 1).gates).toHaveLength(0);
      const c = make(seed, 2);
      expect(c.gates).toHaveLength(c.plan.pokes);
      const lastGate = c.gates[c.gates.length - 1].t;
      expect(c.events.filter((e) => e.name === 'clink').every((e) => e.t > lastGate)).toBe(true);
    }
  });
});

it('a rest between cycles really holds the next hand back', () => {
  const sim = new CatBankSimulation(3);
  while (!sim.currentCycle) sim.step(1 / 60);
  while (sim.currentCycle) sim.step(1 / 60);
  sim.rest(4.8);
  let t = 0;
  while (!sim.currentCycle) {
    sim.step(1 / 60);
    t += 1 / 60;
  }
  expect(t).toBeGreaterThan(4.7);
});
