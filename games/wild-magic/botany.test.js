import { it, expect } from "vitest";
import { grassTuft, wildflower } from "./botany";
it("keeps roots grounded without degenerate faces or missing tints", () => {
  for (const shape of [
    grassTuft(),
    wildflower(),
    grassTuft(true),
    wildflower(true),
  ]) {
    const { position, normal, plantTint } = shape.attributes;
    expect(plantTint.count).toBe(position.count);
    for (let i = 0; i < normal.count; i++) {
      expect(
        Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)),
      ).toBeCloseTo(1);
    }
    shape.computeBoundingBox();
    expect(shape.boundingBox.min.y).toBeLessThanOrEqual(0);
    expect(shape.boundingBox.max.y).toBeGreaterThanOrEqual(1);
  }
});
it("keeps stems and centres independent of the petal tint", () => {
  const tint = wildflower().attributes.plantTint;
  const flags = Array.from({ length: tint.count }, (_, i) => tint.getW(i));
  expect(new Set(flags)).toEqual(new Set([0, 1]));
});
