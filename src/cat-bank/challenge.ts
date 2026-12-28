import { tr } from '../../games/cat-bank/lang';
import { generateSeed, SeededRng } from '../engine/prng';
import type { CoinKind } from './choreography';
import type { CatBankSimulation, PokeResult } from './simulation';

export const COIN_VALUE: Record<CoinKind, number> = { copper: 1, silver: 2, gold: 5, lucky: 20 };
export const ROUND_SECONDS = 60;
const PINCH_PENALTY = 2;
const PERFECT_BONUS = 8;
/** 小費時段的完美已經乘上很高的倍率，底分另計 */
const TIP_BONUS = 8;
const BULLSEYE_BONUS = 10;
const GREED_MULT = 2;
const MAX_MULT = 5;
/** 餵對貓點的菜：便宜的銅幣也因此有價值；連續挑對越加越多，挑錯歸零 */
const ORDER_BONUS = 3;
const ORDER_CHAIN = 4;
export const MAX_CHAIN = 5;
/** 枚數也剛好：要 1 枚就穩拿、要 2 枚就貪心帶到兩枚一樣的。沒有固定節奏可以背，每一口都要看 */
export const FIT_ONE = 8;
export const FIT_TWO = 13;
const WANT_TWO = 0.15;
/** 隨便幾枚都行的菜：穩拿是確定的，2 枚要第一下就戳得完美才有大賞，夾到手連剛好的加分都沒了 */
const WANT_ANY = 0.85;
const ANY_TWO_BONUS = 70;
/**
 * 隨便幾枚都行時穩拿的安撫賞：每道菜貓開的價不同，火氣越高再加一點，最後乘上連對數。
 * 兩邊的分數都寫在按鈕上，差距不大時要看火氣、剩餘時間和自己戳得準不準，沒有固定答案。
 */
const OFFERS = [2, 14, 50, 105] as const;
const OFFER_HEAT = 8;
/** 火氣超過這個程度，貓吃膩了，貪心加成縮水：再厲害也要偶爾穩拿 */
export const GREED_LIMIT = 3;
const TIRED_MULT = 1;
/** 剩幾秒開始門越來越快、最後快多少（每秒開合次數） */
const HASTE_FROM = 22;
const HASTE = 0.8;
/** 吃到幸運幣，下一次貪心的倍數 */
export const LUCKY_MULT = 6;
/** 連對本來就滿的時候，補滿連對等於沒給，改成直接加分 */
const LUCKY_FULL = 60;
const CALM_MULT = 5;

/** 每局中段一次特別時段，依題目抽一種：嘴饞什麼都吃、門不發火、完美戳入重賞 */
export type RoundEvent = 'feast' | 'calm' | 'tips';
const EVENTS: readonly RoundEvent[] = ['feast', 'calm', 'tips'];
/** 小費時段：完美戳入的加分倍數從這裡起跳，每連續一次再加一階；中斷就重來 */
const TIPS_STEP = 5;
const TIPS_MAX = 20;
/** 門越急小費越多：這段時間值得冒著高火氣一路貪心 */
const HOT_TIP = 2;
const EVENT_SECONDS = 13;
const FEAST_BONUS = 7;
const MAX_VARIETY = 5;
/** 每多換一種口味再加這麼多；兩枚吃到一樣的就從頭算 */
export const VARIETY_STEP = 10;
/** 倍率封頂之後，每多連吃幾枚就再賞一次 */
const COMBO_EVERY = 6;
const COMBO_BONUS = 25;

export type ChallengeNote =
  | { type: 'combo'; points: number }
  | { type: 'score'; points: number; kind: CoinKind; ordered: boolean; fit: boolean }
  | { type: 'good'; late: boolean; bet: boolean }
  | { type: 'perfect'; points: number; bullseye: boolean; bet: boolean }
  | { type: 'pinch'; seconds: number; bet: boolean }
  | { type: 'over' };

/** 靠技巧、不靠累積的目標；每項有銅銀金三級 */
export interface Achievement {
  id: string;
  goals: readonly [number, number, number];
  /** 當成今日目標時的門檻：各項難度拉齊，普通玩家大約一半的局做得到 */
  daily: number;
  /** 還沒上手的人今日目標改用這個，不然一次都拿不到 */
  easy: number;
  /** 老手的今日目標，不然每天都是送分 */
  hard: number;
  name(goal: number): string;
  value(g: GreedChallenge): number;
}
export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'clean', daily: 7, easy: 1, hard: 10, goals: [3, 8, 11], name: (n) => tr`2 枚剛好 ${n} 次，沒夾到手`, value: (g) => (g.pinches ? 0 : g.fitPairs) },
  { id: 'steady', daily: 5, easy: 2, hard: 13, goals: [3, 10, 18], name: (n) => tr`連續 ${n} 次完美戳入`, value: (g) => g.bestPerfectRun },
  { id: 'bull', daily: 4, easy: 1, hard: 9, goals: [2, 9, 17], name: (n) => tr`一局 ${n} 次正中`, value: (g) => g.bullseyes },
  { id: 'waiter', daily: 10, easy: 7, hard: 12, goals: [5, 13, 18], name: (n) => tr`連續 ${n} 口幣種枚數都對`, value: (g) => g.bestFit },
  { id: 'streak', daily: 15, easy: 9, hard: 19, goals: [8, 20, 32], name: (n) => tr`連續餵對 ${n} 枚`, value: (g) => g.bestServed },
  { id: 'rich', daily: 16500, easy: 5000, hard: 24500, goals: [4000, 17500, 25000], name: (n) => tr`單局 ${n} 分`, value: (g) => g.score },
  { id: 'feast', daily: 0, easy: 0, hard: 0, goals: [2200, 3400, 4800], name: (n) => tr`「都想吃」時段拿 ${n} 分`, value: (g) => (g.event === 'feast' ? g.eventScore : 0) },
  { id: 'calm', daily: 0, easy: 0, hard: 0, goals: [3300, 4700, 6000], name: (n) => tr`「門不發火」時段拿 ${n} 分`, value: (g) => (g.event === 'calm' ? g.eventScore : 0) },
  { id: 'tips', daily: 0, easy: 0, hard: 0, goals: [3, 5, 6], name: (n) => tr`「小費」時段連續 ${n} 次完美`, value: (g) => g.bestTipRun },
];
/** 今日同題附一個目標，每天輪一項；跟特別時段綁在一起的不列入，免得當天根本遇不到 */
export const EASY_BELOW = 5000;
/** 目標難度照這三個成績連續內插，不會跨過一條線就突然變很難 */
const GOAL_FORMS = [3000, 15000, 27000] as const;
/** form：最近幾局的中間值。不用歷史最高分，一次手氣好不該讓目標永久變難 */
export function dailyGoal(seed: number, form = 9500): { goal: Achievement; at: number } {
  const pool = ACHIEVEMENTS.filter((a) => !(EVENTS as readonly string[]).includes(a.id));
  // 「整局沒夾到手」對新手太難，換成下一項
  const at = (seed * 7) % pool.length;
  const goal = pool[at].id === 'clean' && form < EASY_BELOW ? pool[at + 1] : pool[at];
  // 分數目標直接看自己最近的表現，多一成半；其他項目在三級之間內插
  if (goal.id === 'rich') return { goal, at: Math.max(1500, Math.round((form * 1.15) / 250) * 250) };
  const [lo, mid, hi] = GOAL_FORMS;
  const mix = (from: number, to: number, k: number): number => Math.round(from + (to - from) * Math.min(1, Math.max(0, k)));
  return { goal, at: form < mid ? mix(goal.easy, goal.daily, (form - lo) / (mid - lo)) : mix(goal.daily, goal.hard, (form - mid) / (hi - mid)) };
}
export const MEDALS = ['🥉', '🥈', '🥇'] as const;
export const MARKS_TOTAL = ACHIEVEMENTS.length * MEDALS.length;

/** 這一局達到第幾級：0 沒有、3 金 */
export function medalOf(a: Achievement, g: GreedChallenge): number {
  const v = a.value(g);
  return a.goals.filter((n) => v >= n).length;
}

/** 單局得分的稱號，門檻由低到高 */
export const RANKS: readonly [number, string][] = [
  [0, tr('門夾手練習生')], [500, tr('零錢跑腿')], [1400, tr('合格鏟屎官')], [2600, tr('貓掌操盤手')], [4000, tr('招財貓本人')],
  [5400, tr('貓界央行總裁')], [7000, tr('宇宙首富貓')], [9000, tr('把門玩壞的人')], [11500, tr('貓神代言人')], [14500, tr('門都認得你了')],
  [18000, tr('貓界傳說')], [22000, tr('開門之神')], [26000, tr('門神退休了')], [30000, tr('貓叫你老大')], [34000, tr('這門是你開的')],
];

export function rankOf(score: number): string {
  return RANKS.filter(([min]) => score >= min).pop()![1];
}

/** 這一題的特別時段是哪一種、從剩幾秒開始 */
export function eventOf(seed: number): { at: number; event: RoundEvent } {
  const rng = new SeededRng(seed + 77);
  return { at: rng.int(26, 44), event: EVENTS[rng.int(0, EVENTS.length - 1)] };
}

/** 抽一題自由挑戰，不會連續兩局遇到同一種時段；題目編號可以放進分享連結，朋友玩到的完全一樣 */
export function freshDeal(last?: string): number {
  let seed = generateSeed();
  while (eventOf(seed).event === last) seed = generateSeed();
  return seed;
}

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
  /** 連續吃到牠點的，中間沒拿錯也沒夾到手 */
  private served = 0;
  bestServed = 0;
  perfects = 0;
  pinches = 0;
  /** 枚數剛好的貪心口數 */
  fitPairs = 0;
  /** 連續幾次完美戳入；早戳、晚戳、夾到都會斷 */
  perfectRun = 0;
  bestPerfectRun = 0;
  /** 小費時段裡連續完美幾次 */
  tipRun = 0;
  bestTipRun = 0;
  bullseyes = 0;
  /** 特別時段裡拿到的分數 */
  eventScore = 0;
  /** 貪心過幾口 */
  greedy = 0;
  private wasOn = false;
  private cooling = false;
  private notes: ChallengeNote[] = [];
  /** 貓現在想吃的硬幣；拿起硬幣的當下就算數，並立刻點下一道 */
  order: CoinKind | null = null;
  /** 這道菜要幾枚；0 是 1 或 2 都行 */
  want: 0 | 1 | 2 = 1;
  /** 枚數與幣種都剛好的次數 */
  fits = 0;
  private fitRun = 0;
  bestFit = 0;
  /** 這一口枚數剛好，每枚多加這麼多 */
  private fit = 0;
  orders = 0;
  private feastBite = false;
  /** 吃過幸運幣、還沒用掉的那次加倍 */
  charged = false;
  /** 嘴饞時間從剩幾秒開始；跟著題目變，同一題人人一樣 */
  readonly feastAt: number;
  readonly event: RoundEvent;
  /** 連續挑對點菜的次數 */
  chain = 0;
  /** 嘴饞時間裡連續換了幾種口味 */
  variety = 0;
  private lastFeast: CoinKind | null = null;
  private greed = 1;
  /** 這一口拿對了的那種硬幣，吃下去之前都在 */
  matched: CoinKind | null = null;
  /** 這一口兩枚都是貓點的 */
  pair = false;
  private halfPair = false;
  private seen: unknown = null;
  private abandoned = 0;
  private overtime = 0;
  private readonly taste: SeededRng;

  /** 第一局先不出「1 或 2 枚都行」，一次少學一件事 */
  private readonly firstRound: boolean;
  /** 頭兩局第一次夾到手不處罰 */
  private rookie: boolean;
  /** 收尾加速的份量：第四局起慢慢加上去，前幾局才不會突然變難 */
  private readonly rush: number;
  readonly calmMult: number;

  /** round：這是玩家的第幾局，0 是第一次玩；ease：收尾加速打幾折，還不熟的人慢一點；forgive：每日同題規則人人一樣，只有新手多一次免罰 */
  constructor(private sim: CatBankSimulation, seed = generateSeed(), round = 9, forgive = false, ease = 1) {
    this.firstRound = round === 0;
    this.rookie = forgive || round < 2;
    this.rush = Math.min(1, Math.max(0, round - 2) / 3) * ease;
    // 教學局的時段少賞一點，第二局才容易破紀錄
    this.calmMult = this.firstRound ? GREED_MULT + 1 : CALM_MULT;
    sim.reset(seed);
    const plan = eventOf(seed);
    this.feastAt = plan.at;
    // 第一局固定最好懂的：門不發火、儘管貪心
    this.event = this.firstRound ? 'calm' : plan.event;
    this.taste = new SeededRng(seed + 4321);
    sim.auto = false;
    sim.skill = true;
    sim.speed = 1.75;
  }

  /** 嘴饞時間：中段一小段，貓什麼都想吃，每一枚都算點菜；連著換口味加更多 */
  get feast(): boolean {
    return this.event === 'feast' && this.eventOn;
  }

  /** 小費時段：完美戳入重賞，而且貓不會膩；代價是門照樣越關越快 */
  get tipping(): boolean {
    return this.event === 'tips' && this.eventOn;
  }

  /** 小費時段裡，現在完美戳入一次實際拿幾分 */
  get tipPoints(): number {
    return TIP_BONUS * this.nextTip * this.multiplier;
  }

  /** 下一次完美戳入值幾倍 */
  get nextTip(): number {
    return Math.min(TIPS_MAX, TIPS_STEP * (this.tipRun + 1)) + HOT_TIP * this.sim.heat;
  }

  /** 該全力貪心的時段 */
  get greedTime(): boolean {
    return this.eventOn && this.event !== 'feast';
  }

  /** 特別時段進行中 */
  get eventOn(): boolean {
    return this.state === 'running' && this.timeLeft <= this.feastAt && this.timeLeft > this.feastAt - EVENT_SECONDS;
  }

  /** 現在貪心是幾倍；下一口會先讓火氣加一 */
  get greedMult(): number {
    if (this.event === 'calm' && this.eventOn) return this.calmMult;
    if (this.charged) return LUCKY_MULT;
    return this.sim.heat + 1 > GREED_LIMIT && !this.tipping && !this.feast ? TIRED_MULT : GREED_MULT;
  }

  /** 現在穩拿一枚能多拿多少安撫賞 */
  get soothe(): number {
    return this.order && this.want === 0 && !this.eventOn ? (this.offer + OFFER_HEAT * Math.min(GREED_LIMIT, this.sim.heat)) * Math.max(1, this.chain) : 0;
  }

  /** 隨便幾枚都行時，貪心兩枚、第一下就戳得完美，大約拿幾分 */
  get pairWorth(): number {
    if (!this.order || this.want !== 0) return 0;
    const each = COIN_VALUE[this.order] + FIT_TWO + ANY_TWO_BONUS + ORDER_BONUS + ORDER_CHAIN * (Math.min(MAX_CHAIN, this.chain + 1) - 1);
    return 2 * each * this.greedMult * this.multiplier;
  }

  /** 同樣貪心兩枚，但第一下沒戳完美：大賞和剛好的加分都沒了 */
  get missWorth(): number {
    return this.pairWorth && this.pairWorth - 2 * (ANY_TWO_BONUS + FIT_TWO) * this.greedMult * this.multiplier;
  }

  /** 同一道菜穩拿一枚大約拿幾分 */
  get safeWorth(): number {
    if (!this.order || this.want !== 0) return 0;
    return (COIN_VALUE[this.order] + FIT_ONE + this.soothe + ORDER_BONUS + ORDER_CHAIN * (Math.min(MAX_CHAIN, this.chain + 1) - 1)) * this.multiplier;
  }
  /** 這一口賭了大賞，等第一下戳得怎樣才算數 */
  private bet = false;
  private lastSoothe = 0;
  /** 這道菜貓開的安撫賞 */
  private offer = 0;
  private offers: number[] = [];

  /** 特別時段還剩幾秒，畫面倒數一律讀這裡 */
  get eventLeft(): number {
    return this.eventOn ? this.timeLeft - this.feastAt + EVENT_SECONDS : 0;
  }

  get multiplier(): number {
    return Math.min(MAX_MULT, 1 + Math.floor(this.streak / 2));
  }

  /** 計時從第一枚硬幣開始，看說明不扣時間 */
  onFeed(): void {
    if (this.state === 'ready') this.state = 'running';
  }

  onPoke(r: PokeResult): void {
    this.abandoned = 0;
    // 賭的只有第一下：大賞到手或飛走，畫面要說。免罰的那次夾手不算，還能再試
    const bet = this.bet && !(r === 'pinch' && this.rookie);
    if (bet) {
      this.bet = false;
      this.fit = r === 'perfect' ? this.fit + ANY_TWO_BONUS : 0;
    }
    if (r === 'pinch') {
      this.perfectRun = this.tipRun = 0;
      this.pinches++;
      if (this.rookie) {
        this.rookie = false;
        this.notes.push({ type: 'pinch', seconds: 0, bet });
        return;
      }
      this.streak = this.served = 0;
      this.timeLeft = Math.max(0, this.timeLeft - PINCH_PENALTY);
      this.notes.push({ type: 'pinch', seconds: PINCH_PENALTY, bet });
    } else if (r === 'perfect') {
      this.perfects++;
      this.bestPerfectRun = Math.max(this.bestPerfectRun, ++this.perfectRun);
      const tip = this.tipping;
      const tipMult = this.nextTip;
      this.tipRun = tip ? this.tipRun + 1 : 0;
      this.bestTipRun = Math.max(this.bestTipRun, this.tipRun);
      if (this.sim.bullseye) this.bullseyes++;
      // 貓吃膩的時候戳再準也不加賞，不然一直貪心又會變成最佳解
      const bullseye = this.sim.bullseye && this.greed > TIRED_MULT;
      const bonus = (tip ? TIP_BONUS * tipMult : PERFECT_BONUS) + (bullseye ? BULLSEYE_BONUS : 0);
      this.add(bonus * this.multiplier, (points) => ({ type: 'perfect', points, bullseye, bet }));
    } else {
      this.perfectRun = this.tipRun = 0;
      this.notes.push({ type: 'good', late: r === 'late', bet });
    }
  }

  step(dt: number): void {
    if (this.state === 'ready') this.takeOrder();
    if (this.state === 'ready' || this.state === 'over') return;
    this.sim.speed = 1.75 + 0.45 * (1 - this.timeLeft / ROUND_SECONDS) + 0.08 * (this.multiplier - 1);
    // 連擊越高、先點好下一枚的人越快：手速要換得到分數
    this.sim.rush = 1.35 + 0.15 * (this.multiplier - 1);
    this.sim.calmTime = this.event === 'calm' && this.eventOn;
    // 時段一結束門就消氣：趁機全力貪心不必事後還債，配合時段才真的划算
    if (this.wasOn && !this.eventOn) this.cooling = true;
    // 正在等門時不能動火氣：門速一變，門會瞬間跳位
    if (this.cooling && this.sim.phase !== 'stuck') {
      this.cooling = false;
      this.sim.heat = 0;
    }
    this.wasOn = this.eventOn;
    // 收尾越來越急：熟手也得繃緊
    if (this.sim.phase !== 'stuck') this.sim.haste = HASTE * this.rush * Math.max(0, 1 - this.timeLeft / HASTE_FROM);
    const cycle = this.sim.currentCycle;
    if (cycle && cycle !== this.seen) {
      this.seen = cycle;
      this.greed = cycle.plan.coins < 2 ? 1 : this.sim.calm ? this.calmMult : this.charged ? LUCKY_MULT : this.sim.heat > GREED_LIMIT && !this.tipping && !this.feast ? TIRED_MULT : GREED_MULT;
      // 時段的倍率可能跟幸運一樣大，不能拿數字判斷用掉了沒
      // 只管下一口：先看菜單值不值得賭，再決定要不要挖
      if (!this.sim.calm) this.charged = false;
      if (cycle.plan.coins === 2) this.greedy++;
      this.feastBite = this.feast;
      // 都想吃的時候沒有菜單，舊的那道不算數，不會因此斷連對
      const hits = this.feastBite ? 0 : cycle.coinKinds.filter((k) => k === this.order).length;
      this.matched = hits ? this.order : null;
      this.pair = hits === 2;
      this.timid = this.greedTime && this.want === 2 && cycle.plan.coins < 2;
      const fits = !this.feastBite && hits === cycle.plan.coins && (this.want === 0 || hits === this.want);
      // 膩了還硬塞兩枚：剛好也不加賞，該穩拿一口消氣
      const tired = cycle.plan.coins === 2 && this.greed === TIRED_MULT;
      this.fit = !fits || tired ? 0 : hits === 2 ? FIT_TWO : FIT_ONE + this.lastSoothe;
      this.bet = this.fit > 0 && hits === 2 && this.want === 0;
      if (fits) this.fits++;
      if (fits && hits === 2) this.fitPairs++;
      // 都想吃的時段、挖到幸運幣都不算點錯
      if (fits) this.bestFit = Math.max(this.bestFit, ++this.fitRun);
      else if (!this.feastBite && !cycle.coinKinds.includes('lucky')) this.fitRun = 0;
      if (this.matched) {
        this.order = null;
        // 幣種對、枚數不對：退一格，閉著眼睛照固定節奏拿才不划算
        // 膩了還硬塞兩枚：貓翻臉，連對歸零
        if (tired) this.chain = 0;
        else if (this.fit || !this.chain) this.chain = Math.min(MAX_CHAIN, this.chain + 1);
        else this.chain = Math.max(1, this.chain - 2);
      } else if (!this.feastBite && !cycle.coinKinds.includes('lucky')) this.chain = 0;
    }
    this.takeOrder();
    // 開吃的瞬間火氣就先降了，所以賞金要在開吃前記下來
    if (!cycle || cycle === this.seen) this.lastSoothe = this.soothe;
    for (const kind of this.sim.drainSwallowed()) {
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const pair = this.pair && kind === this.matched;
      const ordered = (kind === this.matched && !this.timid) || this.feastBite;
      if (ordered) this.bestServed = Math.max(this.bestServed, ++this.served);
      else if (kind !== 'lucky') this.served = 0;
      if (ordered) {
        // 貪心帶上的兩枚都是牠點的：兩枚都算
        if (kind === this.matched && !(pair && !this.halfPair)) this.matched = null;
        this.halfPair = pair && !this.halfPair;
        this.orders++;
      }
      if (this.feastBite) {
        this.variety = kind === this.lastFeast ? 1 : Math.min(MAX_VARIETY, this.variety + 1);
        this.lastFeast = kind;
      }
      const bonus = !ordered ? 0 : this.fit + ORDER_BONUS + ORDER_CHAIN * (Math.max(1, this.chain) - 1) + (this.feastBite ? FEAST_BONUS + VARIETY_STEP * (this.variety - 1) : 0);
      const points = Math.round((COIN_VALUE[kind] + bonus + (kind === 'lucky' && this.chain === MAX_CHAIN ? LUCKY_FULL : 0)) * this.greed * this.multiplier);
      // 幸運幣除了高分，還會讓門立刻消氣：值得花工夫挖出來
      if (kind === 'lucky') {
        this.cooling = true;
        this.charged = true;
        this.chain = Math.min(MAX_CHAIN, this.chain + 2);
      }
      this.add(points, (p) => ({ type: 'score', points: p, kind, ordered, fit: ordered && this.fit > 0 }));
      const over = this.streak - (MAX_MULT - 1) * 2;
      if (over > 0 && over % COMBO_EVERY === 0) this.add(COMBO_BONUS * this.multiplier, (p) => ({ type: 'combo', points: p }));
    }
    // 錢還在落下就搶點的，等第一枚真的拿起來才開始扣時間
    if (this.state === 'running' && this.seen) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft === 0) {
        this.state = 'last';
        this.sim.cancelQueued();
      }
    }
    // 時間到還卡著又沒人戳：等 3 秒就自己通，這局才結束得了
    if (this.state === 'last' && this.sim.phase === 'stuck') {
      // 正在被夾的時間不算放著不管
      if (this.sim.pinch === 0) this.abandoned += dt;
      // 一直狂點、一直被夾，也不能沒完沒了
      this.overtime += dt;
      if (this.abandoned > 3 || (this.overtime > 6 && this.sim.pinch === 0)) {
        // 沒戳就不算貪心成功：只給一般分數，不能靠放著不管白拿
        this.greed = 1;
        this.fit = 0;
        this.sim.releaseJam();
      }
    }
    // 時間到了也讓貓把手上這枚吃完，分數照算
    if (this.state === 'last' && !this.sim.currentCycle) {
      this.state = 'over';
      this.notes.push({ type: 'over' });
    }
  }

  /** 只點桌上現在拿得到的；拿光了就換一道，不會出現無解的菜單 */
  private takeOrder(): void {
    // 橫幅喊貪心加倍，就要湊得出一對，不能一邊叫人貪心一邊只點 1 枚
    this.sim.sorting = this.greedTime;
    if (!this.sim.settled) return;
    const { free } = this.table();
    if (this.greedTime && !free.some((k) => this.pairable(k)) && this.sim.restock()) return;
    if (this.order && free.includes(this.order)) {
      const pairs = this.pairable(this.order);
      if (this.want !== 1 && !pairs) this.want = 1;
      // 貪心加倍的時段裡，還端著「1 枚」的菜單會跟橫幅打架
      // 這種湊不成對就換別種；全桌都湊不成才留著 1 枚
      if (this.want === 2 || !this.greedTime || !free.some((k) => this.pairable(k))) return;
    }
    const kinds = (['copper', 'silver', 'gold'] as const).filter((k) => free.includes(k));
    // 桌上空了、等補幣的空檔不能動亂數：每秒幾格因裝置而異，同一題會抽出不同菜單
    if (!kinds.length) {
      this.order = null;
      return;
    }
    // 第一道一定是 1 枚，先學會挑對；之後桌上湊得出兩枚一樣的，才會點 2 枚
    const roll = this.taste.next();
    // 火氣滿了還點 2 枚，等於逼玩家在斷連對和被夾之間選；這時一定點 1 枚
    const want = this.greedTime ? 2 : this.sim.heat >= GREED_LIMIT ? 1 : this.greedy + this.orders === 0 ? 1 : roll < WANT_TWO ? 2 : roll < WANT_TWO + WANT_ANY ? (this.firstRound ? 1 : 0) : 1;
    const pairs = want === 1 ? [] : kinds.filter((k) => this.pairable(k));
    this.want = pairs.length ? want : 1;
    const menu = pairs.length ? pairs : kinds;
    this.order = menu[this.taste.int(0, menu.length - 1)];
    // 洗牌抽：每四道菜一定大小各一次，最高分比的是打法，不是題目運氣
    if (!this.offers.length) this.offers = [...OFFERS];
    this.offer = this.offers.splice(this.taste.int(0, this.offers.length - 1), 1)[0];
  }

  /** 桌上有沒有一枚，拿起來會順手帶到另一枚一樣的 */
  private pairable(kind: CoinKind): boolean {
    const t = this.table();
    let ok = t.pairs.get(kind);
    if (ok === undefined) {
      ok = this.sim.pile.some((p) => p.kind === kind && this.sim.isFree(p) && this.sim.partner(p)?.kind === kind);
      t.pairs.set(kind, ok);
    }
    return ok;
  }

  /**
   * 桌面快照：每一格都會點菜，但錢堆只在拿走、塌落、補幣時才變。
   * 配對要逐枚找夥伴（O(n²)），每格重算會拖慢遊戲，所以同一個桌面只算一次。
   */
  private snap: { rev: number; size: number; sorting: boolean; free: CoinKind[]; pairs: Map<CoinKind, boolean> } | null = null;

  private table(): { free: CoinKind[]; pairs: Map<CoinKind, boolean> } {
    const rev = this.sim.pileRevision;
    const size = this.sim.pile.length;
    if (!this.snap || this.snap.rev !== rev || this.snap.size !== size || this.snap.sorting !== this.sim.sorting) {
      const free = this.sim.pile.filter((p) => p.kind !== 'lucky' && this.sim.isFree(p)).map((p) => p.kind);
      this.snap = { rev, size, sorting: this.sim.sorting, free, pairs: new Map() };
    }
    return this.snap;
  }

  private add(points: number, note: (p: number) => ChallengeNote): void {
    this.score += points;
    if (this.eventOn) this.eventScore += points;
    this.notes.push(note(points));
  }

  /** 全力貪心的時段裡還穩拿：錢照吃，但不算點菜，配不配合時段才有差 */
  private timid = false;

  drainNotes(): ChallengeNote[] {
    const n = this.notes;
    this.notes = [];
    return n;
  }

  /** 離開挑戰，把模擬還原成一般模式 */
  dispose(): void {
    this.sim.skill = this.sim.calm = this.sim.calmTime = this.sim.sorting = false;
    this.sim.speed = 1;
    this.sim.rush = 1.35;
    this.sim.reset();
  }
}
