import { following, stream } from "./seasons.js";

function original(seed) {
  const random = stream(seed, 6);
  return Array.from({ length: 6 }, (_, i) => ({
    i,
    angle: (i * Math.PI) / 3 + random() * 0.23,
    radius: 13 + random() * 2,
    rotations: [random(), random(), random()],
    order: random(),
  }));
}

function sequence(sites) {
  return [...sites]
    .sort((a, b) => a.order - b.order)
    .map((s) => s.i)
    .join("");
}

export function shrinePlan(seed) {
  const sites = original(seed);
  // following() alternates even and odd, including at the cycle boundary.
  // Keep even worlds fixed so a correction cannot cascade to other worlds.
  if (seed % 2 === 0) return sites;
  // 421 * 847981 = 357000001. Undo the world step modulo one million.
  const previous = ((seed + 1000000 - 32719) * 847981) % 1000000;
  const neighbours = [previous, following(seed)].map((s) =>
    sequence(original(s)),
  );
  if (!neighbours.includes(sequence(sites))) return sites;
  const sorted = [...sites].sort((a, b) => a.order - b.order);
  // At most two starting shrines are taken by the neighbours.
  const start = sorted.find((s) =>
    neighbours.every((n) => Number(n[0]) !== s.i),
  );
  start.order = -1;
  return sites;
}
