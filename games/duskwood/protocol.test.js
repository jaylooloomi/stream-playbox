import { it, expect } from 'vitest';
import { createDuel, rollTurn } from './rules.js';
import { validCommand } from './protocol.js';
it('only accepts host dice and rejects duplicate and out-of-order rolls', () => {
  const s = createDuel(5);
  const m = { type: 'dice', face: 6, seq: 3 };
  expect(validCommand(s, m, 3, 1)).toBe(true);
  expect(validCommand(s, m, 3, 0)).toBe(false);
  expect(validCommand(s, m, 4, 1)).toBe(false);
  for (const face of [0, 7, 2.1, '3'])
    expect(validCommand(s, { ...m, face }, 3, 1)).toBe(false);
  rollTurn(s);
  expect(validCommand(s, m, 3, 1)).toBe(false);
});
it('checks side, legal movement and attack cap on received moves', () => {
  const s = createDuel(3),
    team = 1 - s.side;
  const u = s.units.find((t) => t.team === s.side);
  const v = s.units.find((t) => t.team === team);
  u.p = 30;
  v.p = 31;
  const m = { type: 'move', from: 30, to: 31, seq: 0 };
  expect(validCommand(s, m, 0, team)).toBe(false);
  rollTurn(s);
  expect(validCommand(s, m, 0, team)).toBe(true);
  expect(validCommand(s, m, 0, s.side)).toBe(false);
  expect(validCommand(s, { ...m, to: 62 }, 0, team)).toBe(false);
  s.attacks = 2;
  expect(validCommand(s, m, 0, team)).toBe(false);
  expect(validCommand(s, { type: 'pass', seq: 0 }, 0, team)).toBe(true);
});
