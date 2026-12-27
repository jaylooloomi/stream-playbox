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

// ---- Food: a sphere minus the bites taken out of it.
export const radius = 0.84,
  bite = 0.56,
  mostBites = 12
export function carveRay(bites, o, d) {
  const b = o.x * d.x + o.y * d.y + o.z * d.z
  const c = o.x * o.x + o.y * o.y + o.z * o.z - radius * radius
  const h = b * b - c
  if (h < 0) return null
  const far = -b + Math.sqrt(h)
  let t = -b - Math.sqrt(h)
  // Step through overlapping bites until flesh or the far side is reached.
  for (let pass = 0; pass <= bites.length; pass++) {
    let moved = false
    for (const p of bites) {
      const x = o.x - p.x,
        y = o.y - p.y,
        z = o.z - p.z
      const e = x * d.x + y * d.y + z * d.z
      const g = e * e - (x * x + y * y + z * z - bite * bite)
      if (g <= 0) continue
      const near = -e - Math.sqrt(g),
        exit = -e + Math.sqrt(g)
      if (near <= t + 1e-4 && exit > t + 1e-4) {
        t = exit
        moved = true
      }
    }
    if (t >= far) return null
    if (!moved) break
  }
  return { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }
}
// Evenly spread samples estimate how much is left.
const samples = Array.from({ length: 600 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 600,
    a = i * 2.39996,
    r = radius * Math.cbrt(((i * 0.618034) % 1) * 0.98 + 0.01),
    s = Math.sqrt(1 - y * y)
  return { x: r * s * Math.cos(a), y: r * y, z: r * s * Math.sin(a) }
})
export function remaining(bites) {
  const left = samples.filter((q) =>
    bites.every((p) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) > bite),
  )
  return left.length / samples.length
}
export function createMeal() {
  const bites = []
  let done = false
  return {
    bites,
    take(origin, direction) {
      if (done) {
        bites.length = 0
        done = false
      }
      const hit = carveRay(bites, origin, direction)
      if (!hit) return { hit: null, finished: false }
      bites.push(hit)
      done = bites.length >= mostBites || remaining(bites) <= 0.22
      return { hit, finished: done }
    },
    progress: () => ({
      percent: done ? 0 : Math.round(remaining(bites) * 100),
      strokes: bites.length,
      done,
    }),
  }
}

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
