import { createShoal } from './shoal'
import * as T from 'three'
import { Surface, size } from './waves'

// Quantize the projected diameter so small viewport changes rarely reallocate
// the texture. Fish and input always use the same logical 640-unit floor.
export function floorSize(height, aspect, ratio) {
  const radius = Math.min(1.55, aspect * 2.22)
  const diameter =
    (height * ratio * radius) / (8 * Math.tan((19 * Math.PI) / 180))
  return diameter <= 450 ? 384 : diameter <= 700 ? 512 : 640
}

// Draw the pond floor in its own texture so a moving surface can refract the fish.
function koi(ctx, t, x, y, heading, scale, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(heading)
  ctx.scale(scale, scale)
  const swing = (u) => Math.sin(t * 5.1 - u * 0.038) * Math.pow(u / 125, 2) * 21
  const body = () => {
    ctx.beginPath()
    for (const sign of [1, -1]) {
      for (let j = 0; j <= 80; j++) {
        const u = sign === 1 ? j / 80 : 1 - j / 80
        const width = 18 * Math.sqrt(Math.sin(u * Math.PI)) * (1.36 - u)
        ctx.lineTo(42 - u * 125, swing(u * 125) + sign * width)
      }
    }
    ctx.closePath()
  }
  ctx.fillStyle = '#ffedcbbb'
  const tail = swing(125)
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(-68, swing(110))
    ctx.quadraticCurveTo(-93, tail + s * 9, -114, tail * 1.45 + s * 19)
    ctx.quadraticCurveTo(-108, tail * 1.12, -77, tail)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(13, 8 * s)
    ctx.quadraticCurveTo(12, 32 * s, -12, 32 * s)
    ctx.lineTo(-5, 12 * s)
    ctx.fill()
  }
  body()
  ctx.fillStyle = '#fff9e2'
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.fillStyle = color
  for (const [u, v, r] of [
    [27, 0, 11],
    [4, 10, 12],
    [-11, -9, 14],
    [-43, 3, 11],
    [-63, -4, 5],
  ]) {
    ctx.beginPath()
    ctx.arc(u, v + swing(42 - u), r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = '#ffffffba'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(3, 0)
  ctx.quadraticCurveTo(-10, 0, -40, swing(82))
  ctx.stroke()
  ctx.restore()
  ctx.fillStyle = '#172a3c'
  for (const sign of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(30, sign * 10, 2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function createPond(scene, uniforms) {
  const group = new T.Group()
  group.visible = false
  scene.add(group)
  group.position.y = 0.73
  group.rotation.x = -0.8
  const sim = new Surface()
  const surface = new T.PlaneGeometry(2, 2, size - 1, size - 1)
  const pos = surface.attributes.position,
    normals = surface.attributes.normal
  pos.setUsage(T.DynamicDrawUsage)
  const floor = document.createElement('canvas')
  floor.width = floor.height = 1
  const ctx = floor.getContext('2d')
  const depth = new T.CanvasTexture(floor)
  depth.colorSpace = T.SRGBColorSpace
  depth.generateMipmaps = false
  depth.minFilter = T.LinearFilter
  const mat = new T.ShaderMaterial({
    uniforms: {
      picture: uniforms.picture,
      clock: { value: 0 },
      floorMap: { value: depth },
    },
    vertexShader: `varying vec3 surfaceNormal;varying vec2 p;varying vec3 eye;varying float height;
 void main(){surfaceNormal=normalMatrix*normal;p=uv; height=position.z; vec4 v=modelViewMatrix*vec4(position,1.);eye=v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec3 surfaceNormal;varying vec2 p;varying vec3 eye;varying float height;
 uniform sampler2D picture,floorMap;uniform float clock;
 // Repeated warping folds light into connected, drifting filaments.
 float caustics(vec2 q,float t){
 vec2 w=q;float sum=1.;
 for(int i=1;i<=4;i++){
 float s=t*(1.-3.5/float(i));
 w=q+vec2(cos(s-w.x)+sin(s+w.y),sin(s-w.y)+cos(s+w.x));
 sum+=1./length(vec2(q.x*.005/sin(w.x+s),q.y*.005/cos(w.y+s)));
 }
 return clamp(pow(abs(1.17-pow(sum*.25,1.4)),8.),0.,1.);
 }
 void main(){
 float r=length(p-.5)*2.;if(r>.998)discard;
 vec3 n=normalize(surfaceNormal);
 vec2 bend=(n.xy-vec2(0.,.717))*.13;
 vec2 uv=p+bend;
 vec3 fish=texture2D(floorMap,uv).rgb;
 vec3 reflection=texture2D(picture,clamp(vec2(p.x,1.-p.y)+bend*1.8,.04,.96)).rgb;
 float fres=pow(1.-clamp(dot(n,normalize(-eye)),0.,1.),3.);
 float glow=pow(max(0.,dot(n,normalize(vec3(-.3,.86,.42)))),130.);
 float light=caustics(mod(uv*11.,6.2832)-250.,clock*.42);
 vec3 c=fish*(.98-.42*r*r)+reflection*(.07+fres*.34)+vec3(.34,.72,.62)*light*(.5-.28*r*r);
 c+=vec3(.72,.97,1.)*(glow*.8+max(height,0.)*1.6+.3*pow(r,28.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
  group.add(new T.Mesh(surface, mat))
  const bronze = new T.MeshStandardMaterial({
    color: 0x8b5535,
    metalness: 0.67,
    roughness: 0.27,
  })
  const gold = new T.MeshStandardMaterial({
    color: 0xffcd74,
    metalness: 0.58,
    roughness: 0.23,
    emissive: 0x633809,
  })
  for (const [radius, width, z, material] of [
    [1, 0.046, -0.023, bronze],
    [1.04, 0.011, -0.007, gold],
    [0.995, 0.009, 0.013, gold],
    [1.088, 0.004, -0.015, gold],
  ]) {
    const rim = new T.Mesh(
      new T.TorusGeometry(radius, width, 10, 128),
      material,
    )
    rim.position.z = z
    group.add(rim)
  }
  const petal = new T.SphereGeometry(1, 12, 8)
  const lotus = new T.Group()
  group.add(lotus)
  lotus.position.set(-0.57, 0.43, 0.038)
  const pink = new T.MeshStandardMaterial({
    color: 0xffb6d3,
    emissive: 0x702243,
  })
  const white = new T.MeshStandardMaterial({
    color: 0xffefe5,
    emissive: 0x74344f,
  })
  const outer = new T.InstancedMesh(petal, pink, 9)
  const inner = new T.InstancedMesh(petal, white, 9)
  lotus.add(outer, inner)
  const m = new T.Object3D()
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      r = i < 9 ? 0.11 : 0.058
    m.scale.set(0.047, r * 0.93, 0.019)
    m.position.set(Math.sin(a) * r, Math.cos(a) * r, i < 9 ? 0.03 : 0.085)
    m.rotation.order = 'ZXY'
    m.rotation.z = -a
    m.rotation.x = i < 9 ? 0.34 : 0.74
    m.updateMatrix()
    const layer = i < 9 ? outer : inner
    layer.setMatrixAt(i % 9, m.matrix)
  }
  const pollen = new T.Mesh(petal, gold)
  pollen.scale.setScalar(0.048)
  pollen.position.z = 0.104
  lotus.add(pollen)
  const ray = new T.Raycaster(),
    plane = new T.Plane(),
    pt = new T.Vector3()
  let last = 0,
    acc = 0,
    idle = 0,
    painted = -1,
    phase = 0,
    kind = 0
  const beads = new T.InstancedMesh(
    petal,
    new T.MeshStandardMaterial({
      color: 0xa7efff,
      emissive: 0x2c747e,
      roughness: 0.1,
    }),
    60,
  )
  beads.frustumCulled = false
  group.add(beads)
  const bead = new T.Object3D(),
    flights = []
  const ponds = new Map()
  const record = { best: Infinity }
  let shoal = createShoal()
  let lastPaint = 0
  function strike(camera, x, y, force, lite, tap) {
    group.updateMatrixWorld()
    plane.set(new T.Vector3(0, 0, 1), 0).applyMatrix4(group.matrixWorld)
    if (lite) {
      const unit = camera.position.z * Math.tan((camera.fov * Math.PI) / 360)
      pt.set(
        (x * camera.aspect * unit) / group.scale.x,
        ((2 * y - 1) * unit - group.position.y) / (0.72 * group.scale.x),
        0,
      )
    } else {
      ray.setFromCamera({ x, y: y * 2 - 1 }, camera)
      if (!ray.ray.intersectPlane(plane, pt)) return
      group.worldToLocal(pt)
    }
    if (pt.length() > 0.98) return
    sim.splash(pt.x, -pt.y, force)
    for (let i = 0; i < (force > 0.03 ? 10 : 3) && flights.length < 60; i++) {
      const angle = Math.random() * Math.PI * 2,
        speed = Math.random() * 0.64 + 0.2
      flights.push({
        x: pt.x,
        y: pt.y,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed,
        vz: 1.1 + Math.random() * 1.4,
        start: last,
        r: 0.009 + 0.014 * Math.random(),
      })
    }
    const collect = tap
      ? shoal.prepareTap((1 + pt.x) * 320, (1 - pt.y) * 320)
      : null
    return {
      x: pt.x,
      y: pt.y,
      confirmTap:
        collect &&
        (() => {
          painted = -1
          return collect()
        }),
    }
  }
  function draw(t, aspect, reduced, ratio) {
    const resolution = floorSize(innerHeight, aspect, ratio)
    if (floor.width !== resolution) {
      depth.dispose()
      floor.width = floor.height = resolution
      ctx.setTransform(resolution / 640, 0, 0, resolution / 640, 0, 0)
      painted = -1
    }
    group.scale.setScalar(Math.min(1.55, aspect * 2.22))
    acc += Math.min(0.09, t - last)
    last = t
    if (t >= idle && !reduced) {
      const a = Math.random() * Math.PI * 2
      sim.splash(0.66 * Math.cos(a), 0.66 * Math.sin(a), 0.016)
      idle = t + 0.64 + Math.random() * 1.2
    }
    beads.count = 0
    if (reduced) flights.length = 0
    for (let i = flights.length - 1; i >= 0; i--) {
      const b = flights[i],
        age = t - b.start
      const h = age * (b.vz - 5 * age)
      const u = b.x + b.dx * age,
        v = b.y + b.dy * age
      if (h < 0) {
        if (u * u + v * v < 0.94) sim.splash(u, -v, b.r * 0.35)
        flights.splice(i, 1)
        continue
      }
      bead.position.set(u, v, h)
      bead.scale.set(b.r, b.r, b.r * (1 + 0.45 * Math.abs(b.vz - 10 * age)))
      bead.updateMatrix()
      beads.setMatrixAt(beads.count++, bead.matrix)
    }
    beads.instanceMatrix.needsUpdate = true
    while (acc >= 1 / 90) {
      sim.step()
      acc -= 1 / 90
    }
    for (let i = 0; i < pos.count; i++) pos.setZ(i, sim.h[i])
    for (let i = size; i < pos.count - size; i++) {
      normals.setXYZ(
        i,
        (sim.h[i - 1] - sim.h[i + 1]) * size * 0.25,
        (sim.h[i + size] - sim.h[i - size]) * size * 0.25,
        1,
      )
    }
    normals.needsUpdate = true
    pos.needsUpdate = true
    const time = reduced ? 0 : t
    mat.uniforms.clock.value = time
    lotus.position.z =
      0.04 + sim.h[27 * size + 20] + Math.sin(time * 1.7) * 0.009
    if (painted >= 0 && time - painted < 1 / 30) return
    painted = time
    const ocean = ctx.createRadialGradient(272, 246, 0, 320, 320, 320)
    ocean.addColorStop(
      0,
      [
        '#168f81',
        '#4c9470',
        '#096287',
        '#394c93',
        '#99613e',
        '#84538a',
        '#337391',
        '#2b98a3',
      ][kind],
    )
    ocean.addColorStop(1, '#041932')
    ctx.fillStyle = ocean
    ctx.fillRect(0, 0, 640, 640)
    shoal.place(time, phase, Math.min(0.09, Math.max(0, time - lastPaint)))
    lastPaint = time
    for (const [i, f] of shoal.fish.entries()) {
      if (f.marked) {
        ctx.save()
        ctx.translate(f.x, f.y)
        ctx.rotate(f.heading)
        ctx.beginPath()
        ctx.ellipse(-14, 0, 72 * f.scale, 41 * f.scale, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#ffd96a40'
        ctx.fill()
        ctx.strokeStyle = '#ffdf74'
        ctx.lineWidth = 5
        ctx.stroke()
        ctx.restore()
      }
      koi(
        ctx,
        time + i,
        f.x,
        f.y,
        f.heading,
        f.scale,
        ['#ef4f19', '#ffae18', '#ee5833'][i],
      )
    }
    depth.needsUpdate = true
  }
  return {
    group,
    floor,
    releaseTexture: () => depth.dispose(),
    sim,
    draw,
    strike,
    progress: () => shoal.progress(),
    reset(j, quiz = false, restart = false) {
      if (quiz) shoal = createShoal()
      else {
        if (!ponds.has(j)) ponds.set(j, createShoal(record))
        shoal = ponds.get(j)
      }
      if (restart) shoal.reset()
      flights.length = 0
      kind = j
      phase = Math.random() * 6.28
      painted = -1
      sim.reset()
      shoal.place(lastPaint, phase, 0)
      idle = 0
    },
  }
}
