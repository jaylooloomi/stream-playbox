import type { Sample } from './path';

// Zero-based stroke where a distinguishing shape or turn becomes legible.
export const detail: Record<string, number> = {
  福: 9,
  祝: 6,
  吉: 4,
  志: 4,
  木: 3,
  本: 4,
  茶: 4,
  花: 5,
  心: 1,
  米: 3,
  果: 6,
  春: 5,
  奏: 7,
  半: 4,
  星: 4,
  林: 6,
  村: 5,
  江: 5,
  河: 7,
  明: 4,
  時: 8,
  和: 6,
  秋: 7,
  打: 4,
  拍: 5,
  休: 4,
  住: 2,
  兄: 4,
  只: 3,
  字: 4,
  安: 3,
  王: 3,
  玉: 4,
};
const unit = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => unit(x) ** 2 * (3 - 2 * unit(x));
export function shot(name: string, strokes: Sample[][], path: Sample[], take: number) {
  const stroke = strokes[Math.min(detail[name] ?? 0, strokes.length - 1)];
  // A different combination of approach, focal distance and sweep on each take.
  const variant = take % 20;
  const v = ((variant * 7) % 20) / 19;
  const point = stroke[Math.floor((0.38 + 0.26 * v) * (stroke.length - 1))];
  const key = path.indexOf(point) / path.length;
  const lead = 1.55 + (variant % 5) * 0.082;
  const sweepTime = 0.74 + 0.085 * Math.floor(variant / 5);
  const zoom = 1.82 + v * 0.3;
  // Between the main close-up and the last downstroke, follow the
  // shoulder of the pile. Anchor each shot to real contact, never a lift.
  const beats: { at: number; focus: Sample; width: number }[] = [];
  const last = strokes[strokes.length - 1];
  // The path ends by pushing the spare sugar away, after the last stroke.
  const written = (path.lastIndexOf(last[last.length - 1]) + 1) / path.length;
  const finish = Math.min(0.925, written - (last.length * 0.32) / path.length);
  function span(a: number, b: number) {
    const steps = Math.ceil((b - a) / 0.26);
    for (let j = 1; j < steps; j++) accent(a + ((b - a) * j) / steps);
  }
  function accent(at: number) {
    const width = Math.min(0.11, 1 - at, Math.abs(at - key) * 0.72);
    let i = Math.floor(path.length * at);
    while (i > 0 && !path[i].r) i--;
    beats.push({ at, focus: path[i], width });
  }
  span(0.19, key);
  if (finish - key > 0.14) {
    span(key, finish);
    accent(finish);
  }
  return { start: path[0], beats, key, point, lead, sweepTime, zoom, v, side: take % 2 ? 1 : -1 };
}
export type Shot = ReturnType<typeof shot>;

export function lens(plan: Shot, progress: number, waiting: number, hold: number, sweep: number, calm = 0) {
  const { key, point, v, zoom, side } = plan;

  const opening = 1 - ease(progress / 0.16);
  const reach = Math.min(0.145, 1 - key);
  // Once the answer is in, step back and let the whole character finish.
  const near = 1 - 0.62 * ease(calm);
  const macro = near * ease(1 - Math.abs(progress - key) / (progress > key ? reach : 0.145));
  let drift = 0,
    dx = 0,
    dy = 0;
  for (const { at, width, focus } of plan.beats) {
    const weight = near * ease(1 - Math.abs(progress - at) / width) * (1 - macro);
    drift += weight;
    dx += weight * (focus.x - 250);
    dy += weight * (focus.y - 250);
  }
  const pull = 0.045 * (1 - ease(hold / 0.9)) * ease(progress / 0.85);
  return {
    zoom: 1 + macro * (zoom - 1) + opening * (0.12 + v * 0.1) + pull + drift * 0.46,
    x:
      250 +
      opening * 0.36 * (plan.start.x - 160) * (1 - ease(waiting / 0.55)) +
      macro * (point.x - 250) +
      dx * 0.37,
    y: 250 + opening * 0.44 * (plan.start.y - 235) + macro * (point.y - 250) + dy * 0.37,
    roll: side * (0.038 + 0.09 * v) * (macro + opening),
    tilt: 0.29 + drift * 0.145 + 0.22 * macro + 0.07 * waiting + 0.08 * Math.sin(Math.PI * sweep),
    macro,
  };
}
// Approach the first stroke in the air. The corner reaches it only on touchdown.
export function pickup(waiting: number, start: Sample) {
  const approach = ease(waiting);
  return { x: start.x, y: start.y, gap: approach * 102 };
}
export type Lens = ReturnType<typeof lens>;
