import { createSwitches, switchCount, switchAt } from './switches'
import { createPaper } from './paper-scene'
import { paperMode } from './paper'
import { createInk, isInk } from './ink'
import { atmosphere } from './atmosphere'
import { isRain, createWindow } from './rain'
import { isPaw, createPaw } from './paw'
import { isSand, createSlab } from './sand'
import { liteRenderer } from './lite'
import { createRing, gems, ringRule, ringTier } from './ring'
import { createBubbles, isPop } from './bubbles'
import { createPond } from './pond'
import { createGel, isGel } from './gel'
import * as T from 'three'
import { energy } from './audio'
import { frame, createGallery } from './frames'
const canvas = document.querySelector('canvas')
const art = document.querySelector('#art')
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(38, 1, 0.1, 60)
camera.position.z = 8
let renderer
try {
  // MSAA is fixed at context creation. Dense screens can sample fine edges
  // at native resolution without a multisampled drawing buffer.
  renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: devicePixelRatio < 2,
  })
} catch {
  canvas.classList.add('fallback')
}
let lite,
  lost = false
export function setLite(enabled) {
  const active = enabled || lost || !renderer
  canvas.style.opacity = active ? '0' : '1'
  if (active && !lite) lite = liteRenderer(canvas)
  else if (!active && lite) {
    lite.remove()
    lite = null
  }
  return active
}
const liteControl = document.getElementById('liteMode')
let lowPower = false
try {
  lowPower = localStorage.asmrLite === '1'
} catch {}
function syncRenderer() {
  liteControl.checked = setLite(lowPower)
  liteControl.disabled = !renderer || lost
}
liteControl.onchange = () => {
  lowPower = liteControl.checked
  try {
    localStorage.asmrLite = lowPower ? '1' : '0'
  } catch {}
  syncRenderer()
}
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  lost = true
  syncRenderer()
})
canvas.addEventListener('webglcontextrestored', () => {
  lost = false
  syncRenderer()
})
syncRenderer()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const orb = new T.Group(),
  particles = atmosphere(),
  sky = particles.mesh
scene.add(orb, sky)
let blendUntil = 0
const showPainting = createGallery(
  async (url) => {
    const img = new Image()
    img.alt = ''
    img.decoding = 'async'
    img.src = url
    await img.decode()
    const tex = new T.Texture(img)
    tex.colorSpace = T.SRGBColorSpace
    tex.needsUpdate = true
    return tex
  },
  (tex) => {
    art.classList.toggle('purr', seed === 0)
    tex.image.dataset.scene = seed + 1
    tex.image.toggleAttribute('data-ink', Boolean(ink?.mesh.visible))
    tex.image.toggleAttribute('data-pond', Boolean(pond?.group.visible))
    const old = art.firstElementChild
    const duration = blendUntil - performance.now()
    if (
      old &&
      duration > 100 &&
      !reduced &&
      !document.body.classList.contains('guess')
    ) {
      const previous = old.cloneNode()
      previous.className = 'departing'
      art.replaceChildren(tex.image, previous)
      const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration,
        fill: 'forwards',
      })
      fade.onfinish = () => previous.remove()
    } else art.replaceChildren(tex.image)
    glass.uniforms.picture.value = tex
  },
  3,
  120,
)
export function preparePainting(sound) {
  return showPainting.prepare(frame(sound.id, camera.aspect))
}
const glass = new T.ShaderMaterial({
  uniforms: {
    picture: { value: null },
    tint: { value: new T.Color() },
    time: { value: 0 },
    power: { value: 0 },
  },
  vertexShader: `varying vec3 N;varying vec3 P;
 uniform float time,power;
 void main(){N=normalize(normalMatrix*normal);P=position;
 // Broad swells keep the glass round instead of denting its outline.
 float w=sin(position.y*3.4+time*2.6)*cos(position.x*2.6-time*1.7);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*w*(.007+.03*power),1.);}`,
  fragmentShader: `varying vec3 N;varying vec3 P;
 uniform sampler2D picture;uniform vec3 tint;
 void main(){
 vec3 n=normalize(N);float rim=1.-max(0.,n.z);
 vec2 uv=.5+n.xy*(.31+.15*rim);
 vec3 sky=texture2D(picture,uv).rgb;
 vec3 c=mix(sky*.68,tint*.21,.42)+tint*pow(rim,1.7)*1.6;
 c+=vec3(1.,.85,.56)*pow(rim,5.)*2.;
 c+=vec3(1.)*pow(max(0.,dot(n,normalize(vec3(-.47,.64,.64)))),65.)*1.75;
 c+=vec3(.4,.95,1.)*pow(max(0.,dot(n,normalize(vec3(.36,-.87,.29)))),12.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
})
const core = new T.Mesh(new T.SphereGeometry(0.84, 96, 64), glass)
orb.add(core)
const gold = new T.MeshStandardMaterial({
  color: 0xffdc94,
  metalness: 0.52,
  roughness: 0.24,
  emissive: 0x754923,
})
scene.add(new T.HemisphereLight(0xfffaff, 0xffa375, 2))
const light = new T.DirectionalLight(0xfff6dc, 3)
light.position.set(3, 4, 5)
scene.add(light)
function mesh(parent, geometry, x, y, z, material = gold) {
  const object = new T.Mesh(geometry, material)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}
const face = new T.Group()
orb.add(face)
const ears = []
const whiskers = []
// A soft triangular profile whose wide base sinks into the glass.
function catEar() {
  const outline = new T.CatmullRomCurve3(
    [
      [0.34, -0.34],
      [0.29, -0.12],
      [0.17, 0.13],
      [0.07, 0.26],
      [0, 0.295],
    ].map(([r, h]) => new T.Vector3(r, h, 0)),
  )
  const profile = outline
    .getPoints(24)
    .map((p) => new T.Vector2(Math.max(0, p.x), p.y))
  return new T.LatheGeometry(profile, 40).scale(1, 1, 0.62)
}
const shapes = {
  pointed: catEar(),
  bunny: new T.SphereGeometry(1, 24, 16).scale(0.16, 0.46, 0.14),
  floppy: new T.SphereGeometry(1, 24, 16).scale(0.24, 0.44, 0.18),
}
function styleFace(s) {
  face.visible = s.group === 0
  if (!face.visible) return
  const bunny = s.name === '兔子吃菜'
  const floppy = s.name === '狗狗啃食' || s.name === '寵物梳毛'
  const style = bunny ? 'bunny' : floppy ? 'floppy' : 'pointed'
  face.userData.style = style
  for (const { ear, sign } of ears) {
    ear.geometry = shapes[style]
    ear.position.set(
      sign * (bunny ? 0.32 : floppy ? 0.79 : 0.53),
      bunny ? 0.96 : floppy ? 0.23 : 0.67,
      floppy ? 0.1 : 0,
    )
    ear.rotation.z = sign * (bunny ? -0.21 : floppy ? 0.41 : -0.39)
  }
  for (const line of whiskers) line.visible = !floppy
}
for (const sign of [-1, 1]) {
  const ear = mesh(face, shapes.pointed, sign * 0.53, 0.67, 0, glass)
  ears.push({ ear, sign })
  mesh(
    face,
    new T.TorusGeometry(0.096, 0.013, 8, 24, Math.PI),
    sign * 0.25,
    0.045,
    0.796,
  ).rotation.z = Math.PI
  for (let j = 0; j < 2; j++) {
    const line = mesh(
      face,
      new T.BoxGeometry(0.13, 0.013, 0.01),
      sign * 0.45,
      -0.07 - j * 0.072,
      0.72,
    )
    line.rotation.z = sign * (0.15 - j * 0.4)
    whiskers.push(line)
  }
  mesh(
    face,
    new T.TorusGeometry(0.057, 0.012, 8, 24, Math.PI),
    sign * 0.057,
    -0.095,
    0.845,
  ).rotation.z = Math.PI
}
mesh(face, new T.OctahedronGeometry(0.04), 0, -0.07, 0.85)
const band = gold.clone()
const halo = mesh(orb, new T.TorusGeometry(1.22, 0.006, 6, 156), 0, 0, 0, band)
halo.rotation.x = 1.21
halo.rotation.y = 0.24
const gem = new T.OctahedronGeometry(0.065)
// Gems show through the glass so every one can be found and touched.
const through = (material) => {
  material.depthTest = false
  return material
}
const jewels = new T.InstancedMesh(gem, through(band.clone()), gems)
// A four-point glint with a warm halo, always facing the camera.
function starTexture() {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 128
  const ctx = sheet.getContext('2d')
  ctx.translate(64, 64)
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 62)
  glow.addColorStop(0, '#fffdf0')
  glow.addColorStop(0.1, '#ffe9aee0')
  glow.addColorStop(0.3, '#ffb84a59')
  glow.addColorStop(1, '#ff9a2000')
  ctx.fillStyle = glow
  ctx.fillRect(-64, -64, 128, 128)
  ctx.fillStyle = '#fffbea'
  ctx.beginPath()
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    ctx.lineTo(56 * Math.cos(a), 56 * Math.sin(a))
    ctx.quadraticCurveTo(
      0,
      0,
      56 * Math.cos(a + Math.PI / 2),
      56 * Math.sin(a + Math.PI / 2),
    )
  }
  ctx.fill()
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
const glint = through(
  new T.SpriteMaterial({ map: starTexture(), depthWrite: false }),
)
halo.add(jewels)
jewels.renderOrder = 2
const ring = createRing()
const unit = new T.Vector3()
const seats = Array.from({ length: gems }, (_, j) => {
  const a = (j * Math.PI * 2) / gems
  return new T.Vector3(1.22 * Math.sin(a), 1.22 * Math.cos(a), 0)
})
const lights = seats.map((seat) => {
  const star = new T.Sprite(glint)
  star.position.copy(seat)
  star.renderOrder = 3
  halo.add(star)
  return star
})
// The star to touch next breathes inside a wide circle.
const beacon = new T.Mesh(
  new T.RingGeometry(0.13, 0.155, 40),
  through(
    new T.MeshBasicMaterial({
      color: 0xfff1c4,
      transparent: true,
      side: T.DoubleSide,
    }),
  ),
)
beacon.renderOrder = 4
orb.add(beacon)
let spin = 0.19,
  ringQuiz = false
export function setRingTier(count) {
  const { color } = ringTier(count)
  for (const material of [band, jewels.material]) {
    material.color.set(color)
    material.emissive.set(color).multiplyScalar(0.36)
  }
  glint.color.set(color).lerp(new T.Color(0xffffff), 0.55)
}
function aimBeacon(t) {
  const next = ring.target()
  beacon.visible = next >= 0
  if (next < 0) return
  halo.updateMatrix()
  beacon.position.copy(seats[next]).applyMatrix4(halo.matrix)
  beacon.scale.setScalar(1 + 0.22 * Math.sin(t * 4))
}
function paintRing() {
  const m = new T.Matrix4()
  for (const [j, seat] of seats.entries()) {
    const on = ring.lit.has(j)
    if (on && !lights[j].visible) lights[j].scale.setScalar(reduced ? 0.46 : 0.95)
    lights[j].visible = on
    jewels.setMatrixAt(
      j,
      m.makeScale(1, 1.8, 1).setPosition(seat).scale(unit.setScalar(on ? 0 : 1)),
    )
  }
  jewels.instanceMatrix.needsUpdate = true
}
paintRing()
function ringResult(result) {
  if (result.added.length) paintRing()
  if (result.added.length && result.done) power = 1.5
  return result
}
export function strokeRing(id, a, b, down) {
  if (!orb.visible) return
  halo.updateWorldMatrix(true, false)
  const points = seats.map((seat) => {
    const p = seat.clone().applyMatrix4(halo.matrixWorld).project(camera)
    return { x: p.x * camera.aspect, y: p.y }
  })
  // Keep a finger-sized target on small screens.
  const reach = Math.max(0.075, 48 / innerHeight)
  return ringResult(
    ring.stroke(id, a * camera.aspect, 2 * b - 1, down, points, reach),
  )
}
export function lightNext() {
  if (orb.visible) return ringResult(ring.next())
}
export function liftRing(id) {
  ring.release(id)
}
let power = 0,
  x = 0,
  y = 0.5,
  seed = -1,
  pulse = 0
const glints = Array.from({ length: 32 }, () => new T.Object3D())
const trail = new T.InstancedMesh(gem, gold, glints.length)
trail.frustumCulled = false
trail.count = 0
trail.instanceMatrix.setUsage(T.DynamicDrawUsage)
scene.add(trail)
let cursor = 0
for (const m of glints) m.visible = false
let gel
export function stretchGel(id, x, y) {
  if (gel?.group.visible) return gel.press(id, x, y, camera.aspect)
}
export function releaseGel(id) {
  return gel?.group.visible && gel.release(id)
}
let bubbles
export function pressBubbles(id, x, y) {
  if (bubbles?.group.visible) return bubbles.press(camera, id, x, y)
}
export function resetBubbles() {
  if (bubbles?.group.visible) bubbles.restart()
}
export function bubbleProgress() {
  if (bubbles?.group.visible) return bubbles.progress()
}
export function popRow(n, whole) {
  if (bubbles?.group.visible) return bubbles.nextInRow(n, whole)
}
export function releaseBubbles(id) {
  bubbles?.release(id)
}
let paw
export function squeeze(id, x, y, pressure) {
  if (!paw?.group.visible) return
  const hit = paw.press(camera, id, x, y, pressure)
  const contact = paw.contact(id)
  return contact ? { hit, pan: contact.pan } : null
}
export function releasePad(id) {
  paw?.release(id)
}
let slab,
  sandQuiz = false
export function carve(id, x, y) {
  if (slab?.group.visible) return slab.carve(camera, id, x, y)
}
export function sandProgress() {
  return slab.progress()
}
export function cutLine(n) {
  return slab?.group.visible ? slab.line(n) : 0
}
export function resetSlab(s, traySeed) {
  if (slab?.group.visible) slab.reset(s, traySeed)
}
export function releaseSlab(id) {
  slab?.release(id)
}
let rain
export function wipeRain(id, x, y) {
  if (rain?.group.visible) return rain.wipe(id, x, y)
}
export function endWipe(id) {
  rain?.release(id)
}
let paper
export function foldPaper(...args) {
  return paper?.gesture(...args)
}
export function dropPaper(id) {
  paper?.release(id)
}
let ink
export function paint(id, x, y, pressure) {
  if (ink?.mesh.visible) return ink.stroke(id, x, y, camera.aspect, pressure)
}
export function liftPen(id) {
  ink?.release(id)
}
export function saveInk(name) {
  if (!ink?.mesh.visible) return
  const link = document.createElement('a')
  link.download = '眠星島-' + name + '.png'
  link.href = ink.sheet.toDataURL('image/png')
  link.click()
}
export function editInk(redo) {
  if (ink?.mesh.visible) ink.step(redo)
}
export function updateInkButtons(undo, redo, save, reset) {
  save.disabled = reset.disabled = Boolean(ink?.mesh.visible && ink.loading)
  undo.disabled = !ink?.undoable
  redo.disabled = !ink?.redoable
}
export function clearInk() {
  ink?.reset()
}
let switches
export function pressSwitch(id, x, y, count) {
  const index = y === undefined ? x : switchAt(x, y, camera.aspect, count)
  if (switches?.press(id, index)) return count === 2 ? 2 + index * 2 : index + 1
}
export function rollMouse(direction) {
  switches?.scroll(direction)
}
export function releaseSwitch(id) {
  switches?.release(id)
}
export function pondProgress() {
  return pond.progress()
}
export function restartPond(s) {
  if (pond?.group.visible) pond.reset(s.j, false, true)
}
let pondQuiz = false
let pond,
  compactScene = false
let bubbleQuiz = false
export function world(s, blend = false, quiz = false, traySeed) {
  blendUntil = blend ? performance.now() + 1200 : 0
  art.querySelector('.departing')?.remove()
  const wet = isRain(s) && !document.body.classList.contains('guess')
  if (wet) {
    rain ??= createWindow(scene, glass.uniforms.picture)
    if (seed !== s.id || !rain.group.visible) rain.reset(s)
  }
  if (rain) rain.group.visible = wet
  document.body.classList.toggle('rain', wet)
  sky.visible = !wet
  const useWater = s.category === '水聲'
  if (useWater) {
    pond ??= createPond(scene, glass.uniforms)
    if (seed !== s.id || !pond.group.visible || pondQuiz !== quiz)
      pond.reset(s.j, quiz)
    pondQuiz = quiz
  }
  if (pond?.group.visible && !useWater) pond.releaseTexture()
  if (pond) pond.group.visible = useWater
  const useGel = isGel(s) && !document.body.classList.contains('guess')
  if (useGel) gel ??= createGel(scene)
  if (gel) {
    gel.group.visible = useGel
    if (!useGel) gel.clear()
  }
  const useBubbles = isPop(s)
  if (useBubbles) {
    bubbles ??= createBubbles(scene)
    if (seed !== s.id || !bubbles.group.visible || bubbleQuiz !== quiz)
      bubbles.reset(s, quiz)
    bubbleQuiz = quiz
  }
  if (bubbles) bubbles.group.visible = !!useBubbles
  if (isSand(s)) {
    slab ??= createSlab(scene)
    if (!slab.group.visible || seed !== s.id || sandQuiz !== quiz)
      slab.select(s, quiz, traySeed)
    sandQuiz = quiz
  }
  if (slab) slab.group.visible = isSand(s)
  if (isPaw(s)) paw ??= createPaw(scene)
  if (paw) {
    paw.group.visible = isPaw(s)
    if (!paw.group.visible) paw.clear()
  }
  const keys = switchCount(s) && !document.body.classList.contains('guess')
  if (keys) {
    switches ??= createSwitches(scene)
    switches.reset(switchCount(s))
  }
  if (switches) switches.group.visible = Boolean(keys)
  const writing = isInk(s) && !document.body.classList.contains('guess')
  if (writing) {
    ink ??= createInk(scene, (message) => {
      if (ink.mesh.visible)
        window.dispatchEvent(new CustomEvent('ink-status', { detail: message }))
    })
    if (seed !== s.id || !ink.mesh.visible) ink.reset(s)
    ink.layout(camera)
  }
  if (ink?.mesh.visible && !writing) ink.mesh.material.map.dispose()
  if (ink) ink.mesh.visible = writing
  const mode = !document.body.classList.contains('guess') && paperMode(s)
  if (mode) paper ??= createPaper(scene)
  paper?.show(mode)
  orb.visible =
    !mode &&
    !keys &&
    !writing &&
    !wet &&
    !isPaw(s) &&
    !useWater &&
    !useGel &&
    !useBubbles &&
    !isSand(s)
  if (seed !== s.id) particles.reset(s)
  const guessing = document.body.classList.contains('guess')
  if (seed !== s.id || ringQuiz !== guessing) {
    ringQuiz = guessing
    const rule = guessing ? 'free' : ringRule(s.id)
    ring.start(rule === 'chase')
    spin = rule === 'meteor' ? -0.95 : rule === 'chase' ? 0.07 : 0.19
    paintRing()
  }
  seed = s.id
  compactScene =
    ['美容', '刷拭', '包裝', '吃播', '解壓', '情境', '視覺', '日常'].includes(
      s.category,
    ) ||
    (s.category === '敲擊' && seed !== 65)
  showPainting(frame(seed, camera.aspect))
  glass.uniforms.tint.value.setHSL((seed * 0.618 + 0.48) % 1, 0.91, 0.6)
  styleFace(s)
  halo.rotation.y = 0.36 * Math.cos(seed * 13)
  halo.scale.setScalar(0.92 + 0.14 * Math.random())
  power = 0.9
}
export function stirSky(a, b) {
  if (!reduced && !lite && sky.visible)
    particles.stir(a, b, performance.now() * 0.001)
}
export function touch(a, b, force = 0.038, tap = false) {
  if (pond?.group.visible)
    return force ? pond.strike(camera, a, b, force, lite, tap) : null
  x = a
  y = b
  if (!force) return
  power = 1
  if (reduced || lite) return
  for (let i = 0; i < 3; i++) {
    const m = glints[cursor++ % glints.length]
    m.visible = true
    m.scale.set(0.55, 1, 0.55)
    m.position.set(a * camera.aspect * 2.17, (b - 0.5) * 4.34, 1.7)
    m.userData = { dx: (Math.random() - 0.5) * 0.064, dy: 0.02 * Math.random() }
  }
}
function resize() {
  if (rain?.group.visible) rain.reset()
  const previous = camera.aspect
  camera.aspect = innerWidth / innerHeight
  if (seed >= 0 && frame(seed, previous) !== frame(seed, camera.aspect))
    showPainting(frame(seed, camera.aspect))
  ink?.layout(camera)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  // Spend the extra pixels on small displays only.
  const limit = Math.sqrt(1100000 / (innerWidth * innerHeight))
  renderer?.setPixelRatio(
    Math.min(devicePixelRatio, Math.max(1.6, Math.min(2, limit))),
  )
  renderer?.setSize(innerWidth, innerHeight)
}
resize()
addEventListener('resize', resize)
let last = 0
function draw(now) {
  requestAnimationFrame(draw)
  if (document.hidden || now - last < (reduced ? 80 : lite ? 32 : 16)) return
  last = now
  const t = reduced ? 0 : now * 0.001
  power *= 0.94
  pulse += (energy() - pulse) * 0.35
  if (!reduced) {
    halo.scale.setScalar(1 + 0.11 * pulse)
    trail.count = 0
    for (const m of glints)
      if (m.visible) {
        m.position.x += m.userData.dx
        m.position.y += m.userData.dy
        m.rotation.z += 0.06
        m.scale.multiplyScalar(0.94)
        if (m.scale.y < 0.034) m.visible = false
        else {
          m.updateMatrix()
          trail.setMatrixAt(trail.count++, m.matrix)
        }
      }
    if (trail.count) trail.instanceMatrix.needsUpdate = true
  }
  glass.uniforms.time.value = t
  glass.uniforms.power.value = power + pulse * 0.55
  const tallCat = seed === 0 && camera.aspect < 1.08
  const compact =
    (face.visible && seed !== 0) ||
    (seed >= 34 && seed <= 36) ||
    seed === 42 ||
    seed === 49 ||
    seed === 53 ||
    seed === 55 ||
    compactScene
  orb.position.y =
    (tallCat ? 0.31 : compact ? 0.18 : 0.38) + 0.055 * Math.sin(t * 1.4)
  orb.rotation.y += (x * 0.53 - orb.rotation.y) * 0.09
  orb.rotation.x += ((y - 0.5) * 0.54 - orb.rotation.x) * 0.09
  orb.scale.setScalar(
    Math.min(tallCat ? 0.64 : compact ? 0.68 : 1, camera.aspect * 1.54) *
      (1 + 0.028 * Math.sin(2 * t) + 0.08 * power),
  )
  halo.rotation.z = t * spin
  aimBeacon(t)
  if (!reduced)
    for (const [j, star] of lights.entries())
      if (star.visible) {
        const rest = 0.46 + 0.05 * Math.sin(t * 3 + j * 2.1) + 0.1 * power
        star.scale.setScalar(star.scale.x + (rest - star.scale.x) * 0.12)
      }
  if (!lite && sky.visible)
    particles.update(
      t,
      reduced ? 0 : pulse,
      renderer.getPixelRatio(),
      camera.aspect,
    )
  if (switches?.group.visible) switches.draw(now, camera.aspect, reduced)
  if (paper?.group.visible) paper.draw(now, camera.aspect, reduced)
  if (pond?.group.visible)
    pond.draw(
      now * 0.001,
      camera.aspect,
      reduced,
      lite ? Math.min(devicePixelRatio, 1.4) : renderer.getPixelRatio(),
    )
  if (gel?.group.visible) gel.draw(now, camera.aspect, reduced, lite)
  if (bubbles?.group.visible) bubbles.draw(now, camera.aspect, reduced)
  if (slab?.group.visible) slab.draw(now, camera.aspect, reduced)
  if (paw?.group.visible) paw.draw(now, camera.aspect, reduced)
  if (rain?.group.visible) rain.draw(now, reduced, lite)
  if (lite)
    lite.draw(
      camera,
      orb,
      halo,
      seats,
      ring.lit,
      ring.target(),
      face,
      pond,
      bubbles,
      t,
      pulse,
      slab,
      paw,
      rain,
      ink,
      paper,
      switches,
      gel,
    )
  else renderer.render(scene, camera)
}
draw(0)
