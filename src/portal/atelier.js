import { labels } from '../paper/languages';
import { bindStudio } from '../paper/studio';
import { closeIcon } from '../paper/close-icon';
import { paperGames } from './paperCatalog';
import { books } from '../paper/books';
import { paperCopy } from './paperCopy';
import './atelier.css';

const words = {
  'zh-TW': ['想走進哪一本故事？','換一本','關閉','請允許瀏覽器使用本機儲存空間，再試一次。'],
  en: ['Which story will you step into?', 'Change story', 'Close', 'Allow browser storage and try again.'],
  ja: ['どの物語に入ってみる？','本を変える','閉じる','ブラウザの保存を許可して、もう一度お試しください。'],
  ko: ['어떤 이야기로 떠날까요?', '다른 책', '닫기', '브라우저 저장을 허용한 뒤 다시 시도해 주세요.'],
};
const base = import.meta.env.BASE_URL;

export function openAtelier(trigger, locale) {
  if (document.getElementById('atelier')) return;
  const [choose, change, close, error] = words[locale];
  const t = labels(locale);
  const dialog = document.createElement('dialog');
  dialog.id = 'atelier';
  dialog.setAttribute('aria-labelledby', 'atelier-title');
  const titles = books.map(([title], i) => locale === 'zh-TW' ? title : paperCopy[locale][i][0]);
  dialog.innerHTML = `
    <header><strong>${trigger.textContent}</strong><button aria-label="${close}">${closeIcon}</button></header>
    <section><h2 id="atelier-title" tabindex="-1">${choose}</h2>
      <div class="templates">${titles.map((title,i) => `<button>
        <span style="background-image:url('${base}paper/art/${1+Math.floor(i/4)}.webp');background-position:${i%2*100}% ${Math.floor(i/2)%2*100}%"></span>
        <b>${title}</b></button>`).join('')}</div>
      <div id="tailor" hidden></div>
    </section>`;
  document.body.append(dialog);
  const grid = dialog.querySelector('.templates');
  const editor = dialog.querySelector('#tailor');
  const heading = dialog.querySelector('h2');
  const choices = [...grid.children];
  let draft = {};
  dialog.querySelector('header button').onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.remove();
    trigger.focus({preventScroll:true});
  };
  choices.forEach((card, index) => {
    card.onclick = () => {
      const offset = dialog.scrollTop;
      grid.hidden = true;
      editor.hidden = false;
      heading.textContent = titles[index];
      editor.innerHTML = `<button class="change">${change}</button>
        <form autocomplete="off">
          <div class="names"><label>${t.name}<input name="child" required maxlength="12" placeholder="${t.child}"></label>
          <label>${t.age}<input name="age" type="number" inputmode="numeric" required min="1" max="12" value="5"></label></div>
          <label>${t.feeling}<input name="feeling" maxlength="25" placeholder="${t.mood}"></label>
          <fieldset><legend>${t.friend}</legend>
            ${['月兔','小熊','小狐狸'].map((pal,i) => `<label><input type="radio" name="pal" value="${pal}" ${i?'':'checked'}>
              <span style="background-image:url('${base}paper/art/${i===1?8:1}.webp');background-position:${i===2?100:0}% 0%"></span>${t.pals[i]}</label>`).join('')}
          </fieldset>
          <p class="explain"></p>
          <p role="alert" hidden></p>
          <div class="finish"><button type="submit"></button></div>
        </form>`;
      const form = editor.querySelector('form');
      const studio = bindStudio({ form, locale, t, book:index+1 });
      for (const [key, value] of Object.entries(draft)) form.elements.namedItem(key).value = value;
      studio.paint([], null);
      editor.querySelector('.change').onclick = () => {
        draft = Object.fromEntries(new FormData(form));
        editor.hidden = true;
        heading.textContent = choose;
        grid.hidden = false;
        dialog.scrollTop = offset;
        card.focus({preventScroll:true});
      };
      form.onsubmit = event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        data.child = data.child.trim();
        if (!data.child) {
          const child = form.elements.namedItem('child');
          child.value = '';
          child.reportValidity();
          return;
        }
        data.defaultMood = !data.feeling.trim();
        if (data.defaultMood) data.feeling = t.mood;
        const url = new URL(base + paperGames[index].route, location.origin);
        try {
          sessionStorage.setItem('tales-draft:' + url.pathname, JSON.stringify(data));
        } catch {
          const warning = form.querySelector('[role=alert]');
          warning.hidden = false;
          warning.textContent = error;
          return;
        }
        url.searchParams.set('lang',locale);
        url.hash = 'new-tale';
        dialog.close();
        location.assign(url);
      };
      dialog.scrollTop = 0;
      heading.focus({preventScroll:true});
    };
  });
  dialog.showModal();
  heading.focus({preventScroll:true});
}
