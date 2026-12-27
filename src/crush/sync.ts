// Chrome reports the compositor presentation 2–6 refresh intervals after
// the frame timestamp in the GT 710 trace. Aim at the middle of that range.
// Only compensate short queues. Never add more than 20 ms on other devices.
export function releaseTime(
  frameMs: number,
  intervalMs: number,
  now: number,
  stamp: AudioTimestamp,
) {
  const { contextTime, performanceTime } = stamp;
  if (!performanceTime || !contextTime || intervalMs <= 0) return now;
  const targetMs = frameMs + Math.min(4 * intervalMs, 1000 / 15);
  // The master DynamicsCompressorNode has 6 ms look-ahead.
  const start = contextTime + (targetMs - performanceTime - 6) / 1000;
  return Math.max(now, Math.min(now + 0.02, start));
}
