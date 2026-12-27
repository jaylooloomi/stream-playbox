import { it, expect } from 'vitest'
import { library } from './library'
import {
  bite,
  carveRay,
  createCoverage,
  createKnots,
  createMeal,
  mostBites,
  radius,
  remaining,
  toyKind,
} from './toys'

const camera = { x: 0, y: 0, z: 8 }
function aim(x, y) {
  const d = { x, y, z: Math.sqrt(radius ** 2 - x * x - y * y) * 0.5 - 8 }
  const l = Math.hypot(d.x, d.y, d.z)
  return { x: d.x / l, y: d.y / l, z: d.z / l }
}
it('covers three whole categories', () => {
  const kinds = library.map(toyKind)
  expect(kinds.filter((k) => k === 'dust')).toHaveLength(8)
  expect(kinds.filter((k) => k === 'food')).toHaveLength(8)
  expect(kinds.filter((k) => k === 'knead')).toHaveLength(7)
})
it('uncovers the painting in a few full strokes, not a scribble in one spot', () => {
  const c = createCoverage()
  for (let i = 0; i < 40; i++)
    c.wipe(1, { x: 100, y: 200 }, { x: 180, y: 210 }, 40, 900, 506)
  expect(c.progress().percent).toBeLessThan(20)
  c.release(1)
  let id = 2,
    y = 100
  while (!c.progress().done && y < 330) {
    c.wipe(id, { x: 0, y }, { x: 900, y }, 40, 900, 506)
    c.release(id++)
    y += 70
  }
  expect(c.progress()).toMatchObject({ done: true, percent: 100 })
  expect(c.progress().strokes).toBeLessThanOrEqual(5)
  expect(c.wipe(9, { x: 0, y: 0 }, { x: 900, y: 0 }, 40, 900, 506).finished).toBe(false)
})
it('bites into flesh, then through it, and misses outside', () => {
  const first = carveRay([], camera, { x: 0, y: 0, z: -1 })
  expect(first.z).toBeCloseTo(radius)
  const second = carveRay([first], camera, { x: 0, y: 0, z: -1 })
  expect(second.z).toBeCloseTo(radius - bite)
  expect(carveRay([], camera, { x: 1, y: 0, z: 0 })).toBe(null)
  expect(remaining([])).toBe(1)
  expect(remaining([first])).toBeLessThan(1)
})
it('finishes a meal with ordinary spread taps and starts another', () => {
  const m = createMeal()
  const spots = [[0,0],[0.45,0.3],[-0.45,0.3],[-0.4,-0.4],[0.4,-0.4],[0,0.6],[0,-0.6],[0.6,0],[-0.6,0],[0.1,0.1],[-0.2,0.2],[0.2,-0.2],[-0.2,-0.2],[0.25,0.2]]
  let finished = false
  for (const [x, y] of spots) {
    const r = m.take(camera, aim(x, y))
    if (r.finished) {
      finished = true
      break
    }
  }
  expect(finished).toBe(true)
  expect(m.progress().strokes).toBeGreaterThanOrEqual(4)
  expect(m.progress().strokes).toBeLessThanOrEqual(mostBites)
  m.take(camera, aim(0, 0))
  expect(m.progress()).toMatchObject({ strokes: 1, done: false })
})
it('melts separate reachable knots and counts presses once', () => {
  for (let game = 0; game < 50; game++) {
    const k = createKnots()
    for (const [i, knot] of k.knots.entries()) {
      expect(k.near(knot.x, knot.y)).toBe(knot)
      expect(Math.hypot(knot.x, knot.y)).toBeLessThan(radius * 0.8)
      let steps = 0
      while (knot.left) {
        k.melt(i, knot, 0.17)
        steps++
      }
      expect(steps).toBe(6)
      expect(k.near(knot.x, knot.y)).not.toBe(knot)
    }
    expect(k.progress()).toEqual({ melted: 5, total: 5, strokes: 5, done: true })
  }
})
