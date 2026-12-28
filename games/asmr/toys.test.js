import { it, expect } from 'vitest'
import { library } from './library'
import { createMeal, foods, march, mostBites } from './foods'
import {
  createCoverage,
  createKnots,
  radius,
  toyKind,
} from './toys'

const camera = { x: 0, y: 0, z: 8 }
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
it('matches each snack to its scene', () => {
  expect(foods.map((f) => f.name)).toEqual(
    library.filter((s) => toyKind(s) === 'food').map((s) => s.name),
  )
})
it('bites on every tap and finishes any snack from any spot', () => {
  const towards = (x, y) => {
    const l = Math.hypot(x, y, 8)
    return { x: x / l, y: y / l, z: -8 / l }
  }
  for (const kind of foods.keys()) {
    const counts = []
    for (const spot of [() => [0, 0], () => [3, 3], (i) => [Math.sin(i * 2.4) * 0.5, Math.cos(i * 2.4) * 0.5]]) {
      const meal = createMeal(kind)
      let last = 100
      for (let i = 0; !meal.progress().done; i++) {
        const result = meal.take(camera, towards(...spot(i)))
        expect(result.hit).toBeTruthy()
        expect(meal.progress().percent).toBeLessThan(last)
        last = meal.progress().percent
      }
      counts.push(meal.bites.length)
    }
    expect(Math.min(...counts), foods[kind].name).toBeGreaterThanOrEqual(5)
    expect(Math.max(...counts), foods[kind].name).toBeLessThanOrEqual(mostBites)
  }
})
it('leaves only bones, sticks and bowls behind', () => {
  const ray = { x: 0, y: 0, z: -1 }
  const at = (y) => ({ x: 0, y, z: 8 })
  expect(march(1, [], 0.4, at(0), ray).z).toBeGreaterThan(0.4)
  expect(march(1, [], 0.4, at(0), ray, true)).toBe(null)
  expect(march(0, [], 0.4, at(-0.6), ray, true).solid).toBe(true)
  expect(march(2, [], 0.4, at(0.25), ray, true).solid).toBe(true)
  expect(march(6, [], 0.4, at(-0.3), ray, true).solid).toBe(true)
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
