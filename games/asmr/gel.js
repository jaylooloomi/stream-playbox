import * as T from 'three'

export const isGel = (s) => s.name === '史萊姆'

// Both renderers use the same deformable surface and damped contact points.
export function createGel(scene) {
  const group = new T.Group()
  scene.add(group)
  const shape = new T.SphereGeometry(1, 64, 40)
  const position = shape.attributes.position
  const rest = position.array.slice()
  const surface = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      transparent: true,
      vertexShader: `
      varying vec3 n,v,p;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        v=-view.xyz; n=normalMatrix*normal; p=position;
        gl_Position=projectionMatrix*view;
      }`,
      fragmentShader: `
      varying vec3 n,v,p;
      void main(){
        vec3 N=normalize(n), V=normalize(v);
        float rim=pow(1.-clamp(dot(N,V),0.,1.),2.);
        float band=sin(3.*p.x+4.*p.y+2.*sin(p.z*4.));
        vec3 c=mix(vec3(.19,.026,.47),vec3(.005,.66,.81),
          smoothstep(-.7,.85,p.y+.27*band));
        c+=vec3(.85,.3,.62)*rim;
        vec3 R=reflect(-V,N);
        float key=max(0.,dot(R,normalize(vec3(-.55,.78,.36))));
        float fill=max(0.,dot(R,normalize(vec3(.78,.38,-.4))));
        c+=vec3(1.)*(pow(key,65.)+pow(fill,130.)+.24*pow(key,7.));
        c+=vec3(.26,.63,.7)*smoothstep(.86,.98,-R.y);
        gl_FragColor=vec4(c,.73+.26*rim);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  group.add(surface)
  const beads = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 8),
    new T.MeshStandardMaterial({ roughness: 0.16 }),
    54,
  )
  group.add(beads)
  const mat = new T.Matrix4(),
    point = new T.Vector3()
  const gems = Array.from({ length: beads.count }, (_, i) => {
    beads.setColorAt(i, new T.Color([0xffc357, 0xff94dc, 0x82fffc][i % 3]))
    return {
      p: new T.Vector3()
        .randomDirection()
        .multiplyScalar(0.93 * Math.cbrt(Math.random())),
      r: 0.014 + Math.random() ** 3 * 0.064,
    }
  })
  const pins = new Map()
  let last = 0,
    dirty = true
  function press(id, x, y, aspect) {
    const u = (x * aspect * 2.755) / group.scale.x,
      v = ((2 * y - 1) * 2.755 - group.position.y) / group.scale.x
    let pin = pins.get(id)
    if (!pin || !pin.held) {
      if (Math.hypot(u, v / 0.78) > 1.09) return 0
      // Touch identifiers change between taps. Reclaim a fading contact first.
      if (pins.size >= 4 && !pin) {
        const free = [...pins].find(([, contact]) => !contact.held)
        if (!free) return 0
        pins.delete(free[0])
      }
      pin = {
        u,
        v,
        held: true,
        target: new T.Vector3(),
        offset: new T.Vector3(),
        velocity: new T.Vector3(),
      }
      pins.set(id, pin)
    }
    pin.target.set(u - pin.u, v - pin.v, 0).clampLength(0, 1.05)
    const stretch = pin.target.length()
    pin.target.z = -0.52 + 0.72 * stretch
    return 1 + stretch * 9
  }
  function release(id) {
    const pin = pins.get(id)
    if (!pin?.held) return 0
    pin.held = false
    const force = pin.target.length()
    pin.target.setScalar(0)
    return force * 8
  }
  function deform(x, y, z) {
    point.set(x, y * 0.78, z * 0.72)
    for (const a of pins.values()) {
      const d = (x - a.u) ** 2 + (point.y - a.v) ** 2
      point.addScaledVector(a.offset, Math.exp(-d * 2.65) * (0.52 + 0.48 * z))
    }
    return point
  }
  function draw(now, aspect, reduced, lite) {
    group.scale.setScalar(Math.min(1.13, aspect * 1.89))
    group.position.y = aspect < 0.85 ? 0.65 : 0.34
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    if (!pins.size && !dirty) return
    for (const [id, a] of pins) {
      if (reduced) a.offset.copy(a.target)
      else
        for (let i = 0; i < 8; i++) {
          a.velocity
            .addScaledVector(a.target, dt * 46)
            .addScaledVector(a.offset, -dt * 46)
            .multiplyScalar(Math.exp(-dt * (a.held ? 4 : 1.6)))
          a.offset.addScaledVector(a.velocity, dt / 8)
        }
      if (
        !a.held &&
        (reduced || a.offset.lengthSq() + a.velocity.lengthSq() < 0.00001)
      )
        pins.delete(id)
    }
    dirty = !!lite || pins.size > 0
    if (lite) return
    for (let i = 0; i < rest.length; i += 3)
      deform(rest[i], rest[i + 1], rest[i + 2]).toArray(position.array, i)
    position.needsUpdate = true
    shape.computeVertexNormals()
    gems.forEach(({ p, r }, i) => {
      mat.makeScale(r, r, r).setPosition(deform(p.x, p.y, p.z))
      beads.setMatrixAt(i, mat)
    })
    beads.instanceMatrix.needsUpdate = true
  }
  function light(ctx, unit, w, h) {
    ctx.save()
    ctx.translate(w / 2, h / 2 - group.position.y * unit)
    const scale = group.scale.x * unit
    ctx.scale(scale, -scale)
    const grad = ctx.createRadialGradient(-0.33, 0.4, 0.03, 0, 0, 1)
    ;['#fff', '#66ffef', '#8570f5', '#ff91d9'].forEach((c, i) =>
      grad.addColorStop([0, 0.12, 0.68, 1][i], c),
    )
    ctx.fillStyle = grad
    ctx.beginPath()
    for (let i = 0; i <= 96; i++) {
      const a = (i * Math.PI) / 48
      const p = deform(Math.cos(a), Math.sin(a), 0)
      ctx.lineTo(p.x, p.y)
    }
    ctx.fill()
    ctx.clip()
    for (const a of pins.values()) {
      const depth = Math.max(0, -a.offset.z)
      if (!depth) continue
      const shade = ctx.createRadialGradient(a.u, a.v, 0, a.u, a.v, 0.45)
      shade.addColorStop(0, '#341565')
      shade.addColorStop(0.72, '#edffff')
      shade.addColorStop(1, '#edffff00')
      ctx.globalAlpha = Math.min(1, depth)
      ctx.fillStyle = shade
      ctx.fillRect(-2, -2, 4, 4)
      ctx.globalAlpha = 1
    }
    ctx.fillStyle = '#fff9'
    for (const { p, r } of gems) {
      const q = deform(p.x, p.y, p.z)
      ctx.beginPath()
      ctx.arc(q.x, q.y, r, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.restore()
  }
  return {
    group,
    press,
    release,
    draw,
    light,
    clear: () => {
      pins.clear()
      dirty = true
    },
  }
}
