function sweep(seconds, piece) {
  return (seconds * (0.78 + 0.12 * (piece - 1))) % 2;
}
export function cursor(seconds, piece) {
  const phase = sweep(seconds, piece);
  return 1 - Math.abs(phase - 1);
}
// Negative means the marker has not reached the target on this pass.
export function timingDelta(seconds, piece, center) {
  const delta = cursor(seconds, piece) - center;
  return sweep(seconds, piece) < 1 ? delta : -delta;
}
export function judge(position, center) {
  const error = Math.abs(position - center);
  return error <= 0.060001 ? 100 : error <= 0.140001 ? 70 : 20;
}
