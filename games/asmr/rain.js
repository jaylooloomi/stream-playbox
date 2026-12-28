import * as T from 'three'
export const isRain = (s) => ['雨幕', '窗邊雨滴', '雨天房間'].includes(s.name)

// Project onto the whole stroke so sparse touch events cannot skip drops.
export function crossesDrop(from, x, y, width, b) {
  const dx = x - from.x,
    dy = y - from.y
  const u = b.x - from.x,
    v = b.y - from.y
  const length = dx * dx + dy * dy
  const t = length ? Math.min(1, Math.max(0, (u * dx + v * dy) / length)) : 0
  return (u - t * dx) ** 2 + (v - t * dy) ** 2 <= (width + b.r) ** 2
}

export function gatherDrop(moving, still) {
  if (still.speed || moving === still || moving.r >= 13) return false
  if (
    (moving.x - still.x) ** 2 + (moving.y - still.y) ** 2 >
    (moving.r + still.r) ** 2
  )
    return false
  const amount = still.r ** 3
  const volume = moving.r ** 3 + amount
  moving.x += ((still.x - moving.x) * amount) / volume
  moving.r = Math.cbrt(volume)
  moving.growing = 0
  moving.speed = Math.min(220, moving.speed + still.r * 4)
  return true
}

// Relative width and opacity of each stroke layer.
const finger = [
  [1.5, 0.12],
  [1.28, 0.24],
  [1.08, 0.5],
  [0.86, 1],
]
const runnel = [
  [1.1, 0.07],
  [0.5, 0.16],
]
export function createWindow(scene, picture) {
  const group = new T.Group()
  scene.add(group)
  const fog = document.createElement('canvas'),
    ctx = fog.getContext('2d')
  const texture = new T.CanvasTexture(fog)
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  const overlay = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: { mask: { value: texture } },
      vertexShader:
        'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'varying vec2 v; uniform sampler2D mask; void main(){gl_FragColor=vec4(.67,.81,.88,texture2D(mask,v).a*.55);}',
    }),
  )
  overlay.frustumCulled = false
  overlay.renderOrder = 8
  group.add(overlay)
  const drops = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: { picture },
      vertexShader: `varying vec2 p; varying vec2 pos;
   void main(){
    p=position.xy;
    gl_Position=instanceMatrix*vec4(position.xy,0.,1.);
    pos=gl_Position.xy*.5+.5;
   }`,
      fragmentShader: `varying vec2 p;varying vec2 pos;uniform sampler2D picture;
    void main(){
     float r=dot(p,p);
     if(r>1.)discard;
     vec3 n=vec3(p,sqrt(1.-r));
     vec3 c=texture2D(picture,clamp(.5+(pos-.5)*.72-p*.12,.001,.999)).rgb;
     c=mix(c,vec3(.13,.24,.32),.34)*(.8+.6*(1.-smoothstep(-.95,.5,p.y)));
     c+=vec3(.77,.92,1.)*pow(max(0.,dot(n,normalize(vec3(-.43,.62,.68)))),28.);
     c+=vec3(.47,.8,1.)*(.22+max(0.,-p.y))*pow(r,4.);
     gl_FragColor=vec4(c,.72*(1.-smoothstep(.86,1.,r)));
     #include <colorspace_fragment>
    }`,
    }),
    300,
  )
  drops.frustumCulled = false
  drops.renderOrder = 9
  group.add(drops)
  const matrix = new T.Matrix4(),
    points = new Map()
  let beads = [],
    last = 0,
    dirty = true,
    mode,
    fade = 0
  function spawn(initial = false) {
    const r = 1 + Math.random() ** 3 * (mode === 1 ? 9 : 6)
    return {
      x: Math.random() * fog.width,
      y: initial ? Math.random() * fog.height : -r,
      r,
      speed: 0,
      drift: Math.random() * 9,
    }
  }
  const strokes = []
  let tick = 0
  function mist(steps) {
    ctx.fillStyle = 'rgba(171,207,223,' + (1 - 0.964 ** steps) + ')'
    ctx.fillRect(0, 0, fog.width, fog.height)
  }
  function reset(s) {
    if (s) mode = ['雨幕', '窗邊雨滴', '雨天房間'].indexOf(s.name)
    const oldWidth = fog.width,
      oldHeight = fog.height
    texture.dispose()
    const scale = Math.min(1, 900 / Math.max(innerWidth, innerHeight))
    fog.width = Math.max(1, Math.round(innerWidth * scale))
    fog.height = Math.max(1, Math.round(innerHeight * scale))
    ctx.fillStyle = '#abcfdf'
    ctx.fillRect(0, 0, fog.width, fog.height)
    points.clear()
    if (s) {
      strokes.length = 0
      beads = Array.from({ length: [300, 180, 105][mode] }, () => spawn(true))
    } else {
      // Replay original coordinates, so rotating back never compounds scaling.
      let previous = strokes[0]?.tick
      for (const line of strokes) {
        if (previous !== line.tick) mist(line.tick - previous)
        previous = line.tick
        const scale = Math.min(fog.width / line.w, fog.height / line.h)
        ctx.save()
        ctx.translate(
          (fog.width - line.w * scale) / 2,
          (fog.height - line.h * scale) / 2,
        )
        ctx.scale(scale, scale)
        clear(line.prev, line.x, line.y, line.width)
        ctx.restore()
      }
      if (strokes.length) mist(tick - previous)
      for (const b of beads) {
        b.x *= fog.width / oldWidth
        b.y *= fog.height / oldHeight
      }
    }
    last = fade = 0
    dirty = true
  }
  function clear(from, x, y, width, layers = finger) {
    ctx.globalCompositeOperation = 'destination-out'
    ctx.lineCap = 'round'
    // Nested strokes feather the edge where condensation meets clean glass.
    for (const [spread, alpha] of layers) {
      ctx.strokeStyle = 'rgba(255,255,255,' + alpha + ')'
      ctx.lineWidth = width * spread
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(x + 0.01, y)
      ctx.stroke()
    }
    ctx.globalCompositeOperation = 'source-over'
    dirty = true
  }
  function wipe(id, u, v) {
    const x = ((u + 1) * fog.width) / 2,
      y = (1 - v) * fog.height
    const prev = points.get(id) || { x, y }
    const radius = Math.max(10, Math.min(fog.width, fog.height) * 0.035)
    clear(prev, x, y, radius * 2)
    if (strokes.length >= 8192) strokes.splice(0, 512)
    strokes.push({
      tick,
      prev,
      x,
      y,
      width: radius * 2,
      w: fog.width,
      h: fog.height,
    })
    points.set(id, { x, y })
    let hit = false
    for (const b of beads)
      if (crossesDrop(prev, x, y, radius, b)) {
        b.speed = 110 + b.r * 9
        hit = true
      }
    return hit
  }
  function condense(b) {
    Object.assign(b, spawn(true))
    b.growing = b.r
    b.r = 0.1
  }
  function draw(now, reduced, lite) {
    const dt = Math.min(0.06, (now - last) / 1000)
    last = now
    fade += dt
    if (fade > 0.2) {
      tick++
      mist(1)
      while (strokes.length && tick - strokes[0].tick > 130) strokes.shift()
      fade = 0
      dirty = true
    }
    const w = fog.width,
      h = fog.height
    if (!reduced) {
      for (const b of beads) {
        if (b.growing) {
          b.r = Math.min(b.growing, b.r + dt * 2.5)
          if (b.r >= b.growing) b.growing = 0
        }
        if (!b.speed && b.r > 3 && Math.random() < dt * [0.24, 0.13, 0.08][mode])
          b.speed = 24 + b.r * 7
        if (b.speed) {
          const x = b.x + Math.sin(b.drift + b.y * 0.04) * dt * 7,
            y = b.y + dt * b.speed
          clear(b, x, y, b.r * 1.3, runnel)
          b.y = y
          b.x = x
          b.speed = Math.max(0, b.speed - dt * 32)
          if (b.y > h + b.r) {
            condense(b)
            continue
          }
          for (const other of beads) {
            if (other.growing || Math.abs(other.y - b.y) > 24) continue
            if (gatherDrop(b, other)) condense(other)
          }
        }
      }
    }
    drops.count = beads.length
    if (!lite) {
      for (const [i, b] of beads.entries()) {
        matrix.makeScale(
          (2 * b.r) / w,
          (2 * b.r * (1 + b.speed * 0.004)) / h,
          1,
        )
        matrix.setPosition((b.x * 2) / w - 1, 1 - (b.y * 2) / h, 0)
        drops.setMatrixAt(i, matrix)
      }
      drops.instanceMatrix.needsUpdate = true
      if (dirty) texture.needsUpdate = true
      dirty = false
    }
  }
  function light(c, w, h) {
    c.save()
    c.scale(w / fog.width, h / fog.height)
    c.globalAlpha = 0.55
    c.drawImage(fog, 0, 0)
    c.globalAlpha = 0.9
    for (const b of beads) {
      c.beginPath()
      c.ellipse(b.x, b.y, b.r, b.r * (1 + b.speed * 0.004), 0, 0, Math.PI * 2)
      c.fillStyle = '#09243466'
      c.fill()
      c.beginPath()
      c.arc(b.x - b.r * 0.26, b.y - b.r * 0.4, b.r * 0.25, 0, Math.PI * 2)
      c.fillStyle = '#ebffff'
      c.fill()
    }
    c.restore()
  }
  return { group, draw, light, reset, wipe, release: (id) => points.delete(id) }
}
