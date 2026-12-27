// Rules for the brushing, eating and massage toys, kept free of rendering.
export const isDust = (s) => s.category === '刷拭'
export const isFood = (s) => s.category === '吃播'
export const isKnead = (s) => s.category === '按摩'
export const toyKind = (s) =>
  isDust(s) ? 'dust' : isFood(s) ? 'food' : isKnead(s) ? 'knead' : null

// ---- Dust: a grid tracks which part of the painting has been uncovered.
export const columns = 28,
  rows = 12,
  top = 0.17,
  bottom = 0.6
export function createCoverage(goal = 0.9) {
  const seen = new Uint8Array(columns * rows)
  let count = 0,
    strokes = 0,
    active = new Set(),
    done = false
  return {
    // Positions use pixels of a width by height sheet.
    wipe(id, from, to, radius, width, height) {
      const dx = to.x - from.x,
        dy = to.y - from.y,
        length = dx * dx + dy * dy
      let added = 0
      if (done) return { added, finished: false }
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < columns; i++) {
          const k = i + j * columns
          if (seen[k]) continue
          const u = ((i + 0.5) / columns) * width - from.x,
            v = (top + ((j + 0.5) / rows) * (bottom - top)) * height - from.y
          const t = length
            ? Math.max(0, Math.min(1, (u * dx + v * dy) / length))
            : 0
          if (Math.hypot(u - t * dx, v - t * dy) > radius) continue
          seen[k] = 1
          added++
        }
      if (added && !active.has(id)) {
        active.add(id)
        strokes++
      }
      count += added
      const finished = count >= goal * seen.length
      done = finished
      return { added, finished }
    },
    release: (id) => active.delete(id),
    progress: () => ({
      percent: done ? 100 : Math.floor((count / seen.length / goal) * 100),
      strokes,
      done,
    }),
  }
}

export const radius = 0.84
// ---- Massage: hold each knot until it melts. Small circles work faster.
export function createKnots(random = Math.random, total = 5) {
  const knots = []
  while (knots.length < total) {
    const a = random() * Math.PI * 2,
      r = radius * (0.16 + 0.62 * Math.sqrt(random()))
    const x = r * Math.cos(a),
      y = r * Math.sin(a)
    if (knots.some((k) => Math.hypot(k.x - x, k.y - y) < 0.36)) continue
    knots.push({ x, y, z: Math.sqrt(radius * radius - r * r), left: 1 })
  }
  let presses = 0
  const counted = new Set()
  const progress = () => {
    const melted = knots.filter((k) => !k.left).length
    return { melted, total, strokes: presses, done: melted === total }
  }
  return {
    knots,
    progress,
    near(x, y, reach = 0.24) {
      let best = null,
        distance = reach
      for (const k of knots) {
        const d = Math.hypot(k.x - x, k.y - y)
        if (k.left && d < distance) {
          best = k
          distance = d
        }
      }
      return best
    },
    melt(id, knot, amount) {
      if (!knot?.left) return { finished: false, melted: false }
      if (!counted.has(id)) {
        counted.add(id)
        presses++
      }
      knot.left = Math.max(0, knot.left - amount)
      return { melted: !knot.left, finished: progress().done }
    },
    release: (id) => counted.delete(id),
  }
}
