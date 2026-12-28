import { it, expect } from 'vitest'
import { crossesDrop, gatherDrop } from './rain'
it('sweeps the entire brush including reverse, stationary and end contacts', () => {
  const a = { x: 0, y: 0 },
    b = { x: 100, y: 0 },
    drop = { x: 50, y: 8, r: 3 }
  expect(crossesDrop(a, 100, 0, 5, drop)).toBe(true)
  expect(crossesDrop(b, 0, 0, 5, drop)).toBe(true)
  expect(crossesDrop(a, 100, 0, 4, drop)).toBe(false)
  expect(crossesDrop(a, 0, 0, 5, drop)).toBe(false)
  expect(crossesDrop(drop, 50, 8, 5, drop)).toBe(true)
  expect(crossesDrop(a, 40, 8, 5, drop)).toBe(false)
})
it('conserves volume on contact and limits acceleration', () => {
  const a = { x: 5, y: 4, r: 4, speed: 218 },
    b = { x: 9, y: 4, r: 3, speed: 0 }
  expect(gatherDrop(a, { ...b, x: 20 })).toBe(false)
  expect(gatherDrop(a, { ...b, speed: 10 })).toBe(false)
  expect(gatherDrop(a, b)).toBe(true)
  expect(a.r ** 3).toBeCloseTo(91)
  expect(a.x).toBeGreaterThan(5)
  expect(a.speed).toBe(220)
})
