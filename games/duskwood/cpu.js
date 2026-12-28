import { apply, damage, distance, legalStep, moves, targets } from './rules.js';

// Search only the current roll. No access to the board's random stream.
function options(s) {
  const actions = [];
  for (const u of s.units.filter((u) => u.team === 1)) {
    for (const v of targets(s, u)) actions.push({ u, v });
    for (const p of [u.p - 1, u.p + 1, u.p - 9, u.p + 9])
      if (legalStep(s, { u, p })) actions.push({ u, p });
  }
  return actions;
}
function simulate(s, { u, v, p }) {
  const units = s.units.map((t) => ({ ...t }));
  // End the simulation before the next round generates new terrain.
  const copy = { ...s, units, terrain: new Map(s.terrain), ap: s.ap + 1 };
  apply(copy, {
    u: units[s.units.indexOf(u)],
    v: units[s.units.indexOf(v)],
    p,
  });
  copy.ap--;
  return copy;
}
function evaluate(s, level) {
  if (s.win) return 10000;
  let score = 0;
  const players = s.units.filter((u) => !u.team);
  for (const u of s.units) {
    const sign = u.team ? 1 : -1;
    score += sign * (60 + u.hp * 9 + (u.shield ? 6 : 0));
    if (s.danger.includes(u.p)) score -= sign * (u.hp <= 2 ? 65 : 17);
    if (!u.team) continue;
    let gap = 63,
      threat = 0;
    const paths = moves(s, u);
    for (const v of players) {
      const range = u.mage ? 3 : 1;
      const enemyRange = v.mage ? 3 : 1;
      const d = distance(u.p, v.p);
      if (d <= range && s.attacks < 2)
        score += 3 + (level >= 2 ? Math.max(0, 8 - v.hp) : 0);
      if (d <= enemyRange) threat = Math.max(threat, damage(v, u));
      else if (d === enemyRange + 1) threat = Math.max(threat, 1);
      for (const [p, path] of paths)
        if (path.length < gap && distance(p, v.p) <= range) gap = path.length;
    }
    score -= Math.min(15, gap) * 2;
    if (level >= 2)
      score -= threat * (u.hp <= threat ? 7 : 1.2) * (s.ap ? 0.35 : 1);
  }
  return score;
}
export function cpuAction(s, level, random = Math.random) {
  if (!s.duel || s.side !== 1 || s.win || !s.roll || s.rolling || !s.ap) return;
  if (level === 0 && random() < 0.38) {
    const actions = options(s);
    return actions[Math.floor(random() * actions.length)];
  }
  const depth = Math.min(s.ap, [1, 1, 2, 4][level]);
  let beam = [{ state: s }],
    best = -Infinity,
    result;
  for (let i = 0; i < depth; i++) {
    const candidates = [];
    for (const { state, first } of beam) {
      for (const move of options(state)) {
        const child = simulate(state, move);
        const score = evaluate(child, level) - i * 0.2 + random() * 0.05;
        const initial = first || move;
        if (score > best) {
          best = score;
          result = initial;
        }
        if (!child.win)
          candidates.push({ state: child, first: initial, score });
      }
    }
    beam = candidates
      .sort((a, b) => b.score - a.score)
      .slice(0, level === 3 ? 12 : 6);
  }
  if (s.attacks >= 2 && best <= evaluate(s, level) + 0.1) return;
  return result;
}
