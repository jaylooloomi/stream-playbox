import { letters } from './letters';
import { count } from './quiz';
import { named, tr } from './lang';

type Stamp = 'gold' | 'rose' | 'ice';
export const opening = {
  gold: { flavor: 0, symbol: '♛' },
  rose: { flavor: 1, symbol: '♥' },
  ice: { flavor: 5, symbol: '❄' },
} as const;
export type Attempt = { name: string; choices: string[]; picked: string; points: number; near: boolean };

// One trail per page. No persistent state or influence on the quiz seed.
export class Trail {
  readonly attempts: Attempt[] = [];
  readonly keeps: Stamp[] = [];
  get last() {
    return this.keeps.at(-1);
  }
  finish() {
    if (this.attempts.length !== count) return;
    const stamp = this.attempts.every((a) => a.picked === a.name)
      ? 'gold'
      : this.attempts.some((a) => a.picked || a.near)
        ? 'rose'
        : 'ice';
    this.keeps.push(stamp);
    if (this.keeps.length > 3) this.keeps.shift();
    return stamp;
  }
}

// First visible difference among the cards, including a shorter glyph
// that can only be confirmed once the ruler lifts for the last time.
export function cue(name: string, choices: string[]) {
  const strokes = letters[name];
  let possible = choices.filter((c) => c !== name);
  for (let i = 0; i < strokes.length; i++) {
    possible = possible.filter((c) => JSON.stringify(letters[c][i]) === JSON.stringify(strokes[i]));
    if (!possible.length) return { index: i, finish: false };
  }
  return { index: strokes.length - 1, finish: true };
}

export function reviewCard(a: Attempt) {
  const { index, finish } = cue(a.name, a.choices);
  const hit = a.name === a.picked;
  const mark = hit ? '✓' : a.picked ? '×' : a.near ? '≈' : '—';
  const tile = document.createElement('div');
  tile.className = hit ? 'hit' : a.picked ? 'wrong' : 'blank';
  const lines = letters[a.name]
    .map((line, i) => {
      const points = [];
      for (let j = 0; j < line.length; j += 3) points.push(line[j] + ',' + line[j + 1]);
      return (
        '<polyline stroke="' +
        (i === index ? '#b03213' : i < index ? '#603e2b' : '#d4c1a8') +
        '" points="' +
        points.join(' ') +
        '"/>'
      );
    })
    .join('');
  const hint = finish ? tr('收筆') : tr`第${index + 1}筆`;
  tile.innerHTML =
    '<b>' +
    mark +
    ' ' +
    a.name +
    '</b><svg viewBox="0 0 500 500" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="24" aria-hidden="true">' +
    lines +
    '</svg><small>' +
    hint +
    '</small>';
  tile.setAttribute('aria-label', mark + ' ' + named(a.name) + ' ' + tr`${a.points} 分` + ' ' + hint);
  return tile;
}
