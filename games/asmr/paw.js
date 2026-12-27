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
      i === 4 ? palm : sphere,
      new T.MeshStandardMaterial({ color: 0xff859b, roughness: 0.39 }),
    )
    mesh.rotation.z = a
    group.add(mesh)
    return { mesh, x, y, w, h, a, d: 0, v: 0 }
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
  function press(camera, id, x, y) {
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
    if (held.get(id) === n) return null
    held.set(id, n)
    pads[n].v = 9
    return pads[n]
  }
  function draw(now, aspect, reduced) {
    group.scale.setScalar(Math.min(1.12, aspect * 1.86))
    const dt = Math.min(0.065, (now - last) * 0.001)
    last = now
    const down = new Set(held.values())
    pads.forEach((p, i) => {
      const target = down.has(i) ? 1 : 0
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
      mesh.scale.set(w * (1 + 0.18 * d), h * (1 + 0.1 * d), 0.166 - 0.104 * d)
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
    for (const { x, y, mesh, a, d } of pads) {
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
    }
  }
  return {
    group,
    draw,
    press,
    lite,
    release: (id) => held.delete(id),
    clear: () => held.clear(),
  }
}
