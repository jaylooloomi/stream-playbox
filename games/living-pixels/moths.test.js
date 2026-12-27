import * as T from "three";
import { expect, it } from "vitest";
import { makeMoths } from "./moths.js";

it("reuses the swarm buffer after simultaneous lights and the next night", () => {
  const scene = new T.Scene(),
    animate = makeMoths(scene),
    pos = new T.Vector3();
  const lights = Array.from({ length: 6 }, (_, i) => ({
    x: i,
    z: 5,
    on: false,
  }));
  const swarm = scene.children[0];
  animate(lights, 0, pos);
  expect(swarm.count).toBe(60);
  for (const light of lights) Object.assign(light, { on: true, litAt: 1 });
  animate(lights, 1.3, pos);
  expect(swarm.count).toBe(156);
  animate(lights, 1.3, pos, new T.Vector3(10, 0, 0));
  expect(swarm.count).toBe(swarm.instanceMatrix.count);
  expect(swarm.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  animate(lights, 2.5, pos);
  expect(swarm.count).toBe(60);
  animate([], 3, pos);
  expect(swarm.count).toBe(0);
  expect(scene.children).toHaveLength(1);
});

it("shortens the guiding flock before a bridge turn and clears it on arrival", () => {
  const scene = new T.Scene(), animate = makeMoths(scene);
  const swarm = scene.children[0];
  const player = new T.Vector3(-4, 0, -2);
  const entrance = new T.Vector3(0, 0, -2);
  const lights = [{ x: 6, z: 5, on: false }];
  for (let frame = 0; frame < 60; frame++) {
    animate(lights, frame / 30, player, entrance);
    expect(swarm.count).toBeGreaterThanOrEqual(14);
    expect(swarm.count).toBeLessThanOrEqual(16);
    for (let i = 0; i < swarm.count - 10; i++) {
      const pose = new T.Matrix4();
      swarm.getMatrixAt(i, pose);
      expect(pose.elements[12]).toBeLessThan(0);
      expect(Math.abs(pose.elements[14] + 2)).toBeLessThan(0.3);
    }
  }
  animate(lights, 2, entrance, entrance);
  expect(swarm.count).toBe(10);
});
