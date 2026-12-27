// Rules and local records for the five-item run. Nothing leaves the browser.
export const ROUNDS = 5;
export const HIDDEN_FROM = 70;

// Cubic payoff: stopping early is safe but nearly worthless.
export function points(reading: number) {
  if (reading >= 100 || reading <= 0) return 0;
  return Math.round(200 * (reading / 100) ** 3);
}
export type Grade = 'S' | 'A' | 'B' | 'C';
export function grade(total: number): Grade {
  return total >= 800 ? 'S' : total >= 650 ? 'A' : total >= 480 ? 'B' : 'C';
}
// Points still missing for the next grade, or 0 at the top.
export function toNext(total: number) {
  const next = [480, 650, 800].find((v) => v > total);
  return next ? next - total : 0;
}
export function call(reading: number) {
  if (reading >= 100) return '壓爆了';
  if (reading >= 95) return '神級停壓';
  if (reading >= 85) return '好險';
  if (reading >= 70) return '穩穩的';
  return '太保守';
}

// Open and close on a hero item, never repeat within a run.
export function lineup(
  heroes: number[],
  others: number[],
  random: () => number,
  first?: number,
) {
  const draw = (from: number[], used: number[]) => {
    const left = from.filter((id) => !used.includes(id));
    return left[Math.floor(random() * left.length)];
  };
  const out = [first ?? draw(heroes, [])];
  while (out.length < ROUNDS - 1) out.push(draw(others, out));
  out.push(draw(heroes, out));
  return out;
}
export function dayKey(d = new Date()) {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

// A shared link carries only the set number and a score, nothing personal.
export function duel(search: string) {
  const q = new URLSearchParams(search);
  const five = q.get('five') ?? '',
    beat = q.get('beat') ?? '';
  if (!/^\d{1,10}$/.test(five) || !/^\d{1,4}$/.test(beat)) return;
  return { seed: Number(five) >>> 0, beat: Math.min(1000, Number(beat)) };
}

export interface Record {
  best: number;
  runs: number;
  day: number;
  items: { [id: string]: number };
}
const KEY = 'crush_lab_record';
const blank = (): Record => ({ best: 0, runs: 0, day: 0, items: {} });
const count = (v: unknown, max: number) =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.max(0, Math.min(max, Math.floor(v)))
    : 0;
export function read(store?: Pick<Storage, 'getItem'>): Record {
  const out = blank();
  try {
    const raw = JSON.parse((store ?? localStorage).getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return out;
    out.best = count(raw.best, 1000);
    out.runs = count(raw.runs, 1e9);
    out.day = count(raw.day, 99999999);
    for (const [id, v] of Object.entries(raw.items ?? {}))
      if (/^\d{1,2}$/.test(id) && Number(id) < 50) out.items[id] = count(v, 99);
  } catch {
    /* A private window or damaged value starts a fresh record. */
  }
  return out;
}
export function write(r: Record, store?: Pick<Storage, 'setItem'>) {
  try {
    (store ?? localStorage).setItem(KEY, JSON.stringify(r));
  } catch {
    /* The run still works without storage. */
  }
}
// 0 means crushed without a banked stop.
export function stars(best: number | undefined) {
  if (best === undefined) return 0;
  return best >= 95 ? 3 : best >= 85 ? 2 : 1;
}
