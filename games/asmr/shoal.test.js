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

it('keeps fish apart, inside the pond and facing their course while darting', () => {
  let gap = Infinity,
    reach = 0,
    jump = 0,
    turn = 0,
    sideways = 0,
    samples = 0
  for (let game = 0; game < 16; game++) {
    const s = createShoal()
    let last
    for (let k = 0; k < 3600; k++) {
      s.place(k / 60, game * 0.39, 1 / 60)
      if (k % 97 === 0) {
        const f = s.fish[(k / 97 + game) % 3]
        s.tap(f.x, f.y)
      }
      const now = s.fish.map(({ x, y, heading }) => ({ x, y, heading }))
      for (const [i, f] of now.entries()) {
        reach = Math.max(reach, Math.hypot(f.x - 320, f.y - 320))
        for (const other of now.slice(i + 1))
          gap = Math.min(gap, Math.hypot(f.x - other.x, f.y - other.y))
        if (!last) continue
        const dx = f.x - last[i].x,
          dy = f.y - last[i].y
        const off = Math.atan2(dy, dx) - f.heading
        jump = Math.max(jump, Math.hypot(dx, dy))
        turn = Math.max(turn, Math.abs(f.heading - last[i].heading))
        samples++
        if (Math.cos(off) < Math.cos(Math.PI / 6)) sideways++
      }
      last = now
    }
  }
  expect(gap).toBeGreaterThan(70)
  expect(reach).toBeLessThan(230)
  expect(jump).toBeLessThan(8)
  expect(turn).toBeLessThan(0.25)
  expect(sideways / samples).toBeLessThan(0.005)
})
