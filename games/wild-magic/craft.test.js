import { expect, it } from "vitest";
import { firTier, leafCrown } from "./craft.js";

it("keeps detailed trees inside the footprint and triangle budget they replace", () => {
  for (const [shape, limit, reach] of [
    [leafCrown(), 130, 1.3],
    [firTier(), 40, 1.1],
  ]) {
    const { position, normal } = shape.attributes;
    expect(position.count / 3).toBeLessThanOrEqual(limit);
    expect(normal.count).toBe(position.count);
    expect([...position.array, ...normal.array].every(Number.isFinite)).toBe(
      true,
    );
    shape.computeBoundingSphere();
    for (let i = 0; i < position.count; i++)
      expect(Math.hypot(position.getX(i), position.getZ(i))).toBeLessThan(
        reach,
      );
  }
});
