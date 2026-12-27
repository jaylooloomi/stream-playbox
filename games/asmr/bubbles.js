import * as T from 'three'

export function isPop(s) {
  return s.name === '泡泡玩具' || s.name === '氣泡紙'
}

// Hexagonal packing leaves a small raised lip between the silicone domes.
export const cells = []
for (let row = -2; row <= 2; row++) {
  const count = 5 - Math.abs(row)
  for (let j = 0; j < count; j++)
    cells.push({ x: (j - (count - 1) / 2) * 0.398, y: row * 0.345, row })
}

export class Presses {
  constructor() {
    this.round = 0
    this.reset()
  }
  reset() {
    this.pressed = new Set()
    this.points = new Map()
    this.strokes = 0
    this.chains = new Map()
    this.longest = 0
  }
  release(id) {
    this.points.delete(id)
    this.chains.delete(id)
  }
  sweep(id, x, y) {
    const from = this.points.get(id) || { x, y }
    this.points.set(id, { x, y })
    const dx = x - from.x,
      dy = y - from.y
    const len = dx * dx + dy * dy
    const hits = []
    for (const [index, c] of cells.entries()) {
      if (this.pressed.has(index)) continue
      const t = len
        ? Math.min(
            1,
            Math.max(0, ((c.x - from.x) * dx + (c.y - from.y) * dy) / len),
          )
        : 0
      if (Math.hypot(c.x - from.x - t * dx, c.y - from.y - t * dy) < 0.189) {
        this.pressed.add(index)
        hits.push({ index, t, ...c })
      }
    }
    if (hits.length) {
      if (!this.chains.has(id)) this.strokes++
      const chain = (this.chains.get(id) || 0) + hits.length
      this.chains.set(id, chain)
      this.longest = Math.max(this.longest, chain)
    }
    return hits.sort((a, b) => a.t - b.t)
  }
}

export function createBubbles(scene) {
  const group = new T.Group()
  group.position.y = 0.76
  scene.add(group)
  const boards = [new Presses(), new Presses()]
  let board = boards[0]
  const rim = new T.MeshStandardMaterial({
    color: 0xffcf89,
    metalness: 0.63,
    roughness: 0.24,
  })
  const base = new T.MeshStandardMaterial({ color: 0x2a244b, roughness: 0.33 })
  const ring = new T.Mesh(new T.TorusGeometry(1.035, 0.049, 16, 100), base)
  group.add(ring)
  for (const r of [1.002, 1.065]) {
    const trim = new T.Mesh(new T.TorusGeometry(r, 0.011, 8, 100), rim)
    trim.position.z = 0.04
    group.add(trim)
  }
  const disk = new T.Mesh(new T.CylinderGeometry(1.02, 1.02, 0.08, 96), base)
  disk.rotation.x = Math.PI / 2
  disk.position.z = -0.21
  group.add(disk)
  const palette = [0xff8095, 0xffb85e, 0xffe482, 0x74e9ce, 0x799cff]
  const shellGeo = new T.SphereGeometry(
    0.171,
    32,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  ).rotateX(Math.PI / 2)
  const lip = new T.TorusGeometry(0.181, 0.017, 10, 48)
  const finish = new T.MeshPhysicalMaterial({
    roughness: 0.37,
    clearcoat: 0.53,
    clearcoatRoughness: 0.25,
  })
  const collars = new T.InstancedMesh(lip, finish, cells.length)
  const shells = new T.InstancedMesh(shellGeo, finish.clone(), cells.length)
  shells.material.side = T.DoubleSide
  shells.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(shells, collars)
  const transform = new T.Matrix4(),
    shade = new T.Color()
  const domes = cells.map(({ x, y, row }, i) => {
    collars.setMatrixAt(i, transform.makeTranslation(x, y, 0))
    return { color: new T.Color(), x, y, z: 1, v: 0, row }
  })
  const ray = new T.Raycaster(),
    plane = new T.Plane(),
    pt = new T.Vector3()
  let flipAt = null,
    kind = 0,
    last = 0
  function colorize() {
    shells.material.clearcoat = kind ? 1 : 0.52
    domes.forEach((d, i) => {
      d.color.set(palette[(d.row + 2 + board.round) % 5])
      if (kind) d.color.lerp(new T.Color(0xb5eaff), 0.65)
      collars.setColorAt(i, d.color)
    })
    collars.instanceColor.needsUpdate = true
  }
  function restore() {
    board.reset()
    syncDomes()
  }
  function syncDomes() {
    for (const [i, d] of domes.entries()) {
      d.z = board.pressed.has(i) ? -0.73 : 1
      d.v = 0
    }
    colorize()
  }
  function reset(s, quiz = false) {
    kind = Number(s.name === '氣泡紙')
    board = quiz ? new Presses() : boards[kind]
    board.points.clear()
    board.chains.clear()
    if (board.pressed.size === cells.length) {
      board.round++
      board.reset()
    }
    flipAt = null
    group.rotation.y = 0
    syncDomes()
  }
  function restart() {
    flipAt = null
    group.rotation.y = 0
    restore()
  }
  function nextInRow(n, whole = false) {
    const cell = cells.find((c, i) => c.row === 3 - n && !board.pressed.has(i))
    if (!cell || flipAt !== null) return []
    const hits = board.sweep('key', cell.x, cell.y)
    if (whole) hits.push(...board.sweep('key', 1, cell.y))
    board.release('key')
    return activate(hits)
  }
  function press(camera, id, x, y) {
    if (flipAt !== null) return []
    group.updateMatrixWorld()
    plane.set(new T.Vector3(0, 0, 1), 0).applyMatrix4(group.matrixWorld)
    ray.setFromCamera({ x, y: 2 * y - 1 }, camera)
    if (!ray.ray.intersectPlane(plane, pt)) return []
    group.worldToLocal(pt)
    return activate(board.sweep(id, pt.x, pt.y))
  }
  function activate(hits) {
    for (const h of hits) domes[h.index].v = -16
    if (board.pressed.size === cells.length) flipAt = performance.now() + 420
    return hits
  }
  function draw(now, aspect, reduced) {
    const compact = innerHeight < 620 && innerHeight > 480
    group.position.y = compact ? 0.92 : 0.76
    group.scale.setScalar(Math.min(compact ? 0.97 : 1.16, aspect * 2.08))
    if (flipAt !== null && now >= flipAt) {
      const u = reduced ? 1 : Math.min(1, (now - flipAt) / 630)
      group.rotation.y = Math.PI * (1 - Math.cos(Math.PI * u)) * 0.5
      if (u >= 0.5) group.rotation.y -= Math.PI
      if (u >= 0.5 && board.pressed.size) {
        board.round++
        restore()
      }
      if (u >= 1) {
        group.rotation.y = 0
        flipAt = null
      }
    }
    const dt = Math.min(0.075, (now - last) / 1000)
    last = now
    for (const [i, d] of domes.entries()) {
      const target = board.pressed.has(i) ? -0.73 : 1
      for (let left = dt; left > 0; left -= 0.008) {
        const step = Math.min(0.008, left)
        d.v += ((target - d.z) * 710 - d.v * 31) * step
        d.z += d.v * step
      }
      if (reduced) d.z = target
      // Flip both axes for a half turn around X without mirroring the normals.
      const sign = d.z < 0 ? -1 : 1
      transform
        .makeScale(1, sign, sign * Math.max(0.006, Math.abs(d.z)) * 0.8)
        .setPosition(d.x, d.y, 0)
      shells.setMatrixAt(i, transform)
      shells.setColorAt(
        i,
        shade.copy(d.color).multiplyScalar(d.z < 0 ? 0.34 : 1),
      )
    }
    shells.instanceMatrix.needsUpdate = true
    shells.instanceColor.needsUpdate = true
  }
  return {
    group,
    progress: () => ({
      count: board.pressed.size,
      total: cells.length,
      strokes: board.strokes,
      longest: board.longest,
    }),
    domes,
    reset,
    restart,
    press,
    draw,
    nextInRow,
    release: (id) => board.release(id),
  }
}
