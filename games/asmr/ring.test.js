import { it, expect } from 'vitest'
import { createRing, gems, chimeRate, readLit, bellWav, ringRule, ringTier } from './ring'

const points = Array.from({ length: gems }, (_, i) => ({ x: i, y: 0 }))
it('lights every gem crossed by one sparse swipe, in travel order', () => {
  const r = createRing()
  r.stroke(1, 9, 0, true, points, 0.2)
  const p = r.stroke(1, -1, 0, false, points, 0.2)
  expect(p.added).toEqual([8, 7, 6, 5, 4, 3, 2, 1, 0])
  expect(p).toMatchObject({ done: true, strokes: 1, best: 1 })
})
it('counts only strokes that light something and keeps the best', () => {
  const r = createRing()
  r.stroke(1, 0, 5, true, points, 0.2)
  r.release(1)
  for (let i = 0; i < gems; i++) {
    r.stroke(1, i, 0, true, points, 0.2)
    r.release(1)
  }
  expect(r.progress()).toMatchObject({ done: true, strokes: 9, best: 9 })
  // Missing the ring leaves the finished result alone.
  expect(r.stroke(1, 3, 5, true, points, 0.2).done).toBe(true)
  r.release(1)
  r.stroke(1, 0, 0, true, points, 0.2)
  expect(r.progress()).toMatchObject({ lit: 1, strokes: 1 })
  expect(r.stroke(1, 8, 0, false, points, 0.2)).toMatchObject({
    done: true,
    best: 1,
  })
})
it('ignores moves without a press and does not restart mid-stroke', () => {
  const r = createRing()
  expect(r.stroke(4, 2, 0, false, points, 0.2).lit).toBe(0)
  r.stroke(1, 0, 0, true, points, 0.2)
  r.stroke(1, 8, 0, false, points, 0.2)
  expect(r.stroke(1, 0, 0, false, points, 0.2)).toMatchObject({
    done: true,
    added: [],
  })
})
it('completes from the keyboard and restarts on the next key', () => {
  const r = createRing()
  for (let i = 0; i < gems; i++) r.next()
  expect(r.progress().done).toBe(true)
  expect(r.next()).toMatchObject({ lit: 1, strokes: 1, added: [0] })
})
it('climbs in pitch and rejects damaged saves', () => {
  for (let i = 1; i < gems; i++)
    expect(chimeRate(i)).toBeGreaterThan(chimeRate(i - 1))
  const ids = new Set([0, 3])
  expect([...readLit('[0,3,999,"x"]', ids)]).toEqual([0, 3])
  for (const bad of [undefined, null, '{', '{"a":1}', 'null'])
    expect(readLit(bad, ids).size).toBe(0)
})
it('builds a quiet bell without clicks at either end', () => {
  const data = new Int16Array(bellWav().slice(44))
  const peak = data.reduce((max, v) => Math.max(max, Math.abs(v)), 0) / 32767
  expect(peak).toBeGreaterThan(0.1)
  expect(peak).toBeLessThan(0.21)
  expect(data[0]).toBe(0)
  expect(Math.abs(data.at(-1))).toBeLessThan(20)
})
it('accepts only the beacon in chase order, by touch and by key', () => {
  const r = createRing()
  r.start(true)
  const seen = []
  expect(r.stroke(1, 3, 0, true, points, 0.2).added).toEqual([])
  r.release(1)
  while (r.target() >= 0) {
    const i = r.target()
    seen.push(i)
    if (seen.length % 2) r.next()
    else r.stroke(1, i, 0, true, points, 0.2)
    r.release(1)
  }
  expect(new Set(seen).size).toBe(gems)
  expect(r.progress().done).toBe(true)
  r.start(false)
  expect(r.target()).toBe(-1)
})
it('varies the rules between neighbours and unlocks ring colours', () => {
  expect(new Set([0, 1, 2].map(ringRule)).size).toBe(3)
  expect([0, 9, 10, 24, 25, 50, 103, 104].map((n) => ringTier(n).at)).toEqual([
    0, 0, 10, 10, 25, 50, 50, 104,
  ])
})
