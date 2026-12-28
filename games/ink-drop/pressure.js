import { tr } from './lang.js';
// Read only the visible clock and stack. Never feed the result back into play.
export function pressure(boards, left) {
  const clock = Math.max(0, (30000 - left) / 30000);
  const close = Math.abs(boards[0].score - boards[1].score) <= 405;
  const danger = boards.some(
    (b) => b.pending || b.grid.slice(0, 4).some((row) => row.some(Boolean)),
  );
  return Math.min(1, clock * (close ? 1 : 0.8) + (danger ? 0.32 : 0));
}

export function receipt(e) {
  return [
    e.blocked && tr`抵銷 ${e.blocked} 行`,
    e.rise && tr`↑ 頂高 ${e.rise} 行`,
  ]
    .filter(Boolean)
    .join(' · ');
}
