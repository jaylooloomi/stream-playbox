import { it, expect } from "vitest";
import { radarTarget } from "./radar";

it("keeps tower and shrine selection aligned after a camera turn", () => {
  const tower = { x: 0, z: 26 };
  const shrine = { x: 0, z: 14 };
  const sites = [tower, shrine];
  for (const angle of [0, Math.PI / 2, -2.7, 8]) {
    const tap = (r) =>
      radarTarget(
        60 - r * Math.sin(angle),
        60 + r * Math.cos(angle),
        angle,
        sites,
      );
    expect(tap(43)).toBe(tower);
    expect(tap(23)).toBe(shrine);
    expect(tap(0)).toBeNull();
  }
});
