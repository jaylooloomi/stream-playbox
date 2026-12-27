import {
  createPair,
  STEP,
  tick,
  winner,
  DURATION,
} from '../games/ink-drop/duel.js';
import { suggest } from '../games/ink-drop/board.js';
import assert from 'node:assert/strict';

const count = Number(process.argv[2] || 1000);
const soloCount = Number(process.argv[3] ?? 200);
const pace = [3.4, 1.9, 1];
function play(seed, reverse, level = -1, exchange = false) {
  const drops = [false, false];
  const boards = createPair(level < 0 ? 0 : 1, seed, reverse);
  const [a, b] = boards;
  let possible = false;
  let lead = 0,
    flips = 0,
    last = 0,
    wideSince = 0,
    wideSide = 0,
    gap,
    at45,
    finish;
  const locks = [];
  for (let left = DURATION - STEP; left >= 0; left -= STEP) {
    // Follow the coach via legal moves. One decision every 1.84 seconds.
    drops[0] = level >= 0 && (DURATION - left) % 1840 === 0;
    if (drops[0]) {
      const move = suggest(a);
      if (exchange && !move.lines && !a.swapped) {
        const trial = Object.assign(Object.create(Object.getPrototypeOf(a)), a);
        if (trial.swapNext() && suggest(trial).lines) a.swapNext();
      }
      for (const { dx, shape } of suggest(a).path) assert(a.move(dx, 0, shape));
    }
    const events = tick(boards, left, drops, pace[level] ?? 1);
    if (events && level < 0) {
      const ordered = reverse ? [b, a] : [a, b];
      locks.push(
        JSON.stringify([
          left,
          reverse ? events.reverse() : events,
          ordered.map((x) => [x.score, x.pending, x.grid]),
        ]),
      );
    }
    const diff = a.score - b.score;
    const wide = Math.abs(diff) > 405 ? Math.sign(diff) : 0;
    if (wide !== wideSide) {
      wideSide = wide;
      wideSince = left;
    }
    if (diff && Math.sign(diff) !== lead) {
      if (lead && left <= 15000) flips++;
      lead = Math.sign(diff);
      last = left;
    }
    if (left === 15000) {
      gap = Math.abs(diff);
      at45 = Math.sign(diff);
      if (level < 0 && !reverse && diff && !a.dead && !b.dead)
        possible = canOvertake(boards, at45, seed);
    }
    finish = winner(boards, left);
    if (finish !== null)
      return {
        finish,
        possible,
        swapped: a.swapped,
        locks,
        flips,
        gap,
        at45,
        idle: (last - left) / 1000,
        runaway:
          wideSide && finish === Number(wideSide < 0)
            ? (wideSince - left) / 1000
            : 0,
        left,
      };
  }
}
const results = [];
for (let i = 37; i < 37 + count; i++) {
  const { locks, ...r } = play(i, false);
  const mirror = play(i, true);
  assert.deepEqual(locks, mirror.locks);
  assert.equal(r.finish, mirror.finish < 0 ? -1 : 1 - mirror.finish);
  results.push(r);
}
if (count) {
  const sum = (f) => results.reduce((n, r) => n + Number(f(r)), 0);
  console.log({
    count,
    possible: sum((r) => r.possible),
    late: sum((r) => r.flips > 0),
    flips: sum((r) => r.flips),
    withinDouble: sum((r) => r.gap <= 405),
    actualComebacks: sum((r) => !!r.at45 && r.finish === Number(r.at45 > 0)),
    ko: sum((r) => r.left > 0),
    meanUnchanged: sum((r) => r.idle) / count,
    over30: sum((r) => r.idle >= 30),
    longButClose: sum((r) => r.idle >= 30 && r.gap <= 405),
    wideFinishSeconds: sum((r) => r.runaway) / count,
    wideFinishOver10: sum((r) => r.runaway >= 10),
    earlyKO: sum((r) => r.left > 15000),
    largeGap: sum((r) => r.gap > 405),
    largeGapFlips: sum((r) => r.gap > 405 && r.flips > 0),
  });
}
for (let l = 0; l < 3 && soloCount; l++)
  for (const swap of [false, true]) {
    const rows = Array.from({ length: soloCount }, (_, i) =>
      play(37 + i, false, l, swap),
    );
    console.log(
      l,
      swap,
      [0, 1, -1].map((w) => rows.filter((r) => r.finish === w).length),
      rows.filter((r) => r.swapped).length,
    );
  }

// Lower bound: sample four legal continuations from the same 45s board
// (current paths, next pieces and pending lines included). Only future
// private random decisions change. A strict reversal is a witness.
function canOvertake(pair, leader, seed) {
  for (let k = 1; k <= 4; k++) {
    const bots = pair.map((b, i) => {
      let state = (seed * 17 + k * 2 + i) >>> 0;
      return Object.assign(Object.create(Object.getPrototypeOf(b)), b, {
        grid: b.grid.map((r) => r.slice()),
        path: b.path.slice(),
        random: () =>
          (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296,
      });
    });
    for (let left = 15000 - STEP; left >= 0; left -= STEP) {
      tick(bots, left, [false, false]);
      if ((bots[0].score - bots[1].score) * leader < 0) return true;
      if (winner(bots, left) !== null) break;
    }
  }
  return false;
}
