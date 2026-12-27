import { it, expect } from 'vitest'
import { atmosphere } from './atmosphere'
import { library } from './library'
it('varies visits and retains one GPU buffer across themes and gestures', () => {
  const sky = atmosphere()
  const points = sky.mesh.geometry.attributes.position
  const { kind, touch, energy } = sky.mesh.material.uniforms
  sky.reset(library[105])
  expect(kind.value).toBe(1)
  const first = points.array.slice()
  sky.reset(library[105])
  expect(points.array).not.toEqual(first)
  const version = points.version
  sky.stir(-0.7, 0.75, 2)
  sky.update(2, 0, 2, 0.5)
  expect(touch.value.toArray()).toEqual([-0.7, 0.5])
  expect(energy.value).toBe(1)
  sky.update(4, 0, 2, 4)
  expect(energy.value).toBeLessThan(0.001)
  expect(sky.mesh.geometry.drawRange.count).toBeLessThanOrEqual(points.count)
  expect(points.version).toBe(version)
  sky.reset(library[65])
  expect(kind.value).toBe(2)
  sky.reset(library[0])
  expect(kind.value).toBe(0)
  sky.update(0, 0, 1, 1)
  expect(energy.value).toBe(0)
})
