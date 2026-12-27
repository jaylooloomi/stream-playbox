import { describe, it, expect } from 'vitest'
import { Slab, createSlab, isSand, readTray } from './sand'
import { library } from './library'
import { Scene } from 'three'
describe('layered carving', () => {
  it('replays the complete terrain without importing attempts', () => {
    for (const seed of [0, 0xffffffff, 54321]) {
      const a = new Slab(0, seed)
      const b = new Slab(0, readTray(a.progress().code))
      expect(b.stars).toEqual(a.stars)
      expect(b.base).toEqual(a.base)
      a.cut(1, 0, 0)
      expect(b.progress().cuts).toBe(0)
    }
    for (const invalid of [null, 'v1-0', 'v2-12345678', 'v1-1234567g'])
      expect(readTray(invalid)).toBeUndefined()
  })
  it.each([0, 1, 2, 3])(
    'does not sound an unchanged groove on material %i',
    (kind) => {
      const sim = new Slab(kind, 42)
      sim.cut(1, 0, 0)
      expect(sim.cut(1, 0.5, 0)).toBeGreaterThan(0)
      expect(sim.cut(1, 0, 0)).toBe(0)
      expect(sim.cut(1, 0.5, 0)).toBe(0)
      sim.release(1)
      expect(sim.cut(1, 0.25, 0)).toBeGreaterThan(0)
    },
  )
  it('preserves a continuous cut when drag events are sparse', () => {
    const sim = new Slab()
    const n = Math.sqrt(sim.z.length)
    sim.cut(1, -1, 0)
    expect(sim.cut(1, 1, 0)).toBeGreaterThan(0)
    const first = sim.z.slice()
    for (let i = 12; i < n - 12; i++) {
      const k = (n * n) / 2 + i
      expect(first[k]).toBeLessThan(sim.base[k] - 0.1)
    }
    sim.cut(1, -1, 0)
    expect(sim.z).toEqual(first)
    sim.release(1)
    sim.cut(1, -1, 0)
    sim.cut(1, 1, 0)
    expect(sim.z[(n * n) / 2 + 64]).toBeLessThan(first[(n * n) / 2 + 64])
    expect(Math.min(...sim.z)).toBeGreaterThanOrEqual(0)
  })
  it('can be played with five keys and reformed in every material', () => {
    const slab = createSlab(new Scene())
    const materials = library.filter(isSand)
    expect(materials.length).toBe(4)
    for (const material of materials) {
      for (let i = 0; i < 15; i++) {
        slab.reset(material)
        expect(slab.found()).toBe(0)
        for (let n = 1; n <= 5; n++) expect(slab.line(n)).toBeGreaterThan(0)
        expect(slab.found()).toBe(3)
      }
    }
  })
  it('counts only productive gestures and freezes the result after the third star', () => {
    const sim = new Slab()
    sim.cut(1, -2, -2)
    expect(sim.cuts).toBe(0)
    for (const { x, y } of sim.stars) sim.cut(1, x, y)
    expect(sim.stars.every((star) => star.found)).toBe(true)
    sim.cut(2, 0, 0)
    expect(sim.cuts).toBe(1)
  })
  it.each([0, 1, 2, 3])(
    'rewards precise paths but not broad sweeps on material %i',
    (kind) => {
      const sim = new Slab(kind)
      const arrange = () => {
        sim.reset(kind)
        sim.stars = [
          [-0.69, -0.59],
          [0, 0.59],
          [0.69, -0.59],
        ].map(([x, y]) => ({ x, y, found: false }))
      }
      arrange()
      for (const { x, y } of sim.stars) sim.cut(0, x, y)
      const score = sim.progress()
      expect(score).toMatchObject({ count: 3, cuts: 1, precise: true })
      expect(score.retained).toBe(
        Math.floor((100 * sim.z.reduce((a, b) => a + b, 0)) / sim.volume),
      )
      sim.cut(0, 0, 0)
      expect(sim.progress()).toEqual(score)
      arrange()
      for (let y = -0.8; y < 0.8; y += 0.06) {
        sim.cut(0, -0.95, y)
        sim.cut(0, 0.95, y)
      }
      expect(sim.progress()).toMatchObject({
        count: 3,
        cuts: 1,
        precise: false,
      })
      arrange()
      for (const { x, y } of sim.stars) {
        sim.cut(0, x, y)
        sim.release(0)
      }
      expect(sim.progress()).toMatchObject({
        count: 3,
        cuts: 3,
        precise: false,
      })
    },
  )
  it('resumes each material separately and isolates quiz turns', () => {
    const tray = createSlab(new Scene())
    const [a, b] = library.filter(isSand)
    tray.select(a)
    tray.line(1)
    const found = tray.found()
    tray.select(b)
    for (let n = 1; n <= 5; n++) tray.line(n)
    tray.select(a, true)
    expect(tray.progress().cuts).toBe(0)
    tray.line(3)
    tray.line(4)
    tray.select(a)
    expect(tray.progress().cuts).toBe(1)
    expect(tray.found()).toBe(found)
    tray.reset(a)
    expect(tray.progress().cuts).toBe(0)
    tray.select(b)
    expect(tray.found()).toBe(3)
  })
  it('does not connect different fingers or unrelated presses', () => {
    const slab = new Slab()
    const k = slab.z.length / 2 + 64
    slab.cut(1, -0.5, 0)
    slab.cut(2, 0.5, 0)
    slab.release(1)
    slab.cut(1, 0.5, 0)
    expect(slab.z[k]).toBe(slab.base[k])
  })
})
