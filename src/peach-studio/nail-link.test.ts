import { expect, it } from 'vitest';
import { nailHash, readNail } from './nail-link';
import { readLook } from './look';

const base = readLook('#look=42321-p')!;
const stroke = {
  finish: 'liner' as const, color: '#00aa11',
  points: [{ x: 132.29, y: 375.77, pressure: 0.73 }, { x: 200, y: 510 }],
};

it('preserves every quantized point on a long stroke, including jumps and pressure changes', () => {
  const points = Array.from({length: 700}, (_, i) => ({
    x: 300 + 93 * Math.sin(i / 31),
    y: 300 + i * 0.7 + (i > 400 ? 65 : 0),
    pressure: i < 500 ? undefined : (i % 32) / 31,
  }));
  const hash = nailHash(base, undefined, [{ ...stroke, points }])!;
  expect(hash).toContain('!n2');
  const result = readNail(hash)!;
  expect(result.marks[0].points).toEqual(points.map(({x,y,pressure}) => ({
    x: Math.round(x * 32) / 32, y: Math.round(y * 32) / 32,
    pressure: pressure === undefined ? undefined : Math.round(pressure * 254) / 254,
  })));
  expect(nailHash(base, undefined, result.marks)).toBe(hash);
  const multi = nailHash(base, undefined, [
    { ...stroke, points: points.slice(0, 400) }, stroke, { ...stroke, points: [], coat: true },
  ])!;
  expect(readNail(multi)?.marks).toHaveLength(3);
  // Drop the last two complete actions (19 + 8 bytes).
  expect(readNail(multi.slice(0, -36))).toBeUndefined();
  for (let n = 1; n < 12; n++) expect(readNail(hash.slice(0, -n))).toBeUndefined();
  expect(nailHash(base, undefined, [{ ...stroke, points: points.concat(points) }])).toBeUndefined();
});

it('retains the original link for a short stroke with no compression gain', () => {
  expect(nailHash(base, undefined, [stroke])).toContain('!n1');
});

it('keeps takeover time, gradients, pressure and pearl moves stable across shares', () => {
  const hash = nailHash(base, 9.125, [
    { ...stroke, coat: true, gradient: 14, points: [] },
    stroke,
    { ...stroke, finish: 'pearl', points: [stroke.points[0]], move: { source: -1 } },
  ])!;
  const result = readNail(hash)!;
  expect(result.time).toBe(9.125);
  expect(result.marks[0].gradient).toBe(14);
  expect(result.marks[1].color).toBe(stroke.color);
  expect(result.marks[1].points[0].pressure).toBeCloseTo(0.73, 2);
  expect(result.marks[1].points[1].pressure).toBeUndefined();
  expect(result.marks[2].move?.source).toBe(-1);
  expect(nailHash(result.look, result.time, result.marks)).toBe(hash);
});

it('rejects incomplete, misplaced or oversized recipes without truncating strokes', () => {
  const hash = nailHash(base, undefined, [stroke])!;
  expect(readNail(hash.slice(0, -3))).toBeUndefined();
  expect(readNail(hash.replace('42321', '20321'))).toBeUndefined();
  expect(readNail(hash + '!')).toBeUndefined();
  expect(readNail(hash + 'a'.repeat(2000))).toBeUndefined();
  expect(readNail(nailHash(base, NaN, [stroke])!)).toBeUndefined();
  expect(nailHash(base, undefined, Array(100).fill(stroke))).toBeUndefined();
});
