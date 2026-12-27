import { expect, it } from 'vitest';
import { createProp } from './props';
import { updateNormals } from './normals';

it.each([11, 26, 30, 36])(
  'matches Three.js on deformed dense prop %i',
  (id) => {
    const g = createProp(id);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setY(i, pos.getY(i) * 0.5 + Math.sin(pos.getX(i)) * 0.12);
    g.computeVertexNormals();
    const expected = g.attributes.normal.array.slice();
    updateNormals(g);
    expect(
      g.attributes.normal.array.every(
        (v, i) => Math.abs(v - expected[i]) < 1e-6,
      ),
    ).toBe(true);
  },
);
