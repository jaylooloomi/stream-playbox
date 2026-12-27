import { readFileSync, statSync } from 'node:fs'
import { PORTAL_GAMES } from '../../src/portal/gamesCatalog'
import { describe, it, expect } from 'vitest'
import { library } from './library'
import { sampleKey, render } from './audio'
import { frame } from './frames'

describe('眠星島', () => {
  it('keeps translated controls intact', () => {
    const copy = PORTAL_GAMES.find((g) => g.id === 'asmr').copy
    expect(JSON.stringify(copy)).not.toContain('??')
    for (const file of ['main.js', 'index.html', 'audio.js']) {
      expect(readFileSync('games/asmr/' + file, 'utf8')).not.toContain('??')
    }
  })
  it('covers all themes and uses a distinct painting for each sound', () => {
    expect(library.length).toBeGreaterThanOrEqual(100)
    expect(new Set(library.map((s) => s.category)).size).toBe(16)
    expect(new Set(library.map((s) => s.name)).size).toBe(library.length)
    const frames = new Set()
    for (const s of library) {
      const url = frame(s.id)
      expect(url).toBeTruthy()
      const size = statSync('games/asmr/paintings/' + (s.id + 1) + '.webp').size
      expect(size).toBeGreaterThan(1000)
      expect(size).toBeLessThan(400000)
      frames.add(url)
    }
    expect(frames.size).toBe(library.length)
  })
  it('has a sample for every preset and synthesizes a finite, non-silent signal', () => {
    const samples = import.meta.glob('./*.mp3')
    expect(new Set(library.map(sampleKey)).size).toBeGreaterThanOrEqual(100)
    for (const s of library) {
      expect(samples['./' + sampleKey(s) + '.mp3'], s.name).toBeDefined()
      const buffer = render(s)
      let peak = 0,
        sum = 0
      for (const v of buffer) {
        peak = Math.max(peak, Math.abs(v))
        sum += v * v
      }
      expect(peak, s.name).toBeLessThan(1)
      expect(sum, s.name).toBeGreaterThan(1)
    }
  }, 20000)
})
