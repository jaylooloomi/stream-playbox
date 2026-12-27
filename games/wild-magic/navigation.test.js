import { expect, it } from "vitest";
import * as T from "three";
import { pickDestination } from "./navigation";

const ray = new T.Raycaster(new T.Vector3(0, 2, 0), new T.Vector3(0, 0, -1));
function box(z) {
  const mesh = new T.Mesh(new T.BoxGeometry());
  mesh.position.set(0, 2, z);
  mesh.updateMatrixWorld();
  return mesh;
}
it("picks the nearer crystal or tower, ignoring hidden cutaway parts", () => {
  const floor = box(5);
  const shrine = { stone: box(-5), halo: box(4), p: new T.Vector3(0, 0, -5) };
  const roof = new T.Group();
  roof.add(box(-3));
  const room = {
    panels: box(-8),
    roof,
    windows: box(-1),
    tower: { p: new T.Vector3(0, 0, -8) },
  };
  room.windows.visible = false;
  const pick = () => pickDestination(ray, floor, [shrine], [room]);
  expect(pick()).toBe(room.tower.p);
  roof.visible = false;
  expect(pick()).toBe(shrine.p);
  shrine.stone.visible = false;
  expect(pick()).toBe(room.tower.p);
  room.panels.visible = false;
  expect(pick()).toBeUndefined();
});
it("retains the valley boundary for ground taps", () => {
  const goal = pickDestination(ray, box(-45), [], []);
  expect(goal.y).toBe(0);
  expect(goal.length()).toBeCloseTo(33);
});
