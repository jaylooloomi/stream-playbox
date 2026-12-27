import { prepareKnots } from './path';
import { letters } from './letters';

const pairs = [
  ['福', '祝'],
  ['花', '茶'],
  ['吉', '志'],
  ['木', '本'],
  ['米', '半'],
  ['春', '奏'],
  ['果', '星'],
  ['林', '村'],
  ['江', '河'],
  ['明', '時'],
  ['和', '秋'],
  ['打', '拍'],
  ['休', '住'],
  ['兄', '只'],
  ['字', '安'],
  ['王', '玉'],
];
export function closeGuess(name: string, pick: string) {
  return (
    name !== pick &&
    pick.length === 1 &&
    (pairs.some((pair) => pair.includes(name) && pair.includes(pick)) ||
      ['米木', '米本', '春果', '果木'].some((pair) => pair.includes(name) && pair.includes(pick)))
  );
}
export const seconds = 12;
export const count = 6;
// High bits identify a playlist. The low counter wraps after an integral
// number of 32-question cycles, including links near the uint32 boundary.
export const nextSeed = (seed: number) => ((seed & 0xffff0000) | ((seed + 1) & 65535)) >>> 0;
// The link identifies a six-question set. Keep game randomness separate
// from particle noise, device frame rate and player actions.
export function quiz(seed: number) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  function shuffle<T>(items: T[]) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[j], result[i]] = [result[i], result[j]];
    }
    return result;
  }
  // Deal two shuffled groups of eight per pass. Reverse the chosen
  // member on alternate passes. Even at opposite ends of its group,
  // the same glyph is at least 32 - 7 positions away.
  const playlist = seed >>> 16;
  state = Math.imul(playlist + 1, 0x9e3779b1) >>> 0;
  const deck = shuffle(pairs).map((pair) => shuffle(pair));
  return Array.from({ length: count }, (_, i) => {
    const index = (seed & 65535) * count + i;
    const group = Math.floor(index / 8);
    state = (Math.imul(group + 1, 0x85ebca6b) ^ playlist) >>> 0;
    const first = (group % 2) * 8;
    const pair = shuffle(deck.slice(first, first + 8))[index % 8];
    const name = pair[Math.floor(index / 16) % 2];
    state = (Math.imul(index + 1, 0x9e3779b1) ^ playlist) >>> 0;
    const others = shuffle(pairs.filter((p) => !p.includes(name))).slice(0, 2);
    const choices = shuffle([pair, ...others].flat());
    return { name, choices, knots: prepareKnots(letters[name], random) };
  });
}
export function readSeed(value: string | null) {
  if (!value || !/^\d{1,10}$/.test(value) || Number(value) > 0xffffffff) return undefined;
  return Number(value);
}
export function quizLink(href: string, seed: number) {
  const url = new URL(href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('quiz', String(seed));
  return url.href;
}
export function quizFrame(time: number, length: number, final: boolean, duration = 1.3) {
  const progress = Math.min(1, time / seconds);
  const reveal = final ? 2.8 : 2.5;
  const sweep = Math.max(0, time - seconds - reveal);
  return {
    cursor: progress * length,
    remaining: Math.max(0, Math.ceil(seconds - time)),
    sweep: Math.min(1, sweep / duration),
  };
}
