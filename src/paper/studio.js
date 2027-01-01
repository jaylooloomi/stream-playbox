import { translateDefaults } from './languages';
import { companion, backdrop } from './storybook';
import { propURL } from './props';
import './studio.css';

const copy = {
  'zh-TW': ['我的童話書架', '刪除', '只刪除這一本自訂童話？', '封面書名（選填）', '主角的外套', '松綠', '莓紅', '星藍', '晚安留言（選填）', '更新這本', '另存新故事', '清除本書進度與所有自訂童話？', '故事約 4 分鐘。名字、心情與留言只存在這個瀏覽器，由本機語音朗讀。缺少對應語音時只顯示字幕，故事仍有旁白。'],
  en: ['My stories', 'Delete', 'Delete only this custom story?', 'Cover title (optional)', 'My coat', 'Pine', 'Berry', 'Blue', 'Goodnight note (optional)', 'Update this story', 'Save a new story', 'Clear progress and all custom stories for this book?', 'About 4 minutes. Your name, feelings and note stay in this browser. Without a local voice, these appear as captions. The story still has narration.'],
  ja: ['私の本棚', '削除', 'この手作りのお話だけを削除しますか？', '表紙の題名（任意）', '主人公の上着', '深緑', '木いちご', '星空', 'おやすみの手紙（任意）', 'このお話を更新', '新しいお話として保存', 'この本の読書記録と手作りのお話をすべて消しますか？', '約4分。名前、気持ち、手紙はこのブラウザにだけ保存します。端末に対応音声がない場合は字幕で表示し、物語の朗読は続きます。'],
  ko: ['내 동화책장', '삭제', '이 맞춤 동화만 삭제할까요?', '표지 제목 (선택)', '주인공의 옷', '솔잎', '산딸기', '밤하늘', '잘 자요 편지 (선택)', '이 이야기 수정', '새 이야기로 저장', '이 책의 기록과 모든 맞춤 동화를 지울까요?', '약 4분. 이름, 기분, 편지는 이 브라우저에만 저장돼요. 기기에 맞는 음성이 없으면 이 부분은 자막으로만 나오고 본문은 계속 읽어 줘요.'],
};

const coats = ['pine', 'berry', 'blue'];
const friends = ['月兔', '小熊', '小狐狸'];
export const studioId = profile => profile.id || 'legacy';

// The existing reader bookmark remains the single source of truth. Store
// flat copies only, never nested archives or references to an older shelf.
export function remember(stories, bookmark) {
  if (!bookmark?.profile) return stories;
  const { profile, page } = bookmark;
  const entry = { profile, page, fullPage: page, format: 'full' };
  return [entry, ...stories.filter(row => studioId(row.profile) !== studioId(profile))];
}

export function restoredStories(saved) {
  const rows = Array.isArray(saved.stories)
    ? saved.stories.filter(row => row?.profile && friends.includes(row.profile.pal))
    : [];
  return remember(rows, saved.profile ? saved : saved.other);
}

// Keep local utterances short enough for the reader's caption panel and
// speech watchdog. Never send private messages to a cloud narration service.
export function noteLines(profile) {
  return profile?.note?.match(/.{1,22}(?:\s|$)|.{1,22}/gu)?.map(line => line.trim()).filter(Boolean) || [];
}

export function bindStudio({ form, locale, book, t, resume, remove, update }) {
  const [library, trash, confirmDelete, title, outfit, pine, berry, blue, note,
    replace, create, confirmReset, explanation] = copy[locale];
  const shelf = document.createElement('section');
  shelf.id = 'myStories';
  shelf.innerHTML = `<h2>${library}</h2><div class="story-cards"></div>`;
  form.before(shelf);
  const covers = shelf.lastElementChild;
  const explain = form.querySelector('.explain');
  explain.textContent = explanation;
  const preview = document.createElement('div');
  preview.className = 'studio-preview';
  preview.innerHTML = `
    <label>${title}<input name="cover" maxlength="32" autocomplete="off"></label>
    <div role="group" aria-label="${outfit}" class="coat-set">
      <strong>${outfit}</strong>
      ${coats.map((color, i) => `<label><input type="radio" name="coat" value="${color}" ${i ? '' : 'checked'}>
        <i style="background:var(--${color})"></i>${[pine,berry,blue][i]}</label>`).join('')}
    </div>
    <label>${note}<input name="note" maxlength="80" autocomplete="off"></label>`;
  explain.before(preview);
  const submit = form.querySelector('[type=submit]');
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.id = 'updateStory';
  edit.textContent = replace;
  edit.onclick = () => { if (form.reportValidity()) update(); };
  submit.after(edit);

  // Isolate the green cloth using G - R. The paper grain, brass star, face
  // and hair retain their original shading, even as the actor moves.
  const filters = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  filters.setAttribute('aria-hidden', 'true');
  filters.setAttribute('height', '0');
  filters.setAttribute('width', '0');
  filters.style.position = 'absolute';
  filters.innerHTML = '<defs>' + [['berry', 205], ['blue', 65]].map(([color, angle]) => `
    <filter id="coat-${color}" color-interpolation-filters="sRGB">
      <feColorMatrix in="SourceGraphic" result="cloth"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -12 12 0 0 -0.08"/>
      <feColorMatrix in="SourceGraphic" type="hueRotate" values="${angle}"/>
      <feComposite in2="cloth" operator="in"/>
      <feComposite in2="SourceGraphic" operator="over"/>
    </filter>`).join('') + '</defs>';
  (document.querySelector('#spread') || form).append(filters);

  const art = new Map();
  const cover = (profile) => {
    const item = document.createElement('div');
    item.className = 'studio-cover';
    item.dataset.coat = profile.coat || 'pine';
    const coat = item.dataset.coat;
    if (!art.has(coat)) art.set(coat, backdrop(book, coat === 'blue' ? 18 : coat === 'berry' ? 7 : 0));
    item.style.backgroundImage = 'url("' + art.get(coat) + '")';
    item.innerHTML = '<img alt="" class="little-reader"><img alt=""><b></b>';
    item.firstElementChild.src = propURL('child');
    item.children[1].src = companion(profile);
    item.lastElementChild.textContent = profile.cover?.trim() || [profile.child.trim() || t.child,
      t.pals[friends.indexOf(profile.pal)]].join(' ✦ ');
    return item;
  };
  const refreshPreview = () => {
    const card = cover(Object.fromEntries(new FormData(form)));
    preview.querySelector('.studio-cover')?.remove();
    preview.prepend(card);
  };
  form.addEventListener('input', refreshPreview);
  form.addEventListener('reset', () => queueMicrotask(refreshPreview));

  function paint(stories, active) {
    shelf.hidden = stories.length === 0;
    edit.hidden = !active;
    submit.textContent = (active ? create : t.create) + '　✧';
    covers.replaceChildren(...stories.map(row => {
      const profile = translateDefaults(row.profile, t);
      const item = document.createElement('article');
      const read = document.createElement('button');
      read.type = 'button';
      const badge = document.createElement('span');
      badge.textContent = (row.page + 1) + ' / 20';
      read.append(cover(profile), badge);
      if (active && studioId(active) === studioId(profile)) read.setAttribute('aria-current', 'true');
      read.onclick = () => resume(row);
      const discard = document.createElement('button');
      discard.type = 'button';
      discard.textContent = trash;
      discard.setAttribute('aria-label', trash + ' · ' + read.querySelector('b').textContent);
      discard.onclick = () => { if (confirm(confirmDelete)) remove(studioId(profile)); };
      item.append(read, discard);
      return item;
    }));
    refreshPreview();
  }
  return { paint, confirmReset };
}
