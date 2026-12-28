import { it, expect } from 'vitest';
import { cpuAction } from './cpu.js';
import {
  random,
  createDuel,
  choose,
  apply,
  rollTurn,
  next,
  legalStep,
} from './rules.js';
it.each([0, 1, 2, 3])(
  'level %i completes legal games without mutating the board during planning',
  (level) => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = createDuel(seed),
        rng = random(seed);
      for (let i = 0; !s.win && i < 260; i++) {
        if (!s.roll) {
          expect(cpuAction(s, level)).toBeUndefined();
          rollTurn(s, rng);
        }
        let step;
        if (s.side) {
          const old = s.rng;
          s.rng = () => {
            throw Error('read future events');
          };
          const state = JSON.stringify([s, [...s.terrain]]);
          step = cpuAction(s, level, rng);
          expect(JSON.stringify([s, [...s.terrain]])).toBe(state);
          s.rng = old;
        } else {
          expect(cpuAction(s, level)).toBeUndefined();
          step = choose({ ...s, rng });
        }
        if (step) {
          expect(legalStep(s, step)).toBe(true);
          apply(s, step);
        } else next(s);
        expect(s.attacks).toBeLessThanOrEqual(2);
      }
      expect(s.win).toBeTruthy();
    }
  },
  15000,
);
it('takes a winning hit and respects the attack cap', () => {
  const s = createDuel(10);
  s.side = 1;
  s.units = [
    { p: 30, hp: 2, team: 0 },
    { p: 31, hp: 7, team: 1, mage: true },
  ];
  rollTurn(s, () => 0.99);
  for (const level of [1, 2, 3]) {
    expect(cpuAction(s, level).v).toBe(s.units[0]);
  }
  s.attacks = 2;
  expect(cpuAction(s, 3)?.v).toBeUndefined();
});
it('nightmare retreats out of a lethal double strike after spending both attacks', () => {
  const s = createDuel(4);
  Object.assign(s, {
    side: 1,
    roll: 5,
    attacks: 2,
    ap: 1,
    terrain: new Map(),
    walls: new Set(),
    danger: [],
    units: [
      { team: 0, p: 30, hp: 10, mage: false },
      { team: 1, p: 32, hp: 5, mage: true },
    ],
  });
  const move = cpuAction(s, 3, () => 0.5);
  expect([23, 33, 41]).toContain(move.p);
  expect(cpuAction(s, 1, () => 0.5)).toBeUndefined();
});
