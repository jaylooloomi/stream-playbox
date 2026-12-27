import { it, expect, vi, afterEach } from 'vitest'
import { Scene } from 'three'
import { createPaper } from './paper-scene'
import { paperMode } from './paper'

afterEach(() => vi.unstubAllGlobals())
function setup(name) {
  const labels = []
  const ctx = new Proxy(
    {
      fillText: (n) => labels.push(n),
      createLinearGradient: () => ({ addColorStop() {} }),
    },
    { get: (obj, key) => obj[key] || (() => {}) },
  )
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => ctx }),
  })
  const paper = createPaper(new Scene())
  paper.show(paperMode({ name }))
  paper.draw(0, 1, false)
  return { paper, labels }
}
it('commits each rapid turn once and can turn back', () => {
  const { paper, labels } = setup('翻書')
  for (const direction of [-1, -1, 1]) {
    paper.gesture(1, 150, 320, true, false)
    expect(paper.gesture(1, 150 + direction * 80, 320, false, true)).toBe(true)
    paper.release(1)
  }
  paper.draw(performance.now() + 500, 1, false)
  expect(labels.slice(-2)).toEqual(['22', '23'])
  paper.draw(performance.now() + 900, 1, false)
  expect(labels.slice(-2)).toEqual(['22', '23'])
})
it('does not tear twice over an existing gap or accept another finger', () => {
  const { paper } = setup('撕紙')
  paper.gesture(1, 100, 320, true, false)
  expect(paper.gesture(2, 100, 320, true, false)).toBeFalsy()
  expect(paper.gesture(1, 180, 320, false, false)).toBe(true)
  expect(paper.gesture(1, 120, 320, false, false)).toBeFalsy()
  expect(paper.gesture(1, 220, 320, false, false)).toBe(true)
  paper.release(1)
  paper.draw(performance.now() + 400, 1, false)
  paper.group.traverse((obj) => {
    if (obj.isMesh)
      expect(
        obj.geometry.attributes.position.array.every(Number.isFinite),
      ).toBe(true)
  })
})
