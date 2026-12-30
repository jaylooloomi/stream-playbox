import {
  reach as rangeOf,
  apply,
  damage,
  distance,
  legalStep,
  cells,
  targets,
} from './rules.js';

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
  const copy = {
    ...s,
    units,
    run: undefined,
    terrain: new Map(s.terrain),
    ap: s.ap + 1,
  };
  apply(copy, {
    u: units[s.units.indexOf(u)],
    v: units[s.units.indexOf(v)],
    p,
  });
  copy.ap--;
  return copy;
}
// Evaluate possible counterattacks for 2/3/4 AP without sampling the next roll.
// A player can move into range, then spend at most two actions attacking.
const adjacent = cells.map((i) => cells.filter((j) => distance(i, j) === 1));
// Distance to the nearest legal firing square. Avoid allocating a full path
// per square for every candidate in the search beam.
function approach(s, u, v, limit) {
  const reach = rangeOf(u);
  if (distance(u.p, v.p) <= reach) return 0;
  const seen = new Uint8Array(63);
  for (const piece of s.units) seen[piece.p] = 1;
  const queue = [u.p];
  let head = 0;
  for (let d = 1; d < limit && head < queue.length; d++) {
    const stop = queue.length;
    while (head < stop) {
      for (const p of adjacent[queue[head++]]) {
        if (seen[p] || s.walls.has(p)) continue;
        if (distance(p, v.p) <= reach) return d;
        seen[p] = 1;
        queue.push(p);
      }
    }
  }
  return limit;
}
function exposure(s) {
  const allies = s.units.filter((u) => u.team);
  const costs = [0, 0, 0];
  for (const enemy of s.units.filter((u) => !u.team)) {
    for (const ally of allies) {
      const steps = approach(s, enemy, ally, 4);
      for (let ap = 2; ap <= 4; ap++) {
        const shots = Math.min(2, ap - steps);
        if (shots <= 0) continue;
        const loss =
          damage(enemy, ally) + (shots === 2 ? (enemy.mage ? 2 : 3) : 0);
        const lethal = loss >= ally.hp;
        const cost =
          Math.min(loss, ally.hp) * 9 +
          (lethal ? 60 : 0) +
          (ally.shield ? 6 : 0);
        costs[ap - 2] = Math.max(costs[ap - 2], cost);
      }
    }
  }
  return (costs[0] + costs[1] + costs[2]) / 3;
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

    for (const v of players) {
      const range = u.mage ? 3 : 1;
      const enemyRange = rangeOf(v);
      const d = distance(u.p, v.p);
      if (d <= range && s.attacks < 2)
        score += 3 + (level >= 2 ? Math.max(0, 8 - v.hp) : 0);
      if (d <= enemyRange) threat = Math.max(threat, damage(v, u));
      else if (d === enemyRange + 1) threat = Math.max(threat, 1);
      gap = approach(s, u, v, Math.min(15, gap));
    }
    score -= Math.min(15, gap) * 2;
    if (level === 2)
      score -= threat * (u.hp <= threat ? 7 : 1.2) * (s.ap ? 0.35 : 1);
  }
  if (level === 3) score -= exposure(s) * 0.68;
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
    const seen = new Set();
    for (const { state, first } of beam) {
      for (const move of options(state)) {
        const child = simulate(state, move);
        if (level === 3) {
          const key =
            child.units
              .map((u) => [u.team, u.mage, u.p, u.hp, !!u.shield].join(','))
              .join(';') +
            '|' +
            child.attacks +
            '|' +
            [...child.terrain.keys()].join(',');
          if (seen.has(key)) continue;
          seen.add(key);
        }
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
      .slice(0, level === 3 ? 18 : 6);
  }
  if (s.attacks >= 2 && best <= evaluate(s, level) + 0.1) return;
  return result;
}
