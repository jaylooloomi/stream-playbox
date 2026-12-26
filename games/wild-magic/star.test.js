import { it, expect } from "vitest";
import { starRound } from "./star";
it("allows exactly one attempt at each even shrine", () => {
  const s = starRound(123);
  for (let i = 1; i <= 6; i++) {
    const t = i * 10;
    s.begin(i, t);
    if (i % 2) {
      expect(s.peek(t).visible).toBe(false);
      continue;
    }
    const hit = t + s.peek(t).center * (i === 2 ? 4.4 : 3.6);
    expect(s.catchStar(hit)).toBe(true);
    expect(s.catchStar(hit)).toBeNull();
    expect(s.peek(hit).stars).toBe(i / 2);
  }
  expect(s.peek(62.3).result).toContain("三星");
});
it("survives a skipped window, timeout, and a premature click", () => {
  const s = starRound();
  s.begin(4, 10);
  expect(s.peek(11).active).toBe(true);
  expect(s.catchStar(14)).toBeNull();
  s.begin(6, 20);
  expect(s.catchStar(20.1)).toBe(false);
  expect(s.peek(20.2).result).toContain("太早");
  expect(s.peek(22).visible).toBe(false);
});
it("gives newcomers time and varies the last two windows by seed", () => {
  const zones = (seed) => {
    const s = starRound(seed);
    return [2, 4, 6].map((count) => {
      s.begin(count, count);
      return s.peek(count).center;
    });
  };
  expect(zones(123)).toEqual(zones(123));
  expect(zones(123)).not.toEqual(zones(124));
  expect(zones(123)[1]).toBeLessThan(zones(123)[2]);
  const s = starRound();
  s.begin(2, 0);
  expect(s.peek(2).ready).toBe(true);
  expect(s.peek(3).ready).toBe(true);
});
