import { tr } from './lang.js';
// Read-only broadcast side quest. No simulated moves or random draws.
import { H, W } from './board.js';

function objective(b) {
  if (b.pending)
    return { kind: 'guard', target: b.pending, title: tr`守住 +${b.pending}` };
  const roof = b.grid.findIndex((row) => row.some(Boolean));
  if (roof < 0) return null;
  if (roof <= 4) return { kind: 'survive', target: 3, title: tr('撐過 3 手') };
  // Track one particular row. Equal gaps prefer the top, most accessible one.
  let row = roof,
    missing = W;
  b.grid.forEach((cells, y) => {
    const gaps = cells.filter((v) => !v).length;
    if (gaps < missing) {
      missing = gaps;
      row = y;
    }
  });
  return {
    kind: 'dig',
    row,
    target: missing,
    title: tr(b.grid[row].includes(8) ? '破灰牆' : '補滿一行'),
  };
}
export function createStory() {
  let task = null,
    next = 0;
  return (boards, events, time) => {
    if (!events) return task;
    const diff = boards[0].score - boards[1].score;
    const side = diff > 0 ? 1 : 0;
    if (task?.done) {
      if (time < next) return task;
      task = null;
    }
    if (task) {
      const b = boards[task.side],
        hit = events[task.side];
      if (hit) {
        task.moves++;
        let success = false;
        if (task.kind === 'guard') success = !b.dead;
        if (task.kind === 'survive') success = task.moves === 3 && !b.dead;
        if (task.kind === 'dig') {
          success = hit.rows.includes(task.row);
          // Clearing lower rows pulls this one down; incoming garbage lifts it.
          task.row += hit.rows.filter((y) => y > task.row).length - hit.rise;
          if (!success && task.row >= 0 && task.row < H)
            task.remaining = b.grid[task.row].filter((x) => !x).length;
        }
        if (success || b.dead || task.moves >= 5 || task.row < 0) {
          task = { ...task, done: true, success: success && !b.dead };
          next = time + 1300;
          return task;
        }
      }
      if (side !== task.side || !diff) task = null;
    }
    if (!task && time >= next && Math.abs(diff) >= 100) {
      const goal = objective(boards[side]);
      if (goal) task = { ...goal, side, moves: 0, remaining: goal.target };
    }
    return task;
  };
}
export function episode(goal) {
  if (!goal) return '';
  const progress = goal.done
    ? goal.success
      ? tr('達成 ✓')
      : tr('未達成')
    : goal.kind === 'dig'
      ? tr`缺${goal.remaining}格 · ${5 - goal.moves}手`
      : goal.kind === 'guard'
        ? tr('下一手')
        : goal.moves + ' / 3';
  return goal.title + '\n' + progress;
}
export function streakAfter(previous, result) {
  if (result < 0) return 0;
  const sign = result === 0 ? 1 : -1;
  return sign * (Math.sign(previous) === sign ? Math.abs(previous) + 1 : 1);
}
