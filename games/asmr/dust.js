import * as T from 'three'
import { createCoverage } from './toys'

// A film of dust over the painting. Brushing leaves soft, bristled edges.
export function createDust(scene) {
  const sheet = document.createElement('canvas'),
    ctx = sheet.getContext('2d')
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  const material = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { map: { value: texture }, veil: { value: 1 } },
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D map;uniform float veil;
 void main(){gl_FragColor=texture2D(map,v);gl_FragColor.a*=veil;
 #include <colorspace_fragment>
 }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  mesh.visible = false
  scene.add(mesh)
  const points = new Map()
  let coverage = createCoverage(),
    dirty = true
  function fit() {
    const scale = Math.min(1, 900 / Math.max(innerWidth, innerHeight))
    sheet.width = Math.max(1, Math.round(innerWidth * scale))
    sheet.height = Math.max(1, Math.round(innerHeight * scale))
    texture.dispose()
    dirty = true
  }
  function scatter() {
    const { width: w, height: h } = sheet
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#a8916dcc'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * w,
        y = Math.random() * h,
        r = 30 + Math.random() * 110
      const cloud = ctx.createRadialGradient(x, y, 0, x, y, r)
      const tone = i % 2 ? '216,194,152' : '118,98,72'
      cloud.addColorStop(0, `rgba(${tone},.2)`)
      cloud.addColorStop(1, `rgba(${tone},0)`)
      ctx.fillStyle = cloud
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 7000; i++) {
      ctx.fillStyle = i % 3 ? '#efdcb64d' : '#5b472e4d'
      const r = 0.5 + Math.random() * 1.1
      ctx.fillRect(Math.random() * w, Math.random() * h, r, r)
    }
    dirty = true
  }
  function reset() {
    coverage = createCoverage()
    points.clear()
    material.uniforms.veil.value = 1
    fit()
    scatter()
  }
  function wipe(id, x, y, down) {
    const w = sheet.width,
      h = sheet.height
    const to = { x: ((x + 1) * w) / 2, y: (1 - y) * h }
    const from = (!down && points.get(id)) || to
    const reach = Math.min(w, h) * 0.085
    points.set(id, to)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.lineCap = 'round'
    for (const [spread, alpha] of [
      [2.5, 0.1],
      [2.15, 0.25],
      [1.8, 0.6],
      [1.4, 1],
    ]) {
      ctx.lineWidth = reach * spread
      ctx.strokeStyle = `rgba(0,0,0,${alpha})`
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x + 0.01, to.y)
      ctx.stroke()
    }
    dirty = true
    return coverage.wipe(id, from, to, reach, w, h)
  }
  return {
    mesh,
    reset,
    wipe,
    progress: () => coverage.progress(),
    release(id) {
      points.delete(id)
      coverage.release(id)
    },
    resize() {
      const old = document.createElement('canvas')
      old.width = sheet.width
      old.height = sheet.height
      old.getContext('2d').drawImage(sheet, 0, 0)
      points.clear()
      fit()
      ctx.globalCompositeOperation = 'source-over'
      ctx.drawImage(old, 0, 0, sheet.width, sheet.height)
    },
    draw(reduced) {
      // The last of the dust drifts away once the picture is restored.
      const veil = material.uniforms.veil
      if (coverage.progress().done)
        veil.value = reduced ? 0 : Math.max(0, veil.value - 0.025)
      if (dirty) texture.needsUpdate = true
      dirty = false
    },
    light(c, w, h) {
      c.save()
      c.globalAlpha = material.uniforms.veil.value
      c.drawImage(sheet, 0, 0, w, h)
      c.restore()
      dirty = true
    },
  }
}
