import { expect, it } from 'vitest';
import { forest, shift } from './forest.js';
import { apply, rollTurn, damage, reach } from './rules.js';
import {
  embark,
  loadRun,
  saveRun,
  offers,
  buy,
  layer,
  trigger,
} from './expedition.js';
it('supports 66 distinct parties and eight dice without changing another board', () => {
  let n = 0;
  for (let a = 0; a < 12; a++)
    for (let b = a + 1; b < 12; b++) {
      n++;
      for (let die = 0; die < 8; die++) {
        const s = embark(forest(31), [a, b], die);
        rollTurn(s, () => 0);
        expect(s.run.rolls).toBe(1);
        expect(s.ap).toBeGreaterThanOrEqual(2);
        expect(forest(31).run).toBeUndefined();
      }
    }
  expect(n).toBe(66);
  expect(() => embark(forest(1), [0, 0], 0)).toThrow();
});
it('replays the terrain stream through a save and consumes purchases once', () => {
  const s = embark(forest(72), [0, 4], 1);
  const events = new Set(),
    items = new Set();
  for (let i = 0; i < 160; i++) {
    const t = loadRun(saveRun(s));
    for (let j = 0; j < 4; j++) {
      shift(s, 9);
      shift(t, 9);
    }
    layer(s);
    layer(t);
    expect(JSON.parse(saveRun(t))).toEqual(JSON.parse(saveRun(s)));
    events.add(s.run.event);
    s.run.coins += 3;
    const id = offers(s)[0] ?? -1;
    expect(buy(s, id)).toBe(true);
    expect(buy(s, id)).toBe(false);
    if (id !== -1) items.add(id);
  }
  expect(events.size).toBe(10);
  expect(items.size).toBe(30);
  for (let i = 0; i < 5; i++) trigger(s, i);
  expect(s.units[0].ward).toBe(true);
});
it('ranger pierces shields and revival restores the missing slot', () => {
  const s = embark(forest(1), [6, 2], 0);
  const [u, m, v] = s.units;
  expect(reach(m)).toBe(4);
  v.shield = true;
  expect(damage(m, v)).toBe(2);
  v.shield = false;
  v.p = 37;
  v.hp = 1;
  s.units = [u, v];
  rollTurn(s, () => 0);
  apply(s, { u, v });
  expect(s.units.find((t) => t.role === 2)?.hp).toBe(3);
});

import { moves, legalStep } from './rules.js';
it('blinks across a wall but never into walls or occupied tiles', () => {
  const s = embark(forest(1), [4, 11], 1);
  const u = s.units[0];
  s.walls = new Set([37, 45]);
  const draws = [0, 0.99];
  rollTurn(s, () => draws.shift());
  expect(s.roll).toBe(6);
  expect(moves(s, u).get(38)).toEqual([38]);
  expect(legalStep(s, { u, p: 38 })).toBe(true);
  expect(legalStep(s, { u, p: 18 })).toBe(false);
  expect(legalStep(s, { u, p: 45 })).toBe(false);
});
