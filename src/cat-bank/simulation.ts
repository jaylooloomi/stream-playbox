import { SeededRng } from '../engine/prng';
import {
  BankEvent,
  buildCycle,
  CoinKind,
  CoinPose,
  CoinRest,
  createPlan,
  Cycle,
  neutralPose,
  Pose,
} from './choreography';
import { COIN_H, COIN_R, PILE_CAPACITY } from './layout';

export interface BankStats {
  eaten: number;
  jams: number;
  cycles: number;
}

/** 剩這麼少就補一把新硬幣 */
const REFILL_AT = 5;
const REFILL_TIME = 1.7;
const DROP_INTERVAL = 0.8 / PILE_CAPACITY;

/** 前四成夾著，後六成門彈開、貓大笑 */
const PINCH_TIME = 1.15;
export const MAX_HEAT = 8;
/** 剛卡住時不收輸入，正在預選下一枚的手指才不會被當成亂戳 */
const POKE_GRACE = 0.25;
/** 門開到多少算安全、多少算完美 */
export const GOOD_OPEN = 0.5;
export const PERFECT_OPEN = 0.9;
/** 完美裡的正中：練準了還有得進步 */
export const BULLSEYE_OPEN = 0.985;
export type PokeResult = 'pinch' | 'early' | 'late' | 'perfect';

export type BankPhase = 'idle' | 'playing' | 'stuck';

/**
 * 無限循環導演：亂數劇本 → 時間軸 → 結束後回到同一個起始姿勢，再抽下一份劇本。
 * 不碰 DOM 與 Three.js；同一個 seed 會得到完全相同的演出。
 */
export class CatBankSimulation {
  readonly stats: BankStats = { eaten: 0, jams: 0, cycles: 0 };
  auto = true;
  pile: CoinRest[] = [];
  /** 補幣動畫經過秒數；大於 REFILL_TIME 代表已落定 */
  refillAge = 0;
  /** 這一把從第幾枚開始是新落下的，前面的是桌上本來就有的 */
  private freshFrom = 0;
  private bounceTime = new Float64Array(PILE_CAPACITY);
  /** 演出倍速；門的開合時機不受影響，反應難度才不會跟著亂跳 */
  speed = 1;
  /** 挑戰模式：戳的時機會影響成敗 */
  skill = false;
  /** 玩家預先點好的下一枚 */
  nextPick: CoinRest | null = null;

  /** 貪心帶上的第二枚優先挑一樣的（貪心加倍的時段用），不然常常湊不出一對 */
  sorting = false;

  private pileRev = 0;
  private rng: SeededRng;
  /** 錢堆用獨立亂數：每日同題時，不管怎麼玩，每次補的錢都一樣 */
  private pileRng: SeededRng;
  private cycle: Cycle | null = null;
  private clock = 0;
  private gateIdx = 0;
  private eventIdx = 0;
  private waiting = false;
  private waited = 0;
  private idleLeft: number;
  private bag: (1 | 2)[] = [1, 2, 1];
  private queue: BankEvent[] = [];
  queued: 1 | 2 | null = null;
  private swallowed: CoinKind[] = [];
  private pinchLeft = 0;
  /** 上一次戳是不是正中 */
  bullseye = false;

  constructor(seed: number) {
    this.rng = new SeededRng(seed);
    this.pileRng = new SeededRng(seed ^ 0x2f6b1d);
    this.idleLeft = 0.5;
    this.refill();
  }

  get phase(): BankPhase {
    if (!this.cycle) return 'idle';
    return this.waiting ? 'stuck' : 'playing';
  }

  /** 錢堆每次被拿走、塌落或補幣都會遞增；外部可用來判斷桌面有沒有變，不必每一格重算 */
  get pileRevision(): number {
    return this.pileRev;
  }

  get settled(): boolean {
    return this.refillAge >= REFILL_TIME;
  }

  get currentCycle(): Cycle | null {
    return this.cycle;
  }

  /** 玩家動作：待機時投幣、卡住時伸手推。回傳是否有作用。 */
  act(coins?: 1 | 2): boolean {
    if (this.waiting) return this.poke() !== null;
    return !this.cycle && !this.queued && this.feed(coins ?? this.nextCoins());
  }

  /** 餵硬幣。演出中也能先點好下一枚（只留一格，後點的蓋掉先點的）。 */
  feed(coins: 1 | 2, pick: CoinRest | null = null): boolean {
    if (pick && !this.pile.includes(pick)) return false;
    // 已經指定好下一枚，沒指定的操作（例如連按空白鍵）不能把它洗掉
    if (!pick && this.nextPick) return false;
    this.queued = coins;
    this.nextPick = pick;
    return true;
  }

  /** 卡住時戳一下。只有挑戰模式會失敗：門正在關就會夾到手。 */
  poke(): PokeResult | null {
    if (!this.waiting || this.pinchLeft > 0) return null;
    if (this.skill && this.waited < POKE_GRACE) return null;
    const open = this.doorOpenness;
    if (this.skill && open < GOOD_OPEN) {
      this.pinchLeft = PINCH_TIME;
      return 'pinch';
    }
    const closing = (this.swingTime * this.doorHz) % 1 > 0.5;
    this.passGate();
    this.bullseye = open >= BULLSEYE_OPEN;
    if (open >= PERFECT_OPEN) return 'perfect';
    return closing ? 'late' : 'early';
  }

  /** 自動循環時多停一下，讓貓演別的 */
  rest(seconds: number): void {
    this.idleLeft = Math.max(this.idleLeft, seconds);
  }

  /** 演出取消，不必等完剛才預留的時間 */
  wake(): void {
    this.idleLeft = Math.min(this.idleLeft, 0.5);
  }

  /** 桌上快空、湊不出一對時提早補；還很多枚就不補，新的會沒地方放。回傳有沒有補 */
  restock(): boolean {
    if (!this.settled || this.pile.length >= REFILL_AT + 3) return false;
    this.refill(true);
    return true;
  }

  /** 已經預約下一口之後改按穩拿／貪心，也要跟著改 */
  requeue(coins: 1 | 2): void {
    if (this.queued) this.queued = coins;
  }

  /** 門暫時不發火（挑戰中的特別時段），每一輪開始時設定 */
  calm = false;
  /** 挑戰的「門不發火」時段；這一口開始時才套用，不會演到一半變速 */
  calmTime = false;

  /** 門的火氣：連續貪心會累積，門越關越快；穩拿一次就消一點 */
  heat = 0;
  /** 收尾時門再快一點；等門時不能改，否則門會跳位 */
  haste = 0;
  /** 挑戰中預先點好下一枚，演出就加快：想得快真的能多吃幾口 */
  rush = 1.35;

  get doorHz(): number {
    return this.calm ? 0.8 : 0.6 + Math.min(this.heat, MAX_HEAT) * 0.2 + this.haste;
  }

  /** 不收輸入的那一小段門固定關著，之後才開始擺；不然門越快，一解鎖就戳反而越準 */
  private get swingTime(): number {
    return Math.max(0, this.waited - POKE_GRACE);
  }

  /** 0 = 門夾緊、1 = 全開 */
  get doorOpenness(): number {
    const hz = this.doorHz;
    return 0.5 - 0.5 * Math.cos(this.swingTime * hz * Math.PI * 2);
  }

  /** 夾到手的動畫進度 0..1，沒有夾到時為 0 */
  get pinch(): number {
    return this.pinchLeft > 0 ? 1 - this.pinchLeft / PINCH_TIME : 0;
  }

  /** 卡住的那兩枚已經推通了，只剩吞下去 */
  get freed(): boolean {
    const c = this.cycle;
    return !!c && c.gates.length > 0 && this.gateIdx >= c.gates.length;
  }

  /** 挑戰模式卡住、還沒戳之前，門會自己一開一合 */
  get doorSwinging(): boolean {
    return this.skill && this.waiting;
  }

  /** 清空進度重新開始（進出挑戰模式用） */
  reset(seed?: number): void {
    if (seed !== undefined) {
      this.rng = new SeededRng(seed);
      this.pileRng = new SeededRng(seed ^ 0x2f6b1d);
    }
    this.cycle = null;
    this.waiting = false;
    this.pinchLeft = 0;
    this.queued = this.nextPick = null;
    this.queue = [];
    this.swallowed = [];
    this.idleLeft = 0.5;
    this.heat = this.haste = 0;
    Object.assign(this.stats, { eaten: 0, jams: 0, cycles: 0 });
    this.refill();
  }

  /** 暫停回來時門從關上重新擺，不能靠暫停挑時機 */
  restartDoor(): void {
    if (this.waiting && this.pinchLeft <= 0) this.waited = 0;
  }

  /** 沒人來戳時自己通過，不算玩家的成績 */
  releaseJam(): void {
    if (this.waiting && this.pinchLeft <= 0) this.passGate();
  }

  cancelQueued(): void {
    this.queued = this.nextPick = null;
  }

  drainSwallowed(): CoinKind[] {
    const s = this.swallowed;
    this.swallowed = [];
    return s;
  }

  step(dt: number): void {
    // 切成小步，分頁切回來時也不會跳過卡幣關卡
    let left = Math.min(Math.max(dt, 0), 0.25);
    while (left > 1e-6) {
      const h = Math.min(left, 1 / 60);
      this.tick(h);
      left -= h;
    }
  }

  private tick(dt: number): void {
    this.refillAge += dt * this.speed;
    for (const [c, d] of this.drops) {
      if (this.riding.has(c)) continue;
      d.h += d.v * dt;
      d.v -= 9 * dt;
      if (d.h <= 0) this.drops.delete(c);
    }
    if (!this.cycle) {
      this.idleLeft -= dt;
      if (!this.settled) return;
      if (this.queued) this.start(this.queued);
      else if (this.auto && this.idleLeft <= 0) this.start(this.nextCoins());
      return;
    }
    const c = this.cycle;
    if (this.waiting) {
      this.waited += dt;
      if (this.pinchLeft > 0) {
        this.pinchLeft -= dt;
        // 收手後從「門剛關上」重新算，不會一恢復就又能亂按中
        if (this.pinchLeft <= 0) this.waited = 0;
        return;
      }
      if (!this.auto || this.waited < c.gates[this.gateIdx].autoDelay) return;
      this.passGate();
    }
    let next = this.clock + dt * this.speed * (this.skill && this.queued ? this.rush : 1);
    const gate = c.gates[this.gateIdx];
    if (gate && next >= gate.t) {
      next = gate.t;
      this.waiting = true;
      this.waited = 0;
    }
    this.clock = next;
    if (this.riding.size) {
      const h = Math.max(0, c.coins(next)[0].y - this.ridingFrom);
      for (const q of this.riding) this.drops.set(q, { h, v: 0 });
    }
    while (this.eventIdx < c.events.length && c.events[this.eventIdx].t <= this.clock) {
      const { name, coin } = c.events[this.eventIdx++];
      if (name === 'clink') {
        this.stats.eaten++;
        // 只有挑戰會來收帳；掛著直播一整天，不能一直堆
        if (this.skill) this.swallowed.push(c.coinKinds[coin ?? 0]);
      }
      if (name === 'jam') this.stats.jams++;
      if (name === 'pick') this.collapse();
      // 挑戰中趁貓在吃就補錢，桌上不會空掉，隨時點得到下一枚
      if (name === 'whirr' && this.skill && this.pile.length < REFILL_AT + (this.sorting ? 3 : 0)) this.refill(true);
      this.queue.push(name);
    }
    if (this.clock >= c.duration) this.finish();
  }

  private passGate(): void {
    this.waiting = false;
    this.gateIdx++;
  }

  private start(coins: 1 | 2): void {
    // 預點之後才改成貪心，桌上卻只剩一枚
    if (this.pile.length < 2) coins = 1;
    const first = this.nextPick ?? this.pile[this.rng.int(0, this.pile.length - 1)];
    this.riding = this.covering(first);
    const dig = this.riding.size;
    this.ridingFrom = first.y;
    const picks = [this.take(first)];
    this.queued = this.nextPick = null;
    if (coins === 2) picks.push(this.takeNearest(picks[0]));
    const pull = this.wayOut(first);
    const dragTwo = coins === 2 && this.riding.delete(picks[1]);
    this.calm = this.calmTime;
    if (coins === 1) this.heat = Math.max(0, this.heat - 2);
    else if (!this.calm) this.heat = Math.min(MAX_HEAT, this.heat + 1);
    const plan = createPlan(this.rng, coins, this.skill);
    plan.dig = dig;
    plan.dragTwo = dragTwo;
    plan.pull = pull;
    // 要戳幾下照順序輪流，每日同題才不會靠運氣拉開分數
    if (this.skill) plan.pokes = 1 + (this.stats.jams % 2);
    this.cycle = buildCycle(this.rng, plan, picks);
    this.clock = 0;
    this.gateIdx = 0;
    this.eventIdx = 0;
    this.waiting = false;
  }

  private finish(): void {
    this.cycle = null;
    this.stats.cycles++;
    this.idleLeft = this.rng.range(0.15, 0.8);
    // 玩家已經預點下一枚就等他拿完再補，否則那一下會白點
    if (this.pile.length < (this.nextPick ? 1 : REFILL_AT)) {
      const queued = this.queued;
      this.refill();
      this.queued = queued;
    }
  }

  /** 每三輪剛好一次「不小心拿到兩枚」，順序隨機 */
  private nextCoins(): 1 | 2 {
    if (this.bag.length === 0) {
      this.bag = [1, 1, 1];
      this.bag[this.rng.int(0, 2)] = 2;
    }
    return this.bag.pop()!;
  }

  private take(pick: CoinRest): CoinRest {
    this.pile.splice(this.pile.indexOf(pick), 1);
    this.pileRev++;
    return pick;
  }

  /** 直接或間接壓在這枚上面的硬幣 */
  covering(p: CoinRest): Set<CoinRest> {
    const above = new Set<CoinRest>();
    for (const q of [...this.pile].sort((a, b) => a.y - b.y)) {
      if (q === p) continue;
      if ([p, ...above].some((o) => q.y > o.y + COIN_H * 0.5 && Math.hypot(q.x - o.x, q.z - o.z) < COIN_R * 2)) above.add(q);
    }
    return above;
  }

  /** 從這一疊抽出來最短的路：往各方向試，抽到完全離開上面那幾枚為止；差不多就往鏡頭這邊抽 */
  private wayOut(from: CoinRest): { x: number; z: number } {
    let best = { x: 0, z: 0, cost: Infinity };
    for (let i = 0; i < 16; i++) {
      const ax = Math.cos((i / 16) * Math.PI * 2);
      const az = Math.sin((i / 16) * Math.PI * 2);
      let far = 0;
      for (const q of this.riding) {
        const along = (q.x - from.x) * ax + (q.z - from.z) * az;
        const off = (q.x - from.x) ** 2 + (q.z - from.z) ** 2 - along ** 2;
        const reach = COIN_R * 2 + 0.02;
        if (off < reach ** 2) far = Math.max(far, along + Math.sqrt(reach ** 2 - off));
      }
      if (far - az * 0.15 < best.cost) best = { x: ax * far, z: az * far, cost: far - az * 0.15 };
    }
    return { x: best.x, z: best.z };
  }

  /** 底下的被抽走之後，上面的彈一下、落到新的高度 */
  /** 正跟著被抽的那枚一起抬起來的硬幣，和那枚原本的高度 */
  private riding = new Set<CoinRest>();
  private ridingFrom = 0;
  private drops = new Map<CoinRest, { h: number; v: number }>();
  private collapse(): void {
    this.pileRev++;
    const done: CoinRest[] = [];
    for (const p of [...this.pile].sort((a, b) => a.y - b.y)) {
      let y = COIN_H / 2;
      for (const q of done) if (Math.hypot(q.x - p.x, q.z - p.z) < COIN_R * 2) y = Math.max(y, q.y + COIN_H);
      if (y < p.y - 1e-6) {
        this.drops.set(p, { h: p.y - y + (this.drops.get(p)?.h ?? 0), v: 0 });
        p.y = y;
      }
      done.push(p);
    }
    this.riding.clear();
  }

  private takeNearest(to: CoinRest): CoinRest {
    return this.take(this.partner(to)!);
  }

  /** 貪心時會跟著被帶上的第二枚：拿走第一枚之後，離它最近、上面沒壓著東西的 */
  partner(first: CoinRest): CoinRest | null {
    const d = (p: CoinRest): number => Math.hypot(p.x - first.x, p.z - first.z);
    const rest = this.pile.filter((p) => p !== first);
    const free = rest.filter((p) => this.isFree(p, rest));
    const same = this.sorting ? free.filter((p) => p.kind === first.kind) : [];
    const from = same.length ? same : free;
    return from.length ? from.reduce((m, p) => (d(p) < d(m) ? p : m)) : null;
  }

  /** 上面沒有壓著別的硬幣；壓住的也拿得到，只是要多花時間抽出來 */
  isFree(p: CoinRest, pile = this.pile): boolean {
    return !pile.some(
      (q) => q !== p && q.y > p.y + COIN_H * 0.5 && Math.hypot(q.x - p.x, q.z - p.z) < COIN_R * 2
    );
  }

  /** 補滿桌上的錢堆：隨機散落，重疊的就往上疊一層 */
  private refill(keep = false): void {
    this.pileRev++;
    this.refillAge = 0;
    this.queue.push('refill');
    if (!keep) {
      this.drops.clear();
      this.riding.clear();
      this.queued = this.nextPick = null;
      this.pile = [];
    }
    const old = [...this.pile];
    this.freshFrom = old.length;
    // 每一把自成一組亂數、幣種先抽好：剩幾枚不影響之後補什麼，每日同題才公平
    const rng = new SeededRng(Math.floor(this.pileRng.next() * 0xffffffff));
    const lucky = !old.some((c) => c.kind === 'lucky');
    const kinds = Array.from({ length: PILE_CAPACITY }, (_, i): CoinKind => {
      const k = rng.next();
      // 第一枚最先落下、最容易被壓在底下：桌上恰好一枚幸運幣
      return i === 0 && lucky ? 'lucky' : k < 0.62 ? 'silver' : k < 0.88 ? 'gold' : 'copper';
    });
    // 已經點好的那一枚，不能因為旁邊多了新的就換搭檔
    const picked = this.nextPick;
    const mate = picked && this.partner(picked);
    const clear = picked && mate ? Math.hypot(mate.x - picked.x, mate.z - picked.z) : 0;
    // 隨機位置放不下時，最後直接對齊最高的一枚，仍然有重心支撐。
    // 桌上還有很多枚時可能真的沒空位：試夠了就少補幾枚，不能卡在這裡
    for (let tries = 0; this.pile.length < PILE_CAPACITY && tries < 4000; tries++) {
      const ang = rng.range(0, Math.PI * 2);
      const rad = Math.sqrt(rng.next());
      const fresh = this.pile.slice(old.length);
      const top = tries >= 500 && fresh.length ? fresh.reduce((a, b) => (a.y > b.y ? a : b)) : null;
      const x = top?.x ?? 0.75 + Math.cos(ang) * rad * 1.75;
      const z = top?.z ?? 2.42 + Math.sin(ang) * rad * 0.6;
      // 不壓在原本的硬幣上：玩家可能正要點
      if (!top && old.some((q) => Math.hypot(q.x - x, q.z - z) < COIN_R * 2)) continue;
      // 搭檔離得遠時會擋掉大半張桌子，試不到位置就放寬
      if (tries < 200 && picked && Math.hypot(picked.x - x, picked.z - z) < clear) continue;
      let y = COIN_H / 2;
      for (const q of this.pile) {
        if (Math.hypot(q.x - x, q.z - z) < COIN_R * 2) y = Math.max(y, q.y + COIN_H);
      }
      if (!top && y > COIN_H * (3 + tries / 100)) continue;
      // 疊在別的硬幣上時，確保下方同層有足夠重心支撐，避免只靠邊緣擦到而水平懸空
      if (y > COIN_H * 0.6) {
        const supported = this.pile.some(
          (q) => Math.abs(q.y - (y - COIN_H)) < 1e-6 && Math.hypot(q.x - x, q.z - z) <= COIN_R
        );
        if (!supported) continue;
      }
      const kind = kinds[this.pile.length - old.length];
      this.pile.push({ x, y, z, rx: 0, ry: rng.range(0, Math.PI * 2), rz: 0, kind });
    }
    // 讓下層硬幣在下一枚落到它上面之前完成回彈。
    this.pile.forEach((p, i) => {
      const above = this.pile.findIndex((q, j) => j > i && Math.hypot(q.x - p.x, q.z - p.z) < COIN_R * 2);
      this.bounceTime[i] = above < 0 ? 0.18 : Math.min(0.18, (above - i) * DROP_INTERVAL);
    });
  }

  drainEvents(): BankEvent[] {
    const q = this.queue;
    this.queue = [];
    return q;
  }

  pose(): Pose {
    return this.cycle ? this.cycle.pose(this.clock) : neutralPose();
  }

  coins(): { pose: CoinPose; kind: CoinKind }[] {
    const c = this.cycle;
    if (!c) return [];
    return c.coins(this.clock).map((pose, i) => ({ pose, kind: c.coinKinds[i] }));
  }

  /** 補幣時每枚硬幣離桌面的高度（錯開落下＋一次小彈跳） */
  pileLift(index: number): number {
    const sink = this.drops.get(this.pile[index])?.h ?? 0;
    if (index < this.freshFrom) return sink;
    const t = Math.max(0, this.refillAge - (index - this.freshFrom) * DROP_INTERVAL);
    const fall = 0.42;
    if (t < fall) return 6 * (1 - (t / fall) ** 2);
    const elapsed = t - fall;
    return sink + Math.max(0, 6 / (fall * fall) * elapsed * (this.bounceTime[index] - elapsed));
  }
}
