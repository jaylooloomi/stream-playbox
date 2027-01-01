import { PaperSound } from './paper-sound.js';
import { scene, paperControls, prepareSpreads } from './stage.js';
import { ArrayBufferTarget, Muxer } from 'webm-muxer';
import { languagePicker, locale, localeTag } from '../i18n/tr.ts';
import { localize, tr } from './lang.js';
// Built-in sample text. Saves hold the Chinese original; only the screen is translated.
const SPOTS = ['京都站', '清水寺', '嵐山'];
const DRAFT = [
  '小米和兔子去森林找星星',
  '穿過小路，發現閃閃的光。',
  '找到了！帶著驚喜一起回家。',
];
const shown = (text, samples) => (samples.includes(text) ? tr(text) : text);
const kept = (text, samples) => samples.find((x) => tr(x) === text) ?? text;
(() => {
  const $ = (id) => document.getElementById(id),
    n = +document.body.dataset.id,
    slug = location.pathname
      .split('/')
      .filter((x) => x.startsWith('paper-'))
      .pop()
      ?.slice(6),
    key = 'papercraft.' + slug + '.v1';
  if (!new URLSearchParams(location.search).has('play')) {
    const manifest=document.createElement('link');
    manifest.rel='manifest';
    manifest.href=import.meta.env.BASE_URL+'paper/manifest.webmanifest';
    document.head.append(manifest);
    const volume=document.querySelector('main');
    volume.hidden=true;
    import('./reader.js').then(({read}) => read(n)).finally(()=>{volume.hidden=false});
    return;
  }
  localize();
  const title = document.title;
  prepareSpreads(n);
  const stage = $('stage');
  const back = document.querySelector('header a');
  back.hash = 'paper-' + Math.ceil(n / 5);
  back.textContent = tr('← 紙雕劇場');
  const art =
    import.meta.env.BASE_URL + 'paper/art/' + Math.ceil(n / 4) + '.webp';
  document.body.style.setProperty('--scene', 'url("' + art + '")');
  document.body.style.setProperty(
    '--position',
    ((n - 1) % 2) * 100 + '% ' + (Math.floor((n - 1) / 2) % 2) * 100 + '%',
  );
  const view = document.createElement('button');
  back.after(view);
  function illustrate(on) {
    stage.classList.toggle('illustrated', on);
    view.textContent = on ? tr('立體紙雕') : tr('劇場插畫');
  }
  view.onclick = () => illustrate(!stage.classList.contains('illustrated'));
  const paper = new PaperSound({ volume: 0.36 });
  const audioButton = document.createElement('button');
  audioButton.type = 'button';
  audioButton.textContent = tr('紙聲 · 關');
  audioButton.setAttribute('aria-pressed', 'false');
  document
    .querySelector('header')
    .insertBefore(audioButton, document.querySelector('header small'));
  audioButton.after(languagePicker());
  let audible = false;
  audioButton.onclick = () => {
    try {
      paper.unlock();
      audible = !audible;
      paper.setMuted(!audible);
      if (audible) paper.flap({ size: 0.6 });
      audioButton.textContent = audible ? tr('紙聲 · 開') : tr('紙聲 · 關');
      audioButton.setAttribute('aria-pressed', String(audible));
    } catch {
      audioButton.textContent = tr('無聲模式');
      audioButton.disabled = true;
    }
  };
  let s = {},
    actions = [],
    timers = [],
    temp = {},
    objURL,
    db;
  try {
    s = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  const esc = (x) =>
    String(x)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;');
  function save() {
    // A failed photo write must not leave a dangling persistent reference.
    if (n === 4 && s.list?.some((x) => temp[x.id])) return;
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      $('err').textContent = tr('本次變更未保存');
    }
  }
  function say(x) {
    $('msg').textContent = x;
  }
  const field = (id, label, v = '', type = 'text') =>
    '<label>' +
    label +
    '<input id="' +
    id +
    '" type="' +
    type +
    '" value="' +
    esc(v) +
    '"></label>';
  const val = (id) => $(id).value.trim();
  // A field the player left alone keeps its Chinese sample in the save and is listed
  // in `defaults`, so it follows the language. Anything typed is shown as typed.
  const own = (k, sample) =>
    s[k] && !s.defaults?.includes(k) ? s[k] : tr(sample);
  function mine(k, sample, id = k) {
    const untouched = val(id) === tr(sample);
    markDefault(k, untouched);
    return untouched ? sample : val(id);
  }
  function markDefault(k, on) {
    const others = (s.defaults || []).filter((x) => x !== k);
    s.defaults = on ? [...others, k] : others;
  }
  function btn(label, fn, active = false, off = false, style = '') {
    return (
      '<button ' +
      (off ? 'disabled ' : '') +
      'class="' +
      (active ? 'on' : '') +
      '" data-a="' +
      (actions.push(fn) - 1) +
      '" ' +
      style +
      '>' +
      esc(label) +
      '</button>'
    );
  }
  function go(patch) {
    if (audible && document.hasFocus())
      paper.flap({
        size: patch.p == null ? 0.32 : 0.7,
        up: (patch.p ?? 0) >= (s.p ?? 0),
      });
    Object.assign(s, patch);
    save();
    render();
  }
  function download(name, data, type = 'application/json') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  function exchange(data) {
    return (
      btn(tr('下載 JSON'), () => download(slug + '.json', JSON.stringify(data))) +
      '<label>' +
      tr('匯入 JSON') +
      '<input type=file id=load accept=".json"></label>'
    );
  }
  let importer;
  function io(data, valid, apply) {
    importer = async (file) => {
      try {
        const x = JSON.parse(await file.text());
        if (!valid(x)) throw Error();
        apply(x);
      } catch {
        say(tr('檔案格式錯誤或缺少頁面，已保留原資料'));
      }
    };
    return exchange(data);
  }
  // Some browsers only start loading their voices when first asked.
  window.speechSynthesis?.getVoices();
  function speak(t, lang = localeTag) {
    const a = window.speechSynthesis,
      tag = (x) => x.lang.replace('_', '-').toLowerCase(),
      local = a?.getVoices().filter((x) => x.localService) || [],
      // The exact region first, then any voice of the same language.
      v =
        local.find((x) => tag(x) === lang.toLowerCase()) ||
        local.find((x) => tag(x).split('-')[0] === lang.slice(0, 2));
    if (!v) return say(tr('無可用本機語音，請閱讀文字'));
    a.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.voice = v;
    u.lang = v.lang;
    a.speak(u);
  }
  const add = (arr, x) => [...new Set([...(arr || []), x])];
  function render() {
    temp.token = null;
    timers.forEach(clearInterval);
    timers = [];
    actions = [];
    window.speechSynthesis?.cancel();
    const focus = document.activeElement?.closest('button')?.textContent;
    let html = '',
      icons = '',
      hot = [],
      p = s.p || 0,
      done = s.done || [],
      head = title;
    const choices = (arr, fn, sel) =>
      arr.map((x, i) => btn(x, () => fn(i), sel === i)).join('');
    const pages = (max) =>
      btn(tr('← 上一頁'), () => go({ p: p - 1 }), false, !p) +
      ' ' +
      (p + 1) +
      ' / ' +
      max +
      ' ' +
      btn(tr('下一頁 →'), () => go({ p: p + 1 }), false, p >= max - 1);
    switch (n) {
      case 1: {
        let who = own('name', '小米'),
          animal = s.animal || '月兔',
          friend = tr(animal),
          fear = own('fear', '怕黑');
        let lines = [
          tr`${who}躺在床上，想起了「${fear}」。`,
          tr`${friend}推開窗，送來一顆星。`,
          tr`${who}，慢慢呼吸。`,
          tr`${who}抱著微光回到床邊，晚安。`,
        ].map(
          (x, i) =>
            x +
            (s.age >= 6
              ? (['en', 'ko'].includes(locale) ? ' ' : '') +
                [
                  tr('月亮在窗外等候。'),
                  tr('星光像一盞小燈。'),
                  tr('一呼一吸，肩膀放鬆。'),
                  tr('明天又是新的一天。'),
                ][i]
              : ''),
        );
        head = tr`《${who}與${friend}》`;
        icons = [
          '🪟 🛏️ 🌙',
          '🪟 ' + (animal === '月兔' ? '🐇' : '🐻') + ' 🌙',
          '🌙 ' + (s.lit ? '🌟' : '⭐') + ' 🐇',
          '🌙 🛏️ 💤',
        ][p];
        if (p === 2) hot[1] = () => go({ lit: true });
        if (p === 0) icons = (animal === '小熊' ? '🐻' : '🐇') + ' 🛏️ 🌙';
        if (animal === '小熊') icons = icons.replace('🐇', '🐻');
        const customize =
          field('who', tr('暱稱'), who) +
          field('age', tr('年齡'), s.age || 5, 'number') +
          field('fear', tr('心情'), fear) +
          '<select aria-label="' +
          tr('朋友') +
          '" id="animal">' +
          ['月兔', '小熊']
            .map(
              (x) =>
                '<option value="' +
                x +
                '" ' +
                (animal === x ? 'selected' : '') +
                '>' +
                tr(x) +
                '</option>',
            )
            .join('') +
          '</select>' +
          btn(tr('製作'), () => {
            let age = +val('age');
            if (!val('who')) return say(tr('請填寫暱稱'));
            if (!Number.isInteger(age) || age < 3 || age > 8)
              return say(tr('限 3–8 歲'));
            go({
              name: mine('name', '小米', 'who'),
              age,
              fear: mine('fear', '怕黑'),
              animal: val('animal'),
              p: 0,
              lit: false,
            });
          });
        html =
          '<p>' +
          esc(lines[p]) +
          '</p>' +
          '<div>' +
          pages(4) +
          btn(tr('朗讀'), () => speak(lines[p])) +
          btn(tr('停止'), () => window.speechSynthesis?.cancel()) +
          '</div><details ' +
          (p === 0 || !s.name ? 'open' : '') +
          '><summary>' +
          tr('自訂故事 · 本機模板') +
          '</summary>' +
          customize +
          '</details>';
        break;
      }
      case 2:
        icons = ['🌲 🛶 🌳', '🌲 🦊 🍄', '🌊 🐬 ⛵', '🦊 🏡 🌳', '🐬 🗼 🌊'][p];
        head = [
          tr('森林入口'),
          tr('森林裡的求救聲'),
          tr('海上的朋友'),
          tr('森林 → 狐狸 → 樹屋'),
          tr('搭船 → 海豚 → 燈塔'),
        ][p];
        html =
          (p === 0
            ? choices([tr('走森林'), tr('搭船')], (i) => go({ p: i + 1 }))
            : p < 3
              ? btn(p === 1 ? tr('幫狐狸') : tr('追海豚'), () =>
                  go({ p: p + 2, done: add(done, p) }),
                )
              : tr('抵達結局！')) +
          btn(tr('回起點'), () => go({ p: 0 })) +
          ' ' +
          tr('圖鑑') +
          ' ' +
          done.length +
          '/2';
        break;
      case 3:
        icons = '🏫 🧸 ' + (p ? '✊' : '🌸');
        head = p ? tr('我有點生氣') : tr('我有點緊張');
        html =
          choices(
            [tr('上學緊張'), tr('生氣')],
            (i) => go({ p: i, r: 0, end: false }),
            p,
          ) +
          '<p>' +
          (p ? tr('握拳後慢慢放鬆') : tr('跟著花朵慢慢呼吸')) +
          ' ' +
          '<span id=rounds>' +
          (s.r || 0) +
          '</span>/3</p>' +
          (s.end || s.r === 3
            ? tr('我可以找誰陪我？') + ' '
            : btn(tr('慢慢呼吸'), () => {
                if (temp.busy) return;
                illustrate(false);
                temp.busy = true;
                const start = performance.now() - (s.r || 0) * 4000;
                $('stage').lastElementChild.style.animation =
                  'bloom 4s ' + (3 - (s.r || 0));
                // Use one clock for all three rounds, even after a delayed callback.
                timers.push(
                  setInterval(() => {
                    const rounds = Math.floor(
                      (performance.now() - start) / 4000,
                    );
                    if (rounds >= 3) return go({ r: 3 });
                    if (rounds > (s.r || 0)) {
                      s.r = rounds;
                      save();
                      $('rounds').textContent = rounds;
                    }
                  }, 100),
                );
              }) + btn(tr('略過練習'), () => go({ end: true }))) +
          btn(tr('離開'), () => go({ end: true, r: 0 }));
        break;
      case 4: {
        const list = s.list || [];
        icons = '🌄 📷 🌲';
        head = own('album', '旅行相簿');
        async function store(id, file) {
          if (!db) throw Error();
          await new Promise((ok, no) => {
            let t = db.transaction('pics', 'readwrite'),
              st = t.objectStore('pics');
            if (file) st.put(file, id);
            else st.delete(id);
            t.oncomplete = ok;
            t.onabort = no;
          });
        }
        html =
          field('album', tr('相簿名'), head) +
          btn(tr('命名'), () => go({ album: mine('album', '旅行相簿') })) +
          '<label>' +
          tr('加入相片') +
          '<input type=file accept="image/png,image/jpeg" id=pic></label>' +
          field('caption', tr('題名')) +
          btn(tr('加入'), async () => {
            let file = $('pic').files[0];
            if (
              !file ||
              !['image/png', 'image/jpeg'].includes(file.type) ||
              file.size > 5242880
            )
              return say(tr('請選擇 5 MB 以內的 JPEG 或 PNG'));
            const rev = temp;
            let id = crypto.randomUUID?.() || Date.now().toString(),
              caption = val('caption') || file.name;
            try {
              (await createImageBitmap(file)).close();
            } catch {
              return say(tr('圖片無法讀取'));
            }
            try {
              await store(id, file);
              if (rev !== temp) {
                await store(id, null);
                return;
              }
            } catch {
              temp[id] = file;
              $('err').textContent = tr('本次變更未保存');
            }
            if (rev !== temp) return;
            const current = s.list || [];
            go({
              album: mine('album', '旅行相簿'),
              list: [...current, { id, caption }],
              p: current.length,
            });
          });
        if (list.length) {
          let x = list[p];
          html +=
            '<h3>' +
            esc(x.caption) +
            '</h3>' +
            pages(list.length) +
            btn(tr('移到第一頁'), () =>
              go({ list: [x, ...list.filter((y) => y !== x)], p: 0 }),
            ) +
            btn(tr('刪除'), async () => {
              if (confirm(tr('刪除這張照片？'))) {
                try {
                  await store(x.id);
                } catch {}
                delete temp[x.id];
                go({ list: list.filter((y) => y !== x), p: 0 });
              }
            }) +
            '<p>' +
            choices(
              list.map((y) => y.caption),
              (i) => go({ p: i }),
              p,
            ) +
            '</p>';
          const show = (file) => {
            if (s.list?.[s.p]?.id !== x.id) return;
            if (!file) return say(tr('找不到相片，請重新加入'));
            URL.revokeObjectURL(objURL);
            objURL = URL.createObjectURL(file);
            $('stage').insertAdjacentHTML(
              'beforeend',
              '<img class=photo alt="' +
                tr('照片') +
                '" src="' +
                objURL +
                '">',
            );
          };
          if (temp[x.id]) queueMicrotask(() => show(temp[x.id]));
          else if (db)
            db.transaction('pics').objectStore('pics').get(x.id).onsuccess = (
              e,
            ) => show(e.target.result);
        }
        break;
      }
      case 5:
        icons =
          p === 0
            ? '🎈 🎂 🎁'
            : p === 2
              ? '🎈 🎉 🎀'
              : [0, 1, 2]
                  .map((i) => (done.includes(i) ? '🕯️' : '🔥'))
                  .join(' ');
        head =
          own('name', '阿禾') +
          ' · ' +
          (p === 2 ? s.wish && own('wish', '生日快樂') : tr('生日卡'));
        html = !p
          ? field('name', tr('收件人'), own('name', '阿禾')) +
            field('wish', tr('祝詞'), own('wish', '生日快樂')) +
            '<p>' +
            tr('預覽') +
            ' · <span id="recipient">' +
            esc(own('name', '阿禾')) +
            '</span> ／ ' +
            tr('三根蠟燭') +
            '</p>' +
            btn(tr('開卡 · 三根蠟燭'), () =>
              go({
                name: mine('name', '阿禾'),
                wish: mine('wish', '生日快樂'),
                p: 1,
              }),
            )
          : p === 1
            ? tr('閉上眼睛許個願，再點火光吹熄。') +
              ' ' +
              done.length +
              '/3 ' +
              btn(tr('拆禮物'), () => go({ p: 2 }), false, done.length !== 3)
            : btn(tr('重播'), () => go({ p: 1, done: [] }));
        if (p === 1)
          hot = [0, 1, 2].map((i) => () => go({ done: add(done, i) }));
        break;
      case 6:
      case 7: {
        let solar = n === 6,
          names = solar ? [tr('太陽'), tr('地球'), tr('火星')] : ['apple', 'duck', 'cow'],
          facts = solar
            ? [
                tr('恆星，自己發光'),
                tr('有液態海洋的行星'),
                tr('紅色星球'),
              ]
            // English players would only see the same word twice, so they get a clue.
              : locale === 'en'
                ? ['a crunchy fruit', 'a bird that quacks', 'an animal that moos']
                : [tr('蘋果'), tr('鴨子'), tr('牛')],
          answers = solar ? (p ? facts : names) : names;
        icons = solar ? '☀️ 🌏 🔴' : '🍎 🦆 🐄';
        head = solar ? tr('太陽系') : tr('農場配對');
        hot = names.map((x, i) => () => {
          go({ p: i, read: add(s.read, i) });
          if (!solar) {
            if (
              i === 0 &&
              !matchMedia('(prefers-reduced-motion:reduce)').matches
            )
              $('stage').children[1].animate(
                [{ translate: '-50% -60px' }, { translate: '-50% 0' }],
                500,
              );
            if (!s.mute) speak(x, 'en-US');
          }
        });
        html =
          choices(names, (i) => hot[i](), p) +
          '<p>' +
          names[p] +
          ' ／ ' +
          facts[p] +
          '</p>' +
          (solar
            ? tr('來源 · NASA Solar System Exploration')
            : btn(tr('聽音'), () =>
                s.mute ? say(tr('目前靜音')) : speak(names[p], 'en-US'),
              ) +
              btn(s.mute ? tr('取消靜音') : tr('靜音'), () => go({ mute: !s.mute }))) +
          '<h3>' +
          (solar
            ? p
              ? tr`${names[p]}的特色？`
              : tr('哪個是恆星？')
            : tr`找出 ${locale === 'en' ? names[p] : facts[p]}`) +
          ' · ' +
          done.length +
          '/3</h3>' +
          choices(solar ? answers : icons.split(' '), (i) =>
            i === p
              ? go({ done: add(done, p), p: (p + 1) % 3 })
              : say(solar ? tr('再試試，行星繞著恆星轉。') : tr('再試一次')),
          );
        if (done.length === 3)
          html +=
            '<p>' +
            tr('完成！') +
            ' ' +
            names.map((x, i) => x + ' · ' + facts[i]).join(' ｜ ') +
            '</p>';
        break;
      }
      case 8: {
        let years = ['1887', '1891', '1893'],
          facts = [
            tr('劉銘傳時期鐵路開工'),
            tr('基隆 → 臺北通車'),
            tr('基隆 → 臺北 → 新竹'),
          ];
        head = years[p] + ' · ' + facts[p];
        icons = ['⚒️ 🛤️ ⛰️', '⚓ 🚂 🏠', '🏠 🚂 🏯'][p];
        html =
          choices(years, (i) => go({ p: i, compare: false }), p) +
          btn(tr('上一幕'), () => go({ p: p - 1 }), false, !p) +
          btn(tr('首末比較'), () => go({ compare: !s.compare })) +
          (s.compare
            ? '<p>1887 ' + facts[0] + ' ｜ 1893 ' + facts[2] + '</p>'
            : '') +
          '<p>' +
          tr('史料出處 · 國家文化記憶庫，清代臺灣鐵路') +
          '</p><input aria-label="' +
          tr('年份') +
          '" type=range id=year min=0 max=2 value=' +
          p +
          '>';
        break;
      }
      case 9: {
        let regions = [tr('日本'), tr('法國'), tr('台灣'), tr('埃及')],
          sites = [tr('富士山'), tr('巴黎鐵塔'), tr('台北 101'), tr('金字塔')],
          facts = [
            tr('富士山是日本最高峰'),
            tr('巴黎鐵塔為 1889 年世界博覽會興建'),
            tr('台北 101 有大型風阻尼球'),
            tr('吉薩金字塔群位於尼羅河西岸'),
          ];
        icons = '🗺️ ' + ['🗻', '🗼', '🏙️', '🔺'][p] + ' 🧳';
        hot[1] = () => go({ done: add(done, p), info: true });
        head = tr`旅行護照 · ${done.length}/4`;
        html =
          choices(
            regions,
            (i) => go({ p: i, done: add(done, i), info: false }),
            p,
          ) +
          '<p>' +
          btn(tr`${sites[p]} 的特色？`, hot[1]) +
          (s.info ? ' ' + facts[p] : '') +
          '</p>' +
          done.map((i) => sites[i]).join(' · ');
        break;
      }
      case 10: {
        let a = s.a || [0, 0, 0],
          left = a.length * 2 - a.reduce((x, y) => x + y, 0);
        head = tr`分水果 · 桌上還有 ${left} 顆`;
        icons = '🧺 🍎 🍽️';
        html =
          choices(
            [tr('六顆分三盤'), tr('八顆分四盤')],
            (i) =>
              i && !done.includes(3)
                ? say(tr('先完成第一題'))
                : go({ a: Array(i + 3).fill(0) }),
            a.length - 3,
          ) +
          a
            .map(
              (x, i) =>
                '<div>' +
                btn(
                  tr`第${i + 1}盤 ＋`,
                  () => go({ a: a.map((y, j) => y + (j === i)) }),
                  false,
                  !left,
                ) +
                btn(
                  tr('取回'),
                  () => go({ a: a.map((y, j) => y - (j === i)) }),
                  false,
                  !x,
                ) +
                ' ' +
                x +
                ' ' +
                '🍎'.repeat(x) +
                '</div>',
            )
            .join('') +
          btn(tr('檢查'), () => {
            if (!a.every((x) => x === 2)) return say(tr('尚未平均，再調整一下'));
            go({ done: add(done, a.length) });
            say(a.length * 2 + ' ÷ ' + a.length + ' = 2');
          }) +
          ' ' +
          tr('過關') +
          ' ' +
          done.length +
          '/2';
        break;
      }
      case 11:
      case 15: {
        let farm = n === 11;
        icons = farm
          ? '🏡 ' + (done.length ? '🌳' : '🌱') + ' 🌻'
          : p
            ? '🌲 🏔️ 🏡'
            : '🌧️ ☕ 🪟';
        head = farm
          ? tr`收成 · ${done.length} 棵樹`
          : p
            ? tr('雪山木屋')
            : tr('雨天咖啡廳');
        const start = (sec) =>
          go({
            until: Date.now() + sec * 1000,
            left: 0,
            id: Date.now(),
            end: false,
          });
        const tick = () => {
          let ms = s.until ? s.until - Date.now() : s.left || 0;
          if (s.until && ms <= 0)
            return go({ until: 0, end: true, done: add(done, s.id) });
          let sec = Math.ceil(ms / 1000);
          $('time').textContent = [Math.floor(sec / 60), sec % 60]
            .map((x) => String(x).padStart(2, '0'))
            .join(':');
        };
        timers.push(setInterval(tick, 150));
        queueMicrotask(tick);
        if (!farm)
          html =
            choices(
              [tr('雨天咖啡廳'), tr('雪山木屋')],
              (i) => {
                go({ p: i });
                if (temp.sound) noise();
              },
              p,
            ) +
            btn(temp.sound ? tr('靜音') : tr('開聲音'), () => {
              if (temp.sound) {
                temp.sound.stop();
                temp.sound = null;
                render();
              } else noise();
            }) +
            '<label>' +
            tr('音量') +
            ' <input type=range id=vol value="' +
            (s.vol ?? 30) +
            '"></label>';
        html +=
          '<h2 id=time></h2>' +
          (s.until
            ? btn(tr('暫停'), () =>
                go({ left: Math.max(1, s.until - Date.now()), until: 0 }),
              )
            : s.left
              ? btn(tr('繼續'), () => go({ until: Date.now() + s.left, left: 0 }))
              : btn(farm ? tr('播種 25 分鐘') : tr('開始 1 分鐘'), () =>
                  start(farm ? 1500 : 60),
                ) + (farm ? btn(tr('測試 10 秒'), () => start(10)) : '')) +
          (s.until || s.left
            ? btn(tr('取消'), () => go({ until: 0, left: 0 }))
            : '') +
          (s.end ? (farm ? tr('樹長大了！') : tr('休息一下吧！')) : '');
        break;
      }
      case 12: {
        let grid = s.grid || {},
          cells = Array.from(
            { length: 16 },
            (_, i) => 'ABCD'[Math.floor(i / 4)] + ((i % 4) + 1),
          ),
          types = ['🏠', '🌳', '🗼'];
        icons = '🌊 🏝️ 🌊';
        html =
          choices(
            [tr('小屋'), tr('樹'), tr('燈塔'), tr('移動')],
            (i) => go({ p: i, from: null }),
            p,
          ) +
          btn(
            tr('撤銷'),
            () => go({ grid: s.prev, prev: null, from: null }),
            false,
            !s.prev,
          ) +
          btn(tr('清空'), () => go({ grid: {}, prev: grid, from: null })) +
          '<div class=grid>' +
          cells
            .map((k) =>
              btn(
                k + ' ' + (grid[k] || '·'),
                () => {
                  if (p === 3 && !s.from)
                    return grid[k] ? go({ from: k }) : say(tr('先點選物件'));
                  if (grid[k]) return say(tr('格位已使用'));
                  let next = {
                    ...grid,
                    [k]: p === 3 ? grid[s.from] : types[p],
                  };
                  if (p === 3) delete next[s.from];
                  go({ grid: next, prev: grid, from: null });
                },
                k === s.from,
              ),
            )
            .join('') +
          '</div>' +
          io(
            { version: 1, grid },
            (x) =>
              x.version === 1 &&
              x.grid &&
              typeof x.grid === 'object' &&
              !Array.isArray(x.grid) &&
              Object.entries(x.grid).every(
                ([k, v]) => cells.includes(k) && types.includes(v),
              ),
            (x) => go({ grid: x.grid, prev: grid, from: null }),
          );
        break;
      }
      case 13: {
        const objects = [tr('羽毛'), tr('鑰匙'), tr('星星')];
        icons = ['📚', '🪔', '🪟']
          .map((x, i) => (done.includes(i) ? ['🪶', '🔑', '⭐'][i] : x))
          .join(' ');
        hot = objects.map((_, i) => () => go({ done: add(done, i) }));
        head = s.open
          ? tr('通關！你找到了祕密藏書')
          : tr`圖書館 · ${done.length}/3`;
        html =
          objects
            .map((x, i) => (done.includes(i) ? '✓ ' : '○ ') + x)
            .join('　') +
          btn(tr`提示 ${s.hints || 0}`, () => {
            go({ hints: (s.hints || 0) + 1 });
            say(
              [tr('書背'), tr('燈下'), tr('窗邊')][
                objects.findIndex((_, i) => !done.includes(i))
              ] || tr('打開寶箱！'),
            );
          }) +
          btn(tr('開寶箱'), () => go({ open: true }), false, done.length < 3);
        break;
      }
      case 14: {
        let food = s.food ?? 50,
          mood = s.mood ?? 50;
        icons = (p ? '🟦' : '🧺') + ' 🐈 ⚽';
        head = tr`飽足 ${food} ／ 心情 ${mood}`;
        html =
          btn(
            tr('餵食'),
            () => go({ food: Math.min(100, food + 20) }),
            false,
            food === 100,
          ) +
          btn(
            tr('玩球'),
            () => {
              go({ food: food - 10, mood: Math.min(100, mood + 15) });
              if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
                $('stage').children[2].animate(
                  [
                    { translate: '-50% 0' },
                    { translate: '-50% 0', transform: 'translateX(15vw)' },
                    { translate: '-50% 0' },
                  ],
                  900,
                );
            },
            false,
            food < 10,
          ) +
          choices([tr('藤編貓窩'), tr('藍色貓窩')], (i) => go({ p: i }), p);
        break;
      }
      case 16:
        icons = ['🌸 💞 🌸', '💐 💍 🕊️', '🌷 🏛️ 🌷'][p];
        head = own('couple', '安與樂') + ' · ' + [tr('相遇'), tr('求婚'), tr('婚宴')][p];
        html =
          field('couple', tr('新人'), own('couple', '安與樂')) +
          field('date', tr('日期'), s.date || '2030-05-20', 'date') +
          field('hall', tr('場地'), own('hall', '星光廳')) +
          btn(tr('製作喜帖'), () => {
            if (!val('couple') || !val('date') || !val('hall'))
              return say(tr('請填妥婚宴資訊'));
            go({
              couple: mine('couple', '安與樂'),
              date: val('date'),
              hall: mine('hall', '星光廳'),
              p: 0,
            });
          }) +
          '<p>' +
          esc((s.date || '2030-05-20') + ' · ' + own('hall', '星光廳')) +
          '</p>' +
          pages(3);
        if (p === 2)
          html +=
            '<hr>' +
            field('guest', tr('姓名')) +
            '<select id=rsvp aria-label="' +
            tr('回覆') +
            '">' +
            ['出席', '婉拒']
              .map((x) => '<option value="' + x + '">' + tr(x) + '</option>')
              .join('') +
            '</select>' +
            field('seats', tr('人數'), 2, 'number') +
            btn(tr('預覽回覆'), () => reply(false)) +
            btn(tr('下載回覆'), () => reply(true));
        function reply(send) {
          let count = val('rsvp') === '婉拒' ? 0 : +val('seats');
          if (!val('guest')) return say(tr('請填姓名'));
          if (
            val('rsvp') === '出席' &&
            (!Number.isInteger(count) || count < 1 || count > 6)
          )
            return say(tr('限 1–6 人'));
          let t = [
            head,
            s.date || '2030-05-20',
            own('hall', '星光廳'),
            val('guest'),
            tr(val('rsvp')),
            tr`${count} 席`,
          ].join(' · ');
          say(tr`${t}，尚未送出，請自行轉交`);
          if (send) download('reply.txt', t, 'text/plain');
        }
        break;
      case 17: {
        let days = s.days || [['京都站', '清水寺'], ['嵐山']];
        icons = '🚂 ⛩️ 🎋';
        head = tr('京都兩日 · 示意路線，非導航');
        html =
          days
            .map(
              (day, i) =>
                '<h3>' +
                tr`第 ${i + 1} 天` +
                '</h3>' +
                day
                  .map(
                    (x, j) =>
                      esc(shown(x, SPOTS)) +
                      btn(tr`移至第 ${2 - i} 天`, () => {
                        if (days[1 - i].includes(x)) return say(tr('同日重複'));
                        days[i].splice(j, 1);
                        days[1 - i].unshift(x);
                        go({ days });
                      }),
                  )
                  .join(' → ') +
                field('spot' + i, tr('景點'), tr('嵐山')) +
                btn(tr('加入'), () => {
                  let v = kept(val('spot' + i), SPOTS);
                  if (!v || day.includes(v)) return say(tr('空白或同日重複'));
                  day.push(v);
                  go({ days });
                }),
            )
            .join('') + btn(tr('列印行程'), () => print());
        break;
      }
      case 18: {
        let steps = [tr('種植'), tr('採收'), tr('烘焙'), tr('沖煮')];
        icons = ['🌱 🌳 🌱', '🧺 🍒 🌿', '🔥 ⚙️ 🫘', '🫘 ☕ 🫖'][p];
        head = tr`晨光咖啡 · ${p + 1}/4 ${steps[p]}`;
        html =
          choices(steps, (i) => go({ p: i, product: false }), p) +
          '<p>' +
          [
            tr('將種子種在樹蔭下。'),
            tr('採下成熟的紅色咖啡果。'),
            tr('在烘豆機中慢慢烘出堅果香。'),
            tr('注入熱水，等香氣散開。'),
          ][p] +
          '</p>' +
          (p === 3
            ? btn(tr('查看商品'), () => go({ product: true })) +
              (s.product
                ? ' ' +
                  tr('晨光豆 200 g · NT$350（示範）') +
                  btn(tr('關閉'), () => {
                    go({ product: false });
                    document.querySelector('article button:last-child').focus();
                  })
                : '')
            : tr('滑動舞台或選擇章節'));
        break;
      }
      case 19: {
        const sample = ['日出', '飛翔', '晚霞'];
        let lines =
          s.lines && !s.defaults?.includes('lines')
            ? s.lines
            : sample.map((x) => tr(x));
        icons = '🌄 🕊️ 🌇';
        html =
          '<div class=row><canvas id=film width=720 height=1280></canvas><div id=output></div></div><textarea id=lines rows=3 aria-label="' +
          tr('三行文案') +
          '">' +
          esc(lines.join('\n')) +
          '</textarea>' +
          btn(tr('製作分鏡'), () => {
            let l = val('lines')
              .split('\n')
              .map((x) => x.trim());
            if (l.length !== 3 || l.some((x) => !x || x.length > 16))
              return say(tr('請輸入三行，每行 1–16 字'));
            const untouched = l.every((x, i) => x === tr(sample[i]));
            markDefault('lines', untouched);
            go({ lines: untouched ? sample : l });
          }) +
          '<p>' +
          lines.map(esc).join(' → ') +
          ' · ' +
          tr('每幕 3 秒') +
          '</p><input id=seek aria-label="' +
          tr('秒數') +
          '" type=range min=0 max=9 step=.1 value=0><span id=clock></span><br>' +
          btn(tr('預覽'), () => film(lines, false)) +
          btn(tr('暫停'), () => (temp.paused = true)) +
          btn(tr('匯出影片'), () => film(lines, true)) +
          btn(tr('下載三張 PNG'), () => {
            for (let i = 0; i < 3; i++) {
              draw(lines, i * 3);
              $('film').toBlob((b) => download(i + '.png', b, 'image/png'));
            }
          });
        queueMicrotask(() => {
          draw(lines, 0);
          const field = document.querySelector('.field');
          if (!field.complete)
            field.onload = () => {
              if (!temp.token && $('film')) draw(lines, 0);
            };
          $('seek').oninput = () => {
            temp.paused = true;
            draw(lines, +val('seek'));
          };
          if (!window.MediaRecorder)
            say(tr('瀏覽器缺少 MediaRecorder，可下載三張 PNG'));
        });
        break;
      }
      case 20: {
        let book = s.book || makeBook(DRAFT[0]),
          x = book.pages[p];
        icons = x.icons.join(' ');
        head = shown(book.cover, DRAFT);
        html =
          field('prompt', tr('提示'), shown(book.prompt, DRAFT)) +
          btn(tr('建立草稿'), () => {
            if (val('prompt')) go({ book: makeBook(kept(val('prompt'), DRAFT)), p: 0 });
          }) +
          ' ' +
          tr('本機模板') +
          '<textarea id=text aria-label="' +
          tr('頁文') +
          '">' +
          esc(shown(x.text, DRAFT)) +
          '</textarea>' +
          btn(tr('儲存頁文'), () => {
            x.text = kept(val('text'), DRAFT);
            go({ book });
          }) +
          btn(tr('移到第一頁'), () => {
            x.text = kept(val('text'), DRAFT);
            book.pages.splice(p, 1);
            book.pages.unshift(x);
            go({ book, p: 0 });
          }) +
          pages(3) +
          '<p>' +
          esc(shown(x.text, DRAFT)) +
          '</p>' +
          io(
            eachText(book, shown),
            (b) =>
              b.version === 1 &&
              typeof b.prompt === 'string' &&
              typeof b.cover === 'string' &&
              Array.isArray(b.pages) &&
              b.pages.length === 3 &&
              new Set(b.pages.map((y) => y.id)).size === 3 &&
              b.pages.every(
                (y) =>
                  Number.isInteger(y.id) &&
                  typeof y.text === 'string' &&
                  Array.isArray(y.icons) &&
                  y.icons.length === 3 &&
                  y.icons.every((z) => typeof z === 'string' && z.length <= 6),
              ),
            (book) => go({ book: eachText(book, kept), p: 0 }),
          );
        break;
      }
    }
    const wasOpen = document.querySelector('details')?.open;
    scene($('stage'), n, p, icons, hot, btn, esc, s);
    // A fresh scene opens illustrated. Progress reveals the working pop-up pieces.
    illustrate(
      [6, 7, 13].includes(n) || (!Object.keys(s).length && !hot.length),
    );
    $('panel').innerHTML = '<h2>' + esc(head) + '</h2>' + html;
    paperControls($('panel'), n);
    if (wasOpen && n === 1) document.querySelector('details').open = true;
    say('');
    temp.busy = false;
    if ($('recipient'))
      $('name').oninput = () => {
        $('recipient').textContent = val('name');
      };
    if ($('load')) $('load').onchange = (e) => importer(e.target.files[0]);
    if ($('year'))
      $('year').onchange = (e) => go({ p: +e.target.value, compare: false });
    if ($('vol'))
      $('vol').oninput = (e) => {
        s.vol = +e.target.value;
        save();
        if (temp.gain) temp.gain.gain.value = s.vol / 500;
      };
    if ($('rsvp'))
      $('rsvp').onchange = () => {
        $('seats').disabled = val('rsvp') === '婉拒';
        $('seats').value = $('seats').disabled ? 0 : 2;
      };
    Array.from(document.querySelectorAll('[data-a]'))
      .find((b) => b.textContent === focus)
      ?.focus({ preventScroll: true });
  }
  const eachText = (book, change) => ({
    ...book,
    prompt: change(book.prompt, DRAFT),
    cover: change(book.cover, DRAFT),
    pages: book.pages.map((x) => ({ ...x, text: change(x.text, DRAFT) })),
  });
  function makeBook(prompt) {
    // The other languages pick the same three pictures from their own words.
    const has = (zh, words) =>
      prompt.includes(zh) || (locale !== 'zh-TW' && words.test(prompt));
    let hero = has('兔', /rabbit|bunn(y|ies)|うさぎ|ウサギ|토끼/i) ? '🐇' : '🧒',
      place = has('森林', /forest|woods|森|もり|숲/i) ? '🌲' : '🏠',
      goal = has('星', /\bstars?\b|ほし|별/i) ? '⭐' : '🎁';
    return {
      version: 1,
      prompt,
      cover: prompt,
      pages: [
        prompt,
        DRAFT[1],
        DRAFT[2],
      ].map((text, id) => ({
        id,
        text,
        icons: [place, hero, ['🌅', '🔎', goal][id]],
      })),
    };
  }
  async function noise() {
    try {
      temp.sound?.stop();
      const a = (temp.audio ??= new AudioContext());
      await a.resume();
      if (a.state !== 'running') throw Error();
      const b = a.createBuffer(1, a.sampleRate * 3, a.sampleRate),
        v = b.getChannelData(0);
      for (let i = 1; i < v.length; i++)
        v[i] = s.p
          ? v[i - 1] * 0.97 + (Math.random() - 0.5) * 0.25
          : Math.random() - 0.5;
      const source = a.createBufferSource();
      source.buffer = b;
      source.loop = true;
      temp.gain = a.createGain();
      temp.gain.gain.value = (s.vol ?? 30) / 500;
      source.connect(temp.gain).connect(a.destination);
      source.start();
      temp.sound = source;
      render();
    } catch {
      temp.sound = null;
      say(tr('無聲模式，仍可計時'));
    }
  }
  function draw(lines, t) {
    let canvas = $('film'),
      ctx = canvas.getContext('2d'),
      i = Math.min(2, Math.floor(t / 3));
    ctx.resetTransform();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const field = document.querySelector('.field');
    const bird = document.querySelector('.slot1 .cut');
    ctx.fillStyle = '#ad7053';
    ctx.fillRect(0, 0, 720, 1280);
    if (field.naturalWidth) {
      const offset = 180 + t * 82;
      ctx.drawImage(field, offset, 0, 455, 810, 0, 0, 720, 1280);
    }
    ctx.fillStyle = ['#ffa64021', '#34678030', '#5c204987'][i];
    ctx.fillRect(0, 0, 720, 1280);
    if (bird.naturalWidth) {
      ctx.save();
      ctx.translate(458 - t * 22, 580 - 112 * Math.sin(t * 0.61));
      ctx.rotate(-0.09 + Math.sin(t * 2) * 0.07);
      ctx.shadowColor = '#3b192d75';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 50;
      ctx.drawImage(bird, -162, -127, 324, 254);
      ctx.restore();
    }
    ctx.fillStyle = '#372021b8';
    ctx.fillRect(0, 936, 720, 169);
    ctx.fillStyle = '#fff2cf';
    ctx.textAlign = 'center';
    ctx.font = 'bold 70px sans-serif';
    ctx.fillText(lines[i], 360, 1050, 650);
    $('clock').textContent = tr`${t.toFixed(1)} / 9 秒 · ${lines[i]}`;
    $('seek').value = t;
  }
  // Assign presentation timestamps explicitly so a slow renderer cannot shorten the film.
  async function encodeFilm(lines) {
    const fps = 12;
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: { codec: 'V_VP8', width: 720, height: 1280, frameRate: fps },
    });
    let failure;
    const encoder = new VideoEncoder({
      output: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
      error: (error) => {
        failure = error;
      },
    });
    try {
      encoder.configure({
        codec: 'vp8',
        width: 720,
        height: 1280,
        bitrate: 1500000,
        framerate: fps,
      });
      for (let i = 0; i < 9 * fps; i++) {
        if (failure) throw failure;
        draw(lines, i / fps);
        const frame = new VideoFrame($('film'), {
          timestamp: Math.round((i * 1000000) / fps),
          duration: Math.round(1000000 / fps),
        });
        try {
          encoder.encode(frame, { keyFrame: i % (3 * fps) === 0 });
        } finally {
          frame.close();
        }
        if (i % 6 === 5) {
          await encoder.flush();
          say(tr`編碼中 ${i + 1} / ${9 * fps}`);
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      await encoder.flush();
      if (failure) throw failure;
      muxer.finalize();
      return new Blob([target.buffer], { type: 'video/webm' });
    } finally {
      if (encoder.state !== 'closed') encoder.close();
    }
  }
  async function film(lines, exporting) {
    let recorder,
      stream,
      chunks = [],
      token = (temp.token = Symbol());
    temp.paused = false;
    function finish(blob) {
      URL.revokeObjectURL(objURL);
      objURL = URL.createObjectURL(blob);
      $('output').innerHTML = '<video controls src="' + objURL + '"></video>';
      download(
        'paper.' + (blob.type.includes('mp4') ? 'mp4' : 'webm'),
        blob,
        blob.type,
      );
      lock(false);
      say(tr('匯出完成'));
    }
    if (exporting) {
      if (!window.MediaRecorder) return say(tr('無法錄製，可下載三張 PNG'));
      if (window.VideoEncoder && window.VideoFrame) {
        lock(true);
        try {
          const blob = await encodeFilm(lines);
          draw(lines, 9);
          finish(blob);
          return;
        } catch {
          lock(false);
          say(tr('這台裝置改用即時錄影，請保持分頁在前景。'));
        }
      }
      try {
        draw(lines, 0);
        stream = $('film').captureStream(15);
        const codec = 'video/webm;codecs=vp8';
        recorder = new MediaRecorder(
          stream,
          MediaRecorder.isTypeSupported(codec) ? { mimeType: codec } : {},
        );
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onerror = () => {
          temp.token = null;
          stream.getTracks().forEach((t) => t.stop());
          lock(false);
          say(tr('錄製失敗，請改用 PNG'));
        };
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          if (temp.token !== token) return;
          let type = recorder.mimeType,
            blob = new Blob(chunks, { type });
          finish(blob);
        };
        recorder.start();
        lock(true);
      } catch {
        stream?.getTracks().forEach((t) => t.stop());
        return say(tr('無法錄製，可下載三張 PNG'));
      }
    }
    function lock(v) {
      document
        .querySelectorAll('button,input,textarea,select')
        .forEach((b) => (b.disabled = v));
    }
    let start,
      lastFrame = -Infinity;
    function frame(now) {
      if (temp.token !== token || (temp.paused && !exporting)) return;
      start ??= now;
      if (now - lastFrame < 60 && now - start < 9000) {
        requestAnimationFrame(frame);
        return;
      }
      lastFrame = now;
      const t = Math.max(0, (now - start) / 1000);
      draw(lines, Math.min(9, t));
      if (t < 9) requestAnimationFrame(frame);
      else if (recorder) setTimeout(() => recorder.stop(), 120);
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener('click', (e) => {
    const k = e.target.closest('button')?.dataset.a;
    if (k !== undefined) actions[k]();
  });
  $('clear').onclick = () => {
    if (!confirm(tr('清除此遊戲的本機資料？'))) return;
    temp.sound?.stop();
    temp.audio?.close();
    URL.revokeObjectURL(objURL);
    $('err').textContent = '';
    temp = {};
    db?.transaction('pics', 'readwrite').objectStore('pics').clear();
    s = {};
    save();
    render();
  };
  if (n === 18) {
    let last = 0,
      start;
    function move(d) {
      if (Date.now() - last < 400) return;
      last = Date.now();
      go({
        p: Math.min(3, Math.max(0, (s.p || 0) + Math.sign(d))),
        product: false,
      });
    }
    $('stage').onwheel = (e) => move(e.deltaY);
    $('stage').ontouchstart = (e) => (start = e.touches[0].clientX);
    $('stage').ontouchend = (e) => {
      let d = start - e.changedTouches[0].clientX;
      if (Math.abs(d) > 25) move(d);
    };
  }
  if (n === 4) {
    try {
      let r = indexedDB.open(key, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('pics');
      r.onsuccess = () => {
        db = r.result;
        render();
      };
      r.onerror = () => render();
    } catch {
      render();
    }
  } else render();
})();
