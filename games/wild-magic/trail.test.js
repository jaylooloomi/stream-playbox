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

it("keeps the pointer legible over obstacles and still in reduced motion", () => {
  const group = new T.Group();
  const show = trail(group, new T.Texture());
  const cam = new T.PerspectiveCamera();
  cam.rotation.y = 1;
  const start = new T.Vector3(),
    goal = new T.Vector3(12, 0, 6);
  show(start, [goal], 0, true, cam);
  const pointer = group.children[2];
  expect(pointer.visible).toBe(true);
  expect(pointer.material.depthTest).toBe(false);
  expect(pointer.quaternion.equals(cam.quaternion)).toBe(true);
  const height = pointer.position.y;
  show(start, [goal], 1, true, cam);
  expect(pointer.position.y).toBe(height);
  show(goal, [goal], 2, false, cam);
  expect(pointer.visible).toBe(false);
  show(start, null, 3, false, cam);
  expect(pointer.visible).toBe(false);
});
