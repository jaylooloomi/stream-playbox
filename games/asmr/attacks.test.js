import { it, expect } from 'vitest'
import { library } from './library'
import { sampleKey } from './audio'
import { tapVariants } from './attacks'

it('provides four bounded food excerpts and caps gain for loud samples', () => {
  const sampleRate = 24000
  const data = new Float32Array(sampleRate * 8).fill(0.8)
  const buffer = { sampleRate, numberOfChannels: 1, getChannelData: () => data }
  const foods = library.filter((s) => s.category === '吃播')
  expect(foods).toHaveLength(8)
  for (const sound of foods) {
    const variants = tapVariants(sampleKey(sound), buffer)
    expect(new Set(variants.map((v) => v.offset)).size).toBe(4)
    for (const v of variants) {
      expect(v.offset).toBeGreaterThan(0)
      expect(v.offset + v.duration).toBeLessThan(8)
      expect(v.gain * v.rms).toBeLessThanOrEqual(0.065001)
    }
  }
  data.fill(0)
  expect(tapVariants(sampleKey(foods[0]), buffer)).toEqual([])
})
