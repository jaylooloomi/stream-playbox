import * as T from 'three'

const pi = Math.PI
const clamp = (n) => Math.max(0, Math.min(1, n))
const ease = (n) => n * n * (3 - 2 * n)

// A small field journal. Adjacent leaves keep their illustrations on reverse turns.
function leaf() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 320
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const c = canvas.getContext('2d')
  function paint(index, side) {
    const gradient = c.createLinearGradient(0, 0, 256, 0)
    gradient.addColorStop(0, side === 1 ? '#a87848' : '#ffeac1')
    gradient.addColorStop(0.5, '#fff2cc')
    gradient.addColorStop(1, side === 1 ? '#ffeac1' : '#a87848')
    c.fillStyle = gradient
    c.fillRect(0, 0, 256, 320)
    c.strokeStyle = '#b58952'
    c.lineWidth = 2
    c.strokeRect(13, 13, 230, 294)
    c.strokeRect(19, 19, 218, 282)
    c.fillStyle = '#653636'
    c.textAlign = 'center'
    c.font = '22px Georgia'
    c.fillText(String(index), 128, 285)
    c.save()
    c.translate(128, 143)
    const petals = 5 + (index % 6)
    c.strokeStyle = 'hsl(' + ((index * 49 + 125) % 360) + ',48%,32%)'
    c.fillStyle = 'hsla(' + ((index * 49 + 125) % 360) + ',60%,50%,.22)'
    for (let i = 0; i < petals; i++) {
      c.rotate((2 * pi) / petals)
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(-54, -42, -8, -68, 0, -94)
      c.bezierCurveTo(8, -68, 54, -42, 0, 0)
      c.fill()
      c.stroke()
    }
    c.restore()
    map.needsUpdate = true
  }
  return { map, paint }
}

export function createPaper(scene) {
  const group = new T.Group()
  scene.add(group)
  const book = new T.Group(),
    tear = new T.Group(),
    tape = new T.Group()
  group.add(book, tear, tape)
  const material = (color, map = null) =>
    new T.MeshStandardMaterial({
      color,
      map,
      side: T.DoubleSide,
      roughness: 0.72,
    })
  function add(parent, geometry, mat) {
    const mesh = new T.Mesh(geometry, mat)
    parent.add(mesh)
    return mesh
  }
  function surface(parent, w, h, mat) {
    const geometry = new T.PlaneGeometry(1, 1, w, h)
    const mesh = add(parent, geometry, mat)
    mesh.frustumCulled = false
    const pos = geometry.attributes.position
    const update = (fn) => {
      for (let j = 0; j <= h; j++)
        for (let i = 0; i <= w; i++) {
          const k = j * (w + 1) + i
          fn(pos, k, i / w, j / h, j)
        }
      pos.needsUpdate = true
      geometry.computeVertexNormals()
    }
    update.mesh = mesh
    return update
  }
  const pages = [leaf(), leaf(), leaf()]
  const cover = add(
    book,
    new T.BoxGeometry(2.23, 1.45, 0.09),
    material(0x115456),
  )
  cover.position.z = -0.14
  const stack = add(
    book,
    new T.BoxGeometry(2.14, 1.36, 0.09),
    material(0xc59b57),
  )
  stack.position.z = -0.055
  const leaves = pages.map((p) =>
    surface(book, 24, 10, material(0xffffff, p.map)),
  )
  book.rotation.x = -0.23
  const halves = [-1, 1].map((side) =>
    surface(tear, 10, 52, material(side < 0 ? 0xffe1a5 : 0xffedc8)),
  )
  const seam = new Float32Array(53)
  const ring = new T.Shape()
  ring.absarc(0, 0, 0.46, 0, 2 * pi, false)
  const hole = new T.Path()
  hole.absarc(0, 0, 0.285, 0, 2 * pi, true)
  ring.holes.push(hole)
  const spool = add(
    tape,
    new T.ExtrudeGeometry(ring, {
      depth: 0.32,
      bevelSegments: 3,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      curveSegments: 48,
    }),
    material(0xe9a338),
  )
  spool.geometry.center()
  const strip = surface(tape, 44, 3, material(0xffce60))
  tape.rotation.x = 0.44
  const core = add(
    tape,
    new T.TorusGeometry(0.282, 0.024, 10, 64),
    material(0xffedc0),
  )
  core.position.z = 0.17
  let mode,
    owner,
    origin,
    startTime,
    sign = 1,
    travel = 0,
    turn = 0,
    committed = false,
    index = 20,
    changed = true
  // A committed turn belongs to the journal even if another gesture interrupts the animation.
  function finishTurn() {
    if (committed && startTime !== undefined)
      index = (index - 2 * sign + 100) % 100
    startTime = undefined
  }
  function show(next) {
    group.visible = !!next
    if (mode === next) return
    finishTurn()
    if (mode?.once && !next?.once) {
      for (const page of pages) page.map.dispose()
    }
    mode = next
    owner = undefined
    travel = turn = 0
    committed = false
    changed = true
    book.visible = !!mode?.once
    tear.visible = !!mode?.vertical
    tape.visible = !!mode && !book.visible && !tear.visible
  }
  function gesture(id, position, span, down, done) {
    if (!mode) return
    if (down) {
      if (owner !== undefined && owner !== id) return
      finishTurn()
      owner = id
      origin = position
      travel = 0
      committed = false
      for (let i = 0; i < seam.length; i++)
        seam[i] = 0.04 * (Math.random() - 0.5) + 0.025 * Math.sin(i * 0.65)
    }
    if (owner !== id || committed) return
    const distance = (position - origin) / span
    if (
      mode.vertical &&
      travel > 0 &&
      (Math.sign(distance) !== sign ||
        clamp(Math.abs(distance) / 0.56) <= travel)
    )
      return
    sign = distance < 0 ? -1 : 1
    travel = mode.vertical
      ? Math.max(travel, clamp(Math.abs(distance) / 0.56))
      : clamp(Math.abs(distance) / (mode.once ? 0.36 : 0.62))
    if (done) {
      committed = true
      turn = travel
      startTime = performance.now()
    }
    changed = true
    return true
  }
  function release(id) {
    if (owner !== id) return
    owner = undefined
    if (!committed) {
      turn = travel
      startTime = performance.now()
    }
  }
  let lastIndex
  function draw(now, aspect, reduced) {
    group.scale.setScalar(Math.min(0.89, aspect * 1.88))
    group.position.y = 0.23
    if (startTime !== undefined) {
      const t = reduced ? 1 : clamp((now - startTime) / (committed ? 380 : 300))
      travel = turn + ((committed ? 1 : 0) - turn) * ease(t)
      changed = true
      if (t === 1) {
        finishTurn()
        travel = 0
        if (owner === undefined) committed = false
      }
    }
    if (!changed) return
    changed = false
    if (book.visible) {
      leaves[2].mesh.visible = travel > 0
      if (lastIndex !== index) {
        pages[0].paint(index, -1)
        pages[1].paint(index + 1, 1)
        lastIndex = index
      }
      for (let i = 0; i < 3; i++) {
        const side = i === 2 ? -sign : i === 0 ? -1 : 1
        const u = i === 2 ? travel : 0
        leaves[i]((pos, k, x, y) => {
          const r = side === 1 ? x : 1 - x
          const angle = pi * u + 0.44 * Math.sin(pi * u) * (r - 0.65 + 0.25 * y)
          pos.setXYZ(
            k,
            side * 1.06 * r * Math.cos(angle),
            (0.5 - y) * 1.33,
            0.065 * Math.sin(pi * r) +
              r * Math.sin(angle) +
              (i === 2 ? 0.012 : 0),
          )
        })
      }
    } else if (tear.visible) {
      halves.forEach((update, i) =>
        update((pos, k, x, y, j) => {
          const side = i ? 1 : -1
          const d = sign > 0 ? y : 1 - y
          const open = Math.max(0, travel * 1.18 - d)
          const bend = (1 - x) * open
          pos.setXYZ(
            k,
            side * (0.86 * x + 0.43 * bend) + seam[j] * (1 - x),
            (0.5 - y) * 1.32 + sign * 0.17 * bend * bend,
            0.34 * bend * bend + 0.035 * Math.sin(x * pi),
          )
        }),
      )
    } else if (tape.visible) {
      const length = 0.65 + 1.15 * travel
      spool.position.x = core.position.x = -sign * length * 0.45
      spool.rotation.z = -sign * travel * 2.5
      strip((pos, k, x, y) =>
        pos.setXYZ(
          k,
          spool.position.x + sign * length * x,
          0.46 - (0.75 - 0.57 * travel) * ease(x) + 0.07 * Math.sin(2 * pi * x),
          (0.5 - y) * 0.32,
        ),
      )
    }
    if (book.visible && travel > 0) {
      const n = sign < 0 ? index + 1 : index
      if (pages[2].number !== n) {
        pages[2].paint(n, -sign)
        pages[2].number = n
      }
    }
  }
  function light(c, unit, w, h) {
    c.save()
    c.translate(w / 2, h / 2 - group.position.y * unit)
    const scale = unit * group.scale.x
    c.scale(scale, scale)
    if (book.visible) {
      c.fillStyle = '#13545a'
      c.fillRect(-1.12, -0.72, 2.24, 1.44)
      for (let i = 0; i < 2; i++)
        c.drawImage(pages[i].map.image, i - 1, -0.65, 1, 1.3)
      if (travel > 0) {
        c.scale(-sign * Math.cos(pi * travel), 1)
        c.drawImage(pages[2].map.image, 0, -0.65, 1, 1.3)
      }
    } else if (tear.visible) {
      halves.forEach((half, i) => {
        const pos = half.mesh.geometry.attributes.position
        c.fillStyle = i ? '#ffedc8' : '#ffe1a5'
        c.beginPath()
        for (let j = 0; j <= 52; j++)
          c.lineTo(pos.getX(j * 11), -pos.getY(j * 11))
        c.lineTo(i ? 0.86 : -0.86, 0.66)
        c.lineTo(i ? 0.86 : -0.86, -0.66)
        c.fill()
      })
    } else {
      const pos = strip.mesh.geometry.attributes.position
      c.strokeStyle = '#ffce60'
      c.lineWidth = 0.14
      c.beginPath()
      for (let i = 0; i <= 44; i++) c.lineTo(pos.getX(i), -pos.getY(i))
      c.stroke()
      c.beginPath()
      c.arc(spool.position.x, 0, 0.38, 0, 2 * pi)
      c.strokeStyle = '#e9a338'
      c.lineWidth = 0.2
      c.stroke()
    }
    c.restore()
  }
  return { group, show, gesture, release, draw, light }
}
