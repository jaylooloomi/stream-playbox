import { tr } from './lang.js';
import { suggest, H } from './board.js';

export const arrow = ({ dx, turn }) => (turn ? '↻' : dx < 0 ? '←' : '→');

// A board owns its mutable grid, bot path and RNG. Shape data is immutable.
export function copyPair(pair) {
  return pair.map((b) =>
    Object.assign(Object.create(Object.getPrototypeOf(b)), b, {
      grid: b.grid.map((row) => row.slice()),
      sequence: b.sequence.slice(),
      path: b.path.slice(),
      random: b.random.fork(),
    }),
  );
}

function profile(board) {
  const seen = new Set();
  let height = 0,
    holes = 0;
  board.grid.forEach((row, y) =>
    row.forEach((v, x) => {
      if (v) {
        seen.add(x);
        height = Math.max(height, H - y);
      } else if (seen.has(x)) holes++;
    }),
  );
  return { height, holes };
}

// Compare one legal placement with the move actually played. Never project
// the winner or predict how the opponent would respond to the new choice.
export class Review {
  best = null;
  last = null;
  capture(boards, left) {
    this.current = { boards: copyPair(boards), left };
  }
  record(boards, event, left) {
    const at = this.current;
    const before = at.boards[0],
      played = boards[0];
    const turn = before.index;
    const stamp = tr`第 ${turn} 手`;
    this.last = {
      ...at,
      text: stamp + ' · ' + tr(played.dead ? '堆頂前，再試一次' : '落塊前，再試一次'),
      steps: '',
    };
    const guide = suggest(before);
    if (guide?.shape) {
      const [test] = copyPair([before]);
      for (const step of guide.path)
        if (!test.follow(step)) throw Error('Unreachable suggestion');
      test.hardDrop();
      const lines = test.lock();
      const actual = profile(played),
        alternative = profile(test);
      const lower = actual.height - alternative.height;
      const holes = actual.holes - alternative.holes;
      // A later arrival of garbage can change height and hole count.
      // Lines alone are evaluated before garbage is applied.
      const samePressure =
        !event.rescued && before.pending === event.blocked + event.rise;
      let weight = 0,
        reason = '';
      if (!test.dead && lines > event.lines) {
        weight = 100 + lines - event.lines;
        reason = tr`這一手原本能消 ${lines} 行`;
      } else if (event.rescued && !test.dead && !test.rescued) {
        weight = 60;
        reason = tr('這手能省下護盾');
      } else if (!test.dead && samePressure && lines === event.lines) {
        if (played.dead) {
          weight = 90;
          reason = tr('這手能避開堆頂');
        } else if (lower >= 2 && holes >= 0) {
          weight = 20 + lower;
          reason = tr`可少堆 ${lower} 層`;
        } else if (holes > 0 && lower >= 0) {
          weight = holes;
          reason = tr`可少留 ${holes} 個空洞`;
        }
      }
      if (weight > 0 && weight >= (this.best?.weight ?? 0)) {
        const steps =
          guide.path
            .map(arrow)
            .join(' ') + ' ' + tr('直落');
        this.best = {
          ...at,
          weight,
          text: stamp + ' · ' + reason,
          steps,
          guide,
          event,
          atLock: left,
          actual,
          alternative,
        };
      }
    }
    if (!played.dead) this.capture(boards, left);
  }
  result() {
    return (
      this.best ??
      this.last ?? { ...this.current, text: tr('這手還沒落定'), steps: '' }
    );
  }
}
