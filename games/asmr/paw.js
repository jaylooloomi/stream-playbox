import * as T from 'three'

export const isPaw = (s) => s.name === '捏肉球'
const toes = [
  [-0.73, 0.24, 0.19, 0.245, 0.45],
  [-0.28, 0.62, 0.205, 0.26, 0.18],
  [0.28, 0.62, 0.205, 0.26, -0.18],
  [0.73, 0.24, 0.19, 0.245, -0.45],
  [0, -0.29, 0.48, 0.38, 0],
]
export function createPaw(scene) {
  const group = new T.Group()
  scene.add(group)
  group.position.y = 0.63
  const sphere = new T.SphereGeometry(1, 40, 28)
  // Broader lobes near the wrist and a central crease between them.
  const palm = sphere.clone()
  const vertices = palm.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i)
    const crease = Math.exp(-x * x * 10) * Math.max(0, -y)
    vertices.setXYZ(
      i,
      x * (1 - 0.29 * y),
      y + 0.31 * crease,
      vertices.getZ(i) * (1 - 0.19 * crease),
    )
  }
  palm.computeVertexNormals()
  const cream = new T.MeshStandardMaterial({ color: 0xffd6ad, roughness: 1 })
  const fluff = []
  function fur(x, y, w, h, z, angle) {
    const base = new T.Mesh(sphere, cream)
    base.scale.set(w, h, 0.24)
    base.position.set(x, y, z)
    base.rotation.z = angle
    group.add(base)
    base.updateMatrix()
    // Taper each tuft and comb it outward from the centre of its toe.
    for (let i = 0; i < w * h * 9300; i++) {
      const a = Math.random() * Math.PI * 2,
        r = Math.sqrt(Math.random()),
        c = Math.cos(a),
        s = Math.sin(a)
      const p = new T.Vector3(c * r, s * r, Math.sqrt(1 - r * r)).applyMatrix4(
        base.matrix,
      )
      const l = 0.012 + 0.044 * Math.random()
      fluff.push(
        p.x - s * 0.005,
        p.y + c * 0.005,
        p.z,
        p.x + s * 0.005,
        p.y - c * 0.005,
        p.z,
        p.x + c * l,
        p.y + s * l - 0.018,
        p.z + 0.03,
      )
    }
  }
  fur(0, -0.25, 0.88, 0.745, -0.2, 0)
  const pads = toes.map(([x, y, w, h, a], i) => {
    if (i < 4) fur(x, y, w + 0.134, h + 0.137, -0.16, a)
    const mesh = new T.Mesh(
      i === 4 ? palm : sphere.clone(),
      new T.MeshStandardMaterial({ color: 0xff859b, roughness: 0.39 }),
    )
    mesh.rotation.z = a
    group.add(mesh)
    const pos = mesh.geometry.attributes.position
    mesh.material.vertexColors = true
    mesh.geometry.setAttribute(
      'color',
      new T.BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3),
    )
    return {
      mesh,
      x,
      y,
      w,
      h,
      a,
      d: 0,
      v: 0,
      rest: pos.array.slice(),
      contacts: [],
      dirty: false,
    }
  })
  const coat = new T.BufferGeometry()
  coat.setAttribute('position', new T.Float32BufferAttribute(fluff, 3))
  coat.computeVertexNormals()
  group.add(
    new T.Mesh(
      coat,
      new T.MeshStandardMaterial({ color: 0xe7bc9a, side: T.DoubleSide }),
    ),
  )
  const held = new Map()
  let last = 0
  function press(camera, id, x, y, pressure = 0.5) {
    const unit = camera.position.z * Math.tan((camera.fov * Math.PI) / 360)
    const u = (x * camera.aspect * unit) / group.scale.x
    const v = ((2 * y - 1) * unit - group.position.y) / group.scale.x
    const n = pads.findIndex((p) => {
      const dx = u - p.x,
        dy = v - p.y,
        c = Math.cos(p.a),
        s = Math.sin(p.a)
      return (
        ((dx * c + dy * s) / (p.w + 0.075)) ** 2 +
          ((dy * c - dx * s) / (p.h + 0.075)) ** 2 <=
        1
      )
    })
    if (n < 0) {
      held.delete(id)
      return null
    }
    const pad = pads[n],
      dx = u - pad.x,
      dy = v - pad.y
    const c = Math.cos(pad.a),
      s = Math.sin(pad.a)
    const a = (dx * c + dy * s) / pad.w,
      b = (dy * c - dx * s) / pad.h
    const radius = Math.max(1, Math.hypot(a, b) / 0.78)
    const previous = held.get(id)
    held.set(id, {
      pad,
      pan: Math.max(-0.9, Math.min(0.9, u)),
      x: a / radius,
      y: b / radius,
      force: 0.6 + 0.8 * (pressure || 0.5),
    })
    if (previous?.pad === pad) return null
    pads[n].v = 9
    return pads[n]
  }
  // Relax the local fingertip dents independently of the whole pad's spring.
  function indent(p, dt, reduced) {
    if (!p.contacts.length && !p.dirty) return
    const pos = p.mesh.geometry.attributes.position
    const colors = p.mesh.geometry.attributes.color
    let changed = false
    const blend = reduced ? 1 : 1 - Math.exp(-dt * 29)
    p.dirty = false
    for (let i = 0; i < pos.count; i++) {
      const z = p.rest[i * 3 + 2]
      if (z <= 0) continue
      const x = pos.getX(i),
        y = pos.getY(i)
      let depth = 0
      for (const contact of p.contacts) {
        const r2 = (x - contact.x) ** 2 + (y - contact.y) ** 2
        depth += contact.force * Math.exp(-r2 * 7)
      }
      const target = z * (1 - Math.min(0.8, 0.64 * depth))
      const current = pos.getZ(i)
      const relaxed =
        Math.abs(target - current) < 0.0001
          ? target
          : current + (target - current) * blend
      const next = Math.abs(relaxed - z) < 0.0001 ? z : Math.fround(relaxed)
      if (current === next) {
        if (current !== z) p.dirty = true
        continue
      }
      changed = true
      const shade = 1 - 0.45 * Math.max(0, z - next)
      colors.setXYZ(i, shade, shade, shade)
      pos.setZ(i, next)
      if (next !== z) p.dirty = true
    }
    if (!changed) return
    colors.needsUpdate = true
    pos.needsUpdate = true
    p.mesh.geometry.computeVertexNormals()
  }
  function draw(now, aspect, reduced) {
    group.scale.setScalar(Math.min(1.12, aspect * 1.86))
    const dt = Math.min(0.065, (now - last) * 0.001)
    last = now
    for (const p of pads) p.contacts.length = 0
    for (const contact of held.values()) contact.pad.contacts.push(contact)
    pads.forEach((p) => {
      const target = p.contacts.length ? 1 : 0
      indent(p, dt, reduced)
      for (let j = 0; j < 8; j++) {
        p.v += (((target - p.d) * 390 - p.v * 21) * dt) / 8
        p.d += (p.v * dt) / 8
      }
      if (reduced) {
        p.d = target
        p.v = 0
      }
      const { mesh, x, y, w, h, d } = p
      mesh.position.set(x, y, 0.14 - 0.056 * d)
      mesh.scale.set(w * (1 + 0.18 * d), h * (1 + 0.1 * d), 0.166 - 0.065 * d)
      mesh.material.color.setRGB(1, 0.22 - 0.135 * d, 0.33 - 0.12 * d)
    })
  }
  function lite(ctx) {
    function oval(x, y, w, h, a, color) {
      ctx.beginPath()
      ctx.ellipse(x, -y, w, h, -a, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }
    oval(0, -0.25, 0.91, 0.78, 0, '#f9d4ac')
    for (const p of pads.slice(0, 4))
      oval(p.x, p.y, p.w + 0.16, p.h + 0.16, p.a, '#ffe7c7')
    for (const { x, y, mesh, a, d, contacts } of pads) {
      const fill = ctx.createRadialGradient(
        x - 0.07,
        -y - 0.08,
        0,
        x,
        -y,
        mesh.scale.y,
      )
      fill.addColorStop(0, '#fff4ed')
      fill.addColorStop(0.35, d > 0.5 ? '#fa7692' : '#ffafbc')
      fill.addColorStop(1, '#c54f73')
      oval(x, y, mesh.scale.x, mesh.scale.y, a, fill)
      if (!contacts.length) continue
      ctx.save()
      ctx.clip()
      ctx.translate(x, -y)
      ctx.rotate(-a)
      ctx.scale(mesh.scale.x, mesh.scale.y)
      for (const point of contacts) {
        const shade = ctx.createRadialGradient(
          point.x,
          -point.y,
          0,
          point.x,
          -point.y,
          0.58,
        )
        shade.addColorStop(0, '#922145')
        shade.addColorStop(0.65, '#ffafba77')
        shade.addColorStop(1, '#ffb1bf00')
        ctx.globalAlpha = 0.48 * point.force
        ctx.fillStyle = shade
        ctx.fillRect(-1, -1, 2, 2)
      }
      ctx.restore()
    }
  }
  return {
    group,
    draw,
    press,
    lite,
    contact: (id) => held.get(id),
    release: (id) => held.delete(id),
    clear: () => held.clear(),
  }
}
