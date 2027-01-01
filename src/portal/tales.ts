import { lobbyUrl } from "../shared/lobby";
import { LABELS, LOCALES, locale, saveLocale } from '../i18n/tr';
import { paperGames } from './paperCatalog';
import { bindShelf, paperShelf, refreshBookmarks, shelfLabels } from './portal';
import './tales.css';

const copy = {
  'zh-TW': ['翻開一頁，','讓星光陪你入夢。','20 本立體紙雕童話，以四種語言陪孩子說晚安。','挑一本故事','訂做我的童話','故事書架','遊戲大廳','語言'],
  en: ['Turn a page,','dream under stars.','20 pop-up stories, told in four languages for a gentle goodnight.','Find a story','Create my tale','Bookshelf','Game lobby','Language'],
  ja: ['ページをめくり、','星と夢の中へ。','4つの言葉で楽しむ、20冊のしかけ絵本。おやすみのひとときに。','絵本を選ぶ','私の物語を作る','本棚','ゲーム広場','言語'],
  ko: ['한 장을 펼치면','별빛이 꿈속으로.','네 가지 언어로 들려주는 팝업 동화 20권과 함께 편안한 밤을 보내세요.','동화 고르기','내 동화 만들기','동화 책장','게임 로비','언어'],
};
const [first, second, intro, browse, create, shelf, lobby, language] = copy[locale];
const title = shelfLabels[locale][0];
const root = document.getElementById('tales')!;
const base = import.meta.env.BASE_URL;
if (new URLSearchParams(location.search).has('lang')) saveLocale(locale);
document.documentElement.lang = locale === 'zh-TW' ? 'zh-Hant' : locale;
document.title = title + ' · ' + first + ' ' + second;
document.querySelector('meta[name=description]')?.setAttribute('content', intro);
root.innerHTML = `
  <header>
    <div class="tales-brand"><img src="${base}paper/mark.svg" alt="" width="42" height="42">${title}</div>
    <details class="tales-lang">
      <summary aria-label="${language} · ${LABELS[locale]}">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20M4 6q8 4 16 0M4 18q8-4 16 0"/>
        </svg>${LABELS[locale]}
      </summary>
      <nav aria-label="${language}">${LOCALES.map(l => `<a lang="${l}" href="?lang=${l}" ${l===locale?'aria-current="true"':''}>${LABELS[l]}</a>`).join('')}</nav>
    </details>
  </header>
  <section class="tales-hero">
    <div class="tales-copy">
      <small>✦　PAPER TALES　✦</small>
      <h1>${first}<br>${second}</h1>
      <p>${intro}</p>
      <div class="tales-actions"><a href="#paper">${browse}</a><button type="button" aria-haspopup="dialog">${create}</button></div>
    </div>
  </section>
  <h2>${shelf}</h2>
  ${paperShelf(paperGames, locale, true)}
  <footer><a href="${lobbyUrl(base)}#paper">${lobby}</a></footer>`;

const createButton = root.querySelector<HTMLButtonElement>('.tales-actions button')!;
createButton.onclick = async () => {
  const { openAtelier } = await import('./atelier');
  openAtelier(createButton, locale);
};

const menu = root.querySelector('details')!;
document.addEventListener('click', e => {
  if (!menu.contains(e.target as Node)) menu.open = false;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary')!.focus();
  }
});
const refresh = bindShelf(locale, true);
function sync() {
  createButton.hidden = !navigator.onLine;
  refresh();
  refreshBookmarks(root, locale);
}
sync();
for (const event of ['pageshow','storage','online','focus']) window.addEventListener(event, sync);
window.addEventListener('offline', () => {
  root.querySelector<HTMLButtonElement>('.paper-library button:last-child')!.click();
  sync();
});
