import { lobbyUrl } from '../shared/lobby';
import './catBank.css';
import { download } from './net';
import { emblemUrl } from './coinArt';
import { generateSeed, SeededRng } from '../engine/prng';
import { BankSound } from './audio';
import type { CoinKind, CoinRest } from './choreography';
import { HouseDesign, parseStyle, parseTheme, pickDesign } from './designs';
import { MUSIC_LABEL, MUSIC_STYLES, parseMusic } from './music';
import { CatBankScene } from './scene3d';
import { COATS } from './toycat';
import { catFor, catJob, CATS, formOf, type CatRun } from './rival';
import { Banter, dailySeed, fire, type Mood, NEEDS_TWO, riddleAnswer, REVEAL, RIDDLES, type Riddle } from './banter';
import { polyfillDialogs } from './dialog';
import { ACHIEVEMENTS, dailyGoal, freshDeal, GreedChallenge, LUCKY_MULT, MARKS_TOTAL, MAX_CHAIN, medalOf, MEDALS, RANKS, rankOf, VARIETY_STEP } from './challenge';
import { CatBankSimulation, GOOD_OPEN, PERFECT_OPEN } from './simulation';
import { languagePicker } from '../i18n/tr';
import { list, localize, space, tr } from '../../games/cat-bank/lang';

const TOTAL_KEY = 'catbank_total';
const BEST_KEY = 'catbank_best';
const DAILY_KEY = 'catbank_daily';
/** 最近五局的分數，拿來派對手和今日目標 */
const RECENT_KEY = 'catbank_recent';
const GOAL_KEY = 'catbank_daily_goal';
/** 連續贏貓幾場 */
const WINS_KEY = 'catbank_wins';
/** 最長連勝，和每種貓各贏過幾場（場數用逗號隔開，照 CATS 的順序） */
const BEST_WINS_KEY = 'catbank_best_wins';
const BEATEN_KEY = 'catbank_beaten';
/** 最近 20 次賭大賞準不準；寫在按鈕上，才知道這個數字是不是自己拿得到的 */
const BETS_LOG_KEY = 'catbank_bet_log';
let betLog = '';
/** 最近贏過的題目：同一題重玩再贏不算，連勝才刷不出來 */
const WON_KEY = 'catbank_won';
/** 玩過幾局後，自由挑戰也有小目標；達成多存幾枚 */
const FREE_GOAL_FROM = 5;
const FREE_PRIZE = 5;
const GOAL_PRIZE = 20;
const EVENT_KEY = 'catbank_last_event';
const STREAK_KEY = 'catbank_streak';
const PLAYED_KEY = 'catbank_played';
const ROUNDS_KEY = 'catbank_rounds';
const MUTE_KEY = 'catbank_muted';
const MUSIC_KEY = 'catbank_music';
const HOUSE_KEY = 'catbank_house';
const params = new URLSearchParams(location.search);
/** ?clean=1：OBS 直播用，隱藏所有介面、只留循環畫面 */
const clean = params.get('clean') === '1';
/** ?seed=數字：重現同一串演出 */
const seedParam = Number(params.get('seed'));
const fixedSeed = Number.isFinite(seedParam) && seedParam > 0;
const seed = fixedSeed ? Math.floor(seedParam) : generateSeed();

/** 存不進去時（無痕、OBS、空間滿）先記在這裡，至少這次開著的期間紀錄是對的 */
const unsaved = new Map<string, string>();

function readText(key: string): string {
  const kept = unsaved.get(key);
  if (kept !== undefined) return kept;
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function writeText(key: string, v: string): void {
  try {
    localStorage.setItem(key, v);
    unsaved.delete(key);
  } catch {
    unsaved.set(key, v);
  }
}

function readNum(key: string): number {
  return Number(readText(key)) || 0;
}

function writeNum(key: string, n: number): void {
  writeText(key, String(n));
}

function lastHouse(): HouseDesign | null {
  try {
    const [s, t] = (localStorage.getItem(HOUSE_KEY) ?? '').split('/');
    const style = parseStyle(s);
    const theme = parseTheme(t);
    return style && theme ? { style, theme } : null;
  } catch {
    return null;
  }
}

function rememberHouse(d: HouseDesign): void {
  try {
    localStorage.setItem(HOUSE_KEY, `${d.style}/${d.theme}`);
  } catch {
    // 不能儲存時仍會隨機，只是無法保證跟上次不同
  }
}

const designRng = new SeededRng(seed ^ 0x5bd1e995);
/** 每次進場都換一棟；指定 seed 時只看 seed，才能重現同一個畫面。?house= 與 ?color= 可固定造型或顏色 */
let design = pickDesign(designRng, fixedSeed ? null : lastHouse());
design = {
  style: parseStyle(params.get('house')) ?? design.style,
  theme: parseTheme(params.get('color')) ?? design.theme,
};
rememberHouse(design);

const stage = document.getElementById('bank-stage')!;
const ui = document.getElementById('bank-ui')!;
if (clean) document.body.classList.add('is-clean');

ui.innerHTML = `
  <header class="cb-top">
    <a class="cb-pill" id="cb-lobby" href="${lobbyUrl(import.meta.env.BASE_URL)}">← 回大廳</a>
    <div class="cb-stats" id="cb-stats" aria-live="off">
      <span>吃掉 <b id="cb-eaten">0</b></span>
      <span>卡住 <b id="cb-jams">0</b></span>
      <span>累計 <b id="cb-total">0</b></span>
    </div>
    <button class="cb-pill" id="cb-mute" type="button" aria-pressed="false">🔊 聲音</button>
  </header>
  <div class="cb-hud" id="cb-hud" hidden>
    <div class="cb-time"><i id="cb-time-fill"></i><b id="cb-time-text">60</b></div>
    <div class="cb-score"><b id="cb-score">0</b><span id="cb-mult">×1</span><em id="cb-lead" hidden></em></div>
  </div>
  <p class="cb-order" id="cb-order" hidden><i></i><i></i><span id="cb-order-text"></span><b class="cb-chain" id="cb-chain"></b></p>
  <p class="cb-count" id="cb-count" role="status" hidden></p>
  <button class="cb-btn cb-start cb-reload" id="cb-reload" type="button" hidden>顯示中斷了，重新載入</button>
  <p class="cb-say" id="cb-say" aria-hidden="true" hidden></p>
  <p class="cb-hint" id="cb-hint" role="status">載入貓貓中…</p>
  <footer class="cb-bottom" id="cb-game" hidden>
    <button class="cb-btn cb-pick" id="cb-safe" type="button" aria-pressed="true"><b>穩拿 1 枚</b><small id="cb-safe-note">不會卡</small></button>
    <button class="cb-btn cb-pick" id="cb-greed" type="button" aria-pressed="false"><b>貪心 2 枚<i id="cb-greed-heat"></i></b><small id="cb-greed-note">分數 ×2，但會卡住</small><small class="cb-miss" id="cb-greed-miss"></small></button>
    <button class="cb-btn cb-poke" id="cb-poke" type="button" hidden><i class="cb-gauge"></i><b id="cb-poke-text">等門打開…</b></button>
    <button class="cb-pill cb-pause" id="cb-pause" type="button">暫停</button>
    <p class="cb-keys" id="cb-keys"><span>鍵盤：←→ 挑硬幣，空白鍵 餵／戳，1 穩拿、2 貪心，P 暫停</span></p>
  </footer>
  <footer class="cb-bottom" id="cb-free">
    <button class="cb-btn cb-start" id="cb-start" type="button">🏆 60 秒貪心挑戰<small id="cb-best"></small></button>
    <button class="cb-btn" id="cb-daily" type="button">📅 今日同題<small id="cb-daily-note"></small></button>
    <button class="cb-btn cb-auto" id="cb-auto" type="button" aria-pressed="true"></button>
    <button class="cb-btn cb-manual" id="cb-one" type="button">投 1 枚</button>
    <button class="cb-btn cb-manual" id="cb-two" type="button">不小心投 2 枚</button>
    <button class="cb-btn" id="cb-house" type="button">換房子</button>
    <button class="cb-btn" id="cb-coat" type="button" hidden></button>
    <button class="cb-btn" id="cb-music" type="button"></button>
    <button class="cb-btn" id="cb-goals" type="button"></button>
    <button class="cb-btn cb-push" id="cb-push" type="button">👉 伸手推進去</button>
  </footer>
  <dialog class="cb-goal-list" id="cb-goal-list" aria-label="成就"><h2>技巧成就</h2><ul id="cb-goal-items"></ul><p id="cb-goal-cats"></p><p>獎牌越多，貓的蝴蝶結越高級</p><form method="dialog"><button class="cb-btn cb-start">知道了</button></form></dialog>
  <dialog class="cb-goal-list" id="cb-paused" aria-label="暫停"><h2 id="cb-box-title">暫停中</h2><p id="cb-box-note">錢堆先蓋起來，回來會倒數 3 秒</p><label class="cb-vol">音樂<input type="range" id="cb-vol-music" min="0" max="100" step="5"></label><label class="cb-vol">音效<input type="range" id="cb-vol-sfx" min="0" max="100" step="5"></label><form method="dialog" class="cb-r-actions"><button class="cb-btn cb-start" id="cb-resume" autofocus>繼續</button><button class="cb-btn" id="cb-pause-music" type="button"></button><button class="cb-btn" id="cb-give-up" type="button">結束這局</button></form></dialog>
  <section class="cb-result" id="cb-result" role="dialog" aria-modal="true" aria-labelledby="cb-r-title" hidden>
    <h2 id="cb-r-title"></h2>
    <p class="cb-r-score"><b id="cb-r-score">0</b> 分</p>
    <p id="cb-r-best"></p>
    <p class="cb-r-next" id="cb-r-next"></p>
    <p class="cb-r-next" id="cb-r-rug"></p>
    <p class="cb-marks" id="cb-r-marks"></p>
    <dl id="cb-r-list"></dl>
    <div class="cb-r-actions">
      <button class="cb-btn cb-start" id="cb-again" type="button">再玩一次</button>
      <button class="cb-btn" id="cb-share" type="button">複製戰績</button>
      <button class="cb-btn" id="cb-leave" type="button">看貓</button>
    </div>
  </section>`;
localize();
// 換語言會重新載入，所以放在首頁開的聲音面板；挑戰中暫停時不顯示
const language = document.createElement('label');
language.className = 'cb-vol';
language.append('🌐', languagePicker());
document.querySelector('#cb-paused form')!.before(language);

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const eatenEl = $('cb-eaten');
const jamsEl = $('cb-jams');
const totalEl = $('cb-total');
const hintEl = $('cb-hint');
/** 倒數的秒數不放進報讀內容，螢幕報讀才不會每秒念一次 */
function setHint(text: string, clock = ''): void {
  if (!hintEl.querySelector('span')) hintEl.innerHTML = '<span></span><i aria-hidden="true"></i>';
  setText(hintEl.querySelector('span')!, text);
  setText(hintEl.querySelector('i')!, clock && (/^\s/.test(clock) ? clock : space + clock));
}
const autoBtn = $<HTMLButtonElement>('cb-auto');
const oneBtn = $<HTMLButtonElement>('cb-one');
const twoBtn = $<HTMLButtonElement>('cb-two');
const pushBtn = $<HTMLButtonElement>('cb-push');
const muteBtn = $<HTMLButtonElement>('cb-mute');

const sim = new CatBankSimulation(seed);
const sound = new BankSound();
let total = readNum(TOTAL_KEY);
let best = readNum(BEST_KEY);
let game: GreedChallenge | null = null;
let greedy = false;
/** 正在玩每日同題時是當天日期，否則為空 */
let daily = '';
let dailyDay = 0;
let dailySeedNow = 0;
/** 朋友分享連結裡的分數，只對那一題有效 */
let beat = 0;
let beatSeed = 0;
/** 最後 15 秒跟貓的比分；貓還沒算完或熱身局就沒有 */
let race: ((g: GreedChallenge) => [string, string]) | null = null;
/** 朋友玩的那一題；贏過之後才換新題 */
let beatDeal = 0;
/** 朋友那局的難度；一起帶過來，才真的是同一題 */
let beatRule = { round: 9, ease: 1 };
/** 這局自由挑戰的題目 */
let deal = 0;
let warmup = false;
let roundsPlayed = 0;
let lastEvent = '';
/** 新手點同題：先熱身一局學玩法，下一局才是這一題 */
let afterWarmup: { past: number } | null = null;
let goal: ReturnType<typeof dailyGoal> | null = null;
/** 玩完過任何一局：不再顯示教學提示 */
let played = best > 0 || !!readText(PLAYED_KEY);
// 更新前就有紀錄的人沒有局數，直接當老手；只玩過今日同題的不算
if (best > 0 && !readNum(ROUNDS_KEY)) writeNum(ROUNDS_KEY, 9);
let uiKey = '';

function setText(el: HTMLElement, s: string): void {
  if (el.textContent !== s) el.textContent = s;
}

function refreshUi(): void {
  if (game) return refreshGame(game);
  const key = `${sim.phase}|${sim.auto}|${sim.settled}|${sim.stats.eaten}|${sim.stats.jams}`;
  if (key === uiKey) return;
  uiKey = key;
  setText(eatenEl, String(sim.stats.eaten));
  setText(jamsEl, String(sim.stats.jams));
  setText(totalEl, String(total));
  // 全是 0 對第一次來的人沒意義
  $('cb-stats').style.visibility = total + sim.stats.eaten ? '' : 'hidden';
  autoBtn.setAttribute('aria-pressed', String(sim.auto));
  setText(autoBtn, sim.auto ? tr('∞ 自動循環中') : tr('▶ 開啟自動循環'));
  const canFeed = sim.phase === 'idle';
  oneBtn.disabled = twoBtn.disabled = !canFeed;
  // 自動循環時按了也沒用的按鈕就不要擺出來
  oneBtn.hidden = twoBtn.hidden = sim.auto;
  pushBtn.hidden = sim.phase !== 'stuck';
  let hint = '';
  if (sim.phase === 'stuck') hint = tr('兩枚卡住了！點畫面，伸手把它推進去');
  else if (!sim.auto && canFeed) hint = sim.settled ? tr('點一枚硬幣餵給貓') : tr('補充硬幣中…');
  setHint(hint);
  hintEl.hidden = !hint;
}

const COIN_LABEL: Record<CoinKind, string> = { copper: tr('銅幣'), silver: tr('銀幣'), gold: tr('金幣'), lucky: tr('幸運幣') };

let lastMatched = false;
let lastChain = 0;
let gotUntil = 0;

// 第一次玩規則比較簡單，先熱身，下一局才跟朋友比
const rival = (): number => (!daily && warmup ? 0 : !daily === !beatSeed && (!daily || dailySeedNow === beatSeed) ? beat : 0);

/** 這局有幾次在貓還沒吃完時就點好下一枚 */
let aheads = 0;
let hadNext = false;

function refreshGame(g: GreedChallenge): void {
  const stuck = sim.phase === 'stuck';
  const go = stuck && sim.pinch === 0 && sim.doorOpenness >= GOOD_OPEN;
  setText($('cb-time-text'), String(Math.ceil(g.timeLeft)));
  $('cb-time-fill').style.transform = `scaleX(${g.timeLeft / 60})`;
  $('cb-hud').classList.toggle('is-late', g.timeLeft <= 10 && g.state !== 'ready');
  setText($('cb-score'), String(g.score));
  setText($('cb-mult'), `×${g.multiplier}`);
  $('cb-mult').dataset.m = String(g.multiplier);
  $('cb-safe').setAttribute('aria-pressed', String(!greedy));
  $('cb-greed').setAttribute('aria-pressed', String(greedy));
  $('cb-safe').hidden = $('cb-greed').hidden = stuck;
  setText($('cb-safe-note'), g.greedTime && g.want === 2 ? tr('這段沒有點菜賞') : g.pairWorth && !g.eventOn ? tr`約 +${g.safeWorth}${sim.heat > 0 ? tr('，門消氣') : tr('，不會卡')}` : sim.heat > 0 ? tr('不會卡，門會消氣') : tr('不會卡'));
  // 真的要抉擇的那種菜：兩種結果都寫出來，只寫大數字會騙人去賭
  const odds = g.pairWorth > 0 && !g.eventOn && g.greedMult >= 2;
  setText($('cb-greed-note'), g.eventOn && g.event === 'tips' ? tr('會卡住，戳準就有小費') : g.eventOn && g.event === 'calm' ? `${tr`分數 ×${g.greedMult}`}　${tr('門很慢')}` : odds ? tr`準 +${g.pairWorth}` : g.charged ? tr`幸運 ×${LUCKY_MULT}，只限下一口` : sim.heat > 0 ? `${g.greedMult < 2 ? tr('貓膩了，先穩拿') : `${tr`分數 ×${g.greedMult}`}　${tr`火氣 ${fire(sim.heat)}`}`}` : tr('分數 ×2，但會卡住'));
  setText($('cb-greed-miss'), odds ? tr`不準 +${g.missWorth}${betLog.length >= 5 ? tr`・你準 ${Math.round((100 * [...betLog].filter((c) => c === '1').length) / betLog.length)}%` : ''}` : '');
  $('cb-greed').classList.toggle('is-odds', !!odds);
  $('cb-safe').classList.toggle('is-odds', !!odds);
  setText($('cb-greed-heat'), odds && g.charged ? tr` 幸運 ×${LUCKY_MULT}` : odds && sim.heat > 0 ? ` ${fire(sim.heat)}` : '');
  // 第一次玩、穩拿過一枚之後，才提示可以貪心
  $('cb-greed').classList.toggle('is-nudge', !played && !greedy && sim.stats.jams === 0 && sim.stats.eaten > 0);
  // 菜單指定枚數、手上卻選著另一種：把對的那顆圈出來。兩種都行時不提示，留給玩家抉擇
  const count = g.order && !g.matched && !g.feast && g.state !== 'last' && g.state !== 'over' ? g.want : 0;
  $('cb-safe').classList.toggle('is-wanted', count === 1 && greedy && !g.greedTime);
  $('cb-greed').classList.toggle('is-wanted', count === 2 && !greedy);
  // 貓閒著時點的那枚馬上就要吃，不算「先點好」；貓還在吃才算
  const ahead = !!sim.nextPick && !!sim.currentCycle;
  if (ahead && !hadNext) aheads++;
  hadNext = ahead;
  const poke = $('cb-poke');
  poke.hidden = !stuck;
  poke.classList.toggle('is-go', go);
  poke.style.setProperty('--open', stuck && sim.pinch === 0 ? sim.doorOpenness.toFixed(3) : '0');
  const best90 = go && sim.doorOpenness >= PERFECT_OPEN;
  poke.classList.toggle('is-best', best90);
  setText($('cb-poke-text'), sim.pinch > 0 ? tr('夾到手了！') : best90 ? tr('完美！戳！') : go ? tr('可以戳了') : tr('等門打開…'));
  const left = Math.ceil(g.eventLeft);
  const order = $('cb-order');
  order.hidden = !g.order || g.state === 'last' || g.state === 'over';
  // 拿對的當下先說「收到」，停一下再點下一道，免得玩家以為自己餵錯
  if (stuck && !played && sim.stats.jams <= 2) order.hidden = true;
  if (g.matched && !lastMatched) gotUntil = performance.now() + 650;
  lastMatched = !!g.matched;
  const got = performance.now() < gotUntil && !g.feast;
  order.classList.toggle('is-feast', g.feast);
  order.classList.toggle('is-got', got);
  if (g.feast) {
    order.hidden = false;
    setText($('cb-order-text'), `${g.variety > 1 ? tr`再換！+${VARIETY_STEP * g.variety}` : tr('都想吃！2 枚不同種更賺')}　${tr`剩 ${left} 秒`}`);
  } else if (got) setText($('cb-order-text'), tr('收到！'));
  else if (g.order) {
    if (order.dataset.kind !== g.order) order.style.setProperty('--emblem', emblemUrl(g.order));
    order.dataset.kind = g.order;
    order.classList.toggle('is-two', g.want !== 1);
    setText($('cb-order-text'), `${g.matched ? tr('下一口') : tr('想吃')}${g.want ? tr` ${g.want} 枚${COIN_LABEL[g.order]}` : `${space}${tr`${COIN_LABEL[g.order]}，1 或 2 枚`}`}`);
  }
  // 連對燈：最大的加分來源，要看得到自己累積到哪、什麼時候斷
  setText($('cb-chain'), g.feast || !g.chain || !played ? '' : '★'.repeat(g.chain) + '☆'.repeat(MAX_CHAIN - g.chain));
  $('cb-chain').classList.toggle('is-full', g.chain === MAX_CHAIN);
  if (lastChain > 1 && g.chain === 0 && g.state === 'running') {
    sound.unchain();
    order.classList.remove('is-broken');
    void order.offsetWidth;
    order.classList.add('is-broken');
  }
  lastChain = g.chain;
  let hint = '';
  let clock = '';
  const learning = !!lesson && g.state === 'running' && !g.eventOn && !(stuck && !played && sim.stats.jams <= 2);
  // 特別時段只有 13 秒，規則先講；教學等時段過了再說
  // 先點好下一枚最省時間，但看不出來可以這樣玩；自己做到了就不用教
  if (ahead && !taught.has('ahead')) {
    learn('ahead');
    praise = true;
  }
  else if ((played || sim.stats.eaten >= 2) && sim.currentCycle && !stuck && !g.eventOn && g.state === 'running') teach('ahead');
  // 菜單換了、門卡住了，舊的那則就撤下，免得教的跟眼前的狀況不一樣
  if ((g.order && ((lessonId === 'two' && g.want !== 2) || (lessonId === 'any' && g.want !== 0))) || (lessonId === 'ahead' && (stuck || !sim.currentCycle))) {
    if (heldHint === lesson) heldHint = '';
    // 看了一會兒還沒做，隔一陣子再提醒，不要每一口都念
    if (lessonId === 'ahead' && lessonShown > 1.2) aheadAgain = performance.now() + 7000;
    lessonId = null;
    lesson = '';
  }
  if (g.order && g.want === 2 && !g.eventOn) teach('two');
  if (g.order && g.want === 0 && !g.eventOn) teach('any');
  if (!g.eventOn && sim.settled && sim.stats.eaten >= 4 && sim.pile.some((c) => c.kind === 'lucky' && sim.isFree(c))) teach('lucky');
  // 進階：玩熟了才教挖被壓住的
  if (!g.eventOn && !g.charged && g.pairWorth && roundsPlayed >= 5 && sim.settled && sim.pile.some((c) => c.kind === 'lucky' && !sim.isFree(c))) teach('dig');
  // 最深的一招：粉紅幣留到能賭大賞的時候才吃
  if (!g.eventOn && !g.charged && g.pairWorth && roundsPlayed >= 2 && taught.has('lucky') && sim.settled && sim.pile.some((c) => c.kind === 'lucky' && sim.isFree(c))) teach('timing');
  if (g.multiplier > 1 && !g.eventOn) teach('streak');
  if (!stuck && !g.eventOn && g.greedMult < 2 && greedy) teach('tired');
  if (g.state === 'ready') hint = rival() ? !played ? tr`朋友 ${rival()} 分！點牠想吃的硬幣來超越` : tr`朋友拿了 ${rival()} 分，${daily || beatDeal ? tr('同一題') : ''}換你超越！` : warmup && beat && (!beatSeed || afterWarmup) ? tr`先熱身：點牠想吃的硬幣（朋友 ${beat} 分）` : warmup && afterWarmup ? tr('先熱身：點牠想吃的硬幣，枚數剛好加更多') : goal && played ? tr`${daily ? tr('今日') : tr('這局')}目標：${goal.goal.name(goal.at)}` : tr('點牠想吃的硬幣，枚數剛好加更多');
  else if (g.state === 'last') hint = tr('時間到！等貓吃完最後一口');
  else if (stuck && !played && sim.stats.jams <= 2) hint = POKE_HINT;
  else if (learning) hint = lesson;
  else if (g.eventOn && g.event === 'calm') [hint, clock] = [sim.currentCycle && !sim.calm ? tr`門不發火：下一口起貪心 ×${g.calmMult}！` : tr`門不發火：貪心 ×${g.calmMult}！`, tr`剩 ${left} 秒`];
  else if (g.eventOn && g.event === 'tips') [hint, clock] = [tr`小費：完美 +${g.tipPoints}，連續更多！`, tr`剩 ${left} 秒`];
  else if (race && !stuck && g.state === 'running' && g.timeLeft <= 15) [hint, clock] = race(g);
  else if (!played && !stuck && sim.stats.eaten > 0 && sim.stats.eaten < 3) hint = tr('連續點對，每一枚加更多');
  else if (!played && !stuck && sim.stats.eaten >= 6 && sim.stats.eaten < 9) hint = tr`吃到粉紅幣：消氣，下次貪心 ×${LUCKY_MULT}`;
  // 第一次學戳：提示貼著戳入條，不必上下來回看
  hintEl.classList.toggle('is-poke', hint === POKE_HINT);
  hintEl.classList.toggle('is-event', g.eventOn && g.event !== 'feast' && !learning);
  // 一則提示至少留兩秒，才讀得完；卡住、時段、結束這種要緊的才插隊
  const urgent = stuck || g.eventOn || g.state !== 'running';
  // 戳完了就別再教戳
  if (!stuck && heldHint === POKE_HINT) heldHint = '';
  if (!urgent && heldHint && performance.now() < heldUntil && hint !== heldHint) [hint, clock] = [heldHint, ''];
  else if (hint !== heldHint) {
    heldHint = clock ? '' : hint;
    heldUntil = performance.now() + 2000;
  }
  setHint(hint, clock);
  hintEl.hidden = !hint;
}

/** 切回分頁後的倒數，期間不收操作 */
let resumeIn = 0;

function act(coins?: 1 | 2): void {
  sound.unlock();
  if (resumeIn > 0) return;
  if (game) {
    if (sim.phase === 'stuck') pokeNow(game);
    // 挑戰中一定要有選好的硬幣才餵，不隨機亂拿
  } else {
    sim.act(coins);
  }
  refreshUi();
}

/** 戳鈕一消失，「穩拿／貪心」就出現在同一個位置；短暫不收，手指放開時才不會誤改選擇 */
let pickLockedUntil = 0;

function choose(two: boolean, byKey = false): void {
  if (resumeIn > 0 || game?.state === 'last' || game?.state === 'over' || (!byKey && performance.now() < pickLockedUntil)) return;
  greedy = two;
  sound.pick();
  sim.requeue(two ? 2 : 1);
}

function pokeNow(g: GreedChallenge): void {
  const r = sim.poke();
  if (!r) return;
  pickLockedUntil = performance.now() + 350;
  g.onPoke(r);
}

function feedNow(g: GreedChallenge, pick: CoinRest | null): boolean {
  if (resumeIn > 0 || (g.state !== 'ready' && g.state !== 'running')) return false;
  if (!sim.feed(greedy ? 2 : 1, pick)) return false;
  sound.pick();
  g.onFeed();
  return true;
}

/** 在挑戰裡餵滿枚數就換一頂帽子；掛著自動循環不算，免得獎勵貶值 */
const HATS: readonly [number, string][] = [[0, ''], [12, tr('派對帽')], [80, tr('廚師帽')], [200, tr('紳士帽')], [500, tr('金皇冠')]];
const FED_KEY = 'catbank_fed';
let fed = readNum(FED_KEY);
betLog = readText(BETS_LOG_KEY).replace(/[^01]/g, '').slice(-20);

const COAT_KEY = 'catbank_coat';
let coat = readNum(COAT_KEY);

/** 帽子和花色排成同一條解鎖線，隨時都有下一個目標 */
const REWARDS = [...HATS.slice(1).map(([at, name]) => ({ at, name: name, got: tr`貓戴上${name}了` })), ...COATS.slice(1).map(({ at, name }) => ({ at, name: tr`${tr(name)}花色`, got: tr`解鎖${tr(name)}，到首頁換花色` }))].sort((a, b) => a.at - b.at);

function nextReward(n: number): (typeof REWARDS)[number] | undefined {
  return REWARDS.find((r) => r.at > n);
}

function hatLevel(n: number): number {
  return HATS.filter(([min]) => n >= min).length - 1;
}

/** 自動循環穿插的小劇場，與各自佔用的秒數 */
// 錢還沒放上去，貓不出來：等錢的空檔只有猜謎，拉近鏡頭則跟著吃錢那一輪演
/** 滑鼠離硬幣多近就算指著它；卡住時縮小，離遠一點就是要戳門 */
const MOUSE_NEAR = 90;
const STUCK_NEAR = 40;
const SPECIALS = ['closeup', 'riddle'] as const;
type Special = (typeof SPECIALS)[number];

/** 技巧成就各拿到第幾級，存成 id:級數 */
const MARKS_KEY = 'catbank_marks';
const marks = new Map(readText(MARKS_KEY).split(',').map((v) => v.split(':')).filter(([id]) => ACHIEVEMENTS.some((a) => a.id === id)).map(([id, n]) => [id, Math.min(MEDALS.length, Number(n) || 1)] as const));
/** 每項成就的個人最佳 */
const BESTS_KEY = 'catbank_bests';
const readPairs = (key: string): Map<string, number> => new Map(readText(key).split(',').map((v) => v.split(':')).filter(([id, n]) => ACHIEVEMENTS.some((a) => a.id === id) && Number(n) > 0).map(([id, n]) => [id, Number(n)] as const));
/** 跟存檔取較高的再寫回去，同時開兩個分頁也不會互相蓋掉 */
function mergePairs(key: string, mine: Map<string, number>): void {
  for (const [id, n] of readPairs(key)) mine.set(id, Math.max(n, mine.get(id) ?? 0));
  writeText(key, [...mine].map((v) => v.join(':')).join(','));
}
const bests = readPairs(BESTS_KEY);
const markCount = (): number => [...marks.values()].reduce((a, b) => a + b, 0);
/** 蝴蝶結六級平均分給所有獎牌，全拿才是金色 */
const bowLevel = (): number => (markCount() ? 1 + Math.floor((5 * markCount()) / MARKS_TOTAL) : 0);

/** 每條進階規則第一次用到時講一次 */
const TAUGHT_KEY = 'catbank_taught';
const taught = new Set(readText(TAUGHT_KEY).split(','));
const LESSONS = {
  ahead: tr('貓還在吃，現在就能點下一枚！省下等待'),
  two: tr('想吃 2 枚：貪心，挑旁邊也是同一種的'),
  any: tr('1 枚穩穩拿；2 枚第一下就完美才有大賞'),
  streak: tr('連續吃不中斷，倍率越來越高'),
  perfect: tr('再等一下，門全開那一刻是「正中」'),
  dig: tr`粉紅幣壓在下面也抽得出來，下一口貪心 ×${LUCKY_MULT}`,
  timing: tr`「1 或 2 枚」時先吃粉紅幣，再貪心 ×${LUCKY_MULT} 最賺`,
  lucky: tr`粉紅幣露出來了！吃掉消氣，下一口貪心 ×${LUCKY_MULT}`,
  tired: tr('連續貪心貓會膩，連對會斷。穩拿一枚就消氣'),
} as const;
/** 第一次學戳的提示；位置跟別的提示不同，要認得出來 */
const POKE_HINT = tr('變綠能戳，變金色加分');
let lesson = '';
let heldHint = '';
let heldUntil = 0;
let lessonId: keyof typeof LESSONS | null = null;
let lessonShown = 0;
let aheadAgain = 0;
/** 第一次先點好下一枚，誇一句 */
let praise = false;
function teach(id: keyof typeof LESSONS): void {
  if (taught.has(id) || lessonId || (id === 'ahead' && performance.now() < aheadAgain)) return;
  lessonId = id;
  lesson = LESSONS[id];
  lessonShown = 0;
}
/** 提示真的顯示夠久才算教過；暫停、被別的提示蓋掉的時間不算 */
function stepLesson(dt: number): void {
  if (!lessonId || hintEl.hidden || heldHint !== lesson) return;
  lessonShown += dt;
  if (lessonShown < 3.6) return;
  // 最省時間的一招：光看過不算，真的做到才算學會，隔一陣子再提醒
  if (lessonId === 'ahead') {
    lessonId = null;
    lesson = '';
    aheadAgain = performance.now() + 7000;
    return;
  }
  learn(lessonId);
}
function learn(id: keyof typeof LESSONS): void {
  if (taught.has(id)) return;
  taught.add(id);
  writeText(TAUGHT_KEY, [...taught].filter(Boolean).join(','));
  if (lessonId !== id) return;
  lessonId = null;
  lesson = '';
}

/** 直播無人看管：斷網時重新整理會停在瀏覽器的錯誤頁，先確認抓得到再整理 */
let reloading = false;
async function reload(): Promise<void> {
  if (reloading) return;
  reloading = true;
  while (!(await download(location.href, 10000, 'no-store').then((r) => r.ok, () => false))) await new Promise((r) => setTimeout(r, 5000));
  location.reload();
}

async function boot(): Promise<void> {
  polyfillDialogs(ui);
  // 載入途中顯示驅動重置也要能自救，所以比載入模型早掛上
  let lost = 0;
  let glLost = false;
  stage.addEventListener('webglcontextlost', () => (glLost = true), true);
  stage.addEventListener('webglcontextlost', () => {
    // 連續中斷兩次時，前一個計時器也要取消，不然恢復後還會跳出來
    clearTimeout(lost);
    lost = window.setTimeout(() => (clean ? reload() : ($('cb-reload').hidden = false)), 10000);
  }, true);
  stage.addEventListener('webglcontextrestored', () => {
    clearTimeout(lost);
    glLost = false;
    $('cb-reload').hidden = true;
  }, true);
  $('cb-reload').addEventListener('click', () => location.reload());
  const scene = new CatBankScene(stage, design, clean ? undefined : { top: 58, bottom: 108 });
  scene.live = clean;
  if (clean) scene.trust30();
  // 燈要在編著色器之前就加好，否則開場那一格全部重編
  if (clean) scene.nightSetup();
  await scene.load();

  const resultEl = $('cb-result');
  const popup = (text: string, cls: string, at?: { x: number; y: number }): HTMLElement => {
    const p = at ?? scene.trayPoint();
    // 同時冒出來的往上疊，不要糊成一團
    // 提示字放在投幣台前緣，不跟分數搶位置
    // 夾手的字也放這裡，不能蓋住正要看時機的門
    const note = cls === 'is-note' || cls === 'is-pinch';
    if (note) {
      if (!at) Object.assign(p, scene.deckFront());
      p.y -= 6;
      ui.querySelectorAll('.cb-pop.is-note, .cb-pop.is-pinch').forEach((o) => o.remove());
    }
    const el = document.createElement('span');
    el.className = `cb-pop ${cls}`;
    el.textContent = text;
    el.style.left = `${Math.min(p.x, window.innerWidth - 90)}px`;
    el.style.top = `${p.y}px`;
    el.addEventListener('animationend', () => el.remove());
    ui.append(el);
    // 提示字整句放在投幣台左半邊，不壓到右下的錢堆
    if (note && !at) el.style.left = `${Math.max(el.offsetWidth / 2 + 8, p.x - el.offsetWidth * 0.4)}px`;
    // 分數從門和點菜泡泡的右邊開始排：不蓋貓臉，也不糊在泡泡字上；放不下就縮小一點
    let edge = 8;
    const plate = $('cb-score').parentElement!.getBoundingClientRect();
    const bubble = $('cb-order');
    const under = plate.bottom + 24;
    // 直式畫面窄，分數直接從分數牌底下冒出來；太矮放不下才改排在泡泡右邊
    // 泡泡這時可能還藏著，要看它等一下會出現在哪
    const top = !note && !at && window.innerHeight > window.innerWidth && scene.orderPoint().y - 40 > under + 44 && [bubble, $('cb-say')].every((o) => o.hidden || o.style.visibility === 'hidden' || o.getBoundingClientRect().top > under + 44);
    if (top) {
      // 只有一行的空間：新的直接換掉舊的
      ui.querySelectorAll('.cb-pop.is-top').forEach((o) => o.remove());
      el.classList.add('is-top');
      el.style.top = `${under}px`;
      el.style.left = `${plate.left + plate.width / 2}px`;
      return el;
    }
    if (!note) {
      el.classList.add('is-side');
      const order = $('cb-order');
      // 桌機的提示橫幅在房子上方，得分字往上飄會撞到，一起讓開
      const tip = $('cb-hint').getBoundingClientRect();
      const above = tip.width && tip.bottom < p.y && tip.bottom > p.y - 170 ? tip.right + 6 : 0;
      edge = Math.max(above, scene.trayPoint(0.72).x, ...[order, $('cb-say')].map((o) => (o.hidden ? 0 : o.getBoundingClientRect().right + 6)));
      let room = window.innerWidth - 16 - edge;
      // 泡泡幾乎滿寬時右邊沒位置：改放泡泡下面，不蓋住下一道菜
      if (room < el.offsetWidth * 0.75) {
        // 這裡只有一行的空間，舊的直接換掉，不往上推去蓋住分數
        ui.querySelectorAll('.cb-pop.is-side').forEach((o) => o !== el && o.remove());
        el.classList.add('is-low');
        const low = Math.max(...[order, $('cb-say')].map((o) => (o.hidden ? 0 : o.getBoundingClientRect().bottom)));
        p.y = Math.max(p.y, low + el.offsetHeight / 2 + 8);
        el.style.top = `${p.y}px`;
        edge = scene.trayPoint(0.72).x;
        room = window.innerWidth - 16 - edge;
      }
      if (el.offsetWidth > room) el.style.fontSize = `${Math.max(22, (parseFloat(getComputedStyle(el).fontSize) * room) / el.offsetWidth)}px`;
    }
    const half = el.offsetWidth / 2;
    el.style.left = `${Math.max(half + 12, Math.min(Math.max(p.x, edge + half), window.innerWidth - half - 16))}px`;
    // 新的分數出現在原位，還沒消失的舊分數往上讓開，不會疊成一團
    if (!note) {
      let y = p.y;
      let h = el.offsetHeight;
      [...ui.querySelectorAll<HTMLElement>('.cb-pop.is-side')].reverse().forEach((o, i) => {
        if (o === el) return;
        // 畫面矮的時候最多留兩筆
        if (i > 1 && innerHeight < 460) return o.remove();
        const need = (h + o.offsetHeight) / 2;
        if (parseFloat(o.style.top) > y - need) o.style.top = `${y - need}px`;
        y = parseFloat(o.style.top);
        h = o.offsetHeight;
      });
    }
    return el;
  };
  /** 點菜泡泡換字變寬、或剛冒出來時，已經跳出來的分數要讓開 */
  const dodgePops = (): void => {
    const order = $('cb-order');
    const pops = ui.querySelectorAll<HTMLElement>('.cb-pop.is-side');
    if (!pops.length || order.hidden || order.style.visibility === 'hidden') return;
    const { right: to, bottom } = order.getBoundingClientRect();
    const right = to + 14;
    pops.forEach((el) => {
      const half = el.offsetWidth / 2;
      // 用真正畫在螢幕上的位置：得分字會往上飄，只看起點會漏掉
      const box = el.getBoundingClientRect();
      if (box.left >= right || box.top > bottom) return;
      if (right + half * 2 > window.innerWidth - 16) {
        el.classList.add('is-low');
        el.style.top = `${bottom + el.offsetHeight / 2 + 8}px`;
      }
      else el.style.left = `${Math.min(right + half, window.innerWidth - half - 16)}px`;
    });
  };
  /** 同一口的兩枚合成一筆，畫面上只跳一個總分 */
  let bite: { el: HTMLElement; sum: number; at: number; label: string; cls: string } | null = null;
  const rank = (cls: string, label: string): number => (cls === 'is-lucky' ? 3 : label === tr('剛好 ') ? 2 : label ? 1 : 0);
  const scorePop = (points: number, label: string, cls: string): void => {
    const merge = bite && performance.now() - bite.at < 700 && bite.el.isConnected;
    const sum = (merge ? bite!.sum : 0) + points;
    if (merge) {
      // 兩枚裡比較厲害的那一枚決定字樣，幸運幣不會被後面的銀幣洗成白字
      if (rank(bite!.cls, bite!.label) > rank(cls, label)) ({ label, cls } = bite!);
      bite!.el.remove();
    }
    bite = { el: popup(`${label}+${sum}`, cls), sum, at: performance.now(), label, cls };
  };
  const paintCoat = (): void => {
    const open = COATS.filter((c) => c.at <= fed).length;
    if (coat >= open) coat = 0;
    scene.setCoat(coat);
    // 還沒解鎖也看得到：回來玩的理由要擺在首頁
    $('cb-goals').hidden = !played;
    setText($('cb-goals'), tr`🎀 成就 ${markCount()}／${MARKS_TOTAL}`);
    $('cb-goals').setAttribute('aria-label', tr`技巧成就，已達成 ${markCount()}，共 ${MARKS_TOTAL}`);
    $('cb-coat').hidden = !played && open < 2;
    $<HTMLButtonElement>('cb-coat').disabled = open < 2;
    setText($('cb-coat'), open < 2 ? tr`🔒 ${tr(COATS[1].name)}，再 ${COATS[1].at - fed} 枚` : `🐱 ${tr(COATS[coat].name)}`);
  };
  $('cb-coat').addEventListener('click', () => {
    coat = (coat + 1) % COATS.filter((c) => c.at <= fed).length;
    writeNum(COAT_KEY, coat);
    paintCoat();
    sound.unlock();
    scene.react('wow');
  });
  const showMode = (): void => {
    $('cb-hud').hidden = $('cb-game').hidden = !game;
    // 挑戰中收起大廳鈕，誤觸就整局沒了；要走先按「暫停」
    $('cb-lobby').style.visibility = game ? 'hidden' : '';
    if (!game) $('cb-order').hidden = true;
    $('cb-free').hidden = $('cb-stats').hidden = !!game;
    resultEl.hidden = true;
    const goal = nextReward(fed);
    paintCoat();
    setText($('cb-best'), [best ? tr`最高 ${best} 分` : '', goal && fed ? tr`再餵 ${goal.at - fed} 枚拿${goal.name}` : ''].filter(Boolean).join(list('，')));
    const now = dailySeed(new Date()).day;
    const [last, days] = readText(STREAK_KEY).split(':').map(Number);
    const [d, top] = readText(DAILY_KEY).split(':').map(Number);
    const run = last >= now - 1 && days ? tr`連續 ${days} 天` : '';
    setText($('cb-daily-note'), d === now ? `${run ? `${run}${list('，')}` : ''}${tr`今日 ${top} 分`}` : run ? tr`${run}，今天還沒玩` : tr('大家都玩同一堆錢'));
    uiKey = '';
    refreshUi();
  };
  // 指定 seed 時連小劇場與台詞都要能重現
  const showRng = new SeededRng(seed ^ 0x3c6ef372);
  const chance = fixedSeed ? (): number => showRng.next() : Math.random;
  const banter = new Banter(chance);
  const sayEl = $('cb-say');
  const orderEl = $('cb-order');
  let sayLeft = 0;
  let quiet = 0;
  let hurried = false;
  let sayMood: Mood | null = null;
  let hushUntil = 0;
  const sayText = (text: string, seconds: number): void => {
    setText(sayEl, text);
    delete sayEl.dataset.left;
    sayEl.hidden = false;
    sayLeft = seconds;
  };
  const say = (mood: Mood, seconds = 1.5): void => {
    // 時段剛開始先讓人看清楚規則，貓晚點再說話
    if (performance.now() < hushUntil) return;
    // 第一局頭兩次卡住，玩家只該看門
    if (game && !played && mood === 'jam' && sim.stats.jams <= 2) return;
    // 最後十秒只留重要的話，畫面讓給分數和點菜
    if (hurried && game?.state === 'running' && !['late', 'lucky', 'pinch', 'pinchAgain'].includes(mood)) return;
    // 謎底還沒揭曉，別被碎念蓋掉
    if (riddle && !game) return;
    sayMood = mood;
    sayText(banter.say(mood), seconds);
    quiet = 0;
  };
  /** 結算跑分跑了幾秒 */
  let rolled = 9;
  let passed = false;
  let resumeAuto = true;
  /** 這局的題目與規則，結算時貓要玩一模一樣的 */
  let rule = { seed: 0, round: 9, ease: 1, form: 0 };
  const recentScores = (): number[] => readText(RECENT_KEY).split(',').map(Number).filter((n) => n > 0);
  // 舊玩家還沒有最近紀錄，先用最高分打折估
  const playerForm = (): number => formOf(recentScores()) || best * 0.75;
  let special: Special | null = null;
  /** 貓出的題目，等揭曉；要宣告在開局之前，分享連結一進來就會開局 */
  let riddle: Riddle | null = null;
  /** 題目自己排的那一口已經開始，答案才算數 */
  let posed = false;
  const startGame = (mode: 'free' | 'daily', past = 0): void => {
    // 從沒玩過就先熱身一局，同題才不會變成第一次摸索的成績
    afterWarmup = mode === 'daily' && !played ? { past } : null;
    if (afterWarmup) mode = 'free';
    if (passed && !daily) beat = beatDeal = 0;
    hurried = passed = false;
    sound.unlock();
    if (!game) resumeAuto = sim.auto;
    game?.dispose();
    greedy = false;
    aheads = 0;
    hadNext = false;
    scene.cursor = null;
    // 特寫、打瞌睡都不能帶進挑戰
    scene.calmDown();
    special = null;
    riddle = null;
    sayLeft = 0;
    sayEl.hidden = true;
    const today = dailySeed(new Date());
    daily = mode === 'free' ? '' : past ? `${Math.floor(past / 100) % 100}/${past % 100}` : today.label;
    dailySeedNow = past || today.seed;
    // 補玩舊題不算今天的紀錄，也不算連續天數
    // 自由挑戰一定要歸零，不然小目標會領走今日目標的獎，還把今天的份記成領過
    dailyDay = !daily || past ? 0 : today.day;
    goal = daily ? dailyGoal(dailySeedNow, playerForm()) : null;
    // 每日同題大家規則要一樣，新手免罰只給第一次的自由挑戰
    // 瀏覽器不給存檔時改用記憶體裡的局數，才不會永遠停在熱身局
    // 玩過三局就會了，不必一直佔著畫面
    $('cb-keys').hidden = readNum(ROUNDS_KEY) >= 3;
    const round = Math.max(roundsPlayed, readNum(ROUNDS_KEY));
    warmup = !daily && round === 0;
    deal = beatDeal && !warmup ? beatDeal : freshDeal(readText(EVENT_KEY) || lastEvent);
    const shared = !!daily || deal === beatDeal;
    // 玩過幾局、新鮮感過了之後，自由挑戰每局也抽一個照近況調難度的小目標
    if (!daily && !beat && round >= FREE_GOAL_FROM) goal = dailyGoal(deal, playerForm());
    rule = { seed: daily ? dailySeedNow : deal, round: daily ? 9 : shared ? beatRule.round : round, ease: daily ? 1 : shared ? beatRule.ease : Math.min(1, Math.max(0.25, Math.round(best / 6) / 1000)), form: playerForm() };
    race = null;
    heldWins = readNum(WINS_KEY);
    staked = goalDone = false;
    catTrack = [];
    catRun = catJob(catFor(rule.form), rule.seed, rule.round, rule.ease);
    game = new GreedChallenge(sim, rule.seed, rule.round, !played, rule.ease);
    if (!daily) writeText(EVENT_KEY, (lastEvent = game.event));
    resumeIn = 0;
    banked = 0;
    scene.finale = false;
    showMode();
    // 先報對手是誰，才有人可以贏
    if (!warmup) sayText(tr`這局對手：${tr(catFor(rule.form).name)}${readNum(WINS_KEY) > 1 ? tr`，你連勝 ${readNum(WINS_KEY)} 場` : ''}`, 4);
  };
  /** 這局已經記過帳的枚數 */
  let banked = 0;
  // 挑戰到一半直接關掉分頁，餵過的也算數
  window.addEventListener('pagehide', () => game && game.state !== 'over' && bankFed());
  /** 這局餵的枚數記進帽子進度，回傳現在的帽子 */
  const bankFed = (): number => {
    writeNum(FED_KEY, (fed = Math.max(fed, readNum(FED_KEY)) + sim.stats.eaten - banked));
    banked = sim.stats.eaten;
    const level = hatLevel(fed);
    scene.setHat(level);
    return level;
  };
  const leaveGame = (): void => {
    // 中途離開，餵過的也算數
    if (game && game.state !== 'over') bankFed();
    game?.dispose();
    scene.finale = false;
    game = null;
    greedy = false;
    aheads = 0;
    hadNext = false;
    resumeIn = 0;
    sound.hurry(false);
    sim.auto = resumeAuto;
    scene.calmDown();
    scene.cursor = scene.wanted = null;
    showMode();
  };
  let lastSpace = -1e9;
  let catRun: Generator<void, CatRun> | null = null;
  let catScore = 0;
  /** 剩 n 秒時貓有幾分 */
  let catTrack: number[] = [];
  let goalDone = false;
  /** 開局前的連勝；一開打就先記成斷了，贏了才加回來，快輸時離開或重新整理都躲不掉 */
  let heldWins = 0;
  let staked = false;
  const beaten = (): number[] => {
    const n = readText(BEATEN_KEY).split(',').map((v) => Math.max(0, Math.floor(Number(v)) || 0));
    return CATS.map((_, i) => n[i] ?? 0);
  };
  /** 現在比貓多幾分，負的就是落後 */
  const leadOver = (g: GreedChallenge): number => g.score - (catTrack[Math.ceil(g.timeLeft)] ?? 0);
  let wins = 0;
  /** 挑戰中每格替貓算一小段，最多花 ms 毫秒；到結算時通常早就算完了 */
  const thinkCat = (ms: number): void => {
    const until = performance.now() + ms;
    while (catRun) {
      const r = catRun.next();
      if (r.done) {
        [catRun, catScore, catTrack] = [null, r.value.score, r.value.track];
        const name = tr(catFor(rule.form).name);
        if (!warmup) race = (g) => { const d = leadOver(g); return [d > 0 ? tr`領先${name}` : d < 0 ? tr`落後${name}` : tr`跟${name}平手`, d ? tr`\u00a0${Math.abs(d)} 分` : '']; };
      }
      if (performance.now() >= until) return;
    }
  };
  /** 同一題讓貓也玩一次：題目好壞兩邊一樣，輸贏才看打法 */
  const versusCat = (score: number, first: boolean): string => {
    const cat = catFor(rule.form);
    thinkCat(Infinity);
    const its = catScore;
    return score > its ? tr`同一題${tr(cat.name)}拿 ${its} 分，你贏了！${space}${first ? tr`集到 ${beaten().filter(Boolean).length}／${CATS.length}` : wins > 1 ? tr`連勝 ${wins} 場` : ''}` : tr`同一題${tr(cat.name)}拿 ${its} 分，還差 ${its - score + 1} 分贏牠`;
  };
  const finishGame = (g: GreedChallenge): void => {
    // 每日同題跟自由挑戰分開記分，題目不同不能混著比
    const [day, dayBest] = readText(DAILY_KEY).split(':');
    if (!daily) best = Math.max(best, readNum(BEST_KEY));
    const prev = daily ? (Number(day) === dailyDay ? Number(dayBest) || 0 : 0) : best;
    const past = !!daily && !dailyDay;
    const isBest = !past && g.score > prev;
    if (daily && dailyDay && (isBest || Number(day) !== dailyDay)) writeText(DAILY_KEY, `${dailyDay}:${g.score}`);
    // 別的分頁可能剛創下更高分，寫入前先看一眼
    if (isBest && !daily) writeNum(BEST_KEY, (best = Math.max(g.score, readNum(BEST_KEY))));
    if (!daily) writeNum(ROUNDS_KEY, (roundsPlayed = Math.max(roundsPlayed, readNum(ROUNDS_KEY)) + 1));
    if (!warmup) writeText(RECENT_KEY, [...recentScores(), g.score].slice(-5).join(','));
    writeText(PLAYED_KEY, '1');
    played = true;
    sound.hurry(false);
    sound.finish(isBest);
    scene.presenting = true;
    scene.finale = true;
    setTimeout(() => scene.react(isBest ? 'wow' : 'laugh'), 250);
    if (isBest) setTimeout(() => game?.state === 'over' && scene.react('laugh'), 1500);
    if (isBest) scene.burst(60, [0xffd34d, 0xff5fa2, 0x58c4ff, 0x7bd94e]);
    setText($('cb-r-title'), rankOf(g.score));
    rolled = 0;
    setText($('cb-r-best'), past ? tr`${daily} 的題目，不計入今日紀錄` : afterWarmup ? tr`熱身完成！${beat && beatSeed ? tr`朋友 ${beat} 分，換你挑戰同一題` : tr('接著就是同題')}` : warmup && beat && !beatSeed ? tr`熱身完成！朋友 ${beat} 分，換你挑戰` : isBest ? (daily ? tr('今日最高！') : prev ? tr('新紀錄！') : tr('第一次紀錄，下一局超越它！')) : g.score === 0 ? tr('一枚都沒餵到，貓在瞪你') : g.score === prev ? tr('追平最高紀錄！') : (daily ? tr`今日最高 ${prev} 分，還差 ${prev - g.score} 分` : tr`最高 ${prev} 分，還差 ${prev - g.score} 分`));
    let streak = !rival() ? '' : passed ? tr`贏過朋友的 ${rival()} 分！` + space : tr`離朋友的 ${rival()} 分還差 ${rival() - g.score + 1} 分。` + space;
    if (daily && dailyDay) {
      const [last, n] = readText(STREAK_KEY).split(':').map(Number);
      const days = last === dailyDay ? n || 1 : last === dailyDay - 1 ? (n || 0) + 1 : 1;
      writeText(STREAK_KEY, `${dailyDay}:${days}`);
      streak += tr`連續 ${days} 天。` + space;
    }
    // 今日目標一天領一次賞，隔天換一項
    const hit = !!goal && goal.goal.value(g) >= goal.at;
    if (goal && !hit && (!daily || dailyDay)) streak += tr`${daily ? tr('今日') : tr('這局')}目標還沒過：${goal.goal.name(goal.at)}。` + space;
    const prize = hit && dailyDay > 0 && Number(readText(GOAL_KEY)) !== dailyDay;
    if (prize) writeText(GOAL_KEY, String(dailyDay));
    const next = RANKS.find(([min]) => min > g.score);
    // 切走分頁時可能已經先記過帳，要跟開局時比
    bankFed();
    const before = fed - sim.stats.eaten;
    const free = hit && !daily ? FREE_PRIZE : 0;
    if (prize || free) writeNum(FED_KEY, (fed += prize ? GOAL_PRIZE : free));
    if (prize || free) scene.setHat(hatLevel(fed));
    if (hit) streak += tr`${daily ? tr('今日') : tr('這局')}目標達成${prize || free ? tr`，多存 ${prize ? GOAL_PRIZE : free} 枚` : ''}！` + space;
    // 連贏貓幾場：有東西怕斷，才想再來一局
    if (!warmup) thinkCat(Infinity);
    const nth = CATS.indexOf(catFor(rule.form));
    const tally = beaten();
    let firstWin = false;
    const wonBefore = readText(WON_KEY).split(',').includes(String(rule.seed));
    if (!warmup) writeNum(WINS_KEY, (wins = g.score > catScore ? heldWins + (wonBefore ? 0 : 1) : 0));
    if (wins && !warmup && !wonBefore) {
      writeText(WON_KEY, [...readText(WON_KEY).split(',').filter(Boolean), rule.seed].slice(-30).join());
      firstWin = ++tally[nth] === 1;
      writeText(BEATEN_KEY, tally.join());
      writeNum(BEST_WINS_KEY, Math.max(wins, readNum(BEST_WINS_KEY)));
    }
    const won = REWARDS.filter((r) => r.at > before && r.at <= fed).pop();
    const target = nextReward(fed);
    const slow = !won && !warmup && aheads === 0;
    setText($('cb-r-next'), `${streak}${streak && !hit && goal ? '' : slow ? tr('下一局試試：貓還在吃就先點下一枚') : next ? tr`再 ${next[0] - g.score} 分升級「${next[1]}」` : tr('已經是最高階，貓都聽你的')}`);
    // 輸贏、連續天數、目標一定要講；後面只接一個下一步，沒用過最省時間的那招就先教它
    // 一次只指一個下一步：有新獎勵就講獎勵，否則講下一階
    $('cb-r-next').hidden = !!won && !streak;
    $('cb-r-rug').hidden = false;
    setText($('cb-r-rug'), won ? tr`🎁 ${won.got}！` : warmup ? (target ? tr`挑戰中再餵 ${target.at - fed} 枚，拿到${target.name}` : '') : versusCat(g.score, firstWin));
    $('cb-r-rug').classList.toggle('is-vs', !won && !warmup);
    $('cb-r-rug').classList.toggle('is-win', !won && !warmup && g.score > catScore);
    // 第一局只看分數和獎勵，細項等下一局再給
    $('cb-r-list').hidden = warmup;
    $('cb-r-list').innerHTML = [
      [tr('剛好'), g.fits], [tr('完美'), g.perfects], [tr('夾到手'), g.pinches],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    const fresh = ACHIEVEMENTS.map((a) => ({ a, n: medalOf(a, g) })).filter(({ a, n }) => n > (marks.get(a.id) ?? 0));
    const had = marks.size;
    fresh.forEach(({ a, n }) => marks.set(a.id, n));
    for (const a of ACHIEVEMENTS) if (a.value(g) > (bests.get(a.id) ?? 0)) bests.set(a.id, a.value(g));
    mergePairs(BESTS_KEY, bests);
    if (fresh.length) {
      mergePairs(MARKS_KEY, marks);
      scene.setBow(bowLevel());
    }
    // 最接近的下一面獎牌；特別時段的只在玩到那種時段才提
    const todo = ACHIEVEMENTS.filter((a) => (marks.get(a.id) ?? 0) < MEDALS.length && !(a.id !== g.event && ['feast', 'calm', 'tips'].includes(a.id)))
      .map((a) => ({ a, at: marks.get(a.id) ?? 0 })).sort((x, y) => y.a.value(g) / y.a.goals[y.at] - x.a.value(g) / x.a.goals[x.at])[0];
    const line = ({ a, n }: (typeof fresh)[number]): string => `${MEDALS[n - 1]} ${a.name(a.goals[n - 1])}`;
    const more = fresh.length > 1 ? tr`另外還拿到 ${fresh.length - 1} 面，` + space : '';
    $('cb-r-marks').innerHTML = fresh.length
      ? `<b>${[...fresh].sort((x, y) => y.n - x.n).slice(0, 1).map(line).join('')}</b><br>${had ? '' : tr('貓戴上蝴蝶結了！') + space}${more}${tr`獎牌 ${markCount()}／${MARKS_TOTAL}`}`
      : todo ? tr`下一面獎牌：${MEDALS[todo.at]} ${todo.a.name(todo.a.goals[todo.at])}` : tr('🎀 成就全部達成');
    setText($('cb-share'), tr('複製戰績'));
    setText($('cb-again'), afterWarmup ? (beat && beatSeed ? tr('挑戰朋友') : tr('開始同題挑戰')) : warmup && beat && !beatSeed ? tr('挑戰朋友') : tr('再玩一次'));
    // 分數已經在結算卡上，上面那條收起來
    $('cb-game').hidden = $('cb-hud').hidden = true;
    $('cb-lobby').style.visibility = '';
    resultEl.hidden = false;
    // 最後一秒還在狂點的人，不該誤觸「再玩一次」
    resultEl.classList.add('is-locked');
    const release = (): void => {
      // 還在連按空白鍵就再等等，不然焦點一到就直接重開
      if (performance.now() - lastSpace < 600) return void setTimeout(release, 200);
      resultEl.classList.remove('is-locked');
      if (!resultEl.hidden) $('cb-again').focus();
    };
    setTimeout(release, 600);
  };
  $('cb-start').addEventListener('click', () => startGame('free'));
  $('cb-daily').addEventListener('click', () => startGame('daily'));
  $('cb-again').addEventListener('click', () => (afterWarmup ? startGame('daily', afterWarmup.past) : startGame(daily ? 'daily' : 'free', daily && !dailyDay ? dailySeedNow : 0)));
  $('cb-goals').addEventListener('click', () => {
    $('cb-goal-items').innerHTML = ACHIEVEMENTS.map((a) => {
      const n = marks.get(a.id) ?? 0;
      return `<li class="${n === MEDALS.length ? 'is-done' : ''}"><i>${MEDALS.map((x, i) => (i < n ? x : '○')).join('')}</i>${n && n < MEDALS.length ? tr('下一級：') + space : ''}${a.name(a.goals[Math.min(n, 2)])}${bests.get(a.id) ? `<small>${tr`最佳 ${bests.get(a.id)}`}</small>` : ''}</li>`;
    }).join('');
    const tally = beaten();
    setText($('cb-goal-cats'), tally.some(Boolean) ? tr`贏過的貓 ${tally.filter(Boolean).length}／${CATS.length}：${CATS.filter((_, i) => tally[i]).map((c) => tr`${tr(c.name)} ${tally[CATS.indexOf(c)]} 場`).join(list('、'))}。最長連勝 ${readNum(BEST_WINS_KEY)} 場` : tr`贏過的貓 0／${CATS.length}：挑戰時同一題贏過牠就算`);
    $<HTMLDialogElement>('cb-goal-list').showModal();
  });
  // 對話框關掉後焦點會回到剛才那顆鈕，接著按空白鍵就又打開了
  for (const box of document.querySelectorAll('dialog')) box.addEventListener('close', () => (document.activeElement as HTMLElement | null)?.blur());
  const pauseBox = $<HTMLDialogElement>('cb-paused');
  /** 暫停面板；首頁點 🎵 也開同一個，只留聲音設定 */
  const openBox = (paused: boolean): void => {
    setText($('cb-box-title'), paused ? tr('暫停中') : tr('音樂與音量'));
    setText($('cb-box-note'), warmup ? tr('錢堆先蓋起來，回來會倒數 3 秒') : tr('錢堆先蓋起來，回來會倒數 3 秒。結束這局就算輸給貓'));
    $('cb-box-note').hidden = $('cb-give-up').hidden = !paused;
    language.hidden = paused;
    setText($('cb-resume'), paused ? tr('繼續') : tr('好了'));
    pauseBox.showModal();
  };
  const togglePause = (): void => {
    if (pauseBox.open) return pauseBox.close();
    if (!game || game.state === 'over') return;
    openBox(true);
    resumeIn = Infinity;
  };
  // 按鈕、Esc、P 關掉面板都算繼續，倒數 3 秒
  pauseBox.addEventListener('close', () => {
    if (!game) return;
    if (resumeIn === Infinity) resumeIn = 3;
    sim.restartDoor();
  });
  $('cb-pause').addEventListener('click', togglePause);
  $('cb-give-up').addEventListener('click', () => {
    leaveGame();
    pauseBox.close();
  });
  resultEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const all = [...resultEl.querySelectorAll('button')];
    const to = all.indexOf(document.activeElement as HTMLButtonElement) + (e.shiftKey ? -1 : 1);
    e.preventDefault();
    all[(to + all.length) % all.length].focus();
  });
  $('cb-leave').addEventListener('click', leaveGame);
  $('cb-poke').addEventListener('pointerdown', (e) => e.button === 0 && act());
  // 鍵盤按下按鈕時只有 click（detail 為 0），滑鼠與觸控已由 pointerdown 處理
  $('cb-poke').addEventListener('click', (e) => e.detail === 0 && act());
  $('cb-safe').addEventListener('click', () => choose(false));
  $('cb-greed').addEventListener('click', () => choose(true));
  $('cb-share').addEventListener('click', () => {
    if (!game) return;
    const text = tr`我在《貓貓存錢屋》${daily ? tr`${daily} 今日同題` : tr('60 秒貪心挑戰')}拿到 ${game.score} 分（${rankOf(game.score)}），夾到手 ${game.pinches} 次。換你：${location.origin}${location.pathname}${daily ? `?daily=${dailySeedNow}&beat=${game.score}` : `?beat=${game.score}${warmup ? '' : `&deal=${deal}&lv=${Math.min(9, rule.round)}-${Math.round(rule.ease * 1000)}`}`}`;
    // 手機直接叫出系統分享；取消不算失敗
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return void navigator.share({ text }).catch(() => undefined);
    const copy = navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard'));
    copy.then(
      () => setText($('cb-share'), tr('已複製')),
      () => setText($('cb-share'), tr('無法複製'))
    );
  });

  /** 滑鼠停在哪；改用鍵盤挑就清掉 */
  let mouseAt: { x: number; y: number } | null = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (game && (game.state === 'last' || game.state === 'over') && sim.phase !== 'stuck') return;
    // 時間到了只剩最後一戳，點哪裡都算
    if (game?.state === 'last') return act();
    const mouse = e.pointerType === 'mouse';
    if (!mouse) {
      // 改用手指：滑鼠留下的示意手也要收掉
      mouseAt = null;
      byKeys = false;
      scene.cursor = null;
    } else if (!mouseAt) {
      // 剛用鍵盤挑過、滑鼠沒動就點：先讓示意的手指過來，指的和拿的才一致
      mouseAt = { x: e.clientX, y: e.clientY };
      byKeys = autoCursor = false;
      aim();
    }
    // 滑鼠點下去就拿示意的手正指著的那枚，不重算：鏡頭會慢慢動，重算可能換一枚
    // 卡住時沒圈到硬幣就是戳門，圈和點擊用同一個答案
    const pick = mouse && mouseAt && !clean ? scene.cursor : scene.pickCoin(sim, e.clientX, e.clientY, mouse ? near() : undefined);
    // 卡住時點到錢堆是在預選下一枚，不算戳
    if (sim.phase === 'stuck' && !pick) return act();
    if (game) {
      sound.unlock();
      // 挑戰中點空白處不算，避免手滑餵錯
      if (pick) feedNow(game, pick);
      return refreshUi();
    }
    if (!pick) return act();
    sound.unlock();
    sim.feed(1, pick);
    refreshUi();
  });
  oneBtn.addEventListener('click', () => act(1));
  twoBtn.addEventListener('click', () => act(2));
  pushBtn.addEventListener('click', () => act());
  $('cb-house').addEventListener('click', () => {
    design = pickDesign(designRng, design);
    rememberHouse(design);
    void scene.setHouse(design);
  });
  autoBtn.addEventListener('click', () => {
    sound.unlock();
    sim.auto = !sim.auto;
    scene.closeup = false;
    refreshUi();
  });
  muteBtn.addEventListener('click', () => {
    sound.unlock();
    sound.setMuted(!sound.muted);
    writeText(MUTE_KEY, sound.muted ? '1' : '');
    showMute();
  });
  const showMute = (): void => {
    muteBtn.setAttribute('aria-pressed', String(sound.muted));
    muteBtn.textContent = sound.muted ? tr('🔇 靜音') : tr('🔊 聲音');
  };
  // 直播畫面沒有聲音鈕，不能沿用之前按過的靜音
  if (!clean && readText(MUTE_KEY)) sound.setMuted(true);
  showMute();
  // ?music=樂曲名|off 可固定；否則用上次選的，第一次進場是評審選出的「偷偷摸摸」
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(MUSIC_KEY);
  } catch {
    // 不能讀取時用預設曲
  }
  // 直播畫面沒有音樂鈕可按，不沿用平常存的「無音樂」和音量
  if (clean) saved = null;
  let music = parseMusic(params.get('music')) ?? parseMusic(saved) ?? 'sneaky';
  const musicBtn = $('cb-music');
  const pauseMusic = $('cb-pause-music');
  musicBtn.addEventListener('click', () => openBox(false));
  const showMusic = (): void => {
    pauseMusic.textContent = musicBtn.textContent = `🎵 ${music === 'off' ? tr('無音樂') : tr(MUSIC_LABEL[music])}`;
    sound.setMusic(music);
  };
  showMusic();
  // 音樂和音效分開調；直播主也能用網址的 bgm=、sfx= 指定（0～100）
  for (const [kind, query] of [['music', 'bgm'], ['sfx', 'sfx']] as const) {
    const slider = $(`cb-vol-${kind}`) as HTMLInputElement;
    const stored = params.get(query) || (!clean && readText(`catbank_vol_${kind}`)) || '100';
    const at = Number(stored);
    const set = (v: number): void => sound.setLevel(kind, v / 100);
    slider.value = String(Number.isFinite(at) ? Math.min(100, Math.max(0, at)) : 100);
    set(Number(slider.value));
    slider.addEventListener('input', () => {
      set(Number(slider.value));
      writeText(`catbank_vol_${kind}`, slider.value);
      if (kind === 'sfx') sound.pick();
    });
  }
  pauseMusic.addEventListener('click', () => {
    const all = [...MUSIC_STYLES, 'off'] as const;
    music = all[(all.indexOf(music) + 1) % all.length];
    // 自己挑過曲子就不再自動輪播
    saved = music;
    try {
      localStorage.setItem(MUSIC_KEY, music);
    } catch {
      // 不能儲存時只影響這一次
    }
    sound.unlock();
    showMusic();
  });
  // 瀏覽器要有操作才能出聲；OBS 的瀏覽器來源不受限，直接嘗試播放
  if (clean) sound.unlock();
  window.addEventListener('online', () => sound.retry());
  // 伺服器忙線放棄的，隔幾分鐘補抓
  setInterval(() => sound.retry(), 180000);
  // 觸控的 pointerdown 在部分瀏覽器不算使用者操作，所以放開手指時也試；來電中斷後也靠它恢復
  for (const type of ['pointerdown', 'pointerup', 'keydown'] as const) window.addEventListener(type, () => sound.unlock());
  // 直播背景不能因為 OBS 切場景就斷音
  if (!clean) {
    document.addEventListener('visibilitychange', () => {
      sound.setHidden(document.hidden);
      // 手機把背景分頁關掉時不一定會通知，切走就先記帳
      if (document.hidden && game && game.state !== 'over') bankFed();
      if (document.hidden && game && (game.state === 'running' || game.state === 'last') && resumeIn !== Infinity) {
        resumeIn = 3;
        sim.restartDoor();
      }
    });
    // 點到別的視窗、遊戲還看得見：直接暫停，不讓時間白白流掉。切分頁由上面處理
    window.addEventListener('blur', () =>
      setTimeout(() => {
        if (!document.hidden && !document.hasFocus() && game?.state === 'running' && resumeIn !== Infinity) togglePause();
      }, 200)
    );
  }
  // 滑鼠點完按鈕就放掉焦點，否則接著按空白鍵會重複觸發那顆按鈕而不是投幣
  ui.addEventListener('click', (e) => {
    if (e.detail > 0) (e.target as HTMLElement).closest('button')?.blur();
  });
  // 滑鼠移到硬幣上就先浮起來，貪心時看得到會帶走哪兩枚
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    autoCursor = byKeys = false;
    mouseAt = { x: e.clientX, y: e.clientY };
    aim();
  });
  const near = (): number => (sim.phase === 'stuck' ? STUCK_NEAR : MOUSE_NEAR);
  // 示意的手指著哪一枚，點下去就拿哪一枚：游標在硬幣附近也算
  const aim = (): void => {
    // 時間到就沒東西可挑了，鍵盤選的也要收掉
    if (clean || (game && game.state !== 'ready' && game.state !== 'running')) scene.cursor = null;
    else if (mouseAt) scene.cursor = scene.pickCoin(sim, mouseAt.x, mouseAt.y, near());
    if (!mouseAt) return;
    stage.style.cursor = scene.cursor ? 'pointer' : 'default';
  };
  stage.addEventListener('pointerleave', () => {
    mouseAt = null;
    if (!byKeys) scene.cursor = null;
  });
  /** 游標是餵完自動跳過去的，不是玩家選的；連按空白鍵不能一直改預選 */
  let autoCursor = false;
  /** 上次游標在哪、是不是鍵盤選的；補幣後從附近接著選 */
  let lastAt = 0;
  let byKeys = false;
  const nearestFree = (x: number): CoinRest | null => sim.pile.filter((p) => sim.isFree(p)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] ?? null;
  window.addEventListener('keydown', (e) => {
    // Ctrl+P、⌘1 之類是瀏覽器的快捷鍵
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyP') return void (e.repeat || togglePause());
    // 面板開著時，按鍵只歸面板管
    if (ui.querySelector('dialog[open]')) return;
    if (e.code === 'Space') lastSpace = performance.now();
    if (game && !e.repeat && /^(Digit|Numpad)[12]$/.test(e.code)) choose(e.code.endsWith('2'), true);
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && resultEl.hidden) {
      // 方向鍵挑硬幣，空白鍵餵
      mouseAt = null;
      const free = [...sim.pile].sort((a, b) => a.x - b.x);
      const at = scene.cursor ? free.indexOf(scene.cursor) : e.key === 'ArrowRight' ? -1 : 0;
      const step = e.key === 'ArrowRight' ? 1 : -1;
      byKeys = true;
      autoCursor = false;
      scene.cursor = free[(at + step + free.length) % free.length] ?? null;
    }
    // 焦點在按鈕上時，空白鍵交給按鈕自己處理，避免一次觸發兩個動作
    if (e.code !== 'Space' || e.repeat || (e.target as HTMLElement).closest?.('button, a')) return;
    e.preventDefault();
    if (!resultEl.hidden) return;
    const c = scene.cursor;
    if (c && sim.phase !== 'stuck' && sim.pile.includes(c)) {
      if ((autoCursor && sim.nextPick) || performance.now() < pickLockedUntil) return;
      if (game ? !feedNow(game, c) : !sim.feed(1, c)) return;
      // 游標留在附近，不用每次從最邊邊重選
      // 但要跳過這一口會帶走的，否則游標會跟著硬幣一起消失
      const gone = [c, sim.queued === 2 || greedy ? sim.partner(c) : null];
      const far = (p: CoinRest): number => Math.hypot(p.x - c.x, p.z - c.z);
      scene.cursor = sim.pile.filter((p) => !gone.includes(p) && sim.isFree(p)).sort((a, b) => far(a) - far(b))[0] ?? null;
      autoCursor = true;
    } else if (game && sim.phase !== 'stuck') {
      // 沒選硬幣時，空白鍵先選一枚，不直接餵
      scene.cursor = nearestFree(lastAt);
      byKeys = true;
      autoCursor = false;
    } else act();
  });
  let due = 0;
  window.addEventListener('resize', () => {
    scene.resize();
    still = 0;
    // 改尺寸會清空畫布，下一格一定要畫
    due = 0;
  });

  scene.setHat(hatLevel(fed));
  scene.setBow(bowLevel());
  showMode();
  document.body.classList.add('is-ready');
  sound.prefetch();
  scene.dress().catch((e: unknown) => console.warn('背景擺設載入失敗', e));
  // 分享連結直接進當天的題目
  if (params.has('daily') && !clean) {
    const d = Number(params.get('daily'));
    beat = Math.min(99999, Math.max(0, Math.floor(Number(params.get('beat')) || 0)));
    const today = dailySeed(new Date()).seed;
    const at = new Date(Date.UTC(Math.floor(d / 10000), (Math.floor(d / 100) % 100) - 1, d % 100));
    const real = at.getUTCMonth() + 1 === Math.floor(d / 100) % 100 && at.getUTCDate() === d % 100;
    startGame('daily', real && d >= 20260101 && d < today ? d : 0);
    if (dailySeedNow === d) beatSeed = d;
    else beat = 0;
  } else if (params.has('beat') && !clean) {
    beat = Math.min(99999, Math.max(0, Math.floor(Number(params.get('beat')) || 0)));
    beatDeal = Math.min(0xffffffff, Math.max(0, Math.floor(Number(params.get('deal')) || 0)));
    const [lv, ease] = (params.get('lv') ?? '').split('-').map(Number);
    if (lv >= 1 && ease >= 250) beatRule = { round: Math.min(9, Math.floor(lv)), ease: Math.min(1, ease / 1000) };
    startGame('free');
  }
  stage.addEventListener(
    'webglcontextrestored',
    () => {
      still = 0;
    },
    true
  );
  const countEl = $('cb-count');
  let last = performance.now();
  let failures = 0;
  let houseAge = 0;
  let musicAge = 0;
  /** 夾到手的停格：數到 0.09 以下的那一小段畫面定住 */
  let hitStop = 0;
  let still = 0;
  /** 夾手後幾秒開口笑 */
  let jeer = 0;
  let hudBox: DOMRect | null = null;
  let hudKey = '';
  const sizes = new Map<HTMLElement, { key: string; w: number; h: number }>();
  let gapStep: 0 | 1 | 2 = 0;
  let wasEvent = false;
  let rounds = 0;
  let specials: Special[] = [];
  /** 正在演第幾段小劇場；0 是沒在演 */
  let showing = 0;
  const riddles = Object.keys(RIDDLES) as Riddle[];
  const touch = matchMedia('(pointer: coarse)').matches;
  /** 開台以來出了幾題，中途進來的觀眾看得出是連續節目 */
  let asked = 0;
  /** 自動循環吃了幾枚，每 25 枚慶祝一次 */
  let fedHere = 0;
  let jamsHere = 0;
  /** 洗好的題目；用完再洗，新的一輪不會馬上又問剛問過的 */
  let deck: Riddle[] = [];
  const lately: Riddle[] = [];
  const nextRiddle = (): Riddle => {
    if (!deck.length) deck = riddles.map((r) => [chance(), r] as const).sort((a, b) => a[0] - b[0]).map(([, r]) => r);
    const at = Math.max(0, deck.findIndex((r) => !lately.includes(r)));
    const [r] = deck.splice(at, 1);
    lately.push(r);
    if (lately.length > 4) lately.shift();
    return r;
  };
  /** 這場直播每種答案出現過幾次 */
  const answers = new Map<string, number>();
  let shows = 0;
  let lastMove = -1e9;
  /** 分數旁邊的小差距：領先被追過、反超回來都看得到、聽得到 */
  let ahead2 = 0;
  let leadRest = 0;
  const showLead = (g: GreedChallenge, dt: number): void => {
    const el = $('cb-lead');
    const on = catTrack.length > 0 && !warmup && g.state === 'running' && g.timeLeft < 57;
    el.hidden = !on;
    leadRest -= dt;
    if (!on) return void (ahead2 = 0);
    const d = leadOver(g);
    setText(el, `${d < 0 ? '−' : '+'}${Math.abs(d)}`);
    el.classList.toggle('is-behind', d < 0);
    const side = Math.sign(d);
    if (!side || side === ahead2) return;
    // 兩邊咬得很緊時別叫個不停
    if (ahead2 && leadRest <= 0) {
      leadRest = 3;
      sound.lead(side > 0);
      el.classList.remove('is-flip');
      void el.offsetWidth;
      el.classList.add('is-flip');
    }
    ahead2 = side;
  };
  for (const type of ['pointermove', 'pointerdown', 'keydown'] as const) window.addEventListener(type, () => (lastMove = performance.now()));
  /** 先排下一幀再做事：單次例外不能讓直播畫面永遠停住 */
  const loop = (now: number): void => {
    requestAnimationFrame(loop);
    // 首頁和結算畫面在高更新率螢幕也只畫約 60 格，手機才不會發燙；記著欠的時間，90Hz 才不會掉成 45
    // 觸控裝置連挑戰中也一樣；桌機挑戰時全速，戳門才跟手
    if (!game || game.state === 'over' || touch) {
      if (now < due - 2) return;
      due = Math.max(due + 1000 / 60, now - 1000 / 60);
    }
    try {
      frame(now);
      // 自己好了就把按鈕收掉，不要一直蓋在畫面上
      if (failures > 120) $('cb-reload').hidden = true;
      failures = 0;
    } catch (e) {
      if (failures++ === 0) console.error(e);
      if (failures > 120) {
        if (clean) reload();
        else $('cb-reload').hidden = false;
      }
    }
  };
  const frame = (now: number): void => {
    const rawDt = (now - last) / 1000;
    // 很慢的手機也要照真實時間走，不然 60 秒會越玩越長
    let dt = Math.min(rawDt, 0.2);
    last = now;
    // 畫面還沒恢復就先停錶，恢復後再倒數 3 秒
    if (glLost && game && game.state !== 'over' && resumeIn !== Infinity) {
      resumeIn = 3;
      sim.restartDoor();
    }
    countEl.hidden = resumeIn <= 0 || resumeIn === Infinity;
    countEl.classList.toggle('is-text', glLost);
    // 停錶時蓋住錢堆，不能邊暫停邊盤算；最後一秒才看得清楚
    document.body.classList.toggle('is-paused', resumeIn > 1);
    if (resumeIn > 0) {
      setText(countEl, glLost ? tr('畫面中斷，恢復中…') : String(Math.ceil(resumeIn)));
      resumeIn -= dt;
      dt = 0;
      // 倒數完人還在別的視窗：繼續等，別讓時間白白流掉
      if (resumeIn <= 0 && !clean && game?.state === 'running' && !document.hasFocus()) togglePause();
    }
    if (hitStop > 0) {
      hitStop -= rawDt;
      if (hitStop < 0.09) dt = 0;
    }
    const feast = !!game?.feast;
    const eventOn = !!game?.eventOn;
    if (game && eventOn && !wasEvent) {
      hushUntil = performance.now() + 2500;
      sound.event();
      scene.react('wow');
    }
    if (hushUntil && now >= hushUntil) {
      hushUntil = 0;
      if (game && eventOn && sim.phase !== 'stuck') say(game.event);
    }
    wasEvent = eventOn;
    scene.feast = feast;
    scene.greedy = greedy;
    if (praise) {
      praise = false;
      popup(tr('下一口選好了！'), 'is-note');
    }
    scene.setPlay(!!game);
    scene.wantPair = !!game && !feast && (game.want === 2 || (game.want === 0 && greedy));
    scene.wanted = feast ? null : (game?.order ?? null);
    aim();
    if (scene.cursor && !sim.pile.includes(scene.cursor)) scene.cursor = null;
    if (scene.cursor) lastAt = scene.cursor.x;
    else if (game && byKeys && sim.settled && game.state === 'running') {
      scene.cursor = nearestFree(lastAt);
      autoCursor = true;
    }
    // 等門彈開、看得到臉了，貓才開口笑
    if (jeer > 0 && (jeer -= dt) <= 0 && game?.state === 'running') (scene.punch(0.6), say(game.pinches > 1 && chance() < 0.4 ? 'pinchAgain' : 'pinch'));
    sim.step(dt);
    // 門縫也用聽的：關上一聲喀，能戳時一聲、全開再高一聲
    const gap = game && sim.phase === 'stuck' && sim.pinch === 0 ? sim.doorOpenness : -1;
    if (gap >= 0 && dt > 0) {
      if (gap < 0.06 && gapStep !== 0) sound.gate((gapStep = 0), sim.heat);
      else if (gap >= PERFECT_OPEN && gapStep === 1) sound.gate((gapStep = 2), sim.heat);
      else if (gap >= GOOD_OPEN && gapStep === 0) sound.gate((gapStep = 1), sim.heat);
    } else if (gap < 0) gapStep = 0;
    for (const e of sim.drainEvents()) {
      sound.play(e, !!game, sim.speed);
      if (e === 'clink') writeNum(TOTAL_KEY, (total = Math.max(total, readNum(TOTAL_KEY)) + 1));
      // 揭曉要等畫面上真的看得到答案：幾枚、哪種看放上按鈕，哪隻掌看牠出手
      if (riddle && !game && sim.currentCycle && e === REVEAL[riddle]) {
        const told = riddleAnswer(riddle, sim.currentCycle.plan, sim.currentCycle.coinKinds, sim.currentCycle.coins(0)[0].x);
        const times = (answers.get(told) ?? 0) + 1;
        answers.set(told, times);
        // 掛久了會累積：這個答案本場第幾次出現，下次猜就有得參考
        sayText(times > 1 ? `${told}\n${tr`本場第 ${times} 次`}` : told, 2.6);
        riddle = null;
      }
      if (e === 'clink' && !game && sim.auto && ++fedHere % 25 === 0) {
        sayText(tr`開門到現在吃了 ${fedHere} 枚！`, 3);
        scene.burst(40, [0xffd34d, 0xff5fa2, 0x58c4ff]);
      }
      if (e === 'jam' && !game && sim.auto && ++jamsHere % 10 === 0) sayText(tr`開門到現在卡了 ${jamsHere} 次！手還好嗎？`, 3);
      if (e === 'jam') {
        scene.jolt(0.05);
        if (chance() < 0.5) say('jam');
      }
      if (e === 'clink') scene.react('chew');
      if (e === 'purr' && !game && sim.auto && ++rounds % 2 === 0) {
        // 自動循環每兩輪穿插一段，洗牌輪流，長時間掛著才不會膩
        if (!specials.length) specials = SPECIALS.map((s) => [chance(), s] as const).sort((a, b) => a[0] - b[0]).map(([, s]) => s);
        special = specials.pop()!;
        scene.closeup = special === 'closeup';
        if (scene.closeup) special = null;
      } else if (e === 'purr' && !game) {
        scene.closeup = false;
        if (chance() < 0.5) say('yum');
      }
      if (e === 'pop') scene.burst(14, [0xffd34d, 0xffffff]);
    }
    // 等這一輪真的演完才睡，否則休息時間會被收尾蓋掉
    // 出題到一半關掉自動循環：題目收回，不然之後投幣會突然冒出答案
    if (showing && riddle && !sim.auto) {
      showing = 0;
      riddle = null;
      sayLeft = 0;
      sayEl.hidden = true;
      sim.wake();
    }
    // 演到一半有人投幣：排在後面的題目一起取消
    if (showing && (sim.currentCycle || game)) {
      showing = 0;
      if (!posed) {
        // 這一口是別人投的，跟題目無關：題目收回，不然會公布錯的答案
        riddle = null;
        sayLeft = 0;
        sayEl.hidden = true;
      }
    }
    if (special && special !== 'closeup' && !sim.currentCycle) {
      const show = special;
      special = null;
      if (!game && sim.auto && show === 'riddle') {
        asked++;
        posed = false;
        const ask = (riddle = nextRiddle());
        // 直播有延遲，留 10 秒讓聊天室打字；自己看的人不用等那麼久
        const wait = clean ? 10 : 6;
        sim.rest(wait + 1);
        const mine = (showing = ++shows);
        for (let n = wait; n > 0; n--) setTimeout(() => showing === mine && (sayText(`${tr`第 ${asked} 題，猜猜看！`}\n${tr(RIDDLES[ask])}`, 1.2), (sayEl.dataset.left = String(n)), n <= 3 && sound.tick(), n % 3 === 1 && scene.rustle()), (wait - n) * 1000);
        // 平常三次才一次兩枚，猜謎改成一半一半才有懸念
        setTimeout(() => showing === mine && sim.auto && (posed = sim.act(ask === 'count' ? (chance() < 0.5 ? 1 : 2) : NEEDS_TWO.includes(ask) ? 2 : 1)), wait * 1000);
      }
    }
    document.body.classList.toggle('is-closeup', scene.closeup && !game && now - lastMove > 2500);
    // 掛著直播時每 3 分鐘趁門關著換一棟，整場才不會都是同一個畫面
    houseAge += dt;
    if (clean && !parseStyle(params.get('house')) && !parseTheme(params.get('color')) && houseAge > 180 && sim.phase === 'idle' && !scene.acting && !showing) {
      houseAge = 0;
      void scene.setHouse((design = pickDesign(designRng, design)), () => sim.phase === 'idle' && !scene.acting);
    }
    // 直播沒指定曲子時，每 2 分半換下一首（一圈 61～101 秒）
    musicAge += dt;
    if ((clean || (!game && !saved)) && !parseMusic(params.get('music')) && music !== 'off' && musicAge > 150) {
      musicAge = 0;
      music = MUSIC_STYLES[(MUSIC_STYLES.indexOf(music) + 1) % MUSIC_STYLES.length];
      sound.setMusic(music);
    }
    if (game) {
      // 還在看菜單時就先算，開打沒多久就能比分
      if (game.state !== 'over') thinkCat(2);
      const before = Math.ceil(game.timeLeft);
      game.step(dt);
      const now2 = Math.ceil(game.timeLeft);
      if (now2 !== before && now2 <= 10 && now2 > 0) sound.tick();
      // 夾手會一次扣 2 秒，可能直接跳過 10
      if (!warmup && !staked && game.state === 'running') {
        staked = true;
        writeNum(WINS_KEY, 0);
      }
      if (!hurried && now2 <= 10 && game.state === 'running') {
        hurried = true;
        say('late');
        sound.hurry(true);
      }
      if (game.state === 'ready' || game.state === 'running') {
        quiet = sim.phase === 'idle' ? quiet + dt : 0;
        if (quiet > 5) say('bored');
      }
      // 中途報兩次比分，追趕才有感覺；時段中先看規則，不插話
      if (race && now2 !== before && (now2 === 45 || now2 === 30) && !game.eventOn && game.state === 'running') sayText(race(game).join(''), 2);
      // 「沒夾到手」要整局結束才算數，中途不能先報喜
      if (goal && !goalDone && goal.goal.id !== 'clean' && game.state !== 'over' && goal.goal.value(game) >= goal.at) {
        goalDone = true;
        popup(tr('目標達成！'), 'is-lucky');
        scene.burst(24, [0xffd34d, 0x7bd94e]);
      }
      if (rival() && !passed && game.score > rival()) {
        passed = true;
        popup(tr('超越朋友了！'), 'is-lucky');
        scene.burst(40, [0xffd34d, 0xff5fa2, 0x58c4ff]);
      }
      showLead(game, dt);
      for (const n of game.drainNotes()) {
        if ('bet' in n && n.bet) writeText(BETS_LOG_KEY, (betLog = (betLog + (n.type === 'perfect' ? '1' : '0')).slice(-20)));
        if (n.type === 'score') {
          scorePop(n.points, n.fit ? tr('剛好 ') : n.ordered ? tr('點菜 ') : '', n.kind === 'lucky' ? 'is-lucky' : n.ordered ? 'is-order' : '');
          sound.streak(game.streak);
          if (n.ordered) {
            sound.order();
            if (chance() < 0.4) say('order');
          }
          if (n.kind === 'lucky') {
            sound.lucky();
            scene.burst(40, [0xff5fa2, 0xffd34d, 0xffffff]);
            say('lucky');
          } else if (game.streak === 8) {
            say('fever');
          }
        } else if (n.type === 'combo') {
          // 晚一點再跳，才不會把這一口的大分數蓋掉
          const [now3, text] = [game, tr`連吃 ${game.streak} 枚 +${n.points}`];
          setTimeout(() => game === now3 && now3.state !== 'over' && popup(text, 'is-lucky'), 750);
          sound.combo();
          scene.burst(40, [0xffd34d, 0xff5fa2, 0x58c4ff]);
          scene.react('wow');
          say('fever');
        } else if (n.type === 'good') {
          // 時段中規則最重要，早晚的評語就不擠進來
          if (!game.eventOn) popup((n.late ? tr('晚了一點點') : tr('早了一點點')) + (n.bet ? tr('，沒大賞') : ''), 'is-note');
        } else if (n.type === 'perfect') {
          // 大賞的分數等貓吃下去才跳，這裡只說到手了
          popup(n.bet ? tr('大賞到手！') : `${n.bullseye ? tr('正中！') : tr('完美 ')}+${n.points}`, 'is-perfect');
          if (!n.bullseye && !game.eventOn) teach('perfect');
          sound.perfect(n.bullseye);
          if (n.bullseye) scene.halo();
          scene.burst(n.bullseye ? 60 : 26, [0x7bd94e, 0xffd34d]);
          scene.react('wow');
          scene.punch();
          // 戳中了就別再講剛才夾手、卡住的話
          if (chance() < 0.4 || sayMood === 'jam' || sayMood === 'pinch' || sayMood === 'pinchAgain') say('perfect');
        } else if (n.type === 'pinch') {
          sound.pinch();
          // 手指真的進了門縫，字和停格才出來，看的人才知道夾到哪
          const live = game;
          setTimeout(() => {
            if (game !== live) return;
            popup(n.seconds && live.state === 'running' ? `${n.bet ? tr('大賞飛了！') : tr('好痛！')}${space}${tr`−${n.seconds} 秒`}` : live.state === 'running' ? tr('好痛！這次不算') : tr('好痛！'), 'is-pinch');
            const bang = document.createElement('span');
            bang.className = 'cb-bang';
            const at = scene.pinchPoint();
            bang.style.left = `${at.x}px`;
            bang.style.top = `${at.y}px`;
            setTimeout(() => bang.remove(), 450);
            ui.append(bang);
            hitStop = 0.17;
          }, 110);
          scene.jolt(0.14);
          scene.gloat();
          jeer = 0.52;
          if (navigator.vibrate) navigator.vibrate(90);
        } else {
          finishGame(game);
        }
      }
    }
    if (game?.state === 'over' && rolled < 1) {
      rolled = Math.min(1, rolled + dt / 0.8);
      setText($('cb-r-score'), String(Math.round(game.score * (1 - (1 - rolled) ** 3))));
    }
    if (game) stepLesson(dt);
    refreshUi();
    // 暫停時畫面不會變，畫幾幀就停，手機才不會白白發燙
    still = resumeIn === Infinity ? still + 1 : 0;
    // 先定天色再畫，換房子的那一幀才不會閃回白天
    if (clean) scene.daylight((now / 1000 / 900) % 1);
    if (still < 4) scene.update(sim, dt, rawDt);
    const lamp = scene.orderPoint();
    // 泡泡再長也不能超出畫面；文字或視窗變了才重量，不必每幀重排版
    const size = (el: HTMLElement): { w: number; h: number } => {
      const key = `${el.textContent}|${el.className}|${'left' in el.dataset}|${innerWidth}x${innerHeight}`;
      const hit = sizes.get(el);
      if (hit?.key === key && hit.w) return hit;
      const now2 = { key, w: el.offsetWidth, h: el.offsetHeight };
      sizes.set(el, now2);
      return now2;
    };
    const fit = (el: HTMLElement, x: number): string => `${Math.max(36, Math.min(x, innerWidth - size(el).w + 20))}px`;
    const boxKey = `${innerWidth}x${innerHeight}|${!!game}|${$('cb-score').textContent?.length}`;
    if (boxKey !== hudKey) [hudKey, hudBox] = [boxKey, $('cb-score').parentElement!.getBoundingClientRect()];
    if (!orderEl.hidden) {
      // 分數牌永遠看得到：泡泡頂到了就往下讓
      const low = hudBox && innerHeight > innerWidth ? hudBox.bottom + 6 + size(orderEl).h : 0;
      lamp.y = Math.max(lamp.y, low);
      orderEl.style.left = fit(orderEl, lamp.x);
      orderEl.style.top = `${lamp.y}px`;
      dodgePops();
    }
    // 點菜常駐；挑戰中的台詞疊在它上面
    sayEl.classList.toggle('is-above', !orderEl.hidden);
    if (sayLeft > 0) {
      let at = orderEl.hidden ? lamp : { x: lamp.x, y: lamp.y - size(orderEl).h - 6 };
      // 小劇場鏡頭推近時門上方就是畫面外：改放到貓的右邊，尾巴朝左
      const beside = !game && at.y - size(sayEl).h < 12;
      sayEl.classList.toggle('is-beside', beside);
      if (beside) at = scene.besideCat();
      sayEl.style.left = beside ? `${Math.min(at.x, innerWidth - size(sayEl).w - 24)}px` : fit(sayEl, at.x);
      sayEl.style.top = `${at.y}px`;
      sayLeft -= dt;
      // 畫面太矮、台詞會壓到分數時，分數優先
      const hud = game ? hudBox : null;
      const crowded = !!hud && at.y - size(sayEl).h < hud.bottom && parseFloat(sayEl.style.left) - 28 < hud.right;
      // 得分字先跳出來時，台詞等它消失
      // 提示排在上方時也一樣，台詞不能蓋住它
      const over = !!game && !hintEl.hidden && at.y - size(sayEl).h < hintEl.offsetTop + size(hintEl).h && at.y > hintEl.offsetTop;
      const pop = hud && innerHeight > innerWidth && at.y - size(sayEl).h < hud.bottom + 68 && !!ui.querySelector('.cb-pop.is-top');
      sayEl.style.visibility = crowded || over || pop ? 'hidden' : '';
      if (sayLeft <= 0 || !resultEl.hidden) sayEl.hidden = true;
    }
  };
  requestAnimationFrame(loop);
}

boot().catch((err: unknown) => {
  console.error(err);
  // 直播畫面沒人能按重試，自己來
  const noGl = !document.createElement('canvas').getContext('webgl2');
  if (clean && !noGl) setTimeout(reload, 15000);
  // 直播模式藏起所有介面，出錯時要放出來，不然主播只看到一片空白
  document.body.classList.remove('is-clean');
  hintEl.hidden = false;
  hintEl.innerHTML = noGl ? tr`這個瀏覽器不支援 WebGL2，請換新版 Chrome、Safari 或 Firefox。${clean ? tr('用 OBS 的話，請在設定裡打開瀏覽器來源的硬體加速。') : ''}` : `${tr('貓貓載入失敗，可能是網路不穩。')}<button class="cb-btn" type="button" onclick="location.reload()">${tr('再試一次')}</button>`;
});
