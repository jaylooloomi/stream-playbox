import { tr } from './lang';

// Optional prompts from sticker-shaped guests. They never time out, block the
// finish button or take anything away, so free play stays the default.
export type CaseWork = { layers: { k: number; r: number }[]; theme: number };
export type FilmWork = { swipes: number; paperChanges: number; complete: boolean };
export type NailMark = { finish: string; coat?: boolean; gradient?: number };
export type Goal<W> = { label: string; need?: number; count: (work: W) => number };
export type Commission<W> = { id: string; guest: number; line: string; goals: Goal<W>[] };

const yes = (value: boolean) => Number(value);
const some = (kind: number, label: string, need = 1): Goal<CaseWork> => ({
  label, need, count: ({ layers }) => layers.filter(d => d.k === kind).length,
});
const series = (pack: number, label: string, need: number): Goal<CaseWork> => ({
  label, need, count: ({ layers }) => layers.filter(d => Math.floor(d.k / 8) === pack).length,
});
const total = (need: number): Goal<CaseWork> => ({
  label: tr`貼滿 ${need} 張貼紙`, need, count: ({ layers }) => layers.length,
});
const tint = (theme: number, label: string): Goal<CaseWork> => ({
  label, count: work => yes(work.theme === theme),
});
const star: Goal<CaseWork> = {
  label: tr('放大一張當主角'), count: ({ layers }) => yes(layers.some(d => d.r >= 110)),
};
const mixed = (need: number): Goal<CaseWork> => ({
  label: tr`混搭 ${need} 種系列`, need,
  count: ({ layers }) => new Set(layers.map(d => Math.floor(d.k / 8))).size,
});

export const caseCommissions: Commission<CaseWork>[] = [
  { id: 'c-whale', guest: 8, line: tr('想把大海帶在身上'), goals: [series(1, tr('貼 3 張海洋貼紙'), 3), tint(3, tr('換成藍色手機殼'))] },
  { id: 'c-tea', guest: 21, line: tr('下午茶吃到飽！'), goals: [series(2, tr('貼 4 張甜點貼紙'), 4), star] },
  { id: 'c-moon', guest: 24, line: tr('今晚想住在月亮上'), goals: [some(24, tr('貼上月兔')), some(27, tr('貼 2 顆流星'), 2), tint(2, tr('換成紫色手機殼'))] },
  { id: 'c-bear', guest: 0, line: tr('幫我辦一場花園派對'), goals: [some(0, tr('貼上小熊')), some(2, tr('貼 3 朵小花'), 3)] },
  { id: 'c-astro', guest: 29, line: tr('太空人迷路到海裡了'), goals: [some(29, tr('貼上太空人')), series(1, tr('貼 2 張海洋貼紙'), 2)] },
  { id: 'c-berry', guest: 23, line: tr('全部都要紅紅的'), goals: [tint(0, tr('換成紅色手機殼')), some(23, tr('貼上草莓')), some(4, tr('貼上櫻桃'))] },
  { id: 'c-cloud', guest: 7, line: tr('貼好貼滿才有安全感'), goals: [total(8), mixed(2)] },
  { id: 'c-turtle', guest: 12, line: tr('慢慢來，綠綠的就好'), goals: [tint(1, tr('換成綠色手機殼')), some(12, tr('貼上海龜')), star] },
  { id: 'c-alien', guest: 30, line: tr('地球什麼都想帶走'), goals: [some(30, tr('貼上外星寶寶')), mixed(4)] },
  { id: 'c-cookie', guest: 20, line: tr('剛出爐的暖暖橘色'), goals: [tint(4, tr('換成橘色手機殼')), series(2, tr('貼 3 張甜點貼紙'), 3)] },
];
export const filmCommissions: Commission<FilmWork>[] = [
  { id: 'f-rabbit', guest: 1, line: tr('可以一口氣推到底嗎？'), goals: [{ label: tr('用 1 次推膜完成'), count: w => yes(w.complete && w.swipes === 1) }] },
  { id: 'f-crab', guest: 13, line: tr('我要跟別人不一樣的桌布'), goals: [{ label: tr('換一次桌布'), count: w => yes(w.paperChanges > 0) }] },
  { id: 'f-jelly', guest: 9, line: tr('輕輕的，分幾次推就好'), goals: [{ label: tr('分 3 次以上推完'), need: 3, count: w => w.swipes }] },
];
const used = (finish: string, label: string, need = 1): Goal<NailMark[]> => ({
  label, need, count: marks => marks.filter(a => !a.coat && a.finish === finish).length,
});
const solid: Goal<NailMark[]> = {
  label: tr('先打底'), count: marks => yes(marks.some(a => !!a.coat)),
};
const fade: Goal<NailMark[]> = {
  label: tr('用漸層打底'), count: marks => yes(marks.filter(a => a.coat).at(-1)?.gradient !== undefined),
};
export const nailCommissions: Commission<NailMark[]>[] = [
  { id: 'n-shell', guest: 10, line: tr('想要珍珠般的指尖'), goals: [solid, used('pearl', tr('貼 3 顆珍珠'), 3)] },
  { id: 'n-planet', guest: 25, line: tr('幫我畫一圈行星環'), goals: [fade, used('ribbon', tr('拉一條彩帶'))] },
  { id: 'n-heart', guest: 3, line: tr('第一次約會用的！'), goals: [solid, used('french', tr('畫法式指尖')), used('pearl', tr('貼 1 顆珍珠'))] },
  { id: 'n-candy', guest: 22, line: tr('像糖果紙一樣有線條'), goals: [solid, used('liner', tr('用細筆畫 3 筆'), 3)] },
  { id: 'n-star', guest: 5, line: tr('把晚霞塗在指甲上'), goals: [fade] },
  { id: 'n-bow', guest: 6, line: tr('全部工具都用上吧'), goals: [used('gel', tr('用凝膠畫 1 筆')), used('liner', tr('用細筆畫 1 筆')), used('pearl', tr('貼 1 顆珍珠'))] },
];

export type Progress = { label: string; done: boolean; text: string }[];
export function progress<W>(commission: Commission<W>, work: W): Progress {
  return commission.goals.map(({ label, need = 1, count }) => {
    const n = Math.min(need, count(work));
    return { label, done: n >= need, text: need > 1 ? label + ' ' + n + '/' + need : label };
  });
}
export const fulfilled = (steps: Progress) => steps.every(step => step.done);

export type Keepsake = { image: string; hash: string; mode: number; guest?: number };
export const shelfLimit = 24;
type Saved = { turns: number[]; served: number; free: boolean; shelf: Keepsake[] };
const key = 'peach-studio-shelf-v1';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

// Everything stays on this device. A blocked or full store only disables saving.
export class Guestbook {
  private data: Saved = { turns: [0, 0, 0], served: 0, free: false, shelf: [] };
  constructor(private store?: Store) {
    try {
      const saved = JSON.parse(store?.getItem(key) ?? 'null');
      const count = (n: unknown) => Number.isSafeInteger(n) && (n as number) >= 0 ? n as number : 0;
      if (!saved || typeof saved !== 'object') return;
      this.data = {
        turns: [0, 1, 2].map(i => count(saved.turns?.[i])),
        served: count(saved.served),
        free: saved.free === true,
        shelf: (Array.isArray(saved.shelf) ? saved.shelf : []).filter((item: Keepsake) =>
          item && /^data:image\/(?:webp|jpeg|png);base64,[\w+/=]+$/.test(item.image) &&
          typeof item.hash === 'string' && item.hash.startsWith('#') &&
          [0, 1, 2].includes(item.mode)).slice(0, shelfLimit),
      };
    } catch { /* Start with an empty shelf. */ }
  }
  get free() { return this.data.free; }
  setFree(free: boolean) {
    this.data.free = free;
    this.save();
  }
  get served() { return this.data.served; }
  get shelf(): readonly Keepsake[] { return this.data.shelf; }
  current<W>(mode: number, list: Commission<W>[]) {
    return list[this.data.turns[mode] % list.length];
  }
  skip(mode: number) {
    this.data.turns[mode]++;
    this.save();
  }
  serve(mode: number) {
    this.data.served++;
    this.skip(mode);
  }
  keep(item: Keepsake) {
    const old = this.data.shelf.find(entry => entry.hash === item.hash);
    this.data.shelf = [{ ...item, guest: item.guest ?? old?.guest },
      ...this.data.shelf.filter(entry => entry !== old)].slice(0, shelfLimit);
    return this.save();
  }
  remove(hash: string) {
    this.data.shelf = this.data.shelf.filter(item => item.hash !== hash);
    this.save();
  }
  private save() {
    try {
      this.store?.setItem(key, JSON.stringify(this.data));
      return !!this.store;
    } catch { return false; }
  }
}
