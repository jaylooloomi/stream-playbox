import { expect, it } from "vitest";
import { verdict } from "./foley";
import { spliceLoop } from "./radio";
import { Summit, arrivalTime, gap } from "./summit";

it("crossfades the tail onto the original sample before loopStart", () => {
  const input = Float32Array.from([
    0.2, 0.12, 0.03, 0.025, 0.024, -0.6, -0.5, -0.4, -0.3,
  ]);
  const raw = input.slice();
  spliceLoop(input, 4);
  expect(input.subarray(0, 6)).toEqual(raw.subarray(0, 6));
  expect(input.at(-1)).toBe(raw[3]);
  expect(Math.abs(input.at(-1)! - input[4])).toBeLessThan(0.002);
});

it("classifies directions without changing hit credit or giving a recovery bonus", () => {
  const s = new Summit();
  const cases = [
    [0, "perfect", 100],
    [0.25, "early", 160],
    [-0.26, "late", 230],
    [null, "miss", 230],
    [0, "perfect", 330],
    [0.41, "miss", 330],
    [0, "perfect", 430],
    [0.18 - 1e-6, "perfect", 540],
    [-0.39 + 1e-6, "late", 610],
    [0, "perfect", 740],
  ] as const;
  for (const [i, [offset, kind, total]] of cases.entries()) {
    const target = arrivalTime((i + 1) * gap - (offset ?? -0.51));
    s.advance(target - s.elapsed);
    s.judge(offset !== null);
    expect(verdict(s.history[i])).toBe(kind);
    expect(s.score).toBe(total);
  }
  expect(s.finished).toBe(true);
  expect(s.elapsed).toBeLessThan(45);
});
