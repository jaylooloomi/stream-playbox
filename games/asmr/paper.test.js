import { it, expect } from 'vitest'
import { paperMode, pull } from './paper'

it('allows one page per horizontal swipe, including reverse turns', () => {
  const mode = paperMode({ name: '翻書' })
  const down = pull(mode, null, 240, 80, 320)
  expect(pull(mode, down, 235, 310, 320)).toBe(down)
  const turn = pull(mode, down, 140, 80, 320)
  expect(turn.amount).toBeGreaterThan(0)
  expect(pull(mode, turn, 300, 80, 320)).toBe(turn)
})

it('accumulates small movements and ignores perpendicular motion', () => {
  const mode = paperMode({ name: '撕紙' })
  let state = pull(mode, null, 30, 30, 400)
  for (let i = 1; i <= 3; i++) {
    const next = pull(mode, state, 200, 30 + 10 * i, 400)
    expect(next).toBe(state)
  }
  state = pull(mode, state, 200, 70, 400)
  expect(state.amount).toBeGreaterThan(0)
  expect(pull(mode, state, 200, 20, 400)).not.toBe(state)
})

it('scales tape travel to the viewport and caps abrupt pulls', () => {
  const mode = paperMode({ name: '撕膠帶' })
  const down = pull(mode, null, 0, 0, 400)
  expect(pull(mode, down, 30, 0, 400).amount).toBe(
    pull(mode, down, 60, 0, 800).amount,
  )
  expect(pull(mode, down, 10000, 0, 400).amount).toBe(8)
})
