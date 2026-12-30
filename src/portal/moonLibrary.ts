import type { PortalLocale } from './gamesCatalog';
import { readerKey, longPage } from '../paper/bookmark';
import { books } from '../paper/books';

// Editorial read-aloud suggestions. Age groups overlap intentionally, and
// no child's birth date, age or mood is requested or persisted.
const ages = [
  [1, 2, 3, 5, 7, 10, 11, 12, 14, 15, 16, 20],
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
  [4, 6, 8, 9, 11, 12, 13, 15, 17, 18, 19, 20],
];
const moods = [
  [1, 4, 9, 11, 12, 13, 14, 15, 16, 18, 19],
  [2, 3, 7, 8, 12, 13, 17, 20],
  [2, 5, 6, 7, 10, 14, 16, 18, 20],
];

// Rounded to half minutes from the original 1x narration and page turns.
// Keep the shelf light. Loading the manuscripts here would pull in all 80.
const minutes: Record<PortalLocale, number[]> = {
  'zh-TW': Array(20).fill(3.5),
  en: [4,3.5,3.5,3.5,4,4,3.5,4,4,4,4,4,4,3.5,3.5,3.5,4,4,4,4],
  ja: Array(20).fill(3.5),
  ko: [4,4.5,4,3.5,4,4,4,4,4,4,3.5,4,4,3.5,4,3.5,3.5,4,4,4],
};
const copy = {
  'zh-TW': {
    pick:'今晚推薦', choose:'找故事', reset:'重設', none:'沒有符合的故事，試試其他條件。', any:'不限',
    age:'共讀建議', mood:'想聽的心情', time:'原作時長', mine:'我的書架',
    moods:['安心','勇氣','歡笑'], slots:['續讀','我的童話'],
    short:'短篇 · 約 30 秒', full:'長篇 · 約 3–5 分', min:'分', custom:'我的童話',
  },
  en: {
    pick:'Tonight’s pick', choose:'Filter', reset:'Reset', none:'No stories match. Try another filter.', any:'Any',
    age:'Suggested age', mood:'Mood', time:'Length', mine:'My shelf',
    moods:['Calm','Courage','Joy'], slots:['Continue','Personalized'],
    short:'Short · ~30 sec', full:'Full · ~3–5 min', min:' min', custom:'Personalized',
  },
  ja: {
    pick:'今夜のおすすめ', choose:'絞り込み', reset:'リセット', none:'条件に合うお話がありません。条件を変えてみてください。', any:'すべて',
    age:'年齢の目安', mood:'気分', time:'原作の長さ', mine:'私の本棚',
    moods:['ほっとする','勇気','楽しい'], slots:['続きから','私の物語'],
    short:'短編 · 約30秒', full:'長編 · 約3〜5分', min:'分', custom:'私の物語',
  },
  ko: {
    pick:'오늘의 추천', choose:'필터', reset:'초기화', none:'조건에 맞는 이야기가 없어요. 다른 조건을 골라 보세요.', any:'전체',
    age:'추천 나이', mood:'기분', time:'원작 길이', mine:'내 책장',
    moods:['편안함','용기','웃음'], slots:['이어 읽기','나의 동화'],
    short:'짧게 · 약 30초', full:'길게 · 약 3~5분', min:'분', custom:'나의 동화',
  },
};

export function libraryPanel(locale: PortalLocale, rabbit: string) {
  const t = copy[locale];
  const groups: [string, string[]][] = [
    [t.age, ['3–5', '6–8', '9+']], [t.mood, t.moods], [t.time, [t.short, t.full]], [t.mine, t.slots],
  ];
  return `<div class="moon-desk">
    <button class="moon-pick"><img alt="" src="${rabbit}" width="38" height="58"><span><small>${t.pick}</small><strong></strong></span></button>
    <button class="moon-find" aria-controls="moon-options" aria-expanded="false">
      <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
        <path d="M2 7h5m6 0h9M2 17h9m6 0h5"/><circle cx="10" cy="7" r="3"/><circle cx="14" cy="17" r="3"/>
      </svg>${t.choose}<small></small></button>
    </div>
    <div id="moon-options" hidden>
    ${groups.map(([name, options]) => `<fieldset><legend>${name}</legend>
      ${[t.any, ...options].map(label => `<button>${label}</button>`).join('')}</fieldset>`).join('')}
    <button class="moon-reset">${t.reset}</button></div>`;
}

// Kept only while this portal is mounted, so switching languages retains the
// current selection. No private profile data is copied onto the shelf.
const selected = [0,0,0,0];
let expanded = false;
export function bindLibrary(list: HTMLElement, locale: PortalLocale, cards: HTMLElement[], refresh: () => void) {
  const t = copy[locale];
  const panel = list.querySelector<HTMLElement>('#moon-options')!;
  const pick = list.querySelector<HTMLButtonElement>('.moon-pick')!;
  const find = list.querySelector<HTMLButtonElement>('.moon-find')!;
  const groups = [...panel.querySelectorAll('fieldset')];
  const links = cards.map(card => card.querySelector('a')!);
  const shelf = list.parentElement!;
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()) / 86400000);
  shelf.dataset.light = now.getHours() < 6 || now.getHours() >= 18 ? 'night' : 'day';

  function show(open: boolean) {
    expanded = open;
    panel.hidden = !open;
    find.setAttribute('aria-expanded', String(open));
  }
  show(expanded);
  find.onclick = () => show(panel.hidden);
  groups.forEach((group,i) => {
    group.querySelectorAll('button').forEach((button,k) => {
      button.onclick = () => {
        selected[i] = k;
        // A personalized edition doesn't have a short variant.
        if (i === 2 && k && selected[3] === 2) selected[3] = 0;
        if (i === 3 && k === 2 && selected[2]) selected[2] = 0;
        refresh();
      };
    });
  });
  panel.querySelector<HTMLButtonElement>('.moon-reset')!.onclick = () => {
    selected.fill(0);
    refresh();
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  links.forEach((link,i) => {
    link.addEventListener('click', event => {
      if (reduce.matches || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const card = cards[i];
      if (card.classList.contains('unbinding')) return;
      const target = link.href;
      card.classList.add('unbinding');
      setTimeout(() => {
        card.classList.remove('unbinding');
        location.assign(target);
      }, 235);
    });
  });

  function apply(recent: number[]) {
    const [age,mood,time,slot] = selected;
    const count = selected.filter(Boolean).length;
    find.querySelector('small')!.textContent = count ? String(count) : '';
    groups.forEach((group,i) => group.querySelectorAll('button').forEach((button,k) =>
      button.setAttribute('aria-pressed',String(k === selected[i]))));
    const pool: number[] = [];
    let total = 0;
    cards.forEach((card,i) => {
      if (card.hidden) return;
      ++total;
      const book = i+1;
      let bookmark;
      try { bookmark = JSON.parse(localStorage.getItem(readerKey(book)) ?? 'null'); } catch { /* optional */ }
      const ownsStory = bookmark?.profile || bookmark?.other?.profile ||
        (Array.isArray(bookmark?.stories) && bookmark.stories.some((item: any) => item?.profile));
      const custom = !!bookmark?.profile || (slot === 2 && !!ownsStory);
      const resume = longPage(bookmark,books[i][1].length);
      card.hidden = !!((age && !ages[age-1].includes(book)) || (mood && !moods[mood-1].includes(book))
        || (slot === 1 && !resume) || (slot === 2 && !custom)
        || (time && custom));
      if (card.hidden) return;
      const href = new URL(links[i].href);
      if (slot === 2) href.searchParams.set('studio','1');
      else href.searchParams.delete('studio');
      if (time === 1) href.searchParams.set('short','1');
      else href.searchParams.delete('short');
      if (href.href !== links[i].href) links[i].href = href.href;
      card.querySelector('.moon-duration')!.textContent = custom ? t.custom
        : time === 1 ? t.short : '≈ ' + minutes[locale][i] + t.min;
      pool.push(i);
    });
    const unread = pool.filter(i => !recent.includes(i+1));
    const options = unread.length ? unread : pool;
    const index = options.length ? options[day % options.length] : -1;
    pick.disabled = !options.length;
    pick.querySelector('strong')!.textContent = options.length ? cards[index].querySelector('h3')!.textContent : '—';
    pick.onclick = options.length ? () => links[index].click() : null;
    return (total || !navigator.onLine) && !pool.length ? t.none : '';
  }
  return apply;
}
