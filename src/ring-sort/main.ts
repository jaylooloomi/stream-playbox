import { lobbyUrl } from '../shared/lobby';
import './ringSort.css';
import { SeededRng, generateSeed } from '../engine/prng';
import { languagePicker } from '../i18n/tr';
import { localize, tr } from './lang';
import { RingSound, Volumes } from './audio';
import { MusicId, STYLES } from './music';
import { ChatMessage, ChatStatus, TwitchChat, VoteRound, cleanChannel, parseVote } from './chat';
import {
  Board,
  Move,
  PuzzleLevel,
  applyMove,
  cloneBoard,
  dailyKey,
  dailySeed,
  generateForLevel,
  generateLevel,
  isPegComplete,
  pickStarColor,
  isSolved,
  movableCount,
  progressOf,
  solve,
  specForShow,
  starsFor,
  usefulMoves,
  visibleRun,
} from './puzzle';
import { RingSortScene } from './scene';
import { colorName } from './color';
import { TROPHIES, nextTrophy } from './trophies';
import { Theme, rollTheme, themeName } from './themes';

const KEY_LEVEL = 'pawty_ring_level';
const KEY_BEST = 'pawty_best_ring';
const KEY_STREAK = 'pawty_ring_streak';
const KEY_DAILY = 'pawty_ring_daily';
const KEY_CHANNEL = 'pawty_ring_channel';
const KEY_STARS = 'pawty_ring_stars';
const KEY_TROPHY = 'pawty_ring_trophy';
const KEY_MARKS = 'pawty_ring_marks';
const KEY_MUSIC = 'pawty_ring_music';
const KEY_VOLUMES = 'pawty_ring_volumes';
const KEY_CALM = 'pawty_ring_calm';
const KEY_SOUND = 'pawty_ring_sound';

const svg = (body: string): string =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  back: svg('<path d="m15 18-6-6 6-6"/>'),
  undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  hint: svg('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2h5.200c0-.8.4-1.500 1-2A6 6 0 0 0 12 3z"/>'),
  peg: svg('<path d="M12 3v15M5 20h14M19 6v6M16 9h6"/>'),
  restart: svg('<path d="M3 12a9 9 0 1 0 3-6.700L3 8"/><path d="M3 3v5h5"/>'),
  shuffle: svg('<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'),
  auto: svg('<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v2M15 13v2"/>'),
  hand: svg('<path d="M8 12V5a1.500 1.500 0 0 1 3 0v6M11 10V4a1.500 1.500 0 0 1 3 0v7M14 11V6a1.500 1.500 0 0 1 3 0v8a7 7 0 0 1-7 7c-3 0-4-1.500-6.500-5.500a1.600 1.600 0 0 1 2.700-1.700L8 15"/>'),
  all: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
  off: svg('<path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/>'),
  marks: svg('<circle cx="6.500" cy="7" r="3.500"/><path d="M17.500 3.500 21 10h-7zM3.500 14.500h6v6h-6zM17.500 14v7M14 17.500h7"/>'),
  eye: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
};

const SPEEDS = [1, 2, 4] as const;

function readNumber(key: string, fallback: number): number {
  try {
    const n = Number(localStorage.getItem(key));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
  } catch {
    return fallback;
  }
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 無痕模式等情況：不存也能玩
  }
}

type Stage = 'title' | 'game';
type Driver = 'human' | 'ai';
/** solo 闖關、duel 對決 AI、chat 聊天室一起玩、daily 每日挑戰 */
type Mode = 'solo' | 'duel' | 'chat' | 'daily';
type Flow = 'playing' | 'won' | 'clearing';

/** 重來／換一關之前的完整局面，讓誤觸可以還原 */
interface Snapshot {
  level: PuzzleLevel;
  theme: Theme;
  board: Board;
  hidden: boolean[][];
  history: Move[];
  moves: number;
  clock: number;
  extraPeg: boolean;
  star: number | null;
  firstDone: number | null;
  rankable: boolean;
  ranked: boolean;
  daily: boolean;
  dailyDate: string;
  clean: boolean;
  hinted: boolean;
  started: boolean;
  bestCombo: number;
  rivalTime: number;
  rivalTotal: number;
  rivalLost: boolean;
  streak: number;
}

type MusicChoice = MusicId | 'scene' | 'none';
const DEFAULT_MUSIC: MusicChoice = 'lofi';
/** 「跟隨場景」：依 MOODS 順序配曲 */
const SCENE_MUSIC: readonly MusicId[] = ['lofi', 'lofi', 'workshop', 'forest', 'theatre', 'morning'];
const readText = (key: string): string => {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
};
/** 獎座全開之後，星星改為累積大師等級 */
const masterText = (stars: number): string => {
  const extra = stars - TROPHIES[TROPHIES.length - 1].stars;
  return tr`大師 Lv.${Math.floor(extra / 50) + 1}・再 ${50 - (extra % 50)} ★ 升級`;
};
const isMusic = (v: string | null): v is MusicChoice => v === 'scene' || v === 'none' || STYLES.some((s) => s.id === v);
const VOLUME_ROWS: ReadonlyArray<readonly [keyof Volumes, string]> = [['music', '音樂'], ['air', '環境音'], ['sfx', '音效']];

class RingSortApp {
  private scene: RingSortScene;
  private sound = new RingSound();
  private music: MusicChoice = DEFAULT_MUSIC;
  private volumes: Volumes = { music: 0.6, air: 0.6, sfx: 0.8 };
  private ui: HTMLElement;

  private stage: Stage = 'title';
  private driver: Driver = 'ai';
  private flow: Flow = 'playing';
  private mode: Mode = 'solo';

  private combo = 0;
  private comboLeft = 0;
  private bestCombo = 0;

  /** 對決：AI 走完全程需要的秒數與已用時間 */
  private rivalTotal = 1;
  private rivalTime = 0;
  private rivalLost = false;
  private streak = readNumber(KEY_STREAK, 0);

  private round = new VoteRound(6);
  private twitch: TwitchChat | null = null;
  private chatStatus: ChatStatus | 'demo' = 'demo';
  private demoWait = 1;
  private chatMoves = 0;
  private chatVoters = new Set<string>();
  private dailyDate = '';

  private level!: PuzzleLevel;
  private theme!: Theme;
  private board: Board = [];
  private hidden: boolean[][] = [];
  private history: Move[] = [];
  private selected = -1;
  private moves = 0;
  private clock = 0;
  private started = false;
  private extraPeg = false;
  /** 主角色：第一個完成它多拿 1 星；firstDone 是實際第一個完成的顏色 */
  private star: number | null = null;
  private firstDone: number | null = null;
  /** 這一關是玩家自己的進度關（而非 AI 展示關或 AI 代打過） */
  private ranked = false;
  /** 重來之後可以恢復計分 */
  private rankable = false;
  /** 這一關是今天的每日題 */
  private daily = false;
  /** 沒有 AI 或模擬觀眾代走過 */
  private clean = true;
  private hinted = false;
  /** 選取的桿是聊天室領先票的預覽，不是主播自己拿的 */
  private preview = false;
  private deadWait = 0;
  private deadTold = false;
  private playerLevel = readNumber(KEY_LEVEL, 1);
  private aiCleared = 0;
  private totalStars = readNumber(KEY_STARS, 0);
  private trophy = Math.min(TROPHIES.length - 1, readNumber(KEY_TROPHY, 0));
  private marks = readNumber(KEY_MARKS, 0) === 1;

  private plan: Move[] | null = null;
  private aiWait = 1;
  private aiPicked = false;
  private wonTimer = 0;
  private wonTotal = 1;
  private pendingNext: (() => void) | null = null;
  private speed: (typeof SPEEDS)[number] = 1;
  private uiHidden = false;
  private toastTimer = 0;
  private toastAction = false;
  /** 「還原」按鈕還在時的局面；連按重來也不會弄丟 */
  private undoPoint: { saved: Snapshot; mode: Mode } | null = null;
  /** 教學結束後才說的事，避免蓋住教學 */
  private lateTip = '';
  private last = performance.now();

  constructor() {
    const stage = document.getElementById('ring-stage');
    const ui = document.getElementById('ring-ui');
    if (!stage || !ui) throw new Error('Missing #ring-stage or #ring-ui');
    this.ui = ui;
    this.mountUI();
    try {
      this.scene = new RingSortScene(stage, {
      onLand: (h, v) => this.sound.clack(h, v),
      onReveal: () => this.sound.reveal(),
      onPegDone: (nth) => this.onPegDone(nth),
      });
    } catch (err) {
      ui.innerHTML = '<p class="no-gl">這個瀏覽器無法啟動 3D 畫面。<br>請開啟「硬體加速」，或換用新版 Chrome、Edge、Safari。<br><a href="%LOBBY%">回遊戲大廳</a></p>'.replace('%LOBBY%', lobbyUrl(import.meta.env.BASE_URL));
      localize(ui);
      throw err;
    }
    this.bindInput(stage);

    try {
      const saved = localStorage.getItem(KEY_SOUND);
      const music = localStorage.getItem(KEY_MUSIC);
      if (isMusic(music)) this.music = music;
      // 舊版的「只有音效」設定
      else if (saved === 'sfx') this.music = 'none';
      const v = JSON.parse(localStorage.getItem(KEY_VOLUMES) ?? '{}') as Partial<Volumes>;
      for (const [k] of VOLUME_ROWS) if (typeof v[k] === 'number') this.volumes[k] = Math.min(1, Math.max(0, v[k]!));
      this.sound.muted = saved === 'off';
    } catch {
      // ignore
    }

    const wanted = new URLSearchParams(location.search).get('music');
    if (isMusic(wanted)) this.music = wanted;
    this.sound.setVolumes(this.volumes, this.sound.muted);
    if (TROPHIES[this.trophy].stars > this.totalStars) this.trophy = 0;
    this.scene.setTrophy(this.trophy);
    this.scene.setMarks(this.marks);
    const calm = readText(KEY_CALM);
    this.setCalm(calm ? calm === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.newLevel('ai');
    this.scene.snapCamera();
    // OBS 直播背景：?auto=1 直接自動播放、?ui=0 隱藏介面、?speed=2|4
    const q = new URLSearchParams(location.search);
    const sp = Number(q.get('speed'));
    if (sp === 2 || sp === 4) this.speed = sp;
    // OBS 瀏覽器來源可直接出聲；一般瀏覽器會等第一次點擊
    if (q.get('auto') === '1') this.sound.unlock();
    if (q.get('auto') === '1') this.enterGame('ai');
    else if (q.get('daily') === '1') this.enterGame('human', 'daily');
    else if (q.get('chat')) {
      (this.el('channel') as HTMLInputElement).value = q.get('chat')!;
      this.enterGame('human', 'chat');
      this.connectChat();
    }
    if (q.get('ui') === '0') this.setUiHidden(true);
    this.renderVotes();
    this.syncUI();
    requestAnimationFrame((t) => this.loop(t));
  }

  // ───────────────────────── 關卡流程 ─────────────────────────

  private newLevel(driver: Driver): void {
    const daily = driver === 'human' && this.mode === 'daily';
    this.dailyDate = dailyKey(new Date());
    const rng = new SeededRng(daily ? dailySeed(this.dailyDate) : generateSeed());
    // 每日挑戰固定 6 色：手機與電腦必須拿到同一關
    const maxColors = daily || window.innerWidth < window.innerHeight ? 6 : 8;
    this.level =
      driver === 'ai'
        ? generateLevel(specForShow(rng, maxColors), rng)
        : generateForLevel(daily ? 14 : this.playerLevel, rng, maxColors);
    this.theme = rollTheme(rng, this.level.spec.colors, daily ? undefined : this.theme);
    this.driver = driver;
    if (!daily && this.mode === 'daily') this.mode = 'solo';
    this.daily = daily;
    this.rankable = driver === 'human' && !daily;
    this.hinted = false;
    this.star = this.rankable && this.playerLevel >= 3 ? pickStarColor(this.level, rng) : null;
    this.applyMusic();
    this.deal();
  }

  private applyMusic(): void {
    this.sound.setTrack(this.music === 'none' ? null : this.music === 'scene' ? SCENE_MUSIC[this.theme.mood] : this.music);
  }

  private deal(keepRival = false): void {
    this.ranked = this.rankable && this.driver === 'human';
    this.clean = this.driver === 'human';
    this.preview = this.deadTold = false;
    this.lateTip = '';
    this.deadWait = 0;
    this.board = cloneBoard(this.level.board);
    this.hidden = this.level.hidden.map((h) => h.slice());
    this.history = [];
    this.selected = -1;
    this.moves = 0;
    this.clock = 0;
    this.started = false;
    this.extraPeg = false;
    this.firstDone = null;
    this.flow = 'playing';
    this.plan = null;
    this.aiPicked = false;
    this.aiWait = 0.6;
    this.combo = this.comboLeft = this.bestCombo = 0;
    if (!keepRival) this.rivalTime = 0;
    this.rivalLost = false;
    // 連勝越多 AI 越快；手感起點約每步 3.4 秒
    this.rivalTotal = this.level.par * Math.max(1.5, 3.4 * 0.93 ** this.streak);
    this.round.clear();
    this.renderVotes();
    this.chatMoves = 0;
    this.chatVoters.clear();
    this.scene.loadLevel(this.board, this.hidden, this.level.spec.capacity, this.theme);
    this.syncUI();
    this.coach();
    if (this.stage === 'game' && this.driver === 'human') {
      if (this.star !== null && this.playerLevel <= 4) this.toast(tr`⭐ 主角色：先完成有金邊的${this.starName}環，多拿 1 顆星`, 6);
      else {
        const tip = this.level.spec.boss ? tr('👑 魔王關！神秘環要露出來才看得到顏色') : this.level.spec.mystery > 0 ? tr('❓ 這關有神秘環，搬開上面的環才會現形') : '';
        if (this.el('coach').textContent) this.lateTip = tip;
        else if (tip) this.toast(tip);
      }
    }
  }

  /** 把桿上的環倒進桌面環堆，倒完再執行 then。 */
  private clearThen(then: () => void): void {
    if (this.flow === 'clearing') return;
    this.flow = 'clearing';
    this.selected = -1;
    this.pendingNext = then;
    this.scene.releaseRings();
    this.syncUI();
  }

  private next(): void {
    if (this.flow !== 'won') return;
    // 每日挑戰玩完就回到一般闖關
    if (this.mode === 'daily') this.mode = 'solo';
    this.clearThen(() => this.newLevel(this.driver));
  }

  private enterGame(driver: Driver, mode: Mode = 'solo'): void {
    this.stage = 'game';
    this.mode = mode;
    if (driver === 'human') this.clearThen(() => this.newLevel('human'));
    this.driver = driver;
    this.syncUI();
  }

  private get earned(): 1 | 2 | 3 {
    return starsFor(this.moves, this.level.par, this.extraPeg || this.hinted);
  }

  private get starName(): string {
    return this.star === null ? '' : tr(colorName(this.theme.paints[this.star].hex));
  }

  private get gotStar(): boolean {
    return this.star !== null && this.firstDone === this.star;
  }

  private onPegDone(nth: number): void {
    this.sound.pegDone(nth);
    this.syncProgress();
    if (this.flow === 'playing' && isSolved(this.board, this.level.spec.capacity) && !this.scene.unfinished) {
      this.onWin();
    }
  }

  private onWin(): void {
    this.flow = 'won';
    // 已計分的局不能再還原，否則可以重複領星
    if (this.ranked || this.clean) this.hideToast();
    this.scene.party();
    this.sound.win();
    if (this.driver === 'ai') this.aiCleared++;
    if (this.ranked) {
      const before = nextTrophy(this.totalStars);
      this.totalStars += this.earned + (this.gotStar ? 1 : 0);
      store(KEY_STARS, String(this.totalStars));
      if (before && this.totalStars >= before.stars) {
        this.wearTrophy(TROPHIES.indexOf(before));
        this.toast(tr`🎉 解鎖新獎座「${tr(before.name)}」！已經幫你換上`, 5);
      }
      const cleared = this.playerLevel;
      if (cleared > readNumber(KEY_BEST, 0)) store(KEY_BEST, String(cleared));
      this.playerLevel++;
      store(KEY_LEVEL, String(this.playerLevel));
    }
    if (this.mode === 'duel' && this.driver === 'human' && !this.rivalLost && this.ranked && !this.hinted) {
      this.streak++;
      store(KEY_STREAK, String(this.streak));
    }
    this.wonTotal = this.wonTimer = this.driver === 'ai' ? 3.4 : this.mode === 'chat' ? 8 : Infinity;
    // AI 過關也要填好內容：玩家可能在慶祝途中換手，面板會立刻出現
    this.showWin();
    this.syncUI();
  }

  // ───────────────────────── 走棋 ─────────────────────────

  /** 已翻開的同色連續環數；神秘環沒露臉前不會跟著走。 */
  private visibleRun(peg: number): number {
    return visibleRun(this.board[peg], this.hidden[peg]);
  }

  private countFor(from: number, to: number): number {
    return movableCount(this.board, this.level.spec.capacity, from, to, this.visibleRun(from));
  }

  private commit(from: number, to: number): number {
    const count = this.countFor(from, to);
    if (count === 0) return 0;
    const move = { from, to, count };
    const merged = this.board[to].length > 0;
    applyMove(this.board, move);
    this.hidden[from].length = this.board[from].length;
    while (this.hidden[to].length < this.board[to].length) this.hidden[to].push(false);
    this.history.push(move);
    this.preview = false;
    this.deadWait = 0.3;
    if (this.driver === 'human') this.hideToast();
    if (this.driver === 'ai') {
      // 對決途中交給 AI 等於放棄，連勝中斷
      if (this.mode === 'duel' && this.ranked && this.started && !this.rivalLost) {
        this.streak = 0;
        store(KEY_STREAK, '0');
      }
      this.ranked = this.clean = false;
      this.hinted = true;
    }
    this.moves++;
    this.started = true;
    this.selected = -1;
    this.scene.moveRings(move, this.speed > 1);
    const topAt = this.hidden[from].length - 1;
    if (topAt >= 0 && this.hidden[from][topAt]) {
      this.hidden[from][topAt] = false;
      this.scene.reveal(from, topAt);
    }
    if (isPegComplete(this.board[to], this.level.spec.capacity)) {
      if (this.firstDone === null) {
        this.firstDone = this.board[to][0];
        if (this.gotStar) this.toast(tr('⭐ 主角色第一個完成！過關多拿 1 顆星'));
      }
      // 整根完成時，還蓋著的神秘環一起現形
      this.hidden[to].forEach((h, slot) => h && this.scene.reveal(to, slot));
      this.hidden[to].fill(false);
      this.scene.setPegDone(to, true);
    }
    this.bumpCombo(merged);
    this.round.clear();
    if (this.mode === 'chat') this.renderVotes();
    if (isSolved(this.board, this.level.spec.capacity)) this.scene.finale(to, from);
    this.syncUI();
    this.coach();
    return count;
  }

  private tapPeg(peg: number): void {
    if (this.stage !== 'game' || this.driver !== 'human' || this.flow !== 'playing') return;
    if (peg < 0 || peg >= this.board.length) {
      this.deselect();
      return;
    }
    const cap = this.level.spec.capacity;
    // 觀眾的預覽不算主播拿起的環：主播第一下永遠是「拿起」
    if (this.preview) {
      this.selected = -1;
      this.preview = false;
    }
    if (this.selected === peg) {
      this.deselect();
      return;
    }
    if (this.selected >= 0) {
      if (this.commit(this.selected, peg) > 0) return;
      // 放不下：若點到的桿可拿，就改拿那根
      if (this.board[peg].length === 0 || isPegComplete(this.board[peg], cap)) {
        this.reject(peg);
        return;
      }
      this.sound.deny();
      this.scene.shake(peg);
    } else if (this.board[peg].length === 0 || isPegComplete(this.board[peg], cap)) {
      this.reject(peg);
      return;
    }
    this.selected = peg;
    this.scene.select(peg, this.visibleRun(peg));
    this.sound.pick();
    this.coach();
  }

  private reject(peg: number): void {
    this.sound.deny();
    this.scene.shake(peg);
    this.deselect();
  }

  private deselect(): void {
    this.selected = -1;
    this.preview = false;
    this.scene.select(-1, 0);
    this.coach();
  }

  /** 走成死局就馬上說，不讓玩家白走；同一個死局只提醒一次 */
  private checkDead(): void {
    if (this.flow !== 'playing' || this.driver !== 'human' || this.deadTold) return;
    const cap = this.level.spec.capacity;
    if (isSolved(this.board, cap) || solve(this.board, cap, 5000).status !== 'dead') return;
    this.deadTold = true;
    this.offerRescue();
  }

  private offerRescue(): void {
    this.el('undo').classList.add('pulse');
    if (!this.extraPeg) this.el('peg').classList.add('pulse');
    this.toast(tr('這樣走下去解不開了'), 12, tr('退回有救的地方'), () => {
      for (let n = this.stepsToRescue(); n > 0; n--) this.undo();
    });
  }

  private undo(): void {
    if (this.flow !== 'playing') return;
    const m = this.history.pop();
    if (!m) return;
    if (isPegComplete(this.board[m.to], this.level.spec.capacity)) this.scene.setPegDone(m.to, false);
    const back = { from: m.to, to: m.from, count: m.count };
    applyMove(this.board, back);
    this.hidden[m.to].length = this.board[m.to].length;
    while (this.hidden[m.from].length < this.board[m.from].length) this.hidden[m.from].push(false);
    this.moves--;
    this.deadTold = false;
    this.deadWait = 0;
    if (this.driver === 'human') this.hideToast();
    if (!this.board.some((p) => isPegComplete(p, this.level.spec.capacity))) this.firstDone = null;
    this.combo = this.comboLeft = 0;
    this.round.clear();
    this.renderVotes();
    this.plan = null;
    this.deselect();
    this.scene.moveRings(back, true);
    this.syncUI();
  }

  private hint(): void {
    if (this.flow !== 'playing') return;
    const cap = this.level.spec.capacity;
    // 主角色還沒定案時，提示優先帶玩家拿到它
    const starred = this.star !== null && this.ranked && this.firstDone === null ? solve(this.board, cap, 4000, this.star) : null;
    const result = starred?.status === 'solved' ? starred : solve(this.board, cap);
    if (result.status === 'solved' && result.moves.length > 0) {
      const m = result.moves[0];
      this.selected = m.from;
      this.scene.select(m.from, this.visibleRun(m.from));
      this.scene.hint(m.to);
      this.scene.point(m.to);
      this.sound.pick();
      this.toast(tr`${m.from + 1} 號桿 → ${m.to + 1} 號桿${this.hinted ? '' : tr(this.mode === 'duel' ? '（用過提示：最多 2★、不加連勝）' : '（用過提示，這關最多 2★）')}`);
      this.hinted = true;
      this.preview = false;
      this.syncUI();
      return;
    }
    if (result.status === 'dead') {
      this.offerRescue();
      return;
    }
    this.toast(tr('這局面太複雜，提示也想不出來，先復原幾步看看'));
  }

  /** 死局後再走還是死局，所以可以用二分搜尋找出最後一個有解的時間點。 */
  private stepsToRescue(): number {
    const states: Board[] = [cloneBoard(this.board)];
    for (let i = this.history.length - 1; i >= 0; i--) {
      const b = cloneBoard(states[states.length - 1]);
      const m = this.history[i];
      applyMove(b, { from: m.to, to: m.from, count: m.count });
      states.push(b);
    }
    let lo = 0;
    let hi = states.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (solve(states[mid], this.level.spec.capacity, 6000).status === 'solved') hi = mid;
      else lo = mid;
    }
    return hi;
  }

  private addPeg(): void {
    if (this.extraPeg || this.flow !== 'playing') return;
    this.extraPeg = true;
    this.board.push([]);
    this.hidden.push([]);
    this.plan = null;
    this.scene.addPeg();
    this.deadTold = false;
    this.hideToast();
    this.sound.reveal();
    this.syncUI();
  }

  private wearTrophy(i: number): void {
    if (TROPHIES[i].stars > this.totalStars) {
      this.toast(tr`再拿 ${TROPHIES[i].stars - this.totalStars} 顆星就能解鎖「${tr(TROPHIES[i].name)}」`);
      return;
    }
    this.trophy = i;
    store(KEY_TROPHY, String(i));
    this.scene.setTrophy(i);
    this.syncUI();
  }

  private syncTrophies(): void {
    const next = nextTrophy(this.totalStars);
    this.el('goal').textContent = next ? tr`★ ${this.totalStars}・再 ${next.stars - this.totalStars} 顆解鎖${tr(next.name)}` : masterText(this.totalStars);
    this.el('shelf').querySelectorAll('button').forEach((b, i) => {
      const locked = TROPHIES[i].stars > this.totalStars;
      b.classList.toggle('locked', locked);
      b.setAttribute('aria-pressed', String(i === this.trophy));
      b.setAttribute('aria-label', `${tr(TROPHIES[i].name)}${locked ? tr`，需要 ${TROPHIES[i].stars} 顆星` : ''}`);
    });
  }

  // ───────────────────────── 引導與連擊 ─────────────────────────

  /** 第一關前兩步用箭頭帶著做；其他時候負責收起箭頭。 */
  private coach(): void {
    this.scene.point(-1);
    this.el('coach').textContent = '';
    const learning =
      this.stage === 'game' && this.driver === 'human' && (this.ranked || this.daily) && this.playerLevel === 1 && this.mode !== 'chat' &&
      this.moves < 2 && this.flow === 'playing';
    if (!learning) {
      if (this.lateTip && this.flow === 'playing') this.toast(this.lateTip, 4);
      this.lateTip = '';
      return;
    }
    const r = solve(this.board, this.level.spec.capacity);
    if (r.status !== 'solved' || r.moves.length === 0) return;
    const picked = this.selected >= 0;
    // 玩家自己拿了別根也沒關係：能放就指向能放的地方
    const target = picked
      ? (r.moves[0].from === this.selected ? r.moves[0].to : usefulMoves(this.board, this.level.spec.capacity).find((m) => m.from === this.selected)?.to)
      : r.moves[0].from;
    if (target === undefined) return;
    this.scene.point(target);
    this.el('coach').textContent = tr(picked ? '放到箭頭那根桿' : this.moves === 0 ? '把同色疊成一整根：先點箭頭那根桿' : '再點箭頭那根桿，拿起木環');
  }

  private bumpCombo(merged: boolean): void {
    if (this.driver !== 'human') return;
    this.combo = merged ? this.combo + 1 : 0;
    this.comboLeft = 4;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if (this.combo < 2) return;
    this.sound.combo(this.combo);
    const el = this.el('combo');
    el.textContent = tr`${this.combo} 連擊`;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  // ───────────────────────── 對決與聊天室 ─────────────────────────

  private tickDuel(dt: number): void {
    const duel = this.mode === 'duel' && this.driver === 'human' && this.stage === 'game';
    if (!duel || this.flow !== 'playing') return;
    // 玩家走第一步才開始計時，看盤面不扣時間；自己已解完、環還在落下時也不再計時
    if (this.started && !this.rivalLost && !isSolved(this.board, this.level.spec.capacity)) {
      this.rivalTime += dt;
      if (this.rivalTime >= this.rivalTotal) {
        this.rivalLost = true;
        this.streak = 0;
        store(KEY_STREAK, '0');
        this.sound.lose();
        this.toast(tr('🤖 AI 先完成了！按「重來」再拚一次，或慢慢解完'), 5);
      }
    }
    this.el('me').style.transform = `scaleX(${progressOf(this.board, this.level.board)})`;
    const rival = Math.min(1, this.rivalTime / this.rivalTotal);
    this.el('rival').style.transform = `scaleX(${rival})`;
    this.el('duel').classList.toggle('danger', rival > 0.8 && !this.rivalLost);
    const text = this.rivalLost ? tr('連勝中斷') : tr`🔥 ${this.streak} 連勝`;
    if (this.el('streak').textContent !== text) this.el('streak').textContent = text;
  }

  private onChat(m: ChatMessage): void {
    if (this.mode !== 'chat' || this.driver !== 'human' || this.flow !== 'playing') return;
    const vote = parseVote(m.text, this.board.length);
    // 走不通的票直接忽略，不讓它浪費整輪
    if (!vote || this.countFor(vote.from, vote.to) === 0) return;
    this.round.cast(m.user, vote);
    this.chatVoters.add(m.user);
    const lead = this.round.tally()[0];
    // 把目前領先的選擇直接演在桿子上，觀眾馬上看到自己的影響
    this.renderVotes();
    // 主播手上正拿著環，就不搶他的選取
    if (this.selected >= 0 && !this.preview) return;
    this.preview = true;
    if (this.selected !== lead.from) this.sound.pick();
    this.selected = lead.from;
    this.scene.select(lead.from, this.visibleRun(lead.from));
    this.scene.hint(lead.to);
    this.scene.point(lead.to);
  }

  private tickChat(dt: number): void {
    if (this.mode !== 'chat' || this.driver !== 'human' || this.stage !== 'game' || this.flow !== 'playing') return;
    if (this.chatStatus === 'demo' && !this.scene.busy && (this.demoWait -= dt) <= 0) {
      this.demoWait = 0.25 + Math.random() * 1.1;
      this.demoVote();
    }
    const win = this.round.tick(dt);
    this.el('vote-bar').style.transform = `scaleX(${this.round.remaining / this.round.seconds})`;
    if (!win) return;
    if (this.commit(win.from, win.to) > 0) {
      // 模擬觀眾走過的是示範局，不能替玩家刷進度
      if (this.chatStatus === 'demo') this.ranked = this.clean = false;
      this.chatMoves++;
      this.toast(tr`${tr(win.leader)} 帶頭：${win.from + 1} → ${win.to + 1}（${win.votes} 票）`);
      this.syncUI();
    }
    this.renderVotes();
  }

  /** 還沒接頻道時的模擬觀眾：多半投好棋，偶爾亂投。 */
  private demoVote(): void {
    const cap = this.level.spec.capacity;
    const moves = usefulMoves(this.board, cap);
    if (moves.length === 0) {
      this.undo();
      return;
    }
    let m = moves[Math.floor(Math.random() * moves.length)];
    if (Math.random() < 0.65) {
      const r = solve(this.board, cap, 3000);
      if (r.status === 'solved' && r.moves[0]) m = r.moves[0];
      else if (r.status === 'dead' && Math.random() < 0.5) {
        this.undo();
        return;
      }
    }
    const names = ['模擬觀眾小虎', '模擬觀眾阿貓', '模擬觀眾珍奶', '模擬觀眾夜貓', '模擬觀眾豆花', '模擬觀眾鹹酥雞'];
    this.onChat({ user: names[Math.floor(Math.random() * names.length)], text: `${m.from + 1}到${m.to + 1}` });
  }

  private renderVotes(): void {
    const list = this.el('votes');
    list.replaceChildren();
    const rows = this.round.tally().slice(0, 3);
    for (const t of rows) {
      const li = document.createElement('li');
      const bar = document.createElement('i');
      bar.style.width = `${(100 * t.votes) / Math.max(1, this.round.voters)}%`;
      const label = document.createElement('span');
      label.textContent = `${t.from + 1} → ${t.to + 1}`;
      const n = document.createElement('b');
      n.textContent = tr`${t.votes} 票`;
      li.append(bar, label, n);
      list.append(li);
    }
    if (rows.length === 0) {
      const li = document.createElement('li');
      li.className = 'idle';
      li.textContent = tr('在聊天室打「2到5」就能投票');
      list.append(li);
    }
  }

  private connectChat(): void {
    const input = this.el('channel') as HTMLInputElement;
    if (this.twitch) {
      this.twitch.close();
      this.twitch = null;
      this.chatStatus = 'demo';
      this.round.clear();
      this.renderVotes();
      this.syncUI();
      return;
    }
    const channel = cleanChannel(input.value);
    if (!channel) {
      this.toast(tr('頻道名稱是 3～25 個英文、數字或底線'));
      return;
    }
    store(KEY_CHANNEL, channel);
    this.round.clear();
    this.chatVoters.clear();
    this.deselect();
    this.renderVotes();
    this.twitch = new TwitchChat(
      channel,
      (m) => this.onChat(m),
      (s) => {
        this.chatStatus = s;
        // 真的連上後從乾淨的一關開始，不接示範局
        if (s === 'online' && !this.ranked && this.mode === 'chat' && this.driver === 'human' && this.flow === 'playing') {
          this.clearThen(() => this.newLevel('human'));
        }
        this.syncUI();
      }
    );
  }

  private snapshot(): Snapshot {
    const { level, theme, moves, clock, extraPeg, star, firstDone, rankable, ranked, daily, dailyDate, clean, hinted, started, bestCombo, rivalTime, rivalTotal, rivalLost, streak } = this;
    return {
      level, theme, moves, clock, extraPeg, star, firstDone, rankable, ranked, daily, dailyDate, clean, hinted, started, bestCombo, rivalTime, rivalTotal, rivalLost, streak,
      board: cloneBoard(this.board), hidden: this.hidden.map((h) => h.slice()), history: this.history.slice(),
    };
  }

  /** 執行會丟掉進度的動作，並給幾秒鐘反悔 */
  private withUndo(text: string, act: () => void): void {
    const point = this.driver === 'human' && this.moves > 0 ? { saved: this.snapshot(), mode: this.mode } : this.undoPoint;
    this.hideToast();
    act();
    if (point) this.offerUndo(text, point);
  }

  private offerUndo(text: string, point: { saved: Snapshot; mode: Mode }, label = tr('還原')): void {
    this.toast(text, 6, label, () => this.restore(point.saved, point.mode));
    this.undoPoint = point;
  }

  private restore(s: Snapshot, mode: Mode): void {
    // 看過 AI 走棋就等於用過提示
    const peeked = this.driver === 'ai' && (this.level !== s.level || this.moves !== s.moves);
    // AI 還沒動就取消：盤面沒變，換手就好，不必重新發牌
    if (this.driver === 'ai' && !peeked && this.flow === 'playing') {
      this.setDriver('human');
      return;
    }
    const apply = (): void => {
      Object.assign(this, s);
      this.hinted ||= peeked;
      this.mode = mode;
      this.driver = 'human';
      this.flow = 'playing';
      this.selected = -1;
      this.preview = this.deadTold = false;
      this.combo = this.comboLeft = this.deadWait = 0;
      this.plan = null;
      this.round.clear();
      store(KEY_STREAK, String(this.streak));
      this.applyMusic();
      this.scene.loadLevel(this.board, this.hidden, this.level.spec.capacity, this.theme);
      this.board.forEach((p, i) => isPegComplete(p, this.level.spec.capacity) && this.scene.setPegDone(i, true));
      this.syncUI();
      this.coach();
    };
    if (this.flow === 'clearing') this.pendingNext = apply;
    else apply();
  }

  private async share(): Promise<void> {
    const score = `${'⭐'.repeat(this.earned + (this.gotStar ? 1 : 0))} ${tr`${this.moves} 步・${this.clockText()}・最高 ${this.bestCombo} 連擊`}`;
    const title = this.daily
      ? tr`每日挑戰 ${this.dailyDate}`
      : this.mode === 'duel' && !this.rivalLost
        ? tr`贏了 AI ${(this.rivalTotal - this.rivalTime).toFixed(1)} 秒，${this.streak} 連勝！`
        : this.mode === 'chat' && this.chatMoves > 0
          ? tr`聊天室 ${this.chatVoters.size} 人合力解開第 ${this.playerLevel - 1} 關`
          : tr`第 ${this.playerLevel - 1} 關完成`;
    const text = `${tr('疊環大師')} ${title}\n${score}\n${location.origin}${location.pathname}${this.daily ? '?daily=1' : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      this.toast(tr('成績已複製，貼給朋友比一比'));
    } catch {
      this.toast(tr('這個瀏覽器不允許複製，請直接截圖分享'));
    }
  }

  // ───────────────────────── AI 自動播放 ─────────────────────────

  private setDriver(driver: Driver): void {
    if (this.driver === driver) return;
    const point = { saved: this.snapshot(), mode: this.mode };
    this.driver = driver;
    this.deselect();
    this.plan = null;
    this.aiPicked = false;
    this.aiWait = 0.5;
    if (driver === 'ai') {
      if (this.flow === 'playing' && !isSolved(this.board, this.level.spec.capacity) && (this.ranked || (this.daily && this.clean))) {
        this.hideToast();
        this.offerUndo(tr('🤖 AI 接手，這關不計成績'), point, tr('取消'));
      }
      if (this.flow === 'won') this.wonTimer = Math.min(this.wonTimer, 2);
    } else if (this.flow === 'playing') {
      this.hideToast();
      this.toast(this.clean ? tr('✋ 換你玩，成績照算') : tr`✋ 換你接手！過關後回到第 ${this.playerLevel} 關`);
    }
    this.syncUI();
  }

  private runAi(dt: number): void {
    if (this.flow !== 'playing' || this.scene.busy) return;
    this.aiWait -= dt * this.speed;
    if (this.aiWait > 0) return;
    if (!this.plan) {
      const r = solve(this.board, this.level.spec.capacity, 20000);
      if (r.status !== 'solved') {
        // 玩家留下的死局：能退就退，不能退就換新關
        if (this.history.length > 0) {
          this.undo();
          this.aiWait = 0.15;
        } else {
          this.clearThen(() => this.newLevel(this.driver));
        }
        return;
      }
      this.plan = r.moves;
    }
    const step = this.plan[0];
    if (!step) return;
    if (!this.aiPicked) {
      this.scene.select(step.from, this.visibleRun(step.from));
      this.scene.hint(step.to);
      this.sound.pick();
      this.aiPicked = true;
      this.aiWait = 0.32;
      return;
    }
    this.aiPicked = false;
    const moved = this.commit(step.from, step.to);
    step.count -= moved;
    // 神秘環擋住時一次搬不完，下一輪繼續同一步
    if (moved === 0) this.plan = null;
    else if (step.count <= 0) this.plan.shift();
    this.aiWait = 0.12 + Math.random() * 0.4;
  }

  // ───────────────────────── 介面 ─────────────────────────

  private el(id: string): HTMLElement {
    return this.ui.querySelector<HTMLElement>(`#rs-${id}`)!;
  }

  private mountUI(): void {
    const portal = lobbyUrl(import.meta.env.BASE_URL);
    const tool = (id: string, icon: string, label: string, key: string): string =>
      `<button type="button" class="tool" id="rs-${id}" title="${tr`${tr(label)}（${key}）`}">${icon}<span>${label}</span></button>`;
    this.ui.innerHTML = `
      <div class="vignette"></div>
      <header class="hud">
        <a class="chip" href="${portal}" aria-label="返回遊戲大廳">${ICON.back}<span class="wide">大廳</span></a>
        <div class="status">
          <div class="level" id="rs-level"></div>
          <div class="meta" id="rs-meta"></div>
          <div class="progress" id="rs-progress"></div>
          <div class="star-goal" id="rs-star-goal"><i></i><span></span></div>
        </div>
        <div class="right">
          <button type="button" class="chip" id="rs-eye" aria-label="隱藏介面（點畫面恢復）" title="隱藏介面">${ICON.eye}</button>
          <button type="button" class="chip" id="rs-marks" aria-label="色盲輔助符號" title="色盲輔助符號（C）">${ICON.marks}</button>
          <button type="button" class="chip" id="rs-sound" aria-haspopup="dialog" aria-expanded="false"></button>
        </div>
      </header>
      <section class="audio" id="rs-audio" role="dialog" aria-label="設定：音樂、音量與動態">
        <div class="tracks" id="rs-tracks">
          ${STYLES.map((s) => `<button type="button" data-music="${s.id}"><b>${s.name}</b><span>${s.ambience}</span></button>`).join('')}
          <button type="button" data-music="scene"><b>跟隨場景</b><span>每關依布景換曲</span></button>
          <button type="button" data-music="none"><b>不放音樂</b><span>只留木環音效</span></button>
        </div>
        ${VOLUME_ROWS.map(([k, n]) => `<label>${n}<input type="range" min="0" max="100" data-volume="${k}" /></label>`).join('')}
        <label class="check"><input type="checkbox" id="rs-calm" />減少動態（鏡頭與彩紙）</label>
        <button type="button" class="mute" id="rs-mute"></button>
      </section>
      <footer class="tools" id="rs-tools">
        ${tool('undo', ICON.undo, '復原', 'Z')}
        ${tool('hint', ICON.hint, '提示', 'H')}
        ${tool('peg', ICON.peg, '加一根桿', 'P')}
        ${tool('restart', ICON.restart, '重來', 'R')}
        ${tool('shuffle', ICON.shuffle, '換一關', 'N')}
        ${tool('auto', ICON.auto, '自動', 'A')}
      </footer>
      <footer class="tools" id="rs-autobar">
        ${tool('take', ICON.hand, '換我玩', 'A')}
        <button type="button" class="tool" id="rs-speed" title="播放速度"><b></b><span>速度</span></button>
        ${tool('skip', ICON.shuffle, '下一關', 'N')}
      </footer>
      <div class="tags" id="rs-tags" aria-hidden="true"></div>
      <div class="coach" id="rs-coach" role="status"></div>
      <div class="combo" id="rs-combo" aria-hidden="true"></div>
      <div class="duel" id="rs-duel">
        <label>你</label><u><i id="rs-me"></i></u>
        <label>AI</label><u class="ai"><i id="rs-rival"></i></u>
        <em id="rs-streak"></em>
      </div>
      <aside class="chat" id="rs-chat">
        <h3>聊天室投票<small id="rs-chat-state"></small></h3>
        <div class="vote-time"><i id="rs-vote-bar"></i></div>
        <ul id="rs-votes"></ul>
        <form id="rs-chat-form">
          <input id="rs-channel" placeholder="Twitch 頻道名稱" aria-label="Twitch 頻道名稱" autocomplete="off" spellcheck="false" maxlength="60" />
          <button type="submit" id="rs-connect"></button>
        </form>
      </aside>
      <div class="toast" id="rs-toast" role="status"></div>
      <section class="title" id="rs-title">
        <h1>疊環大師</h1>
        <p>把同色木環疊成一整根。每一關都是隨機洗出來的，而且保證有解。</p>
        <div class="cta">
          <button type="button" class="big" id="rs-play"></button>
        </div>
        <div class="modes">
          <button type="button" id="rs-m-chat"><b>聊天室一起玩</b><span>觀眾打「2到5」投票</span></button>
          <button type="button" id="rs-m-duel"><b>對決 AI</b><span id="rs-duel-sub"></span></button>
          <button type="button" id="rs-m-daily"><b>每日挑戰</b><span id="rs-daily-sub"></span></button>
          <button type="button" id="rs-watch"><b>自動播放</b><span>直播待機背景</span></button>
        </div>
        <div class="trophies">
          <span id="rs-goal"></span>
          <div id="rs-shelf">${TROPHIES.map((t) => `<button type="button" title="${tr`${tr(t.name)}（${t.stars} 顆星）`}">${t.icon}</button>`).join('')}</div>
        </div>
      </section>
      <section class="win" id="rs-win" aria-live="polite">
        <div class="stars" id="rs-stars"></div>
        <h2 id="rs-win-title"></h2>
        <p id="rs-win-meta"></p>
        <p id="rs-win-goal"></p>
        <div class="win-btns">
          <button type="button" class="big ghost" id="rs-share">複製成績</button>
          <button type="button" class="big" id="rs-next"><i id="rs-bar"></i><span id="rs-next-label">下一關</span></button>
        </div>
      </section>`;
    localize(this.ui);
    this.ui.querySelector('.hud .right')!.append(languagePicker());
  }

  private bindInput(stage: HTMLElement): void {
    const on = (id: string, fn: () => void): void => {
      this.el(id).addEventListener('click', () => {
        this.sound.unlock();
        fn();
        // 避免之後按空白鍵又觸發同一顆按鈕
        (document.activeElement as HTMLElement | null)?.blur?.();
      });
    };
    const restart = (): void => {
      // 對決重來不重置 AI 的時間，否則快輸時重來就能保住連勝
      if (this.flow === 'playing') this.withUndo(tr('已重來'), () => this.deal(this.mode === 'duel' && !this.rivalLost));
    };
    const shuffle = (): void => {
      if (this.flow === 'won') this.next();
      else if (this.flow === 'playing' && !this.daily)
        this.withUndo(tr('已換一關'), () => {
          if (this.mode === 'duel' && this.ranked && this.started && !this.rivalLost) {
            this.streak = 0;
            store(KEY_STREAK, '0');
          }
          this.clearThen(() => this.newLevel(this.driver));
        });
    };
    const toggleAuto = (): void => this.setDriver(this.driver === 'ai' ? 'human' : 'ai');
    const mute = (): void => {
      this.sound.setVolumes(this.volumes, !this.sound.muted);
      store(KEY_SOUND, this.sound.muted ? 'off' : 'all');
      this.toast(tr(this.sound.muted ? '已靜音' : '已開啟聲音'));
      this.syncUI();
    };
    const panel = (open: boolean): void => {
      this.el('audio').classList.toggle('show', open);
      this.el('sound').setAttribute('aria-expanded', String(open));
    };
    this.el('tracks').querySelectorAll<HTMLElement>('button').forEach((b) =>
      b.addEventListener('click', () => {
        this.sound.unlock();
        this.music = b.dataset.music as MusicChoice;
        store(KEY_MUSIC, this.music);
        this.applyMusic();
        this.syncUI();
      })
    );
    this.el('audio').querySelectorAll<HTMLInputElement>('input[type=range]').forEach((r) =>
      r.addEventListener('input', () => {
        this.volumes[r.dataset.volume as keyof Volumes] = Number(r.value) / 100;
        this.sound.setVolumes(this.volumes, false);
        store(KEY_SOUND, 'all');
        store(KEY_VOLUMES, JSON.stringify(this.volumes));
        this.syncUI();
      })
    );
    on('mute', mute);
    this.el('calm').addEventListener('change', () => {
      const on = (this.el('calm') as HTMLInputElement).checked;
      this.setCalm(on);
      store(KEY_CALM, on ? '1' : '0');
    });
    // 點面板以外的地方就關閉
    window.addEventListener('pointerdown', (e) => {
      if (!(e.target as Element).closest?.('#rs-audio, #rs-sound')) panel(false);
    });
    on('undo', () => this.undo());
    on('hint', () => this.hint());
    on('peg', () => this.addPeg());
    on('restart', restart);
    on('shuffle', shuffle);
    on('skip', shuffle);
    on('auto', toggleAuto);
    on('take', toggleAuto);
    on('sound', () => panel(!this.el('audio').classList.contains('show')));
    on('eye', () => this.setUiHidden(true));
    on('play', () => this.enterGame('human'));
    on('watch', () => this.enterGame('ai'));
    on('m-chat', () => this.enterGame('human', 'chat'));
    on('m-duel', () => this.enterGame('human', 'duel'));
    on('m-daily', () => this.enterGame('human', 'daily'));
    const marks = (): void => {
      this.marks = !this.marks;
      store(KEY_MARKS, this.marks ? '1' : '0');
      this.scene.setMarks(this.marks);
      this.toast(tr(this.marks ? '已顯示每色專屬符號' : '已隱藏符號'));
      this.syncUI();
    };
    on('marks', marks);
    this.el('shelf').querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => this.wearTrophy(i)));
    on('share', () => void this.share());
    this.el('chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.connectChat();
      (this.el('channel') as HTMLInputElement).blur();
    });
    try {
      (this.el('channel') as HTMLInputElement).value = localStorage.getItem(KEY_CHANNEL) ?? '';
    } catch {
      // ignore
    }
    on('next', () => this.next());
    on('speed', () => {
      this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length];
      this.syncUI();
    });

    stage.addEventListener('pointerdown', (e) => {
      this.sound.unlock();
      if (this.uiHidden) {
        this.setUiHidden(false);
        return;
      }
      this.tapPeg(this.scene.pick(e.clientX, e.clientY));
    });
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.stage !== 'game') return;
      this.sound.unlock();
      const human = this.driver === 'human';
      if (/^[0-9]$/.test(e.key)) {
        const peg = e.key === '0' ? 9 : Number(e.key) - 1;
        if (peg < this.board.length) this.tapPeg(peg);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'z' && human) this.undo();
      else if (k === 'h' && human) this.hint();
      else if (k === 'p' && human) this.addPeg();
      else if (k === 'r' && human) restart();
      else if (k === 'n') shuffle();
      else if (k === 'a') toggleAuto();
      else if (k === 'm') mute();
      else if (k === 'c') marks();
      else if (k === 'escape') {
        panel(false);
        this.deselect();
      }
      else if ((k === ' ' || k === 'enter') && this.flow === 'won' && document.activeElement === document.body) this.next();
    });
  }

  private onResize = (): void => this.syncUI();

  private setCalm(on: boolean): void {
    this.scene.calm = on;
    this.ui.classList.toggle('is-calm', on);
    (this.el('calm') as HTMLInputElement).checked = on;
  }

  private setUiHidden(hidden: boolean): void {
    this.uiHidden = hidden;
    this.syncUI();
  }

  private hideToast(): void {
    this.toastTimer = 0;
    this.toastAction = false;
    this.undoPoint = null;
    // 按鈕要跟著移除：只變透明的話，玩家誤點原位置仍會觸發
    this.el('toast').querySelector('button')?.remove();
    this.el('toast').classList.remove('show');
  }

  /** 有按鈕的提示優先，不會被一般訊息蓋掉 */
  private toast(text: string, sec = 2.6, label?: string, act?: () => void): void {
    if (this.toastAction && !act) return;
    const t = this.el('toast');
    t.textContent = text;
    this.toastAction = !!act;
    if (label && act) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', () => {
        if (!this.toastAction) return;
        this.hideToast();
        act();
      });
      t.append(b);
    }
    t.classList.add('show');
    this.toastTimer = sec;
  }

  private showWin(): void {
    const stars = this.earned;
    this.el('stars').innerHTML = [1, 2, 3].map((n) => `<b class="${n <= stars ? 'on' : ''}">★</b>`).join('') + (this.ranked && this.gotStar ? '<b class="on bonus">★</b>' : '');
    const duel = this.mode === 'duel' && this.ranked;
    const name = this.ranked ? tr`第 ${this.playerLevel - 1} 關完成` : this.daily ? tr`${this.dailyDate} 挑戰完成` : tr('完成！');
    this.ui.classList.toggle('can-share', this.driver === 'human' && (this.ranked || (this.daily && this.clean)));
    this.el('win-title').textContent = !duel
      ? name
      : this.rivalLost
        ? tr('完成！這次 AI 比較快')
        : tr`贏 AI ${(this.rivalTotal - this.rivalTime).toFixed(1)} 秒・${this.streak} 連勝`;
    this.el('win-meta').textContent = tr`${this.moves} 步・${this.clockText()}・${
      this.mode === 'chat' && this.chatMoves > 0
        ? tr`聊天室 ${this.chatVoters.size} 人投出 ${this.chatMoves} 步`
        : tr`AI 參考解 ${this.level.par} 步`
    }${this.bestCombo > 2 ? tr`・最高 ${this.bestCombo} 連擊` : ''}`;
    const goal = nextTrophy(this.totalStars);
    this.el('win-goal').textContent = this.ranked && goal ? tr`再 ${goal.stars - this.totalStars} ★ 解鎖「${tr(goal.name)}」獎座` : this.ranked ? masterText(this.totalStars) : '';
    if (this.daily && this.clean) {
      // 同一天只留最好的成績
      const [day, got] = (readText(KEY_DAILY)).split('|');
      store(KEY_DAILY, `${this.dailyDate}|${Math.max(stars, day === this.dailyDate ? Number(got) || 0 : 0)}`);
    }
  }

  private clockText(): string {
    const s = Math.floor(this.clock);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  private syncMeta(): void {
    const text =
      this.driver === 'ai'
        ? tr`${themeName(this.theme)}・已完成 ${this.aiCleared} 關`
        : tr`${themeName(this.theme)}・${this.moves} 步・${this.clockText()}`;
    const meta = this.el('meta');
    if (meta.textContent !== text) meta.textContent = text;
  }

  /** 手機上的桿號：3D 號碼牌太小，改用 HTML 標籤貼在底座前 */
  private syncTags(): void {
    const box = this.el('tags');
    const small = window.innerWidth <= 700 || window.innerHeight <= 480;
    const show = (small || this.ui.classList.contains('is-chat')) && this.stage === 'game' && !this.uiHidden;
    box.hidden = !show;
    if (!show) return;
    while (box.children.length < this.board.length) box.append(document.createElement('i'));
    while (box.children.length > this.board.length) box.lastChild!.remove();
    for (let i = 0; i < this.board.length; i++) {
      const el = box.children[i] as HTMLElement;
      const p = this.scene.basePoint(i);
      if (el.textContent !== String(i + 1)) el.textContent = String(i + 1);
      if (p) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
    }
  }

  private syncProgress(): void {
    const cap = this.level.spec.capacity;
    const done = new Set(this.board.filter((p) => isPegComplete(p, cap)).map((p) => p[0]));
    this.el('progress').innerHTML = this.theme.paints
      .map((p, i) => `<i class="${done.has(i) ? 'done' : ''}" style="--c:#${p.hex.toString(16).padStart(6, '0')}"></i>`)
      .join('');
    const goal = this.el('star-goal');
    const show = this.star !== null && this.ranked && this.driver === 'human' && this.stage === 'game';
    this.ui.classList.toggle('has-star', show);
    this.scene.setStarColor(show && (this.firstDone === null || this.gotStar) ? this.star! : -1);

    goal.className = `star-goal${show && this.theme.paints[this.star!].metal > 0.5 ? ' metal' : ''}${show ? ' show' : ''}${this.firstDone === null ? '' : this.gotStar ? ' got' : ' lost'}`;
    if (show) {
      goal.style.setProperty('--c', `#${this.theme.paints[this.star!].hex.toString(16).padStart(6, '0')}`);
      goal.querySelector('span')!.textContent = this.firstDone === null ? tr`先完成${this.starName} +1★` : this.gotStar ? tr`${this.starName}到手 +1★` : tr('這關沒搶到');
    }
  }

  private syncUI(): void {
    const c = this.ui.classList;
    c.toggle('is-title', this.stage === 'title');
    c.toggle('is-ai', this.driver === 'ai');
    c.toggle('is-won', this.stage === 'game' && this.flow === 'won' && this.driver === 'human');
    c.toggle('is-hidden', this.uiHidden);
    this.el('level').textContent =
      this.driver === 'ai'
        ? tr('自動播放')
        : this.ranked
          ? tr`第 ${this.flow === 'won' ? this.playerLevel - 1 : this.playerLevel} 關${this.level.spec.boss ? ' 👑' : ''}`
          : this.daily
            ? tr('每日挑戰')
            : this.mode === 'chat'
              ? tr('示範局（不計進度）')
              : tr('接手局');
    if (this.flow === 'clearing') this.el('level').textContent = tr('準備下一關');
    c.toggle('is-daily', this.daily);
    this.el('hint').querySelector('span')!.textContent = this.hinted && this.driver === 'human' && (this.ranked || this.daily) ? tr('提示・2★') : tr('提示');
    c.toggle('is-duel', this.stage === 'game' && this.mode === 'duel' && this.driver === 'human');
    c.toggle('is-chat', this.stage === 'game' && this.mode === 'chat' && this.driver === 'human');
    this.el('duel-sub').textContent = this.streak > 0 ? tr`目前 ${this.streak} 連勝` : tr('搶在 AI 之前解完');
    let daily = '';
    try {
      daily = localStorage.getItem(KEY_DAILY) ?? '';
    } catch {
      // ignore
    }
    const [day, got] = daily.split('|');
    this.el('daily-sub').textContent = day === dailyKey(new Date()) ? tr`今天 ${'★'.repeat(Number(got) || 0)}` : tr('每天一關，大家都一樣');
    this.el('next-label').textContent = this.mode === 'daily' ? tr('繼續闖關') : tr('下一關');
    this.el('connect').textContent = tr(this.twitch ? '中斷' : '連線');
    this.el('chat-state').textContent = tr({
      demo: '模擬觀眾示範中',
      connecting: '連線中…',
      online: '已連線',
      offline: '斷線，自動重連中',
    }[this.chatStatus]);
    this.el('play').textContent = this.playerLevel > 1 ? tr`繼續第 ${this.playerLevel} 關` : tr('開始遊戲');
    this.el('marks').setAttribute('aria-pressed', String(this.marks));
    this.syncTrophies();
    const s = this.el('sound');
    s.innerHTML = this.sound.muted ? ICON.off : ICON.all;
    s.setAttribute('aria-label', tr`音樂與音量${this.sound.muted ? tr('（已靜音）') : ''}`);
    s.title = tr('音樂與音量（M 靜音）');
    this.el('mute').textContent = tr(this.sound.muted ? '取消靜音' : '全部靜音');
    this.el('tracks').querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.music === this.music)));
    this.el('audio').querySelectorAll<HTMLInputElement>('input[type=range]').forEach((r) => (r.value = String(Math.round(this.volumes[r.dataset.volume as keyof Volumes] * 100))));
    this.el('speed').querySelector('b')!.textContent = `${this.speed}×`;
    (this.el('undo') as HTMLButtonElement).disabled = this.history.length === 0;
    (this.el('peg') as HTMLButtonElement).disabled = this.extraPeg;
    this.el('undo').classList.remove('pulse');
    this.el('peg').classList.remove('pulse');
    this.syncMeta();
    this.syncProgress();
    this.updateSafeArea();
  }

  /** 讓鏡頭避開目前顯示的面板，並依實際 HUD 與工具列高度調整，窄螢幕也不會蓋到桿子 */
  private updateSafeArea(): void {
    const c = this.ui.classList;
    const h = window.innerHeight;
    const wide = window.innerWidth > h;
    const short = h <= 480;
    if (this.stage === 'title') {
      this.scene.setSafeArea(short ? 20 : 60, Math.min(h * 0.62, this.el('title').offsetHeight - 80), 0);
      return;
    }
    if (this.uiHidden) {
      this.scene.setSafeArea(24, 24, 0);
      return;
    }
    const duel = c.contains('is-duel') && wide;
    const chat = c.contains('is-chat') && wide;
    const planned = (duel ? (short ? 128 : 146) : 84) + (this.star !== null && this.ranked ? 34 : 0);
    const hud = this.ui.querySelector<HTMLElement>('.hud')!.getBoundingClientRect().bottom + 12;
    const bar = h - this.el(this.driver === 'ai' ? 'autobar' : 'tools').getBoundingClientRect().top + 12;
    this.scene.setSafeArea(
      Math.max(planned, Math.min(Math.ceil(hud), Math.floor(h * 0.32))),
      Math.max(90, Math.min(Math.ceil(bar), Math.floor(h * 0.28))),
      chat ? (short ? 190 : 244) : 0
    );
  }

  // ───────────────────────── 主迴圈 ─────────────────────────

  private tick(dt: number): void {
    this.scene.speed = this.driver === 'ai' ? this.speed : 1;
    if (this.driver === 'ai') this.runAi(dt);
    this.tickDuel(dt);
    this.tickChat(dt);
    if (this.comboLeft > 0 && (this.comboLeft -= dt) <= 0) this.combo = 0;
    if (this.flow === 'playing' && this.started) this.clock += dt;
    if (this.flow === 'won') {
      this.wonTimer -= dt * (this.driver === 'ai' ? this.speed : 1);
      this.el('bar').style.transform = `scaleX(${this.wonTotal === Infinity ? 0 : Math.max(0, 1 - this.wonTimer / this.wonTotal)})`;
      if (this.wonTimer <= 0) this.next();
    }
    if (this.flow === 'clearing' && this.scene.empty) {
      const go = this.pendingNext;
      this.pendingNext = null;
      go?.();
    }
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) this.hideToast();
    if (this.deadWait > 0 && (this.deadWait -= dt) <= 0) this.checkDead();
    this.scene.update(dt);
    this.syncMeta();
  }

  /** 測試用：不繪圖直接快轉 */
  advance(seconds: number): void {
    for (let t = 0; t < seconds; t += 1 / 60) this.tick(1 / 60);
  }

  private loop(now: number): void {
    const frame = (now - this.last) / 1000;
    this.last = now;
    this.tick(Math.min(Math.max(frame, 0), 0.05));
    // 對決越接近終點、連擊越多，編曲越滿
    this.sound.update(this.mode === 'duel' && this.started ? 0.5 + 0.5 * Math.min(1, this.rivalTime / this.rivalTotal) : Math.min(1, 0.35 + this.combo * 0.08));
    this.scene.render();
    this.syncTags();
    this.scene.tuneQuality(frame);
    requestAnimationFrame((t) => this.loop(t));
  }
}

localize();
const app = new RingSortApp();
(window as unknown as { __RING_SORT__: RingSortApp }).__RING_SORT__ = app;
