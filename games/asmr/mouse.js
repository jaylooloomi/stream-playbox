import * as T from 'three'
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js'

export const mousePitch = (aspect) => Math.min(0.092, aspect * 0.17)
export function mouseHit(x, y, aspect) {
  const size = mousePitch(aspect)
  const u = (x * aspect) / (2 * size),
    v = (y - 0.545) / size
  if (
    v < -0.13 ||
    v > 1.31 ||
    Math.abs(u) > 0.93 * Math.pow(Math.max(0, 1 - (v / 1.33) ** 4), 0.25)
  )
    return -1
  return u < 0 ? 0 : 1
}

export function createMouse(parent) {
  const group = new T.Group()
  parent.add(group)
  function mesh(geometry, color, metalness = 0.22) {
    const m = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        color,
        metalness,
        roughness: 0.29,
        side: T.DoubleSide,
      }),
    )
    group.add(m)
    return m
  }
  // The lower dome and split button plates share one curved profile.
  function shell(left, right, back, front, color, depth = 0) {
    return mesh(
      new ParametricGeometry(
        (u, v, p) => {
          const a = left + u * (right - left),
            b = back + v * (front - back)
          const width =
            0.91 * Math.pow(Math.max(0, 1 - b ** 4), 0.25) * (1 - 0.055 * b)
          const z =
            0.52 * Math.pow(Math.max(0, (1 - a * a) * (1 - b * b)), 0.45)
          p.set(a * width, b * 1.34, depth + z * (1 - 0.25 * b))
        },
        32,
        36,
      ),
      color,
    )
  }
  shell(-1, 1, -1, 1, 0x162140, -0.075)
  shell(-1, 1, -1, -0.105, 0x91a5cf)
  const buttons = [
    shell(-1, -0.019, -0.077, 1, 0xb0caee),
    shell(0.019, 1, -0.077, 1, 0xb0caee),
  ]
  const wheel = mesh(new T.CylinderGeometry(0.22, 0.22, 0.205, 40), 0x152036)
  wheel.rotation.z = Math.PI / 2
  wheel.position.set(0, 0.55, 0.414)
  const ring = mesh(new T.TorusGeometry(0.221, 0.028, 8, 40), 0x6aeaff)
  ring.rotation.y = Math.PI / 2
  ring.position.copy(wheel.position)
  ring.material.emissive.setHex(0x27bcff)
  const ridges = new T.InstancedMesh(
    new T.BoxGeometry(0.21, 0.018, 0.018),
    new T.MeshStandardMaterial({ color: 0x6285a8 }),
    20,
  )
  group.add(ridges)
  ridges.position.copy(wheel.position)
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10
    ridges.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationX(a)
        .setPosition(0, -0.22 * Math.sin(a), 0.22 * Math.cos(a)),
    )
  }
  const badge = mesh(new T.TorusGeometry(0.108, 0.017, 8, 32), 0xffffff)
  badge.position.set(0, -0.63, 0.535)
  badge.rotation.x = 0.13
  badge.material.emissive.setHex(0x32bfff)
  let spin = 0
  function scroll(direction) {
    spin += Math.sign(direction) * 0.42
  }
  function draw(keys, reduced) {
    buttons.forEach((button, i) => {
      button.rotation.x = keys[i].on && !reduced ? -0.055 : 0
      button.material.emissive.setHex(keys[i].on ? 0x19baff : 0x000000)
    })
    ridges.rotation.x += reduced ? 0 : (spin - ridges.rotation.x) * 0.32
    ring.material.emissive.setHex(
      !reduced && Math.abs(spin - ridges.rotation.x) > 0.025
        ? 0xff9230
        : 0x27bcff,
    )
  }
  function light(ctx, keys) {
    const rounded = (x, y, w, h, r, color) => {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, r)
      ctx.fill()
    }
    rounded(-0.93, -1.31, 1.86, 2.72, 0.78, '#1e2948')
    rounded(-0.89, 0.14, 1.78, 1.2, [0, 0, 0.72, 0.72], '#a0b7dc')
    for (let i = 0; i < 2; i++)
      rounded(
        -0.89 + i * 0.91,
        -1.29,
        0.87,
        1.38,
        i ? [0, 0.68, 0, 0] : [0.68, 0, 0, 0],
        keys[i].on ? '#77faff' : '#dcecff',
      )
    rounded(-0.12, -0.82, 0.24, 0.5, 0.1, '#17263e')
    rounded(-0.025, -0.78, 0.05, 0.42, 0.02, '#42deff')
    rounded(-0.1, 0.54, 0.2, 0.2, 0.1, '#ebffff')
  }
  return { group, draw, light, scroll }
}
