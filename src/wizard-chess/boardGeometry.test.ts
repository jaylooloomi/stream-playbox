import { describe, expect, it } from 'vitest';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { boardGeometry } from './boardGeometry';

describe('board detail level', () => {
  for (const indexed of [true, false]) {
    it(
      'drops collapsed triangles without touching the gallery mesh (indexed ' +
        indexed +
        ')',
      () => {
        const g = new BufferGeometry();
        const points = [
          0, 0, 0, 0.001, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0,
        ];
        g.setAttribute('position', new Float32BufferAttribute(points, 3));
        if (indexed) g.setIndex([0, 1, 2, 3, 4, 5]);
        g.computeVertexNormals();
        const result = boardGeometry(g);
        expect(result.index?.count).toBe(3);
        expect(result.getAttribute('normal')).toBe(g.getAttribute('normal'));
        expect(boardGeometry(g)).toBe(result);
        expect(g.index?.count).toBe(indexed ? 6 : undefined);
        expect(g.getAttribute('position').getX(1)).toBeCloseTo(0.001);
      },
    );
  }
});
