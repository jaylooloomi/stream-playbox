import { response, type Kind } from './props';
export function timing(height: number, kind: Kind, seed: number) {
  const [resistance, , limit] = response[kind];
  const contact = (3.35 - height) / 2.25;
  const duration = (1 + resistance * 1.4) * (0.96 + seed * 0.08);
  const failure = limit * (0.92 + seed * 0.16);
  return {
    contact,
    duration,
    failure,
    critical: contact + duration * Math.min(1, failure),
  };
}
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
