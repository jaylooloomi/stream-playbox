import type { StrokePoint } from './design';

export function measureStroke(points: StrokePoint[]) {
  const distances = new Float64Array(points.length);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    distances[i] = distances[i - 1] + Math.hypot(b.x - a.x, b.y - a.y);
  }
  const length = distances[points.length - 1];
  const seconds = Math.min(3.6, 0.68 + length / 470);
  return { points, distances, length, seconds };
}

export function strokeFrame(path: ReturnType<typeof measureStroke>, elapsed: number) {
  const { points, distances, length, seconds } = path;
  const liftTime = 0.18;
  const t = Math.min(1, Math.max(0, (elapsed - liftTime) / (seconds - 2 * liftTime)));
  const distance = length * t * t * (3 - 2 * t);
  const lift = Math.max(0, 1 - Math.min(elapsed, seconds - elapsed) / liftTime);
  let low = 0, high = points.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (distances[mid] <= distance) low = mid + 1;
    else high = mid;
  }
  const from = points[low - 1], to = points[low] ?? from;
  const fraction = from === to ? 0 :
    (distance - distances[low - 1]) / (distances[low] - distances[low - 1]);
  // The finished stroke joins tip radii linearly. Interpolate in the same
  // space as brushRadius so a partial stroke never bulges past that edge.
  const start = Math.sqrt(from.pressure ?? 1);
  const end = Math.sqrt(to.pressure ?? 1);
  const tip = {
    x: from.x + (to.x - from.x) * fraction,
    y: from.y + (to.y - from.y) * fraction,
    pressure: from.pressure === undefined && to.pressure === undefined
      ? undefined : (start + (end - start) * fraction) ** 2,
  };
  return { from, tip, distance, lift, count: elapsed < liftTime ? 0 : low };
}
