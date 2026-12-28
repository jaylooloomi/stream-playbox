import { expect, it } from 'vitest';
import { ARENAS, ARENA_IDS } from './arenas';
import { DT, Duel, NO_INPUT, PERFECT_PULL } from './duel';
import { TOP_IDS, TOPS } from './specs';

it('straight launches meet within two seconds in at least 95% of unsteered openings', () => {
  let hits = 0;
  let total = 0;
  for (const arena of ARENA_IDS) for (const a of TOP_IDS) for (const b of TOP_IDS) {
    for (const pull of [0.55, PERFECT_PULL]) for (let seed = 1; seed <= 5; seed++) {
      const d = new Duel(ARENAS[arena], [TOPS[a], TOPS[b]], seed);
      for (const who of [0, 1]) d.launch(who, { pull, aim: 0 });
      for (let i = 0; i < 2 / DT && !d.tops[0].hits; i++) d.step([NO_INPUT, NO_INPUT]);
      if (d.tops[0].hits) hits++;
      total++;
    }
  }
  expect(hits / total).toBeGreaterThanOrEqual(0.95);
});

it('allows angled launches to evade the first centre clash', () => {
  const d = new Duel(ARENAS.bowl, [TOPS.ember, TOPS.wok], 42);
  for (const who of [0, 1]) d.launch(who, { pull: PERFECT_PULL, aim: 0.9 });
  for (let i = 0; i < 1 / DT; i++) d.step([NO_INPUT, NO_INPUT]);
  expect(d.tops[0].hits).toBe(0);
});

it('offers symmetric, reproducible attack and defence options only in item-enabled deciders', () => {
  const make = (items: boolean, final: boolean) => new Duel(ARENAS.bowl, [TOPS.ember, TOPS.wok], 42, items, final);
  expect(make(false, true).items).toEqual([]);
  expect(make(true, false).items).toEqual([]);
  const duel = make(true, true);
  expect(duel.items).toEqual(make(true, true).items);
  expect(duel.items.map(item => item.id)).toEqual(['spark', 'charm']);
  expect(duel.items[0].z).toBe(-duel.items[1].z);
  for (const item of duel.items) {
    const [a, b] = duel.tops.map(t => Math.hypot(t.x - item.x, t.z - item.z));
    expect(a).toBeCloseTo(b);
  }
  for (const who of [0, 1]) duel.launch(who, { pull: PERFECT_PULL, aim: 0.4 });
  for (let i = 0; i < 1 / DT; i++) duel.step([NO_INPUT, NO_INPUT]);
  expect(duel.items).toHaveLength(0);
  expect(duel.tops.some(t => t.sparkT > 0)).toBe(true);
  expect(duel.tops.some(t => t.charmT > 0)).toBe(true);
});
