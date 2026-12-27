import { it, expect } from "vitest";
import * as T from "three";
import { createVillage, villageLayout } from "./village";
it("keeps the lit windows attached through cutaways, then extinguishes them on reset", () => {
  const scene = new T.Scene();
  const village = createVillage(
    scene,
    villageLayout(),
    {
      tube: new T.CylinderGeometry(),
      cone: new T.ConeGeometry(),
      gem: new T.OctahedronGeometry(),
      ring: new T.TorusGeometry(),
      glow: new T.Texture(),
    },
    (parent, g, c, x, y, z, w, h = w, d = w) => {
      const mesh = new T.Mesh(
        g,
        typeof c === "number" ? new T.MeshStandardMaterial({ color: c }) : c,
      );
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      parent.add(mesh);
      return mesh;
    },
    [1, 2, 3, 4, 5, 6],
    [..."焰泉日星森夢"],
  );
  const first = village.chambers[0];
  const pos = new T.Vector3(),
    cam = new T.Vector3(1, 5, 2);
  village.reset(() => 0);
  village.update(pos, cam, 0);
  const distant = first.interior.geometry;
  expect(village.chambers[5].interior.geometry).toBe(distant);
  expect(first.windows.visible).toBe(false);
  first.step = 2;
  village.update(pos, cam, 1);
  expect(first.windows.parent).toBe(first.panels.parent);
  expect(first.windows.count).toBe(6);
  expect(first.halo.visible).toBe(true);
  expect(first.seal.visible).toBe(false);
  village.update(first.tower.p, cam, 2);
  expect(first.seal.visible).toBe(true);
  expect(first.interior.geometry.attributes.position.count).toBeGreaterThan(
    distant.attributes.position.count * 2,
  );
  expect(first.windows.count).toBeLessThan(6);
  village.reset(() => 0);
  expect(first.seal.visible).toBe(false);
  village.update(pos, cam, 3);
  expect(first.interior.geometry).toBe(distant);
  expect(first.windows.count).toBe(0);
  expect(first.halo.visible).toBe(false);
  for (const [i, chamber] of village.chambers.entries()) {
    const t = 10 + i * 20;
    village.update(chamber.tower.p, cam, t);
    expect(village.victory(t)).toBe("");
    // Use the second seal directly to isolate the celebration milestones.
    chamber.step = 1;
    const hit = chamber.kind === 1 ? t + 4 : t + 2;
    expect(village.cast(chamber.answers[1], hit)).toBe("solved");
    village.update(chamber.tower.p, cam, hit);
    expect(chamber.seal.visible).toBe(true);
    expect(village.crowned).toBe(i === 9);
    const text = village.victory(hit);
    if (i === 2) expect(text).toContain("星夜降臨");
    else if (i === 9) expect(text).toContain("十塔全亮");
    else expect(text).toContain("再亮 " + ((i < 2 ? 3 : 10) - i - 1));
    expect(village.victory(hit + 2)).toBe("");
  }
  village.reset(() => 0);
  expect(village.crowned).toBe(false);
});
