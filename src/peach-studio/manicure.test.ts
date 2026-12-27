import { expect, it, vi } from 'vitest';
import { decorate } from './manicure';

function recorder() {
  const arc = vi.fn<CanvasRenderingContext2D['arc']>();
  const ctx = { arc, beginPath() {}, closePath() {}, fill() {} };
  return { arc, canvas: ctx as unknown as CanvasRenderingContext2D };
}

it.each(['liner', 'gel'] as const)('joins both sides of a tapered %s stroke tangentially', finish => {
  for (const pressure of [0, 0.5, 1]) {
    const { arc, canvas } = recorder();
    const a = { x: 150, y: 520, pressure };
    const b = { x: 210, y: 440, pressure: 1 - pressure };
    decorate(canvas, a, b, '#ff6699', finish);
    const [first, last] = arc.mock.calls;
    // Both centers must have equal signed distance to each tangent
    // after subtracting the radius of their respective brush tip.
    for (const i of [3, 4] as const) {
      const angle = first[i];
      expect(last[i === 3 ? 4 : 3]).toBeCloseTo(angle);
      const projection = (b.x - a.x) * Math.cos(angle) + (b.y - a.y) * Math.sin(angle);
      expect(projection + last[2]).toBeCloseTo(first[2]);
    }
  }
});

it('paints only the larger tip when pressure changes in place', () => {
  const { arc, canvas } = recorder();
  const a = { x: 300, y: 600, pressure: 0 };
  const b = { ...a, x: 302, pressure: 1 };
  decorate(canvas, a, b, '#ff6699', 'gel');
  decorate(canvas, b, a, '#ff6699', 'gel');
  expect(arc).toHaveBeenCalledTimes(1);
  expect(arc).toHaveBeenCalledWith(302, 600, 56, 0, 2 * Math.PI);
});
