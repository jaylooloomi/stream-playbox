import { it, expect } from "vitest";
import * as T from "three";
import { trail } from "./trail";
it("follows the door waypoint instead of cutting a corner, then hides at arrival", () => {
  const scene = new T.Scene();
  const show = trail(scene, new T.Texture());
  const origin = new T.Vector3();
  const door = new T.Vector3(0, 0, 4),
    end = new T.Vector3(4, 0, 4);
  show(origin, [door, end], 0, true);
  const [lights, marker] = scene.children;
  expect(marker.position.x).toBe(4);
  expect(marker.position.z).toBe(4);
  const { position } = lights.geometry.attributes;
  expect(lights.geometry.drawRange.count).toBeGreaterThan(6);
  for (let i = 0; i < lights.geometry.drawRange.count; i++) {
    expect(
      Math.min(Math.abs(position.getX(i)), Math.abs(position.getZ(i) - 4)),
    ).toBeLessThan(1e-5);
  }
  show(end, [end], 1, false);
  expect(lights.visible || marker.visible).toBe(false);
  show(origin, null, 2, false);
  expect(lights.visible || marker.visible).toBe(false);
});
