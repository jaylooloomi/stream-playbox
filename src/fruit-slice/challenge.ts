import { tr } from './lang';
import { SeededRng } from '../engine/prng';
import type { FruitKind } from './catalog';
import { FruitBag } from './director';

/** 平分挑戰：一刀把水果切成指定比例，依真實體積計分。 */
export const SHOTS = 5;
export const TIME_LIMIT = 12;
export const MAX_SCORE = SHOTS * 100;

export interface Shot {
  kind: FruitKind;
  /** 目標：較小那塊的百分比 */
  target: number;
  /** 實際較小那塊的百分比；逾時為 null */
  actual: number | null;
  score: number;
}

/** 每一刀水果怎麼動：前兩刀學會瞄準，之後逐刀加難 */
export type Motion = 'still' | 'slow' | 'fast' | 'wild';
export const MOTIONS: readonly Motion[] = ['still', 'still', 'slow', 'fast', 'wild'];
export const MOTION_TEXT: Record<Motion, string> = { still: '', slow: tr('會滑動'), fast: tr('滑更快'), wild: tr('邊滑邊轉') };
/** 按住瞄準時水果變慢，但每刀只有這麼多秒，用完就恢復原速 */
export const AIM_SLOWDOWN = 0.3;
export const AIM_SECONDS = 1.2;

/**
 * 動了 t 秒之後的位移與轉角。走橢圓而不是直線：
 * 直線滑動時，順著滑的方向切就完全不用抓時機；橢圓讓每種刀向都有自己的好時機。
 */
export function motionAt(motion: Motion, t: number): { x: number; z: number; turn: number } {
  if (motion === 'still') return { x: 0, z: 0, turn: 0 };
  const a = t * (motion === 'slow' ? 1.3 : 2);
  return { x: Math.sin(a) * 0.85, z: -Math.cos(a) * 0.5, turn: motion === 'wild' ? t * 0.8 : 0 };
}

/** 第一顆固定對半讓人秒懂，之後混入不對稱比例；最後一刀一定不是對半，壓軸才有難度。 */
export function makeTargets(rng: SeededRng): number[] {
  const pool = [50, 40, 30, 25];
  return Array.from({ length: SHOTS }, (_, i) => (i === 0 ? 50 : pool[rng.int(i === SHOTS - 1 ? 1 : 0, pool.length - 1)]));
}

export interface Puzzle {
  kind: FruitKind;
  /** 水果外形種子 */
  seed: number;
  /** 擺放角度 */
  yaw: number;
  target: number;
}

/** 題號決定五顆水果、外形、角度與比例：同題號在任何裝置都是同一份考題。 */
export function makePuzzles(id: number): Puzzle[] {
  const rng = new SeededRng(id);
  const bag = new FruitBag(rng);
  return makeTargets(rng).map((target) => ({ kind: bag.next(), seed: rng.int(1, 0x7ffffffe), yaw: rng.range(-1.1, 1.1), target }));
}

/** 每日題號：以台灣時間換日，例如 20261226 */
export function dailyId(now: number): number {
  return Number(new Date(now + 8 * 3600_000).toISOString().slice(0, 10).replaceAll('-', ''));
}

export interface Duel {
  id: number;
  score: number;
}

/** 解析戰帖連結；格式不對就當作沒有戰帖。 */
export function parseDuel(params: URLSearchParams): Duel | null {
  const [id, score] = [params.get('duel') ?? '', params.get('score') ?? ''];
  if (!/^\d{1,9}$/.test(id) || !/^\d{1,3}$/.test(score)) return null;
  const duel = { id: Number(id), score: Number(score) };
  return duel.id > 0 && duel.score <= MAX_SCORE ? duel : null;
}

export function duelUrl(base: string, { id, score }: Duel): string {
  return `${base}?duel=${id}&score=${score}`;
}

export function smallerShare(a: number, b: number): number {
  return (Math.min(a, b) / (a + b)) * 100;
}

/** 誤差每 1 個百分點扣 4 分，0.5 以內算滿分。 */
export function scoreShot(target: number, actual: number | null): number {
  if (actual === null) return 0;
  const error = Math.abs(target - actual);
  return error <= 0.5 ? 100 : Math.max(0, Math.round(100 - error * 4));
}

export function verdict(shot: Shot): string {
  if (shot.actual === null) return tr('水果都放到壞了');
  if (shot.score === 100) return tr('神之一刀！');
  if (shot.score >= 92) return tr('幾乎完美');
  if (shot.score >= 80) return tr('有練過');
  if (shot.score >= 60) return tr('還算公平');
  if (shot.score >= 30) return tr('分到小塊的人要生氣了');
  return tr('這叫獨吞');
}

export function ratioText(small: number, digits = 0): string {
  // 只對小塊四捨五入，大塊用減的，兩邊加起來必為 100
  const s = Number(small.toFixed(digits));
  return `${s.toFixed(digits)} : ${(100 - s).toFixed(digits)}`;
}

export function rankTitle(total: number): string {
  if (total >= 485) return tr('人體電子秤');
  if (total >= 440) return tr('水果行老闆');
  if (total >= 370) return tr('公平的好爸媽');
  if (total >= 270) return tr('隨便切切派');
  if (total >= 120) return tr('大塊永遠是我的');
  return tr('建議用買切好的');
}

export function shareText(shots: readonly Shot[], url: string, attempt = 1): string {
  const total = shots.reduce((sum, s) => sum + s.score, 0);
  const lines = shots.map((s) => `${tr(s.kind.zh)}　${tr`目標 ${ratioText(s.target)}`}　→ ${s.actual === null ? tr('沒切') : ratioText(s.actual, 1)}`);
  return [tr`平分挑戰 ${total}/${MAX_SCORE}「${rankTitle(total)}」${attempt > 1 ? tr`（第 ${attempt} 次）` : ''}`, ...lines, tr`同一組題目，換你切：${url}`].join('\n');
}
