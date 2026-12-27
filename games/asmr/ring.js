// Light the gems circling a glass orb. Coordinates share one screen-space unit.
export const gems = 9
// A pentatonic climb, so any order of touches stays consonant.
const scale = [0, 2, 4, 7, 9]
export function chimeRate(step) {
  return Math.pow(2, (scale[step % 5] + 12 * Math.floor(step / 5)) / 12)
}
export function createRing() {
  const lit = new Set(),
    strokes = new Map()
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
        if (!lit.has(i)) {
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
