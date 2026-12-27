import { it, expect } from "vitest";
import * as T from "three";
import { landscape } from "./landscape";
it("keeps meadow detail stable at the transition and restores it on recovery", () => {
  const scene = new T.Scene(),
    near = new T.BoxGeometry(),
    far = new T.PlaneGeometry();
  const batch = landscape(scene, new Set([near]), new T.MeshBasicMaterial());
  const variants = new Map([[near, far]]);
  batch.append(near, 0xabcdef, new T.Matrix4());
  batch.flush();
  const mesh = scene.children[0];
  const geometry = (z, low = true) => {
    batch.updateMeadow(new T.Vector3(0, 0, z), low, variants);
    return mesh.geometry;
  };
  expect(geometry(12)).toBe(near);
  expect(geometry(16)).toBe(far);
  expect(geometry(12)).toBe(far);
  expect(geometry(8)).toBe(near);
  expect(geometry(20)).toBe(far);
  expect(geometry(20, false)).toBe(near);
});
it("groups trees across the angle seam and keeps nearby crowns detailed", () => {
  const scene = new T.Scene(),
    near = new T.IcosahedronGeometry(1, 1),
    far = new T.IcosahedronGeometry();
  const batch = landscape(
    scene,
    new Set(),
    null,
    new T.MeshBasicMaterial(),
    null,
    near,
    far,
  );
  for (const [x, z] of [
    [1, -30],
    [-1, -30],
    [0, 30],
  ])
    batch.append(near, 0xffffff, new T.Matrix4().makeTranslation(x, 0, z));
  batch.flush();
  expect(scene.children).toHaveLength(2);
  const camera = new T.Vector3(0, 0, 25);
  batch.updateCanopy(camera, true);
  const [back, front] = scene.children;
  expect(back.geometry).toBe(far);
  expect(front.geometry).toBe(near);
  batch.updateCanopy(camera, false);
  expect(back.geometry).toBe(near);
  batch.updateCanopy(camera, true);
  batch.clear();
  batch.append(near, 0xffffff, new T.Matrix4().makeTranslation(0, 0, -32));
  batch.flush();
  batch.updateCanopy(camera.setZ(-30), true);
  expect(back.geometry).toBe(near);
  expect(back.boundingSphere.center.z).toBe(-32);
});
it("submerges lake plants and restores their original transforms without touching distant tiles", () => {
  const scene = new T.Scene(),
    grass = new T.BoxGeometry(),
    mat = new T.MeshBasicMaterial();
  const batch = landscape(scene, new Set([grass]), mat, mat);
  for (const x of [1, 5, 17])
    batch.append(grass, 0xffffff, new T.Matrix4().makeTranslation(x, 0, 0));
  batch.flush();
  const [near, far] = scene.children.map((m) => m.instanceMatrix);
  const original = near.array.slice(),
    untouched = far.version;
  batch.updateLakes([new T.Vector2(1, 0)]);
  expect(near.array[13]).toBeLessThan(-1);
  expect(near.array[29]).toBe(0);
  batch.updateLakes([]);
  expect(near.array).toEqual(original);
  expect(far.version).toBe(untouched);
});
it("keeps transforms and colours on growth, reuses the buffer and drops stale bounds on reset", () => {
  const scene = new T.Scene(),
    g = new T.BoxGeometry(),
    mat = new T.MeshBasicMaterial();
  const batch = landscape(scene, new Set([g]), mat, mat);
  const m = new T.Matrix4();
  for (let i = 0; i < 80; i++)
    batch.append(g, i ? 0xff0000 : 0x00ff00, m.makeTranslation(i / 10, 0, 0));
  batch.flush();
  expect(scene.children).toHaveLength(1);
  const mesh = scene.children[0];
  expect(mesh.count).toBe(80);
  const c = new T.Color();
  mesh.getColorAt(0, c);
  expect(c.getHex()).toBe(0x00ff00);
  mesh.getMatrixAt(79, m);
  expect(m.elements[12]).toBeCloseTo(7.9);
  mesh.computeBoundingSphere();
  batch.clear();
  expect(mesh.visible).toBe(false);
  batch.append(g, 0xffffff, m.makeTranslation(12, 0, 0));
  batch.flush();
  expect(scene.children[0]).toBe(mesh);
  expect(mesh.visible).toBe(true);
  expect(mesh.count).toBe(1);
  expect(mesh.boundingSphere).toBeNull();
  mesh.computeBoundingSphere();
  expect(mesh.boundingSphere.center.x).toBe(12);
  expect(mesh.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 16 }]);
});
