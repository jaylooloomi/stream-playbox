import { it, expect } from "vitest";
import { scatterLights } from "./fireflies";

it("replays a field with even area coverage and room for vertical flight", () => {
  const points = new Float32Array(720 * 3);
  scatterLights(points, 123);
  const original = points.slice();
  let inner = 0;
  for (let i = 0; i < points.length; i += 3) {
    const radius = Math.hypot(points[i], points[i + 2]);
    expect(radius).toBeLessThanOrEqual(32);
    expect(points[i + 1]).toBeGreaterThan(0.28);
    if (radius < 16) inner++;
  }
  expect(inner).toBeGreaterThan(140);
  expect(inner).toBeLessThan(220);
  scatterLights(points, 84502);
  expect(points).not.toEqual(original);
  scatterLights(points, 123);
  expect(points).toEqual(original);
});
