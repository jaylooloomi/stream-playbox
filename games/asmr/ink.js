import { tr } from './lang'
import { tabDraft } from './draft'
import * as T from 'three'

const styles = new Map([
  ['鉛筆寫字', [1, 3, 42]],
  ['鋼筆書寫', [2, 5, 194]],
  ['畫畫上色', [3, 12, 321]],
  ['畫筆掃鏡', [4, 7, 153]],
  ['對稱排列', [6, 4, 263]],
])
export const isInk = (s) => styles.has(s.name)

export function inkPoint(x, y, aspect) {
  const diameter = Math.min(0.46, aspect * 0.86)
  return [(x * aspect) / diameter, ((0.67 - y) * 2) / diameter]
}

export function createInk(scene, notify) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 768
  const ctx = sheet.getContext('2d')
  ctx.translate(384, 384)
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  scene.add(mesh)
  const pens = new Map()
  let brushName,
    style,
    hue,
    blank = true
  function replace(image) {
    ctx.save()
    ctx.globalCompositeOperation = 'copy'
    ctx.drawImage(image, -384, -384)
    ctx.restore()
    map.needsUpdate = true
  }
  const draft = tabDraft(
    sheet,
    (image) => {
      replace(image)
      blank = false
    },
    notify,
  )
  // Reuse at most five full snapshots (~11 MiB of pixel data).
  const past = [],
    future = [],
    drawing = new Set()
  function checkpoint() {
    const snapshot =
      future.pop() ||
      (past.length === 5 ? past.shift() : document.createElement('canvas'))
    if (snapshot.width !== sheet.width)
      snapshot.width = snapshot.height = sheet.width
    const copy = snapshot.getContext('2d')
    copy.globalCompositeOperation = 'copy'
    copy.drawImage(sheet, 0, 0)
    snapshot.blank = blank
    past.push(snapshot)
    future.length = 0
  }
  function step(redo) {
    const snapshot = (redo ? future : past).pop()
    if (!snapshot) return
    const copy = document.createElement('canvas')
    copy.width = copy.height = sheet.width
    copy.getContext('2d').drawImage(sheet, 0, 0)
    const stack = redo ? past : future
    copy.blank = blank
    stack.push(copy)
    replace(snapshot)
    blank = snapshot.blank
    draft.save(blank)
    pens.clear()
    drawing.clear()
    map.needsUpdate = true
  }
  // Replay early input over the decoded draft, keeping the brush and geometry
  // from each event even if the player changes tools during decoding.
  let pending = null
  function resumeInput(saved) {
    pending = []
    const held = new Set()
    for (const e of saved) {
      if (!Number.isInteger(e?.id)) continue
      if (!e.brush) {
        held.delete(e.id)
        pending.push({ id: e.id })
      } else if (
        styles.has(e.brush) &&
        [e.x, e.y, e.pressure, e.aspect].every(Number.isFinite) &&
        e.aspect > 0
      ) {
        held.add(e.id)
        pending.push(e)
      }
    }
    // A pointer captured by the previous document cannot still be held.
    for (const id of held) pending.push({ id })
    notify(tr('正在恢復星盤，筆畫會保留'))
    return pending
  }
  function finishLoad() {
    if (!pending) return
    const events = pending
    pending = null
    const current = style
    for (const event of events) {
      if (!event.brush) release(event.id)
      else {
        style = styles.get(event.brush)
        stroke(event.id, event.x, event.y, event.aspect, event.pressure)
      }
    }
    style = current
    window.dispatchEvent(new Event('ink-ready'))
  }
  function release(id) {
    if (pending) pending.push({ id })
    pens.delete(id)
    drawing.delete(id)
  }
  function reset(s) {
    if (!s && pending) return
    if (s) {
      const first = !style
      brushName = s.name
      style = styles.get(brushName)
      pens.clear()
      drawing.clear()
      if (!first) {
        hue = style[2] + Math.random() * 40 - 20
        return
      }
    } else {
      checkpoint()
      drawing.clear()
    }
    pens.clear()
    hue = style[2] + Math.random() * 40 - 20
    ctx.clearRect(-384, -384, 768, 768)
    const wash = ctx.createRadialGradient(-75, -100, 0, 0, 0, 375)
    wash.addColorStop(0, '#273760f4')
    wash.addColorStop(0.88, '#0a102bec')
    wash.addColorStop(1, '#433059fa')
    ctx.fillStyle = wash
    ctx.beginPath()
    ctx.arc(0, 0, 375, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 2
    for (const radius of [94, 185, 277, 351, 361, 375]) {
      ctx.strokeStyle = radius < 350 ? '#c5eaff20' : '#fed794cc'
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.save()
    for (let i = 0; i < 96; i++) {
      ctx.fillStyle = '#ffdf98'
      ctx.fillRect(-1, 352, 2, i % 8 ? 6 : 19)
      ctx.rotate(Math.PI / 48)
    }
    ctx.restore()
    for (let i = 0; i < 195; i++) {
      const a = Math.random() * Math.PI * 2,
        r = Math.sqrt(Math.random()) * 347
      ctx.fillStyle = i % 8 ? '#f3ebff70' : '#ffe4ab'
      ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2)
    }
    ctx.fillStyle = '#ffedb6'
    ctx.font = '32px serif'
    ctx.textAlign = 'center'
    ctx.fillText('✦', 0, 11)
    blank = true
    if (s) draft.load(resumeInput).then(finishLoad)
    else draft.save(true)
    map.needsUpdate = true
  }
  function stroke(id, x, y, aspect, pressure) {
    const [a, b] = inkPoint(x, y, aspect).map((v) => v * 384)
    if (pending) {
      pending.push({ id, x, y, aspect, pressure, brush: brushName })
      return Math.hypot(a, b) > 343 ? 0 : 1
    }
    if (Math.hypot(a, b) > 343) {
      pens.delete(id)
      return 0
    }
    if (!drawing.size) checkpoint()
    drawing.add(id)
    const prev = pens.get(id)
    if (!prev) hue = (hue + 37 + Math.random() * 25) % 360
    const color = prev?.color || hue
    const distance = prev ? Math.hypot(a - prev.a, b - prev.b) : 0
    if (prev && distance < 1.5) return 0
    const [copies, width] = style
    ctx.save()
    ctx.lineCap = 'round'
    const weight = width * (0.55 + pressure) * (1 + Math.min(1, distance / 48))
    for (let i = 0; i < copies; i++) {
      ctx.beginPath()
      ctx.moveTo(prev?.a ?? a, prev?.b ?? b)
      ctx.lineTo(a + 0.01, b)
      ctx.strokeStyle = 'hsla(' + color + ',100%,67%,.24)'
      ctx.lineWidth = weight * 3
      ctx.stroke()
      ctx.strokeStyle = 'hsl(' + color + ',100%,82%)'
      ctx.lineWidth = weight
      ctx.stroke()
      if (!prev) {
        ctx.fillStyle = '#fff3bf'
        ctx.fillRect(a - 5, b - 5, 10, 10)
      }
      if (copies === 2) ctx.scale(-1, 1)
      else ctx.rotate((2 * Math.PI) / copies)
    }
    ctx.restore()
    pens.set(id, { a, b, color })
    blank = false
    draft.save(false)
    map.needsUpdate = true
    return Math.min(5, 1 + distance / 12)
  }
  function layout(camera) {
    const h = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)
    mesh.position.y = h * 0.17
    mesh.scale.setScalar(h * Math.min(0.46, camera.aspect * 0.86))
  }
  return {
    mesh,
    sheet,
    layout,
    reset,
    stroke,
    step,
    get undoable() {
      return past.length > 0
    },
    get redoable() {
      return future.length > 0
    },
    release,
    get loading() {
      return pending !== null
    },
  }
}
