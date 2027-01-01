import { locale } from '../i18n/tr';
import { loadEdition } from './edition';

const url = new URL(location.href);
if (url.searchParams.has('play')) {
  import('./legacy.js');
} else {
  const manifest = document.createElement('link');
  manifest.rel = 'manifest';
  manifest.href = import.meta.env.BASE_URL + 'paper/manifest.webmanifest';
  document.head.append(manifest);
  const volume = document.querySelector('main');
  volume.hidden = true;
  const [loading, failed, retry, back] = {
    'zh-TW': ['正在翻開故事書…','故事載入較久，請檢查連線。','重新載入','回童話館'],
    en: ['Opening your story…','Taking longer than expected. Check your connection.','Reload','Library'],
    ja: ['絵本を開いています…','読み込みに時間がかかっています。接続をご確認ください。','再読み込み','本棚'],
    ko: ['동화책을 펼치고 있어요…','로딩이 지연되고 있어요. 연결을 확인해 주세요.','다시 시도','서재'],
  }[locale];
  const panel = document.createElement('div');
  panel.id = 'book-loading';
  panel.innerHTML = `<img width="80" height="80" alt="" src="${import.meta.env.BASE_URL}paper/mark.svg">
    <p role="status">${loading}</p><div hidden><button>${retry}</button>
    <a href="${import.meta.env.BASE_URL}paper-tales/">${back}</a></div>`;
  document.body.append(panel);
  panel.querySelector('button').onclick = () => location.reload();
  function offerRetry() {
    panel.querySelector('p').textContent = failed;
    panel.querySelector('div').hidden = false;
  }
  const timer = setTimeout(offerRetry, 8000);
  const n = Number(document.body.dataset.id);
  Promise.all([import('./reader.js'), loadEdition(n)]).then(([reader, edition]) => {
    reader.read(n, edition);
    panel.remove();
    volume.hidden = false;
    if (url.searchParams.has('bookRetry')) {
      const clean = new URL(location.href);
      clean.searchParams.delete('bookRetry');
      history.replaceState(history.state, '', clean);
    }
  }, error => {
    // Failed module imports are cached per document. Retry once with the
    // same language, fragment and tab-local draft, then offer manual recovery.
    if (navigator.onLine && !url.searchParams.has('bookRetry')) {
      url.searchParams.set('bookRetry', '1');
      location.replace(url);
      return;
    }
    throw error;
  }).catch(error => {
    console.error('Story startup failed', error);
    offerRetry();
  }).finally(() => clearTimeout(timer));
}
