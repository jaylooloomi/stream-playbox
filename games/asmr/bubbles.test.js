import { describe, expect, it } from 'vitest'
import { Presses, cells } from './bubbles'
describe('repeatable pop tray', () => {
  it('sweeps across skipped positions in travel order, only once per side', () => {
    const pad = new Presses()
    pad.sweep(42, 1.2, 0)
    const xs = pad.sweep(42, -1.2, 0).map((h) => h.x)
    expect(xs).toHaveLength(5)
    expect(xs).toEqual([...xs].sort((a, b) => b - a))
    expect(pad.sweep(42, 1.2, 0)).toEqual([])
    pad.reset()
    expect(pad.sweep(42, 0, 0)).toHaveLength(1)
  })
  it('keeps separate fingers and disconnected taps independent', () => {
    const pad = new Presses()
    pad.sweep(1, -0.8, 0)
    pad.sweep(2, 0.8, 0)
    expect(pad.pressed.size).toBe(2)
    pad.release(1)
    pad.sweep(1, 0.4, 0)
    expect(pad.pressed.size).toBe(3)
    for (const [i, c] of cells.entries()) pad.sweep(i + 3, c.x, c.y)
    expect(pad.pressed.size).toBe(19)
  })
})
