import { expect, it } from "vitest";
import { Scene, Object3D } from "three";
import { createFestival } from "./festival.js";

it.each([0, 1, 2])("renders ending %i within one instance batch", (kind) => {
  const scene = new Scene();
  const draw = createFestival(scene);
  const [batch] = scene.children;
  const tree = new Object3D();
  tree.userData = { born: 0, kind };
  const frame = (time, reduced) => {
    tree.scale.setScalar(0.28);
    draw([tree], 10 + time, 10, tree.position, kind, reduced);
    expect(tree.scale.x).toBe(1);
    expect(batch.count).toBeLessThanOrEqual(batch.instanceMatrix.count);
    const data = batch.instanceMatrix.array.slice(0, batch.count * 16);
    expect(data.every(Number.isFinite)).toBe(true);
    return data;
  };
  expect(frame(1, true)).toEqual(frame(4, true));
  expect(batch.count).toBeGreaterThan(0);
  expect(frame(1, false)).not.toEqual(frame(4, false));
  for (let i = 0; i < 50; i++) frame(i / 10, false);
  expect(frame(5, false)).toHaveLength(0);
});
