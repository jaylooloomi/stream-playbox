// Light the gems circling a glass orb. Coordinates share one screen-space unit.
export const gems = 9
// A pentatonic climb, so any order of touches stays consonant.
const scale = [0, 2, 4, 7, 9]
export function chimeRate(step) {
  return Math.pow(2, (scale[step % 5] + 12 * Math.floor(step / 5)) / 12)
}
// The same bell as a mono 16-bit WAV, for browsers without Web Audio.
export function bellWav(rate = 22050, seconds = 1.1) {
  const length = Math.round(rate * seconds)
  const view = new DataView(new ArrayBuffer(44 + length * 2))
  const text = (at, value) => {
    for (let i = 0; i < 4; i++) view.setUint8(at + i, value.charCodeAt(i))
  }
  text(0, 'RIFF')
  view.setUint32(4, 36 + length * 2, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, length * 2, true)
  for (let i = 0; i < length; i++) {
    const t = i / rate
    const attack = Math.min(1, t / 0.012),
      ending = Math.min(1, (seconds - t) / 0.03)
    const tone =
      0.17 * Math.exp(-t * 6) * Math.sin(2 * Math.PI * 523.25 * t) +
      0.036 * Math.exp(-t * 18) * Math.sin(2 * Math.PI * 523.25 * 2.76 * t)
    view.setInt16(44 + i * 2, tone * attack * ending * 32767, true)
  }
  return view.buffer
}
// Some orbs ask for one star at a time, tracing a nine-point figure.
export function ringRule(id) {
  return ['free', 'chase', 'meteor'][id % 3]
}
// Every tenth star changes the colour of the ring itself.
export const tiers = [
  { at: 0, name: '金', color: 0xffdc94 },
  { at: 10, name: '月光', color: 0xa9d8ff },
  { at: 25, name: '玫瑰', color: 0xff9dc4 },
  { at: 50, name: '極光', color: 0x7dffcb },
  { at: 104, name: '眠星', color: 0xd6a8ff },
]
export function ringTier(count) {
  return tiers.findLast((tier) => count >= tier.at)
}
export function createRing() {
  const lit = new Set(),
    strokes = new Map()
  let order = null
  let count = 0,
    best = Infinity,
    fresh = false
  function progress(added = []) {
    return { lit: lit.size, strokes: count, best, done: lit.size === gems, added }
  }
  function clear() {
    lit.clear()
    strokes.clear()
    count = 0
  }
  function target() {
    return order && lit.size < gems ? order[lit.size] : -1
  }
  function add(i, stroke) {
    if (!stroke.counted) count++
    stroke.counted = true
    lit.add(i)
    if (lit.size === gems) best = Math.min(best, count)
  }
  return {
    lit,
    progress,
    clear,
    target,
    start(chase) {
      clear()
      best = Infinity
      order = chase ? Array.from({ length: gems }, (_, i) => (i * 4) % gems) : null
    },
    // Test the whole segment, since fast swipes report sparse positions.
    stroke(id, x, y, down, points, reach) {
      const last = down ? null : strokes.get(id)
      if (!down && !last) return progress()
      const from = last ?? { x, y }
      if (down && lit.size === gems) fresh = true
      const now = { x, y, counted: last?.counted ?? false }
      strokes.set(id, now)
      const dx = x - from.x,
        dy = y - from.y,
        length = dx * dx + dy * dy
      const touched = []
      for (const [i, p] of points.entries()) {
        const k = length
          ? Math.max(0, Math.min(1, ((p.x - from.x) * dx + (p.y - from.y) * dy) / length))
          : 0
        if (Math.hypot(from.x + k * dx - p.x, from.y + k * dy - p.y) <= reach)
          touched.push([k, i])
      }
      // A finished ring stays lit until the next touch on one of its gems.
      if (fresh && touched.length) {
        lit.clear()
        count = 0
      }
      if (touched.length) fresh = false
      if (lit.size === gems) return progress()
      const added = []
      for (const [, i] of touched.sort((a, b) => a[0] - b[0]))
        if (!lit.has(i) && (!order || i === target())) {
          add(i, now)
          added.push(i)
        }
      return progress(added)
    },
    next() {
      if (lit.size === gems) {
        lit.clear()
        count = 0
      }
      let i = 0
      while (lit.has(i)) i++
      if (order) i = target()
      add(i, {})
      return progress([i])
    },
    release(id) {
      strokes.delete(id)
      if (!strokes.size) fresh = false
    },
  }
}
// Only accept known scene ids from storage written by an older visit.
export function readLit(text, ids) {
  try {
    const saved = JSON.parse(text)
    return new Set(Array.isArray(saved) ? saved.filter((id) => ids.has(id)) : [])
  } catch {
    return new Set()
  }
}
