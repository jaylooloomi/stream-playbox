import { createMouse, mousePitch, mouseHit } from './mouse'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const switchCount = (s) =>
  s.name === '機械鍵盤' ? 5 : s.name === '滑鼠點擊' ? 2 : 0
const pitch = (aspect) => Math.min(0.14, aspect * 0.175)
const colors = [0x88ebed, 0x9eaaff, 0xe5acff, 0xffb7ab, 0xffd16e]

export function switchAt(x, y, aspect, count) {
  if (count === 2) return mouseHit(x, y, aspect)
  const width = pitch(aspect)
  if (Math.abs(y - 0.535) > width * 0.56) return -1
  const index = Math.floor(((x * aspect) / width + count) / 2)
  return index >= 0 && index < count ? index : -1
}

export function createSwitches(scene) {
  const group = new T.Group()
  scene.add(group)
  const box = new RoundedBoxGeometry(1, 1, 1, 4, 0.13)
  function part(parent, color, w, h, d, z) {
    const mesh = new T.Mesh(
      box,
      new T.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.18 }),
    )
    mesh.scale.set(w, h, d)
    mesh.position.z = z
    parent.add(mesh)
    return mesh
  }
  const base = part(group, 0x22283d, 5.24, 1.42, 0.25, -0.32)
  const keys = colors.map((color, i) => {
    const holder = new T.Group()
    group.add(holder)
    const rim = part(holder, color, 0.97, 1.12, 0.15, -0.13)
    part(holder, 0x383854, 0.91, 1.04, 0.28, 0.02)
    const top = part(holder, color, 0.79, 0.89, 0.08, 0.17)
    const dots = []
    for (let j = 0; j <= i; j++) {
      const dot = part(holder, 0x27304b, 0.064, 0.11, 0.03, 0.22)
      dot.position.x = (j - i / 2) * 0.124
      dots.push(dot)
    }
    return { holder, rim, top, dots, until: 0 }
  })
  let mouse
  let count = 0
  const held = new Map()
  function reset(n) {
    count = n
    if (n === 2 && !mouse) mouse = createMouse(group)
    if (mouse) mouse.group.visible = n === 2
    base.visible = n !== 2
    held.clear()
    base.scale.x = count + 0.24
    keys.forEach((k, i) => {
      k.holder.visible = n !== 2 && i < n
      k.holder.position.x = i - (n - 1) / 2
      k.until = 0
    })
  }
  function press(id, index) {
    if (held.get(id) === index) return false
    held.set(id, index)
    if (index < 0 || index >= count) return false
    keys[index].until = performance.now() + 145
    return true
  }
  function draw(now, aspect, reduced) {
    if (count === 2) {
      group.position.y = 0.045 * 16 * Math.tan((19 * Math.PI) / 180)
      group.scale.setScalar(
        16 * Math.tan((19 * Math.PI) / 180) * mousePitch(aspect),
      )
      group.rotation.x = -0.09
    } else {
      group.scale.setScalar(16 * Math.tan((19 * Math.PI) / 180) * pitch(aspect))
      group.position.y = 0.035 * 16 * Math.tan((19 * Math.PI) / 180)
      group.rotation.x = -0.34
    }
    const pressed = [...held.values()]
    for (let i = 0; i < count; i++) {
      const k = keys[i]
      k.on = now < k.until || pressed.includes(i)
      k.holder.position.y = k.on && !reduced ? -0.09 : 0
      k.top.material.emissive.setHex(k.on ? 0xffdca6 : colors[i])
      k.top.material.emissiveIntensity = k.on ? 1 : 0.38
      k.rim.material.emissive.setHex(colors[i])
      k.rim.material.emissiveIntensity = k.on ? 1 : 0.5
    }
    if (count === 2) mouse.draw(keys, reduced)
  }
  function light(ctx, unit, w, h) {
    ctx.save()
    ctx.translate(w / 2, h * (count === 2 ? 0.455 : 0.465))
    const size = group.scale.x * unit
    ctx.scale(size, size)
    if (count === 2) {
      mouse.light(ctx, keys)
      ctx.restore()
      return
    }
    const rect = (x, y, width, height, color) => {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(x, y, width, height, 0.09)
      ctx.fill()
    }
    rect(-count / 2 - 0.12, -0.65, count + 0.24, 1.4, '#202138')
    keys.slice(0, count).forEach((k, i) => {
      const x = k.holder.position.x
      const y = k.holder.position.y
      rect(x - 0.46, -0.46, 0.92, 1.03, '#64608a')
      rect(
        x - 0.42,
        -0.53 - y,
        0.84,
        0.91,
        k.on ? '#fff5cc' : '#' + colors[i].toString(16),
      )
      for (const dot of k.dots)
        rect(x + dot.position.x - 0.032, -0.12 - y, 0.064, 0.11, '#272940')
    })
    ctx.restore()
  }
  return {
    group,
    reset,
    draw,
    press,
    light,
    scroll: (direction) => mouse?.scroll(direction),
    release: (id) => (id === undefined ? held.clear() : held.delete(id)),
  }
}
