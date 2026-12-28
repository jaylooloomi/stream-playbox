import { lens, pickup, shot, type Shot } from './director';
import { nextSeed, closeGuess } from './quiz';
import { decode, encode, maxBytes } from './artwork';
import { afterDragTap } from './tap';
import { menu, recipe } from './recipes';
import { languagePicker } from '../i18n/tr';
import { addGloss, gloss, localize, named, tr } from './lang';
import { Sketch } from './sketch';
import { flavors } from './flavors';
import { showBook } from './bookDialog';
import { Book, Practice, grade, thumbnail } from './book';
import { quiz, readSeed, quizLink, quizFrame, count, seconds } from './quiz';
import { Trail, opening, reviewCard } from './bloom';
import { reward, GuessRun, personalBest, saveCard } from './result';
import { SandSound } from './sound';
import { letters } from './letters';
import { Sand, SIZE } from './sand';
import { studio } from './render';
import { animate, choreograph, handwriting, sampleKnots, Trace, type Sample } from './path';

localize();
const el = <T extends Element>(q: string) => document.querySelector<T>(q)!;
let settle = 24;
const sound = new SandSound();
el('footer').append(languagePicker());
const audioButton = el<HTMLButtonElement>('#sound'),
  timer = el<HTMLElement>('#timer');
let switching = false;
audioButton.onclick = async () => {
  // The first opt-in loads a module. Ignore a second click until it settles.
  if (switching) return;
  switching = true;
  try {
    const on = await sound.toggle();
    audioButton.textContent = tr(on ? '有聲' : '靜音');
    audioButton.setAttribute('aria-pressed', String(on));
  } catch {
    audioButton.textContent = tr('無音效');
    audioButton.disabled = true;
  } finally {
    switching = false;
  }
};
const mix = el<HTMLDialogElement>('#mix');
const track = el<HTMLSelectElement>('#music');
const rain = el<HTMLInputElement>('#rain');
el<HTMLButtonElement>('#mixOpen').onclick = () => mix.showModal();
track.onchange = () => {
  sound.setTrack(Number(track.value));
  if (!sound.enabled) audioButton.click();
};
rain.onchange = () => {
  sound.setRoom(rain.checked);
  if (!sound.enabled && rain.checked) audioButton.click();
};
window.addEventListener('sand-audio-error', () => {
  audioButton.textContent = tr('音軌異常');
});
const view = studio(el('section'), () => {
    settle = 24;
  }),
  sand = new Sand();
const taste = el<HTMLSelectElement>('#taste'),
  speed = el<HTMLSelectElement>('#speed');
const run = new GuessRun(),
  save = el<HTMLButtonElement>('#save');
const play = el<HTMLButtonElement>('#play'),
  again = el<HTMLButtonElement>('#again');
const output = el<HTMLElement>('output'),
  hint = el('aside'),
  seal = el<HTMLElement>('#seal'),
  svg = el('svg');
taste.add(new Option(tr('口味輪播'), '-1'));
flavors.forEach(([name], i) => taste.add(new Option(tr(name), String(i))));
const names = Object.keys(letters);
const book = new Book(names);
const dialog = el<HTMLDialogElement>('#book');
const retry = el<HTMLButtonElement>('#retry');
let practice = new Practice();
const modes = [...document.querySelectorAll('#modes button')];
type Mode = 'show' | 'trace' | 'guess' | 'draw' | 'loop';
let mode: Mode = 'show',
  choice = 0,
  round = 0,
  paused = false,
  elapsed = 0,
  pace = 1;
let name = '',
  strokes: Sample[][] = [],
  path: Sample[] = [],
  trace: Trace | undefined;
let strokeIndex = 0,
  answered = false,
  flavor = -1;
let lastGrain: Sample | undefined;
const starts = new Map<Sample, Sample[]>();
let pointer: number | undefined;
let sweeping = false;
let lastTouch = { x: 0, y: 0 };
let page = 0;
const params = new URLSearchParams(location.search);
const requested = readSeed(params.get('quiz'));
let seed = requested ?? Math.floor(Math.random() * 4294967296);
let questions = quiz(seed);
let question = 0,
  quizTime = 0,
  correct = 0,
  total = 0,
  summary = false;
const counter = el('#number'),
  clock = el('#clock'),
  sum = el('#total');
const flower = el<HTMLElement>('#flower');
const trail = new Trail();
const keeps = el<HTMLElement>('#keeps');
const recap = el<HTMLElement>('#recap');
const next = el<HTMLButtonElement>('#next');
const prize = el<HTMLElement>('#prize');
const price = el<HTMLElement>('#prize strong');
const priceBar = el<HTMLElement>('#prize i');
let lastPrice = -1,
  pointerHint: HTMLElement | undefined;
function showPrice(points: number) {
  if (lastPrice === points) return;
  lastPrice = points;
  price.textContent = '✓  ' + tr`+${points} 分`;
  priceBar.style.transform = 'scaleX(' + Math.min(1, points / 100) + ')';
}
function costProgress() {
  return near ? 0.5 + (0.5 * elapsed) / path.length : elapsed / path.length;
}
function finishFlower() {
  const stamp = trail.finish();
  if (!stamp) return;
  flower.dataset.stamp = stamp;
  flower.dataset.emblem = opening[stamp].symbol;
  const keep = flower.cloneNode(true) as HTMLElement;
  keep.removeAttribute('id');
  keep.className = 'kept';
  keeps.append(keep);
  if (keeps.childElementCount > trail.keeps.length) keeps.firstElementChild!.remove();
  finale?.remove();
  finale = keep.cloneNode(true) as HTMLElement;
  finale.className = 'kept finale';
  el('section').append(finale);
  recap.replaceChildren(...trail.attempts.map(reviewCard));
  el<HTMLElement>('nav').hidden = prize.hidden = true;
  recap.hidden = next.hidden = false;
}
// The finished flower blooms over the tray, then leaves for the shelf.
let finale: HTMLElement | undefined;
// Hand the winning card's sugar to its petal with one composited sprite.
function fly(from: HTMLElement) {
  if (still.matches) return;
  const a = from.getBoundingClientRect(),
    b = flower.getBoundingClientRect();
  const drop = document.createElement('i');
  drop.className = 'drop';
  drop.style.setProperty('--flavor', flavors[flavor][1]);
  drop.style.left = a.left + a.width / 2 + 'px';
  drop.style.top = a.top + a.height / 2 + 'px';
  document.body.append(drop);
  const x = b.left + b.width / 2 - a.left - a.width / 2,
    y = b.top + b.height / 2 - a.top - a.height / 2;
  drop.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.3)' },
      { transform: 'translate(-50%,-50%) scale(1.35) rotate(40deg)', offset: 0.28 },
      // Arc past the end of the bar. Leave the earned points readable.
      {
        transform: `translate(calc(-50% + ${x * 0.6 + a.width * 0.72}px),calc(-50% + ${y * 0.66}px)) scale(.95) rotate(190deg)`,
        offset: 0.68,
      },
      { transform: `translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(.4) rotate(300deg)` },
    ],
    { duration: 720, easing: 'cubic-bezier(.45,0,.7,1)' },
  ).onfinish = () => drop.remove();
}
// Show the record from the first question, so every hit moves toward it.
let record = 0;
function showTotal() {
  const chase = document.createElement('small');
  chase.textContent = record && total <= record ? tr`最佳 ${record}` : record ? tr('新紀錄') : '';
  sum.replaceChildren(tr`${total} 分`, chase);
  sum.classList.toggle('ahead', !!record && total > record);
}
const petals = Array.from({ length: count }, (_, i) => {
  const petal = document.createElement('i');
  petal.style.setProperty('--turn', i * 60 + 'deg');
  flower.append(petal);
  return petal;
});
function openPetal(win: boolean) {
  const petal = petals[question];
  petal.style.setProperty('--flavor', flavors[flavor][1]);
  petal.className = win ? (run.streak > 1 ? 'candied chain' : 'candied') : 'sugar';
  if (question === count - 1) flower.className = win ? 'bloom crown' : 'bloom';
}
const copy = el<HTMLButtonElement>('#copy');
const newSet = () => {
  seed = nextSeed(seed);
  questions = quiz(seed);
  question = correct = total = 0;
};
copy.onclick = async () => {
  const link = quizLink(location.href, seed);
  try {
    await navigator.clipboard.writeText(link);
    copy.textContent = tr('已複製 ✓');
    setTimeout(() => (copy.textContent = tr('複製同題連結')), 2000);
  } catch {
    window.prompt(tr('複製六題挑戰連結'), link);
  }
};

const pageButton = el<HTMLButtonElement>('#page');
pageButton.onclick = () => {
  page = (page + 1) % Math.ceil(names.length / 6);
  choice = page * 6;
  start();
};
const buttons = ['輪播', ...names].map((label, i) => {
  const b = document.createElement('button');
  b.dataset.name = label;
  b.textContent = i ? label : tr(label);
  if (i && gloss(label)) {
    b.title = gloss(label);
    addGloss(b, label);
  }
  b.onclick = () => {
    if (mode === 'guess') {
      if (!answered && !paused) answer(label);
      return;
    }
    if (mode === 'trace' && i === 0) {
      openBook();
      return;
    }
    choice = i - 1;
    start();
  };
  el('nav').insertBefore(b, pageButton);
  return b;
});
const prompt = el<HTMLElement>('#prompt');
let near = '';
const bonus = el<HTMLElement>('#bonus');
function mark(type: string, symbol: string) {
  prompt.textContent = symbol;
  prompt.dataset.mark = type;
}
function answer(label: string) {
  if (near && near === label) return;
  if (!near && closeGuess(name, label)) {
    near = label;
    pointerHint?.classList.remove('tap-here');
    bonus.hidden = true;
    const pick = buttons.find((b) => b.dataset.name === label)!;
    pick.disabled = true;
    pick.classList.add('near');
    mark('near', '≈');
    sound.cue('near');
    showPrice(reward(costProgress()));
    output.textContent = tr('差一點 · 再猜一次');
    return;
  }
  if (label) {
    const hit = label === name;
    mark(hit ? 'win' : 'miss', hit ? '✓' : '×');
    sound.cue(hit ? 'win' : 'miss');
  } else mark('reveal', name);
  const gold = !bonus.hidden && !near;
  bonus.hidden = true;
  answered = true;
  delete document.body.dataset.late;
  timer.hidden = true;
  const win = label === name;
  const earned = run.submit(win, costProgress(), gold);
  trail.attempts.push({
    name,
    choices: questions[question].choices,
    picked: label,
    points: earned,
    near: !!near,
  });
  showPrice(earned);
  prize.dataset.result = win ? 'hit' : 'miss';
  if (!label) prize.dataset.result = 'late';
  if (!win) price.textContent = label ? '×  ' + tr('0 分') : '✦  ' + name;
  pointerHint?.classList.remove('tap-here');
  openPetal(win);
  if (win)
    ripple(
      path[Math.min(Math.floor(elapsed), path.length - 1)],
      0.8 + Math.min(run.streak, 6) * 0.07,
      '#ffd65c',
    );
  total += earned;
  if (win) {
    correct++;
    fly(buttons.find((b) => b.dataset.name === name)!);
  }
  const best = personalBest('guess', run.total);
  showTotal();
  clock.textContent = tr(win ? '答對了' : label ? '答錯了' : '時間到');

  output.textContent = win
    ? tr`猜中「${named(name)}」 +${earned} 分 · ${gold ? tr('★ +25 已計入') : tr`${run.streak} 連中`}`
    : tr`${tr(label ? '再試一次' : '時間到')} · 答案是「${named(name)}」`;
  hint.textContent = tr`連勝最佳 ${best} 分 · 寫完換題`;
  buttons.forEach((b) => {
    b.disabled = true;
    b.classList.toggle('win', win && b.dataset.name === name);
    b.classList.toggle('miss', !!label && !win && b.dataset.name === label);
    b.setAttribute('aria-pressed', String(b.dataset.name === name));
    b.classList.toggle('active', b.dataset.name === name);
  });
}
const sketch = new Sketch();
let sweets = false;
function showSweets() {
  sweets = true;
  lap = 0;
  mode = 'loop';
  start();
}
const palette = el<HTMLElement>('#palette');
const undo = el<HTMLButtonElement>('#undo');
const redo = el<HTMLButtonElement>('#redo');
const brush = el<HTMLSelectElement>('#brush');
const ink = new Map<Sample, number>();
let selected = 0,
  lap = 0;
const swatches = flavors.map(([title, base, accent], i) => {
  const b = document.createElement('button');
  b.title = tr(title);
  b.setAttribute('aria-label', tr(title));
  b.style.setProperty('--base', base);
  b.style.setProperty('--accent', accent);
  b.onclick = () => {
    selected = i;
    drawStatus();
  };
  palette.append(b);
  return b;
});
function drawStatus() {
  const empty = !sketch.lines.length;
  swatches.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)));
  document.body.style.setProperty('--sugar', flavors[selected][1]);
  undo.disabled = !sketch.canUndo;
  redo.disabled = !sketch.canRedo;
  again.disabled = play.disabled = save.disabled = empty;
  hint.textContent = empty ? tr('在盤上寫字或畫圖，點一下就能落砂') : '';
  output.textContent = sketch.full
    ? tr('砂盤已滿 · 可復原或循環展演')
    : tr`${tr(flavors[selected][0])} · ${sketch.lines.length} 筆 · 本頁暫存`;
}
const examples = el<HTMLSelectElement>('#examples');
menu.forEach((name, i) => examples.add(new Option(tr(name), String(i))));
examples.add(new Option(tr('甜點輪播'), '-1'));
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = '.json,application/json';
fileInput.onchange = async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file || mode !== 'draw' || sketch.active) return;
  const original = sketch.lines;
  try {
    if (file.size > maxBytes) throw Error('File too large');
    const lines = decode(await file.text());
    if (mode !== 'draw' || sketch.active || original !== sketch.lines) return;
    sketch.commit(lines);
    sketch.redraw(sand);
    settle = 24;
    drawStatus();
    output.textContent = tr('已開啟 · 可按復原回到上一幅');
  } catch {
    if (mode === 'draw' && original === sketch.lines) output.textContent = tr('無法開啟，請選擇有效的作品檔');
  }
};
examples.onchange = () => {
  const action = examples.value;
  const index = Number(action);
  examples.value = '';
  if (sketch.active || mode !== 'draw') return;
  if (action === 'import') return fileInput.click();
  if (action === 'export') {
    if (!sketch.lines.length) {
      output.textContent = tr('先畫一筆或選擇甜點範本');
      return;
    }
    const link = document.createElement('a');
    link.download = 'sugar-' + Date.now() + '.sugar.json';
    link.href = URL.createObjectURL(new Blob([encode(sketch.lines)], { type: 'application/json' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    return;
  }
  if (index === -1) {
    showSweets();
    return;
  }
  sketch.commit(recipe(index));
  sketch.redraw(sand);
  settle = 24;
  drawStatus();
};
function historyEdit(action: 'undo' | 'redo' | 'clear') {
  if (mode !== 'draw' || sketch.active) return;
  sketch[action]();
  sketch.redraw(sand);
  settle = 24;
  drawStatus();
}
undo.onclick = () => historyEdit('undo');
redo.onclick = () => historyEdit('redo');
function setupDrawing() {
  const edit = mode === 'draw';
  palette.hidden = !edit;
  el<HTMLElement>('#tools').hidden = !edit;
  speed.hidden = edit;
  taste.hidden = true;
  again.textContent = tr(edit ? '清盤' : '回畫盤');
  save.hidden = !edit;
  play.hidden = false;
  if (edit) {
    sketch.redraw(sand);
    play.textContent = tr('循環展演');
    save.onclick = () => {
      view.draw(sand.height, undefined, sand);
      saveCard(view.canvas, '自由創作', tr`${sketch.lines.length} 筆`, null, tr('手作'));
    };
    drawStatus();
  } else {
    lap++;
    play.textContent = tr('暫停');
    const source = sweets ? new Sketch() : sketch;
    const dessert = (lap - 1) % menu.length;
    if (sweets) source.commit(recipe(dessert));
    strokes = source.playback();
    path = animate(strokes);
    starts.clear();
    strokes.forEach((stroke, i) => {
      starts.set(stroke[0], stroke);
      ink.set(stroke[0], source.lines[i].tint);
    });
    output.textContent =
      tr`${tr(sweets ? menu[dessert] : '我的作品')} · 第 ${lap} 回 · ${strokes.length} 筆`;
    hint.textContent = '';
  }
}
let plan: Shot;
let take = 0,
  showTime = 0,
  lastPhase = -1;
let lastBar = 500;
// One ring of light through the real grains. Gold rewards a hit from the
// blade tip. The finished character answers in its own flavor.
const waveTime = 0.88;
let calm = 0;
let wave: { x: number; y: number; age: number; force: number; color: string } | undefined;
function ripple(from: Sample, force: number, color: string) {
  if (!still.matches) wave = { x: from.x, y: from.y, age: 0, force, color };
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
function start() {
  sketch.finish();
  ink.clear();
  trace = undefined;
  play.disabled = again.disabled = save.disabled = false;
  const custom = mode === 'draw' || mode === 'loop';
  el<HTMLElement>('nav').hidden = custom;
  palette.hidden = el<HTMLElement>('#tools').hidden = true;
  document.body.classList.toggle('drawing', custom);

  settle = 24;
  pointer = undefined;
  sweeping = false;
  paused = false;
  document.body.classList.remove('paused');
  wave = undefined;
  calm = 0;
  view.ripple(0, 0, 0, 0, '#fff');
  elapsed = 0;
  answered = false;
  strokeIndex = 0;
  practice = new Practice();
  retry.hidden = true;
  pace = 0.9 + Math.random() * 0.2;
  sand.clear();
  save.hidden = true;
  seal.hidden = true;
  svg.replaceChildren();
  const guessing = mode === 'guess',
    writing = mode === 'trace';
  quizTime = 0;
  showTime = 0;
  lastPhase = -1;
  sand.rolling = guessing || mode === 'show';
  near = '';
  bonus.hidden = true;
  prompt.hidden = !guessing;
  delete prompt.dataset.mark;
  prompt.textContent = '?';
  summary = false;
  el<HTMLElement>('#rack').hidden = !guessing;
  next.hidden = recap.hidden = true;
  prize.hidden = false;
  delete prize.dataset.result;
  delete document.body.dataset.opening;
  pointerHint?.classList.remove('tap-here');
  pointerHint = undefined;
  document.body.classList.toggle('quiz', guessing);
  el<HTMLElement>('#round').hidden = copy.hidden = !guessing;
  if (guessing) {
    if (question === 0) {
      trail.attempts.length = 0;
      delete flower.dataset.stamp;
      delete flower.dataset.emblem;
      if (trail.last) document.body.dataset.opening = trail.last;
      flower.className = '';
      flower.dataset.shape = String(seed % 3);
      for (const petal of petals) petal.className = '';
    }
    petals[question].className = 'bud';
  }
  counter.textContent = tr`第 ${question + 1} / ${count} 題`;
  if (guessing) {
    lastPrice = -1;
    showPrice(100);
  }
  if (guessing && !question) record = personalBest('set', 0);
  showTotal();
  delete output.dataset.goal;
  delete document.body.dataset.late;
  document.querySelector('.drop')?.remove();
  finale?.remove();
  finale = undefined;
  clock.textContent = tr`${seconds} 秒`;
  timer.hidden = !guessing;
  lastBar = 500;
  timer.style.transform = 'scaleX(1)';
  document.body.classList.toggle('writing', writing);
  if (custom) {
    setupDrawing();
    return;
  }
  if (writing && choice < 0) choice = round % names.length;
  buttons[0].id = writing ? 'bookLink' : '';
  buttons[0].textContent = tr(writing ? '印譜' : '輪播');
  const current = questions[question];
  name = guessing ? current.name : names[choice < 0 ? round % names.length : choice];
  flavor =
    +taste.value < 0
      ? flavor < 0
        ? 0
        : (flavor + 1 + Math.floor(Math.random() * (flavors.length - 1))) % flavors.length
      : +taste.value;

  if (guessing && !question && trail.last) flavor = opening[trail.last].flavor;
  const [title, color, accent, fleck] = flavors[flavor];
  view.flavor(color, accent, fleck);
  document.body.style.setProperty('--sugar', color);
  strokes = guessing ? sampleKnots(current.knots) : handwriting(letters[name]);
  path = sand.rolling ? choreograph(strokes) : animate(strokes);
  sand.prepare(strokes);
  if (sand.rolling) sand.prime(path[0]);
  plan = shot(name, strokes, path, take++);
  starts.clear();
  for (const stroke of strokes) starts.set(stroke[0], stroke);
  trace = undefined;
  page = choice < 0 ? Math.floor((round % names.length) / 6) : Math.floor(choice / 6);
  pageButton.hidden = guessing;
  pageButton.textContent = page === Math.ceil(names.length / 6) - 1 ? '↺' : '›';
  buttons.forEach((b, i) => {
    const key = current.choices.indexOf(b.dataset.name!) + 1;
    b.dataset.key = String(key);
    b.style.order = guessing ? String(key) : '';
    b.classList.remove('miss', 'near', 'win', 'invite');
    b.style.setProperty('--delay', key * 0.115 + 's');
    if (guessing && key) b.classList.add('invite');
    if (guessing && key) b.setAttribute('aria-label', key + ' ' + named(b.dataset.name!));
    else b.removeAttribute('aria-label');
    b.hidden = guessing ? !key : i !== 0 && Math.floor((i - 1) / 6) !== page;
    b.disabled = false;
    b.setAttribute('aria-pressed', String(!guessing && choice === i - 1));
    b.classList.toggle('active', !guessing && choice === i - 1);
  });
  if (guessing) {
    for (const effect of el('nav').getAnimations({ subtree: true })) effect.currentTime = 0;
  }
  speed.hidden = writing || guessing;
  taste.hidden = guessing;
  play.hidden = writing;
  play.textContent = tr('暫停');
  again.textContent = tr(guessing ? '新題組' : '重寫');
  output.textContent = guessing
    ? run.streak
      ? '✦  ' + tr`${run.streak} 連中`
      : ''
    : tr`第 ${round + 1} 回` + '　·　' + named(name) + '　·　' + tr(title);
  hint.textContent = guessing ? '' : tr('拖曳撥砂 · 點兩下切換全景');
  updateMedals();
  if (writing) nextStroke();
}
function nextStroke() {
  trace = new Trace(strokes[strokeIndex]);
  lastGrain = trace.tip;
  hint.textContent = tr('按住紅點，沿虛線推向空心圈');
  output.textContent = practice.retry
    ? tr`重練第 ${strokeIndex + 1} 筆 · 原本 ${practice.attempts[strokeIndex].score} 分`
    : tr`${named(name)} · 第 ${strokeIndex + 1} / ${strokes.length} 筆` +
      (strokeIndex ? tr` · 均分 ${practice.score}` : '');
  const end = trace.stroke.at(-1)!;
  svg.innerHTML =
    strokes
      .slice(strokeIndex, practice.retry ? strokeIndex + 1 : undefined)
      .map((line, i) => {
        const coords = line
          .filter((_, j) => j % 4 === 0 || j === line.length - 1)
          .map((p) => p.x + ',' + p.y)
          .join(' ');
        return `<polyline points="${coords}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${i ? 'stroke="#8d624025" stroke-width="12"' : 'stroke="#af4933" stroke-width="4" stroke-dasharray="4 10"'}/>`;
      })
      .join('') +
    `<circle cx="${end.x}" cy="${end.y}" r="10" fill="none" stroke="#b73d22" stroke-width="3"/><circle id="tip" r="12" fill="#c33e24" stroke="white" stroke-width="3"/>`;
  updateTip();
}
function updateTip() {
  const tip = el('#tip');
  tip.setAttribute('cx', String(trace!.tip.x));
  tip.setAttribute('cy', String(trace!.tip.y));
}

function updateMedals() {
  buttons.forEach((b, i) => {
    delete b.dataset.medal;
    if (mode !== 'trace') return;
    if (!i) {
      b.setAttribute('aria-label', tr`糖砂印譜，已集 ${book.entries.size} 字`);
      return;
    }
    const record = book.entries.get(names[i - 1]);
    if (!record) return;
    b.dataset.medal = record.score >= 95 ? 'master' : 'done';
    b.setAttribute('aria-label', tr`${named(names[i - 1])}，最佳 ${record.score} 分`);
  });
}
function openBook() {
  showBook(dialog, book, name, (n) => {
    if (n === name && trace) return;
    choice = names.indexOf(n);
    start();
  });
}

// Replay the actual pointer paths, including earlier deviations. Keep the
// omitted stroke empty so its joins can be written again on the same board.
function rebuild(omit = -1) {
  sand.clear();
  sand.prepare(strokes);
  practice.attempts.forEach((attempt, i) => {
    if (i === omit) return;

    let previous = strokes[i][0];
    for (const p of attempt.samples) {
      sand.drag(p, previous);
      previous = p;
    }
  });
  settle = 24;
}
for (const button of [...swatches, undo, redo, again, save, play, retry]) afterDragTap(button);
retry.onclick = () => {
  strokeIndex = practice.weakest;
  practice.retry = true;
  retry.hidden = save.hidden = seal.hidden = play.hidden = true;
  rebuild(strokeIndex);
  nextStroke();
};
function finishStroke() {
  const editing = practice.retry;
  const { improved, previous } = practice.finish(strokeIndex, trace!.score);
  pointer = undefined;
  if (!editing && ++strokeIndex < strokes.length) {
    nextStroke();
    return;
  }
  if (editing && !improved) rebuild();
  trace = undefined;
  svg.replaceChildren();
  const score = practice.score;
  const old = book.entries.get(name)?.score;
  const best = book.record(name, score, () => {
    view.draw(sand.height);
    return thumbnail(view.canvas);
  });
  updateMedals();
  save.hidden = false;
  save.onclick = () => {
    view.draw(sand.height);
    saveCard(view.canvas, name, tr(flavors[flavor][0]), score, seal.textContent!);
  };
  seal.textContent = grade(score);
  seal.hidden = false;
  output.textContent = tr`「${named(name)}」${score} 分 · 最佳 ${best.score} 分`;
  const weak = practice.weakest;
  retry.hidden = practice.attempts[weak].score === 100;
  retry.textContent = tr`重練第 ${weak + 1} 筆 · ${practice.attempts[weak].score} 分`;
  hint.textContent = editing
    ? improved
      ? tr`第 ${strokeIndex + 1} 筆進步 ${practice.attempts[strokeIndex].score - previous!} 分`
      : tr('保留原本較好的筆跡')
    : old === undefined
      ? tr`已收入印譜 · ${book.entries.size} / ${names.length}`
      : score > old
        ? tr`新紀錄 · 進步 ${score - old} 分`
        : tr('點印譜查看收藏');
  play.hidden = false;
  play.textContent = tr('下一字');
}
modes.forEach((b, i) =>
  b.addEventListener('click', () => {
    mode = (['show', 'trace', 'guess', 'draw'] as const)[i];
    modes.forEach((m) => {
      m.classList.toggle('active', b === m);
      m.setAttribute('aria-pressed', String(b === m));
    });
    document.body.classList.remove('clean');
    run.reset();
    question = total = correct = 0;
    start();
  }),
);
taste.onchange = () => {
  if (mode === 'trace' && trace) {
    flavor = +taste.value < 0 ? (flavor + 1) % flavors.length : +taste.value;
    const [, base, accent, fleck] = flavors[flavor];
    view.flavor(base, accent, fleck);
    document.body.style.setProperty('--sugar', base);
    settle = 24;
    return;
  }
  if (mode === 'guess') run.reset();
  start();
};
next.onclick = () => {
  if (mode !== 'guess' || !summary) return;
  round++;
  newSet();
  start();
};
again.onclick = () => {
  if (mode === 'guess' && summary) {
    next.click();
    return;
  }

  if (mode === 'draw') {
    historyEdit('clear');
    return;
  }
  if (mode === 'loop') {
    mode = 'draw';
    start();
    return;
  }
  round++;
  if (mode === 'guess') {
    run.reset();
    newSet();
  }
  start();
};
play.onclick = () => {
  if (mode === 'draw') {
    if (!sketch.lines.length || sketch.active) return;
    sweets = false;
    lap = 0;
    mode = 'loop';
    start();
    return;
  }
  if (mode === 'trace') {
    choice = names.indexOf(book.suggest(name));
    round++;
    start();
    return;
  }
  settle = 24;
  paused = !paused;
  document.body.classList.toggle('paused', paused);
  if (mode === 'guess')
    buttons.forEach((b) => (b.disabled = answered || paused || (!!near && b.dataset.name === near)));
  play.textContent = tr(paused ? '繼續' : '暫停');
  if (mode === 'guess')
    clock.textContent = paused
      ? tr('已暫停')
      : summary
        ? tr('本輪結算')
        : answered
          ? tr('已揭曉')
          : tr`${quizFrame(quizTime, path.length, false).remaining} 秒`;
};
function toggle() {
  document.body.classList.toggle('clean');
  if (document.body.classList.contains('clean') && document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
}

el('#hide').addEventListener('click', toggle);
view.canvas.ondblclick = () => {
  if (mode === 'show' || document.body.classList.contains('clean')) toggle();
};
window.onkeydown = (e) => {
  if (dialog.open || mix.open) return;
  if (mode === 'draw' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    historyEdit(e.shiftKey ? 'redo' : 'undo');
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key.toLowerCase() === 'h' || (e.key === 'Escape' && document.body.classList.contains('clean')))
    toggle();
  if (mode === 'guess') {
    if (summary && e.key === 'Enter') {
      e.preventDefault();
      next.click();
      return;
    }
    if (!answered && !paused && /^[1-6]$/.test(e.key)) answer(questions[question].choices[Number(e.key) - 1]);
    if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      play.click();
    }
    if (e.key.toLowerCase() === 'p') play.click();
  }
};
const position = (e: PointerEvent) =>
  view.point(e.offsetX / view.canvas.clientWidth, e.offsetY / view.canvas.clientHeight);
view.canvas.onpointerdown = (e) => {
  if (pointer !== undefined || sweeping || mode === 'loop' || mode === 'guess') return;
  if (mode === 'draw') {
    if (sketch.full) return;
    sketch.begin(sand, position(e), +brush.value, selected + 1);
    hint.textContent = '';
  }
  if (trace && !trace.begin(position(e))) {
    hint.textContent = tr('從紅點開始，按住再拖曳');
    return;
  }
  settle = 24;
  lastTouch = position(e);
  pointer = e.pointerId;
  view.canvas.setPointerCapture(pointer);
};
view.canvas.onpointerup = (e) => {
  if (mode === 'draw' && pointer === e.pointerId) {
    sketch.move(sand, position(e));
    sketch.finish();
    drawStatus();
    pointer = undefined;
    settle = 24;
  }
};
view.canvas.onlostpointercapture = (e) => {
  if (pointer === e.pointerId) {
    if (mode === 'draw') {
      sketch.finish();
      drawStatus();
    }
    pointer = undefined;
    settle = 24;
  }
};
view.canvas.onpointermove = (e) => {
  if (pointer !== e.pointerId) return;
  settle = 24;
  const p = position(e);
  sound.touch(p.x, p.y, e.timeStamp, sand.load);
  if (mode === 'draw') {
    sketch.move(sand, p);
    return;
  }
  if (mode === 'trace') {
    if (!trace) return;

    trace.move(p, (sample) => {
      practice.current.push(sample);
      sand.drag(sample, lastGrain!);
      lastGrain = sample;
    });
    if (!trace.last) {
      pointer = undefined;
      hint.textContent = tr('偏離筆畫了，從紅點接著寫');
    } else hint.textContent = tr('沿虛線推向空心圈');
    if (trace.done) finishStroke();
    else updateTip();
  } else {
    // Touch movementX can be zero even when the contact moved.
    const dx = p.x - lastTouch.x,
      dy = p.y - lastTouch.y;
    const steps = Math.min(100, Math.ceil(Math.hypot(dx, dy) / 6));
    for (let n = 1; n <= steps; n++) {
      sand.push(lastTouch.x + (dx * n) / steps, lastTouch.y + (dy * n) / steps, dx / steps, dy / steps);
    }
    lastTouch = p;
  }
};

let last = performance.now();
let lost = false;
view.canvas.addEventListener('webglcontextlost', () => {
  lost = true;
  view.idle();
});
view.canvas.addEventListener('webglcontextrestored', () => {
  lost = false;
  last = performance.now();
  settle = 24;
});
document.addEventListener('visibilitychange', () => {
  view.idle();
  settle = 24;
  if (mode === 'draw') {
    sketch.finish();
    drawStatus();
  }
  pointer = undefined;
  last = performance.now();
});
function frame(now: number) {
  const activeSeconds = Math.max(0, (now - last) / 1000);
  const delta = Math.min(0.1, activeSeconds);
  last = now;
  if (document.hidden || lost || ((mode === 'trace' || mode === 'draw' || paused) && settle <= 0)) {
    view.idle();
    requestAnimationFrame(frame);
    return;
  }
  if (settle > 0) settle--;
  if (mode === 'draw') {
    sand.relax();
    const tip = sketch.active?.samples.at(-1);
    view.draw(
      sand.height,
      tip
        ? {
            x: tip.x,
            y: tip.y,
            visible: true,
            angle: sand.angle,
          }
        : undefined,
      sand,
    );
  } else if (mode === 'trace') {
    sand.relax();
    view.draw(
      sand.height,
      trace
        ? {
            x: trace.tip.x,
            y: trace.tip.y,
            angle: sand.angle,
            visible: pointer !== undefined,
          }
        : undefined,
    );
  } else {
    const prev = Math.floor(elapsed);
    const guessing = mode === 'guess',
      final = question === count - 1;
    if (guessing && !paused && !document.hidden) quizTime += activeSeconds;
    const directed = guessing || mode === 'show';
    if (!paused && mode === 'show') {
      // Speed changes only affect the next movement, never rewind laid sugar.
      const moving = showTime >= plan.lead && elapsed < path.length;
      showTime += delta * (moving ? +speed.value * pace : 1);
    }
    const nowAt = guessing ? quizTime : showTime;
    const duration = guessing ? seconds : plan?.lead + path.length / 235;
    const timing = quizFrame(
      quizTime,
      path.length,
      final,
      guessing && final ? plan.sweepTime * 0.72 : plan?.sweepTime,
    );
    const waiting = directed ? Math.max(0, 1 - nowAt / plan.lead) : 0;
    const hold = nowAt - duration;
    if (directed) {
      const progress = Math.min(1, Math.max(0, (nowAt - plan.lead) / (duration - plan.lead)));
      elapsed = progress * path.length;
    } else if (!paused) elapsed += delta * +speed.value * 235 * pace;
    const index = Math.floor(elapsed);
    for (let i = prev; i < Math.min(path.length, index); i++) {
      const p = path[i],
        stroke = starts.get(p);
      if (stroke) {
        if (!directed) sand.refill(stroke, ink.get(p));
      } else if (p.r > 0 || p.side) sand.drag(p, path[i - 1]);
    }
    if (guessing && !answered) {
      const hot =
        (seed + 4) % count === question && !near && Math.abs(elapsed / path.length - plan.key) < 0.075;
      if (bonus.hidden === hot) bonus.hidden = !hot;
      showPrice(reward(costProgress()));
      if (!question && !trail.last && !near) {
        const slot = Math.floor(quizTime / 1.45);
        if (slot < 6 && pointerHint?.dataset.key !== String(slot + 1)) {
          pointerHint?.classList.remove('tap-here');
          pointerHint = buttons.find((b) => b.dataset.key === String(slot + 1));
          pointerHint?.classList.add('tap-here');
        } else if (slot >= 6 && pointerHint) {
          pointerHint.classList.remove('tap-here');
          pointerHint = undefined;
        }
      }
    }
    const p = path[Math.max(0, Math.min(index - 1, path.length - 1))];
    const supply = pickup(waiting, p);
    const after = elapsed - path.length;
    if (mode === 'guess' && !answered) {
      if (after >= 0) answer('');
      else if (!paused) {
        const bar = Math.ceil((-after / path.length) * 500);
        if (bar !== lastBar) {
          timer.style.transform = 'scaleX(' + bar / 500 + ')';
          lastBar = bar;
        }
        const text = tr`${timing.remaining} 秒`;
        if (clock.textContent !== text) clock.textContent = text;
        if (timing.remaining <= 3 && document.body.dataset.late !== String(timing.remaining)) {
          document.body.dataset.late = String(timing.remaining);
          sound.cue('tick', (3 - timing.remaining) / 2);
        }
      }
    }
    if (guessing && final && after >= 0 && !paused && !summary) {
      summary = true;
      finishFlower();
      clock.textContent = tr('本輪結算');
      personalBest('set', total);
      const gap = record - total;
      const figure = document.createElement('b');
      const spoken = document.createElement('span');
      spoken.className = 'spoken';
      spoken.textContent = tr`答案「${named(name)}」`;
      const chasing = record && correct && gap;
      figure.textContent = String(chasing ? (gap > 0 ? gap + 1 : total) : record || total);
      output.replaceChildren(
        spoken,
        tr`答對 ${correct} / ${count} · ${chasing ? (gap > 0 ? tr('差 ') : tr('新紀錄 ')) : record ? tr('最佳 ') : ''}`,
        figure,
        tr(chasing && gap > 0 ? ' 分破紀錄' : ' 分'),
      );
      output.dataset.goal = record && gap < 0 ? 'record' : '';
    }
    const sweepProgress = guessing
      ? timing.sweep
      : mode === 'show'
        ? Math.min(1, Math.max(0, (hold - 2.5) / plan.sweepTime))
        : 0;
    const sweep = directed ? sweepProgress > 0 : after > 550;
    const blade = directed
      ? Math.floor(sweepProgress * (1.45 - 0.45 * sweepProgress) * SIZE)
      : sweep
        ? Math.min(SIZE, Math.floor((after - 550) * 1.55))
        : 0;
    if (answered && !paused) calm = Math.min(1, calm + delta / 0.9);
    const camera =
      directed && !still.matches
        ? lens(plan, elapsed / path.length, waiting, Math.max(0, hold), sweepProgress, calm)
        : undefined;
    if (directed && !paused) {
      const phase = sweep
        ? 4
        : hold >= 0
          ? 3
          : elapsed / path.length >= plan.key - 0.055
            ? 2
            : waiting === 0
              ? 1
              : 0;
      if (phase !== lastPhase) {
        if (phase === 3) ripple(strokes[strokes.length - 1].at(-1)!, 0.85, flavors[flavor][2]);
        sound.cue((['ready', 'land', 'focus', 'seal', 'clear'] as const)[phase], plan.v);
        lastPhase = phase;
      }
      sand.spill.step(sand.height, delta, sand.occupied);
    }
    if (!paused && sound.enabled) {
      const velocity = guessing ? path.length / (duration - plan.lead) : +speed.value * 235 * pace;
      sound.follow(
        now,
        path,
        elapsed,
        velocity,
        sand,
        directed ? plan.lead - nowAt : 0,
        directed ? (guessing && final ? 2.8 : 2.5) - hold : (550 - after) / velocity,
        directed ? plan.sweepTime * (guessing && final ? 0.72 : 1) : SIZE / 1.55 / velocity,
      );
    }
    sweeping = sweep;
    // Keep the last full frame on the compositor once the lens is still.
    if (!wave && !sweep && after >= 0 && settle <= 0 && (directed ? hold : after / 235) >= 0.95) {
      view.idle();
      requestAnimationFrame(frame);
      return;
    }
    if (!paused) view.sample(activeSeconds);
    if (wave && !paused) {
      wave.age += activeSeconds;
      const t = Math.min(1, wave.age / waveTime);
      view.ripple(wave.x, wave.y, 640 * t * (1.35 - 0.35 * t), wave.force * (1 - t * t), wave.color);
      if (t === 1) wave = undefined;
    }
    if (sweep) {
      pointer = undefined;
      sand.sweep(blade);
    } else if (!paused) sand.relax();
    // Lift before retreating to the right. In the quiz the clock stops
    // advancing along the path on reveal, so use the reveal time there.
    const exitTime = directed ? hold : after / 235;
    const t = Math.min(1, Math.max(0, exitTime / 0.48));
    const retreat = t * t * (3 - 2 * t);
    const lift = p.lift ?? Math.min(1, t * 4);
    view.draw(
      directed && !sweep ? sand.surface() : sand.height,
      {
        side: directed && !sweep ? p.side : 1,
        lane: directed && !sweep ? (p.lane ?? 0) * sand.ridge.span : 0,
        x: supply.x + retreat * (SIZE + 30 - p.x),
        gap: supply.gap,
        y: sweep ? blade : supply.y + retreat * 55,
        angle: sand.angle - 0.09 * lift,
        sweep,
        visible: t < 1 || sweep,
        lift: sweep ? 0 : Math.max(waiting, lift),
      },
      mode === 'loop' ? sand : undefined,
      camera,
      directed ? sand.spill : undefined,
      sand.occupied,
      directed && !sweep ? sand.ridge.box : undefined,
    );
    if (blade === SIZE) {
      if (mode !== 'loop') round++;
      if (guessing) {
        if (final) newSet();
        else question++;
      }
      start();
    }
  }
  requestAnimationFrame(frame);
}
if (requested !== undefined || params.get('mode') === 'guess') {
  (modes[2] as HTMLButtonElement).click();
} else if (params.get('mode') === 'sweets' || params.get('mode') === 'draw') {
  (modes[3] as HTMLButtonElement).click();
  if (params.get('mode') === 'sweets') showSweets();
} else start();
if (params.get('clean') === '1') toggle();
requestAnimationFrame(frame);
