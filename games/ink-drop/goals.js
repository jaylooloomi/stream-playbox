import { tr } from './lang.js';
// Three explicit local goals per difficulty. Nothing here feeds back into play.
export const goals = [
  { lines: 5, sent: 1 },
  { lines: 8, sent: 2 },
  { lines: 15, sent: 5 },
];
const key = (level) => 'orbit-clash.v1.stars.' + level;
const session = [0, 0, 0];

// Bits: 1 lines, 2 rows sent, 4 win. Different runs can earn different stars.
export function savedStars(level) {
  try {
    const value = Number(localStorage.getItem(key(level)));
    if (Number.isInteger(value) && value >= 0 && value < 8)
      session[level] |= value;
  } catch {
    /* Private browsing keeps the session copy. */
  }
  return session[level];
}
export function earn(level, player, won) {
  const goal = goals[level];
  const now =
    Number(player.cleared >= goal.lines) |
    (Number(player.attacks >= goal.sent) << 1) |
    (Number(won) << 2);
  const before = savedStars(level);
  session[level] = before | now;
  if (session[level] !== before)
    try {
      localStorage.setItem(key(level), String(session[level]));
    } catch {
      /* Keep the session copy. */
    }
  return { now, fresh: now & ~before, all: session[level] };
}
export function stars(bits) {
  const n = (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}
export function goalRows(level, player, result) {
  const goal = goals[level];
  return [
    [tr`消 ${goal.lines} 行`, Math.min(player.cleared, goal.lines) + '/' + goal.lines],
    [tr`送 ${goal.sent} 行`, Math.min(player.attacks, goal.sent) + '/' + goal.sent],
    [tr('獲勝'), result.now & 4 ? '1/1' : '0/1'],
  ].map(([name, progress], i) => ({
    name,
    progress,
    done: !!(result.now & (1 << i)),
    fresh: !!(result.fresh & (1 << i)),
    kept: !!(result.all & (1 << i)),
  }));
}
// The one-time rescue is player equipment, not a property of the shared deck.
export function equip(pair, level) {
  pair[0].rescue = level < 2 ? 1 : 0;
  return pair;
}
