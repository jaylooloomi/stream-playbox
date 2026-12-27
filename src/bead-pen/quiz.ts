export function shuffle<T>(items: T[], random = Math.random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function award(progress: number) {
  return Math.round(100 * (1 - Math.min(1, Math.max(0, progress)))) + 100;
}
export const liveSeconds = 12;
// Preserve live cue timing down to 4 fps. Longer stalls must not skip a cue.
export function frameSeconds(delta: number, live: boolean) {
  return Math.min(live ? 0.25 : 0.1, delta);
}
export const holdAt = liveSeconds * 0.55;
// Oldest first. A rolling window avoids a predictable final question.
export function liveDraw(count: number, random = Math.random) {
  const order = shuffle(Array.from({ length: count }, (_, i) => i), random);
  return () => {
    const choices = shuffle(order.slice(0, 6), random).slice(0, 3);
    const answer = choices[Math.floor(random() * choices.length)];
    order.splice(order.indexOf(answer), 1);
    order.push(answer);
    return { answer, choices };
  };
}
export function beforeReveal(elapsed: number, dt: number) {
  return Math.max(0, Math.min(dt, holdAt - elapsed));
}
