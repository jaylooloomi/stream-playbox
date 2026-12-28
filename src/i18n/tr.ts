/**
 * Shared in-game translation.
 *
 * Each game keeps a `lang.ts` / `lang.js` with one line per text:
 *   繁中|English|日本語|한국어
 * The Traditional Chinese text is the key, so code stays readable and logic can
 * keep comparing Chinese values. `{0}`, `{1}` mark inserted values; write `\|` for a bar.
 */
export const LOCALES = ['zh-TW', 'en', 'ja', 'ko'] as const;
export type Locale = (typeof LOCALES)[number];
export const LABELS: Record<Locale, string> = {
  'zh-TW': '繁體中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
};
const PORTAL_KEY = 'pawty_portal_locale';
const GAME_KEY = 'pawty_locale';

export function chooseLocale(...wanted: (string | null | undefined)[]): Locale {
  return LOCALES.find((l) => l === wanted.find((w) => LOCALES.includes(w as Locale))) ?? 'zh-TW';
}
function detect(): Locale {
  if (typeof location === 'undefined') return 'zh-TW';
  const asked = new URLSearchParams(location.search).get('lang');
  try {
    return chooseLocale(asked, localStorage.getItem(PORTAL_KEY), localStorage.getItem(GAME_KEY));
  } catch {
    return chooseLocale(asked);
  }
}
/** Address (`?lang=ja`), then the lobby's choice, then Traditional Chinese. */
export const locale: Locale = detect();
/** For `toLocaleString`, `Intl` and speech. */
export const localeTag = { 'zh-TW': 'zh-TW', en: 'en-US', ja: 'ja-JP', ko: 'ko-KR' }[locale];

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();
export function parseTable(table: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const line of table.split('\n')) {
    if (!line.trim()) continue;
    const cells = line.split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|'));
    map.set(tidy(cells[0]), cells);
  }
  return map;
}
const fill = (s: string, values: unknown[]) =>
  s.replace(/\{(\d+)\}/g, (all, i) => (i in values ? String(values[i]) : all));

export interface Translate {
  /** tr('開始') or tr('第 {0} 輪', n) */
  (text: string, ...values: unknown[]): string;
  /** tr`第 ${n} 輪` */
  (parts: TemplateStringsArray, ...values: unknown[]): string;
}

export function translator(table: string, to: Locale = locale) {
  const map = parseTable(table);
  const column = LOCALES.indexOf(to);
  const look = (text: string) => {
    // The source text is already Traditional Chinese: keep every space as written.
    if (to === 'zh-TW') return text;
    const key = tidy(text);
    const hit = map.get(key)?.[column];
    if (hit === undefined) return text;
    // Keep the spacing the caller put around the text.
    return text.match(/^\s*/)![0] + hit + text.match(/\s*$/)![0];
  };
  const tr: Translate = (text: string | TemplateStringsArray, ...values: unknown[]) =>
    fill(
      look(typeof text === 'string' ? text : text.reduce((a, b, i) => `${a}{${i - 1}}${b}`)),
      values,
    );
  /** Translates fixed markup once: text, title, aria-label, placeholder and alt. */
  function localize(root: ParentNode = document) {
    if (root === document) {
      document.documentElement.lang = to === 'zh-TW' ? 'zh-Hant' : to;
      document.title = tr(document.title);
    }
    if (to === 'zh-TW') return;
    const walk = document.createTreeWalker(root as Node, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode as Text;
      if (/^(SCRIPT|STYLE)$/.test(node.parentElement?.tagName ?? '')) continue;
      const next = look(node.data);
      if (next !== node.data) node.data = next;
    }
    for (const name of ['title', 'aria-label', 'placeholder', 'alt', 'aria-valuetext'])
      root.querySelectorAll(`[${name}]`).forEach((el) => {
        el.setAttribute(name, look(el.getAttribute(name)!));
      });
  }
  return { tr, localize };
}

export function saveLocale(next: Locale) {
  try {
    localStorage.setItem(PORTAL_KEY, next);
    // Games reading this older key have no Korean fallback of their own.
    if (next !== 'ko') localStorage.setItem(GAME_KEY, next);
  } catch {
    /* Private mode: the address below still carries the choice. */
  }
}
/** A language menu. Choosing one saves it for every game and reloads the page. */
export function languagePicker(): HTMLSelectElement {
  const select = document.createElement('select');
  select.className = 'language-picker';
  select.setAttribute('aria-label', 'Language');
  select.append(...LOCALES.map((l) => new Option(LABELS[l], l, l === locale, l === locale)));
  select.onchange = () => {
    const next = select.value as Locale;
    saveLocale(next);
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    location.replace(url);
  };
  // Game shortcuts must not fire while choosing.
  select.addEventListener('keydown', (e) => e.stopPropagation());
  return select;
}
