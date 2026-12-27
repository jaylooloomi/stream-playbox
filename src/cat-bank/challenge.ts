import { SeededRng } from '../engine/prng';
import type { CoinKind } from './choreography';
import type { CatBankSimulation, PokeResult } from './simulation';

export const COIN_VALUE: Record<CoinKind, number> = { copper: 1, silver: 2, gold: 5, lucky: 20 };
export const ROUND_SECONDS = 60;
const PINCH_PENALTY = 2;
const PERFECT_BONUS = 4;
const GREED_MULT = 2;
const MAX_MULT = 5;
/** 餵對貓點的菜：便宜的銅幣也因此有價值；貪心時一樣加倍，冒險才划算 */
const ORDER_BONUS = 3;

/** 嘴饞時間：連吃不同幣種，點菜加分最多疊到 2 倍 */
const FEAST_SECONDS = 10;
const MAX_VARIETY = 2;
/** 倍率封頂之後，每多連吃幾枚就再賞一次 */
const COMBO_EVERY = 6;
const COMBO_BONUS = 25;

export type ChallengeNote =
  | { type: 'combo'; points: number }
  | { type: 'score'; points: number; kind: CoinKind; ordered: boolean }
  | { type: 'good'; late: boolean }
  | { type: 'perfect'; points: number }
  | { type: 'pinch'; seconds: number }
  | { type: 'over' };

export type ChallengeState = 'ready' | 'running' | 'last' | 'over';

/**
 * 60 秒貪心挑戰：
 * 穩穩拿 1 枚沒有風險；貪心拿 2 枚分數加倍，但一定卡住，要抓門打開的時機戳進去。
 * 夾到手會斷連擊、扣時間。連續貪心門會越關越快，穩拿一次才會消氣。
 * 貓還會點菜：餵到牠想吃的那種硬幣有額外加分。
 */
export class GreedChallenge {
  state: ChallengeState = 'ready';
  timeLeft = ROUND_SECONDS;
  score = 0;
  streak = 0;
  bestStreak = 0;
  perfects = 0;
  pinches = 0;
  private notes: ChallengeNote[] = [];
  /** 貓現在想吃的硬幣；拿起硬幣的當下就算數，並立刻點下一道 */
  order: CoinKind | null = null;
  orders = 0;
  private feastBite = false;
  /** 嘴饞時間從剩幾秒開始；跟著題目變，同一題人人一樣 */
  readonly feastAt: number;
  /** 嘴饞時間裡連續換了幾種口味 */
  variety = 0;
  private lastFeast: CoinKind | null = null;
  private greedy = false;
  /** 這一口拿對了的那種硬幣，吃下去之前都在 */
  matched: CoinKind | null = null;
  private seen: unknown = null;
  private abandoned = 0;

  /** rookie：第一次玩，第一次夾到手不處罰 */
  constructor(private sim: CatBankSimulation, seed?: number, private rookie = false) {
    sim.reset(seed);
    this.feastAt = new SeededRng((seed ?? Math.floor(Math.random() * 1e9)) + 77).int(24, 44);
    sim.auto = false;
    sim.skill = true;
    sim.speed = 1.75;
  }

  /** 嘴饞時間：中段 10 秒，貓什麼都想吃，每一枚都算點菜；連著換口味加更多 */
  get feast(): boolean {
    return this.state === 'running' && this.timeLeft <= this.feastAt && this.timeLeft > this.feastAt - FEAST_SECONDS;
  }

  get multiplier(): number {
    return Math.min(MAX_MULT, 1 + Math.floor(this.streak / 2));
  }

  /** 計時從第一枚硬幣開始，看說明不扣時間 */
  onFeed(): void {
    if (this.state === 'ready') this.state = 'running';
  }

  onPoke(r: PokeResult): void {
    if (r === 'pinch') {
      this.pinches++;
      if (this.rookie) {
        this.rookie = false;
        this.notes.push({ type: 'pinch', seconds: 0 });
        return;
      }
      this.streak = 0;
      this.timeLeft = Math.max(0, this.timeLeft - PINCH_PENALTY);
      this.notes.push({ type: 'pinch', seconds: PINCH_PENALTY });
    } else if (r === 'perfect') {
      this.perfects++;
      this.add(PERFECT_BONUS * this.multiplier, (points) => ({ type: 'perfect', points }));
    } else {
      this.notes.push({ type: 'good', late: r === 'late' });
    }
  }

  step(dt: number): void {
    if (this.state === 'ready') this.takeOrder();
    if (this.state === 'ready' || this.state === 'over') return;
    this.sim.speed = 1.75 + 0.55 * (1 - this.timeLeft / ROUND_SECONDS);
    const cycle = this.sim.currentCycle;
    if (cycle && cycle !== this.seen) {
      this.seen = cycle;
      this.greedy = cycle.plan.coins === 2;
      this.feastBite = this.feast;
      this.matched = this.order && cycle.coinKinds.includes(this.order) ? this.order : null;
      if (this.matched) this.order = null;
    }
    this.takeOrder();
    for (const kind of this.sim.drainSwallowed()) {
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const ordered = kind === this.matched || this.feastBite;
      if (ordered) {
        if (kind === this.matched) this.matched = null;
        this.orders++;
      }
      if (this.feastBite) {
        this.variety = kind === this.lastFeast ? 1 : Math.min(MAX_VARIETY, this.variety + 1);
        this.lastFeast = kind;
      }
      const bonus = ordered ? ORDER_BONUS * (this.feastBite ? this.variety : 1) : 0;
      const points = (COIN_VALUE[kind] + bonus) * (this.greedy ? GREED_MULT : 1);
      this.add(points * this.multiplier, (p) => ({ type: 'score', points: p, kind, ordered }));
      const over = this.streak - (MAX_MULT - 1) * 2;
      if (over > 0 && over % COMBO_EVERY === 0) this.add(COMBO_BONUS, (p) => ({ type: 'combo', points: p }));
    }
    if (this.state === 'running') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft === 0) {
        this.state = 'last';
        this.sim.cancelQueued();
      }
    }
    // 時間到還卡著又沒人戳：等 3 秒就自己通，這局才結束得了
    if (this.state === 'last' && this.sim.phase === 'stuck') {
      this.abandoned += dt;
      if (this.abandoned > 3) this.sim.releaseJam();
    }
    // 時間到了也讓貓把手上這枚吃完，分數照算
    if (this.state === 'last' && !this.sim.currentCycle) {
      this.state = 'over';
      this.notes.push({ type: 'over' });
    }
  }

  /** 只點桌上現在拿得到的；拿光了就換一道，不會出現無解的菜單 */
  private takeOrder(): void {
    if (!this.sim.settled) return;
    const free = this.sim.pile.filter((p) => p.kind !== 'lucky' && this.sim.isFree(p)).map((p) => p.kind);
    if (this.order && free.includes(this.order)) return;
    const kinds = (['copper', 'silver', 'gold'] as const).filter((k) => free.includes(k));
    this.order = kinds.length ? kinds[(this.orders * 7 + this.sim.stats.eaten * 5 + free.length) % kinds.length] : null;
  }

  private add(points: number, note: (p: number) => ChallengeNote): void {
    this.score += points;
    this.notes.push(note(points));
  }

  drainNotes(): ChallengeNote[] {
    const n = this.notes;
    this.notes = [];
    return n;
  }

  /** 離開挑戰，把模擬還原成一般模式 */
  dispose(): void {
    this.sim.skill = false;
    this.sim.speed = 1;
    this.sim.reset();
  }
}
