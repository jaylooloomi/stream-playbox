import { FRUITS } from './catalog';
import type { Store } from './store';

const KEY = 'fruit_slice_v1';

export interface Progress {
  /** 每種水果切過幾顆 */
  seen: Record<string, number>;
  /** 每種金色水果切過幾顆 */
  gold: Record<string, number>;
  best: number;
  /** 最近一次每日挑戰；同一天只記第一次 */
  daily: { id: number; score: number };
  /** 開了卻沒打完的每日題號，0 代表沒有 */
  unfinished: number;
  /** 最近幾組題號各打過幾次；重新整理後仍分得出是不是第一次 */
  tries: [id: number, count: number][];
}


function counts(value: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (typeof value !== 'object' || value === null) return out;
  for (const { id } of FRUITS) {
    const n = (value as Record<string, unknown>)[id];
    if (typeof n === 'number' && Number.isFinite(n) && n > 0) out[id] = Math.floor(n);
  }
  return out;
}

export function loadProgress(store: Store): Progress {
  try {
    const raw = JSON.parse(store.getItem(KEY) ?? '{}') as Partial<Progress> | null;
    const best = typeof raw?.best === 'number' && Number.isFinite(raw.best) ? raw.best : 0;
    const { id, score } = (raw?.daily ?? {}) as Partial<Progress['daily']>;
    const daily = Number.isFinite(id) && Number.isFinite(score) ? { id: id!, score: score! } : { id: 0, score: 0 };
    const unfinished = Number.isFinite(raw?.unfinished) ? raw!.unfinished! : 0;
    const tries = (Array.isArray(raw?.tries) ? raw.tries : []).filter((t) => Array.isArray(t) && t.length === 2 && t.every(Number.isFinite));
    return { seen: counts(raw?.seen), gold: counts(raw?.gold), best, daily, unfinished, tries };
  } catch {
    return { seen: {}, gold: {}, best: 0, daily: { id: 0, score: 0 }, unfinished: 0, tries: [] };
  }
}

export function saveProgress(store: Store, progress: Progress): void {
  try {
    store.setItem(KEY, JSON.stringify(progress));
  } catch {
    // 無痕模式或空間不足：不影響遊玩
  }
}

/** 先重讀再修改並存回：開兩個分頁時才不會拿舊資料蓋掉另一邊的紀錄。 */
export function updateProgress(store: Store, progress: Progress, change: (progress: Progress) => void): void {
  Object.assign(progress, loadProgress(store));
  change(progress);
  saveProgress(store, progress);
}

/** 這組題號打過幾次 */
export function triesOf(progress: Progress, id: number): number {
  return progress.tries.find(([t]) => t === id)?.[1] ?? 0;
}

/** 記一次開局；只留最近 40 組，存檔不會越長越大。 */
export function recordTry(progress: Progress, id: number): void {
  const count = triesOf(progress, id) + 1;
  progress.tries = [...progress.tries.filter(([t]) => t !== id), [id, count] as [number, number]].slice(-40);
}

/** 記錄一顆；回傳是否為圖鑑新發現。 */
export function recordFruit(progress: Progress, id: string, golden: boolean): boolean {
  const book = golden ? progress.gold : progress.seen;
  const isNew = !book[id];
  book[id] = (book[id] ?? 0) + 1;
  if (golden) progress.seen[id] = (progress.seen[id] ?? 0) + 1;
  return isNew;
}
