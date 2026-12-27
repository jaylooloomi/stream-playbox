import { expect, it } from 'vitest';
import { nailHash, readNail } from './nail-link';
import { readLook } from './look';

const base = readLook('#look=42321-p')!;
const stroke = {
  finish: 'liner' as const, color: '#00aa11',
  points: [{ x: 132.29, y: 375.77, pressure: 0.73 }, { x: 200, y: 510 }],
};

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
