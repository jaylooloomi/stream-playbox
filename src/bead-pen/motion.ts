// Position is in board spacings. A short stroke ends with the tip above the
// centre of the socket, leaving the final part of the movement for contact.
export function smoothStep(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}
export function contactPose(
  f: number,
  distance: number,
  fromZ: number,
  raising: boolean,
) {
  const reach = 1 - Math.min(0.34, 0.52 / (1 + distance));
  const travel = smoothStep(f / reach);
  const press = smoothStep((f - reach) / (1 - reach));
  const bead = raising
    ? smoothStep((f - reach + 0.12) / (0.12 + 1 - reach))
    : 1 - press;
  const clearance = Math.min(3, distance * 0.19 + (raising ? 0.02 : 0.52));
  const z =
    fromZ +
    (0.96 - fromZ) * travel +
    Math.sin(Math.PI * travel) * clearance -
    (raising ? 0 : 0.77 * press);
  return { travel, z, bead };
}

// Successive holes sit one or sqrt(2) spacings apart. Keep the tool moving
// across them, and reserve the higher arc for a gap between separate strokes.
export function strokePose(
  f: number,
  distance: number,
  fromZ: number,
  raising: boolean,
) {
  if (distance > 1.5) return contactPose(f, distance, fromZ, raising);
  const t = Math.max(0, Math.min(1, f));
  const travel = 0.84 * t + 0.16 * smoothStep(t);
  const surface = raising ? 0.96 : 0.19;
  const z =
    fromZ +
    (surface - fromZ) * smoothStep(t) +
    Math.sin(Math.PI * t) * (raising ? 0.055 : 0.035);
  const bead = raising
    ? smoothStep((travel - 0.35) / 0.65)
    : 1 - smoothStep((travel - 0.08) / 0.72);
  return { travel, z, bead };
}
export function strokeTime(distance: number, raising: boolean, pace: number) {
  const travel =
    distance > 1.5
      ? 0.075 + 0.052 * Math.sqrt(distance)
      : 0.072 + 0.027 * distance;
  return travel * pace * (raising ? 1 : 0.63);
}
export const readTime = 1.65;
export const beadRadius = 0.437;
export const capRadius = 0.71;
const contactDistance = beadRadius + capRadius;
export function capLift(dx: number, dy: number, dz: number) {
  const vertical = contactDistance ** 2 - dx * dx - dy * dy;
  if (vertical <= 0 || dz >= contactDistance) return 0;
  return Math.max(0, Math.sqrt(vertical) - dz);
}
export function sweepPosition(
  remaining: number,
  speed: number,
  reduced: boolean,
) {
  if (reduced || speed > 2 || remaining <= 0) return Infinity;
  return (readTime - remaining - 0.76) * 34;
}
export const resetTime = 1.05;
export function turnFraction(remaining: number) {
  return smoothStep(1 - remaining / 0.56);
}

// A socket constrains the ball to the board normal. After release, approximate
// the field gradient by x'' = a + k*x. Normalising the analytic solution at
// the seating distance gives a finite time of impact without Euler drift.
export function flightFraction(t: number, pull: number) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return (Math.cosh(t * pull) - 1) / (Math.cosh(pull) - 1);
}
export function rebound(t: number, strength: number) {
  if (t <= 0 || t >= 0.105) return 0;
  return strength * 0.13 * Math.exp(-27 * t) * Math.abs(Math.sin(62 * t));
}

export type Flight = {
  start: number;
  from: number;
  duration: number;
  strength: number;
  up: boolean;
  struck: boolean;
};
export function release(
  from: number,
  up: boolean,
  strength: number,
  start: number,
): Flight {
  return {
    from,
    up,
    start,
    strength,
    struck: false,
    duration: (up ? 0.055 : 0.048) - 0.014 * strength,
  };
}
export function flightHeight(flight: Flight, now: number, reduced: boolean) {
  const { from, start, duration, up, strength } = flight;
  const t = now - start;
  if (t < duration) {
    return (
      from +
      (Number(up) - from) *
        flightFraction(t / duration, up ? 2.5 + strength : 1.1)
    );
  }
  // Always draw the contact itself once, even when a frame skips the apex.
  const recoil =
    !flight.struck || reduced ? 0 : rebound(t - duration, strength);
  flight.struck = true;
  return up ? 1 - recoil : 0.42 * recoil;
}

// A broad return stroke alternates direction at each occupied scan line.
// Four starting sides provide horizontal and vertical waves, including for
// drawings whose original pen order crossed back and forth repeatedly.
export function sweepOrder(ids: number[], width: number, side: number) {
  const horizontal = side < 2;
  const lane = (i: number) => (horizontal ? Math.floor(i / width) : i % width);
  const along = (i: number) => (horizontal ? i % width : Math.floor(i / width));
  const sign = side % 2 ? -1 : 1;
  const tracks = new Map<number, number[]>();
  for (const i of ids) {
    const k = lane(i);
    if (!tracks.has(k)) tracks.set(k, []);
    tracks.get(k)!.push(i);
  }
  return [...tracks.keys()]
    .sort((a, b) => sign * (a - b))
    .flatMap((k, j) =>
      tracks
        .get(k)!
        .sort((a, b) => (j % 2 ? -1 : 1) * sign * (along(a) - along(b))),
    );
}
// Two rings travel out from the finished picture. Beads in the drawing dip
// and spring back while empty sockets lift briefly as the field passes.
export const cheerTime = 2.1;
export function cheerPulse(distance: number, t: number) {
  let pulse = 0;
  for (const [delay, strength] of [[0, 1], [0.42, 0.6]]) {
    const phase = ((t - delay) * 24 - distance) / 5;
    if (phase > 0 && phase < 1)
      pulse = Math.max(pulse, strength * Math.sin(Math.PI * phase) ** 2);
  }
  return pulse;
}
export function holdFor(path: number[]) {
  let breaks = 0;
  for (let j = 1; j < path.length; j++) {
    const d = Math.abs(path[j] - path[j - 1]);
    if (d > 1 && Math.abs(d - 31) > 1) breaks++;
  }
  return Math.min(2.65, 1.36 + path.length * 0.0065 + breaks * 0.026);
}
export function differentIndex(previous: number, count: number, roll: number) {
  if (previous < 0) return Math.floor(roll * count);
  const index = Math.floor(roll * (count - 1));
  return index >= previous ? index + 1 : index;
}
