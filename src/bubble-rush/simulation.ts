import { SeededRng } from '../engine/prng';
import { BUBBLE_COUNT, LevelGenerator, LevelKind, LevelSpec, Wave, countPresses, GREED_MAX, Greed, rollGreed } from './levels';

export type GameMode = 'challenge' | 'zen' | 'auto';
export type Phase = 'idle' | 'intro' | 'show' | 'play' | 'gap' | 'clear' | 'fail' | 'over';

export type SimEvent =
  | { type: 'level'; spec: LevelSpec; swapShell: boolean; introMs: number; swapMs: number; greedTip: 0 | 1 | 2 }
  | { type: 'go' }
  | { type: 'pop'; index: number; points: number; combo: number; done: boolean }
  | { type: 'miss'; index: number }
  | { type: 'trap'; index: number }
  | { type: 'wave' }
  | { type: 'tier'; mult: number }
  | { type: 'clear'; bonus: number; perfect: boolean; lifeUp: boolean; clutch: boolean }
  | { type: 'timeout'; lives: number; saved: boolean }
  /** 新玩法登場前，機器自己示範按一下 */
  | { type: 'demo'; index: number }
  | { type: 'greed'; index: number; value: number; points: number; lifeUp: boolean }
  | { type: 'burst'; index: number }
  | { type: 'over' };

export const MAX_LIVES = 3;
export const INTRO_MS = 380;
export const SWAP_MS = 1200;
/** 魔王登場演出 */
const BOSS_MS = 700;
/** 這局第一次遇到的玩法：先亮出燈型並示範，還不計時 */
const LEARN_MS = 1500;
/** 第一次看到金幣：先讀完說明再開始計時 */
const GREED_LEARN_MS = 1300;
const DEMO_AT = [780, 430];
/** 第幾關起縮短換機，高手才不會一直在等 */
const FAST_SWAP_LEVEL = 15;
export const FAST_SWAP_MS = 820;
/** 剛按掉的泡泡短暫不算失誤，手指彈跳不該被罰 */
const BOUNCE_MS = 140;
const BLINK_ON = 620;
const BLINK_OFF = 420;
/** 剩不到這個比例才過關，算「千鈞一髮」 */
export const CLUTCH_RATIO = 0.12;
/** 貪心泡泡每 1 倍價值的分數，以及每漲 1 倍要花掉多少比例的時間 */
const GREED_POINTS = 90;
const GREED_STEP = 0.09;
/** 每級至少這麼久，後期才來得及喊「再等一下」 */
const GREED_STEP_MIN = 350;
/** 越貴越容易爆；再乘上這顆的脾氣，看抖動就分得出來 */
/** 每次漲價後變暴躁的機率 */
const GREED_TURN = 0.4;
const GREED_BURST = [0.1, 0.2, 0.32, 0.45];
/** 收下的價值累積到這麼多就補一顆心；只給分的話，想衝關的人永遠不該理它 */
export const POT_FULL = 8;
/** 固定值、不吃倍率：驚險過關值得獎勵，但故意拖時間不能比打得快更賺 */
const CLUTCH_BONUS = 50;
const AUTO_PACE_CAP = 22;
const GAP_MS = 110;
const CLEAR_MS = 460;
const CLUTCH_MS = 900;
const FAIL_MS = 950;
const TIERS: readonly (readonly [number, number])[] = [[70, 5], [35, 3], [15, 2], [0, 1]];

export function multiplierFor(combo: number): number {
  return TIERS.find(([c]) => combo >= c)![1];
}

export class BubbleSimulation {
  phase: Phase = 'idle';
  mode: GameMode = 'auto';
  spec!: LevelSpec;
  need: number[] = Array(BUBBLE_COUNT).fill(0);
  trap: boolean[] = Array(BUBBLE_COUNT).fill(false);
  /** memory 關按錯時短暫重新亮燈 */
  revealMs = 0;
  level = 0;
  score = 0;
  combo = 0;
  bestCombo = 0;
  pops = 0;
  lives = MAX_LIVES;
  timeLeft = 0;
  events: SimEvent[] = [];

  private gen!: LevelGenerator;
  private autoRng!: SeededRng;
  private autoTimer = 0;
  private phaseMs = 0;
  waveIdx = 0;
  private attempt = 0;
  private clean = true;
  private lastShell = -1;
  private learn = false;
  /** 每局不同，重玩每日挑戰也背不到爆點 */
  private luck = new SeededRng(1);
  /** 愛心存錢筒；滿血時先留著，掉心再兌換 */
  pot = 0;
  /** 這顆脾氣暴躁，抖得兇也容易爆 */
  greedWild = false;
  /** 這關要講解的金幣規則：1 怎麼收、2 「！」是什麼 */
  private greedTip: 0 | 1 | 2 = 0;
  private greed: Greed | null = null;
  /** 正在膨脹的貪心泡泡；-1 代表沒有 */
  greedAt = -1;
  greedValue = 0;
  /** 0..1，離下一次漲價多近 */
  greedRise = 0;
  private demoIdx = -1;
  private demos = 0;
  private blinkMs = 0;
  private reshown = false;
  private cool: number[] = Array(BUBBLE_COUNT).fill(0);
  private seen = new Set<LevelKind>();
  /** 以前的局已經學會的玩法，不再示範；'greed' 是貪心金幣 */
  readonly known = new Set<string>();
  /** 最後一次逾時的玩法，結算時告訴玩家輸給誰 */
  lostTo: LevelKind | null = null;
  clutches = 0;

  start(mode: GameMode, seed: number, luck = seed): void {
    this.mode = mode;
    this.gen = new LevelGenerator(seed, mode === 'auto' ? AUTO_PACE_CAP : Infinity);
    this.luck = new SeededRng(luck ^ 0x2f6e2b1);
    this.pot = 0;
    this.autoRng = new SeededRng(seed ^ 0x5bd1e995);
    this.level = 1;
    this.score = this.combo = this.bestCombo = this.pops = this.attempt = 0;
    this.lives = MAX_LIVES;
    this.lastShell = -1;
    this.events = [];
    this.seen.clear();
    this.lostTo = null;
    this.clutches = 0;
    this.beginLevel();
  }

  drain(): SimEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  /** 畫面上這顆現在是否該亮（memory 關在作答時是暗的）。 */
  isLit(i: number): boolean {
    if (this.phase === 'intro') return this.learn && this.phaseMs < 1150 && (this.need[i] > 0 || this.trap[i]);
    if (this.phase === 'show') return this.need[i] > 0;
    if (this.phase !== 'play' && this.phase !== 'fail') return false;
    if (this.spec.kind === 'memory' && this.phase === 'play' && this.revealMs <= 0) return false;
    if (this.spec.kind === 'blink' && this.phase === 'play' && this.blinkMs % (BLINK_ON + BLINK_OFF) > BLINK_ON) return false;
    return this.need[i] > 0 || this.trap[i];
  }

  press(i: number): void {
    if (this.phase !== 'play' || i < 0 || i >= BUBBLE_COUNT) return;
    if (i === this.greedAt) {
      const points = this.greedPoints;
      this.score += points;
      this.greedAt = -1;
      this.cool[i] = 350; // 多按一下也不罰，金色保證無害
      let lifeUp = false;
      if (this.mode === 'challenge') {
        this.pot = Math.min(POT_FULL, this.pot + this.greedValue);
        lifeUp = this.redeem();
      }
      this.events.push({ type: 'greed', index: i, value: this.greedValue, points, lifeUp });
      return;
    }
    if (this.need[i] > 0) {
      this.need[i]--;
      this.cool[i] = BOUNCE_MS;
      this.pops++;
      const before = multiplierFor(this.combo);
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const mult = multiplierFor(this.combo);
      const points = 10 * mult;
      this.score += points;
      this.events.push({ type: 'pop', index: i, points, combo: this.combo, done: this.need[i] === 0 });
      if (mult > before) this.events.push({ type: 'tier', mult });
      if (this.need.every((n) => n === 0)) this.finishWave();
      return;
    }
    if (!this.trap[i] && this.cool[i] > 0) return;
    this.combo = 0;
    this.clean = false;
    const isTrap = this.trap[i];
    if (this.mode !== 'zen') this.timeLeft -= isTrap ? 1200 : 400;
    if (this.spec.kind === 'memory') this.revealMs = 420;
    this.events.push({ type: isTrap ? 'trap' : 'miss', index: i });
  }

  update(dtMs: number): void {
    if (this.phase === 'idle' || this.phase === 'over') return;
    for (let i = 0; i < BUBBLE_COUNT; i++) this.cool[i] = Math.max(0, this.cool[i] - dtMs);
    if (this.phase === 'play') {
      this.revealMs = Math.max(0, this.revealMs - dtMs);
      this.blinkMs += dtMs;
      this.growGreed(dtMs);
      if (this.mode === 'auto') this.autoPlay(dtMs);
      if (this.phase !== 'play') return;
      if (this.mode !== 'zen') this.timeLeft -= dtMs;
      if (this.timeLeft <= 0) this.timeout();
      return;
    }
    this.phaseMs -= dtMs;
    if (this.phase === 'intro' && this.learn && this.demos < this.demoCount && this.phaseMs < DEMO_AT[this.demos]) {
      this.demos++;
      this.events.push({ type: 'demo', index: this.demoIdx });
    }
    if (this.phaseMs > 0) return;
    switch (this.phase) {
      case 'intro':
        this.loadWave(this.spec.waves[0]);
        if (this.spec.showMs > 0) this.enter('show', this.spec.showMs);
        else this.go();
        break;
      case 'show':
        this.go();
        break;
      case 'gap':
        this.loadWave(this.spec.waves[this.waveIdx]);
        this.startGreed();
        this.phase = 'play';
        break;
      case 'clear':
        this.level++;
        this.attempt = 0;
        this.beginLevel();
        break;
      case 'fail':
        if (this.lives <= 0) {
          this.phase = 'over';
          this.events.push({ type: 'over' });
        } else {
          this.attempt++;
          this.beginLevel();
        }
        break;
    }
  }

  /** 暫停單會擋住記憶關的燈，恢復時重亮一次；每關限一次，免得靠暫停慢慢背。 */
  resume(): void {
    if (this.phase !== 'show' || this.reshown) return;
    this.reshown = true;
    this.phaseMs = this.spec.showMs;
  }

  /** 雙擊類示範兩下，其餘示範一下。 */
  private get demoCount(): number {
    return this.need[this.demoIdx] ?? 0;
  }

  private enter(phase: Phase, ms: number): void {
    this.phase = phase;
    this.phaseMs = ms;
  }

  private go(): void {
    this.phase = 'play';
    this.startGreed();
    this.autoTimer = 260;
    this.events.push({ type: 'go' });
  }

  private growGreed(dtMs: number): void {
    if (this.greedAt < 0) return;
    this.greedRise += dtMs / Math.max(GREED_STEP_MIN, this.spec.timeMs * GREED_STEP);
    if (this.greedRise < 1) return;
    if (this.greedValue >= GREED_MAX) return;
    if (this.luck.next() < GREED_BURST[this.greedValue - 1] * (this.greedWild ? 2.2 : 0.25)) {
      this.events.push({ type: 'burst', index: this.greedAt });
      this.cool[this.greedAt] = 350; // 手指已經在路上的人不該再被扣時間
      this.greedAt = -1;
      return;
    }
    this.greedRise = this.greedValue < GREED_MAX - 1 ? 0 : 1;
    this.greedValue = Math.min(GREED_MAX, this.greedValue + 1);
    // 中途才變臉，玩家要臨場決定；講解過之前不會出現
    if (!this.greedWild && (this.greedTip === 2 || this.known.has('wild'))) this.greedWild = this.luck.next() < GREED_TURN;
  }

  /** 現在收下可以拿到的分數，直接標在泡泡上。 */
  get greedPoints(): number {
    return GREED_POINTS * this.greedValue * multiplierFor(this.combo);
  }

  private redeem(): boolean {
    if (this.pot < POT_FULL || this.lives >= MAX_LIVES || this.lives <= 0) return false;
    this.pot = 0;
    this.lives++;
    return true;
  }

  private startGreed(): void {
    const on = this.greed?.wave === this.waveIdx;
    this.greedAt = on ? this.greed!.cell : -1;
    this.greedValue = 1;
    this.greedWild = false;
    this.greedRise = 0;
  }

  private loadWave(w: Wave): void {
    this.need = w.need.slice();
    this.trap = w.trap.slice();
  }

  private beginLevel(): void {
    this.spec = this.gen.next(this.level, this.attempt);
    this.waveIdx = 0;
    this.greedAt = -1;
    // 新玩法那關先不出現，一次只學一件事
    this.greed = this.seen.has(this.spec.kind) ? rollGreed(this.gen.seed, this.spec, this.attempt) : null;
    this.clean = true;
    this.revealMs = 0;
    this.timeLeft = this.spec.timeMs;
    this.need.fill(0);
    this.trap.fill(false);
    this.cool.fill(0);
    this.blinkMs = 0;
    this.reshown = false;
    this.demos = 0;
    const swapShell = this.spec.shellIndex !== this.lastShell;
    this.lastShell = this.spec.shellIndex;
    this.learn = this.mode !== 'auto' && !this.seen.has(this.spec.kind) && !this.known.has(this.spec.kind) && this.spec.kind !== 'boss' && this.spec.kind !== 'memory' && this.level > 1;
    this.greedTip = !this.greed || this.mode === 'auto' ? 0 : !this.known.has('greed') ? 1 : !this.known.has('wild') ? 2 : 0;
    const learn = this.learn ? LEARN_MS : this.mode !== 'auto' && this.greedTip === 1 ? GREED_LEARN_MS : 0;
    if (this.learn) {
      this.loadWave(this.spec.waves[0]);
      this.demoIdx = this.need.indexOf(Math.max(...this.need));
    }
    const swapMs = this.level > FAST_SWAP_LEVEL ? FAST_SWAP_MS : SWAP_MS;
    this.seen.add(this.spec.kind);
    const introMs = (swapShell ? swapMs : this.level > FAST_SWAP_LEVEL ? 260 : INTRO_MS) + learn + (this.spec.kind === 'boss' ? BOSS_MS : 0);
    this.enter('intro', introMs);
    this.events.push({ type: 'level', spec: this.spec, swapShell, introMs, swapMs, greedTip: this.greedTip });
  }

  private finishWave(): void {
    this.trap.fill(false);
    this.greedAt = -1;
    this.waveIdx++;
    if (this.waveIdx < this.spec.waves.length) {
      this.events.push({ type: 'wave' });
      this.enter('gap', this.spec.kind === 'chase' ? 40 : GAP_MS);
      return;
    }
    // 真的過關才算學會，看到一半離開的下次還會再示範
    if (this.mode !== 'auto') {
      this.known.add(this.spec.kind);
      if (this.greedTip === 1) this.known.add('greed');
      if (this.greedTip === 2) this.known.add('wild');
    }
    const ratio = Math.max(0, this.timeLeft / this.spec.timeMs);
    const clutch = this.mode === 'challenge' && ratio < CLUTCH_RATIO;
    if (clutch) this.clutches++;
    // 速度獎金吃連擊倍率：守住連擊才會拉開分數，不再是每關固定兩百多分
    const base = 40 + (this.mode === 'zen' ? 0 : ratio * 90) + (this.clean ? 30 : 0);
    const bonus = Math.round(base * multiplierFor(this.combo) * (this.spec.kind === 'boss' ? 3 : 1)) + (clutch ? CLUTCH_BONUS : 0);
    this.score += bonus;
    const lifeUp = this.mode === 'challenge' && this.spec.kind === 'boss' && this.lives < MAX_LIVES;
    if (lifeUp) this.lives++;
    this.events.push({ type: 'clear', bonus, perfect: this.clean, lifeUp, clutch });
    this.enter('clear', clutch ? CLUTCH_MS : this.level > FAST_SWAP_LEVEL ? 320 : CLEAR_MS);
  }

  private timeout(): void {
    this.timeLeft = 0;
    this.greedAt = -1;
    this.combo = 0;
    this.lostTo = this.spec.kind;
    if (this.mode === 'challenge') this.lives--;
    const saved = this.redeem();
    this.events.push({ type: 'timeout', lives: this.lives, saved });
    this.enter('fail', FAIL_MS);
  }

  /** 自動演示：像影片裡那雙快手，節奏帶一點亂數。 */
  private autoPlay(dtMs: number): void {
    this.autoTimer -= dtMs;
    if (this.autoTimer > 0) return;
    const targets = this.need.flatMap((n, i) => (n > 0 ? [i] : []));
    if (targets.length === 0) return;
    if (this.greedAt >= 0 && targets.length === 1 && this.greedValue < 3 && this.timeLeft > this.spec.timeMs * 0.4) return; // 示範「留最後一顆等漲價」
    if (this.greedAt >= 0 && this.greedValue >= 3) {
      this.press(this.greedAt);
      this.autoTimer = 200;
      return;
    }
    this.press(targets[this.autoRng.int(0, targets.length - 1)]);
    const budget = (this.spec.timeMs / countPresses(this.spec)) * 0.5;
    this.autoTimer = Math.min(budget, 210) * this.autoRng.range(0.6, 1.25);
  }
}
