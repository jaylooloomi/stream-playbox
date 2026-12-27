import { expect, it } from "vitest";
import { harborPasses } from "./harbor.js";

it.each([10, 24, 30, 60, 120])("shares the offscreen budget at %i fps", (fps) => {
  const schedule = harborPasses();
  expect(schedule(0, 1, true)).toEqual({ shadow: true, mirror: true });
  let shadow = 0, mirror = 0;
  for (let i = 1; i <= fps * 3; i++) {
    const next = schedule(i / fps, 1, true);
    expect(next.shadow && next.mirror).toBe(false);
    shadow += Number(next.shadow);
    mirror += Number(next.mirror);
  }
  expect(Math.abs(shadow - mirror)).toBeLessThanOrEqual(1);
  expect(Math.min(shadow, mirror)).toBeGreaterThanOrEqual(Math.min(14, fps));
  expect(schedule(3, 2, true)).toEqual({ shadow: true, mirror: true });
});

it("refreshes the reflection when leaving reduced motion", () => {
  const schedule = harborPasses();
  expect(schedule(1, 1, false)).toEqual({ shadow: true, mirror: false });
  expect(schedule(1.1, 1, false)).toEqual({ shadow: true, mirror: false });
  expect(schedule(1.11, 1, true)).toEqual({ shadow: false, mirror: true });
});
