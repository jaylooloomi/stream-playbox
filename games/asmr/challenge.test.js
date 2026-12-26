import { describe, it, expect } from 'vitest'
import { dayKey, deal } from './challenge'
import { sampleKey } from './audio'
describe('daily listening challenge', () => {
  it('changes at midnight in Taipei', () => {
    expect(dayKey(new Date('2026-12-31T15:59:59Z'))).toBe('2026-12-31')
    expect(dayKey(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01')
  })
  it('agrees on questions and order across sessions', () => {
    expect(deal(20261227)).toEqual(deal(20261227))
    expect(deal(20261227)).not.toEqual(deal(20261228))
  })
  it('avoids repeated clues and uses five different answer topics', () => {
    for (let i = 0; i < 366; i++) {
      const deck = deal(i)
      expect(new Set(deck.map((q) => q.answer.category)).size).toBe(5)
      expect(new Set(deck.flatMap((q) => q.options.map(sampleKey))).size).toBe(
        15,
      )
      for (const q of deck) expect(q.options).toContain(q.answer)
    }
  })
})
