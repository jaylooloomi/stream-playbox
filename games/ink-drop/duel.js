import { Board, makeSequence } from './board.js';
export const STEP = 20;
export const DURATION = 60000;
// Solo CPU decision interval by difficulty. Larger is slower.
export const SOLO_PACE = [3.4, 2.6, 1];
// The standard CPU opens briskly for its first pieces, then settles. This is
// a fixed schedule, it never reads the score.
export const soloPace = (level, index) =>
  level === 1 ? (index <= OPENING ? 1.6 : 3) : SOLO_PACE[level];
const OPENING = 8;

// Each side has an independent stream. Swapping seats never changes a bot's draws.
function stream(seed) {
  const draw = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  draw.fork = () => stream(seed);
  return draw;
}
export function createPair(mode, seed, swap = false, level = 2) {
  const draw = stream(seed);
  const pieces = makeSequence(500, draw);
  const players = [0, 1].map(
    (i) =>
      new Board(
        mode <= i,
        pieces,
        stream(Math.floor(draw() * 4294967296)),
        mode === 0,
      ),
  );
  if (mode === 1) players[0].lesson = level;
  // Exhibition rivals open on their own side of the well.
  if (mode === 0) players.forEach((b, i) => b.settle(i ? 1 : -1));
  return swap ? players.reverse() : players;
}
export function resolveLocks(boards, ready) {
  // Only attacks that were pending BEFORE this tick can be blocked or applied.
  const events = boards.map((board, i) => {
    if (!ready[i]) return null;
    const { score, y, x, shape, pieceId, pending } = board;
    const rows = [];
    const lines = board.lock(rows);
    return {
      rise: pending - board.blocked,
      travel: 0,
      rows,
      lines,
      y,
      gain: board.score - score,
      x,
      shape,
      pieceId,
      sent: board.sent,
      blocked: board.blocked,
      combo: board.combo,
      ...(board.rescued && { rescued: true }),
      ...(board.perfect && { perfect: true }),
    };
  });
  events.forEach((e, i) => {
    if (e) boards[1 - i].pending += e.sent;
  });
  return events;
}
export function winner([a, b], remaining) {
  if (a.dead || b.dead) return a.dead === b.dead ? -1 : Number(a.dead);
  if (remaining > 0) return null;
  return a.score === b.score ? -1 : Number(a.score < b.score);
}
// Both exhibition players follow the same clock, independent of rank or score.
export function exhibitionPace(left) {
  return 0.42 + 1.13 * Math.min(1, left / 18000) ** 2;
}
export function tick(boards, left, hardDrops, pace = 1) {
  if (boards[0].auto && boards[1].auto) pace *= exhibitionPace(left);
  let origins;
  const ready = boards.map((b, i) => {
    if (hardDrops[i]) {
      origins ??= [];
      origins[i] = b.y;
      b.hardDrop();
      return true;
    }
    const interval =
      (270 + left / 300) *
      (b.lesson === 0
        ? 2
        : b.lesson !== 1 || b.index > 20
          ? 1
          : b.index > 10
            ? 1.18
            : 1.35);
    return b.advance(STEP, b.auto ? b.speed * pace : interval);
  });
  if (!ready.some(Boolean)) return null;
  const events = resolveLocks(boards, ready);
  origins?.forEach((y, i) => {
    events[i].hard = true;
    events[i].travel = events[i].y - y;
  });
  return events;
}
