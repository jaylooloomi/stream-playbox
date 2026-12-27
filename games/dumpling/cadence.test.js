import { expect, it } from "vitest";
import { cadence, tableTime } from "./cadence.js";

it("varies the pace and hold independently without skipping an endpoint", () => {
  const beats = Array.from({ length: 100 }, (_, i) =>
    cadence(i, { seed: i * 0.314, duration: 5.5 + (i % 3) }),
  );
  for (const [i, b] of beats.entries()) {
    if (i) {
      expect(b.rate).not.toBeCloseTo(beats[i - 1].rate, 2);
      expect(b.pause).not.toBe(beats[i - 1].pause);
    }
    const start = 0.258 * (b.duration - b.pause);
    expect(tableTime(0, b)).toBe(0);
    expect(tableTime(start / b.duration, b)).toBeCloseTo(0.258, 8);
    expect(tableTime((start + b.pause) / b.duration, b)).toBeCloseTo(0.258, 8);
    expect(tableTime(1, b)).toBeCloseTo(1, 8);
  }
});
