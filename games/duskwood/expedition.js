// Optional local campaign. Keep its streams separate from terrain generation.
import { maxHp, random, distance } from './rules.js';
export function embark(s, roles, die) {
  if (
    !s.solo ||
    s.depth !== 0 ||
    new Set(roles).size !== 2 ||
    roles.length !== 2 ||
    roles.some((r) => !Number.isInteger(r) || r < 0 || r >= 12) ||
    !Number.isInteger(die) ||
    die < 0 ||
    die >= 8
  )
    throw Error('party');
  s.run = { roles, die, coins: 0, items: [], level: 0, event: -1, rolls: 0 };
  roles.forEach((r, i) => {
    s.units[i].role = r;
  });
  return s;
}
const allies = (s) => s.units.filter((u) => !u.team);
const heal = (u, n) => {
  u.hp = Math.min(maxHp(u), u.hp + n);
};
function boon(s, k) {
  const party = allies(s);
  if (!party.length) return;
  const weak = party.reduce((a, b) => (a.hp <= b.hp ? a : b));
  switch (k) {
    case 0:
      heal(weak, 2);
      break;
    case 1:
      weak.shield = true;
      break;
    case 2:
      s.run.coins++;
      break;
    case 3:
      party.forEach((u) => heal(u, 1));
      break;
    case 4:
      weak.empowered = true;
      break;
    case 5:
      weak.ward = true;
      break;
  }
}
export function trigger(s, kind) {
  for (const id of s.run.items)
    if (Math.floor(id / 6) === kind) boon(s, id % 6);
}
export function rollPower(s) {
  if (!s.run || s.side) return;
  const r = s.run,
    party = allies(s);
  const has = (i) => party.some((u) => u.role === i);
  r.rolls++;
  if (has(0) && r.rolls % 3 === 1) boon(s, 1);
  if (has(7)) boon(s, 3);
  if (has(8) && r.rolls % 3 === 1) s.ap++;
  if (has(9))
    for (const v of s.units)
      if (v.team && party.some((u) => distance(u.p, v.p) === 1))
        v.hp = Math.max(1, v.hp - 1);
  if (s.roll === 1 && has(11)) s.ap++;
  if (r.die === 0 && s.roll <= 2) s.ap++;
  if (r.die === 1 && s.roll % 2 === 0) boon(s, 1);
  if (r.die === 2 && s.roll % 2) boon(s, 3);
  if (r.die === 3 && s.roll >= 5) party.forEach((u) => (u.empowered = true));
  if (r.die === 4 && s.roll === 6) r.coins += 3;
  if (r.die === 5 && s.roll <= 3) party.forEach((u) => (u.ward = true));
  if (r.die === 6 && s.roll === 4) s.ap += 2;
  if (r.die === 7 && s.roll === 1) for (let k = 0; k < 6; k++) boon(s, k);
  if (s.roll === 6) trigger(s, 0);
}
export function afterStep(s, { u, v, p }, item) {
  if (!s.run || u.team) return;
  if (v) {
    if (u.role === 10) v.poison = 2;
    if (u.role === 6 && v.hp <= 0) {
      const mate = s.units.find((t) => !t.team && t !== u);
      if (mate) heal(mate, 3);
      else
        s.units.push({
          p: v.p,
          mage: 1 - u.mage,
          role: s.run.roles[1 - u.mage],
          hp: 3,
          team: 0,
        });
    }
    if (v.hp <= 0) {
      s.run.coins += 2;
      trigger(s, 1);
    }
  } else {
    if (item === 7) {
      s.run.coins += 2;
      trigger(s, 2);
    }
    if (item === 3 || item === 4) trigger(s, 3);
    if (
      u.role === 5 &&
      [...s.terrain].some(([i, t]) => t === 1 && distance(i, p) === 1)
    )
      heal(u, 1);
  }
}
export function layer(s) {
  if (!s.run || s.depth % 4 || !s.depth) return;
  const r = s.run;
  r.level++;
  r.coins += 2;
  trigger(s, 4);
  r.event = Math.floor(
    random(s.forestSeed + Math.imul(r.level, 2654435761))() * 10,
  );
  if (r.event < 6) boon(s, r.event);
  if (r.event === 6) s.danger = [];
  if (r.event === 7)
    s.units.filter((u) => u.team).forEach((u) => (u.shield = true));
  if (r.event === 8) allies(s).forEach((u) => (u.ward = true));
  if (r.event === 9)
    s.units.filter((u) => u.team).forEach((u) => (u.poison = 2));
  if (r.level % 3 === 0) {
    const boss = s.units.find((u) => u.team && !u.boss);
    if (boss) Object.assign(boss, { boss: true, hp: 14 });
  }
  r.shop = true;
}
export function offers(s) {
  const r = s.run;
  const rng = random(s.forestSeed ^ Math.imul(r.level, 1597334677));
  const pool = Array.from({ length: 30 }, (_, i) => i).filter(
    (i) => !r.items.includes(i),
  );
  return Array.from(
    { length: Math.min(3, pool.length) },
    () => pool.splice(Math.floor(rng() * pool.length), 1)[0],
  );
}
export function buy(s, id) {
  const r = s.run;
  if (!r.shop || (id !== -1 && (r.coins < 3 || !offers(s).includes(id))))
    return false;
  if (id === -1) boon(s, 0);
  else {
    r.items.push(id);
    r.coins -= 3;
  }
  r.shop = false;
  return true;
}
export function saveRun(s) {
  return JSON.stringify({
    ...s,
    terrain: [...s.terrain],
    walls: [...s.walls],
    rng: s.rng.state(),
    version: 1,
  });
}
export function loadRun(data) {
  const s = JSON.parse(data);
  if (
    s?.version !== 1 ||
    !s.solo ||
    !s.duel ||
    !s.run ||
    !Number.isInteger(s.rng) ||
    !s.units.length ||
    s.units.some(
      (u) =>
        ![0, 1].includes(u.team) ||
        ![0, 1].includes(u.mage) ||
        !Number.isInteger(u.p) ||
        u.p < 0 ||
        u.p > 62,
    ) ||
    !Array.isArray(s.run.items) ||
    !Array.isArray(s.danger)
  )
    throw Error('save');
  return {
    ...s,
    terrain: new Map(s.terrain),
    walls: new Set(s.walls),
    rng: random(s.rng),
  };
}
