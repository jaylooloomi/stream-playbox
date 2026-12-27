import { expect, it } from 'vitest'
import { Scene } from 'three'
import { createGel } from './gel'

it('dents locally and settles back to its resting mesh after release', () => {
  const gel = createGel(new Scene())
  gel.draw(0, 1, false, false)
  const pos = gel.group.children[0].geometry.attributes.position
  const start = pos.array.slice()
  expect(gel.press(1, 1, 1, 1)).toBe(0)
  expect(gel.press(1, 0, 0.56, 1)).toBe(1)
  for (let t = 16; t <= 320; t += 16) gel.draw(t, 1, false, false)
  const front = start.indexOf(Math.max(...start.filter((_, i) => i % 3 === 2)))
  expect(pos.array[front]).toBeLessThan(start[front] - 0.4)
  expect(gel.release(1)).toBeGreaterThan(0)
  expect(gel.release(1)).toBe(0)
  for (let t = 336; t < 2000; t += 16) gel.draw(t, 1, false, false)
  expect(pos.array.every((v, i) => v === start[i])).toBe(true)
})
it('supports opposite pulls, renderer changes and clearing during a drag', () => {
  const gel = createGel(new Scene())
  gel.draw(0, 1, true, true)
  for (const i of [-1, 1]) {
    gel.press(i, i * 0.23, 0.56, 1)
    expect(gel.press(i, i * 0.65, 0.56, 1)).toBeGreaterThan(8)
  }
  gel.draw(80, 1, true, true)
  gel.draw(160, 1, true, false)
  const pos = gel.group.children[0].geometry.attributes.position.array
  expect(Math.max(...pos)).toBeGreaterThan(1.3)
  expect(Math.min(...pos)).toBeLessThan(-1.3)
  gel.clear()
  gel.draw(240, 1, true, false)
  expect(Math.max(...pos)).toBe(1)
})
it('reclaims released touches without evicting held fingers', () => {
  const gel = createGel(new Scene())
  gel.draw(0, 1, false, false)
  for (let i = 0; i < 4; i++) expect(gel.press(i, 0, 0.56, 1)).toBe(1)
  expect(gel.press(4, 0, 0.56, 1)).toBe(0)
  expect(gel.release(3)).toBeGreaterThan(0)
  for (let id = 4; id < 24; id++) {
    expect(gel.press(id, 0, 0.56, 1)).toBe(1)
    expect(gel.release(id)).toBeGreaterThan(0)
  }
  for (let i = 0; i < 3; i++) expect(gel.release(i)).toBeGreaterThan(0)
})
