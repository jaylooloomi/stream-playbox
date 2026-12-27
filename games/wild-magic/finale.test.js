import { expect, it } from "vitest";
import * as T from "three";
import { burstAge, finaleLength, finaleShot, valleyFinale } from "./finale.js";

it("moves the camera without jumps and finishes every firework", () => {
  let last = 0;
  for (let t = 0; t <= finaleLength + 1; t += 1 / 60) {
    expect(Math.abs(finaleShot(t) - last)).toBeLessThan(0.02);
    last = finaleShot(t);
  }
  expect(last).toBe(0);
  for (let i = 0; i < 9; i++) expect(burstAge(finaleLength, i)).toBeNull();
});
it("lights each habitat, opens each shell once, and leaves nothing behind", () => {
  const scene = new T.Scene();
  const finale = valleyFinale(
    scene,
    new T.OctahedronGeometry(),
    new T.CylinderGeometry(),
  );
  const visible = () => scene.children.filter((m) => m.visible).length;
  expect(visible()).toBe(0);
  const markers = [3, 9, 15].map((x) => ({
    point: new T.Vector3(x, 0, 0),
    color: "#ff8855",
  }));
  finale.start(markers, 10);
  const opened = [];
  for (let t = 10; t < 26; t += 0.05)
    finale.update(t, 0.3, false, (i) => opened.push(i));
  expect(opened).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  expect(visible()).toBe(0);
  finale.start(markers, 30);
  expect(finale.update(34, 0, true).shot).toBe(0);
  expect(visible()).toBe(3);
  finale.clear();
  expect(visible()).toBe(0);
});
