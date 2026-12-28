/**
 * Plain-JS copy of src/i18n/tr.ts, same behaviour. This folder is served as is and cannot import
 * TypeScript from src/. Change src/i18n/tr.ts first, then repeat the change here.
 */
export const LOCALES = ['zh-TW', 'en', 'ja', 'ko'];
export const LABELS = {
  'zh-TW': '繁體中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
};
const PORTAL_KEY = 'pawty_portal_locale';
const GAME_KEY = 'pawty_locale';

export function chooseLocale(...wanted) {
  return LOCALES.find((l) => l === wanted.find((w) => LOCALES.includes(w))) ?? 'zh-TW';
}
function detect() {
  if (typeof location === 'undefined') return 'zh-TW';
  const asked = new URLSearchParams(location.search).get('lang');
  try {
    return chooseLocale(asked, localStorage.getItem(PORTAL_KEY), localStorage.getItem(GAME_KEY));
  } catch {
    return chooseLocale(asked);
  }
}
/** Address (`?lang=ja`), then the lobby's choice, then Traditional Chinese. */
export const locale = detect();
/** For `toLocaleString`, `Intl` and speech. */
export const localeTag = { 'zh-TW': 'zh-TW', en: 'en-US', ja: 'ja-JP', ko: 'ko-KR' }[locale];

const tidy = (s) => s.replace(/\s+/g, ' ').trim();
export function parseTable(table) {
  const map = new Map();
  for (const line of table.split('\n')) {
    if (!line.trim()) continue;
    const cells = line.split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|'));
    map.set(tidy(cells[0]), cells);
  }
  return map;
}
const fill = (s, values) =>
  s.replace(/\{(\d+)\}/g, (all, i) => (i in values ? String(values[i]) : all));

export function translator(table, to = locale) {
  const map = parseTable(table);
  const column = LOCALES.indexOf(to);
  const look = (text) => {
    // The source text is already Traditional Chinese: keep every space as written.
    if (to === 'zh-TW') return text;
    const key = tidy(text);
    const hit = map.get(key)?.[column];
    if (hit === undefined) return text;
    // Keep the spacing the caller put around the text.
    return text.match(/^\s*/)[0] + hit + text.match(/\s*$/)[0];
  };
  const tr = (text, ...values) =>
    fill(
      look(typeof text === 'string' ? text : text.reduce((a, b, i) => `${a}{${i - 1}}${b}`)),
      values,
    );
  /** Translates fixed markup once: text, title, aria-label, placeholder and alt. */
  function localize(root = document) {
    if (root === document) {
      document.documentElement.lang = to === 'zh-TW' ? 'zh-Hant' : to;
      document.title = tr(document.title);
    }
    if (to === 'zh-TW') return;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      if (/^(SCRIPT|STYLE)$/.test(node.parentElement?.tagName ?? '')) continue;
      const next = look(node.data);
      if (next !== node.data) node.data = next;
    }
    for (const name of ['title', 'aria-label', 'placeholder', 'alt', 'aria-valuetext'])
      root.querySelectorAll(`[${name}]`).forEach((el) => {
        el.setAttribute(name, look(el.getAttribute(name)));
      });
  }
  return { tr, localize };
}

export function saveLocale(next) {
  try {
    localStorage.setItem(PORTAL_KEY, next);
    // Games reading this older key have no Korean fallback of their own.
    if (next !== 'ko') localStorage.setItem(GAME_KEY, next);
  } catch {
    /* Private mode: the address below still carries the choice. */
  }
}
/** A language menu. Choosing one saves it for every game and reloads the page. */
export function languagePicker() {
  const select = document.createElement('select');
  select.className = 'language-picker';
  select.setAttribute('aria-label', 'Language');
  select.append(...LOCALES.map((l) => new Option(LABELS[l], l, l === locale, l === locale)));
  select.onchange = () => {
    const next = select.value;
    saveLocale(next);
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    location.replace(url);
  };
  // Game shortcuts must not fire while choosing.
  select.addEventListener('keydown', (e) => e.stopPropagation());
  return select;
}
