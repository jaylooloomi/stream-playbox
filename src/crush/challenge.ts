export { timing } from './motion';
export function targetFor(seed: number) {
  return 65 + Math.floor(seed * 24);
}
export function verdict(value: number, target: number) {
  const delta = value - target;
  if (value >= 100) return '超過極限';
  if (delta === 0) return '完美停壓';
  if (Math.abs(delta) <= 5) return '命中 · 差 ' + Math.abs(delta) + '%';
  return (delta < 0 ? '太早' : '太晚') + ' · 差 ' + Math.abs(delta) + '%';
}
