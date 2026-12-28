import { tr } from "./lang";
import { tick, splitAt, type Fork, type Rider } from "./race";
export type Wake = {
  charge: number;
  ready: number;
  cooldown: number;
  near: boolean;
};
export const wake = (): Wake => ({
  charge: 0,
  ready: 0,
  cooldown: 0,
  near: false,
});
// Align briefly behind a rider, then move into clear air to release the boost.
// All values use the simulation clock, including slow motion and 2x playback.
export function draft(cars: Rider[], wakes: Wake[], forks: Fork[]) {
  for (const car of cars) {
    const w = wakes[car.i];
    if (car.place || car.s < 55 || car.s >= 900) continue;
    if (w.cooldown > 0) {
      w.cooldown = Math.max(0, w.cooldown - tick);
      continue;
    }
    const close = cars.filter(
      (other) =>
        other !== car &&
        !other.place &&
        other.s > car.s &&
        other.s - car.s < 13 &&
        !(
          car.x * other.x < 0 &&
          (splitAt(car.s, forks) || splitAt(other.s, forks))
        ),
    );
    w.near = close.length > 0;
    const aligned = close.some((other) => Math.abs(other.x - car.x) < 1.25);
    if (w.ready > 0) {
      w.ready = Math.max(0, w.ready - tick);
      if (
        close.length &&
        !aligned &&
        close.every((other) => Math.abs(other.x - car.x) > 1.5)
      ) {
        car.v = Math.max(car.v, Math.min(34, car.v + 5));
        w.cooldown = 5;
        w.ready = 0;
      }
      if (!w.ready) w.charge = 0;
    } else {
      w.charge = Math.min(1, Math.max(0, w.charge + (aligned ? 2 : -3) * tick));
      if (w.charge >= 1) w.ready = 1.8;
    }
  }
}
export function draftLabel(w: Wake, driver = false) {
  if (w.cooldown > 4.2) return tr("尾流衝刺！");
  if (w.ready > 0) {
    if (!w.near) return "";
    return driver
      ? tr`左右移出加速 ${w.ready.toFixed(1)}s`
      : tr`尾流就緒 ${w.ready.toFixed(1)}s`;
  }
  return w.charge > 0.1 && w.near
    ? tr`尾流 ${Math.min(99, Math.round(w.charge * 100))}%`
    : "";
}
