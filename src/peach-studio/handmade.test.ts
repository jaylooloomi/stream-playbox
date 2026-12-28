import { expect, it } from 'vitest';
import { footprint } from './collage';
import { caseGrid, handmadeCase, maxStickers, peelAt, pose, steadyMoves } from './handmade';
import { lookHash, lookRandom, readLook } from './look';

const cases = Array.from({ length: 480 }, (_, seed) =>
  handmadeCase(seed % 4, (seed >> 2) % 4, lookRandom(seed * 7919)),
);

it('fills the case with overlapping stickers inside the edges and off the camera', () => {
  let bare = 0, most = 0;
  for (const { layers } of cases) {
    expect(layers.length).toBeLessThanOrEqual(maxStickers);
    for (const d of layers)
      expect(Math.min(d.x, 600 - d.x, d.y, 1200 - d.y, Math.max(d.x - 284, d.y - 298)))
        .toBeGreaterThanOrEqual(footprint(d) + 6 - 1e-6);
    const open = caseGrid.filter((p) =>
      layers.every((d) => Math.hypot(d.x - p.x, d.y - p.y) > d.r)).length / caseGrid.length;
    bare += open / cases.length;
    most = Math.max(most, open);
    expect(layers.some((d, i) => layers.slice(0, i).some((e) =>
      Math.hypot(d.x - e.x, d.y - e.y) < (d.r + e.r) * 0.85))).toBe(true);
  }
  expect(bare).toBeLessThan(0.12);
  expect(most).toBeLessThan(0.25);
});

it('peels two or three crooked stickers and ends on the planned artwork', () => {
  for (const { layers, moves } of cases) {
    const board: unknown[] = [];
    let clock = 0, slips = 0;
    for (const move of moves) {
      expect(move.start).toBeCloseTo(clock);
      clock += move.length;
      if (move.from) {
        slips++;
        expect(board.pop()).toBe(move.from);
        const lifted = pose(move, peelAt), landed = pose(move, 1);
        expect(lifted.x).toBeCloseTo(move.from.x);
        expect(lifted.a).toBeCloseTo(move.from.a);
        expect(landed.x).toBeCloseTo(move.d.x);
        expect(landed.y).toBeCloseTo(move.d.y);
        expect(landed.a).toBeCloseTo(move.d.a);
      }
      board.push(move.d);
    }
    expect(board).toEqual(layers);
    expect(slips).toBeGreaterThanOrEqual(1);
    expect(slips).toBeLessThanOrEqual(3);
    expect(clock).toBeLessThan(24);
  }
});

it('replays a shared handmade case exactly and leaves older links steady', () => {
  const hash = '#look=60123-p5';
  const look = readLook(hash)!;
  expect(lookHash(look)).toBe(hash);
  expect(handmadeCase(3, 2, lookRandom(look.seed))).toEqual(handmadeCase(3, 2, lookRandom(look.seed)));
  expect(readLook('#look=61120-p5')).toBeUndefined();
  expect(readLook('#look=62120-p5')).toBeUndefined();
  const layers = cases[0].layers.slice(0, 7);
  expect(steadyMoves(layers, 0.88).map((m) => m.start)).toEqual([0, 1, 2, 3, 4, 5, 6].map((i) => i * 0.88));
});
