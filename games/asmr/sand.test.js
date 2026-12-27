import { describe, it, expect } from 'vitest'
import { Slab, createSlab, isSand } from './sand'
import { library } from './library'
import { Scene } from 'three'
describe('layered carving', () => {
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
