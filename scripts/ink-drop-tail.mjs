import {
  createPair,
  DURATION,
  STEP,
  tick,
  winner,
} from '../games/ink-drop/duel.js';
import assert from 'node:assert/strict';
const from = +(process.argv[2] || 37),
  count = +(process.argv[3] || 1000);
const fast = process.argv.includes('--explore');
const games = [];
for (let seed = from; seed < from + count; seed++) {
  const pair = createPair(0, seed),
    mirror = fast ? null : createPair(0, seed, true);
  let wide = 0,
    since = 0,
    lead = 0,
    last = 0,
    flips = 0;
  const events = [];
  for (let left = DURATION - STEP; left >= 0; left -= STEP) {
    const e = tick(pair, left, [false, false]);
    const result = winner(pair, left);
    if (mirror) {
      const f = tick(mirror, left, [false, false]);
      if (e || f) {
        assert.deepEqual(e, f?.reverse() ?? null);
        for (let i = 0; i < 2; i++) {
          const a = pair[i],
            b = mirror[1 - i];
          assert.deepEqual(
            [a.grid, a.pending, a.score],
            [b.grid, b.pending, b.score],
          );
        }
      }
      const other = winner(mirror, left);
      assert.equal(result, other == null || other < 0 ? other : 1 - other);
    }
    const diff = pair[0].score - pair[1].score,
      sign = Math.sign(diff);
    const big = Math.abs(diff) > 405 ? sign : 0;
    if (big !== wide) {
      wide = big;
      since = left;
    }
    if (sign && lead !== sign) {
      if (lead && left <= 15000) flips++;
      lead = sign;
      last = left;
    }
    if (e)
      events.push([
        left,
        diff,
        ...e.map((x) => x?.lines || 0),
        ...e.map((x) => x?.sent || 0),
      ]);
    if (result !== null) {
      const seconds =
        wide && result === Number(wide < 0) ? (since - left) / 1000 : 0;
      const tail = events.filter((e) => e[0] <= since);
      games.push({
        seed,
        seconds,
        idle: (last - left) / 1000,
        flips,
        end: left / 1000,
        win: result,
        gap: diff,
        peak: Math.max(...tail.map((e) => Math.abs(e[1]))),
        sends: [4, 5].map((k) => tail.reduce((n, e) => n + e[k], 0)),
      });
      break;
    }
  }
}
console.log(
  JSON.stringify(
    {
      from,
      count,
      wide: games.filter((r) => r.seconds >= 10).length,
      avg: games.reduce((n, r) => n + r.seconds, 0) / count,
      late: games.filter((r) => r.flips).length,
      idle: games.filter((r) => r.idle >= 30).length,
      worst: games.sort((a, b) => b.seconds - a.seconds).slice(0, 10),
    },
    null,
    2,
  ),
);
