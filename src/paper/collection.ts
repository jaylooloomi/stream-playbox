import {profileKey} from './profiles';
import type { PortalLocale } from '../portal/gamesCatalog';

export const favoriteKey = profileKey('paper.favorites.v1');
export const recentKey = profileKey('paper.recent.v1');
const labels = {
  'zh-TW': ['收藏', '已收藏', '無法儲存，請檢查瀏覽器儲存設定。'],
  en: ['Favorite', 'Favorited', 'Unable to save. Check your browser storage settings.'],
  ja: ['お気に入り', '登録済み', '保存できません。ブラウザの設定を確認してください。'],
  ko: ['찜하기', '찜 완료', '저장할 수 없습니다. 브라우저 저장 설정을 확인해 주세요.'],
};

export function entries(key: string): number[] {
  try {
    const ids = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(ids)) return [...new Set<number>(ids.filter(n => Number.isInteger(n) && n >= 1 && n <= 20))];
  } catch { /* Storage is optional. */ }
  return [];
}

function save(key: string, ids: number[], locale?: PortalLocale) {
  try {
    if (ids.length) localStorage.setItem(key, JSON.stringify(ids));
    else localStorage.removeItem(key);
  } catch {
    if (locale) window.alert(labels[locale][2]);
  }
}

export function toggleFavorite(book: number, locale: PortalLocale) {
  const ids = entries(favoriteKey);
  save(favoriteKey, ids.includes(book) ? ids.filter(n => n !== book) : [book, ...ids], locale);
}

export function clearRecent(locale: PortalLocale) {
  save(recentKey, [], locale);
}

export function forgetBook(book: number) {
  save(recentKey, entries(recentKey).filter(n => n !== book));
}

// Locale changes rebuild the reader. Count one visit per navigation.
let visited: number | undefined;
export function bindCollection({ book, button, locale, signal }: {
  book: number; button: HTMLButtonElement; locale: PortalLocale; signal: AbortSignal;
}) {
  function refresh() {
    const liked = entries(favoriteKey).includes(book);
    button.setAttribute('aria-pressed', String(liked));
    button.querySelector('span')!.textContent = labels[locale][Number(liked)];
  }
  function visit() {
    visited = book;
    save(recentKey, [book, ...entries(recentKey).filter(n => n !== book)]);
  }
  if (visited !== book) visit();
  refresh();
  button.addEventListener('click', () => { toggleFavorite(book, locale); refresh(); }, { signal });
  window.addEventListener('storage', refresh, { signal });
  window.addEventListener('pageshow', e => { if (e.persisted) { visit(); refresh(); } }, { signal });
}
