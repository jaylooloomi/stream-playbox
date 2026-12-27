import { response, type Kind } from './props';
export type Hero = 'melon' | 'phone' | 'egg' | 'glass' | 'can';
// contact, resistance, critical hold, release, pre-failure strain, peak, slow-motion rate
export const profiles = {
  glass: [0.15, 0.84, 0.46, 0.18, 0.055, 0.81, 0.27],
  egg: [0.12, 0.54, 0.28, 0.33, 0.13, 0.49, 0.54],
  can: [0.21, 0.92, 0.37, 0.62, 0.34, 0.87, 0.8],
  melon: [0.24, 1.06, 0.52, 0.32, 0.28, 0.63, 0.38],
  phone: [0.18, 1.12, 0.42, 0.51, 0.19, 0.94, 0.65],
} as const;
const generic: Record<Kind, number[]> = {
  juicy: [0.18, 0.79, 0.33, 0.36],
  hard: [0.19, 1.2, 0.44, 0.25],
  brittle: [0.13, 0.76, 0.25, 0.17],
  soft: [0.26, 0.74, 0.28, 0.55],
  elastic: [0.22, 1.15, 0.35, 0.47],
  fold: [0.2, 1, 0.29, 0.61],
};
export function timing(height: number, kind: Kind, seed: number, hero?: Hero) {
  const contact = (3.35 - height) / 2.25;
  const [touch, rise, hold, burst] = hero ? profiles[hero] : generic[kind];
  const resist = contact + touch,
    limit = resist + rise;
  const critical = limit + hold * (0.86 + 0.28 * seed);
  return { contact, resist, limit, critical, end: critical + burst, burst };
}
export function capacity(kind: Kind, hero?: Hero) {
  return hero ? profiles[hero][5] : response[kind][0];
}
const clamp = (t: number) => Math.max(0, Math.min(1, t));
export function stroke(
  time: number,
  height: number,
  kind: Kind,
  seed: number,
  hero?: Hero,
) {
  const [, , limit] = response[kind];
  const {
    contact,
    resist,
    limit: hold,
    critical,
    end,
    burst,
  } = timing(height, kind, seed, hero);
  const phase =
    time < contact
      ? -1
      : time < resist
        ? 0
        : time < hold
          ? 1
          : time < critical
            ? 2
            : 3;
  const u = clamp((time - contact) / (resist - contact)),
    v = clamp((time - resist) / (hold - resist)),
    w = clamp((time - hold) / (critical - hold));
  const progress = 0.12 * u + 0.76 * v + 0.12 * w;
  const snap = clamp((time - critical) / burst);
  const broken = phase === 3 && limit < 1 && hero !== 'phone';
  const strain = hero ? profiles[hero][4] : Math.min(0.52, limit * 0.84);
  const rest = hero === 'phone' ? 0.26 : response[kind][1];
  const yieldAt = height * (1 - strain);
  const bottom = Math.min(
    yieldAt,
    Math.max(height * rest, broken ? 0.22 : 0.04),
  );
  const crushed =
    yieldAt +
    (bottom - yieldAt) * (1 - (1 - snap) ** (hero === 'can' ? 1.45 : 2.5));
  const release = clamp((time - end - 0.66) / 1.24);
  const gap =
    phase < 0
      ? 3.35 - time * 2.25
      : phase < 3
        ? height * (1 - progress * strain)
        : crushed + (3.35 - crushed) * release;
  const compression =
    kind === 'elastic'
      ? clamp(1 - gap / height)
      : phase < 3
        ? progress * strain
        : clamp(1 - crushed / height);
  const force = capacity(kind, hero) * (0.89 + 0.19 * seed);
  const load = release
    ? 0
    : clamp(
        force *
          (phase === 3
            ? 0.09 + 0.85 * Math.exp(-snap * 8)
            : 0.16 * u + 0.61 * v + 0.23 * w + 0.018 * w * Math.sin(time * 62)),
      );
  return {
    gap,
    compression,
    broken,
    load,
    phase,
    progress,
    snap,
    release,
    complete: time > end + 2.24,
  };
}
