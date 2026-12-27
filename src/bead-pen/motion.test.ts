import { describe, it, expect } from 'vitest';
import {
  contactPose,
  beadRadius,
  capRadius,
  capLift,
  strokePose,
  sweepPosition,
  strokeTime,
  turnFraction,
  resetTime,
  readTime,
  release,
  flightHeight,
  flightFraction,
  holdFor,
  sweepOrder,
  differentIndex,
  cheerPulse,
  cheerTime,
} from './motion';
describe('magnetic snap and return', () => {
  it('accelerates toward the seat and rebounds on the inside only', () => {
    for (const up of [false, true]) {
      const slow = release(Number(!up), up, 0.5, 0);
      const fast = release(Number(!up), up, 1.3, 0);
      expect(fast.duration).toBeLessThan(slow.duration);
      for (const flight of [slow, fast]) {
        expect(flightHeight(flight, 0, false)).toBe(Number(!up));
        expect(flightHeight(flight, flight.duration, false)).toBe(Number(up));
        expect(flightHeight(flight, flight.duration + 0.018, false)).not.toBe(
          Number(up),
        );
        for (let ms = 1; ms < 130; ms++) {
          const h = flightHeight(flight, flight.duration + ms / 1000, false);
          expect(h).toBeGreaterThanOrEqual(0);
          expect(h).toBeLessThanOrEqual(1);
        }
        expect(flightHeight(flight, 0.3, false)).toBe(Number(up));
      }
    }
    expect(flightFraction(0.5, 3)).toBeLessThan(0.25);
  });
  it('always presents the contact even if one frame spans the whole jump', () => {
    const f = release(0, true, 1, 0);
    expect(flightHeight(f, 0.07, false)).toBe(1);
    expect(flightHeight(f, 0.08, true)).toBe(1);
  });
  it('sweeps sparse artwork exactly once from each edge and varies timing', () => {
    const path = [1, 2, 30, 31, 42, 62, 210, 553, 588];
    const orders = new Set<string>();
    for (let i = 0; i < 4; i++) {
      const order = sweepOrder(path, 31, i);
      expect(order).toHaveLength(path.length);
      expect(new Set(order)).toEqual(new Set(path));
      orders.add(order.join());
    }
    expect(orders.size).toBe(4);
    expect(holdFor(path)).toBeGreaterThan(holdFor([1, 2, 3]));
    expect(holdFor(Array.from({ length: 589 }, (_, i) => i))).toBeLessThan(3);
    for (const count of [3, 4])
      for (let last = 0; last < count; last++)
        for (const roll of [0, 0.33, 0.5, 0.99])
          expect(differentIndex(last, count, roll)).not.toBe(last);
  });
});
describe('magnetic contact', () => {
  it('keeps the rounded eraser tangent to the highest nearby bead on diagonal and turning strokes', () => {
    for (const [x, y] of [
      [1, 0],
      [1, 1],
      [0, -1],
      [-1, 1],
    ]) {
      for (let i = 0; i <= 100; i++) {
        const pose = strokePose(i / 100, Math.hypot(x, y), 0.19, false);
        const cells = [
          [x, y, pose.bead],
          [x + 1, y, 1],
          [x, y + 1, 1],
        ];
        const offsets = cells.map(
          ([cx, cy, h]) =>
            [
              pose.travel * x - cx,
              pose.travel * y - cy,
              pose.z +
                capRadius -
                (-0.5 + 0.89 * h + 0.15 * Math.sin(Math.PI * h)),
            ] as const,
        );
        const lift = Math.max(...offsets.map(([a, b, c]) => capLift(a, b, c)));
        const nearest = Math.min(
          ...offsets.map(([a, b, c]) => Math.hypot(a, b, c + lift)),
        );
        expect(nearest).toBeGreaterThanOrEqual(capRadius + beadRadius - 1e-8);
        if (lift > 0) expect(nearest).toBeCloseTo(capRadius + beadRadius);
      }
    }
    expect(capLift(2, 0, 0)).toBe(0);
  });
  it('sweeps once across the board with clear margins and skips reduced motion or fast playback', () => {
    expect(sweepPosition(readTime, 1, false)).toBeLessThan(-24);
    expect(sweepPosition(readTime - 0.76, 1, false)).toBeCloseTo(0);
    expect(sweepPosition(0.02, 1, false)).toBeGreaterThan(24);
    expect(sweepPosition(0.9, 4, false)).toBe(Infinity);
    expect(sweepPosition(0.9, 1, true)).toBe(Infinity);
  });
  it('lifts the bead at the tip and presses it back after reaching the socket', () => {
    for (const distance of [0, 1, 1.41, 8, 35]) {
      for (const raising of [true, false]) {
        const fromZ = raising ? 0.19 : 0.96;
        const start = contactPose(0, distance, fromZ, raising);
        expect(start).toMatchObject({
          bead: Number(!raising),
          z: fromZ,
          travel: 0,
        });
        let previous = start;
        for (let i = 1; i <= 100; i++) {
          const pose = contactPose(i / 100, distance, fromZ, raising);
          expect(pose.travel).toBeGreaterThanOrEqual(previous.travel);
          expect(
            (pose.bead - previous.bead) * (raising ? 1 : -1),
          ).toBeGreaterThanOrEqual(0);
          if (!raising && pose.bead < 1) expect(pose.travel).toBe(1);
          if (pose.travel === 1)
            expect(pose.z).toBeGreaterThan(
              -0.063 + 0.89 * pose.bead + 0.15 * Math.sin(Math.PI * pose.bead),
            );
          previous = pose;
        }
        expect(previous.bead).toBe(Number(raising));
        expect(previous.z).toBeCloseTo(raising ? 0.96 : 0.19);
      }
    }
  });
});

describe('continuous pen strokes', () => {
  it('keeps sliding while adjacent beads rise or fall and lifts between separate strokes', () => {
    for (const raising of [true, false]) {
      const surface = raising ? 0.96 : 0.19;
      for (const d of [1, Math.SQRT2]) {
        let previous = strokePose(0, d, surface, raising);
        for (let frame = 1; frame <= 60; frame++) {
          const pose = strokePose(frame / 60, d, surface, raising);
          expect(pose.travel).toBeGreaterThan(previous.travel);
          expect(pose.z).toBeLessThanOrEqual(surface + 0.056);
          expect(
            raising ? pose.bead >= previous.bead : pose.bead <= previous.bead,
          ).toBe(true);
          previous = pose;
        }
        expect(previous.bead).toBe(Number(raising));
        expect(previous.travel).toBeCloseTo(1);
      }
      expect(strokePose(0.5, 10, surface, raising).z).toBeGreaterThan(2);
    }
  });
  it('leaves the completed image visible before turning the pen over', () => {
    expect(turnFraction(readTime)).toBe(0);
    expect(turnFraction(resetTime)).toBe(0);
    expect(turnFraction(0.28)).toBeCloseTo(0.5);
    expect(turnFraction(0)).toBe(1);
    for (const spacing of [1, 1.414, 8, 32])
      expect(strokeTime(spacing, false, 1)).toBeLessThan(
        strokeTime(spacing, true, 1),
      );
  });
});

describe('reveal ripple', () => {
  it('stays bounded, reaches every socket and ends before the next cue', () => {
    const furthest = Math.hypot(30, 18);
    for (let distance = 0; distance <= furthest; distance += 0.5) {
      let peak = 0;
      for (let t = 0; t <= cheerTime; t += 1 / 240) {
        const pulse = cheerPulse(distance, t);
        expect(pulse).toBeGreaterThanOrEqual(0);
        expect(pulse).toBeLessThanOrEqual(1);
        peak = Math.max(peak, pulse);
      }
      expect(peak).toBeGreaterThan(0.9);
    }
    // Both rings have left the farthest corner, so nothing snaps back.
    expect(cheerPulse(furthest, cheerTime)).toBe(0);
    expect(cheerPulse(0, 0)).toBe(0);
  });
});
