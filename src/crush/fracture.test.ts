import { expect, it, vi } from 'vitest';
import * as T from 'three';
import { facets } from './fracture';
vi.mock('./sound', () => ({ landing: vi.fn() }));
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
