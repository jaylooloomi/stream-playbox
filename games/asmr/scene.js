import { tr } from './lang'
import { createSwitches, switchCount, switchAt } from './switches'
import { createPaper } from './paper-scene'
import { paperMode } from './paper'
import { createInk, isInk } from './ink'
import { atmosphere } from './atmosphere'
import { isRain, createWindow } from './rain'
import { isPaw, createPaw } from './paw'
import { isSand, createSlab } from './sand'
import { liteRenderer } from './lite'
import { createDust } from './dust'
import { createKnots, radius, toyKind } from './toys'
import { createMeal, foods, foodShader, mostBites } from './foods'
import { createRing, gems, ringRule, ringTier, tiers } from './ring'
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
    dent: { value: new T.Vector4(0, 0, 1, 0) },
  },
  vertexShader: `varying vec3 N;varying vec3 P;
 uniform float time,power;uniform vec4 dent;
 void main(){N=normalize(normalMatrix*normal);P=position;
 // Broad swells keep the glass round instead of denting its outline.
 float w=sin(position.y*3.4+time*2.6)*cos(position.x*2.6-time*1.7);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*(w*(.007+.03*power)-dent.w*exp(-9.*dot(position-dent.xyz,position-dent.xyz))),1.);
 if(dent.w>.001){vec3 slope=position-dent.xyz;
 N=normalize(N-normalMatrix*slope*dent.w*14.*exp(-9.*dot(slope,slope)));}}`,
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
// Snacks are ray marched inside a slightly larger invisible sphere, so every
// bite leaves a real hollow in the shape.
const flesh = new T.ShaderMaterial({
  uniforms: {
    skin: { value: new T.Color() },
    inside: { value: new T.Color() },
    firm: { value: new T.Color() },
    eye: { value: new T.Vector3() },
    bites: { value: Array.from({ length: mostBites }, () => new T.Vector3()) },
    count: { value: 0 },
    kind: { value: 0 },
    size: { value: 0.4 },
    clean: { value: false },
  },
  vertexShader: `varying vec3 P;varying mat3 turn;
 void main(){P=position;turn=normalMatrix;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 P;varying mat3 turn;
 uniform vec3 skin,inside,firm,eye;
 ${foodShader}
 float grain(vec3 p){return fract(sin(dot(floor(p),vec3(12.98,78.23,37.72)))*43758.54);}
 float soft(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(grain(i),grain(i+vec3(1,0,0)),f.x),mix(grain(i+vec3(0,1,0)),grain(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(grain(i+vec3(0,0,1)),grain(i+vec3(1,0,1)),f.x),mix(grain(i+vec3(0,1,1)),grain(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){
 vec3 d=normalize(P-eye),q=P;float t=0.,far=-2.*dot(P,d),gap=1.;
 for(int i=0;i<60;i++){q=P+d*t;gap=field(q);if(gap<.003||t>far)break;t+=gap;}
 if(gap>=.012||t>far)discard;
 vec2 e=vec2(.004,-.004);
 vec3 n=normalize(e.xyy*field(q+e.xyy)+e.yyx*field(q+e.yyx)+e.yxy*field(q+e.yxy)+e.xxx*field(q+e.xxx));
 bool hard=rest(q)<left(q);float depth=-meat(q);
 float rough=soft(q*17.)*.65+soft(q*41.)*.35;
 vec3 c;float gloss=.5;
 if(hard){c=firm*(.86+.2*rough);if(kind==6&&q.y>-.12)c=mix(c,vec3(1.,.96,.86),smoothstep(-.12,-.1,q.y));}
 else{
 c=skin*(.8+.36*rough);
 if(kind==0){c=mix(c,vec3(.95,.62,.2),smoothstep(.55,.9,rough));n=normalize(n+.55*(vec3(soft(q*24.),soft(q*24.+9.),soft(q*24.+17.))-.5));gloss=.22;}
 if(kind==1||kind==7)c=mix(c,vec3(1.),.35*smoothstep(.6,.9,soft(q*7.)));
 if(kind==2||kind==4)gloss=1.3;
 if(kind==3){vec2 g=q.xy*8.;g.x*=1.1547;g.y+=mod(floor(g.x),2.)*.5;g=abs(mod(g,1.)-.5);
 float wall=abs(max(g.x*1.5+g.y,g.y*2.)-1.);c=mix(vec3(.55,.27,.03),c*1.12,smoothstep(.02,.24,wall));gloss=1.;}
 if(kind==5)c=mix(c,vec3(.86,.25,.12),.75*smoothstep(-.1,.75,q.x*.8+.35*soft(q*4.)));
 if(kind==6)c*=.72+.4*smoothstep(-.9,.9,sin(24.*q.x+7.*sin(5.*q.z+3.*q.y)));
 float open=smoothstep(.016,.045,depth);
 c=mix(c,inside*(.9+.16*rough-.24*smoothstep(.1,.5,depth)),open);gloss*=1.-.8*open;
 }
 vec3 N=normalize(turn*n);
 vec3 l=c*(.36+.8*max(0.,dot(N,normalize(vec3(-.4,.7,.6)))));
 l+=vec3(1.,.96,.88)*gloss*.62*pow(max(0.,dot(N,normalize(vec3(-.3,.5,.81)))),46.);
 l+=c*.5*pow(1.-max(0.,N.z),3.);
 gl_FragColor=vec4(l,1.);
 #include <colorspace_fragment>
 }`,
})
const snack = new T.Mesh(new T.SphereGeometry(1.1, 40, 28), flesh)
snack.visible = false
orb.add(snack)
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
// Each unlocked tier adds another orbit around every orb.
const orbits = [
  [1.36, 1.05, -0.5],
  [1.47, 1.32, 0.42],
  [1.58, 0.92, 0.85],
  [1.69, 1.2, -0.95],
].map(([size, pitch, yaw]) => {
  const orbit = mesh(orb, new T.TorusGeometry(size, 0.005, 6, 140), 0, 0, 0, band)
  orbit.rotation.set(pitch, yaw, 0)
  return orbit
})
let earned = 0
export function setRingTier(count) {
  const tier = ringTier(count),
    { color } = tier
  earned = tiers.indexOf(tier)
  // The 2D backup draws the same reward.
  halo.userData = { color: '#' + band.color.set(color).getHexString(), orbits: orbits.slice(0, earned) }
  for (const material of [band, jewels.material]) {
    material.color.set(color)
    material.emissive.set(color).multiplyScalar(0.36)
  }
  glint.color.set(color).lerp(new T.Color(0xffffff), 0.55)
}
function aimBeacon(t) {
  const next = toy.kind ? -1 : ring.target()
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
  if (!orb.visible || toy.kind) return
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
  if (orb.visible && !toy.kind) return ringResult(ring.next())
}
export function liftRing(id) {
  ring.release(id)
}
const toy = { kind: null, meal: null, knots: null, dust: null }
const presses = new Map(),
  seeker = new T.Raycaster(),
  inverse = new T.Matrix4()
// A knot is a warm, soft-edged swelling rather than a star.
function knotTexture() {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 128
  const ctx = sheet.getContext('2d')
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 63)
  glow.addColorStop(0, '#ffe2b0')
  glow.addColorStop(0.24, '#ff9a5ef2')
  glow.addColorStop(0.5, '#f0483fc4')
  glow.addColorStop(0.72, '#d8264652')
  glow.addColorStop(1, '#d8264600')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 128, 128)
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
const sore = new T.SpriteMaterial({
  map: knotTexture(),
  depthTest: false,
  depthWrite: false,
})
const spots = Array.from({ length: 5 }, () => {
  const spot = new T.Sprite(sore)
  spot.renderOrder = 3
  spot.visible = false
  orb.add(spot)
  return spot
})
function selectToy(s, guessing) {
  const kind = guessing ? null : toyKind(s)
  if (toy.kind === kind && toy.id === s.id) return
  Object.assign(toy, { kind, id: s.id })
  resetToy(s)
}
export function resetToy(s) {
  presses.clear()
  if (toy.kind === 'dust') {
    toy.dust ??= createDust(scene)
    toy.dust.reset()
  }
  if (toy.kind === 'food') {
    if (s) toy.food = s.j
    serve()
  }
  if (toy.kind === 'knead') toy.knots = createKnots()
  if (toy.dust) toy.dust.mesh.visible = toy.kind === 'dust'
  snack.visible = toy.kind === 'food'
  core.visible = !snack.visible
  halo.visible = !toy.kind
  glass.uniforms.dent.value.w = 0
}
function serve() {
  toy.meal = createMeal(toy.food)
  const look = foods[toy.food],
    u = flesh.uniforms
  u.skin.value.setHex(look.skin)
  u.inside.value.setHex(look.inside)
  u.firm.value.setHex(look.solid)
  u.kind.value = toy.food
  u.size.value = toy.meal.size
  turnSnack(0)
  showBites()
}
function turnSnack(t) {
  const look = foods[toy.food]
  snack.rotation.set(
    look.pitch,
    look.yaw + (lite ? 0 : 0.35 * Math.sin(t * 0.6)),
    look.tilt,
    'ZXY',
  )
}
function showBites() {
  const { bites } = toy.meal
  flesh.uniforms.count.value = bites.length
  for (const [i, p] of bites.entries())
    flesh.uniforms.bites.value[i].set(p.x, p.y, p.z)
  flesh.uniforms.clean.value = toy.meal.progress().done
}
export function toyProgress() {
  if (toy.kind === 'dust') return toy.dust.progress()
  if (toy.kind === 'food') return toy.meal.progress()
  if (toy.kind === 'knead') return toy.knots.progress()
}
// Convert a screen position to a ray in the orb's own space.
function localRay(a, b, target = orb) {
  target.updateWorldMatrix(true, false)
  seeker.setFromCamera({ x: a, y: 2 * b - 1 }, camera)
  return seeker.ray.applyMatrix4(inverse.copy(target.matrixWorld).invert())
}
export function toyStroke(id, a, b, down) {
  if (!toy.kind) return
  if (toy.kind === 'dust') return toy.dust.wipe(id, a, b, down)
  if (toy.kind === 'food') return down ? eat(a, b) : { finished: false }
  const ray = localRay(a, b)
  if (down && toy.knots.progress().done) toy.knots = createKnots()
  const k = -ray.origin.z / ray.direction.z
  const x = ray.origin.x + k * ray.direction.x,
    y = ray.origin.y + k * ray.direction.y
  const last = presses.get(id)
  const moved = last && !down ? Math.hypot(x - last.x, y - last.y) : 0
  presses.set(id, { x, y })
  return knead(id, Math.min(0.12, moved * 0.55))
}
function eat(a, b) {
  if (toy.meal.progress().done) serve()
  const ray = localRay(a, b, snack)
  const result = toy.meal.take(ray.origin, ray.direction.normalize())
  showBites()
  return result
}
function knead(id, amount) {
  const p = presses.get(id)
  const knot = toy.knots.near(p.x, p.y)
  if (!knot) return { finished: false, idle: true }
  return { ...toy.knots.melt(id, knot, amount), knot }
}
// Holding still keeps working on the knot under each finger.
export function toyHold(seconds) {
  if (toy.kind !== 'knead') return []
  return [...presses.keys()].map((id) => knead(id, seconds * 0.8))
}
export function toyKey(n) {
  if (toy.kind === 'dust') {
    const y = 0.787 - (n - 1) * 0.086
    toy.dust.wipe('key', -1, y, true)
    const result = toy.dust.wipe('key', 1, y, false)
    toy.dust.release('key')
    return result
  }
  if (toy.kind === 'food') {
    const [a, b] = [
      [-0.42, 0.42],
      [0.42, 0.42],
      [0, 0],
      [-0.42, -0.42],
      [0.42, -0.42],
    ][n - 1]
    const origin = { x: a, y: b, z: 8 }
    const result = toy.meal.take(origin, { x: 0, y: 0, z: -1 })
    if (result.hit) showBites()
    return result
  }
  if (toy.kind === 'knead') {
    if (toy.knots.progress().done) toy.knots = createKnots()
    const knot = toy.knots.knots[n - 1]
    const result = toy.knots.melt('key' + n, knot, 0.34)
    toy.knots.release('key' + n)
    return { ...result, knot, idle: !knot.left && !result.melted }
  }
}
export function liftToy(id) {
  presses.delete(id)
  toy.dust?.release(id)
  toy.knots?.release(id)
}
export function celebrate() {
  power = 1.5
  if (reduced || lite) return
  for (const [i, m] of glints.entries()) {
    const a = (i / glints.length) * Math.PI * 2
    m.visible = true
    m.scale.set(0.9, 1.7, 0.9)
    m.position.set(Math.cos(a) * 0.6, 0.35 + Math.sin(a) * 0.6, 1.7)
    m.userData = { dx: Math.cos(a) * 0.05, dy: Math.sin(a) * 0.05 }
  }
}
function drawToy() {
  for (const [i, orbit] of orbits.entries())
    orbit.visible = i < earned && !toy.kind && !document.body.classList.contains('guess')
  for (const [i, spot] of spots.entries()) {
    const knot = toy.kind === 'knead' && toy.knots.knots[i]
    spot.visible = Boolean(knot?.left)
    if (!spot.visible) continue
    spot.position.set(knot.x, knot.y, knot.z)
    const beat = reduced ? 0 : 0.03 * Math.sin(performance.now() * 0.004 + i)
    spot.scale.setScalar(0.2 + 0.32 * knot.left + beat)
  }
  if (toy.kind === 'food') {
    turnSnack(reduced ? 0 : performance.now() * 0.001)
    snack.updateWorldMatrix(true, false)
    flesh.uniforms.eye.value
      .copy(camera.position)
      .applyMatrix4(inverse.copy(snack.matrixWorld).invert())
  }
  if (toy.kind === 'dust') toy.dust.draw(reduced)
  const dent = glass.uniforms.dent.value
  const held = toy.kind === 'knead' && [...presses.values()].at(-1)
  const inside = held && Math.hypot(held.x, held.y) < 0.76
  if (inside) {
    const { x, y } = held
    dent.set(x, y, Math.sqrt(radius * radius - x * x - y * y), dent.w)
  }
  dent.w += ((inside ? 0.2 : 0) - dent.w) * (inside ? 0.16 : 0.1)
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
  link.download = tr('眠星島') + '-' + name + '.png'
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
  selectToy(s, document.body.classList.contains('guess'))
  if (toy.kind === 'dust') orb.visible = false
  document.body.classList.toggle('rain', wet || toy.kind === 'dust')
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
  if (toy.kind === 'dust') toy.dust.resize()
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
    Math.min(tallCat ? 0.64 : toy.kind === 'food' ? 0.86 : compact ? 0.68 : 1, camera.aspect * 1.54) *
      (1 + 0.028 * Math.sin(2 * t) + 0.08 * power),
  )
  halo.rotation.z = t * spin
  aimBeacon(t)
  drawToy()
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
      toy,
      snack,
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
