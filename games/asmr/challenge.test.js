import { describe, it, expect } from 'vitest'
import { dayKey, deal, sharedDeck } from './challenge'
import { sampleKey } from './audio'
describe('daily listening challenge', () => {
  it('reproduces practice and calendar decks from bounded shared seeds', () => {
    for (const seed of [0, 20261227, 4294967295]) {
      expect(deal(sharedDeck('#five=' + seed))).toEqual(deal(seed))
    }
    for (const hash of [
      '#daily',
      '#five=',
      '#five=-1',
      '#five=00',
      '#five=4294967296',
      '#five=1.2',
    ])
      expect(sharedDeck(hash)).toBeNull()
  })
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
      for (const [index, q] of deck.entries()) {
        expect(q.options).toContain(q.answer)
        expect(new Set(q.options.map((s) => s.category)).size).toBe(
          index < 2 ? 3 : 1,
        )
      }
    }
  })
})
