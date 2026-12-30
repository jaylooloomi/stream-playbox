import { zone, edgeItem } from './biomes.js';
import { cells, connected, create, createDuel } from './rules.js';

export function advances(s, u, from, to) {
  return s.depth != null && (!s.solo || !u.team) && to < 27 && to === from - 9;
}

export function forest(seed, versus = false) {
  const s = versus ? createDuel(seed) : create(seed, true);
  if (!versus) Object.assign(s, { duel: true, ap: 0, roll: 0, attacks: 0 });
  s.terrain.delete(8);
  s.depth = 0;
  s.forestSeed = seed;
  s.wind = true;
  return s;
}

// Discard the trailing strip, preserving the rest of the forest.
export function shift(s, delta) {
  const forward = delta === 9;
  const edge = (i) => (forward ? i < 9 : i % 9 === (delta === 1 ? 0 : 8));
  const carried = [];
  if (forward) {
    for (const u of [...s.units].sort((a, b) => b.p - a.p)) {
      if (u.p < 54 && !s.units.some((v) => v.p === u.p + 9)) {
        u.p += 9;
        carried.push(u);
      }
    }
  }
  const occupied = new Set(s.units.map((u) => u.p));
  const terrain = new Map(),
    walls = new Set();
  const put = (i, t) => {
    if (!t || occupied.has(i)) return;
    if (t <= 2) {
      walls.add(i);
      if (!connected(walls)) {
        walls.delete(i);
        return;
      }
    }
    terrain.set(i, t);
  };
  for (const i of cells) {
    if (!edge(i)) put(i, s.terrain.get(i - delta));
    else {
      const r = s.rng();
      // Keep online rules compatible with existing clients.
      if (s.solo && s.depth != null) {
        put(i, edgeItem(zone(s.forestSeed, s.depth + Number(forward)), r));
        continue;
      }
      put(
        i,
        r < 0.16
          ? 1
          : r < 0.24
            ? 2
            : r < 0.31
              ? 3
              : r < 0.37
                ? 4
                : r < 0.49 && s.depth != null
                  ? 7
                  : 0,
      );
    }
  }
  s.terrain = terrain;
  s.walls = walls;
  s.altar = [...terrain].find(([, t]) => t === 9)?.[0] ?? null;
  s.danger = cells.filter(
    (i) =>
      !terrain.has(i) &&
      (edge(i) ? s.rng() < 0.08 : s.danger.includes(i - delta)),
  );
  if (forward) {
    s.depth++;
    if (s.solo && s.depth % 4 === 0) {
      const mage = [0, 1].find(
        (m) => !s.units.some((u) => u.team && u.mage === m),
      );
      const free = cells
        .slice(0, 9)
        .filter(
          (i) => !terrain.has(i) && !occupied.has(i) && !s.danger.includes(i),
        );
      if (mage != null && free.length)
        s.units.push({
          team: 1,
          mage,
          hp: mage ? 7 : 10,
          p: free[Math.floor(s.rng() * free.length)],
        });
    }
  }
  return carried;
}

// Resolve only after each step, never during AI search or networking.
export function drift(s, round, forward) {
  if (s.win) return [];
  const shifts = [];
  if (forward) shifts.push(9);
  if (s.wind && round !== s.round && (s.round === 2 || s.rng() < 0.45))
    shifts.push(s.rng() < 0.5 ? -1 : 1);
  return shifts;
}
