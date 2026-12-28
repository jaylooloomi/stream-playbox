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
// Stop while several answers still fit. During the wait single beads keep
// surfacing, so the picture grows clearer without ever completing itself.
export const holdAt = liveSeconds * 0.32;
export const dripUntil = 0.6;
export function dripShare(elapsed: number, wait: number) {
  const start = holdAt / liveSeconds;
  return start + (dripUntil - start) * Math.min(1, Math.max(0, elapsed / wait));
}
// Pictures that share an outline or an opening stroke. Order is irrelevant.
const lookalikes = [
  [0, 12, 14, 17],
  [1, 10, 13, 19],
  [2, 10, 23],
  [3, 6, 12, 21],
  [4, 8, 9, 15],
  [5, 9, 10, 2],
  [7, 15, 23, 9],
  [11, 16, 22, 8],
  [13, 17, 18, 20],
  [16, 19, 20, 21],
  [6, 18, 22, 11],
];
export function similar(a: number, b: number) {
  return lookalikes.some((group) => group.includes(a) && group.includes(b));
}
// Two friends opening the same challenge must see the same stroke direction.
export function startsAtEnd(answer: number, choices: number[]) {
  return (answer + choices[0] + choices[2] * 3) % 2 === 1;
}
export function pickChoices(
  eligible: number[],
  random = Math.random,
  avoid: number[] = [],
) {
  const fresh = eligible.filter((id) => !avoid.includes(id));
  const pool = shuffle(fresh.length < 3 ? eligible : fresh, random);
  const first = pool.shift()!;
  const chosen = [first];
  // Prefer a picture that resembles one already chosen. Otherwise the odd
  // option can be ruled in or out without watching the drawing.
  while (chosen.length < 3) {
    const near = pool.findIndex((id) => chosen.some((other) => similar(id, other)));
    chosen.push(...pool.splice(Math.max(0, near), 1));
  }
  return shuffle(chosen, random);
}
// Oldest first. Skip recent answers and every option from the last question.
export function liveDraw(count: number, random = Math.random) {
  const order = shuffle(Array.from({ length: count }, (_, i) => i), random);
  let shown: number[] = [];
  return () => {
    const choices = pickChoices(order.slice(0, count - 10), random, shown);
    shown = choices;
    const answer = choices[Math.floor(random() * choices.length)];
    order.splice(order.indexOf(answer), 1);
    order.push(answer);
    return { answer, choices };
  };
}
export function beforeReveal(elapsed: number, dt: number) {
  return Math.max(0, Math.min(dt, holdAt - elapsed));
}
