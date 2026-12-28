import { tr } from './lang.js';
import { suggest, W, H } from './board.js';
import { arrow } from './retry.js';
import { earn, goalRows, goals, stars, savedStars } from './goals.js';

export const difficulties = ['練習', '一般', '高手'];
const key = (level) => 'orbit-clash.v1.best.' + level;
const sessionBest = [0, 0, 0];

export function bestScore(level) {
  try {
    const value = Number(localStorage.getItem(key(level)));
    if (Number.isSafeInteger(value) && value > sessionBest[level])
      sessionBest[level] = value;
  } catch {
    /* A private browser can disable local storage. */
  }
  return sessionBest[level];
}
export function saveScore(level, score) {
  if (score <= bestScore(level)) return false;
  sessionBest[level] = score;
  try {
    localStorage.setItem(key(level), String(score));
  } catch {
    /* Keep the session record. */
  }
  return true;
}

export function verdict([player, bot]) {
  if (player.dead && bot.dead) return tr('雙方同時堆頂');
  if (player.dead) return tr('你的方塊堆頂了');
  if (bot.dead) return tr('對手堆頂');
  const diff = player.score - bot.score;
  return !diff
    ? tr('時間到，雙方同分')
    : diff > 0
      ? tr`時間到，領先 ${diff} 分`
      : tr`時間到，落後 ${-diff} 分`;
}

export function starLabel(level) {
  return ' ' + stars(savedStars(level));
}
export function scorecard(player, level, won) {
  const list = document.createElement('div');
  list.className = 'goals';
  for (const goal of goalRows(level, player, earn(level, player, won))) {
    const row = document.createElement('span');
    row.className = goal.done ? (goal.fresh ? 'done fresh' : 'done') : goal.kept ? 'kept' : '';
    row.textContent = (goal.done || goal.kept ? '★ ' : '☆ ') + goal.name + '　' + (goal.kept && !goal.done ? tr('已達成') : goal.progress);
    list.append(row);
  }
  return list;
}
export function summary(player, level) {
  const pb = saveScore(level, player.score);
  return (
    tr`最高 ${player.bestCombo} 連擊` +
    '　' +
    (pb ? tr`個人新高 ${bestScore(level)}` : tr`最佳 ${bestScore(level)}`)
  );
}

// The top six rows of the stack zone: guidance comes back, visibly.
export const tall = (b) => b.grid.slice(0, 7).some((row) => row.some(Boolean));
// One-tap alignment teaches the first five rows, then only returns in
// trouble. It stays until the stack is properly down, so it never flickers.
export const needsHelp = (b, before) =>
  b.cleared < 5 ||
  b.grid[8].some(Boolean) ||
  tall(b) ||
  (before && b.grid[11].some(Boolean));
export function createSolo() {
  const lesson = document.querySelector('#lesson');
  const place = document.querySelector('#place-guide');
  const align = document.querySelector('#align-guide');
  const bar = document.querySelector('#personal');
  const prompt = document.querySelector('#opening');
  const markers = document.querySelector('#landing');
  let previous,
    standard = false,
    practice = false,
    shielded = false,
    enabled = false,
    helping = true,
    warned = false;
  let suggestedButton, returnTurn, previousBar;
  function highlight(action) {
    suggestedButton?.classList.remove('suggested');
    suggestedButton = action
      ? document.querySelector('nav [data-action="' + action + '"]')
      : null;
    suggestedButton?.classList.add('suggested');
  }
  function openingText() {
    return [
      practice ? '你是藍方 · 半速' : '你是藍方',
      ...(standard ? ['前 10 手落得較慢'] : []),
      ...(enabled
        ? ['點「放進金框」', '拼滿一行得分']
        : standard
          ? ['金框是建議落點', '疊高時會再出現']
          : ['操作後開始計時', '點預覽換塊一次']),
      ...(shielded ? ['護盾 ×1 堆頂救一次'] : []),
    ]
      .map((line) => tr(line))
      .join('\n');
  }
  function setHints(active) {
    enabled = active;
    prompt.textContent = openingText();
    lesson.hidden = !enabled;
    previous = null;
    highlight(null);
    markers.replaceChildren();
    bar.textContent = active
      ? tr('金框提示')
      : tr('練習') + ' · ' + tr`個人最佳 ${bestScore(0)}`;
  }
  function reset(mode, level, hints) {
    returnTurn = null;
    helping = true;
    standard = mode === 1 && level === 1;
    practice = mode === 1 && level === 0;
    shielded = mode === 1 && level < 2;
    enabled = mode === 1 && level === 0 && hints;
    lesson.hidden = !enabled;
    previous = null;
    highlight(null);
    markers.replaceChildren();
    bar.hidden = mode !== 1;
    bar.textContent =
      mode === 1
        ? tr(difficulties[level]) + ' · ' + tr`個人最佳 ${bestScore(level)}`
        : '';
    prompt.textContent =
      mode === 1 ? openingText() : mode === 2 ? tr('任一玩家操作後開始計時') : '';
    prompt.classList.toggle('one', mode === 1);
    prompt.hidden = !mode;
  }
  function render(b, playing) {
    if (returnTurn && b.index !== returnTurn) {
      returnTurn = null;
      bar.textContent = previousBar;
    }
    // Say what an incoming attack means while it can still be answered.
    const alarm = playing && !returnTurn && b.pending && !b.dead;
    if (alarm) {
      const text = tr`⚠ 來襲 ${b.pending} 行 · 這手雙消或連消可抵銷`;
      if (bar.textContent !== text) bar.textContent = text;
      warned = true;
    } else if (warned) {
      warned = false;
      previous = null;
      if (!returnTurn && playing) bar.textContent = tr('雙消或連消自動攻擊');
    }
    const preview = standard && (b.index <= 10 || tall(b));
    if ((!enabled && !preview) || !playing || b.dead) {
      if (previous) {
        markers.replaceChildren();
        highlight(null);
        if (standard && playing && !returnTurn && !alarm)
          bar.textContent = tr('正常落速 · 雙消或連消自動攻擊');
        previous = null;
      }
      return;
    }
    if (
      previous &&
      previous.index === b.index &&
      previous.x === b.x &&
      previous.y === b.y &&
      previous.shape === b.shape
    )
      return;
    previous = { index: b.index, x: b.x, y: b.y, shape: b.shape };
    // After first clear, alignment and lock are two distinct actions.
    const graduated = b.cleared > 0;
    const guide = suggest(b);
    const move = guide.path[0];
    if (enabled) {
      if (place.hidden !== graduated) {
        place.disabled = place.hidden = graduated;
      }
      helping = needsHelp(b, helping);
      if (align.hidden === graduated) align.hidden = !graduated;
      if (align.disabled === helping) {
        align.disabled = !helping;
        align.textContent = tr(helping ? '對準金框' : '換你放');
      }
      const title = document.querySelector('#lesson-title'),
        tip = document.querySelector('#lesson-tip');
      const status = graduated
        ? tr`消 ${b.cleared} 行 · 已送 ${b.attacks} 行`
        : tr('拼滿一整行');
      const instruction = graduated
        ? !helping
          ? tr('跟著金框放，疊高再幫你對準')
          : move
          ? tr('先對準，再按「直落」')
          : tr('已對準，按「直落」')
        : tr('連點到首消，每次放一塊');
      if (title.textContent !== status) title.textContent = status;
      if (tip.textContent !== instruction) tip.textContent = instruction;
    }
    highlight(
      !move ? 'drop' : move.turn ? 'spin' : move.dx < 0 ? 'left' : 'right',
    );
    markers.replaceChildren();
    guide.shape.forEach((row, j) =>
      row.forEach((v, i) => {
        if (!v) return;
        const cell = document.createElement('i');
        cell.style.left = ((guide.x + i) * 100) / W + '%';
        cell.style.top = ((guide.y + j) * 100) / H + '%';
        markers.append(cell);
      }),
    );
    const steps = guide.path
      .map(arrow)
      .join(' ');
    if (returnTurn || alarm) return;
    bar.textContent =
      (preview
        ? b.index <= 10
          ? tr`第 ${b.index}/10 手`
          : tr('疊高了 · 金框提示')
        : graduated
          ? tr('雙消或連消自動攻擊')
          : tr('金框提示')) +
      (guide.lines ? ' · ' + tr`可消 ${guide.lines} 行` : '') +
      '　' +
      steps +
      (steps ? '　' : '') +
      tr('直落');
  }
  return {
    get helping() {
      return helping;
    },
    reset,
    render,
    setHints,
    rewind(b, steps) {
      previousBar = bar.textContent;
      returnTurn = b.index;
      prompt.hidden = true;
      bar.textContent = tr`回到第 ${b.index} 手` + '　' + (steps || tr('操作後繼續'));
    },
    begin() {
      prompt.hidden = true;
    },
    finish() {
      lesson.hidden = true;
      highlight(null);
      bar.textContent = '';
    },
  };
}
