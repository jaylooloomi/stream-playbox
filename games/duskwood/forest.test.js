import { apply, rollTurn, next } from './rules.js';
import { it, expect } from 'vitest';
import { forest, shift, drift } from './forest.js';
import { connected, resolve } from './rules.js';
it('keeps a bounded connected battlefield through 1200 shifts', () => {
  const s = forest(900);
  for (let i = 0; i < 1200; i++) {
    shift(s, [9, 9, -1, 1][i % 4]);
    if (
      !connected(s.walls) ||
      s.units.some((u) => s.walls.has(u.p)) ||
      new Set(s.units.map((u) => u.p)).size !== s.units.length ||
      [...s.terrain.keys(), ...s.danger, ...s.units.map((u) => u.p)].some(
        (i) => i < 0 || i >= 63,
      )
    )
      throw Error('invalid shift ' + i);
  }
  expect(s.depth).toBe(600);
});
it('carries party forward, removes old edge and replaces defeated guards', () => {
  const s = forest(45);
  s.units = s.units.slice(0, 2);
  s.terrain = new Map([
    [12, 7],
    [55, 7],
  ]);
  shift(s, 9);
  expect(s.terrain.get(21)).toBe(7);
  expect(s.terrain.has(64)).toBe(false);
  expect(s.units[1].p).toBe(27);
  for (let i = 0; i < 3; i++) shift(s, 9);
  expect(s.units.length).toBe(3);
  s.units[0].p = 8;
  s.count = 3;
  resolve(s);
  expect(s.win).toBe('');
});
it('changes cover without pushing units or wrapping terrain', () => {
  const s = forest(99);
  s.terrain = new Map([
    [31, 1],
    [8, 2],
  ]);
  const positions = s.units.map((u) => u.p);
  shift(s, 1);
  expect(s.units.map((u) => u.p)).toEqual(positions);
  expect(s.walls.has(32)).toBe(true);
  s.round = 2;
  expect(Math.abs(drift(s, 1, false)[0])).toBe(1);
  s.wind = false;
  expect(drift(s, 1, false)).toEqual([]);
});
it('heals the expedition without exceeding maximum HP', () => {
  const s = forest(25);
  s.units[0].hp = 6;
  s.walls.delete(37);
  rollTurn(s, () => 0);
  s.terrain.set(37, 7);
  apply(s, { u: s.units[0], p: 37 });
  expect(s.units.map((u) => u.hp)).toEqual([8, 7, 10, 7]);
  expect(s.count).toBe(1);
});
it('requires dice in solo play and skips eliminated guards', () => {
  const s = forest(7);
  s.units = s.units.slice(0, 2);
  expect(apply(s, { u: s.units[0], p: 37 })).toBe(false);
  expect(rollTurn(s, () => 0.99)).toBe(true);
  expect(s.ap).toBe(4);
  next(s);
  expect([s.roll, s.side, s.round]).toEqual([0, 0, 2]);
});
it('keeps both forest peers in sync through rolls, passing and shifts', () => {
  const games = [forest(82, true), forest(82, true)];
  for (let i = 0; i < 12; i++) {
    for (const s of games) {
      const round = s.round;
      rollTurn(s, () => 0.5);
      next(s);
      for (const delta of drift(s, round, true)) shift(s, delta);
    }
    const state = ({ rng, ...rest }) => rest;
    expect(state(games[0])).toEqual(state(games[1]));
  }
  expect(games[0].depth).toBe(12);
});
it('red can heal its own team and eliminated units do not respawn in duels', () => {
  const s = forest(21, true);
  s.side = 1;
  s.units = s.units.slice(0, 3);
  s.units[2].hp = 5;
  s.units[0].hp = 4;
  s.walls.delete(25);
  s.terrain.set(25, 7);
  rollTurn(s, () => 0);
  apply(s, { u: s.units[2], p: 25 });
  expect(s.units.map((u) => u.hp)).toEqual([4, 7, 7]);
  s.wind = false;
  expect(drift(s, 0, true)).toEqual([9]);
  for (let i = 0; i < 8; i++) shift(s, 9);
  expect(s.units.length).toBe(3);
});
