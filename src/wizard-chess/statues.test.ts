import { describe, expect, it } from 'vitest';
import { Box3, Mesh } from 'three';
import { sculpt, rest } from './statues';

describe('wizard chess sculptures', () => {
  for (const color of ['w', 'b'] as const)
    for (const type of ['k', 'q', 'b', 'n', 'r', 'p'] as const) {
      it(
        color + type + ' has independent pose joints and shares its geometry',
        () => {
          const a = sculpt({ color, type }),
            b = sculpt({ color, type });
          rest(a);
          rest(b);
          const bounds = new Box3().setFromObject(a.root, true);
          expect(bounds.isEmpty()).toBe(false);
          expect(bounds.min.y).toBeGreaterThan(-0.09);
          expect(bounds.max.y).toBeLessThan(1.65);
          for (const pivot of [
            a.body,
            ...a.arms,
            a.grip,
            a.offhand,
            ...a.legs.flatMap((x) => [x.leg, x.knee]),
          ]) {
            expect(pivot).toBeDefined();
            expect(b.root.getObjectByName(pivot.name)).not.toBe(pivot);
          }
          const meshes = (root: typeof a.root) => {
            const list: Mesh[] = [];
            root.traverse((node) => {
              if (node instanceof Mesh) list.push(node);
            });
            return list;
          };
          const first = meshes(a.root),
            second = meshes(b.root);
          expect(first.length).toBeGreaterThan(0);
          expect(
            first.every((mesh, i) => mesh.geometry === second[i].geometry),
          ).toBe(true);
        },
      );
    }
});
