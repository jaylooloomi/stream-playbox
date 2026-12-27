import { resolveLocks } from './duel';
import { expect, it } from 'vitest';
import { Board, H, W, fits, rotate, makeSequence } from './board';

it('clears consecutive rows and queues an attack on the opponent', () => {
  const a = new Board(false, [8, 8, 8]);
  const b = new Board(false, [8, 8]);
  a.grid[H - 5][8] = 1;
  for (let n = 0; n < 2; n++) {
    a.grid[H - 1].fill(1, 2);
    a.x = 0;
    a.y = a.dropY();
    expect(resolveLocks([a, b], [true, false])[0].lines).toBe(1);
  }
  expect(a.score).toBe(260);
  expect(b.pending).toBe(1);
  b.y = b.dropY();
  resolveLocks([b, a], [true, false]);
  expect(b.grid[H - 1].filter(Boolean)).toHaveLength(W - 1);
});

it('keeps automatic placements legal across repeated games', () => {
  for (let i = 0; i < 10; i++) {
    const a = new Board(true, makeSequence(100));
    const b = new Board(false, [0]);
    while (!a.dead && a.index < 100) {
      expect(fits(a.grid, a.shape, a.x, a.y)).toBe(true);
      let ticks = 0;
      while (!a.advance(52, 52)) {
        expect(fits(a.grid, a.shape, a.x, a.y)).toBe(true);
        expect(++ticks).toBeLessThan(40);
      }
      expect(a.move(0, 1)).toBe(false);
      resolveLocks([a, b], [true, false])[0].lines;
      expect(a.grid).toHaveLength(H);
    }
  }
});

it('rejects rotation through the floor', () => {
  const a = new Board(false, [6]);
  expect(fits(a.grid, rotate(a.shape), 0, H - 1)).toBe(false);
});

it('previews the same piece both players receive, even beyond the initial sequence', () => {
  const seq = makeSequence(2);
  const a = new Board(false, seq),
    b = new Board(false, seq);
  for (let i = 0; i < 25; i++) {
    const next = a.next;
    expect(b.next).toEqual(next);
    a.spawn();
    b.spawn();
    expect(a.shape).toEqual(next);
    expect(b.shape).toEqual(next);
  }
});
it('allows 360ms to slide after a soft landing', () => {
  const a = new Board(false, [1]);
  while (a.move(0, 1)) {}
  expect(a.advance(359, 300)).toBe(false);
  expect(a.move(-1, 0)).toBe(true);
  expect(a.advance(1, 300)).toBe(true);
});
it('cancels an incoming attack before sending the remainder', () => {
  const a = new Board(false, [1]),
    b = new Board(false, [1]);
  a.combo = 1;
  a.pending = 1;
  a.grid[H - 4][8] = 1;
  for (const row of a.grid.slice(-2)) row.fill(1, 2);
  a.x = 0;
  a.hardDrop();
  expect(resolveLocks([a, b], [true, false])[0].lines).toBe(2);
  expect([a.blocked, a.sent, a.pending, b.pending]).toEqual([1, 1, 0, 1]);
  expect(a.grid.flat().filter(Boolean)).toHaveLength(1);
});
it('pays 300 points and two extra rows for emptying the well, to either seat', () => {
  for (const auto of [false, true]) {
    const a = new Board(auto, [1]),
      b = new Board(false, [1]);
    for (const row of a.grid.slice(-2)) row.fill(1, 2);
    a.x = 0;
    a.hardDrop();
    const [event] = resolveLocks([a, b], [true, false]);
    expect([event.perfect, event.gain, event.sent]).toEqual([true, 705, 3]);
    expect(b.pending).toBe(3);
  }
});
it('turns every piece around its middle and returns home after a full cycle', () => {
  for (let id = 0; id < 11; id++) {
    const b = new Board(false, [id]);
    b.move(0, 6);
    const { x, shape } = b;
    const middle = x + shape[0].length / 2;
    for (let k = 0; k < 4; k++) {
      expect(b.turn()).toBe(true);
      expect(Math.abs(b.x + b.shape[0].length / 2 - middle)).toBeLessThanOrEqual(
        0.5,
      );
    }
    expect([b.x, b.shape]).toEqual([x, shape]);
  }
});

it('exchanges only the active and preview pieces once without changing the other seat', () => {
  const deck = [8, 7, 2, 4, 6];
  const a = new Board(false, deck),
    b = new Board(false, deck);
  a.move(1, 1);
  const before = [a.x, a.y, a.index, a.elapsed, a.grounded];
  const next = a.next;
  expect(a.swapNext()).toBe(true);
  expect([a.x, a.y, a.index, a.elapsed, a.grounded]).toEqual(before);
  expect(a.shape).toBe(next);
  expect(a.pieceId).toBe(7);
  expect(b.sequence).toEqual([8, 7, 2, 4, 6]);
  expect(b.pieceId).toBe(8);
  expect(a.swapNext()).toBe(false);
  a.hardDrop();
  a.lock();
  expect(a.pieceId).toBe(8);
  expect(a.swapNext()).toBe(false);
  a.hardDrop();
  a.lock();
  expect(a.pieceId).toBe(2);
  expect(b.swapNext()).toBe(true);
});
it('retains the swap on identical pieces, collision or a sealed route', () => {
  const b = new Board(false, [8, 8, 6, 7]);
  expect(b.swapNext()).toBe(false);
  b.x = 0;
  b.hardDrop();
  b.lock();
  b.move(0, 5);
  b.grid[5][6] = 8;
  expect(b.swapNext()).toBe(false);
  b.grid[5][6] = 0;
  b.grid[3][6] = 8;
  expect(b.swapNext()).toBe(false);
  b.grid[3][6] = 0;
  expect(b.swapNext()).toBe(true);
  expect(new Board(true, [8, 6, 7]).swapNext()).toBe(false);
});
it('lets a player trade a horizontal bar for a one-line cross clear, then returns the bar', () => {
  const deck = [8, 1, 5, 6, 9, 0, 7, 3, 10];
  for (const useSwap of [false, true]) {
    const b = new Board(false, deck);
    for (const [x, t] of [
      [0, 0],
      [0, 0],
      [1, 0],
      [4, 0],
      [4, 1],
    ]) {
      if (t) b.turn();
      b.move(x - b.x, 0);
      b.hardDrop();
      b.lock();
    }
    expect(b.score).toBe(25);
    if (useSwap) expect(b.swapNext()).toBe(true);
    b.move(6 - b.x, 0);
    b.hardDrop();
    b.lock();
    expect(b.score).toBe(useSwap ? 130 : 30);
    expect(b.pieceId).toBe(useSwap ? 0 : 7);
  }
});
