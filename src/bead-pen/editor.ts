import { labels as names, local } from './locale';
import { pattern, columns } from './art';
import {
  caption,
  limitMessage,
  limit,
  parseRequests,
  type Item,
  type Playlist,
} from './playlist';

// Some IMEs end composition before dispatching the confirming Enter.
export function submitKey(e: KeyboardEvent) {
  return e.key === 'Enter' && !e.isComposing && e.keyCode !== 229;
}

export function setupEditor(
  list: Playlist,
  commit: (items: Item[], immediate: boolean) => void,
) {
  const editor = document.querySelector<HTMLDialogElement>('#editor')!;
  const request = document.querySelector('textarea')!;
  const get = (id: string) => document.getElementById(id)!;
  const error = get('error');
  const rows = get('requests');
  const titles = {
    editorTitle: local(
      '循環排播',
      'Loop playlist',
      '繰り返し再生',
      '반복 재생',
    ),
    cancel: local('取消', 'Cancel', '取消', '취소'),
    add: local('加入', 'Add', '追加', '추가'),
    empty: local(
      get('empty').textContent!.trim(),
      'Add text or pictures. Playback repeats from the first item.',
      '文字や絵を追加すると、順番に繰り返し再生します。',
      '글자나 그림을 추가하면 순서대로 반복 재생해요.',
    ),
    stopList: local('回到隨機播放', 'Shuffle', 'ランダム', '무작위'),
    playLater: local('接在這幅後', 'Play next', '次に再生', '다음 재생'),
    playNow: local('立即播放', 'Play now', '今すぐ再生', '바로 재생'),
  };
  for (const [id, title] of Object.entries(titles)) get(id).textContent = title;
  const label = editor.querySelector('label')!;
  label.textContent = local(
    label.textContent!,
    'Up to 4 characters each · use commas',
    '1件4文字まで・コンマ区切り',
    '항목당 4자 · 쉼표로 구분',
  );
  request.placeholder = local(
    request.placeholder,
    '73, LOVE, 🐱',
    '73、ネコ、⭐',
    '73, 사랑, 🐱',
  );
  get('motifs').previousElementSibling!.textContent = local(
    '點選圖案加入',
    'Tap a picture to add',
    '絵を選んで追加',
    '그림을 눌러 추가',
  );
  get('count').parentElement!.firstChild!.textContent = local(
    '播放順序',
    'Order',
    '再生順',
    '재생 순서',
  );
  let draft: Item[] = [];
  function render() {
    error.textContent = '';
    get('count').textContent = draft.length + ' / ' + limit;
    rows.replaceChildren();
    get('empty').hidden = draft.length > 0;
    draft.forEach((item, i) => {
      const row = document.createElement('li');
      row.dataset.kind = typeof item === 'number' ? 'shape' : 'text';
      const label = document.createElement('span');
      label.textContent = caption(item);
      row.append(label);
      function action(symbol: string, title: string, offset: number) {
        const button = document.createElement('button');
        button.textContent = symbol;
        button.setAttribute(
          'aria-label',
          local(
            title + '第 ' + (i + 1) + ' 項',
            title + ' ' + (i + 1),
            i + 1 + '番を' + title,
            i + 1 + '번 ' + title,
          ),
        );
        button.disabled = i + offset < 0 || i + offset >= draft.length;
        button.onclick = () => {
          const [entry] = draft.splice(i, 1);
          if (offset) draft.splice(i + offset, 0, entry);
          render();
        };
        row.append(button);
      }
      action('↑', local('上移', 'Move up', '上へ', '위로'), -1);
      action('↓', local('下移', 'Move down', '下へ', '아래로'), 1);
      action('×', local('移除', 'Remove', '削除', '삭제'), 0);
      rows.append(row);
    });
  }
  function append(items: Item[]) {
    if (draft.length + items.length > limit) {
      error.textContent = limitMessage;
      return;
    }
    draft.push(...items);
    render();
    rows.scrollTop = rows.scrollHeight;
  }
  function addText() {
    try {
      append(parseRequests(request.value, limit - draft.length));
      request.value = '';
      return true;
    } catch (e) {
      error.textContent = (e as Error).message;
      return false;
    }
  }
  get('add').onclick = () => {
    if (addText()) request.focus();
  };
  request.onkeydown = (e) => {
    if (!e.shiftKey && submitKey(e)) {
      e.preventDefault();
      addText();
    }
  };
  names.forEach((name, index) => {
    const button = document.createElement('button');
    const dots = pattern(index, () => 0.5)
      .map(
        (id) =>
          `<circle cx="${id % columns}" cy="${Math.floor(id / columns)}" r=".45"/>`,
      )
      .join('');
    button.innerHTML = `<svg aria-hidden="true" viewBox="-1 -1 32 20" fill="currentColor">${dots}</svg>`;
    button.append(name);
    button.onclick = () => append([index]);
    get('motifs').append(button);
  });
  get('schedule').onclick = () => {
    draft = list.items.slice();
    request.value = '';
    render();
    get('stopList').hidden = !list.active;
    editor.showModal();
  };
  get('cancel').onclick = () => editor.close();
  get('stopList').onclick = () => {
    editor.close();
    commit([], true);
  };
  function apply(now: boolean) {
    if (request.value.trim() && !addText()) return;
    if (!draft.length) {
      error.textContent = local(
        '先加入文字或選一個圖案',
        'Add text or a picture first',
        '文字か絵を追加してください',
        '글자나 그림을 먼저 추가하세요',
      );
      return;
    }
    editor.close();
    commit(draft, now);
  }
  get('playNow').onclick = () => apply(true);
  get('playLater').onclick = () => apply(false);
}
