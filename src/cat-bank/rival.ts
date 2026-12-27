import { SeededRng } from '../engine/prng';
import { GreedChallenge } from './challenge';
import { CatBankSimulation } from './simulation';

/** 貓自己玩同一題的本事：看菜單幾秒、戳門誤差幾秒、會不會先點下一枚、看錯幣種的機率 */
interface Skill {
  name: string;
  think: number;
  miss: number;
  ahead: boolean;
  slip: number;
}

export const CATS: readonly Skill[] = [
  { name: '小貓', think: 1.4, miss: 0.14, ahead: false, slip: 0.15 },
  { name: '花貓', think: 1.5, miss: 0.16, ahead: true, slip: 0.2 },
  { name: '大貓', think: 0.95, miss: 0.09, ahead: true, slip: 0.07 },
  { name: '貓老大', think: 0.55, miss: 0.05, ahead: true, slip: 0.02 },
];

/** 照玩家的最高分派對手，差不多一半的局贏得過 */
export function catFor(best: number): Skill {
  return CATS[best < 6000 ? 0 : best < 11000 ? 1 : best < 17500 ? 2 : 3];
}

const DT = 1 / 60;

/**
 * 貓在同一題拿幾分，當成這題的標準：題目好壞兩邊一樣，比的才是打法。
 * 玩三次取中間值，才不會剛好遇到牠手滑或手氣好。不畫圖，一局只要幾毫秒。
 */
export function catPlays(cat: Skill, seed: number, round: number, ease: number): number {
  return [1, 2, 3].map((n) => once(cat, seed, round, ease, n)).sort((a, b) => a - b)[1];
}

function once(cat: Skill, seed: number, round: number, ease: number, attempt: number): number {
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
      const two = game.eventOn || game.want === 2 || (game.want === 0 && !!pair && game.safeWorth < game.pairWorth * 0.6);
      const pick = rng.next() < cat.slip ? free[rng.int(0, free.length - 1)] : (two && pair) || wanted[0] || free[0];
      if (sim.feed(two ? 2 : 1, pick)) game.onFeed();
    }
    sim.step(DT);
    game.step(DT);
    game.drainNotes();
    sim.drainEvents();
  }
  return game.score;
}
