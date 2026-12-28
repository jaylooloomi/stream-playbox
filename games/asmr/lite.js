import { cells } from './bubbles'
import { distance, foods, march } from './foods'
// One enormous bite removes everything edible.
const wipeOut = [{ x: 0, y: 0, z: 0 }]
import { size } from './waves'

// The input canvas stays in place while the browser restores a lost WebGL context.
// Use the same scene coordinates, spring positions and wave samples for the backup view.
export function liteRenderer(input) {
  const canvas = document.createElement('canvas')
  canvas.className = 'lite'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.pointerEvents = 'none'
  input.after(canvas)
  const ctx = canvas.getContext('2d')
  function circle(x, y, r, fill, line, width = 0.01) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (line) {
      ctx.lineWidth = width
      ctx.strokeStyle = line
      ctx.stroke()
    }
  }
  function dome(x, y, r, color, pressed) {
    const sign = pressed ? -1 : 1
    const gradient = ctx.createRadialGradient(
      x - r * 0.35 * sign,
      y - r * 0.42 * sign,
      0,
      x,
      y,
      r,
    )
    gradient.addColorStop(0, pressed ? '#ffe4bd' : 'white')
    gradient.addColorStop(0.22, color)
    gradient.addColorStop(1, pressed ? '#130f29' : '#343152')
    circle(x, y, r, gradient, color, 0.025)
  }
  function drawPad(pad) {
    const group = pad.group
    ctx.scale(Math.max(0.01, Math.cos(group.rotation.y)), 1)
    circle(0, 0, 1.055, '#19152c', '#ffd191', 0.024)
    for (const [i, cell] of cells.entries()) {
      const d = pad.domes[i]
      dome(cell.x, -cell.y, 0.169, d.color.getStyle(), d.z < 0)
    }
  }
  function drawPond(pond) {
    ctx.scale(1, 0.72)
    circle(0, 0, 1.035, '#382b26', '#ffc47a', 0.023)
    circle(0, 0, 1, null, '#fff4bf')
    ctx.clip()
    ctx.drawImage(pond.floor, -1, -1, 2, 2)
    // A sparse caustic overlay shows the current slope without CPU pixel readback.
    const h = pond.sim.h
    ctx.fillStyle = '#c5ffff'
    for (let j = 1; j < size - 1; j++) {
      for (let i = 1; i < size - 1; i++) {
        const k = j * size + i
        const alpha = Math.min(
          0.87,
          Math.abs(h[k] - h[k - 1] + h[k] - h[k - size]) * 38,
        )
        if (alpha < 0.05) continue
        ctx.globalAlpha = alpha
        ctx.fillRect(
          (i * 2) / size - 1,
          (j * 2) / size - 1,
          2.1 / size,
          2.1 / size,
        )
      }
    }
    ctx.globalAlpha = 1
    ctx.translate(-0.57, -0.43)
    for (let i = 0; i < 9; i++) {
      ctx.rotate((Math.PI * 2) / 9)
      ctx.beginPath()
      ctx.ellipse(0.074, 0, 0.11, 0.05, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#ffd4ec'
      ctx.fill()
    }
    circle(0, 0, 0.05, '#ffa83d')
  }
  // March the shared shape once per bite and keep the small picture.
  const plate = document.createElement('canvas')
  let served, eaten
  // Honeycomb cells, matching the shader.
  function comb(x, y) {
    const gx = x * 8 * 1.1547,
      gy = y * 8 + (Math.abs(Math.floor(gx) % 2) ? 0.5 : 0)
    const u = Math.abs(gx - Math.floor(gx) - 0.5),
      v = Math.abs(gy - Math.floor(gy) - 0.5)
    return Math.abs(Math.max(u * 1.5 + v, v * 2) - 1) < 0.15 ? 0.5 : 1.1
  }
  function drawFood({ meal, food }, snack) {
    const { done, strokes } = meal.progress()
    if (served !== meal || eaten !== strokes) {
      served = meal
      eaten = strokes
      const n = 110
      plate.width = plate.height = n
      const pen = plate.getContext('2d'),
        image = pen.createImageData(n, n)
      const turn = snack.quaternion.clone().invert(),
        look = foods[food]
      const o = snack.position.clone(),
        d = o.clone().set(0, 0, -1).applyQuaternion(turn)
      const light = o.clone().set(-0.4, 0.7, 0.6).normalize()
      light.applyQuaternion(turn)
      const at = (p, x, y, z) => {
        const q = { x: p.x + x, y: p.y + y, z: p.z + z }
        return done
          ? distance(food, wipeOut, 9, q)
          : distance(food, meal.bites, meal.size, q)
      }
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          o.set((i / n - 0.5) * 2.2, (0.5 - j / n) * 2.2, 3)
          o.applyQuaternion(turn)
          const p = march(food, meal.bites, meal.size, o, d, done)
          if (!p) continue
          const here = at(p, 0, 0, 0)
          const nx = at(p, 0.01, 0, 0) - here,
            ny = at(p, 0, 0.01, 0) - here,
            nz = at(p, 0, 0, 0.01) - here
          const l = Math.hypot(nx, ny, nz) || 1
          const lit =
            0.45 +
            0.7 *
              Math.max(0, (nx * light.x + ny * light.y + nz * light.z) / l)
          const cut = !p.solid && distance(food, [], 0, p, false) < -0.03
          const c = p.solid ? look.solid : cut ? look.inside : look.skin
          const shade = food === 3 && !p.solid ? lit * comb(p.x, p.y) : lit
          const k = (i + j * n) * 4
          image.data[k] = ((c >> 16) & 255) * shade
          image.data[k + 1] = ((c >> 8) & 255) * shade
          image.data[k + 2] = (c & 255) * shade
          image.data[k + 3] = 255
        }
      pen.putImageData(image, 0, 0)
    }
    const s = 1.1 / 0.84
    ctx.drawImage(plate, -s, -s, 2 * s, 2 * s)
  }
  function drawOrb(face, halo, seats, lit, target, toy, snack) {
    ctx.scale(0.84, 0.84)
    if (toy.kind === 'food') return drawFood(toy, snack)
    if (face.visible) {
      for (const sign of [-1, 1]) {
        ctx.beginPath()
        if (face.userData.style === 'bunny')
          ctx.ellipse(
            0.38 * sign,
            -1.14,
            0.19,
            0.55,
            0.21 * sign,
            0,
            2 * Math.PI,
          )
        else if (face.userData.style === 'floppy')
          ctx.ellipse(
            0.94 * sign,
            -0.27,
            0.29,
            0.52,
            -0.41 * sign,
            0,
            2 * Math.PI,
          )
        else {
          ctx.moveTo(0.28 * sign, -0.72)
          ctx.lineTo(0.81 * sign, -1.21)
          ctx.lineTo(0.87 * sign, -0.32)
        }
        ctx.fillStyle = '#70ccce'
        ctx.fill()
      }
    }
    const gradient = ctx.createRadialGradient(-0.42, -0.55, 0.01, 0, 0, 1)
    gradient.addColorStop(0, '#fff')
    gradient.addColorStop(0.19, '#9ee3f8ca')
    gradient.addColorStop(0.67, '#1b315ee0')
    gradient.addColorStop(0.96, '#4ddccdce')
    gradient.addColorStop(1, '#fff')
    circle(0, 0, 1, gradient, '#fbefba')
    if (face.visible) {
      ctx.lineWidth = 0.032
      for (const sign of [-1, 1]) {
        ctx.beginPath()
        ctx.arc(sign * 0.29, -0.09, 0.12, 0, Math.PI)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(sign * 0.074, 0.07, 0.074, 0, Math.PI)
        ctx.stroke()
      }
    }
    if (toy.kind === 'knead') {
      for (const k of toy.knots.knots)
        if (k.left) {
          const r = 0.1 + 0.15 * k.left
          circle(k.x / 0.84, -k.y / 0.84, r, '#ff6a4a99', '#ffd0a8', 0.02)
        }
      return
    }
    // Follow the same tilted ring that touch input is tested against.
    halo.updateMatrix()
    const spot = halo.position.clone()
    ctx.beginPath()
    for (let i = 0; i <= 60; i++) {
      const a = (i * Math.PI) / 30
      spot
        .set(1.22 * Math.sin(a), 1.22 * Math.cos(a), 0)
        .applyMatrix4(halo.matrix)
      ctx.lineTo(spot.x / 0.84, -spot.y / 0.84)
    }
    const { color = '#ffdc94', orbits = [] } = halo.userData
    ctx.lineWidth = 0.018
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.lineWidth = 0.01
    for (const orbit of orbits) {
      const size = orbit.geometry.parameters.radius
      orbit.updateMatrix()
      ctx.beginPath()
      for (let i = 0; i <= 60; i++) {
        const a = (i * Math.PI) / 30
        spot.set(size * Math.sin(a), size * Math.cos(a), 0)
        spot.applyMatrix4(orbit.matrix)
        ctx.lineTo(spot.x / 0.84, -spot.y / 0.84)
      }
      ctx.stroke()
    }
    for (const [j, seat] of seats.entries()) {
      spot.copy(seat).applyMatrix4(halo.matrix)
      const on = lit.has(j)
      if (on) circle(spot.x / 0.84, -spot.y / 0.84, 0.15, '#ffc65c66')
      if (j === target)
        circle(spot.x / 0.84, -spot.y / 0.84, 0.17, null, '#fff1c4', 0.025)
      circle(
        spot.x / 0.84,
        -spot.y / 0.84,
        on ? 0.085 : 0.058,
        on ? '#fffbe0' : '#d9a352',
        '#6b4522',
      )
    }
  }
  function draw(
    camera,
    orb,
    halo,
    seats,
    lit,
    target,
    toy,
    snack,
    face,
    pond,
    pad,
    t,
    pulse,
    slab,
    paw,
    rain,
    ink,
    paper,
    switches,
    gel,
  ) {
    const ratio = Math.min(devicePixelRatio, 1.4)
    const w = Math.round(innerWidth * ratio),
      h = Math.round(innerHeight * ratio)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const obj = paw?.group.visible
      ? paw.group
      : slab?.group.visible
        ? slab.group
        : pad?.group.visible
          ? pad.group
          : pond?.group.visible
            ? pond.group
            : orb
    const unit =
      h / (2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360))
    const scale = obj.scale.x * unit
    ctx.clearRect(0, 0, w, h)
    if (gel?.group.visible) return gel.light(ctx, unit, w, h)
    if (switches?.group.visible) return switches.light(ctx, unit, w, h)
    if (paper?.group.visible) return paper.light(ctx, unit, w, h)
    if (ink?.mesh.visible) {
      const d = ink.mesh.scale.x * unit
      return ctx.drawImage(ink.sheet, (w - d) / 2, h * 0.33 - d / 2, d, d)
    }
    if (rain?.group.visible) return rain.light(ctx, w, h)
    if (toy.kind === 'dust') return toy.dust.light(ctx, w, h)
    ctx.save()
    ctx.translate(w / 2, h / 2 - unit * obj.position.y)
    ctx.scale(scale, scale)
    if (obj === orb) drawOrb(face, halo, seats, lit, target, toy, snack)
    else if (obj === pad?.group) drawPad(pad)
    else if (obj === paw?.group) paw.lite(ctx)
    else if (obj === slab?.group) slab.lite(ctx)
    else drawPond(pond)
    ctx.restore()
  }
  return { draw, remove: () => canvas.remove() }
}
