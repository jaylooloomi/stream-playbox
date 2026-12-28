import { expect, it } from 'vitest';
import { brushRadius } from './design';
import { measureStroke, strokeFrame } from './stroke-playback';

it('travels at the same pace regardless of sample density', () => {
  const line = (n: number) => measureStroke(Array.from({ length: n + 1 }, (_, i) => ({
    x: 200 + 200 * i / n, y: 400, pressure: (i / n) ** 2,
  })));
  const sparse = line(1), dense = line(200);
  expect(sparse.seconds).toBe(dense.seconds);
  for (let i = 0; i <= 100; i++) {
    const time = sparse.seconds * i / 100;
    const a = strokeFrame(sparse, time), b = strokeFrame(dense, time);
    expect(a.tip.x).toBeCloseTo(b.tip.x, 8);
    expect(a.tip.pressure).toBeCloseTo(b.tip.pressure!, 8);
  }
});

it('follows corners and commits every point before lifting, including duplicate samples', () => {
  const path = measureStroke([
    { x: 0, y: 0 }, { x: 0, y: 120 }, { x: 0, y: 120 }, { x: 120, y: 120 },
  ]);
  expect(strokeFrame(path, 0).count).toBe(0);
  const mid = strokeFrame(path, path.seconds / 2);
  expect(mid.tip.x).toBeCloseTo(0);
  expect(mid.tip.y).toBeCloseTo(120);
  expect(mid.lift).toBe(0);
  expect(strokeFrame(path, path.seconds)).toMatchObject({ count: 4, lift: 1, tip: {x:120,y:120} });
});

it('keeps the moving brush on the final taper when pressing or releasing', () => {
  for (const fine of [false, true]) {
    for (const [a, b] of [[0, 1], [1, 0], [0.36, 0.04], [undefined, 0]]) {
      const path = measureStroke([
        { x: 0, y: 0, pressure: a }, { x: 300, y: 400, pressure: b },
      ]);
      for (let i = 0; i <= 100; i++) {
        const { tip, distance } = strokeFrame(path, path.seconds * i / 100);
        const t = distance / 500;
        const expected = brushRadius(fine, a) * (1 - t) + brushRadius(fine, b) * t;
        expect(brushRadius(fine, tip.pressure)).toBeCloseTo(expected, 8);
      }
    }
  }
});
