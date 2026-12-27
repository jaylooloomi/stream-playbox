import { describe, it, expect } from 'vitest'
import { library as bank } from './library'
import {
  playbackTrail,
  preferences,
  poolAdvice,
  pool,
  nextSound,
  encodeMix,
  decodeMix,
  categories,
} from './mix'

describe('listening session', () => {
  it('intersects favourites, categories, voice and pin constraints', () => {
    const stars = new Set([0, 1, 17, 28, 119])
    const prefs = preferences({
      favorites: true,
      noVoice: true,
      excluded: ['自然'],
    })
    expect(pool(prefs, stars, new Map([[bank[1], null]]))).toEqual([bank[0]])
    expect(
      pool(preferences({ excluded: categories }), stars, new Map()),
    ).toEqual([])
  })
  it('rejects stale candidates and terminates with one or zero available', () => {
    const current = bank[0],
      stale = bank[1]
    for (const eligible of [[], [current]]) {
      expect(
        nextSound([stale], eligible, current, (a) => a).next,
      ).toBeUndefined()
    }
    expect(nextSound([stale], [bank[2]], current, (a) => a).next).toBe(bank[2])
  })
  it('plays each eligible alternative once before refilling', () => {
    let bag = [],
      current = bank[0]
    const heard = new Set([current])
    for (let i = 1; i < bank.length; i++) {
      const { next, remaining } = nextSound(bag, bank, current, (a) => a)
      expect(heard.has(next)).toBe(false)
      heard.add(next)
      current = next
      bag = remaining
    }
    expect(heard.size).toBe(141)
  })
  it('restores all three roles, including muted layers', () => {
    const pins = new Map([
      [bank[0], 0],
      [bank[140], 100],
    ])
    expect(decodeMix(encodeMix(bank[105], 73, pins))).toEqual({
      selected: bank[105],
      gain: 73,
      pins,
    })
    expect(encodeMix(bank[0], 62, pins)).toBe('1-62,141-100')
  })
  it('rejects invalid shares and ignores unsupported persisted preferences', () => {
    for (const code of [
      null,
      '',
      '0-4',
      '142-99',
      '1-101',
      '1-3,1-4',
      '1-1,2-1,3-1,4-1',
      '1-0.5',
      '1-NaN',
    ]) {
      expect(decodeMix(code)).toBeNull()
    }
    expect(
      preferences({ excluded: 'bad', favorites: 'true', seconds: 0 }),
    ).toEqual(preferences(null))
  })
})

it('explains the filter that emptied a rotation', () => {
  const stars = new Set(),
    pins = new Map(),
    prefs = preferences({ favorites: true })
  expect(poolAdvice(prefs, stars, pins)).toContain('愛心')
  const voice = bank.find((s) => s.model === 'v')
  stars.add(voice.id)
  prefs.excluded = [voice.category]
  expect(poolAdvice(prefs, stars, pins)).toContain('分類')
  prefs.excluded = []
  prefs.noVoice = true
  expect(poolAdvice(prefs, stars, pins)).toContain('語音')
  stars.add(bank[0].id)
  pins.set(bank[0], null)
  expect(poolAdvice(prefs, stars, pins)).toContain('疊音')
  pins.clear()
  expect(poolAdvice(prefs, stars, pins)).toBe('')
})

it('bounds the shuffle history and discards only the future on a new draw', () => {
  const trail = playbackTrail(3)
  for (const s of bank.slice(0, 4)) trail.visit(s)
  expect(trail.back(bank[4])).toBe(bank[3])
  expect(trail.back(bank[3])).toBe(bank[2])
  expect(trail.back(bank[2])).toBe(bank[1])
  expect(trail.back(bank[1])).toBeUndefined()
  expect(trail.forward(bank[1])).toBe(bank[2])
  expect(trail.next).toBe(bank[3])
  trail.visit(bank[2])
  expect(trail.next).toBeUndefined()
  expect(trail.previous).toBe(bank[2])
  trail.clear()
  expect(trail.previous).toBeUndefined()
})
