import { it, expect } from 'vitest';
import { forecast, threats } from './tactics.js';
import { forest, advances } from './forest.js';
import { apply, create, rollTurn, moves, targets } from './rules.js';

it('forecasts legal moves without touching state or drawing randomness', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = forest(seed, true);
    rollTurn(s, () => .99);
    s.rng = () => { throw Error('preview drew randomness'); };
    const before = JSON.stringify(s);
    for (const u of s.units.filter(v => v.team === s.side)) {
      for (const [i, route] of moves(s, u)) {
        const plan = forecast(s, u, i);
        if (!route.length || route.length > s.ap) expect(plan).toBeNull();
        else {
          expect(plan.route).toEqual(route);
          expect(plan.left).toBe(s.ap - route.length);
          expect(plan.danger).toBe(s.danger.includes(i));
        }
      }
    }
    expect(JSON.stringify(s)).toBe(before);
  }
});
it('respects walls for movement and uses the live attack range including magic', () => {
  const s = create(1, true);
  const [u, v] = [s.units[0], s.units[3]];
  s.units = [u, v];
  u.p = 30; v.p = 33;
  s.walls = new Set([31]);
  expect(threats(s).has(31)).toBe(false);
  expect(threats(s).has(30)).toBe(targets(s, v).includes(u));
  expect(forecast(s,u,31)).toBeNull();
  expect(forecast(s,u,33)).toBeNull();
});
it('matches shielded damage and enforces the attack limit', () => {
  const s = forest(4,true);
  const u = s.units.find(v => v.team === s.side);
  const v = s.units.find(v => v.team !== s.side);
  v.p = u.p + (u.team ? -1 : 1);
  v.shield = true;
  expect(forecast(s,u,v.p)).toBeNull();
  rollTurn(s, () => .99);
  for (let n=0;n<2;n++) {
    const plan = forecast(s,u,v.p);
    apply(s,{u,v});
    expect(plan.hp).toBe(v.hp);
    expect(plan.left).toBe(s.ap);
  }
  expect(forecast(s,u,v.p)).toBeNull();
});
it('warns on entry into the advancing strip, never on sideways steps or guards', () => {
  const s = forest(1);
  rollTurn(s, () => .99);
  s.walls.clear();
  const u = s.units[0];
  u.p = 37;
  expect(forecast(s,u,19).forward).toBe(true);
  expect(forecast(s,u,28).forward).toBe(false);
  expect(advances(s,u,19,20)).toBe(false);
  expect(advances(s,s.units[2],28,19)).toBe(false);
});

import { zone, biomes, edgeItem } from './biomes.js';
import { shift } from './forest.js';
it('cycles all eight climates with distinct terrain weights, keeping scores in range', () => {
  expect(new Set(biomes.map(b => b[6].join(','))).size).toBe(8);
  for (let seed=0; seed<8; seed++) {
    const s=forest(seed);
    const zones=new Set();
    for(let n=0;n<64;n++) {
      const region=zone(seed,s.depth);
      expect(biomes[region][5]).toBeLessThan(5);
      expect(edgeItem(region,.99)).toBe(0);
      zones.add(region);
      shift(s,9);
    }
    expect(zones.size).toBe(8);
    expect(zone(seed,s.depth)).toBe(zone(seed,0));
  }
});
