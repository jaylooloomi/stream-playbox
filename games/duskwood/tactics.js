import { cells, damage, distance, moves, reach, targets } from './rules.js';
import { advances } from './forest.js';

// Current positions only. Never roll ahead, even on the last action.
export function threats(s) {
  const enemies = s.units.filter(u => u.team !== s.side);
  return new Set(cells.filter(i => !s.walls.has(i) &&
    enemies.some(v => distance(v.p, i) <= reach(v) && i !== v.p)));
}

export function forecast(s, u, i) {
  if (!u || s.win || !s.ap || u.team !== s.side || s.rolling ||
      (s.duel && !s.roll)) return null;
  const v = s.units.find(unit => unit.p === i);
  if (v) {
    if (!targets(s, u).includes(v)) return null;
    const hit = damage(u, v);
    return { i, route: [i], hit, hp: Math.max(0, v.hp - hit), left: s.ap - 1 };
  }
  const route = moves(s, u).get(i);
  if (!route?.length || route.length > s.ap) return null;
  const forward = route.some((p, k) => advances(s, u, k ? route[k - 1] : u.p, p));
  return { i, route, left: s.ap - route.length, forward,
    danger: s.danger.includes(i), exposed: threats(s).has(i) };
}
