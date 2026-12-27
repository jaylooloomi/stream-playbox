import { it, expect } from 'vitest'
import { library } from './library'
import { sampleKey } from './audio'
import { isSand } from './sand'
import {
  carvingStrength,
  carvingVariants,
  gelVariants,
  tapVariants,
} from './attacks'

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

it('separates slime press, stretch and release transients at each playback rate', () => {
  for (const sampleRate of [24000, 44100, 48000]) {
    const data = new Float32Array(sampleRate * 8).fill(0.2)
    const clips = gelVariants({
      sampleRate,
      numberOfChannels: 1,
      getChannelData: () => data,
    })
    const offsets = new Set()
    for (const phase of ['press', 'stretch', 'release']) {
      expect(clips[phase]).toHaveLength(4)
      for (const clip of clips[phase]) {
        offsets.add(clip.offset)
        expect(clip.offset + clip.duration).toBeLessThan(8)
        expect(clip.gain * clip.rms).toBeLessThanOrEqual(0.065001)
      }
    }
    expect(offsets.size).toBe(12)
  }
})

it('keeps six separate cuts per tray and responds to both light and deep strokes', () => {
  const data = new Float32Array(48000 * 8).fill(0.35)
  const buffer = {
    sampleRate: 48000,
    numberOfChannels: 1,
    getChannelData: () => data,
  }
  for (const s of library.filter(isSand)) {
    const clips = carvingVariants(sampleKey(s), buffer).sort(
      (a, b) => a.offset - b.offset,
    )
    expect(clips).toHaveLength(6)
    for (const [i, c] of clips.entries()) {
      expect(c.offset).toBeGreaterThan(
        i ? clips[i - 1].offset + clips[i - 1].duration : 0,
      )
      expect(c.offset + c.duration).toBeLessThan(8)
      expect(c.gain * c.rms).toBeLessThanOrEqual(0.065001)
    }
  }
  expect(carvingStrength(2)).toBeLessThan(carvingStrength(16))
  expect(carvingStrength(16)).toBeLessThan(carvingStrength(80))
  expect(carvingStrength(500)).toBeLessThan(1)
})
