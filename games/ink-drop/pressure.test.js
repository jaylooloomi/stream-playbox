import { expect, it } from 'vitest';
import { createPair, exhibitionPace, tick } from './duel';
import { poseFor } from './mascot';
import { pressure, receipt } from './pressure';

it('builds tension in stages, with additional pressure from a close score or incoming rows', () => {
  const boards = createPair(0, 37);
  const stages = [60000, 18000, 8000].map((left) => {
    const heat = pressure(boards, left);
    return poseFor(boards[0], 0, null, [], heat);
  });
  expect(stages).toEqual(['idle', 'focus', 'rush']);
  const close = pressure(boards, 15000);
  boards[1].score = 500;
  expect(pressure(boards, 15000)).toBeLessThan(close);
  boards[0].pending = 1;
  expect(pressure(boards, 15000)).toBeGreaterThan(close);
  expect(pressure(boards, 0)).toBe(1);
});

it('reports only the resolved rows, including partial defense', () => {
  expect(receipt({ blocked: 2, rise: 1 })).toBe('抵銷 2 行 · ↑ 頂高 1 行');
  expect(receipt({ blocked: 0, rise: 3 })).toBe('↑ 頂高 3 行');
  expect(receipt({ blocked: 1, rise: 0 })).toBe('抵銷 1 行');
});

it('accelerates both exhibition players on the clock, never the solo opponent', () => {
  expect(exhibitionPace(60000)).toBe(exhibitionPace(18000));
  expect(exhibitionPace(15000)).toBeGreaterThan(exhibitionPace(8000));
  expect(exhibitionPace(8000)).toBeGreaterThan(exhibitionPace(0));
  for (const mode of [0, 1]) {
    const pair = createPair(mode, 40);
    pair[1].score = 4000;
    for (const b of pair) {
      b.path = [];
      b.speed = 100;
      b.elapsed = 30;
    }
    tick(pair, 20, [false, false]);
    expect(pair.map((b) => b.y)).toEqual(mode ? [0, 0] : [1, 1]);
  }
});
