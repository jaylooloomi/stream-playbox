import { it, expect } from "vitest";
import * as T from "three";
import { habitats, recipes } from "./habitats";
const names = [..."焰泉日星森夢"];
function setup() {
  const scene = new T.Scene();
  const garden = habitats(scene, {
    cone: new T.ConeGeometry(),
    tube: new T.CylinderGeometry(),
    ball: new T.IcosahedronGeometry(),
    gem: new T.OctahedronGeometry(),
  });
  return { garden, scene };
}
it("transforms a single site with all six recipes and keeps discoveries across rounds", () => {
  const { garden, scene } = setup(),
    p = new T.Vector3();
  recipes.forEach(([first, title], i) => {
    garden.cast(names.indexOf(first), p, 10 * i, names);
    garden.cast(i, p, 10 * i + 1, names);
    expect(garden.update(10 * i + 2, p, names)).toContain(title);
    expect(scene.children).toHaveLength(1);
  });
  garden.clear();
  expect(scene.children).toHaveLength(0);
  expect(garden.entries(names).join("")).not.toContain("尚未");
});
it("rejects expired or distant spells and limits active patches", () => {
  const { garden, scene } = setup(),
    p = new T.Vector3();
  garden.cast(3, p, 0, names);
  garden.cast(1, p, 6, names);
  garden.cast(3, new T.Vector3(6, 0, 0), 7, names);
  expect(scene.children).toHaveLength(0);
  for (let j = 1; j <= 14; j++) {
    p.x = j * 7;
    garden.cast(4, p, 10 * j, names);
    garden.cast(0, p, 10 * j + 1, names);
  }
  expect(scene.children).toHaveLength(8);
});
it("shows remaining time, permits a return to range, and ignores flight altitude", () => {
  const { garden } = setup(),
    p = new T.Vector3();
  garden.cast(4, p, 0, names);
  expect(garden.update(0.1, p, names)).toContain("5 秒");
  p.x = 4;
  expect(garden.castingWindow(2, p)).toMatchObject({
    center: { x: 0 },
    radius: 4,
    fraction: 0.6,
    inside: false,
  });
  expect(garden.update(2.1, p, names)).toContain("回到施法點");
  p.set(3.9, 1.9, 0);
  expect(garden.castingWindow(4, p).inside).toBe(true);
  expect(garden.update(4.1, p, names)).toContain("1 秒");
  garden.cast(0, p, 4.99, names);
  expect(garden.castingWindow(4.99, p)).toBeNull();
  expect(garden.surface(p)).toBe(0);
});
it("keeps a player's original position and deadline across unrelated shrines", () => {
  const { garden } = setup();
  const p = new T.Vector3();
  garden.cast(4, p, 0, names);
  p.x = 2;
  garden.cast(3, p, 1, names, Math.random, false);
  expect(garden.update(2, p, names)).toContain("森 → 焰　鳳凰花田 · 3 秒");
  p.x = 5;
  garden.cast(0, p, 3, names, Math.random, false);
  expect(garden.surface(p)).toBe(-1);
  expect(garden.castingWindow(3, p).inside).toBe(false);
  p.x = 3;
  garden.cast(0, p, 4, names, Math.random, false);
  expect(garden.surface(p)).toBe(0);
  expect(garden.castingWindow(4, p)).toBeNull();
});
it("lets the player replace a pending opener and lets shrines start after expiry", () => {
  const { garden } = setup();
  const p = new T.Vector3();
  garden.cast(4, p, 0, names);
  garden.cast(3, p, 1, names);
  expect(garden.update(2, p, names)).toContain("星 → 泉");
  garden.cast(4, p, 6, names, Math.random, false);
  expect(garden.update(6, p, names)).toContain("森 → 焰");
});
it("explains a manual expiry but keeps automatic shrine travel quiet", () => {
  const { garden } = setup(),
    p = new T.Vector3();
  garden.cast(4, p, 0, names);
  expect(garden.update(5, p, names)).toContain("時間到了");
  expect(garden.castingWindow(5, p)).toBeNull();
  garden.cast(0, p, 5, names);
  expect(garden.surface(p)).toBe(-1);
  // Start an independent spectator tour without an active manual spell.
  garden.clear();
  garden.cast(1, p, 6, names, Math.random, false);
  p.x = 8;
  expect(garden.castingWindow(7, p)).toBeNull();
  expect(garden.update(7, p, names)).not.toContain("回到施法點");
  expect(garden.update(11, p, names)).not.toContain("時間到了");
});
