import * as T from 'three'

export const isSand = (s) => materials.includes(s.name)
const N = 128
const height = 0.33
const colors = [
  [0xffc18d, 0xf98499, 0xca78ed, 0x6d69d6, 0x6ddfce],
  [0xf2ffff, 0x9ce8e1, 0x63b6da, 0x8c94db, 0xd0aeec],
  [0xf9e8ff, 0xe2aafa, 0xff91b2, 0xffc091, 0xffdd88],
  [0xffb88f, 0xe77e6c, 0xfea255, 0xe77235, 0x95434e],
]
const materials = ['動力沙', '切肥皂', '壓粉筆', '黏土']

// Heights decrease only within the swept capsule. A second pass can carve deeper.
export function readTray(code) {
  if (!/^v1-[0-9a-f]{8}$/.test(code)) return undefined
  return parseInt(code.slice(3), 16)
}

export class Slab {
  constructor(kind = 0, seed) {
    this.base = new Float32Array(N * N)
    this.z = new Float32Array(N * N)
    this.strokes = new Map()
    this.reset(kind, seed)
  }
  reset(kind, seed = Math.floor(Math.random() * 2 ** 32)) {
    this.seed = seed
    // Keep v1 tray generation independent of particle and playback randomness.
    let state = seed
    function draw() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 2 ** 32
    }
    this.kind = kind
    this.cuts = 0
    this.strokes.clear()
    const columns = [-0.68, -0.34, 0, 0.34, 0.68]
    while (columns.length > 3)
      columns.splice(Math.floor(draw() * columns.length), 1)
    this.stars = columns.map((x) => ({
      x: x + (draw() - 0.5) * 0.038,
      y: draw() * 1.18 - 0.59,
      found: false,
    }))
    for (let i = 0; i < N * N; i++) {
      const x = ((i % N) / (N - 1)) * 2 - 1,
        y = (Math.floor(i / N) / (N - 1)) * 2 - 1
      const d = Math.hypot(
        Math.max(0, Math.abs(x) - 0.77),
        Math.max(0, Math.abs(y) - 0.67),
      )
      const rough = [0.009, 0.0007, 0.004, 0.001][kind]
      this.base[i] =
        Math.max(0, Math.min(1, (0.215 - d) * 21)) *
        (height + rough * (draw() - 0.5) + 0.006 * Math.sin(x * 9 + y * 4))
    }
    this.z.set(this.base)
    this.volume = this.base.reduce((sum, z) => sum + z, 0)
    this.excavated = 0
  }
  progress() {
    const count = this.stars.filter((star) => star.found).length
    const retained = Math.floor(100 * (1 - this.excavated / this.volume))
    // Clay's shallower tool leaves more material for the same path.
    const target = this.kind === 3 ? 95 : 90
    return {
      code: 'v1-' + this.seed.toString(16).padStart(8, '0'),
      count,
      cuts: this.cuts,
      retained,
      target,
      precise: count === 3 && this.cuts === 1 && retained >= target,
    }
  }
  release(id) {
    this.strokes.delete(id)
  }
  cut(id, x, y) {
    const { kind, z } = this
    const prior = this.strokes.get(id)
    if (prior && Math.hypot(prior.x - x, prior.y - y) < 0.012) return 0
    const start = prior || { x, y }
    const dx = x - start.x,
      dy = y - start.y
    const r = [0.096, 0.062, 0.157, 0.13][kind]
    const length = dx * dx + dy * dy
    const imin = Math.max(
      0,
      Math.floor(((Math.min(x, start.x) + 1 - r) * (N - 1)) / 2),
    )
    const imax = Math.min(
      N - 1,
      Math.ceil(((Math.max(x, start.x) + 1 + r) * (N - 1)) / 2),
    )
    const jmin = Math.max(
      0,
      Math.floor(((Math.min(y, start.y) + 1 - r) * (N - 1)) / 2),
    )
    const jmax = Math.min(
      N - 1,
      Math.ceil(((Math.max(y, start.y) + 1 + r) * (N - 1)) / 2),
    )
    const before = prior?.before || z.slice()
    const stroke = { x, y, before, counted: prior?.counted }
    this.strokes.set(id, stroke)
    let removed = 0
    for (let j = jmin; j <= jmax; j++)
      for (let i = imin; i <= imax; i++) {
        const u = (i / (N - 1)) * 2 - 1 - start.x,
          v = (j / (N - 1)) * 2 - 1 - start.y
        const t = length
          ? Math.min(1, Math.max(0, (u * dx + v * dy) / length))
          : 0
        const dist = Math.hypot(u - t * dx, v - t * dy) / r
        if (dist >= 1) continue
        const k = i + j * N
        const weight =
          kind === 3
            ? 1 - dist * dist
            : Math.min(1, (1 - dist) * (kind === 1 ? 5 : 2))
        // Match the Float32 height field so retracing cannot trigger phantom cuts.
        const next = Math.fround(
          Math.max(0.006, before[k] - weight * [0.19, 0.35, 0.14, 0.085][kind]),
        )
        if (next < z[k]) {
          removed += z[k] - next
          z[k] = next
        }
      }
    if (removed > 0 && this.stars.some((star) => !star.found)) {
      this.excavated += removed
      if (!stroke.counted) {
        this.cuts++
        stroke.counted = true
      }
    }
    for (const star of this.stars) {
      const offset =
        Math.round(((star.y + 1) * (N - 1)) / 2) * N +
        Math.round(((star.x + 1) * (N - 1)) / 2)
      if (z[offset] < this.base[offset] - 0.072) star.found = true
    }
    return removed
  }
}

export function createSlab(scene) {
  const group = new T.Group()
  group.rotation.x = -0.59
  group.position.y = 0.69
  scene.add(group)
  // Share the mesh, but keep each material’s heights and treasure positions.
  const trays = []
  let sim = new Slab()
  const geo = new T.PlaneGeometry(2, 2, N - 1, N - 1)
  const pos = geo.attributes.position
  const palette = colors.map((row) => row.map((c) => new T.Color(c)))
  const mat = new T.ShaderMaterial({
    uniforms: { palette: { value: palette[0] }, rough: { value: 0.24 } },
    vertexShader: `varying vec3 norm;varying vec3 local;
 void main(){
 local=position;norm=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `uniform vec3 palette[5];uniform float rough;varying vec3 norm;varying vec3 local;
 void main(){
 if(local.z<.002)discard;
 vec3 n=normalize(norm);
 float light=.47+.6*max(dot(n,normalize(vec3(-.53,.66,.71))),0.);
 float grain=fract(sin(dot(floor(local.xy*460.),vec2(12.9898,78.233)))*43758.5453);
 float depth=(.348-local.z+.009*sin(local.x*7.+local.y*3.))*14.3;
 int i=int(clamp(floor(depth),0.,4.));
 vec3 color=palette[i]*light*(.6+local.z*1.2)*(1.+rough*(grain-.5));
 color+=vec3(.24)*pow(max(0.,dot(n,normalize(vec3(-.16,.52,.84)))),32.)*(.4-rough);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  group.add(mesh)
  const tray = new T.Mesh(
    new T.BoxGeometry(2.13, 1.96, 0.066),
    new T.MeshStandardMaterial({ color: 0x35253e, metalness: 0.6 }),
  )
  tray.position.z = -0.037
  group.add(tray)
  const gold = new T.MeshStandardMaterial({
    color: 0xffcf88,
    metalness: 0.53,
    roughness: 0.26,
  })
  for (const sign of [-1, 1])
    for (const horizontal of [true, false]) {
      const border = new T.Mesh(
        new T.BoxGeometry(
          horizontal ? 2.13 : 0.026,
          horizontal ? 0.026 : 1.96,
          0.04,
        ),
        gold,
      )
      border.position.set(
        horizontal ? 0 : sign * 1.05,
        horizontal ? sign * 0.967 : 0,
        0.006,
      )
      group.add(border)
    }
  const starShape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.045 : 0.096,
      a = (i * Math.PI) / 5
    if (!i) starShape.moveTo(0, r)
    else starShape.lineTo(Math.sin(a) * r, Math.cos(a) * r)
  }
  starShape.closePath()
  const starGeo = new T.ExtrudeGeometry(starShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelSize: 0.009,
    bevelThickness: 0.01,
    bevelSegments: 2,
  })
  const starMat = new T.MeshStandardMaterial({
    color: 0xffcf45,
    emissive: 0x975415,
    metalness: 0.35,
    roughness: 0.2,
  })
  const stars = sim.stars.map(() => {
    const star = new T.Mesh(starGeo, starMat)
    const outline = new T.Mesh(
      new T.CircleGeometry(0.12, 24),
      new T.MeshBasicMaterial({ color: 0x653248 }),
    )
    outline.position.z = -0.011
    star.add(outline)
    star.userData.outline = outline
    group.add(star)
    return star
  })
  const ray = new T.Raycaster(),
    plane = new T.Plane(),
    p = new T.Vector3()
  const flecks = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.014, 0),
    new T.MeshStandardMaterial({ color: 0xffe0b3 }),
    128,
  )
  group.add(flecks)
  flecks.frustumCulled = false
  const pieces = [],
    tmp = new T.Object3D()
  let last = 0,
    dirty = true,
    version = 0
  function select(s, quiz = false, seed) {
    sim.strokes.clear()
    const kind = materials.indexOf(s.name)
    sim = quiz ? new Slab(kind) : (trays[kind] ??= new Slab(kind, seed))
    sync()
  }
  function reset(s, seed) {
    sim.strokes.clear()
    const kind = materials.indexOf(s.name)
    sim = trays[kind] = new Slab(kind, seed)
    sync()
  }
  function sync() {
    mat.uniforms.palette.value = palette[sim.kind]
    mat.uniforms.rough.value = [0.34, 0.01, 0.22, 0.08][sim.kind]
    dirty = true
    pieces.length = 0
  }
  function stroke(id, x, y) {
    const removed = sim.cut(id, x, y)
    if (removed <= 0) return 0
    dirty = true
    for (
      let i = 0;
      i < Math.min(16, removed * 1.4) && pieces.length < 128;
      i++
    ) {
      const theta = Math.random() * Math.PI * 2
      pieces.push({
        x,
        y,
        dx: Math.cos(theta) * 0.58,
        dy: Math.sin(theta) * 0.58,
        start: last,
        v: 0.3 + Math.random() * 1.2,
      })
    }
    return removed
  }
  function carve(camera, id, x, y) {
    group.updateMatrixWorld()
    plane.set(new T.Vector3(0, 0, 1), -height).applyMatrix4(group.matrixWorld)
    ray.setFromCamera({ x, y: y * 2 - 1 }, camera)
    if (!ray.ray.intersectPlane(plane, p)) return 0
    group.worldToLocal(p)
    return stroke(id, p.x, -p.y)
  }
  function draw(now, aspect, reduced) {
    last = now
    group.scale.setScalar(
      Math.min(
        innerHeight < 620 && innerHeight > 480 ? 1 : 1.18,
        aspect * 2.14,
      ),
    )
    const marker = T.MathUtils.clamp(
      260 / Math.min(innerWidth, innerHeight),
      0.42,
      0.78,
    )
    for (const [i, star] of stars.entries()) {
      const target = sim.stars[i]
      const phase = reduced ? 0 : Math.sin(now * 0.004 + i * 2.3)
      star.position.set(
        target.x,
        -target.y,
        target.found ? 0.425 + phase * 0.025 : 0.353,
      )
      star.scale.setScalar(target.found ? 1 : marker + 0.05 * phase)
      star.userData.outline.visible = !target.found
      star.rotation.z = phase * 0.21
    }
    if (dirty) {
      for (let i = 0; i < N * N; i++) pos.setZ(i, sim.z[i])
      pos.needsUpdate = true
      geo.computeVertexNormals()
      dirty = false
      version++
    }
    if (reduced) pieces.length = 0
    flecks.count = 0
    for (let i = pieces.length - 1; i >= 0; i--) {
      const m = pieces[i],
        t = (now - m.start) / 1000
      const z = height + t * m.v - t * t * 4
      if (z < height - 0.07) {
        pieces.splice(i, 1)
        continue
      }
      tmp.position.set(m.x + m.dx * t, -m.y + m.dy * t, z)
      tmp.rotation.set(t * 9, i, t * 4)
      tmp.updateMatrix()
      flecks.setMatrixAt(flecks.count++, tmp.matrix)
    }
    flecks.instanceMatrix.needsUpdate = true
  }
  let pixels,
    pen,
    painted = -1
  function lite(ctx) {
    if (!pixels) {
      pixels = document.createElement('canvas')
      pixels.width = pixels.height = N
      pen = pixels.getContext('2d')
    }
    if (painted !== version) {
      const image = pen.createImageData(N, N)
      for (let i = 0; i < N * N; i++) {
        const z = sim.z[i]
        if (!z) continue
        const c =
          colors[sim.kind][
            Math.min(4, Math.max(0, Math.floor((0.348 - z) * 14.3)))
          ]
        const shade = Math.max(
          0.28,
          Math.min(1.2, 0.61 + z + ((sim.z[i - 1] || 0) - z) * 5),
        )
        for (let j = 0; j < 3; j++)
          image.data[4 * i + j] = ((c >> (16 - j * 8)) & 255) * shade
        image.data[i * 4 + 3] = 255
      }
      pen.putImageData(image, 0, 0)
      painted = version
    }
    ctx.translate(0, -0.19)
    ctx.scale(1.03, 0.86)
    ctx.fillStyle = '#2e2849'
    ctx.strokeStyle = '#ffe0a4'
    ctx.lineWidth = 0.025
    ctx.fillRect(-1.06, -0.97, 2.12, 1.94)
    ctx.strokeRect(-1.06, -0.97, 2.12, 1.94)
    ctx.drawImage(pixels, -1, -1, 2, 2)
    for (const star of sim.stars) {
      if (!star.found) {
        ctx.beginPath()
        ctx.arc(star.x, star.y, 0.09, 0, Math.PI * 2)
        ctx.fillStyle = '#653248'
        ctx.fill()
      }
      ctx.font = (star.found ? 0.24 : 0.15) + 'px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#ffc143'
      ctx.strokeStyle = '#805427'
      ctx.lineWidth = 0.006
      ctx.strokeText('★', star.x, star.y)
      ctx.fillText('★', star.x, star.y)
    }
  }
  return {
    group,
    select,
    progress: () => sim.progress(),
    reset,
    carve,
    draw,
    lite,
    found: () => sim.stars.filter((s) => s.found).length,
    release: (id) => sim.release(id),
    line(n) {
      const x = (n - 3) * 0.34
      stroke('key', x, -1)
      const amount = stroke('key', x, 1)
      sim.release('key')
      return amount
    },
  }
}
