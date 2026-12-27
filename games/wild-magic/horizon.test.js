import { it, expect } from "vitest";
import { ridge } from "./horizon";
it("rebuilds continuous ridge geometry deterministically across seeds", () => {
  const layer = ridge(1);
  layer.rebuild(123);
  const a = layer.geometry.attributes.position.array.slice();
  layer.rebuild(124);
  expect(layer.geometry.attributes.position.array).not.toEqual(a);
  layer.rebuild(123);
  expect(layer.geometry.attributes.position.array).toEqual(a);
  expect(layer.geometry.attributes.normal.array.every(Number.isFinite)).toBe(
    true,
  );
});
