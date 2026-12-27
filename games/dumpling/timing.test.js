import { describe, it, expect } from "vitest";
import { cursor, judge, timingDelta } from "./timing.js";
import { advice } from "./review.js";
describe("dumpling timing", () => {
  it("coaches opposite corrections at the same position on the return pass", () => {
    for (let piece = 1; piece <= 4; piece++) {
      const speed = 0.78 + 0.12 * (piece - 1);
      for (const x of [0.25, 0.4, 0.6, 0.75]) {
        const outbound = timingDelta((2 + x) / speed, piece, 0.5);
        const inbound = timingDelta((4 - x) / speed, piece, 0.5);
        const points = judge(x, 0.5);
        expect(inbound).toBeCloseTo(-outbound);
        expect(advice([{ points, delta: outbound }])).toContain(x < 0.5 ? "晚" : "早");
        expect(advice([{ points, delta: inbound }])).toContain(x < 0.5 ? "早" : "晚");
      }
    }
  });
  it("matches the visible gold, green and outer bands in both directions", () => {
    for (const center of [0.32, 0.5, 0.68])
      for (const side of [-1, 1]) {
        expect(judge(center + side * 0.06, center)).toBe(100);
        expect(judge(center + side * 0.061, center)).toBe(70);
        expect(judge(center + side * 0.14, center)).toBe(70);
        expect(judge(center + side * 0.141, center)).toBe(20);
      }
  });
  it("sweeps both ways and speeds up each round", () => {
    for (let piece = 1; piece <= 4; piece++) {
      const period = 2 / (0.78 + 0.12 * (piece - 1));
      expect(cursor(period / 2, piece)).toBeCloseTo(1);
      expect(cursor(period, piece)).toBeCloseTo(0);
      expect(cursor(period * 0.75, piece)).toBeCloseTo(0.5);
      if (piece > 1)
        expect(cursor(0.5, piece)).toBeGreaterThan(cursor(0.5, piece - 1));
    }
  });
});
