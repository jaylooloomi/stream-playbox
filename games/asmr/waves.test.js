import { floorSize } from './pond'
import { describe, it, expect } from 'vitest'
import { Surface, size } from './waves'
describe('pond surface', () => {
  it('propagates in both directions and settles at rest', () => {
    const sim = new Surface()
    sim.splash(0, 0, 0.04)
    for (let i = 0; i < 22; i++) sim.step()
    const left = sim.h[size * 48 + 36]
    expect(Math.abs(left)).toBeGreaterThan(0.0001)
    expect(left).toBeCloseTo(sim.h[size * 48 + 59], 5)
    for (let i = 0; i < 540; i++) sim.step()
    expect(Math.max(...sim.h.map(Math.abs))).toBeLessThan(0.0001)
  })
  it('remains bounded during repeated drags and clears on scene switch', () => {
    const sim = new Surface()
    for (let i = 0; i < 1200; i++) {
      const x = Math.sin(i * 0.05) * 0.98
      sim.splash(x, 0, 0.04)
      sim.splash(-x, 0, 0.04)
      sim.step()
    }
    expect(Math.max(...sim.h.map(Math.abs))).toBeLessThan(0.4)
    sim.reset()
    expect(sim.h.every((x) => x === 0) && sim.v.every((x) => x === 0)).toBe(
      true,
    )
  })
})

it('sizes the koi floor by projected diameter in physical pixels', () => {
  expect(floorSize(667, 375 / 667, 1)).toBe(384)
  expect(floorSize(667, 375 / 667, 2)).toBe(512)
  expect(floorSize(1300, 1.2, 1)).toBe(640)
  expect(floorSize(375, 667 / 375, 2)).toBe(384)
})
