import { expect, it } from "vitest";
import { FinishTape, tick } from "./race";
import { compress, suspension } from "./suspension";

it("keeps spring impulses separate from wheel travel and settles after a turn", () => {
  for (const impact of [0, -5, 6, 8]) {
    const a = suspension();
    compress(a, tick, 0.2, 1, impact, true);
    expect(Math.sign(a.heave)).toBe(impact ? -1 : 1);
    expect(Math.sign(a.pitch)).toBe(impact > 0 ? 1 : -1);
    expect(a.lag).toBeLessThan(a.roll);
    expect(a.roll).toBeLessThan(a.slip);
    for (let i = 0; i < 240; i++) compress(a, tick, 0.2, 0, 0, false);
    expect(a.travel).toBeCloseTo(48.2);
    for (const key of ["roll", "pitch", "slip", "lag", "heave"] as const)
      expect(Math.abs(a[key])).toBeLessThan(0.0001);
  }
});

it("freezes chassis and wheel states on the finish tape", () => {
  const motion = suspension();
  const tape = new FinishTape();
  const car = { motion, x: 0, v: 20, s: 898, place: 0, steering: 0 };
  compress(motion, tick, 0.18, 0.8, -5, false);
  const saved = { ...motion };
  tape.record([car]);
  compress(motion, tick, 0.21, -1, 0, false);
  tape.record([car]);
  expect(tape.sample(0)[0].motion).toEqual(saved);
  expect(tape.sample(tick)[0].motion).toEqual(motion);
});
