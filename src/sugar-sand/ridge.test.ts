import { describe, expect, it } from 'vitest';
import { letters } from './letters';
import { choreograph, handwriting, type Sample } from './path';
import { Sand, SIZE } from './sand';

const total = (h: Float32Array) => h.reduce((a, b) => a + b, 0);
function loaded(side = 1) {
  const sand = new Sand();
  sand.rolling = true;
  const start: Sample = { x: 200, y: 150, r: 8, side };
  sand.prepare([[start, { ...start, x: 700 }]]);
  sand.prime(start);
  return { sand, start };
}

describe('the ridge of spare sugar', () => {
  it('lies on the tray as one long pile holding exactly the unspent sugar', () => {
    const { sand } = loaded();
    expect(total(sand.height)).toBe(0);
    expect(Math.abs(total(sand.surface()) / sand.load - 1)).toBeLessThan(2e-3);
    const { x, y } = sand.ridge;
    const length = Math.hypot(x.at(-1)! - x[0], y.at(-1)! - y[0]);
    expect(length).toBeGreaterThan(sand.ridge.width * 5);
  });

  it('is pushed by the blade but never pulled back by it', () => {
    const { sand, start } = loaded();
    const middle = sand.ridge.x.length >> 1;
    const down = { ...start, y: start.y + 20, contact: true };
    const before = sand.ridge.y[middle];
    sand.drag(down, start);
    expect(sand.ridge.y[middle]).toBeGreaterThan(before + 5);
    // Backing the edge straight off its face leaves the pile where it was.
    const x = sand.ridge.x.slice(), y = sand.ridge.y.slice();
    const away = {
      ...down,
      x: down.x + Math.sin(sand.angle) * 15,
      y: down.y - Math.cos(sand.angle) * 15,
    };
    sand.drag(away, down);
    for (let i = 0; i < x.length; i++)
      expect(Math.hypot(sand.ridge.x[i] - x[i], sand.ridge.y[i] - y[i])).toBeLessThan(0.01);
  });

  it('stays put while the ruler hops across, then moves only on contact', () => {
    for (const side of [1, -1]) {
      const { sand, start } = loaded(side);
      const x = sand.ridge.x.slice();
      sand.drag({ ...start, r: 0, x: 300, lift: 0.7 }, start);
      expect(sand.ridge.x).toEqual(x);
      sand.drag({ ...start, r: 0, side: -side, lane: -side * 0.1, lift: 0.3 }, start);
      expect(sand.ridge.x).toEqual(x);
      // Landing beyond the far shoulder touches nothing yet.
      sand.drag({ ...start, r: 0, side: -side, lane: -side, contact: true }, start);
      sand.ridge.x.forEach((v, i) => expect(v).toBeCloseTo(x[i], 5));
      sand.drag({ ...start, r: 0, side: -side, lane: 0, contact: true }, start);
      expect(Math.sign(sand.ridge.x[12] - x[12])).toBe(side);
    }
  });

  it('shrinks by what each stroke leaves, and joins the tray before the sweep', () => {
    const { sand, start } = loaded(-1);
    const width = sand.ridge.width, supply = sand.load;
    let last = start;
    for (let i = 1; i <= 90; i++) {
      const p = { ...start, x: start.x + i };
      sand.drag(p, last);
      last = p;
    }
    expect(sand.ridge.width).toBeLessThan(width);
    sand.spill.settle(sand.height);
    expect(total(sand.height) + sand.load).toBeCloseTo(supply, 0);
    const whole = total(sand.surface());
    sand.sweep(10);
    expect(sand.load).toBe(0);
    expect(Math.abs(total(sand.height) / whole - 1)).toBeLessThan(1e-3);
  });

  it('never teleports the ruler or the pile while writing any character', () => {
    for (const lines of Object.values(letters)) {
      const strokes = handwriting(lines, () => 0.5);
      const path = choreograph(strokes);
      const written = new Set(path);
      expect(strokes.flat().every((p) => written.has(p))).toBe(true);
      const sand = new Sand();
      sand.rolling = true;
      sand.prepare(strokes);
      sand.prime(path[0]);
      let hop = 0,
        ruler = 0,
        lifted = 0;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i];
        ruler = Math.max(ruler, Math.hypot(a.x - b.x, a.y - b.y));
        const x = sand.ridge.x.slice(), y = sand.ridge.y.slice();
        sand.drag(b, a);
        let step = 0;
        for (let j = 0; j < x.length; j++)
          step = Math.max(step, Math.hypot(sand.ridge.x[j] - x[j], sand.ridge.y[j] - y[j]));
        if (b.lift) lifted = Math.max(lifted, step);
        hop = Math.max(hop, step);
      }
      expect(ruler).toBeLessThan(6);
      expect(lifted).toBe(0);
      expect(hop).toBeLessThan(16);
      // The remainder leaves by the right edge, so the finished character is clear.
      expect(Math.min(...sand.ridge.x)).toBeGreaterThan(SIZE - 1);
    }
  });
});
