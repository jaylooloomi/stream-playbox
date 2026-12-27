// Speed in short screen edges per second, smoothed in time rather than event count.
export function brushMotion(previous, x, y, time, span) {
  if (!previous) return { x, y, time, speed: 0 }
  const distance = Math.hypot(x - previous.x, y - previous.y)
  if (distance < 1 || time <= previous.time) return previous
  const dt = time - previous.time
  const target = Math.min(1, (distance * 500) / (span * dt))
  const speed = target + (previous.speed - target) * Math.exp(-dt / 50)
  return { x, y, time, speed }
}
