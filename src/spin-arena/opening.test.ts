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
