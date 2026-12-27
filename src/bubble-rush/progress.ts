import { HouseId } from './houses';
import { ShellShape } from './shells';

/** 存檔：禁用儲存時改放記憶體，設定在這次開啟期間仍然有效。 */
const mem = new Map<string, string>();

export function readText(key: string): string | null {
  // 只有寫不進儲存的值才留在記憶體；平常一律讀儲存，別的分頁的新紀錄才看得到
  const now = mem.get(key);
  if (now !== undefined) return now;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeText(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
    mem.delete(key);
  } catch {
    mem.set(key, value); // 無痕模式或空間已滿
  }
}

/** 讀整數並夾在範圍內；壞掉的存檔一律退回預設值。 */
export function readInt(key: string, min: number, max: number, fallback: number): number {
  const raw = readText(key);
  const n = raw === null || raw === '' ? NaN : Number(raw);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}

export const DAILY_KEY = 'bubble_rush_daily_';
export const FOUND_KEY = 'bubble_rush_found';

export function shiftDay(day: string, delta: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + delta * 86_400_000).toISOString().slice(0, 10);
}

/** 近七天每日挑戰的最佳關數，最後一筆是今天。 */
export function week(today: string, best: (day: string) => number): { day: string; level: number }[] {
  return Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6)).map((day) => ({ day, level: best(day) }));
}

/** 連續天數；今天還沒玩不算中斷，昨天沒玩才算。 */
export function streak(today: string, best: (day: string) => number): number {
  let day = best(today) > 0 ? today : shiftDay(today, -1);
  let n = 0;
  while (best(day) > 0 && n < 3650) {
    n++;
    day = shiftDay(day, -1);
  }
  return n;
}

export const HOUSE_NAMES: Record<HouseId, string> = {
  taiwan: '台灣老厝', japan: '京都和室', candy: '糖果屋', cabin: '森林木屋', space: '太空艙', beach: '海邊小屋', castle: '公主城堡', haunted: '南瓜鬼屋',
};
export const SHAPE_NAMES: Record<ShellShape, string> = {
  pad: '手把機', bear: '小熊機', frog: '青蛙機', cat: '貓咪機', dino: '恐龍機', bunny: '兔兔機', robot: '機器人機',
};
export const FIND_TOTAL = Object.keys(HOUSE_NAMES).length * Object.keys(SHAPE_NAMES).length;

/** 圖鑑：在哪間房子玩過哪種機型，共 8 × 7 格。 */
export function readFound(): Set<string> {
  return new Set((readText(FOUND_KEY) ?? '').split(',').filter((k) => {
    const [h, s] = k.split(':');
    return h in HOUSE_NAMES && s in SHAPE_NAMES;
  }));
}

/** 回傳是否為新發現。 */
export function markFound(house: HouseId, shape: ShellShape): boolean {
  const all = readFound();
  const key = `${house}:${shape}`;
  if (all.has(key)) return false;
  all.add(key);
  writeText(FOUND_KEY, [...all].join(','));
  return true;
}
