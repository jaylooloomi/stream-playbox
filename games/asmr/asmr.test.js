import { readFileSync, statSync } from 'node:fs'
import { PORTAL_GAMES } from '../../src/portal/gamesCatalog'
import { describe, it, expect } from 'vitest'
import { library } from './library'
import levels from './levels.json'
import {
  blendLoop,
  sampleKey,
  render,
  bedTrim,
  outputCurve,
  fadeIn,
} from './audio'
import { frame } from './frames'

describe('眠星島', () => {
  it('balances equal-power automation from silence to unity', () => {
    expect(fadeIn[0]).toBe(0)
    expect(fadeIn.at(-1)).toBe(1)
    fadeIn.forEach((gain, i) => {
      expect(gain ** 2 + fadeIn.at(-1 - i) ** 2).toBeCloseTo(1, 6)
    })
  })
  it('keeps quiet signals linear and bounds the post-mix transfer function', () => {
    const curve = outputCurve()
    for (let i = 0; i < curve.length; i++) {
      const x = (2 * i) / (curve.length - 1) - 1
      if (Math.abs(x) <= 0.58) expect(curve[i]).toBe(x)
      if (i) expect(curve[i]).toBeGreaterThanOrEqual(curve[i - 1])
      expect(Math.abs(curve[i])).toBeLessThan(0.89)
      expect(curve[i] + curve[curve.length - 1 - i]).toBe(0)
    }
  })
  it('meters every MP3 and trims only loud beds without amplifying peaks', () => {
    const files = import.meta.glob('./*.mp3')
    for (const path of Object.keys(files)) {
      const key = path.slice(2, -4)
      const level = levels[key]
      expect(Number.isFinite(level)).toBe(true)
      expect(bedTrim(key)).toBeGreaterThan(0)
      expect(bedTrim(key)).toBeLessThanOrEqual(1)
      expect(level + 20 * Math.log10(bedTrim(key))).toBeCloseTo(
        Math.min(level, -25.5),
        4,
      )
    }
  })
  it('maps the source register to the exact in-game beds', () => {
    const rows = readFileSync('docs/asmr-sources.md', 'utf8').split(/\r?\n/)
    for (const s of library)
      expect(rows).toContain(
        '| ' +
          (s.id + 1) +
          ' | ' +
          s.category +
          ' | ' +
          s.name +
          ' | ' +
          sampleKey(s) +
          '.mp3 |',
      )
  })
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
      const size = statSync(
        'games/asmr/paintings/' + url.split('/').at(-1),
      ).size
      expect(size).toBeGreaterThan(1000)
      expect(size).toBeLessThan(400000)
      frames.add(url)
    }
    expect(frames.size).toBe(library.length)
  })
  it('has a sample for every preset and synthesizes a finite, non-silent signal', () => {
    const samples = import.meta.glob('./*.mp3')
    expect(new Set(library.map(sampleKey)).size).toBeGreaterThanOrEqual(131)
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

describe('shared stereo loop seams', () => {
  function fixture(value) {
    const channels = [1, 0.5].map((scale) =>
      Float32Array.from({ length: 1000 }, (_, i) => value(i) * scale),
    )
    const buffer = {
      length: 1000,
      sampleRate: 1000,
      numberOfChannels: 2,
      getChannelData: (i) => channels[i],
    }
    return { channels, buffer }
  }
  it('leaves coherent beds, silence and short clips finite', () => {
    for (const value of [0, 0.25]) {
      const { buffer, channels } = fixture(() => value)
      expect(blendLoop(buffer)).toEqual({ start: 160, end: 1000 })
      expect(channels[0].every((x) => x === value)).toBe(true)
    }
    const { buffer } = fixture(() => 0)
    expect(blendLoop({ ...buffer, length: 2 }).start).toBe(0)
  })
  it('recovers independent ambience without changing stereo balance or applying twice', () => {
    const { buffer, channels } = fixture((i) =>
      i < 160 && i % 2 ? -0.25 : 0.25,
    )
    const bounds = blendLoop(buffer)
    const [l, r] = channels
    expect(l[840]).toBe(0.25)
    expect(l[999]).toBe(l[159])
    const rms = Math.sqrt(
      l.slice(880, 960).reduce((sum, x) => sum + x * x, 0) / 80,
    )
    expect(rms).toBeGreaterThan(0.235)
    expect(rms).toBeLessThanOrEqual(0.25)
    expect(l.every((x, i) => x === 2 * r[i])).toBe(true)
    const first = l.slice()
    expect(blendLoop(buffer)).toBe(bounds)
    expect(l).toEqual(first)
  })
  it('does not amplify a loud transient over quiet neighbours', () => {
    const { buffer, channels } = fixture((i) => (i === 80 ? 0.8 : 0.01))
    blendLoop(buffer)
    expect(channels[0][920]).toBeCloseTo(
      (0.01 * 79) / 159 + (0.8 * 80) / 159,
      6,
    )
  })
})

it('uses a distinct sample for every non-narrated sound', () => {
  const sounds = library.filter((s) => s.model !== 'v')
  expect(new Set(sounds.map(sampleKey)).size).toBe(sounds.length)
})

it('crossfades inside the steady part without altering excluded tails', () => {
  for (const rate of [24000, 44100, 48000]) {
    const data = Float32Array.from(
      { length: rate * 8 },
      (_, i) => i / (rate * 16),
    )
    const original = data.slice()
    const buffer = {
      sampleRate: rate,
      numberOfChannels: 1,
      length: data.length,
      getChannelData: () => data,
    }
    const { start, end } = blendLoop(buffer, 'stream')
    expect(start).toBe(Math.round(0.24 * rate))
    expect(end).toBe(Math.round(7.44 * rate))
    expect(data[end - 1]).toBe(original[start - 1])
    expect(data[start]).toBe(original[start])
    expect(data[end]).toBe(original[end])
    expect(data.at(-1)).toBe(original.at(-1))
  }
})
