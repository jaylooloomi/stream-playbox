import { it, expect } from "vitest";
import { tourTransition } from "./transition";
it("holds the final result before hiding the world change", () => {
  const t = tourTransition();
  for (let i = 0; i < 80; i++)
    expect(t.step(0.08, true, true, false)).toEqual({
      swap: false,
      opacity: 0,
    });
  let frame;
  for (let i = 0; i < 9; i++) frame = t.step(0.08, true, false, false);
  expect(frame).toEqual({ swap: true, opacity: 1 });
  for (let i = 0; i < 11; i++) frame = t.step(0.08, false, false, false);
  expect(frame).toEqual({ swap: false, opacity: 0 });
});
it("fades back when the player takes control", () => {
  const t = tourTransition();
  for (let i = 0; i < 40; i++) t.step(0.08, true, false, false);
  expect(t.step(0.08, false, false, false).opacity).toBeGreaterThan(0);
  for (let i = 0; i < 12; i++)
    expect(t.step(0.08, false, false, false).swap).toBe(false);
  expect(t.step(0.08, true, false, false).opacity).toBe(0);
});
it("changes worlds without a flash when reduced motion is enabled", () => {
  const t = tourTransition();
  let frame;
  for (let i = 0; i < 38; i++) frame = t.step(0.08, true, false, true);
  expect(frame).toEqual({ swap: true, opacity: 0 });
  expect(t.step(0.08, false, false, true)).toEqual({ swap: false, opacity: 0 });
});
