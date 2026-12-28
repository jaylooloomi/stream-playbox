import { pickChoices } from './quiz';
import { names } from './art';

export type Question = { answer: number; choices: number[] };

// A replay link carries five questions, including the original option order.
// Each three-character code represents three base-16 shape IDs and a pick.
// The original sixteen shapes keep their first format. Later pictures use a
// marked base-24 code, so links made before they existed still open.
const size = names.length;
function base(code: string) {
  return code.length === 16 ? 24 : 16;
}
export function packQuiz(deck: Question[]) {
  const old = deck.every((q) => q.choices.every((id) => id < 16));
  const size = old ? 16 : 24;
  return (old ? '' : 'b') + deck
    .map(({ answer, choices }) => {
      const value = choices.reduce(
        (acc, id) => acc * size + id,
        choices.indexOf(answer),
      );
      return value.toString(36).padStart(3, '0');
    })
    .join('');
}
export function unpackQuiz(code: string): Question[] | undefined {
  if (!/^b?[a-z0-9]{15}$/.test(code)) return;
  const size = base(code);
  code = code.slice(-15);
  const result: Question[] = [];
  for (let i = 0; i < code.length; i += 3) {
    let value = parseInt(code.slice(i, i + 3), 36);
    const choices: number[] = [];
    for (let k = 0; k < 3; k++) {
      choices.unshift(value % size);
      value = Math.floor(value / size);
    }
    if (value >= 3 || new Set(choices).size !== 3) return;
    const answer = choices[value];
    if (result.some((q) => q.answer === answer)) return;
    result.push({ answer, choices });
  }
  return result;
}
export function nextChallenge(previous: Question[] = []) {
  const pool = Array.from({ length: size }, (_, i) => i);
  const used = new Set(previous.map((q) => q.answer));
  const remaining = pool.filter((id) => !used.has(id));
  let shown: number[] = [];
  return Array.from({ length: 5 }, () => {
    // Any option must still be eligible. Only retire the revealed answer.
    const choices = pickChoices(remaining, Math.random, shown);
    shown = choices;
    const answer = choices[Math.floor(Math.random() * choices.length)];
    remaining.splice(remaining.indexOf(answer), 1);
    return { answer, choices };
  });
}
export function validBest(raw: string | null) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 1000 ? n : 0;
}
