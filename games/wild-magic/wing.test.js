import { it, expect } from "vitest";
import * as T from "three";
import { moveMote } from "./motes";
import { butterflyWing } from "./wing";

it("keeps both wings hinged on the body with symmetric tips during flight", () => {
  const wing = butterflyWing();
  const tip = new T.Vector3(1, 0, 0.92);
  const left = new T.Object3D(),
    right = new T.Object3D();
  expect(wing.attributes.position.count).toEqual(wing.attributes.color.count);
  for (const age of [0, 0.15, 0.4, 3, 120]) {
    for (let i = 0; i < 24; i += 2) {
      moveMote(left, 2, i, age, 1.3);
      moveMote(right, 2, i + 1, age, 1.3);
      expect(left.position.equals(right.position)).toBe(true);
      const a = left.localToWorld(tip.clone()),
        b = right.localToWorld(tip.clone());
      expect(a.y).toBeCloseTo(b.y);
      expect(a.distanceTo(b)).toBeGreaterThan(0.2);
      const root = new T.Vector3(0, 0, 0.63);
      expect(
        left.localToWorld(root.clone()).distanceTo(right.localToWorld(root)),
      ).toBeCloseTo(0);
    }
  }
});
