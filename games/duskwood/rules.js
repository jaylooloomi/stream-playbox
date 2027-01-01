import { rollPower, afterStep } from './expedition.js';
export const cells = Array.from({ length: 63 }, (_, i) => i);
export const distance = (a, b) =>
  Math.abs((a % 9) - (b % 9)) + Math.abs(Math.floor(a / 9) - Math.floor(b / 9));
export function routes(p, blocked) {
  const paths = new Map([[p, []]]);
  for (const [i, path] of paths)
    for (const n of [i - 1, i + 1, i - 9, i + 9])
      if (
        n >= 0 &&
        n < 63 &&
        distance(n, i) === 1 &&
        !blocked.has(n) &&
        !paths.has(n)
      )
        paths.set(n, [...path, n]);
  return paths;
}
export function connected(blocked) {
  return (
    routes(
      cells.find((i) => !blocked.has(i)),
      blocked,
    ).size ===
    63 - blocked.size
  );
}
export function random(seed) {
  const rng = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  rng.state = () => seed;
  return rng;
}
export function create(seed, solo) {
  const rng = random(seed);
  const units = [36, 18, 26, 44].map((p, i) => ({
    p,
    team: i >> 1,
    mage: i % 2,
    hp: i % 2 ? 7 : 10,
  }));
  const terrain = new Map();
  const free = cells.filter((i) => ![36, 18, 26, 44, 8, 31].includes(i));
  const take = () => free.splice(Math.floor(rng() * free.length), 1)[0];
  const walls = new Set();
  for (let k = 0; k < 10 + rng() * 5; k++) {
    const i = take();
    walls.add(i);
    if (connected(walls)) terrain.set(i, rng() < 0.53 ? 1 : 2);
    else walls.delete(i);
  }
  for (const type of [3, 3, 4, 4, ...(solo ? [7, 7, 7] : [])])
    terrain.set(take(), type);
  if (solo) terrain.set(8, 8);
  const first = solo ? 0 : Math.floor(random(seed ^ 0x134a5167)() * 2);
  for (const u of units) u.shield = !solo && u.team !== first;
  return {
    units,
    terrain,
    walls,
    rng,
    solo,
    first,
    side: first,
    round: 1,
    ap: 3,
    count: 0,
    win: '',
    danger: [take(), take()],
  };
}
export function moves(s, u) {
  const blocked = new Set([...s.walls, ...s.units.map((v) => v.p)]);
  const paths = routes(u.p, blocked);
  if (u.role === 4)
    for (const i of cells)
      if (distance(i, u.p) === 2 && !blocked.has(i)) paths.set(i, [i]);
  return paths;
}
export const reach = (u) =>
  u.role === 2 ? 4 : u.role === 4 ? 2 : u.mage ? 3 : 1;
export function targets(s, u) {
  if (s.duel && (!s.roll || s.attacks >= 2)) return [];
  return s.units.filter(
    (v) => u.team !== v.team && distance(u.p, v.p) <= reach(u),
  );
}
export function choose(s) {
  let best = -Infinity,
    action;
  for (const u of s.units.filter((v) => v.team === s.side)) {
    for (const v of targets(s, u)) {
      const score = 100 - v.hp + s.rng() * 3;
      if (score > best) {
        best = score;
        action = { u, v };
      }
    }
    if (best > 50) continue;
    for (const [i, path] of moves(s, u)) {
      if (!path.length) continue;
      const d = Math.min(
        ...s.units
          .filter((v) => v.team !== u.team)
          .map((v) => distance(i, v.p)),
      );
      const score =
        -Math.max(0, d - (u.mage ? 3 : 1)) * 5 -
        path.length +
        (s.terrain.get(i) === 3 && u.hp < 6 ? 3 : 0) -
        (s.danger.includes(path[0]) ? 1 : 0) +
        s.rng() * 1.2;
      if (score > best) {
        best = score;
        action = { u, p: path[0] };
      }
    }
  }
  return action;
}
export function resolve(s) {
  s.units = s.units.filter((u) => u.hp > 0);
  if (!s.units.length) s.win = '平局';
  else if (!s.units.some((u) => !u.team))
    s.win = s.solo ? '探索失敗' : '赤焰勝利';
  else if (!s.solo && !s.units.some((u) => u.team)) s.win = '霜月勝利';
  else if (
    s.solo &&
    s.depth == null &&
    s.count === 3 &&
    s.units.some((u) => !u.team && u.p === 8)
  ) {
    if (!s.units.some((u) => u.boss))
      s.win =
        s.stage && s.stage < 3 ? '穿越光門' : s.stage ? '遠征成功' : '探索成功';
  }
}
export function next(s) {
  if (s.win || (s.duel && !s.roll)) return;
  if (s.duel) {
    s.roll = 0;
    s.attacks = 0;
  }
  do {
    s.side = 1 - s.side;
    s.ap = s.duel ? 0 : 3;
    if (s.side === s.first) {
      for (const u of s.units) {
        if (s.danger.includes(u.p)) {
          if (u.ward) u.ward = false;
          else u.hp -= 2;
        }
        if (u.poison > 0) {
          u.hp--;
          u.poison--;
        }
      }
      resolve(s);
      s.round++;
      if (s.altar != null) s.terrain.delete(s.altar);
      s.altar = null;
      const free = cells.filter((i) => !s.terrain.has(i));
      s.danger = Array.from(
        { length: Math.min(4, free.length) },
        () => free.splice(Math.floor(s.rng() * free.length), 1)[0],
      );
      if (s.round % 3 === 0 && s.events) {
        const open = free.filter((i) => !s.units.some((u) => u.p === i));
        if (open.length) {
          s.altar = open[Math.floor(s.rng() * open.length)];
          s.terrain.set(s.altar, 9);
          free.splice(free.indexOf(s.altar), 1);
        }
      }
      if (s.round % 3 === 0 && free.length)
        s.terrain.set(free[Math.floor(s.rng() * free.length)], 3);
    }
  } while (!s.win && s.side && !s.units.some((u) => u.team));
}
export function apply(s, { u, v, p }) {
  if (s.duel) {
    if (!legalStep(s, { u, v, p })) return false;
    if (v) s.attacks++;
  }
  const item = s.terrain.get(p);
  if (v) {
    v.hp -= damage(u, v);
    if (u.empowered) u.empowered = false;
    v.shield = false;
  } else {
    u.p = p;

    if (item === 9) {
      const ally = s.units
        .filter((v) => v.team === u.team)
        .sort((a, b) => a.hp - b.hp)[0];
      ally.hp = Math.min(maxHp(ally), ally.hp + 3);
      s.terrain.delete(p);
      s.altar = null;
    } else if (item === 3 || item === 4) {
      u.hp = Math.min(maxHp(u), u.hp + (item === 3 ? 4 : 2));
      s.terrain.delete(p);
    } else if (item === 7 && (!u.team || (s.depth != null && !s.solo))) {
      s.count++;
      if (s.depth != null)
        for (const ally of s.units)
          if (ally.team === u.team)
            ally.hp = Math.min(maxHp(ally), ally.hp + 2);
      s.terrain.delete(p);
    }
  }
  if (s.run) afterStep(s, { u, v, p }, item);
  s.ap--;
  resolve(s);
  if (!s.win && !s.ap) next(s);
}

// Used by both the choice panel and the actual transition.
export function arrivalHp(party, mage, relic) {
  const previous = party.find((v) => !v.team && v.mage === mage);
  return Math.min(maxHp({ mage }), (previous?.hp ?? 3) + (relic === 'spring' ? 4 : 0));
}
export function journey(seed, stage = 1, party = null, relic = '') {
  const s = create(seed, true);
  s.stage = stage;
  s.relic = relic;
  for (const u of s.units) {
    if (!u.team) {
      if (party) u.hp = arrivalHp(party, u.mage, relic);
      u.shield = relic === 'ward';
    }
    if (stage === 3 && u.team && !u.mage) {
      u.boss = true;
      u.hp = 14;
    }
  }
  return s;
}
export function maxHp(u) {
  return u.boss ? 14 : u.mage ? 7 : 10;
}
export function damage(u, v) {
  const bonus =
    (u.empowered ? 1 : 0) +
    (u.role === 1 && u.hp <= 4 ? 2 : 0) +
    (u.role === 3 && distance(u.p, v.p) >= 3 ? 1 : 0);
  return (
    (u.boss ? 4 : u.mage ? 2 : 3) + bonus - (v.shield && u.role !== 2 ? 2 : 0)
  );
}
export function vote(ballots, user, message) {
  const command = message.trim().toLowerCase();
  if (command === '!blue' || command === '!red')
    ballots.set(user, command === '!red' ? 1 : 0);
}
export function tally(ballots) {
  const counts = [0, 0];
  for (const team of ballots.values()) counts[team]++;
  return counts;
}
export function bless(s, counts) {
  if (s.round !== 3 || s.voted || s.solo) return;
  s.voted = true;
  if (counts[0] === counts[1]) return;
  const team = counts[0] > counts[1] ? 0 : 1;
  const ally = s.units
    .filter((u) => u.team === team)
    .sort((a, b) => a.hp - b.hp)[0];
  if (ally) ally.shield = true;
}

// Dice apply only to a human vs human duel. Terrain and dice use separate draws.
export function createDuel(seed) {
  const s = create(seed, false);
  Object.assign(s, { duel: true, ap: 0, roll: 0, attacks: 0 });
  return s;
}
export function rollTurn(s, random = Math.random) {
  if (!s.duel || s.win || s.roll) return false;
  s.roll = 1 + Math.floor(random() * 6);
  if (s.run && !s.side && s.roll <= 2 && s.units.some((u) => u.role === 11))
    s.roll = Math.max(s.roll, 1 + Math.floor(random() * 6));
  s.ap = 1 + Math.ceil(s.roll / 2);
  rollPower(s);
  return true;
}
export function legalStep(s, { u, v, p }) {
  if (s.win || !s.roll || !s.ap || !s.units.includes(u) || u.team !== s.side)
    return false;
  return v
    ? targets(s, u).includes(v)
    : cells.includes(p) &&
        (distance(p, u.p) === 1 || (u.role === 4 && distance(p, u.p) === 2)) &&
        !s.walls.has(p) &&
        !s.units.some((t) => t.p === p);
}
