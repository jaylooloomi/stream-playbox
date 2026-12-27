import { it, expect } from "vitest";
import * as T from "three";
import { foxEncounter } from "./fox";
import { villageLayout } from "./village";
function setup(layout) {
  const scene = new T.Scene();
  const fox = foxEncounter(
    scene,
    (parent, g, m, x, y, z, w, h = w, d = w) => {
      const mesh = new T.Mesh(g, m);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      parent.add(mesh);
      return mesh;
    },
    {
      ball: new T.IcosahedronGeometry(),
      cone: new T.ConeGeometry(),
      gem: new T.OctahedronGeometry(),
      ring: new T.TorusGeometry(),
    },
    [1, 2, 3, 4, 5, 6],
    [..."焰泉日星森夢"],
    layout,
  );
  const p = new T.Vector3();
  fox.start(p, 0, () => 0.22);
  return { scene, p, fox };
}
it("follows around a tower wall and enters through the door", () => {
  const layout = villageLayout();
  const { fox, p } = setup(layout);
  p.copy(fox.point);
  expect(fox.cast(fox.element, p)).toBe(true);
  for (const tower of layout.towers) {
    fox.point.copy(tower.p).setLength(31);
    p.copy(tower.p);
    let passedDoor = false;
    for (let i = 0; i < 180; i++) {
      const previous = fox.point.clone();
      fox.update(p, i / 60, 1 / 60);
      expect(layout.clear(previous, fox.point)).toBe(true);
      if (fox.point.distanceTo(tower.door) < 1.5) passedDoor = true;
    }
    expect(passedDoor).toBe(true);
    expect(fox.point.distanceTo(p)).toBeLessThan(1.8);
  }
});
it("steps out of the player silhouette and turns back without leaving the valley", () => {
  const { fox, p, scene } = setup();
  p.copy(fox.point);
  expect(fox.cast(fox.element, p)).toBe(true);
  p.set(33, 0, 0);
  fox.point.copy(p);
  scene.children[0].rotation.y = -Math.PI / 2;
  for (let i = 0; i < 90; i++) {
    fox.update(p, i / 60, 1 / 60);
    expect(Math.hypot(fox.point.x, fox.point.z)).toBeLessThanOrEqual(33);
  }
  expect(fox.point.distanceTo(p)).toBeGreaterThan(1.5);
  const facing = scene.children[0].getWorldDirection(new T.Vector3());
  expect(facing.dot(p.clone().sub(fox.point).normalize())).toBeGreaterThan(
    0.99,
  );
});
it("sidesteps when backing straight up would cross a wall", () => {
  const { fox, p } = setup({ clear: (_, end) => end.x <= 0.5 });
  p.copy(fox.point);
  expect(fox.cast(fox.element, p)).toBe(true);
  p.set(0, 0, 0);
  fox.point.set(0.2, 0, 0);
  for (let i = 0; i < 60; i++) {
    fox.update(p, i / 60, 1 / 60);
    expect(fox.point.x).toBeLessThanOrEqual(0.5);
  }
  expect(Math.abs(fox.point.z)).toBeGreaterThan(1.4);
});
it("requires the right spell nearby, then follows until reset", () => {
  const { fox, p, scene } = setup();
  expect(fox.cast(1, p)).toBe(false);
  p.copy(fox.point);
  expect(fox.cast(2, p)).toBe(false);
  expect(fox.cast(1, p)).toBe(true);
  p.set(0, 0, 0);
  for (let i = 0; i < 120; i++) fox.update(p, i / 60, 1 / 60);
  expect(fox.point.distanceTo(p)).toBeLessThan(1.8);
  expect(fox.friend).toBe(true);
  fox.clear();
  expect(scene.children[0].visible).toBe(false);
  expect(fox.friend).toBe(false);
});
it("waits at the edge of casting range and allows one last cast", () => {
  const { fox, p } = setup();
  const waiting = fox.point.clone();
  p.copy(waiting);
  p.x += 2.95;
  expect(fox.update(p, 19.9, 0.08)).toContain("3 秒");
  expect(fox.point.x).toBe(waiting.x);
  expect(fox.point.z).toBe(waiting.z);
  expect(fox.update(p, 22.5, 0.08)).toContain("結伴");
  expect(fox.cast(fox.element, p)).toBe(true);
});
it("does not renew the casting window by stepping out and back in", () => {
  const { fox, p } = setup();
  p.copy(fox.point);
  fox.update(p, 19, 0.05);
  p.set(0, 0, 0);
  fox.update(p, 20, 0.05);
  p.copy(fox.point);
  expect(fox.update(p, 21.5, 0.05)).toContain("1 秒");
  expect(fox.update(p, 22, 0.05)).toContain("離開");
  fox.clear();
  fox.start(p, 25);
  p.copy(fox.point);
  expect(fox.update(p, 44.5, 0.05)).toContain("3 秒");
});
it("expires without restarting at the next shrine", () => {
  const { fox, p } = setup();
  expect(fox.update(p, 20, 0.02)).toContain("離開");
  fox.start(p, 21);
  expect(fox.active).toBe(false);
  expect(fox.update(p, 24, 0.02)).toBe("");
  fox.clear();
  fox.start(p, 25);
  expect(fox.active).toBe(true);
});
it("offers the bond cue exactly within casting range", () => {
  const { fox, p } = setup();
  p.copy(fox.point);
  p.x += 3.01;
  expect(fox.canBond(p)).toBe(false);
  p.x = fox.point.x + 3;
  expect(fox.canBond(p)).toBe(true);
  expect(fox.cast(fox.element, p)).toBe(true);
  expect(fox.canBond(p)).toBe(false);
});
