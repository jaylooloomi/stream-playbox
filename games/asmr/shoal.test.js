import { it, expect } from 'vitest'
import { createShoal } from './shoal'

it('rewards distinct fish, counts misses and keeps the session best', () => {
  const s = createShoal()
  s.place(0, 0.2, 0)
  const tap = (i) => s.tap(s.fish[i].x, s.fish[i].y)
  expect(s.tap(320, 320).count).toBe(0)
  expect(tap(0).count).toBe(1)
  expect(tap(0).count).toBe(1)
  tap(2)
  expect(tap(1)).toMatchObject({ count: 3, taps: 5, best: 5 })
  expect(tap(2)).toMatchObject({ count: 1, taps: 1, best: 5 })
  tap(1)
  expect(tap(0).best).toBe(3)
  s.reset()
  s.place(0, 1, 0)
  expect(tap(1)).toMatchObject({ count: 1, taps: 1, best: 3 })
})
it('accelerates only the touched fish and damps the impulse', () => {
  const s = createShoal()
  s.place(0, 0.7, 0)
  const target = s.fish[1]
  s.tap(target.x, target.y)
  for (let i = 1; i <= 120; i++) s.place(i / 60, 0.7, 1 / 60)
  expect(target.offset).toBeGreaterThan(0.3)
  expect(target.boost).toBeLessThan(0.01)
  expect(s.fish[0].offset).toBe(0)
})

it('shares a record without sharing marked fish or attempts', () => {
  const record = { best: Infinity }
  const a = createShoal(record),
    b = createShoal(record)
  a.place(0, 0, 0)
  const tap = (i) => a.tap(a.fish[i].x, a.fish[i].y)
  expect(a.tap(320, 320).feedback).toBe('miss')
  expect(tap(0).feedback).toBe('ring')
  expect(tap(0).feedback).toBe('repeat')
  tap(1)
  tap(2)
  expect(b.progress()).toMatchObject({ count: 0, taps: 0, best: 5 })
  b.reset()
  expect(a.progress()).toMatchObject({ count: 3, taps: 5, best: 5 })
  a.reset()
  expect(a.progress()).toMatchObject({
    count: 0,
    taps: 0,
    best: 5,
    feedback: null,
  })
})

it('takes the target at contact but counts only confirmed taps', () => {
  const s = createShoal()
  s.place(0, 0, 0)
  const fish = s.fish[0]
  const confirm = s.prepareTap(fish.x, fish.y)
  s.prepareTap(320, 320)
  s.place(8, 0, 0)
  expect(s.progress().taps).toBe(0)
  expect(confirm()).toMatchObject({ taps: 1, count: 1, feedback: 'ring' })
  expect(fish.marked).toBe(true)
})
