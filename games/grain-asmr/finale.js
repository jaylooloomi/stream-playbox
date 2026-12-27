import { scoreGrain } from './physics.js';

// Plan only the approach and release. Free bodies decide where they finish.
export function lastPick(round, pair, particles, rand) {
  const style = (round - 1) % 4;
  const candidates = particles.filter((p) => !p.broken);
  const loose = [],
    wrong = [];
  for (const p of candidates) {
    const { x, y } = p.body.translation();
    if (scoreGrain(pair.indexOf(p.k), x, y) < 0) wrong.push(p);
    else if (y > 0.35 && y < 3.65) loose.push(p);
  }
  const rescue = style === 0 && wrong.length > 0;
  const source = rescue ? wrong : loose.length ? loose : candidates;
  let pick = source[Math.floor(rand() * source.length)];
  // Prefer a cluster that can really be lifted together on pouring routes.
  if (!rescue) {
    const sizes = new Map(source.map((p) => [p, p.body.translation()]));
    for (const p of source) {
      const a = sizes.get(p);
      if (
        source.filter(
          (o) =>
            o.k === p.k &&
            Math.hypot(sizes.get(o).x - a.x, sizes.get(o).y - a.y) < 0.68,
        ).length >= 5
      ) {
        pick = p;
        break;
      }
    }
  }
  return { pick, style, rescue, drift: (rand() - 0.5) * 0.18 };
}

export function approach(style, side, span, drift) {
  // Pull across from a stray, skim the outer rim, fan from the far lip,
  // or thread the space between bowls. No scripted score or final position.
  switch (style) {
    case 0:
      return {
        x: side * (2.1 + drift),
        y: -1.86 + span / 2,
        bend: -side * 1.35,
      };
    case 1:
      return {
        x: side * (3.62 + drift),
        y: -1.68 + span / 2,
        bend: side * 0.62,
      };
    case 2:
      return { x: side * (2.04 + drift), y: -0.44 + drift, bend: side * 1.16 };
    default:
      return {
        x: side * (0.42 + drift),
        y: -2.25 + span / 2,
        bend: -side * 1.72,
      };
  }
}
