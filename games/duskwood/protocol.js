import { legalStep } from './rules.js';

// Only coordinates cross the wire. Resolve them against the local board.
export function decodeStep(s, m) {
  const u = s.units.find((t) => t.p === m.from);
  const v = s.units.find((t) => t.p === m.to);
  const step = v ? { u, v } : { u, p: m.to };
  return legalStep(s, step) ? step : null;
}
export function validCommand(s, m, seq, team) {
  if (!m || s.win || m.seq !== seq) return false;
  if (m.type === 'dice')
    return (
      team === 1 &&
      !s.roll &&
      Number.isInteger(m.face) &&
      m.face >= 1 &&
      m.face <= 6
    );
  if (team === s.side) return false;
  if (m.type === 'request') return team === 0 && !s.roll;
  if (m.type === 'pass') return !!s.roll;
  return m.type === 'move' && !!decodeStep(s, m);
}

// Compare public game state at turn boundaries after both clients finish
// queued animations. Do not advance the deterministic terrain generator.
export function boardState(s) {
  return JSON.stringify([
    s.round,
    s.side,
    s.depth,
    s.count,
    s.danger,
    [...s.terrain],
    s.units.map((u) => [u.team, u.mage, u.hp, u.p, !!u.shield]),
  ]);
}
