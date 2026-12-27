import { describe, it, expect } from 'vitest'
import {
  dayKey,
  deal,
  sharedDeck,
  quizTopics,
  topicInvite,
  topicLink,
  invitationFor,
  invitationHash,
} from './challenge'
import { render, sampleKey } from './audio'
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

it('replays identical synthesized audio for a shared seed, including zero', () => {
  const sound = deal(0)[0].answer
  const first = render(sound, 24000, 0)
  expect(first.some((x) => x !== 0)).toBe(true)
  const replay = render(sound, 24000, 0)
  expect(first.every((v, i) => v === replay[i])).toBe(true)
  const other = render(sound, 24000, 1)
  expect(first.some((v, i) => v !== other[i])).toBe(true)
  const live = render(sound)
  const again = render(sound)
  expect(live.some((v, i) => v !== again[i])).toBe(true)
})

it('shares reproducible single-topic rounds with distinct answer recordings', () => {
  expect(quizTopics).toEqual(expect.arrayContaining(['水聲', '吃播']))
  for (const topic of quizTopics) {
    for (const seed of [0, 1, 42, 4294967295]) {
      const invite = topicInvite('#' + topicLink(seed, topic))
      expect(invite).toEqual({ topic, seed })
      const deck = deal(seed, topic)
      expect(deal(invite.seed, invite.topic)).toEqual(deck)
      expect(new Set(deck.map((q) => sampleKey(q.answer))).size).toBe(5)
      for (const q of deck) {
        expect(q.options).toContain(q.answer)
        expect(q.options.every((s) => s.category === topic)).toBe(true)
        expect(new Set(q.options.map(sampleKey)).size).toBe(3)
      }
    }
  }
  for (const hash of ['#five=0/99', '#five=-1/1', '#five=0/01', '#five=0/1/2'])
    expect(topicInvite(hash)).toBeNull()
})

it('retains original massage invitations while expanding new rounds', () => {
  const original = deal(42, '按摩', 1)
  expect(
    original.map((q) => [q.answer.id, ...q.options.map((s) => s.id)]),
  ).toEqual([
    [52, 50, 51, 52],
    [53, 53, 52, 55],
    [55, 55, 53, 51],
    [50, 52, 50, 55],
    [51, 53, 51, 52],
  ])
  const ids = new Set(
    Array.from({ length: 30 }, (_, i) => deal(i, '按摩'))
      .flat()
      .map((q) => q.answer.id),
  )
  expect(ids.size).toBe(7)
})

it('replays second generation animal decks and round trips versioned URLs', () => {
  const old = invitationFor('#five=42/1~2')
  expect(old).toEqual({ seed: 42, topic: '動物', version: 2 })
  expect(
    deal(old.seed, old.topic, old.version).map((q) => [
      q.answer.id,
      ...q.options.map((s) => s.id),
    ]),
  ).toEqual([
    [3, 3, 16, 6],
    [5, 6, 5, 3],
    [16, 16, 4, 2],
    [1, 5, 16, 1],
    [9, 6, 9, 8],
  ])
  for (const version of [1, 2, 3, 4])
    for (const topic of ['', '動物', '口腔']) {
      expect(invitationFor('#' + invitationHash(0, topic, version))).toEqual({
        seed: 0,
        topic,
        version,
      })
    }
  for (const hash of ['#five=0~5', '#five=0~2~3', '#five=1~', '#five=0/99~3'])
    expect(invitationFor(hash)).toBeNull()
})

it('keeps third-generation invitations intact and varies new comparisons', () => {
  expect(
    deal(42, '動物', 3).map((q) => [
      q.answer.id,
      ...q.options.map((s) => s.id),
    ]),
  ).toEqual([
    [16, 10, 11, 16],
    [3, 3, 6, 2],
    [6, 6, 2, 12],
    [14, 14, 7, 15],
    [12, 12, 11, 13],
  ])
  for (const topic of quizTopics)
    for (let seed = 0; seed < 100; seed++) {
      const deck = deal(seed, topic)
      const keys = deck.map((q) => q.options.map(sampleKey).sort().join(','))
      expect(new Set(keys).size).toBe(5)
      for (let i = 1; i < deck.length; i++) {
        const previous = deck[i - 1].options
        const shared = deck[i].options.filter((s) => previous.includes(s))
        expect(shared.length).toBeLessThan(2)
      }
    }
})
