// Positions use the same 640px pond floor coordinates as the fish artwork.
export function createShoal(record = { best: Infinity }) {
  const fish = Array.from({ length: 3 }, (_, i) => ({ scale: 1.08 - i * 0.15 }))
  let count, taps, feedback
  function progress() {
    return { count, taps, best: record.best, feedback }
  }
  function reset() {
    feedback = null
    count = taps = 0
    for (const f of fish)
      Object.assign(f, {
        marked: false,
        boost: 0,
        offset: 0,
        x: NaN,
        y: NaN,
        heading: NaN,
      })
  }
  reset()
  // Ease into separate depths of the pond before overtaking. Cosine keeps
  // the transition continuous across the zero-angle seam.
  function radius(i, angles) {
    const a = angles[i]
    let approach = 0
    for (const [j, other] of angles.entries())
      if (j !== i) approach = Math.max(approach, Math.cos(a - other))
    const u = Math.min(1, Math.max(0, (approach - 0.25) / 0.58))
    const blend = u * u * (3 - 2 * u)
    const free = 118 + i * 37 + 28 * Math.sin(a * 2 + i)
    const lane = 76 + 73 * i + 6 * Math.sin(2 * a)
    return free + (lane - free) * blend
  }
  function place(time, phase, dt) {
    const rates = [],
      angles = []
    for (const [i, f] of fish.entries()) {
      f.offset += f.boost * dt
      f.boost *= Math.exp(-dt * 3)
      const speed = 0.37 + 0.08 * i
      rates.push(speed + f.boost)
      angles.push(phase + time * speed + i * 2.09 + f.offset)
    }
    const ahead = angles.map((a, i) => a + rates[i] * 0.01)
    for (const [i, f] of fish.entries()) {
      const a = angles[i],
        r = radius(i, angles)
      f.x = 320 + r * Math.cos(a)
      f.y = 320 + r * Math.sin(a)
      // Face the way the fish swims, turning smoothly after a sudden dart.
      const outward = (radius(i, ahead) - r) / 0.01
      const course = a + Math.atan2(r * rates[i], outward)
      const turn = course - f.heading
      f.heading =
        dt > 0 && Number.isFinite(turn)
          ? f.heading +
            Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8))
          : course
    }
  }
  // Snapshot the fish at contact, before it swims away during a tap.
  function prepareTap(x, y) {
    let nearest,
      distance = 49
    for (const f of fish) {
      const dx = x - f.x,
        dy = y - f.y
      const c = Math.cos(f.heading),
        s = Math.sin(f.heading)
      const u = dx * c + dy * s
      const d = Math.hypot(
        u - Math.max(-62 * f.scale, Math.min(28 * f.scale, u)),
        dy * c - dx * s,
      )
      if (d < distance) {
        nearest = f
        distance = d
      }
    }
    return () => collect(nearest)
  }
  function collect(nearest) {
    if (count === fish.length) {
      count = taps = 0
      for (const f of fish) f.marked = false
    }
    taps++
    feedback = !nearest ? 'miss' : nearest.marked ? 'repeat' : 'ring'
    if (nearest) {
      nearest.boost = 1.25
      if (!nearest.marked) count++
      nearest.marked = true
    }
    if (count === fish.length) record.best = Math.min(taps, record.best)
    return { ...progress(), hit: !!nearest }
  }
  return {
    fish,
    reset,
    place,
    prepareTap,
    tap: (x, y) => prepareTap(x, y)(),
    progress,
  }
}
