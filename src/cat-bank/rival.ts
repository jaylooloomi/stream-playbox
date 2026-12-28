import { SeededRng } from '../engine/prng';
import { GreedChallenge } from './challenge';
import { CatBankSimulation } from './simulation';

/** 貓自己玩同一題的本事：看菜單幾秒、戳門誤差幾秒、會不會先點下一枚、看錯幣種的機率、多敢賭大賞 */
interface Skill {
  name: string;
  think: number;
  miss: number;
  ahead: boolean;
  slip: number;
  dare: number;
  /** 會看準時機挖幸運幣 */
  lucky?: boolean;
}

export const CATS: readonly Skill[] = [
  { name: '奶貓', think: 2, miss: 0.2, ahead: false, slip: 0.25, dare: 0.2 },
  { name: '小貓', think: 1.5, miss: 0.15, ahead: false, slip: 0.18, dare: 0.2 },
  { name: '花貓', think: 1.5, miss: 0.16, ahead: true, slip: 0.2, dare: 0.2 },
  { name: '大貓', think: 0.95, miss: 0.09, ahead: true, slip: 0.07, dare: 0.5 },
  { name: '貓老大', think: 0.55, miss: 0.05, ahead: true, slip: 0.02, dare: 0.5 },
  { name: '貓神', think: 0.24, miss: 0.018, ahead: true, slip: 0, dare: 0.5 },
  { name: '宇宙貓', think: 0.12, miss: 0.006, ahead: true, slip: 0, dare: 0.5, lucky: true },
];

/** 最近五局的中間值：一次手氣好不會被派到太強的對手，連輸幾局也會自動降下來 */
export function formOf(recent: readonly number[]): number {
  const s = recent.slice(-5).sort((a, b) => a - b);
  const mid = s.length ? s[(s.length - 1) >> 1] : 0;
  // 連兩局都比中間值好，就是真的進步了，不必等舊成績慢慢洗掉
  return recent.length > 1 ? Math.max(mid, Math.min(...recent.slice(-2))) : mid;
}

/** 照最近的表現派對手，差不多一半的局贏得過 */
export function catFor(form: number): Skill {
  return CATS[form < 4700 ? 0 : form < 8200 ? 1 : form < 15500 ? 2 : form < 22000 ? 3 : form < 25000 ? 4 : form < 29000 ? 5 : 6];
}

const DT = 1 / 60;

/**
 * 貓在同一題拿幾分，當成這題的標準：題目好壞兩邊一樣，比的才是打法。
 * 玩三次取中間值，才不會剛好遇到牠手滑或手氣好。不畫圖，一局只要幾毫秒。
 */
export function catPlays(cat: Skill, seed: number, round: number, ease: number): number {
  const job = catJob(cat, seed, round, ease);
  for (;;) {
    const r = job.next();
    if (r.done) return r.value.score;
  }
}

/** 貓的一局：總分，以及剩 n 秒時牠有幾分（track[n]），挑戰中才能邊玩邊比 */
export interface CatRun {
  score: number;
  track: number[];
}

/** 同上，但分段算：挑戰中每格偷算一點，結算時就不會卡一下 */
export function* catJob(cat: Skill, seed: number, round: number, ease: number): Generator<void, CatRun> {
  const runs: CatRun[] = [];
  for (let n = 1; n <= 3; n++) runs.push(yield* once(cat, seed, round, ease, n));
  return runs.sort((a, b) => a.score - b.score)[1];
}

function* once(cat: Skill, seed: number, round: number, ease: number, attempt: number): Generator<void, CatRun> {
  const track: number[] = [];
  const rng = new SeededRng((seed ^ 0x3c6ef3) + attempt * 7919);
  const sim = new CatBankSimulation(seed);
  const game = new GreedChallenge(sim, seed, round, false, ease);
  const wobble = (): number => rng.next() + rng.next() + rng.next() - 1.5;
  let think = cat.think;
  let waited = 0;
  let pokeAt = -1;
  for (let i = 0; game.state !== 'over' && i < 150 / DT; i++) {
    if (sim.phase !== 'stuck' || sim.pinch > 0) {
      waited = 0;
      pokeAt = -1;
    } else {
      if (pokeAt < 0) pokeAt = Math.max(0.27, 0.25 + 0.5 / sim.doorHz + wobble() * 2 * cat.miss);
      if ((waited += DT) >= pokeAt) {
        const r = sim.poke();
        if (r) game.onPoke(r);
        waited = 0;
        pokeAt = -1;
      }
    }
    const open = game.state === 'ready' || game.state === 'running';
    if (open && !sim.nextPick && (cat.ahead || !sim.currentCycle) && sim.settled && sim.pile.length && (think -= DT) <= 0) {
      think = cat.think * (1 + 0.5 * wobble());
      const free = sim.pile.filter((p) => sim.isFree(p));
      const wanted = free.filter((c) => c.kind === game.order);
      const pair = wanted.find((c) => sim.partner(c)?.kind === game.order);
      const two = game.eventOn || game.want === 2 || (game.want === 0 && !!pair && game.safeWorth < game.pairWorth * (cat.dare - 0.1 * sim.heat));
      const lucky = cat.lucky && !game.charged && game.want === 0 && !game.eventOn && pair ? sim.pile.find((c) => c.kind === 'lucky') : undefined;
      const pick = lucky ?? (rng.next() < cat.slip ? free[rng.int(0, free.length - 1)] : (two && pair) || wanted[0] || free[0]);
      if (sim.feed(two && !lucky ? 2 : 1, pick)) game.onFeed();
    }
    sim.step(DT);
    game.step(DT);
    track[Math.ceil(game.timeLeft)] = game.score;
    game.drainNotes();
    sim.drainEvents();
    if (i % 20 === 19) yield;
  }
  // 夾到手一次扣兩秒會跳過格子：沿用前一格，不然那一秒會被當成 0 分
  for (let t = 60; t >= 0; t--) track[t] ??= track[t + 1] ?? 0;
  return { score: game.score, track };
}
