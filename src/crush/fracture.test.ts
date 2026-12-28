import { expect, it, vi } from 'vitest';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import { facets, Fracture } from './fracture';
import { profiles } from './motion';
vi.mock('./sound', () => ({ landing: vi.fn() }));
it('keeps prebuilt panels dormant and reuses one visual batch across rounds', async () => {
  await R.init();
  const fracture = new Fracture();
  const model = new T.Mesh();
  for (const shell of ['egg', 'glass'] as const) {
    const world = new R.World({ x: 0, y: -14, z: 0 });
    try {
      fracture.reset(shell, 2.2);
      expect(fracture.batch.count).toBe(0);
      for (let i = 0; i < 50; i++)
        fracture.prepare(world, model, 2.2, profiles[shell][4], false);
      expect(fracture.pieces).toHaveLength(shell === 'egg' ? 192 : 224);
      expect(fracture.pieces.every(({ body }) => !body.isEnabled())).toBe(true);
      fracture.stress(model, 0.04);
      expect(fracture.cracks.visible).toBe(true);
      fracture.break();
      world.step();
      fracture.update(true);
      expect(fracture.pieces.every(({ body }) => body.isEnabled())).toBe(true);
      expect(
        fracture.pieces.every(
          ({ body }) => body.collider(0).collisionGroups() === 0x20001,
        ),
      ).toBe(true);
      for (let i = 1; i < 10; i++) {
        world.step();
        fracture.update(true);
      }
      expect(
        fracture.pieces.every(
          ({ body }) => body.collider(0).collisionGroups() === 0x20003,
        ),
      ).toBe(true);
      expect(fracture.batch.count).toBe(fracture.pieces.length);
      expect(fracture.liquid.visible).toBe(shell === 'egg');
      expect(fracture.batch.instanceMatrix.array.every(Number.isFinite)).toBe(
        true,
      );
    } finally {
      world.free();
    }
  }
});
for (const shell of ['egg', 'glass'] as const) {
  it(shell + ' produces nondegenerate panels sharing all edges', () => {
    const triangles = facets(shell, 2.2);
    expect(triangles.length).toBe(shell === 'glass' ? 224 : 192);
    const edges = new Map<string, number>();
    for (const tri of triangles) {
      expect(new T.Triangle(...tri).getArea()).toBeGreaterThan(0.000001);
      for (let i = 0; i < 3; i++) {
        const key = [tri[i], tri[(i + 1) % 3]]
          .map((v) =>
            v
              .toArray()
              .map((x) => Math.round(x * 1e6))
              .join(','),
          )
          .sort()
          .join('/');
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    expect([...edges.values()].every((n) => n === 2)).toBe(true);
  });
}
