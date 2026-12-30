import { paperGames } from '../portal/paperCatalog';
import { check, languages, library, fetchManifest, plan, prune, readList, save, savedLanguages } from './offline-store';
import './offline.css';

const base = new URL(import.meta.env.BASE_URL, location.origin).href;
const files = 'paper-files:' + base;
const supported = 'serviceWorker' in navigator && 'caches' in window && window.isSecureContext;
const label = ['繁中', 'English', '日本語', '한국어'];
const copy = {
  'zh-TW': [
    '離線下載','已下載','移除此書的離線檔？閱讀進度會保留。','未完成。請檢查網路與容量，再按下載續傳。','此瀏覽器無法離線儲存。',
    '離線管理','選擇要保留的語音','下載這本','下載全部 20 本','暫停','繼續','取消','已取消。','已移除離線檔。',
    '已下載，可從離線書架開啟。','已更新離線故事。','本書','全部','瀏覽器可用空間','此語言尚未下載。','檢查與修復','更新失敗，保留原有版本。','重新下載會套用新的語言選擇。',
  ],
  en: [
    'Download','Saved','Remove this offline copy? Your progress stays.','Incomplete. Check your connection and storage, then download again to resume.','Offline storage unavailable.',
    'Manage downloads','Audio to keep','Save this book','Save all 20','Pause','Resume','Cancel','Canceled.','Offline copy removed.',
    'Saved to your offline shelf.','Offline story updated.','This book','All books','Browser space available','Audio not downloaded for this language.','Check and repair','Update failed. Previous version kept.','Saving again replaces the audio selection.',
  ],
  ja: [
    'ダウンロード','保存済み','オフライン用データを削除しますか？読書位置は残ります。','未完了です。接続と空き容量を確認して再度ダウンロードすると再開できます。','このブラウザでは保存できません。',
    'ダウンロード管理','保存する音声','この本を保存','全20冊を保存','一時停止','再開','中止','中止しました。','削除しました。',
    'オフライン本棚に保存しました。','保存データを更新しました。','この本','全冊','ブラウザの空き容量','選択した言語の音声は未保存です。','確認と修復','更新できませんでした。前の版を保持しています。','再保存すると選択した言語に置き換わります。',
  ],
  ko: [
    '다운로드','저장됨','오프라인 파일을 삭제할까요? 읽던 위치는 유지됩니다.','미완료 상태입니다. 연결과 공간을 확인한 후 다시 다운로드하면 이어집니다.','오프라인 저장을 지원하지 않습니다.',
    '다운로드 관리','저장할 음성','이 책 저장','20권 모두 저장','일시 정지','계속','취소','취소했습니다.','삭제했습니다.',
    '오프라인 책장에 저장했습니다.','오프라인 버전을 업데이트했습니다.','이 책','전체','브라우저 여유 공간','선택한 언어의 음성이 저장되지 않았습니다.','확인 및 복구','업데이트할 수 없어 기존 버전을 유지했습니다.','다시 저장하면 선택한 언어로 교체됩니다.',
  ],
};

export async function availableOffline(book, locale) {
  if (!supported || !paperGames[book - 1]) return false;
  try {
    const list = await readList(await caches.open(library), base + paperGames[book - 1].route);
    const lang = locale === 'zh-TW' ? 'zh' : locale;
    const voice = list.find(url => url.split('?')[0] === base + 'paper/night/' + lang + '/' + book + '.bin');
    if (!voice) return false;
    const response = await caches.match(voice, {cacheName: files});
    if (!response?.ok) return false;
    const hash = new URL(voice).searchParams.get('paperRev');
    if (!hash) return (await response.blob()).size > 0;
    return !!await check(response, {hash});
  } catch {
    return false;
  }
}

const mb = n => (n / 1e6).toFixed(1) + ' MB';
const active = new Map();
const lock = (run, signal) => navigator.locks ? navigator.locks.request(files, {signal}, run) : run();

export function bindOffline({ book, button, locale, notice, signal }) {
  const t = copy[locale];
  const lang = locale === 'zh-TW' ? 'zh' : locale;
  const url = location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
  const title = button.querySelector('span');
  if (!supported) {
    notice.textContent = t[4];
    button.disabled = true;
    title.textContent = t[0];
    return;
  }

  const panel = document.createElement('details');
  panel.id = 'offlineOptions';
  panel.innerHTML = `<summary>${t[5]}</summary>
    <fieldset><legend>${t[6]}</legend>
      ${languages.map((id,i) => `<label><input type="checkbox" value="${id}" checked>${label[i]}</label>`).join('')}
    </fieldset>
    <small>${t[22]}</small><p id="offlineSize"></p>
    <div class="downloadActions">
      <button id="saveSelected">${t[7]}</button>
      <button id="saveAll">${t[8]}</button>
    </div>
    <div class="transferActions" hidden>
      <progress max="100"></progress>
      <button id="pauseDownload">${t[9]}</button>
      <button id="cancelDownload">${t[11]}</button>
    </div>`;
  notice.after(panel);
  const find = selector => panel.querySelector(selector);
  const inputs = [...panel.querySelectorAll('input')];
  const selected = () => inputs.filter(input => input.checked).map(input => input.value);
  const all = paperGames.map((_, i) => i + 1);
  let catalog, saved = [], sizesRun = 0;

  async function sizes() {
    const id = ++sizesRun;
    const langs = selected();
    find('#saveSelected').textContent = saved.length && langs.join() === saved.join() ? t[20] : t[7];
    for (const action of panel.querySelectorAll('.downloadActions button')) {
      action.disabled = !langs.length || !navigator.onLine;
    }
    if (!panel.open || !navigator.onLine || !langs.length) {
      find('#offlineSize').textContent = '';
      return;
    }
    try {
      catalog ??= await fetchManifest(base, signal);
      const sum = books => {
        const unique = new Map(books.flatMap(n => plan(base, catalog, n, langs)).map(file => [file.key, file.size]));
        return mb([...unique.values()].reduce((a, b) => a + b, 0));
      };
      const space = await navigator.storage?.estimate?.();
      if (id !== sizesRun) return;
      find('#offlineSize').textContent = t[16] + ' ' + sum([book]) + ' · ' + t[17] + ' ' + sum(all) +
        (space?.quota ? '\n' + t[18] + ' ' + mb(space.quota - space.usage) : '');
    } catch {
      if (id === sizesRun) find('#offlineSize').textContent = t[3];
    }
  }
  panel.ontoggle = panel.onchange = sizes;

  function paint(work) {
    if (signal.aborted) return;
    const progress = Math.floor(100 * work?.bytes / (work?.total || 1));
    const state = work ? 'busy' : saved.length ? 'ready' : 'idle';
    button.dataset.state = state;
    button.disabled = !!work;
    title.textContent = work ? progress + '%' : t[Number(!!saved.length)];
    find('fieldset').disabled = !!work;
    find('.downloadActions').hidden = !!work;
    find('.transferActions').hidden = !work;
    if (work) {
      find('progress').value = progress;
      find('#pauseDownload').textContent = work.resume ? t[10] : t[9];
      if (!work.automatic && work.total) notice.textContent = mb(work.bytes) + ' / ' + mb(work.total);
    }
  }

  async function refresh(restore = true) {
    if (signal.aborted) return;
    const work = active.get(url);
    if (work) {
      work.render = () => paint(work);
      work.render();
      return;
    }
    const index = await caches.open(library);
    saved = savedLanguages(await readList(index, url), book);
    if (active.has(url) || signal.aborted) return;
    if (restore) for (const input of inputs) input.checked = !saved.length || saved.includes(input.value);
    if (saved.length && !saved.includes(lang)) notice.textContent = t[19];
    paint(null);
    sizes();
  }
  const update = async (books, langs, automatic = false) => {
    if (active.has(url)) return;
    const remove = !books.length;
    const work = { bytes: 0, transferred: 0, controller: new AbortController(), automatic };
    work.render = () => paint(work);
    for (const n of remove ? [book] : books) active.set(base + paperGames[n - 1].route, work);
    if (!automatic) notice.textContent = '';
    work.render();
    let message;
    try {
      await lock(async () => {
        work.acquired = true;
        const index = await caches.open(library);
        const cache = await caches.open(files);
        if (remove) {
          await index.delete(url);
          message = 13;
        } else {
          if (automatic && !(await index.match(url))) return;
          await navigator.serviceWorker.register(base + 'paper-sw.js');
          await navigator.serviceWorker.ready;
          catalog = await fetchManifest(base, work.controller.signal);
          await save({ base, index, cache, manifest: catalog, books, langs, work });
          message = automatic ? work.transferred ? 15 : null : 14;
        }
        await prune(base, index, cache);
      }, work.controller.signal);
    } catch {
      message = work.controller.signal.aborted ? 12 : saved.length ? 21 : 3;
      if (message === 12 && work.acquired && !work.interrupted) {
        await lock(async () => prune(base, await caches.open(library), await caches.open(files))).catch(() => {});
      }
    } finally {
      for (const [key, current] of active) if (current === work) active.delete(key);
      window.dispatchEvent(new CustomEvent('paper-download', { detail: { url, message } }));
    }
  };
  function error() {
    notice.textContent = t[4];
    button.disabled = true;
  }
  // A paused task must never keep the exclusive writer lock when its
  // controls are unmounted by a playlist transition. Retain verified files.
  signal.addEventListener('abort', () => queueMicrotask(() => {
    if (location.href.split(/[?#]/)[0].replace(/index\.html$/, '') === url) return;
    const work = active.get(url);
    if (work?.resume && !work.committing) {
      work.interrupted = true;
      work.controller.abort();
      work.release();
    }
  }), { once:true });
  window.addEventListener('paper-download', e => {
    if (e.detail.url === url && e.detail.message != null) notice.textContent = t[e.detail.message];
    refresh(![3, 21].includes(e.detail.message)).catch(error);
  }, { signal });
  find('#saveSelected').onclick = () => update([book], selected());
  find('#saveAll').onclick = () => update(all, selected());
  find('#pauseDownload').onclick = () => {
    const work = active.get(url);
    if (!work || work.committing) return;
    if (work.resume) {
      work.release();
      work.resume = null;
    } else work.resume = new Promise(resolve => { work.release = resolve; });
    work.render();
  };
  find('#cancelDownload').onclick = () => {
    const work = active.get(url);
    if (!work || work.committing) return;
    work.controller.abort();
    work.release?.();
  };
  button.disabled = true;
  button.onclick = () => {
    if (saved.length) {
      if (confirm(t[2])) update([], []);
    } else update([book], languages);
  };
  async function verify() {
    await refresh();
    if (!signal.aborted && saved.length && navigator.onLine) update([book], saved, true);
  }
  window.addEventListener('pageshow', event => { if (event.persisted) verify().catch(error); }, { signal });
  window.addEventListener('online', () => verify().catch(error), { signal });
  window.addEventListener('offline', sizes, { signal });
  verify().catch(error);
}
