import { lobbyUrl } from '../shared/lobby';
import './bubbleRush.css';
import { generateSeed } from '../engine/prng';
import { BubbleAudio } from './audio';
import { CARD_W, dailyKey, dailySeed, drawCard, duelUrl, parseDuel } from './challenge';
import { HOUSE_STYLE, STYLES } from './music';
import { soundtrack } from './soundtrack';
import { Tester } from './tester';
import { BUBBLE_COUNT, BUBBLE_KEYS, LevelKind } from './levels';
import { BubbleScene } from './scene3d';
import { DAILY_KEY, FIND_TOTAL, HOUSE_NAMES, SHAPE_NAMES, markFound, readFound, readInt, readText, streak, week, writeText } from './progress';
import { designLook, freshSeed, lookKey } from './houses';
import { languagePicker, locale, localeTag } from '../i18n/tr';
import { list, localize, tr } from './lang';
import { BubbleSimulation, GameMode, MAX_LIVES, POT_FULL, SimEvent, multiplierFor } from './simulation';

const BEST_LEVEL_KEY = 'pawty_best_bubble_v2'; // v2：難度重調後舊紀錄不可比
const BEST_SCORE_KEY = 'pawty_best_bubble_score_v2';
const MUSIC_KEY = 'bubble_rush_music'; // 0 自動，1 起為 STYLES 順位
/** 十首可選：前五首會隨房子自動搭配，後五首是全站共用配樂引擎的曲目 */
const SONGS = [...STYLES, ...soundtrack.tracks];
const LEARNED_KEY = 'bubble_rush_learned';
const SET_KEY = { music: 'bubble_rush_vol_music', sfx: 'bubble_rush_vol_sfx', shake: 'bubble_rush_vibrate', calm: 'bubble_rush_calm' };
const LAST_LOOK_KEY = 'bubble_rush_last_look';
const MUTE_KEY = 'bubble_rush_muted';

const KIND_TEXT: Record<LevelKind, readonly [string, string]> = {
  classic: [tr('亮就按'), tr('把亮的泡泡全部按掉')],
  waves: [tr('連環燈'), tr('按完一組，馬上再亮一組')],
  memory: [tr('記憶燈'), tr('先記住位置，熄燈後再按')],
  trap: [tr('小心地雷'), tr('有 ✕ 的不要按')],
  chase: [tr('追燈'), tr('一次只亮一顆，跟上它')],
  double: [tr('按兩下'), tr('有兩個點的要按兩次')],
  mix: [tr('混合燈'), tr('✕ 不要按，兩個點的按兩次')],
  blink: [tr('閃爍燈'), tr('燈會忽明忽滅，暗了也算亮著')],
  boss: [tr('魔王關'), tr('打滿四回合，過關補一顆心')],
};

const RANKS: readonly (readonly [number, string])[] = [
  [40, tr('這不是手，是機關槍')], [30, tr('泡泡看到你會自己凹下去')], [22, tr('夜市老闆請你不要再來')],
  [15, tr('手速已超過同桌朋友')], [8, tr('拇指暖機完成')], [0, tr('泡泡：就這？')],
];

/** 每種玩法輸掉時的嘲諷，直播時最容易被觀眾拿來笑 */
const ROAST: Record<LevelKind, string> = {
  classic: tr('全亮著給你按，還是沒按完'), waves: tr('被下一波燈淹沒'), memory: tr('記憶力只剩三秒'),
  trap: tr('在地雷堆裡迷路'), chase: tr('燈跑得比你快'), double: tr('說好的按兩下呢'), mix: tr('兩條規則，腦袋打結'), blink: tr('燈一暗就忘了在哪'), boss: tr('魔王連眼睛都沒眨'),
};

const BOSS_TEXT: readonly (readonly [string, string])[] = [[tr('魔王關'), tr('打滿四回合，過關補一顆心')], [tr('地雷魔王'), tr('每回合都藏著 ✕，過關補一顆心')], [tr('連打魔王'), tr('兩個點的按兩次，過關補一顆心')], [tr('混沌魔王'), tr('✕ 別碰，兩個點的按兩次')]];

/** 本局來源：一般隨機、每日同組、別人下的戰帖 */
type Track = 'normal' | 'daily' | 'duel';

const q = new URLSearchParams(location.search);
const seedParam = Number(q.get('seed'));

function store(key: string, value?: number): number {
  if (value !== undefined) writeText(key, String(value));
  return readInt(key, 0, 999_999_999, 0);
}

document.getElementById('bubble-ui')!.innerHTML = `
  <header class="hud">
    <a class="chip back" id="b-back" href="${lobbyUrl(import.meta.env.BASE_URL)}" aria-label="回遊戲大廳">←<span> 大廳</span></a>
    <div class="stat"><small>關卡</small><b id="h-level">1</b></div>
    <div class="stat"><small>分數</small><b id="h-score">0</b></div>
    <div class="stat lives" id="h-lives"></div>
    <button class="chip" id="b-pause" aria-label="暫停">❚❚</button>
    <div class="timer"><i id="h-time"></i></div>
  </header>
  <div class="banner" id="banner" role="status"><em></em><strong></strong><span></span></div>
  <div class="hp" id="hp" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div class="clutch" id="clutch" aria-hidden="true">千鈞一髮！</div>
  <div class="combo" id="combo"><b></b><span>連擊</span><i></i></div>
  <div class="doors" id="doors" aria-hidden="true" hidden><i></i><i></i><b id="door-name"></b></div>
  <div class="count" id="count" aria-hidden="true"></div>
  <div class="keycaps" id="keycaps" aria-hidden="true" hidden></div>
  <div class="greed" id="greed" aria-hidden="true" hidden></div>
  <div class="floats" id="floats" aria-hidden="true"></div>
  <section class="title" id="title">
    <div class="logo"><h1>啵啵快手機</h1><p>亮哪顆，按哪顆。每次進場換一間房子。</p></div>
    <div class="menu">
      <button class="big" data-mode="challenge"><b id="t-go">開始挑戰</b><span id="t-note">三顆心，看你撐到第幾關</span></button>
      <div class="pair">
        <button data-mode="challenge" data-track="daily"><b>每日挑戰</b><span id="t-daily">今天大家同一組</span></button>
        <button data-mode="zen"><b>紓壓模式</b><span>不計時、不會輸</span></button>
        <button data-mode="auto"><b>自動播放</b><span>讓機器自己一直玩</span></button>
      </div>
      <div class="record" id="record"></div>
      <div class="links"><button id="b-found">圖鑑</button><button id="b-set">設定</button></div>
      <p class="keys">手機直接點，鍵盤用這十顆鍵<br /><kbd>W</kbd><kbd>E</kbd><kbd>R</kbd> <kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><kbd>F</kbd> <kbd>Z</kbd><kbd>X</kbd><kbd>C</kbd></p>
    </div>
  </section>
  <section class="sheet" id="sheet" role="dialog" aria-modal="true" hidden>
    <div class="card">
      <p class="tag" id="s-tag"></p><h2 id="s-head"></h2><p class="rank" id="s-rank"></p>
      <dl id="s-stats"></dl>
      <p class="goal" id="s-goal"></p>
      <div class="found" id="s-found"></div>
      <div class="settings" id="s-settings"></div>
      <button class="big" id="s-go"><b></b></button>
      <div class="row"><button class="ghost" id="s-share">下戰帖</button><button class="ghost" id="s-home">回主畫面</button></div>
      <div class="row"><button class="ghost" id="s-restart">重新開始</button><button class="ghost" id="s-set">設定</button></div>
      <button class="ghost" id="s-report" hidden>複製試玩報告</button>
      <p class="hint" id="s-hint" role="status"></p>
    </div>
  </section>
  <div class="debug" id="debug" hidden></div>`;
localize();

const $ = (id: string): HTMLElement => document.getElementById(id)!;
const el = {
  level: $('h-level'), score: $('h-score'), lives: $('h-lives'), time: $('h-time'), banner: $('banner'), combo: $('combo'),
  floats: $('floats'), title: $('title'), sheet: $('sheet'), doors: $('doors'), doorName: $('door-name'), clutch: $('clutch'), hp: $('hp'), sheetGo: $('s-go'), debug: $('debug'),
};

const qualityParam = q.get('q');
const scene = openScene();

/** 沒有 WebGL 就說清楚並留一條路回大廳，不要留下一整頁沒反應的按鈕。 */
function openScene(): BubbleScene {
  try {
    return new BubbleScene($('bubble-stage'), qualityParam === null ? null : Math.max(0, Math.min(2, Number(qualityParam) || 0)));
  } catch (err) {
    $('bubble-ui').innerHTML = `<section class="sheet"><div class="card"><h2>${tr('打不開 3D 畫面')}</h2><p class="rank">${tr('這個瀏覽器沒有開啟 WebGL。更新瀏覽器，或在設定裡開啟硬體加速後再試一次。')}</p><a class="big-link" href="${import.meta.env.BASE_URL}">${tr('回遊戲大廳')}</a></div></section>`;
    throw err;
  }
}

const audio = new BubbleAudio();
const sim = new BubbleSimulation();

let seed = 1;
let attract = true;
let paused = false;
let runs = 0;
let lastLook = readLastLook();
let houseName = '';
let track: Track = 'normal';
/** 開局當天；跨午夜結束時，成績仍算開局那天的 */
let runDay = dailyKey();
let timeScale = 1;
let hitstop = 0;
let startBest = 0;
let beaten = false;
let shot: HTMLCanvasElement | null = null;
let lastRank = '';
const duel = parseDuel(location.search);
const tester = new URLSearchParams(location.search).get('test') === '1' ? new Tester() : null;
let lastTick = 99;
let greedShown = 0;
let shownScore = 0;
let bannerMs = 0;

audio.setMuted(store(MUTE_KEY) === 1);

type Sheet = 'pause' | 'over' | 'settings' | 'found';
let sheetKind: Sheet = 'over';
/** 恢復倒數剩餘毫秒；大於 0 時遊戲仍停著 */
let countdown = 0;
let usesKeys = matchMedia('(pointer: fine)').matches;
let newFinds: string[] = [];
let overAt = -1e9;
/** 重畫結算卡，從設定返回時要用 */
let overSheet = (): void => {};
/** 畫面資源中斷中：任何方式都不能繼續，否則在白畫面上扣心 */
let contextLost = false;
let opener: HTMLElement | null = null;

const settings = {
  music: readInt(SET_KEY.music, 0, 10, 10),
  sfx: readInt(SET_KEY.sfx, 0, 10, 10),
  shake: readInt(SET_KEY.shake, 0, 1, 1),
  calm: readInt(SET_KEY.calm, 0, 1, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0),
};

function applySettings(): void {
  audio.setVolumes(settings.music / 10, settings.sfx / 10);
  scene.calm = settings.calm === 1;
  document.body.classList.toggle('calm', scene.calm);
}

function vibrate(pattern: number | number[]): void {
  if (settings.shake) navigator.vibrate?.(pattern);
}

function readLastLook(): string {
  return readText(LAST_LOOK_KEY) ?? '';
}

function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

function trackLabel(): string {
  return track === 'daily' ? tr`每日挑戰 ${runDay.slice(5).replace('-', '/')}` : track === 'duel' ? tr('戰帖') : tr('挑戰模式');
}

/** 這局要超越的目標：戰帖看對方關數，其他看自己的最佳。 */
function targetLevel(): number {
  if (track === 'duel') return duel!.level;
  return store(track === 'daily' ? DAILY_KEY + runDay : BEST_LEVEL_KEY);
}

/** 每過一關就存，中途離開或關掉分頁也不會丟紀錄。 */
function saveBest(): void {
  if (attract || sim.mode !== 'challenge') return;
  const lv = sim.level;
  // 第 1 關零分不算成績，免得第一次失手就寫進紀錄
  if (sim.score === 0) return;
  if (track === 'daily' && lv > store(DAILY_KEY + runDay)) store(DAILY_KEY + runDay, lv);
  if (lv > store(BEST_LEVEL_KEY)) store(BEST_LEVEL_KEY, lv);
  if (sim.score > store(BEST_SCORE_KEY)) store(BEST_SCORE_KEY, sim.score);
}

const liveRun = () => ({ level: sim.level, score: sim.score, clutches: sim.clutches, lostTo: sim.lostTo });

/** 真人試玩記錄；沒有進行中的局時什麼都不做。 */
function logRun(quit: boolean): void {
  tester?.end(performance.now(), liveRun(), quit);
}

function begin(mode: GameMode, asAttract = false, nextTrack: Track = 'normal'): void {
  saveBest();
  countdown = 0;
  $('count').className = 'count';
  newFinds = [];
  logRun(true); // sim 還留著上一局的狀態，要在重新開始前記
  runDay = dailyKey();
  attract = asAttract;
  track = nextTrack;
  timeScale = 1;
  hitstop = 0;
  beaten = false;
  shot = null;
  startBest = targetLevel();
  if (!asAttract && mode === 'challenge') tester?.begin(performance.now());
  paused = false;
  shownScore = 0;
  lastTick = 99;
  // 每次進場都跟上一次不同；上次的外觀存在本機，重新整理也不會撞
  if (track === 'daily') seed = dailySeed(runDay);
  else if (track === 'duel') seed = duel!.seed;
  else seed = seedParam > 0 && runs === 0 ? seedParam : freshSeed(generateSeed, lastLook);
  lastLook = lookKey(seed);
  writeText(LAST_LOOK_KEY, lastLook);
  el.title.hidden = !attract;
  closeSheet();
  scene.setMenuOpen(attract);
  document.body.dataset.mode = attract ? 'attract' : mode;
  el.banner.classList.remove('on');
  sim.start(mode, seed, generateSeed());
  if (!attract) {
    audio.unlock();
    audio.startMusic();
    (document.activeElement as HTMLElement | null)?.blur();
  }
}

function goHome(): void {
  audio.stopMusic();
  runs++;
  begin('auto', true);
  syncTitle();
}

function syncTitle(): void {
  if (duel) {
    setText($('t-go'), tr('接受戰帖'));
    setText($('t-note'), tr`對方撐到第 ${duel.level} 關，同一組關卡`);
  }
  const today = dailyKey();
  const daily = (d: string): number => store(DAILY_KEY + d);
  const best = daily(today);
  setText($('t-daily'), best ? tr`今天撐到第 ${best} 關` : tr('今天大家同一組'));
  const days = week(today, daily);
  const run = streak(today, daily);
  const top = store(BEST_LEVEL_KEY);
  $('record').hidden = !top && !days.some((d) => d.level);
  $('record').innerHTML = `<span>${top ? tr`最佳第 ${top} 關・${store(BEST_SCORE_KEY).toLocaleString(localeTag)} 分` : tr('還沒有紀錄')}</span>
    <span class="week" aria-label="${tr`近七天每日挑戰，連續 ${run} 天`}">${days.map((d) => `<i class="${d.level ? 'on' : ''}"></i>`).join('')}<b>${tr`連續 ${run} 天`}</b></span>`;
  setText($('b-found'), tr`圖鑑 ${readFound().size}/${FIND_TOTAL}`);
}

function setPaused(p: boolean): void {
  if (attract || sim.phase === 'over' || (p === paused && countdown <= 0)) return;
  if (p) {
    paused = true;
    countdown = 0;
    $('count').className = 'count';
    audio.stopMusic();
    pauseSheet();
  } else if (contextLost) {
    return;
  } else if (sim.mode === 'challenge') {
    closeSheet();
    countdown = 2100; // 先讓手指回到位置再開始扣時間
    sim.resume();
  } else unpause();
}

function unpause(): void {
  closeSheet();
  paused = false;
  countdown = 0;
  audio.startMusic();
}

function pauseSheet(): void {
  showSheet(tr('暫停中'), tr`第 ${sim.level} 關`, '', [], tr('繼續'), false, 'pause');
}

/** 對話框開著時，後面的按鈕不能被 Tab 或報讀軟體碰到。 */
function closeSheet(): void {
  el.sheet.hidden = true;
  for (const n of $('bubble-ui').children) (n as HTMLElement).inert = false;
}

const NOTCH = (v: number): string => (v === 0 ? tr('關') : String(v));

function openSettings(): void {
  opener = document.activeElement as HTMLElement | null;
  showSheet(tr('設定'), '', '', [], attract ? tr('完成') : tr('返回'), false, 'settings');
  const slider = (id: string, label: string, v: number): string =>
    `<label><span>${label}</span><input type="range" min="0" max="10" step="1" value="${v}" data-set="${id}" /><output>${NOTCH(v)}</output></label>`;
  const flag = (id: string, label: string, on: boolean): string =>
    `<label><span>${label}</span><input type="checkbox" role="switch" data-set="${id}" ${on ? 'checked' : ''} /></label>`;
  $('s-settings').innerHTML = slider('music', tr('音樂'), settings.music) + slider('sfx', tr('音效'), settings.sfx)
    + flag('mute', tr('全部靜音'), audio.muted)
    + ('vibrate' in navigator ? flag('shake', tr('震動'), settings.shake === 1) : '')
    + flag('calm', tr('減少晃動與閃爍'), settings.calm === 1)
    + '<button class="ghost" id="s-music"></button><button class="ghost" id="s-relearn"></button>';
  setText($('s-relearn'), tr('重看教學'));
  // 換語言會重新載入，只在標題畫面提供，免得中途丟掉一局
  if (attract) {
    const row = document.createElement('label');
    const name = document.createElement('span');
    name.textContent = '🌐';
    row.append(name, languagePicker());
    $('s-settings').append(row);
  }
  syncMusicLabel();
}

function openFound(): void {
  opener = document.activeElement as HTMLElement | null;
  const found = readFound();
  showSheet(tr('圖鑑'), `${found.size} / ${FIND_TOTAL}`, tr('撐過越多台機器，收集越快'), [], tr('完成'), false, 'found');
  const shapes = Object.entries(SHAPE_NAMES);
  $('s-found').innerHTML = `<div class="grid"><span></span>${shapes.map(([, n]) => `<em>${locale === 'zh-TW' ? n.slice(0, -1) : tr(n)}</em>`).join('')}${Object.entries(HOUSE_NAMES)
    .map(([h, name]) => `<strong>${tr(name)}</strong>${shapes.map(([sh, n]) => `<i class="${found.has(`${h}:${sh}`) ? 'on' : ''}" title="${tr(name)}・${tr(n)}"></i>`).join('')}`).join('')}</div>`;
}

function showSheet(tag: string, head: string, rank: string, stats: readonly (readonly [string, string])[], go: string, share: boolean, kind: Sheet = 'over'): void {
  sheetKind = kind;
  const sub = kind === 'settings' || kind === 'found';
  $('s-home').hidden = sub;
  $('s-restart').parentElement!.hidden = sub;
  $('s-restart').hidden = kind !== 'pause';
  $('s-settings').innerHTML = '';
  $('s-found').innerHTML = '';
  setText($('s-goal'), '');
  el.sheet.querySelector('.card')!.className = `card ${kind}`;
  $('s-share').hidden = !share;
  $('s-report').hidden = !tester || sub; // 暫停時也能複製，讓中途不想玩的人交得出報告
  setText($('s-hint'), '');
  setText($('s-tag'), tag);
  setText($('s-head'), head);
  setText($('s-rank'), rank);
  $('s-stats').innerHTML = stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  setText(el.sheetGo.firstElementChild as HTMLElement, go);
  el.sheet.hidden = false;
  el.sheetGo.toggleAttribute('disabled', contextLost && kind === 'pause');
  if (contextLost && kind === 'pause') setText($('s-hint'), tr('畫面暫時中斷，恢復後就能繼續'));
  for (const n of $('bubble-ui').children) (n as HTMLElement).inert = n !== el.sheet;
  el.sheetGo.focus({ preventScroll: true });
}

function showBanner(small: string, big: string, note: string, ms: number, tone = ''): void {
  const [a, b, c] = el.banner.children as unknown as HTMLElement[];
  setText(a, small);
  setText(b, big);
  setText(c, note);
  el.banner.className = `banner on ${tone}`;
  el.banner.classList.toggle('live', ['play', 'gap', 'show'].includes(sim.phase));
  bannerMs = ms;
}

function float(i: number, text: string, tone = ''): void {
  if (el.floats.childElementCount > 14) el.floats.firstElementChild!.remove();
  const p = scene.project(i);
  const s = document.createElement('span');
  s.className = tone;
  s.textContent = text;
  s.style.left = `${p.x}px`;
  s.style.top = `${p.y}px`;
  s.addEventListener('animationend', () => s.remove());
  el.floats.append(s);
}

function gameOver(): void {
  audio.stopMusic();
  audio.over();
  runs++;
  logRun(false);
  shot = scene.snapshot(CARD_W, 810);
  const lv = sim.level;
  const prev = startBest;
  const scored = sim.score > 0;
  const record = scored && lv > prev;
  saveBest();
  lastRank = RANKS.find(([min]) => lv >= min)![1];
  const days = streak(runDay, (d) => store(DAILY_KEY + d));
  let tag = record && track === 'daily' && !prev ? tr`今日首次・連續 ${days} 天` : record ? (prev ? tr('新紀錄') : tr('首次紀錄')) : !scored ? tr('再試一次') : prev - lv <= 2 ? tr`只差 ${prev - lv + 1} 關就破紀錄` : tr`最佳：第 ${prev} 關`;
  if (track === 'duel') {
    const gap = (duel!.score ?? 0) - sim.score;
    const tie = duel!.score === undefined ? tr('平手，再一關就贏') : gap > 0 ? tr`同關，還差 ${gap.toLocaleString(localeTag)} 分` : gap === 0 ? tr('完全平手') : tr('戰帖拿下');
    tag = lv > prev ? tr('戰帖拿下') : lv === prev ? tie : tr`輸對方 ${prev - lv} 關`;
  }
  overAt = performance.now();
  overSheet = () => {
    showSheet(
      tag,
      tr`撐到第 ${lv} 關`,
      sim.lostTo ? `${ROAST[sim.lostTo]}${list('。')}${lastRank}` : lastRank,
      [[tr('分數'), sim.score.toLocaleString(localeTag)], [tr('最高連擊'), String(sim.bestCombo)], [tr('千鈞一髮'), tr`${sim.clutches} 次`]],
      tr('再來一局'),
      true,
    );
    const next = [...RANKS].reverse().find(([min]) => min > lv);
    setText($('s-goal'), newFinds.length ? tr`新發現：${newFinds.slice(0, 2).join(list('、'))}${newFinds.length > 2 ? tr` 等 ${newFinds.length} 種` : ''}` : next ? tr`再 ${next[0] - lv} 關，換下一個稱號` : tr('已經是最高稱號'));
  };
  overSheet();
}

/** 手機叫出系統分享；電腦下載圖片並複製戰帖連結。 */
async function shareRun(): Promise<void> {
  if (!shot) return;
  const hint = $('s-hint');
  const url = duelUrl(location.href, { seed, level: sim.level, score: sim.score });
  const text = tr`我在啵啵快手機撐到第 ${sim.level} 關，同一組關卡換你來`;
  await document.fonts.ready;
  const card = drawCard({ shot, level: sim.level, score: sim.score, combo: sim.bestCombo, rank: lastRank, house: houseName, label: trackLabel() });
  const blob = await new Promise<Blob | null>((ok) => card.toBlob(ok, 'image/png'));
  const files = blob ? [new File([blob], 'bubble-rush.png', { type: 'image/png' })] : [];
  if (matchMedia('(pointer: coarse)').matches && navigator.share) {
    try {
      await navigator.share(files.length && navigator.canShare?.({ files }) ? { files, text: `${text} ${url}` } : { text, url });
      return;
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return; // 玩家自己關掉分享選單
    }
  }
  if (blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bubble-rush.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    setText(hint, tr('戰績圖已下載，戰帖連結已複製'));
  } catch {
    setText(hint, url); // 瀏覽器不給寫剪貼簿時，直接秀出來讓人手動複製
  }
}

function handle(e: SimEvent): void {
  const quiet = attract;
  switch (e.type) {
    case 'level': {
      const { spec } = e;
      const teach = e.greedTip > 0 && !quiet;
      if (e.swapShell) {
        const look = designLook(seed, spec.shellIndex);
        houseName = tr(look.house.name);
        setText(el.doorName, houseName);
        el.doors.dataset.house = look.house.id;
        el.doors.style.setProperty('--wood', look.house.colors[2]);
        if (!quiet) audio.cushion();
        scene.setLook(look, e.swapMs);
        if (!quiet && sim.mode === 'challenge' && markFound(look.house.id, look.shell.shape)) newFinds.push(tr`${houseName}的${tr(SHAPE_NAMES[look.shell.shape])}`);
        if (!quiet && spec.level > 1) audio.flip();
      }
      scene.setLevel(spec);
      saveBest();
      syncAudio();
      lastTick = 99;
      if (spec.kind === 'boss' && !quiet) audio.bossIntro();
      if (!quiet && !beaten && sim.mode === 'challenge' && startBest > 0 && spec.level === startBest + 1) {
        beaten = true;
        audio.record();
        scene.celebrate(true);
        scene.react('happy', 1.2);
        showBanner(tr`第 ${spec.level} 關`, track === 'duel' ? tr('超越對方') : tr('新紀錄'), (spec.kind === 'boss' ? BOSS_TEXT[spec.variant] : KIND_TEXT[spec.kind])[1], e.introMs, 'gold');
      } else if (!quiet) {
        const [name, rule] = spec.kind === 'boss' ? BOSS_TEXT[spec.variant] : KIND_TEXT[spec.kind];
        const tip = e.greedTip === 1 ? tr('金幣可不按：按下就收，越晚越貴') : sim.mode === 'challenge' ? tr('有「！」的金幣快爆了，存滿補一顆心') : tr('有「！」的金幣快爆了');
        const note = teach ? tip : rule;
        showBanner(tr`第 ${spec.level} 關・${houseName}`, name, note, spec.kind === 'boss' ? e.introMs - 500 : e.introMs + spec.showMs * 0.4 + (teach ? 1400 : 0), spec.kind === 'boss' || spec.kind === 'trap' ? 'hot' : '');
      }
      break;
    }
    case 'greed':
      scene.greedPop(e.index, e.value);
      scene.react(e.value >= 4 ? 'shocked' : 'worried', 0.6);
      if (!quiet) {
        audio.coin(e.value);
        if (e.lifeUp) showBanner(tr('存錢筒滿了'), tr('補回一顆心'), '', 900, 'gold');
        float(e.index, `+${e.points}`, 'gold');
        vibrate(e.value >= 4 ? [15, 25, 40] : 20);
      }
      break;
    case 'burst':
      scene.greedPop(e.index, 0);
      scene.react('happy', 0.9); // 機器笑你太貪
      if (!quiet) {
        audio.deflate();
        float(e.index, sim.need.reduce((a, b) => a + b, 0) <= 1 ? tr('太貪了') : tr('啪'), 'bad');
      }
      break;
    case 'demo':
      scene.popBubble(e.index, 1);
      audio.pop(1);
      break;
    case 'go':
      if (!quiet) audio.go();
      break;
    case 'pop':
      if (!attract) tester?.pop(performance.now());
      scene.popBubble(e.index, multiplierFor(e.combo));
      if (!quiet) {
        audio.pop(e.combo);
        float(e.index, `+${e.points}`, multiplierFor(e.combo) > 1 ? 'x' : '');
        if (sim.mode !== 'auto') vibrate(12);
        el.combo.classList.remove('bump');
        void el.combo.offsetWidth;
        el.combo.classList.add('bump');
      }
      break;
    case 'miss':
    case 'trap':
      if (!attract) tester?.miss(sim.spec.kind);
      scene.missBubble(e.index, e.type === 'trap');
      scene.react(e.type === 'trap' ? 'shocked' : 'worried', e.type === 'trap' ? 0.8 : 0.35);
      if (e.type === 'trap') hitstop = 110;
      if (e.type === 'trap') audio.trap();
      else audio.dud();
      float(e.index, sim.mode === 'zen' ? tr('不是這顆') : e.type === 'trap' ? tr('−1.2 秒') : tr('−0.4 秒'), 'bad');
      vibrate(e.type === 'trap' ? [40, 30, 60] : 35);
      break;
    case 'wave':
      if (sim.spec.kind === 'boss') {
        scene.hitBoss();
        if (!quiet) audio.bossHit();
      } else if (!quiet) audio.wave();
      break;
    case 'tier':
      if (!quiet) {
        scene.summonVisitor();
        audio.tier(e.mult);
        showBanner(tr('連擊加成'), tr`分數 ×${e.mult}`, '', 700, 'gold');
      }
      break;
    case 'clear': {
      if (!quiet) writeText(LEARNED_KEY, [...sim.known].join(','));
      const big = sim.spec.kind === 'boss';
      if (big) {
        scene.endBoss();
        scene.zoomPunch();
        if (!quiet) audio.bossHit();
      }
      scene.celebrate(big || e.clutch);
      scene.react('happy', e.clutch ? 1.3 : 0.75);
      if (e.clutch) {
        if (!scene.calm) timeScale = 0.3;
        scene.zoomPunch();
        audio.clutch();
        vibrate([20, 40, 80]);
        el.clutch.classList.remove('on');
        void el.clutch.offsetWidth;
        el.clutch.classList.add('on');
        showBanner('', `+${e.bonus}`, e.lifeUp ? tr('補回一顆心') : '', 900, 'gold');
      } else if (!quiet) {
        audio.clear(big);
        showBanner(e.perfect ? tr('零失誤') : tr('過關'), `+${e.bonus}`, e.lifeUp ? tr('補回一顆心') : '', 700, 'gold');
      }
      break;
    }
    case 'timeout':
      scene.failFlash();
      scene.react('dizzy', 1.4);
      if (!quiet) {
        audio.timeout();
        showBanner(tr('時間到'), sim.mode === 'challenge' ? tr`剩 ${sim.lives} 顆心` : tr('再試一次'), e.saved ? tr('存錢筒補回一顆心') : e.lives > 0 ? tr('同一關，換一組燈') : '', 1000, 'hot');
      }
      break;
    case 'over':
      gameOver();
      break;
  }
}

function press(i: number): void {
  if (attract || paused || sim.mode === 'auto') return;
  sim.press(i);
}

/** 依目前房子與玩家選擇，換上對應的曲子和環境聲。 */
function syncAudio(): void {
  const { house, shell } = designLook(seed, sim.spec.shellIndex);
  const choice = store(MUSIC_KEY) - 1;
  audio.setTrack(soundtrack.tracks[choice - STYLES.length] ?? null);
  audio.setSong(STYLES[choice]?.id ?? HOUSE_STYLE[house.id], seed, sim.spec.shellIndex, sim.level);
  audio.setPlace(house.id, shell.mood);
}

function syncMusicLabel(): void {
  const st = SONGS[store(MUSIC_KEY) - 1];
  setText($('s-music'), tr`音樂：${st ? tr(st.name) : tr('隨房子搭配')}`);
}

/** 標題畫面沒有提示框，靜音狀態直接寫在設定鈕上。 */
function syncMuteHint(): void {
  setText($('b-set'), audio.muted ? tr('設定（靜音中）') : tr('設定'));
}

function toggleMute(): void {
  audio.unlock();
  audio.setMuted(!audio.muted);
  store(MUTE_KEY, audio.muted ? 1 : 0);
  const box = document.querySelector<HTMLInputElement>('[data-set=mute]');
  if (box) box.checked = audio.muted;
  syncMuteHint();
  showBanner('', audio.muted ? tr('靜音') : tr('聲音開啟'), '', 600);
}

/** 機身上的三顆實體按鈕：選單與電源都是暫停（標題時為開始），第三顆是聲音。 */
function deviceButton(i: number): void {
  scene.pressButton(i);
  if (i === 2) toggleMute();
  else if (attract) begin('challenge', false, duel ? 'duel' : 'normal');
  else setPaused(true); // 快手很容易掃到，兩顆都只暫停，不直接清掉這局
  audio.ui();
}

scene.canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (paused || sim.phase === 'over') return;
  usesKeys = e.pointerType === 'mouse';
  const hit = scene.pick(e.clientX, e.clientY);
  if (hit?.kind === 'button') deviceButton(hit.index);
  else if (hit) press(hit.index);
});
scene.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

el.title.addEventListener('click', (e) => {
  const mode = (e.target as HTMLElement).closest<HTMLElement>('button[data-mode]')?.dataset.mode as GameMode | undefined;
  if (!mode) return;
  const daily = (e.target as HTMLElement).closest('[data-track=daily]') !== null;
  begin(mode, false, daily ? 'daily' : mode === 'challenge' && duel ? 'duel' : 'normal');
  audio.ui();
});
el.sheetGo.addEventListener('click', () => {
  if (sheetKind === 'settings' || sheetKind === 'found') leaveSub();
  else if (paused) setPaused(false);
  else begin('challenge', false, track);
});
/** 設定從暫停或結算進來時，關掉要回到原本那張。 */
function leaveSub(): void {
  if (attract) {
    audio.stopMusic();
    closeSheet();
    syncTitle();
  } else if (sim.phase === 'over') {
    audio.stopMusic();
    overSheet();
  } else {
    audio.stopMusic();
    pauseSheet();
  }
  opener?.focus({ preventScroll: true });
}

// 最後一刻還在狂點的手指，不該直接按掉結算
el.sheet.addEventListener('click', (e) => {
  if (sheetKind !== 'over' || performance.now() - overAt > 600) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}, true);
el.sheet.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement;
  const id = t.dataset.set;
  if (id === 'mute') {
    if (t.checked !== audio.muted) toggleMute();
  } else if (id === 'music' || id === 'sfx' || id === 'shake' || id === 'calm') {
    settings[id] = t.type === 'checkbox' ? Number(t.checked) : Number(t.value);
    writeText(SET_KEY[id], String(settings[id]));
    if (t.type === 'range') setText(t.nextElementSibling as HTMLElement, NOTCH(settings[id]));
    applySettings();
    audio.unlock();
    if (id === 'sfx') audio.pop(3);
    if (id === 'shake') vibrate(30);
  }
});
$('s-restart').addEventListener('click', () => begin(sim.mode, false, track));
$('s-set').addEventListener('click', openSettings);
$('b-set').addEventListener('click', openSettings);
$('b-found').addEventListener('click', openFound);
$('b-back').addEventListener('click', (e) => {
  if (attract) return;
  e.preventDefault(); // 局中先暫停，離開要再按一次「回主畫面」
  setPaused(true);
});
$('s-report').addEventListener('click', async () => {
  const env = { fps: scene.stats, screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, touch: matchMedia('(pointer: coarse)').matches };
  const text = tester!.report(env, performance.now(), liveRun());
  try {
    await navigator.clipboard.writeText(text);
    setText($('s-hint'), tr('已複製，貼給主辦人就完成了'));
  } catch {
    // App 內建瀏覽器常常不給寫剪貼簿：直接把內容選好，長按就能複製
    const box = document.createElement('textarea');
    box.className = 'report';
    box.readOnly = true;
    box.textContent = text;
    $('s-hint').replaceChildren(tr('長按下面文字複製，貼給主辦人'), box);
    box.select();
  }
});
$('s-share').addEventListener('click', () => void shareRun());
$('s-home').addEventListener('click', goHome);
el.sheet.addEventListener('click', (e) => {
  const id = (e.target as HTMLElement).id;
  if (id === 's-relearn') {
    sim.known.clear();
    writeText(LEARNED_KEY, '');
    setText(e.target as HTMLElement, tr('下一局會重新示範'));
  }
  if (id !== 's-music') return;
  store(MUSIC_KEY, (store(MUSIC_KEY) + 1) % (SONGS.length + 1));
  syncMusicLabel();
  syncAudio();
  audio.startMusic(); // 直接試聽，關掉選單前就知道換成什麼
});
$('b-pause').addEventListener('click', () => setPaused(true));

addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const i = (BUBBLE_KEYS as readonly string[]).indexOf(e.code);
  if (i >= 0) {
    usesKeys = true;
    press(i);
  }
  else if (e.code === 'KeyM') toggleMute();
  else if (e.code === 'Escape' && !el.sheet.hidden && sheetKind !== 'pause') {
    if (sheetKind !== 'over') leaveSub();
    else if (performance.now() - overAt > 600) goHome();
  }
  else if ((e.code === 'KeyP' || e.code === 'Escape') && (el.sheet.hidden || sheetKind === 'pause')) setPaused(!paused || countdown > 0);
  else if ((e.code === 'Space' || e.code === 'Enter') && attract && el.sheet.hidden && !(e.target as HTMLElement).closest?.('button, a, input')) begin('challenge', false, duel ? 'duel' : 'normal');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && sim.mode !== 'auto') setPaused(true);
  audio.sleep(document.hidden);
});

addEventListener('pagehide', saveBest);
scene.onLost = () => {
  contextLost = true;
  if (attract || sim.phase === 'over') return;
  setPaused(true);
  if (sheetKind === 'pause') pauseSheet();
};
scene.onRestored = () => {
  contextLost = false;
  el.sheetGo.removeAttribute('disabled');
  setText($('s-hint'), '');
};

const caps = BUBBLE_KEYS.map((k) => {
  const n = document.createElement('kbd');
  n.textContent = k.replace('Key', '');
  $('keycaps').append(n);
  return n;
});

/** 用鍵盤玩的人，第一關直接把字母標在泡泡上。 */
function syncKeycaps(): void {
  const on = usesKeys && !attract && !paused && sim.mode !== 'auto' && sim.level <= 2 && sim.phase !== 'clear' && scene.door <= 0 && sim.phase !== 'over';
  $('keycaps').hidden = !on;
  if (on) caps.forEach((n, i) => {
    const p = scene.project(i);
    n.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y + innerHeight * 0.022).toFixed(1)}px) translate(-50%, 0)`;
  });
}

/** 價格直接標在泡泡上，不靠顏色也看得懂。 */
function syncGreed(): void {
  const i = paused ? -1 : sim.greedAt;
  scene.setGreed(i, sim.greedValue, sim.greedRise, sim.greedWild);
  $('greed').hidden = i < 0;
  if (i < 0) {
    greedShown = 0;
    return;
  }
  const p = scene.project(i);
  setText($('greed'), `+${sim.greedPoints}${sim.greedWild ? '!' : ''}`);
  $('greed').style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%) scale(${(0.86 + sim.greedValue * 0.08).toFixed(2)})`;
  $('greed').classList.toggle('wild', sim.greedWild);
  if (sim.greedValue !== greedShown) {
    if (greedShown > 0 && !attract) audio.squeak(sim.greedValue);
    greedShown = sim.greedValue;
  }
}

function syncCountdown(raw: number): void {
  if (countdown <= 0) return;
  const before = Math.ceil(countdown / 700);
  countdown -= raw;
  const now = Math.ceil(countdown / 700);
  if (countdown <= 0) {
    $('count').className = 'count';
    unpause();
  } else if (now !== before || !$('count').classList.contains('on')) {
    setText($('count'), String(now));
    $('count').className = 'count on';
    audio.tick();
  }
}

/** 把場上張力（剩餘時間、連擊）傳給燈環、鏡頭、表情與音樂。 */
function syncStage(): void {
  const timed = !attract && sim.mode !== 'zen' && ['intro', 'show', 'play', 'gap'].includes(sim.phase);
  const left = Math.max(0, sim.timeLeft / sim.spec.timeMs);
  const danger = timed && sim.mode === 'challenge' && left < 0.3 && sim.phase === 'play' ? 1 - left / 0.3 : 0;
  scene.setTimer(timed ? left : -1, danger);
  const heat = attract ? 0 : { 1: 0, 2: 0.35, 3: 0.7, 5: 1 }[multiplierFor(sim.combo)] ?? 0;
  scene.setHeat(heat);
  const boss = !attract && sim.spec.kind === 'boss' && sim.phase !== 'over';
  audio.setIntensity(heat, danger > 0, boss);
  el.hp.classList.toggle('on', boss && sim.phase !== 'clear');
  if (boss) {
    const left4 = sim.spec.waves.length - sim.waveIdx;
    [...el.hp.children].forEach((c, i) => c.classList.toggle('gone', i >= left4));
  }
}

function syncHud(dt: number): void {
  const door = scene.door;
  el.doors.hidden = door <= 0;
  el.doors.style.setProperty('--open', String(1 - door));
  document.body.classList.toggle('door', door > 0.02);
  // 跟遊戲時鐘走而不是 setTimeout，掉幀時提示才不會比關卡先消失
  if (bannerMs > 0 && (bannerMs -= dt * 1000) <= 0) el.banner.classList.remove('on');
  if (attract) return;
  shownScore += (sim.score - shownScore) * Math.min(1, dt * 14);
  if (sim.score - shownScore < 1) shownScore = sim.score;
  setText(el.level, String(sim.level));
  setText(el.score, Math.round(shownScore).toLocaleString(localeTag));
  const lives = sim.mode === 'challenge' ? '♥'.repeat(sim.lives) + '♡'.repeat(MAX_LIVES - sim.lives) : sim.mode === 'zen' ? tr('紓壓') : tr('自動');
  setText(el.lives, lives);
  el.lives.style.setProperty('--pot', String(sim.mode === 'challenge' ? sim.pot / POT_FULL : 0));
  const ratio = sim.mode === 'zen' ? 1 : Math.max(0, sim.timeLeft / sim.spec.timeMs);
  el.time.style.transform = `scaleX(${ratio.toFixed(3)})`;
  el.time.classList.toggle('low', ratio < 0.3);
  el.combo.classList.toggle('on', sim.combo >= 3);
  setText(el.combo.children[0] as HTMLElement, String(sim.combo));
  const mult = multiplierFor(sim.combo);
  setText(el.combo.children[2] as HTMLElement, mult > 1 ? `×${mult}` : '');
  if (sim.mode === 'challenge' && sim.phase === 'play') {
    const tick = Math.ceil(sim.timeLeft / 400);
    if (tick < lastTick && ratio < 0.3) audio.tick();
    lastTick = tick;
  }
}

let last = performance.now();
function frame(now: number): void {
  requestAnimationFrame(frame);
  const raw = now - last;
  last = now;
  // 定格與慢動作只影響遊戲時鐘，不影響輸入
  hitstop -= raw;
  timeScale += (1 - timeScale) * (1 - Math.exp(-raw / 260));
  const dt = hitstop > 0 || paused ? 0 : Math.min(raw, 50) * timeScale;
  syncCountdown(raw);
  if (!paused) {
    sim.update(dt);
    sim.drain().forEach(handle);
  }
  // 暫停與倒數時熄燈，不能靠暫停慢慢看題目
  const hidden = paused;
  scene.blackout = paused && !attract;
  for (let i = 0; i < BUBBLE_COUNT; i++) scene.setBubble(i, !hidden && sim.isLit(i), sim.trap[i], sim.need[i]);
  syncGreed();
  syncStage();
  scene.update(dt / 1000);
  scene.render(raw);
  syncHud(dt / 1000);
  syncKeycaps();
  if (!el.debug.hidden) setText(el.debug, `${scene.stats} seed ${seed} ${sim.phase} ${sim.spec.kind}`);
}

if (q.has('debug')) {
  el.debug.hidden = false;
  Object.assign(window, { bubbleSim: sim, bubbleScene: scene, designLook });
}
(readText(LEARNED_KEY) ?? '').split(',').filter(Boolean).forEach((k) => sim.known.add(k));
applySettings();
syncMuteHint();
begin('auto', true);
syncTitle();
requestAnimationFrame(frame);
