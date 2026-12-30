const base = new URL(import.meta.env.BASE_URL, location.origin).href;
const files = 'paper-files:' + base;
const library = 'paper-library-v1';
const messages = {
  'zh-TW': ['離線下載','已下載','移除此書的四語離線檔？閱讀進度會保留。','下載未完成，請檢查連線及儲存空間後重試。','此瀏覽器無法離線儲存。','四語下載完成。離線時可從書架開啟。','已移除離線檔。'],
  en: ['Download','Saved','Remove the offline copy in all four languages? Your progress stays.','Download incomplete. Check your connection and free space, then retry.','Offline storage unavailable.','All four languages saved. Open from the shelf offline.','Offline copy removed.'],
  ja: ['ダウンロード','保存済み','4言語の保存データを削除しますか？読書位置は残ります。','接続と空き容量を確認して再試行してください。','このブラウザでは保存できません。','4言語で保存しました。オフラインでも本棚から開けます。','保存データを削除しました。'],
  ko: ['다운로드','저장됨','네 언어의 오프라인 파일을 삭제할까요? 읽기 기록은 유지됩니다.','연결과 저장 공간을 확인한 후 다시 시도하세요.','오프라인 저장을 지원하지 않습니다.','네 언어 모두 저장했습니다. 오프라인에서도 책장에서 열 수 있어요.','오프라인 파일을 삭제했습니다.'],
};

function audioPaths(book) {
  return ['zh', 'en', 'ja', 'ko'].flatMap(lang => {
    const short = 'paper/voice/' + (lang === 'zh' ? '' : lang + '/');
    return [
      short + book + '.bin', short + book + '.json',
      'paper/night/' + lang + '/' + book + '.bin',
      'paper/night/voyage/' + lang + '.bin',
      'paper/leads/' + lang + '/0.bin',
      'paper/leads/' + lang + '/' + book + '.bin',
    ];
  });
}

// Index entries are committed last. Only delete files that no other saved
// story references, including shared art and older builds' hashed scripts.
async function prune(index, cache) {
  const keep = new Set();
  for (const key of await index.keys()) {
    if (!key.url.startsWith(base)) continue;
    const list = await (await index.match(key)).json();
    list.forEach(url => keep.add(url));
  }
  for (const key of await cache.keys()) {
    if (!keep.has(key.url)) await cache.delete(key);
  }
}

async function save(book, url, index, cache, progress) {
  await navigator.serviceWorker.register(base + 'paper-sw.js');
  await navigator.serviceWorker.ready;
  const manifest = await fetch(base + 'paper-offline.json', { cache: 'reload' });
  if (!manifest.ok) throw Error('Offline index unavailable');
  const paths = await manifest.json();
  const urls = [...new Set([base, url, ...[...paths, ...audioPaths(book)].map(path => base + path)])];
  const present = new Set((await cache.keys()).map(key => key.url));
  const needed = urls.filter(key => key !== base && key !== url && !present.has(key));
  // Bound the number of parallel requests on mobile. addAll is atomic per batch.
  for (let i = 0; i < needed.length; i += 6) {
    await cache.addAll(needed.slice(i, i + 6).map(key => new Request(key, { cache: 'reload' })));
    progress(Math.floor(100 * Math.min(i + 6, needed.length) / (needed.length + 2)));
  }
  // Publish navigation only after all its hashed dependencies exist.
  await cache.addAll([base, url].map(key => new Request(key, { cache: 'reload' })));
  await index.put(url, new Response(JSON.stringify(urls)));
}

const active = new Map();
export function bindOffline({ book, button, locale, notice, signal }) {
  const copy = messages[locale];
  const url = location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
  const supported = 'serviceWorker' in navigator && 'caches' in window && window.isSecureContext;
  const label = button.querySelector('span');
  const paint = (state, text) => {
    button.dataset.state = state;
    button.disabled = state === 'busy' || !supported;
    label.textContent = text;
  };
  async function refresh() {
    const pending = active.get(url);
    if (pending) {
      paint('busy', pending.percent + '%');
      await pending.done;
    }
    const ready = supported && await caches.match(url, { cacheName: library }).catch(() => null);
    if (!signal.aborted) paint(ready ? 'ready' : 'idle', copy[ready ? 1 : 0]);
  }
  button.onclick = async () => {
    const remove = button.dataset.state === 'ready';
    if (remove && !confirm(copy[2])) return;
    const work = { percent: 0 };
    paint('busy', '0%');
    notice.textContent = '';
    async function update() {
      const index = await caches.open(library);
      const cache = await caches.open(files);
      try {
        if (remove) await index.delete(url);
        else await save(book, url, index, cache, percent => {
          work.percent = percent;
          label.textContent = percent + '%';
        });
      } finally {
        await prune(index, cache);
      }
    }
    active.set(url, work);
    work.done = (navigator.locks ? navigator.locks.request(files, update) : update())
      .then(() => { notice.textContent = copy[remove ? 6 : 5]; })
      .catch(() => { notice.textContent = copy[3]; })
      .finally(() => active.delete(url));
    await refresh();
  };
  if (!supported) notice.textContent = copy[4];
  window.addEventListener('pageshow', refresh, { signal });
  refresh();
}
