import { it, expect } from 'vitest'
import { Scene, PerspectiveCamera } from 'three'
import { createPaw } from './paw'
it('tracks two toes independently through release, slide and spring recovery', () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(38, 375 / 667, 0.1, 60)
  camera.position.z = 8
  const paw = createPaw(scene)
  let time = 0
  function advance() {
    for (let i = 0; i < 45; i++) paw.draw((time += 16), camera.aspect, false)
  }
  advance()
  const left = paw.press(camera, 1, -0.5, 0.66)
  const right = paw.press(camera, 2, 0.5, 0.66)
  expect(left.x).toBeLessThan(0)
  expect(right.x).toBeGreaterThan(0)
  expect(paw.press(camera, 1, -0.5, 0.66)).toBeNull()
  advance()
  expect(left.d).toBeCloseTo(1)
  expect(right.d).toBeCloseTo(1)
  paw.release(1)
  advance()
  expect(left.d).toBeCloseTo(0)
  expect(right.d).toBeCloseTo(1)
  const palm = paw.press(camera, 2, 0, 0.56)
  advance()
  expect(palm.d).toBeCloseTo(1)
  expect(right.d).toBeCloseTo(0)
  paw.clear()
  advance()
  expect(palm.d).toBeCloseTo(0)
})
it('moves dents across the palm and restores each contact independently', () => {
  const camera = new PerspectiveCamera(38, 1, 0.1, 60)
  camera.position.z = 8
  const paw = createPaw(new Scene())
  let now = 0
  const draw = () => paw.draw((now += 16), 1, true)
  draw()
  const palm = paw.press(camera, 1, -0.1, 0.555, 0.25)
  const pos = palm.mesh.geometry.attributes.position
  const original = pos.array.slice()
  const dent = (sign) => {
    let depth = 0
    for (let i = 0; i < pos.count; i++)
      if (pos.getX(i) * sign > 0.35)
        depth = Math.max(depth, original[i * 3 + 2] - pos.getZ(i))
    return depth
  }
  draw()
  expect(dent(-1)).toBeGreaterThan(0.25)
  expect(dent(1)).toBeLessThan(0.02)
  expect(paw.press(camera, 1, 0.1, 0.555, 0.75)).toBeNull()
  draw()
  expect(dent(-1)).toBeLessThan(0.02)
  expect(dent(1)).toBeGreaterThan(0.4)
  paw.press(camera, 2, -0.1, 0.555, 0.25)
  draw()
  expect(dent(-1)).toBeGreaterThan(0.25)
  expect(dent(1)).toBeGreaterThan(dent(-1))
  paw.release(1)
  draw()
  expect(dent(1)).toBeLessThan(0.02)
  expect(dent(-1)).toBeGreaterThan(0.25)
  paw.release(2)
  draw()
  expect(pos.array.every((v, i) => v === original[i])).toBe(true)
})
