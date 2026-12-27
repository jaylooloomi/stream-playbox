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
      Object.assign(f, { marked: false, boost: 0, offset: 0, x: NaN, y: NaN })
  }
  reset()
  function place(time, phase, dt) {
    for (const [i, f] of fish.entries()) {
      f.offset += f.boost * dt
      f.boost *= Math.exp(-dt * 3)
      const a = phase + time * (0.37 + 0.08 * i) + i * 2.09 + f.offset
      const r = 118 + i * 37 + 28 * Math.sin(a * 2 + i)
      f.x = 320 + r * Math.cos(a)
      f.y = 320 + r * Math.sin(a)
      f.heading = a + Math.PI * 0.5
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
