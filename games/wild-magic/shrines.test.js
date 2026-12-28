import { expect, it } from "vitest";
import { shrinePlan } from "./shrines";
import { following, stream } from "./seasons";

const order = (seed) =>
  shrinePlan(seed)
    .sort((a, b) => a.order - b.order)
    .map((s) => s.i)
    .join("");
it("separates adjacent duplicate tours, including links opened directly", () => {
  expect(following(1236)).toBe(553075);
  expect(order(1236)).toBe("230514");
  expect(order(553075)).not.toBe(order(1236));
  expect(order(553075)).not.toBe(order(following(553075)));
  expect(order(123)).toBe("203154");
  expect(shrinePlan(553075)).toEqual(shrinePlan(553075));
});
it("retains the original shrine positions and pedestal rotations", () => {
  for (const seed of [0, 123, 1236, 553075, 999999]) {
    const r = stream(seed, 6);
    for (const s of shrinePlan(seed)) {
      expect(s.angle).toBe((s.i * Math.PI) / 3 + r() * 0.23);
      expect(s.radius).toBe(13 + r() * 2);
      expect(s.rotations).toEqual([r(), r(), r()]);
      r();
    }
  }
});
