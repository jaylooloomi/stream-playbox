import { tr } from "./lang";
export const names = [
  tr("辣椒"),
  tr("薄荷"),
  tr("芋圓"),
  tr("布丁"),
  tr("蜜桃"),
  tr("海鹽"),
  tr("青豆"),
  tr("番茄"),
  tr("抹茶"),
  tr("葡萄"),
  tr("芒果"),
  tr("莓果"),
  tr("藍莓"),
  tr("奇異果"),
  tr("櫻桃"),
] as const;
export const colors = [
  0xf33d2d, 0x00887a, 0x9364e4, 0xffae0a, 0xf2639b, 0x317ae2, 0x7cb929,
  0xf06635, 0x489047, 0x734fbc, 0xff8124, 0xd62672, 0x354fa9, 0x75a342,
  0xaf2144,
];
export const hats = [tr("毛球"), tr("兔耳"), tr("小熊"), tr("嫩芽"), tr("耳罩")];
export const hatFor = (id: number) => id % hats.length;

// Only visible birds enter the draw. Prioritise missing stamps before repeats.
export class StarHunt {
  readonly album = new Set<number>();
  target = -1;
  remaining = 6;
  last = -1;
  constructor(saved: unknown = []) {
    if (Array.isArray(saved))
      for (const id of saved)
        if (Number.isInteger(id) && id >= 0 && id < names.length)
          this.album.add(id);
  }
  advance(dt: number, count: number, random = Math.random) {
    if (this.target >= count) {
      this.target = -1;
      this.remaining = 2;
    }
    this.remaining -= dt;
    if (this.remaining > 0) return;
    if (this.target !== -1) {
      this.target = -1;
      this.remaining = 14 + random() * 12;
      return;
    }
    const ids = Array.from({ length: count }, (_, i) => i);
    const missing = ids.filter((i) => !this.album.has(i));
    const candidates = missing.length ? missing : ids;
    const pool =
      candidates.length > 1
        ? candidates.filter((i) => i !== this.last)
        : candidates;
    this.target = pool[Math.floor(random() * pool.length)];
    this.last = this.target;
    this.remaining = 9;
  }
  catch(id: number) {
    if (id < 0 || this.target !== id) return false;
    this.album.add(id);
    this.target = -1;
    this.remaining = 14 + Math.random() * 12;
    return true;
  }
}
