export const W = 9,
  H = 16;
const patterns = [
  '111',
  '11/11',
  '111/010',
  '10/11',
  '100/111',
  '110/011',
  '1111',
  '010/111/010',
  '11',
  '011/110',
  '001/111',
];
export function makeSequence(length = 500, random = Math.random) {
  const sequence = [];
  while (sequence.length < length) {
    const bag = patterns.map((_, i) => i);
    while (bag.length)
      sequence.push(...bag.splice(Math.floor(random() * bag.length), 1));
  }
  return sequence.slice(0, length);
}
// 8 is reserved for garbage. Every shape owns one colour.
export const colorOf = (id) => (id < 7 ? id + 1 : id + 2);
export function shapeFor(id) {
  if (!patterns[id]) return null;
  return patterns[id]
    .split('/')
    .map((row) => [...row].map((v) => +v * colorOf(id)));
}
const empty = () => Array(W).fill(0);
export function rotate(shape) {
  return shape[0].map((_, i) => shape.map((row) => row[i]).reverse());
}
// Pieces turn around their middle. The offsets of one full cycle cancel out,
// so four turns in the open always return a piece to its starting column.
const kicks = [0, -1, 1, -2, 2, -3];
function turned(grid, s, x, y, spin) {
  const shape = rotate(s);
  const half = (s[0].length - s.length) / 2;
  const base = x + (spin === 0 || spin === 3 ? Math.ceil(half) : Math.floor(half));
  for (const dx of kicks)
    if (fits(grid, shape, base + dx, y))
      return { x: base + dx, s: shape, spin: (spin + 1) % 4 };
  return null;
}
export function fits(grid, shape, x, y) {
  return shape.every((row, j) =>
    row.every((v, i) => !v || grid[y + j]?.[x + i] === 0),
  );
}
function place(grid, shape, x, y, rows) {
  shape.forEach((row, j) =>
    row.forEach((v, i) => {
      if (v) grid[y + j][x + i] = v;
    }),
  );
  const kept = grid.filter((row, j) => {
      if (row.includes(0)) return true;
      rows?.push(j);
      return false;
    }),
    lines = H - kept.length;
  grid.splice(0, H, ...Array.from({ length: lines }, empty), ...kept);
  return lines;
}
function rate(grid, tower = 0) {
  let holes = 0,
    rough = 0;
  const heights = empty().map((_, i) => {
    let h = 0;
    grid.forEach((row, j) => {
      if (row[i]) h ||= H - j;
      else if (h) holes++;
    });
    return h;
  });
  heights.slice(1).forEach((h, i) => (rough += Math.abs(h - heights[i])));
  const top = Math.max(...heights);
  // Guidance dislikes tall towers early. Bots keep their original taste.
  return (
    holes * 10 +
    rough +
    2 * top +
    tower * Math.max(0, top - 5) ** 2
  );
}
// Best follow-up for the visible next piece, straight drops only.
function follow(grid, shape) {
  let best = -Infinity;
  for (let r = 0, s = shape; r < 4; r++, s = rotate(s)) {
    for (let x = 0; x <= W - s[0].length; x++) {
      if (!fits(grid, s, x, 0)) continue;
      let y = 0;
      while (fits(grid, s, x, y + 1)) y++;
      const copy = grid.map((row) => row.slice());
      const lines = place(copy, s, x, y);
      best = Math.max(best, lines * 30 - rate(copy, TOWER));
    }
  }
  return best;
}
const LEAN = 0.7;
const TOWER = 1;
// Search only placements reachable from the current row without moving upward.
function plan(board, coaching = false) {
  const queue = [{ x: board.x, s: board.shape, spin: board.spin, path: [] }];
  const landed = new Set();
  const seen = new Set();
  const options = [];
  let best = -Infinity,
    choice = [];
  for (const { x, s, spin, path } of queue) {
    const spot = x + ':' + s.map((row) => row.join('')).join('/');
    const key = coaching ? spot + ':' + spin : spot;
    if (seen.has(key) || !fits(board.grid, s, x, board.y)) continue;
    seen.add(key);
    for (const dx of [-1, 1])
      queue.push({ x: x + dx, s, spin, path: [...path, { dx, shape: s }] });
    if (coaching) {
      // Exactly what the player's own rotate button would do.
      const t = turned(board.grid, s, x, board.y, spin);
      if (t)
        queue.push({
          ...t,
          path: [...path, { dx: t.x - x, shape: t.s, turn: true }],
        });
      if (landed.has(spot)) continue;
      landed.add(spot);
    } else {
      const shape = rotate(s);
      queue.push({ x, s: shape, path: [...path, { dx: 0, shape }] });
    }
    let y = board.y;
    while (fits(board.grid, s, x, y + 1)) y++;
    const grid = board.grid.map((row) => row.slice());
    const lines = place(grid, s, x, y);
    if (coaching) {
      const score = lines * 30 - rate(grid, TOWER);
      options.push({ score, grid, move: { path, x, y, shape: s, lines } });
      continue;
    }
    const score =
      lines * board.clearWeight -
      rate(grid) +
      board.random() * board.noise +
      (board.lean && board.index <= 5 ? board.lean * x * LEAN : 0);
    if (score > best) {
      best = score;
      choice = path;
    }
  }
  if (!coaching) return choice;
  // Look one visible piece ahead, for the most promising landings only.
  options.sort((a, b) => b.score - a.score);
  for (const { score, grid, move } of options.slice(0, 8)) {
    const value = board.next
      ? move.lines * 30 + follow(grid, board.next)
      : score;
    if (value > best) {
      best = value;
      choice = move;
    }
  }
  return choice;
}
export function suggest(board) {
  if (board.dead) return null;
  return plan(board, true);
}
export const PERFECT = { score: 300, rows: 2 };
export class Board {
  grid = Array.from({ length: H }, empty);
  swapped = false;
  spin = 0;
  rescue = 0;
  score = 0;
  pending = 0;
  index = 0;
  dead = false;
  combo = 0;
  cleared = 0;
  attacks = 0;
  bestCombo = 0;
  constructor(auto, sequence, random = Math.random, exhibition = false) {
    this.random = random;
    this.auto = auto;
    this.sequence = sequence;
    this.clearWeight = exhibition ? 12 : 7;
    this.noise = exhibition ? 2 + this.random() * 2 : 3 + this.random() * 6;
    this.spawn();
  }
  // Opening taste of an exhibition player. The first piece is planned again.
  settle(lean) {
    this.lean = lean;
    this.path = plan(this);
  }
  spawn() {
    if (this.index + 1 >= this.sequence.length)
      this.sequence.push(...makeSequence(patterns.length));
    this.pieceId = this.sequence[this.index++];
    this.shape = shapeFor(this.pieceId);
    this.next = shapeFor(this.sequence[this.index]);
    this.spin = 0;
    this.x = Math.floor((W - this.shape[0].length) / 2);
    this.y = 0;
    this.elapsed = 0;
    this.dead = !fits(this.grid, this.shape, this.x, 0);
    this.path = this.auto && !this.dead ? plan(this) : [];
    this.grounded = 0;
    this.nudges = 0;
    this.speed = 45 + this.random() * 55;
  }
  move(dx, dy, s = this.shape) {
    if (!fits(this.grid, s, this.x + dx, this.y + dy)) return false;
    this.x += dx;
    this.y += dy;
    this.shape = s;
    return true;
  }
  swapNext() {
    if (
      this.auto ||
      this.swapped ||
      this.dead ||
      this.pieceId === this.sequence[this.index]
    )
      return false;
    // Exchange only the two adjacent pieces, never the opponent's shared sequence.
    const x = Math.min(this.x, W - this.next[0].length);
    // Keep a legal path from spawn for replays and shareable one-piece puzzles.
    const origin = Math.floor((W - this.next[0].length) / 2);
    for (let col = Math.min(x, origin); col <= Math.max(x, origin); col++)
      if (!fits(this.grid, this.next, col, 0)) return false;
    for (let row = 1; row <= this.y; row++)
      if (!fits(this.grid, this.next, x, row)) return false;
    this.sequence = this.sequence.slice();
    this.sequence[this.index - 1] = this.sequence[this.index];
    this.sequence[this.index] = this.pieceId;
    this.pieceId = this.sequence[this.index - 1];
    this.x = x;
    this.spin = 0;
    this.shape = this.next;
    this.next = shapeFor(this.sequence[this.index]);
    this.swapped = true;
    return true;
  }
  turn() {
    const t = turned(this.grid, this.shape, this.x, this.y, this.spin);
    if (!t) return false;
    this.x = t.x;
    this.shape = t.s;
    this.spin = t.spin;
    return true;
  }
  // Follow one step of a suggested route.
  follow({ dx, turn }) {
    return turn ? this.turn() : this.move(dx, 0);
  }
  advance(dt, interval) {
    this.elapsed += dt;
    while (this.path.length && this.elapsed >= 52) {
      const step = this.path.shift();
      this.move(step.dx, 0, step.shape);
      this.elapsed -= 52;
    }
    if (this.path.length) return false;
    while (this.elapsed >= interval) {
      this.elapsed -= interval;
      if (!this.move(0, 1)) break;
    }
    this.grounded = fits(this.grid, this.shape, this.x, this.y + 1)
      ? 0
      : this.grounded + dt;
    return this.grounded >= (this.auto ? 90 : 360);
  }
  hardDrop() {
    this.y = this.dropY();
  }
  dropY() {
    let y = this.y;
    while (fits(this.grid, this.shape, this.x, y + 1)) y++;
    return y;
  }
  lock(rows) {
    const lines = place(this.grid, this.shape, this.x, this.y, rows);
    this.combo = lines ? this.combo + 1 : 0;
    // An emptied well pays a bonus and two extra rows, for either seat.
    this.perfect = lines > 0 && this.grid.every((row) => !row.some(Boolean));
    this.score +=
      5 +
      lines * lines * 100 +
      Math.max(0, this.combo - 1) * 50 +
      (this.perfect ? PERFECT.score : 0);
    const power =
      Math.max(0, lines - 1) +
      (this.combo >= 2 ? 1 : 0) +
      (this.perfect ? PERFECT.rows : 0);
    this.blocked = Math.min(this.pending, power);
    this.pending -= this.blocked;
    this.sent = power - this.blocked;
    this.cleared += lines;
    this.attacks += this.sent;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    while (this.pending > 0) {
      this.pending--;
      if (this.grid.shift().some(Boolean)) this.dead = true;
      const row = empty().fill(8);
      row[Math.floor(this.random() * W)] = 0;
      this.grid.push(row);
    }
    const buried = this.dead;
    if (!buried) this.spawn();
    // Explicit one-time shield: drop the lower half, keep score and attacks.
    this.rescued = this.dead && this.rescue > 0;
    if (this.rescued) {
      this.rescue--;
      this.combo = 0;
      this.grid.splice(H / 2);
      this.grid.unshift(...Array.from({ length: H / 2 }, empty));
      this.dead = false;
      // Rising rows ended the turn before a piece was dealt.
      if (buried) this.spawn();
    }
    return lines;
  }
}
