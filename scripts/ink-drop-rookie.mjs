import {
  createPair,
  tick,
  winner,
  STEP,
  DURATION,
  soloPace,
} from '../games/ink-drop/duel.js';
import { W, H, fits } from '../games/ink-drop/board.js';
import { equip } from '../games/ink-drop/goals.js';
import { writeFileSync } from 'node:fs';
// Third argument "shield" adds the one-time rescue used by the real game.
const shielded = process.argv[4] === 'shield';
// No hints or next-piece lookahead. One decision every 1.84 s.
function choose(b, policy, random) {
  let best = -Infinity,
    move;
  // Turn a copy with the real control, so its centring and kicks are included.
  const probe = Object.assign(Object.create(Object.getPrototypeOf(b)), b);
  for (let r = 0; r < (policy === 1 ? 1 : 4); r++) {
    if (r && !probe.turn()) break;
    const s = probe.shape;
    for (let dir of [-1, 1])
      for (let x = probe.x; fits(b.grid, s, x, b.y); x += dir) {
        if (dir === 1 && x === probe.x) continue;
        let y = b.y;
        while (fits(b.grid, s, x, y + 1)) y++;
        let value = policy === 0 ? random() : y - 0.01 * Math.abs(x - b.x);
        if (policy === 2) {
          const grid = b.grid.map((row) => row.slice());
          s.forEach((row, j) =>
            row.forEach((v, i) => {
              if (v) grid[y + j][x + i] = v;
            }),
          );
          const kept = grid.filter((row) => row.includes(0));
          const heights = Array(W).fill(0);
          let holes = 0,
            rough = 0;
          kept.forEach((row, j) =>
            row.forEach((v, i) => {
              if (v) heights[i] ||= kept.length - j;
              else if (heights[i]) holes++;
            }),
          );
          for (let i = 1; i < W; i++)
            rough += Math.abs(heights[i] - heights[i - 1]);
          value =
            10 * (H - kept.length) -
            9 * holes -
            rough -
            2 * Math.max(...heights);
        }
        if (value > best) {
          best = value;
          move = { x, r };
        }
      }
  }
  return move;
}
function play(seed, level, policy, delay = 1840) {
  const pair = createPair(1, seed, false, level),
    [b] = pair;
  if (shielded) equip(pair, level);
  let rng = seed,
    first = null,
    attack = null;
  const random = () =>
    (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296;
  let locks = 0;
  for (let ms = STEP; ms <= DURATION; ms += STEP) {
    const drop = ms % delay === 0;
    if (drop) {
      const { x, r } = choose(b, policy, random);
      for (let i = 0; i < r; i++) if (!b.turn()) throw Error('turn');
      while (x !== b.x) if (!b.move(Math.sign(x - b.x), 0)) throw Error('move');
    }
    const e = tick(pair, DURATION - ms, [drop, false], soloPace(level, pair[1].index));
    if (e?.[0]) locks++;
    if (b.cleared) first ??= locks;
    if (b.attacks) attack ??= ms / 1000;
    const result = winner(pair, DURATION - ms);
    if (result !== null)
      return {
        seed,
        first,
        attack,
        top: b.dead ? ms / 1000 : null,
        lines: b.cleared,
        sent: b.attacks,
        win: result === 0,
        locks,
        used: shielded && level < 2 && !b.rescue,
      };
  }
}
const report = {};
for (const [level, policy, delay] of [
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 0],
  [1, 1],
  [1, 2],
  [2, 2],
  [1, 2, 3000],
  [2, 2, 3000],
  [0, 2, 3600],
  [0, 1, 3600],
  [0, 0, 3600],
]) {
  const rows = Array.from({ length: Number(process.argv[3] || 500) }, (_, i) =>
    play(90001 + i, level, policy, delay),
  );
  const stat = (k) => {
    const a = rows
      .map((r) => r[k])
      .filter((v) => v != null)
      .sort((a, b) => a - b);
    return [a.length, a[Math.floor(a.length / 2)] ?? null];
  };
  const summary = {
    first: stat('first'),
    top: stat('top'),
    attack: stat('attack'),
    lines: stat('lines')[1],
    win: rows.filter((r) => r.win).length,
    used: rows.filter((r) => r.used).length,
    goal: rows.filter((r) => r.lines >= 3 && r.sent > 0).length,
  };
  const id = [level, policy, delay ?? 1840].join('-');
  report[id] = { summary, rows };
  console.log(id, JSON.stringify(summary));
}
writeFileSync(process.argv[2], JSON.stringify(report));
