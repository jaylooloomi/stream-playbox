import {
  caseCommissions, filmCommissions, fulfilled, Guestbook, nailCommissions, progress,
  type CaseWork, type Commission, type FilmWork, type NailMark, type Progress,
} from './commissions';
import type { Look } from './look';
import { tr } from './lang';

type State = {
  mode: number; manual: boolean; finished: boolean; shared: boolean;
  collage: CaseWork; film: FilmWork; nail: NailMark[];
  look: Look; streaming: boolean; time: number; duration: number; total: number;
  // The demonstration still has its protective liner on.
  covered: boolean;
};
type Studio = {
  state(): State;
  icon(kind: number, size: number): HTMLCanvasElement;
  picture(): string;
  hash(): string | undefined;
  begin(): void;
  open(hash: string): void;
  cheer(happy: boolean): void;
};
// On stream the guest asks for the very design being made, so every request
// comes true without steering or altering the shared recipe.
const wishes = [
  [tr('想要一座口袋花園'), tr('想把大海帶在身上'), tr('想要甜點吃到飽'), tr('想住進星空裡')],
  [tr('想看見滿滿的花園'), tr('想看海底的朋友'), tr('想要甜甜的桌布'), tr('想要會發亮的夜空')],
  [tr('想要春天的指尖'), tr('想要海浪般的指尖'), tr('想要糖果色的指尖'), tr('想把銀河塗在指尖')],
];
// A handmade case records the tray that was open, not the stickers it shows.
function mainPack({ layers, pack }: Look) {
  if (!layers?.length) return pack;
  const counts = [0, 0, 0, 0];
  for (const { k } of layers) counts[Math.floor(k / 8)]++;
  return counts.indexOf(Math.max(...counts));
}
export function streamStory({ look, time, duration, total, covered }: Pick<State, 'look' | 'time' | 'duration' | 'total' | 'covered'>) {
  const pack = mainPack(look);
  const guest = pack * 8 + look.seed % 8;
  const done = time >= duration && !covered;
  const percent = Math.min(1, time / duration);
  const count = look.mode === 0 ? Math.min(total, Math.floor(percent * total + 1e-8)) + '/' + total
    : Math.floor(percent * 10) * 10 + '%';
  return { guest, done, text: done ? thanks[look.seed % thanks.length] : wishes[look.mode][pack], count: done ? '' : count };
}
const thanks = [tr('收到了，好喜歡！'), tr('就是這個感覺！'), tr('我要拿去給大家看！'), tr('你好厲害！')];

export function setupGuests(studio: Studio) {
  let storage: Storage | undefined;
  try { storage = localStorage; } catch { /* Private or embedded without storage. */ }
  const book = new Guestbook(storage);
  const streaming = new URLSearchParams(location.search).get('guest') === '1';
  document.body.classList.toggle('story', streaming);
  const card = document.querySelector<HTMLButtonElement>('#guest')!;
  const line = card.querySelector('span')!;
  const face = card.querySelector('i')!;
  const dots = card.querySelector('b')!;
  const dialog = document.querySelector<HTMLDialogElement>('#guestbook')!;
  const find = <T extends HTMLElement = HTMLElement>(id: string) => dialog.querySelector<T>('#' + id)!;
  let drawn = '', served: { guest: number; text: string } | undefined, tidying = false;
  // The work is already saved. Only the reaction waits for the last touch.
  let waiting: { guest: number; text: string; happy: boolean } | undefined;

  function request(state: State): { commission: Commission<never>; steps: Progress } {
    const { mode } = state;
    const lists = [caseCommissions, filmCommissions, nailCommissions] as Commission<never>[][];
    const commission = book.current(mode, lists[mode]);
    const work = [state.collage, state.film, state.nail][mode] as never;
    // The demonstration is not the player's own progress.
    const empty = [{ layers: [], theme: -1 }, { swipes: 0, paperChanges: 0, complete: false }, []][mode] as never;
    return { commission, steps: progress(commission, state.manual ? work : empty) };
  }
  function portrait(kind: number, size: number, host: HTMLElement) {
    if (host.dataset.kind === String(kind)) return;
    host.dataset.kind = String(kind);
    host.replaceChildren(studio.icon(kind, size));
  }
  function refresh() {
    const state = studio.state();
    if (!state.finished) served = waiting = undefined;
    const captioned = streaming && state.streaming && !state.manual;
    card.inert = captioned;
    if (captioned) {
      const story = streamStory(state);
      const key = 'stream|' + story.guest + story.text + story.count;
      if (key === drawn) return;
      drawn = key;
      line.textContent = story.text;
      dots.textContent = story.count;
      portrait(story.guest, 72, face);
      card.classList.toggle('happy', story.done);
      card.removeAttribute('aria-label');
      return;
    }
    const { commission, steps } = request(state);
    const idle = state.shared || book.free;
    const ready = fulfilled(steps);
    const text = served ? served.text
      : waiting ? tr('最後，撕開保護膜')
      : idle || state.finished ? tr('作品架')
      : !state.manual ? commission.line
      : ready ? tr('都做到了，完成就能交件！')
      : steps.find(step => !step.done)!.text;
    const marks = served || idle || state.finished ? '' : steps.map(s => s.done ? '●' : '○').join('');
    if (served) document.querySelector('#again')!.textContent = tr('下一位客人');
    const key = [text, marks, commission.id, !!served].join('|');
    if (key === drawn) return;
    drawn = key;
    line.textContent = text;
    dots.textContent = marks;
    portrait(served ? served.guest : waiting ? waiting.guest : idle || state.finished ? 5 : commission.guest, 72, face);
    card.classList.toggle('happy', !!served || (ready && !idle && !state.finished));
    card.setAttribute('aria-label', tr`${served || idle || state.finished ? text : tr`客人委託：${text}`}，開啟委託與作品架`);
    if (dialog.open) details();
  }
  function details() {
    const state = studio.state();
    const { commission, steps } = request(state);
    const idle = state.shared || book.free;
    find('request').hidden = idle || state.finished;
    portrait(commission.guest, 160, find('request-face'));
    find('request-line').textContent = tr`「${commission.line}」`;
    find('request-goals').replaceChildren(...steps.map(step => {
      const item = document.createElement('li');
      item.textContent = step.text;
      item.classList.toggle('met', step.done);
      return item;
    }));
    find('request-start').textContent = state.manual ? tr('繼續做') : tr('接下委託');
    find('free').textContent = book.free ? tr('接受客人委託') : tr('自由創作，不接委託');
    find('free').hidden = state.shared;
    find('served').textContent = book.served ? tr`已完成 ${book.served} 份委託` : '';
    const shelf = book.shelf;
    find('shelf-empty').hidden = shelf.length > 0;
    find('tidy').hidden = !shelf.length;
    if (!shelf.length) tidying = false;
    find('tidy').textContent = tidying ? tr('整理好了') : tr('整理');
    find('shelf').replaceChildren(...shelf.map((item, i) => {
      const button = document.createElement('button');
      const image = new Image();
      image.src = item.image;
      image.alt = '';
      button.type = 'button';
      button.append(image);
      if (item.guest !== undefined) {
        const badge = document.createElement('i');
        badge.append(studio.icon(item.guest, 56));
        button.append(badge);
      }
      const name = tr`第 ${i + 1} 件${[tr('手機殼'), tr('貼膜'), tr('美甲')][item.mode]}`;
      button.classList.toggle('removing', tidying);
      button.setAttribute('aria-label', tidying ? tr`移除${name}` : tr`打開${name}`);
      button.onclick = () => {
        if (tidying) { book.remove(item.hash); details(); return; }
        dialog.close();
        studio.open(item.hash);
      };
      return button;
    }));
  }
  card.onclick = () => {
    tidying = false;
    details();
    dialog.showModal();
  };
  find('request-start').onclick = () => {
    dialog.close();
    if (!studio.state().manual) studio.begin();
  };
  find('request-skip').onclick = () => {
    book.skip(studio.state().mode);
    refresh();
  };
  find('free').onclick = () => {
    book.setFree(!book.free);
    refresh();
    details();
  };
  find('tidy').onclick = () => { tidying = !tidying; details(); };
  return {
    refresh, dialog, streaming,
    // `own` is false when a viewer keeps the demonstration instead of making one.
    // `hold` keeps the thanks until thank(), without risking the delivery.
    finish(own = true, hold = false) {
      const state = studio.state();
      const { commission, steps } = request(state);
      const happy = own && !state.shared && !book.free && fulfilled(steps);
      const hash = studio.hash();
      if (hash) book.keep({ image: studio.picture(), hash, mode: state.mode, guest: happy ? commission.guest : undefined });
      waiting = { guest: happy ? commission.guest : 5, text: thanks[book.served % thanks.length], happy };
      if (happy) book.serve(state.mode);
      if (hold) refresh();
      else this.thank();
    },
    thank() {
      if (!waiting) return;
      const { happy, guest, text } = waiting;
      waiting = undefined;
      if (happy) served = { guest, text };
      studio.cheer(happy);
      refresh();
    },
  };
}
