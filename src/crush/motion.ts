import { timing } from './challenge';
import { response, type Kind } from './props';
export function stroke(time: number, height: number, kind: Kind, seed: number) {
  const [resistance, residual] = response[kind];
  const { contact, duration, failure } = timing(height, kind, seed);
  const progress = Math.max(0, Math.min(1, (time - contact) / duration));
  const release = Math.max(
    0,
    Math.min(1, (time - contact - duration - 0.45) / 1.4),
  );

  const broken = progress >= failure;
  const strain = progress * (1 - residual);
  const floor = Math.min(height * 0.8, broken ? 0.23 : 0.04);
  const bottom = Math.max(floor, height * (1 - strain));
  const gap =
    time < contact ? 3.35 - time * 2.25 : bottom + (3.35 - bottom) * release;
  const compression = Math.max(
    0,
    1 - Math.min(gap, height) / height,
    (1 - bottom / height) * (kind === 'elastic' ? Math.exp(-release * 10) : 1),
  );
  const load =
    release > 0
      ? 0
      : resistance *
        (broken
          ? 0.12 + 0.24 * progress
          : Math.min(1, progress / Math.min(failure, 1)) ** 0.7);
  return {
    gap,
    compression,
    broken,
    load,
    release,
    complete: time > contact + duration + 2.45,
  };
}
