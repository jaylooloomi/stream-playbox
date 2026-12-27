import { local, labels as names } from './locale';
import { fitsBoard, textPages } from './art';

export type Item = string | number;
export const limit = 24;
// A request can span four pages. Retain one full playlist, including emoji.
export function loopPosition(random = Math.random) {
  const recent = new Map<Item, number>();
  return (item: Item) => {
    const last = recent.get(item);
    const slot = Math.floor(random() * (last === undefined ? 9 : 8));
    const next = last !== undefined && slot >= last ? slot + 1 : slot;
    recent.delete(item);
    recent.set(item, next);
    if (recent.size > limit * 4) recent.delete(recent.keys().next().value!);
    return next;
  };
}
export const limitMessage = local(
  '排播最多可放 ' + limit + ' 項',
  'Up to ' + limit + ' items',
  '最大' + limit + '件',
  '최대 ' + limit + '개',
);
export const caption = (item: Item) =>
  typeof item === 'number' ? names[item] : item;

export function parseRequests(value: string, remaining: number) {
  const entries = value
    .split(/[\n,，、]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (!entries.length)
    throw new Error(
      local(
        '請輸入數字或短句',
        'Enter a number or text',
        '数字や文字を入力してください',
        '숫자나 글자를 입력하세요',
      ),
    );
  if (entries.length > remaining) throw new Error(limitMessage);
  if (entries.some((entry) => !fitsBoard(entry)))
    throw new Error(
      local(
        '每項最多四字，請用逗號或換行分隔',
        'Up to 4 characters per item. Separate with commas or new lines.',
        '1件4文字まで。コンマか改行で区切ってください。',
        '항목당 최대 4자입니다. 쉼표나 줄바꿈으로 구분하세요.',
      ),
    );
  return entries;
}

export class Playlist {
  private pages: { item: Item; index: number }[] = [];
  private cursor = 0;
  items: Item[] = [];
  active = false;
  current = -1;
  checkpoint() {
    if (!this.active) return;
    // cursor points ahead. Replay the visible page, including at loop wrap.
    const page =
      this.current < 0
        ? 0
        : (this.cursor + this.pages.length - 1) % this.pages.length;
    return JSON.stringify({ items: this.items, page });
  }
  restore(raw: string) {
    if (!raw || raw.length > 4096) return false;
    try {
      const { items, page } = JSON.parse(raw);
      if (
        !Array.isArray(items) ||
        !items.length ||
        items.length > limit ||
        !Number.isInteger(page) ||
        page < 0 ||
        !items.every((item) =>
          typeof item === 'string'
            ? !!item.trim() && fitsBoard(item)
            : Number.isInteger(item) && item >= 0 && item < names.length,
        )
      )
        return false;
      const saved = new Playlist();
      saved.set(items);
      if (page >= saved.pages.length) return false;
      this.set(items);
      this.cursor = page;
      return true;
    } catch {
      return false;
    }
  }
  set(items: Item[], afterCurrent = false) {
    // If the host only appended items, keep the position even at the old loop boundary.
    const resume =
      afterCurrent &&
      this.active &&
      this.current >= 0 &&
      this.items.every((v, i) => items[i] === v);
    const nextPage = resume ? this.cursor || this.pages.length : 0;
    this.items = items.slice();
    this.pages = [];
    items.forEach((item, index) => {
      if (typeof item === 'string')
        textPages(item).forEach((page) =>
          this.pages.push({ item: page, index }),
        );
      else this.pages.push({ item, index });
    });
    this.cursor = this.pages.length ? nextPage % this.pages.length : 0;
    if (!resume) this.current = -1;
    this.active = this.pages.length > 0;
  }
  next() {
    if (!this.active) return;
    const page = this.pages[this.cursor];
    this.current = page.index;
    this.cursor = (this.cursor + 1) % this.pages.length;
    return page.item;
  }
  stop() {
    this.active = false;
    this.current = -1;
  }
}
