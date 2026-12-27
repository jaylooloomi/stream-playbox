import { expect, it } from 'vitest'
import { brushMotion } from './brush'

it('measures the same gesture across screen sizes and event frequencies', () => {
  function sweep(span, count) {
    let last
    for (let i = 0; i <= count; i++)
      last = brushMotion(last, (span * i) / count, 0, (1000 * i) / count, span)
    return last.speed
  }
  expect(sweep(360, 120)).toBeCloseTo(sweep(1080, 30), 6)
  expect(sweep(360, 60)).toBeCloseTo(0.5)
})
it('ignores jitter, bounds fast swipes and settles after a pause', () => {
  const first = brushMotion(null, 0, 0, 0, 320)
  expect(brushMotion(first, 0.2, 0.2, 55, 320)).toBe(first)
  const fast = brushMotion(first, 300, 0, 150, 320)
  expect(fast.speed).toBeGreaterThan(0.9)
  expect(fast.speed).toBeLessThanOrEqual(1)
  expect(brushMotion(fast, 301, 0, 2150, 320).speed).toBeLessThan(0.01)
})
