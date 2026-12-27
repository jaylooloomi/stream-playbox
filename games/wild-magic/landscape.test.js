import { it, expect } from "vitest";
import * as T from "three";
import { landscape } from "./landscape";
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
