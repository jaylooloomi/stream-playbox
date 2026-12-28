import { ArrayBufferTarget, Muxer } from 'webm-muxer';
(() => {
  const $ = (id) => document.getElementById(id),
    n = +document.body.dataset.id,
    slug = location.pathname
      .split('/')
      .filter((x) => x.startsWith('paper-'))
      .pop()
      ?.slice(6),
    key = 'papercraft.' + slug + '.v1',
    title = document.title;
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
      $('err').textContent = '本次變更未保存';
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
      btn('下載 JSON', () => download(slug + '.json', JSON.stringify(data))) +
      '<label>匯入 JSON<input type=file id=load accept=".json"></label>'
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
        say('檔案格式錯誤或缺少頁面，已保留原資料');
      }
    };
    return exchange(data);
  }
  function speak(t, lang = 'zh-TW') {
    const a = window.speechSynthesis,
      v = a
        ?.getVoices()
        .find((x) => x.localService && x.lang.startsWith(lang.slice(0, 2)));
    if (!v) return say('無可用本機語音，請閱讀文字');
    a.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.voice = v;
    u.lang = lang;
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
      night = [1, 5, 6, 13, 15].includes(n),
      p = s.p || 0,
      done = s.done || [],
      head = title;
    const choices = (arr, fn, sel) =>
      arr.map((x, i) => btn(x, () => fn(i), sel === i)).join('');
    const pages = (max) =>
      btn('← 上一頁', () => go({ p: p - 1 }), false, !p) +
      ' ' +
      (p + 1) +
      ' / ' +
      max +
      ' ' +
      btn('下一頁 →', () => go({ p: p + 1 }), false, p >= max - 1);
    switch (n) {
      case 1: {
        let who = s.name || '小米',
          animal = s.animal || '月兔',
          fear = s.fear || '怕黑';
        let lines = [
          who + '躺在床上，想起了「' + fear + '」。',
          animal + '推開窗，送來一顆星。',
          who + '，慢慢呼吸。',
          who + '抱著微光回到床邊，晚安。',
        ].map(
          (x, i) =>
            x +
            (s.age >= 6
              ? [
                  '月亮在窗外等候。',
                  '星光像一盞小燈。',
                  '一呼一吸，肩膀放鬆。',
                  '明天又是新的一天。',
                ][i]
              : ''),
        );
        head = '《' + who + '與' + animal + '》';
        icons = [
          '🪟 🛏️ 🌙',
          '🪟 ' + (animal === '月兔' ? '🐇' : '🐻') + ' 🌙',
          '🌙 ' + (s.lit ? '🌟' : '⭐') + ' 🐇',
          '🌙 🛏️ 💤',
        ][p];
        if (p === 2) hot[1] = () => go({ lit: true });
        if (animal === '小熊') icons = icons.replace('🐇', '🐻');
        html =
          field('who', '暱稱', who) +
          field('age', '年齡', s.age || 5, 'number') +
          field('fear', '心情', fear) +
          '<select aria-label="朋友" id="animal"><option>月兔</option><option ' +
          (animal === '小熊' ? 'selected' : '') +
          '>小熊</option></select>' +
          btn('製作', () => {
            let age = +val('age');
            if (!val('who')) return say('請填寫暱稱');
            if (!Number.isInteger(age) || age < 3 || age > 8)
              return say('限 3–8 歲');
            go({
              name: val('who'),
              age,
              fear: val('fear'),
              animal: val('animal'),
              p: 0,
              lit: false,
            });
          }) +
          '<p>本機模板 · ' +
          esc(lines[p]) +
          '</p>' +
          pages(4) +
          btn('朗讀', () => speak(lines[p])) +
          btn('停止', () => window.speechSynthesis?.cancel());
        break;
      }
      case 2:
        icons = ['🌲 🛶 🌳', '🌲 🦊 🍄', '🌊 🐬 ⛵', '🦊 🏡 🌳', '🐬 🗼 🌊'][p];
        head = [
          '森林入口',
          '森林裡的求救聲',
          '海上的朋友',
          '森林 → 狐狸 → 樹屋',
          '搭船 → 海豚 → 燈塔',
        ][p];
        html =
          (p === 0
            ? choices(['走森林', '搭船'], (i) => go({ p: i + 1 }))
            : p < 3
              ? btn(p === 1 ? '幫狐狸' : '追海豚', () =>
                  go({ p: p + 2, done: add(done, p) }),
                )
              : '抵達結局！') +
          btn('回起點', () => go({ p: 0 })) +
          ' 圖鑑 ' +
          done.length +
          '/2';
        break;
      case 3:
        icons = '🏫 🧸 ' + (p ? '✊' : '🌸');
        head = p ? '我有點生氣' : '我有點緊張';
        html =
          choices(
            ['上學緊張', '生氣'],
            (i) => go({ p: i, r: 0, end: false }),
            p,
          ) +
          '<p>' +
          (p ? '握拳後慢慢放鬆' : '跟著花朵慢慢呼吸') +
          ' ' +
          '<span id=rounds>' +
          (s.r || 0) +
          '</span>/3</p>' +
          (s.end || s.r === 3
            ? '我可以找誰陪我？'
            : btn('慢慢呼吸', () => {
                if (temp.busy) return;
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
              }) + btn('略過練習', () => go({ end: true }))) +
          btn('離開', () => go({ end: true, r: 0 }));
        break;
      case 4: {
        const list = s.list || [];
        icons = '🌄 📷 🌲';
        head = s.album || '旅行相簿';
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
          field('album', '相簿名', head) +
          btn('命名', () => go({ album: val('album') })) +
          '<label>加入相片<input type=file accept="image/png,image/jpeg" id=pic></label>' +
          field('caption', '題名') +
          btn('加入', async () => {
            let file = $('pic').files[0];
            if (
              !file ||
              !['image/png', 'image/jpeg'].includes(file.type) ||
              file.size > 5242880
            )
              return say('請選擇 5 MB 以內的 JPEG 或 PNG');
            const rev = temp;
            let id = crypto.randomUUID?.() || Date.now().toString(),
              caption = val('caption') || file.name;
            try {
              (await createImageBitmap(file)).close();
            } catch {
              return say('圖片無法讀取');
            }
            try {
              await store(id, file);
              if (rev !== temp) {
                await store(id, null);
                return;
              }
            } catch {
              temp[id] = file;
              $('err').textContent = '本次變更未保存';
            }
            if (rev !== temp) return;
            const current = s.list || [];
            go({
              album: val('album'),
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
            btn('移到第一頁', () =>
              go({ list: [x, ...list.filter((y) => y !== x)], p: 0 }),
            ) +
            btn('刪除', async () => {
              if (confirm('刪除這張照片？')) {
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
            if (!file) return say('找不到相片，請重新加入');
            URL.revokeObjectURL(objURL);
            objURL = URL.createObjectURL(file);
            $('stage').insertAdjacentHTML(
              'beforeend',
              '<img class=photo alt="照片" src="' + objURL + '">',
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
        head = (s.name || '阿禾') + ' · ' + (p === 2 ? s.wish : '生日卡');
        html = !p
          ? field('name', '收件人', s.name || '阿禾') +
            field('wish', '祝詞', s.wish || '生日快樂') +
            '<p>預覽 · <span id="recipient">' +
            esc(s.name || '阿禾') +
            '</span> ／ 三根蠟燭</p>' +
            btn('開卡 · 三根蠟燭', () =>
              go({ name: val('name'), wish: val('wish'), p: 1 }),
            )
          : p === 1
            ? '閉上眼睛許個願，再點火光吹熄。 ' +
              done.length +
              '/3 ' +
              btn('拆禮物', () => go({ p: 2 }), false, done.length !== 3)
            : btn('重播', () => go({ p: 1, done: [] }));
        if (p === 1)
          hot = [0, 1, 2].map((i) => () => go({ done: add(done, i) }));
        break;
      case 6:
      case 7: {
        let solar = n === 6,
          names = solar ? ['太陽', '地球', '火星'] : ['apple', 'duck', 'cow'],
          facts = solar
            ? ['恆星，自己發光', '有液態海洋的行星', '紅色星球']
            : ['蘋果', '鴨子', '牛'],
          answers = solar ? (p ? facts : names) : names;
        icons = solar ? '☀️ 🌏 🔴' : '🍎 🦆 🐄';
        head = solar ? '太陽系' : '農場配對';
        hot = names.map((x, i) => () => {
          go({ p: i, read: add(s.read, i) });
          if (!solar) {
            if (
              i === 0 &&
              !matchMedia('(prefers-reduced-motion:reduce)').matches
            )
              $('stage').children[1].animate(
                [{ translate: '0 -60px' }, { translate: '0 0' }],
                500,
              );
            if (!s.mute) speak(x, 'en');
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
            ? '來源 · NASA Solar System Exploration'
            : btn('聽音', () =>
                s.mute ? say('目前靜音') : speak(names[p], 'en'),
              ) +
              btn(s.mute ? '取消靜音' : '靜音', () => go({ mute: !s.mute }))) +
          '<h3>' +
          (solar
            ? p
              ? names[p] + '的特色？'
              : '哪個是恆星？'
            : '找出 ' + facts[p]) +
          ' · ' +
          done.length +
          '/3</h3>' +
          choices(solar ? answers : icons.split(' '), (i) =>
            i === p
              ? go({ done: add(done, p), p: (p + 1) % 3 })
              : say(solar ? '再試試，行星繞著恆星轉。' : '再試一次'),
          );
        if (done.length === 3)
          html +=
            '<p>完成！ ' +
            names.map((x, i) => x + ' · ' + facts[i]).join(' ｜ ') +
            '</p>';
        break;
      }
      case 8: {
        let years = ['1887', '1891', '1893'],
          facts = [
            '劉銘傳時期鐵路開工',
            '基隆 → 臺北通車',
            '基隆 → 臺北 → 新竹',
          ];
        head = years[p] + ' · ' + facts[p];
        icons = ['⚒️ 🛤️ ⛰️', '⚓ 🚂 🏠', '🏠 🚂 🏯'][p];
        html =
          choices(years, (i) => go({ p: i, compare: false }), p) +
          btn('上一幕', () => go({ p: p - 1 }), false, !p) +
          btn('首末比較', () => go({ compare: !s.compare })) +
          (s.compare
            ? '<p>1887 ' + facts[0] + ' ｜ 1893 ' + facts[2] + '</p>'
            : '') +
          '<p>史料出處 · 國家文化記憶庫，清代臺灣鐵路</p><input aria-label="年份" type=range id=year min=0 max=2 value=' +
          p +
          '>';
        break;
      }
      case 9: {
        let regions = ['日本', '法國', '台灣', '埃及'],
          sites = ['富士山', '巴黎鐵塔', '台北 101', '金字塔'],
          facts = [
            '富士山是日本最高峰',
            '巴黎鐵塔為 1889 年世界博覽會興建',
            '台北 101 有大型風阻尼球',
            '吉薩金字塔群位於尼羅河西岸',
          ];
        icons = '🗺️ ' + ['🗻', '🗼', '🏙️', '🔺'][p] + ' 🧳';
        hot[1] = () => go({ done: add(done, p), info: true });
        head = '旅行護照 · ' + done.length + '/4';
        html =
          choices(
            regions,
            (i) => go({ p: i, done: add(done, i), info: false }),
            p,
          ) +
          '<p>' +
          btn(sites[p] + ' 的特色？', hot[1]) +
          (s.info ? facts[p] : '') +
          '</p>' +
          done.map((i) => sites[i]).join(' · ');
        break;
      }
      case 10: {
        let a = s.a || [0, 0, 0],
          left = a.length * 2 - a.reduce((x, y) => x + y, 0);
        head = '分水果 · 桌上還有 ' + left + ' 顆';
        icons = '🧺 🍎 🍽️';
        html =
          choices(
            ['六顆分三盤', '八顆分四盤'],
            (i) =>
              i && !done.includes(3)
                ? say('先完成第一題')
                : go({ a: Array(i + 3).fill(0) }),
            a.length - 3,
          ) +
          a
            .map(
              (x, i) =>
                '<div>' +
                btn(
                  '第' + (i + 1) + '盤 ＋',
                  () => go({ a: a.map((y, j) => y + (j === i)) }),
                  false,
                  !left,
                ) +
                btn(
                  '取回',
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
          btn('檢查', () => {
            if (!a.every((x) => x === 2)) return say('尚未平均，再調整一下');
            go({ done: add(done, a.length) });
            say(a.length * 2 + ' ÷ ' + a.length + ' = 2');
          }) +
          ' 過關 ' +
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
          ? '收成 · ' + done.length + ' 棵樹'
          : p
            ? '雪山木屋'
            : '雨天咖啡廳';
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
              ['雨天咖啡廳', '雪山木屋'],
              (i) => {
                go({ p: i });
                if (temp.sound) noise();
              },
              p,
            ) +
            btn(temp.sound ? '靜音' : '開聲音', () => {
              if (temp.sound) {
                temp.sound.stop();
                temp.sound = null;
                render();
              } else noise();
            }) +
            '<label>音量 <input type=range id=vol value="' +
            (s.vol ?? 30) +
            '"></label>';
        html +=
          '<h2 id=time></h2>' +
          (s.until
            ? btn('暫停', () =>
                go({ left: Math.max(1, s.until - Date.now()), until: 0 }),
              )
            : s.left
              ? btn('繼續', () => go({ until: Date.now() + s.left, left: 0 }))
              : btn(farm ? '播種 25 分鐘' : '開始 1 分鐘', () =>
                  start(farm ? 1500 : 60),
                ) + (farm ? btn('測試 10 秒', () => start(10)) : '')) +
          (s.until || s.left
            ? btn('取消', () => go({ until: 0, left: 0 }))
            : '') +
          (s.end ? (farm ? '樹長大了！' : '休息一下吧！') : '');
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
            ['小屋', '樹', '燈塔', '移動'],
            (i) => go({ p: i, from: null }),
            p,
          ) +
          btn(
            '撤銷',
            () => go({ grid: s.prev, prev: null, from: null }),
            false,
            !s.prev,
          ) +
          btn('清空', () => go({ grid: {}, prev: grid, from: null })) +
          '<div class=grid>' +
          cells
            .map((k) =>
              btn(
                k + ' ' + (grid[k] || '·'),
                () => {
                  if (p === 3 && !s.from)
                    return grid[k] ? go({ from: k }) : say('先點選物件');
                  if (grid[k]) return say('格位已使用');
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
        const objects = ['羽毛', '鑰匙', '星星'];
        icons = ['📚', '🪔', '🪟']
          .map((x, i) => (done.includes(i) ? ['🪶', '🔑', '⭐'][i] : x))
          .join(' ');
        hot = objects.map((_, i) => () => go({ done: add(done, i) }));
        head = s.open
          ? '通關！你找到了祕密藏書'
          : '圖書館 · ' + done.length + '/3';
        html =
          objects
            .map((x, i) => (done.includes(i) ? '✓ ' : '○ ') + x)
            .join('　') +
          btn('提示 ' + (s.hints || 0), () => {
            go({ hints: (s.hints || 0) + 1 });
            say(
              ['書背', '燈下', '窗邊'][
                objects.findIndex((_, i) => !done.includes(i))
              ] || '打開寶箱！',
            );
          }) +
          btn('開寶箱', () => go({ open: true }), false, done.length < 3);
        break;
      }
      case 14: {
        let food = s.food ?? 50,
          mood = s.mood ?? 50;
        icons = (p ? '🟦' : '🧺') + ' 🐈 ⚽';
        head = '飽足 ' + food + ' ／ 心情 ' + mood;
        html =
          btn(
            '餵食',
            () => go({ food: Math.min(100, food + 20) }),
            false,
            food === 100,
          ) +
          btn(
            '玩球',
            () => {
              go({ food: food - 10, mood: Math.min(100, mood + 15) });
              if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
                $('stage').children[2].animate(
                  [
                    { translate: '0' },
                    { translate: '20vw' },
                    { translate: '0' },
                  ],
                  900,
                );
            },
            false,
            food < 10,
          ) +
          choices(['藤編貓窩', '藍色貓窩'], (i) => go({ p: i }), p);
        break;
      }
      case 16:
        icons = ['🌸 💞 🌸', '💐 💍 🕊️', '🌷 🏛️ 🌷'][p];
        head = (s.couple || '安與樂') + ' · ' + ['相遇', '求婚', '婚宴'][p];
        html =
          field('couple', '新人', s.couple || '安與樂') +
          field('date', '日期', s.date || '2030-05-20', 'date') +
          field('hall', '場地', s.hall || '星光廳') +
          btn('製作喜帖', () => {
            if (!val('couple') || !val('date') || !val('hall'))
              return say('請填妥婚宴資訊');
            go({
              couple: val('couple'),
              date: val('date'),
              hall: val('hall'),
              p: 0,
            });
          }) +
          '<p>' +
          esc((s.date || '2030-05-20') + ' · ' + (s.hall || '星光廳')) +
          '</p>' +
          pages(3);
        if (p === 2)
          html +=
            '<hr>' +
            field('guest', '姓名') +
            '<select id=rsvp aria-label="回覆"><option>出席</option><option>婉拒</option></select>' +
            field('seats', '人數', 2, 'number') +
            btn('預覽回覆', () => reply(false)) +
            btn('下載回覆', () => reply(true));
        function reply(send) {
          let count = val('rsvp') === '婉拒' ? 0 : +val('seats');
          if (!val('guest')) return say('請填姓名');
          if (
            val('rsvp') === '出席' &&
            (!Number.isInteger(count) || count < 1 || count > 6)
          )
            return say('限 1–6 人');
          let t = [
            head,
            s.date || '2030-05-20',
            s.hall || '星光廳',
            val('guest'),
            val('rsvp'),
            count + ' 席',
          ].join(' · ');
          say(t + '，尚未送出，請自行轉交');
          if (send) download('reply.txt', t, 'text/plain');
        }
        break;
      case 17: {
        let days = s.days || [['京都站', '清水寺'], ['嵐山']];
        icons = '🚂 ⛩️ 🎋';
        head = '京都兩日 · 示意路線，非導航';
        html =
          days
            .map(
              (day, i) =>
                '<h3>第 ' +
                (i + 1) +
                ' 天</h3>' +
                day
                  .map(
                    (x, j) =>
                      esc(x) +
                      btn('移至第 ' + (2 - i) + ' 天', () => {
                        if (days[1 - i].includes(x)) return say('同日重複');
                        days[i].splice(j, 1);
                        days[1 - i].unshift(x);
                        go({ days });
                      }),
                  )
                  .join(' → ') +
                field('spot' + i, '景點', '嵐山') +
                btn('加入', () => {
                  let v = val('spot' + i);
                  if (!v || day.includes(v)) return say('空白或同日重複');
                  day.push(v);
                  go({ days });
                }),
            )
            .join('') + btn('列印行程', () => print());
        break;
      }
      case 18: {
        let steps = ['種植', '採收', '烘焙', '沖煮'];
        icons = ['🌱 🌳 🌱', '🧺 🍒 🌿', '🔥 ⚙️ 🫘', '🫘 ☕ 🫖'][p];
        head = '晨光咖啡 · ' + (p + 1) + '/4 ' + steps[p];
        html =
          choices(steps, (i) => go({ p: i, product: false }), p) +
          '<p>' +
          [
            '將種子種在樹蔭下。',
            '採下成熟的紅色咖啡果。',
            '在烘豆機中慢慢烘出堅果香。',
            '注入熱水，等香氣散開。',
          ][p] +
          '</p>' +
          (p === 3
            ? btn('查看商品', () => go({ product: true })) +
              (s.product
                ? ' 晨光豆 200 g · NT$350（示範）' +
                  btn('關閉', () => {
                    go({ product: false });
                    document.querySelector('article button:last-child').focus();
                  })
                : '')
            : '滑動舞台或選擇章節');
        break;
      }
      case 19: {
        let lines = s.lines || ['日出', '飛翔', '晚霞'];
        icons = '🌄 🕊️ 🌇';
        html =
          '<div class=row><canvas id=film width=720 height=1280></canvas><div id=output></div></div><textarea id=lines aria-label="三行文案">' +
          esc(lines.join('\n')) +
          '</textarea>' +
          btn('製作分鏡', () => {
            let l = val('lines')
              .split('\n')
              .map((x) => x.trim());
            if (l.length !== 3 || l.some((x) => !x || x.length > 16))
              return say('請輸入三行，每行 1–16 字');
            go({ lines: l });
          }) +
          '<p>' +
          lines.map(esc).join(' → ') +
          ' · 每幕 3 秒</p><input id=seek aria-label="秒數" type=range min=0 max=9 step=.1 value=0><span id=clock></span><br>' +
          btn('預覽', () => film(lines, false)) +
          btn('暫停', () => (temp.paused = true)) +
          btn('匯出影片', () => film(lines, true)) +
          btn('下載三張 PNG', () => {
            for (let i = 0; i < 3; i++) {
              draw(lines, i * 3);
              $('film').toBlob((b) => download(i + '.png', b, 'image/png'));
            }
          });
        queueMicrotask(() => {
          draw(lines, 0);
          $('seek').oninput = () => {
            temp.paused = true;
            draw(lines, +val('seek'));
          };
          if (!window.MediaRecorder)
            say('瀏覽器缺少 MediaRecorder，可下載三張 PNG');
        });
        break;
      }
      case 20: {
        let book = s.book || makeBook('小米和兔子去森林找星星'),
          x = book.pages[p];
        icons = x.icons.join(' ');
        head = book.cover;
        html =
          field('prompt', '提示', book.prompt) +
          btn('建立草稿', () => {
            if (val('prompt')) go({ book: makeBook(val('prompt')), p: 0 });
          }) +
          ' 本機模板<textarea id=text aria-label="頁文">' +
          esc(x.text) +
          '</textarea>' +
          btn('儲存頁文', () => {
            x.text = val('text');
            go({ book });
          }) +
          btn('移到第一頁', () => {
            x.text = val('text');
            book.pages.splice(p, 1);
            book.pages.unshift(x);
            go({ book, p: 0 });
          }) +
          pages(3) +
          '<p>' +
          esc(x.text) +
          '</p>' +
          io(
            book,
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
            (book) => go({ book, p: 0 }),
          );
        break;
      }
    }
    $('stage').className = 'stage' + (n === 15 && !p ? ' rain' : '');
    $('stage').style.setProperty('--sky', night ? '#24305b' : '#82cfca');
    $('stage').innerHTML =
      landscape(night) +
      icons
        .split(' ')
        .map((x, i) => {
          let style =
            'style="--x:' + [20, 50, 80][i] + '%;--y:' + [22, 12, 24][i] + '%"';
          return hot[i]
            ? btn(x, hot[i], false, false, style).replace(
                'class=""',
                'class="prop"',
              )
            : '<span class=prop ' + style + '>' + esc(x) + '</span>';
        })
        .join('');
    $('panel').innerHTML = '<h2>' + esc(head) + '</h2>' + html;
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
  function landscape(dark) {
    const svg =
      '<svg viewBox="0 0 900 300" preserveAspectRatio="none" aria-hidden="true">';
    const repeat = (count, fn) =>
      Array.from({ length: count }, (_, i) => fn(i)).join('');
    const stars = repeat(
      46,
      (i) =>
        `<path fill="#ffedb0" transform="translate(${(i * 197) % 891} ${(i * i * 23) % 182}) scale(${0.4 + (i % 4) * 0.22})" d="M0-7L2-1 6 0 2 1 0 7-2 1-6 0-2-1Z"/>`,
    );
    const bunting =
      '<g><path stroke="#825333" fill="none" stroke-width="4" d="M0 0Q450 160 900 0"/>' +
      repeat(
        15,
        (i) =>
          `<path fill="${['#df7353', '#ffca64', '#5fa295'][i % 3]}" transform="translate(${30 + 60 * i} ${80 - 80 * ((i - 7) / 7.5) ** 2}) rotate(${16 - i * 2.3})" d="M-22 0H22L0 41Z"/>`,
      ) +
      '</g>';
    const counter =
      '<g><path fill="#ca8966" d="M0 212H900V300H0Z"/><path stroke="#f3bd85" stroke-width="6" d="M0 215H900M0 246H900M0 286H900"/></g>';
    if (n === 6)
      return (
        svg +
        '<rect width="900" height="300" fill="#17284c"/>' +
        stars +
        '<g fill="none" stroke="#fff5ce" opacity=".45">' +
        repeat(
          4,
          (i) =>
            `<ellipse cx="167" cy="164" rx="${140 + i * 169}" ry="${56 + i * 29}"/>`,
        ) +
        '</g></svg>'
      );
    if (n === 13)
      return (
        svg +
        '<rect width="900" height="300" fill="#482f35"/>' +
        repeat(
          3,
          (j) =>
            '<g>' +
            repeat(
              35,
              (i) =>
                `<rect x="${26 * i}" y="${j * 75 + 13 + ((i * j) % 12)}" width="23" height="62" rx="3" fill="${['#b46344', '#8c9459', '#ce9452', '#467675', '#80516a'][((i * i) % 7) % 5]}"/><path stroke="#eec087" stroke-width="4" d="M${26 * i} ${j * 75 + 36}h23"/>`,
            ) +
            `<path stroke="#673c28" stroke-width="11" d="M0 ${j * 75 + 76}H900"/></g>`,
        ) +
        counter +
        '</svg>'
      );
    if ([1, 5, 10, 14, 15, 18].includes(n)) {
      const blue = n === 1 || n === 15;
      return (
        svg +
        `<rect width="900" height="300" fill="${blue ? '#454769' : '#ecd4a5'}"/>` +
        repeat(
          30,
          (i) =>
            `<path stroke="#fff" opacity=".07" stroke-width="13" d="M${i * 30} 0v230"/>`,
        ) +
        '<g><rect x="255" y="14" width="390" height="197" rx="28" fill="' +
        (blue ? '#1d2f56' : '#8ccdc7') +
        '" stroke="#ffdb9b" stroke-width="10"/>' +
        (blue ? stars : '') +
        '<path d="M259 153L331 85 414 141 510 76 640 165V207H259Z" fill="#597791"/><path d="M260 164Q370 108 473 157T640 142V208H260Z" fill="#335569"/><path stroke="#ffdb9b" stroke-width="8" d="M450 14V206M255 94H645"/></g>' +
        '<g fill="#b55748"><path d="M198 0H350Q343 88 264 130L314 213H169Z"/><path d="M702 0H550Q557 88 636 130L586 213H731Z"/></g>' +
        counter +
        ([5, 10].includes(n) ? bunting : '') +
        '</svg>'
      );
    }
    if (n === 12 || (n === 2 && [2, 4].includes(s.p)))
      return (
        svg +
        '<circle cx="685" cy="82" r="52" fill="#ffefad"/>' +
        repeat(
          4,
          (j) =>
            `<g fill="${['#82cfce', '#3898a4', '#216780', '#12435f'][j]}"><path d="M0 ${140 + j * 44}q50 -30 100 0${'t100 0'.repeat(8)}V300H0Z"/></g>`,
        ) +
        '</svg>'
      );
    return `<svg viewBox="0 0 900 300" preserveAspectRatio="none" aria-hidden="true">
${[3, 16].includes(n) ? bunting : ''}<circle cx="693" cy="78" r="48" fill="#fff2b3"/>
<path fill="#fff9e2" d="M55 69q18-30 45-18q25-48 70 0q29-10 45 18ZM380 90q13-25 37-15q27-45 61 0q24-9 35 15Z"/>
<g fill="${dark ? '#505580' : '#639a95'}"><path d="M0 218L160 86 287 193 398 121 536 224 768 90 900 186V300H0Z"/></g>
<g fill="${dark ? '#39395e' : '#36736b'}"><path d="M0 151Q133 232 310 190T650 200Q779 219 900 143V300H0Z"/></g>
<g fill="${dark ? '#736793' : '#aec777'}"><path d="M0 220Q155 170 440 240T900 199V300H0Z"/></g>
<g fill="${dark ? '#292c4a' : '#275452'}"><path d="M0 245Q190 313 524 261T900 247V300H0Z"/></g></svg>`;
  }
  function makeBook(prompt) {
    let hero = prompt.includes('兔') ? '🐇' : '🧒',
      place = prompt.includes('森林') ? '🌲' : '🏠',
      goal = prompt.includes('星') ? '⭐' : '🎁';
    return {
      version: 1,
      prompt,
      cover: prompt,
      pages: [
        prompt,
        '穿過小路，發現閃閃的光。',
        '找到了！帶著驚喜一起回家。',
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
      say('無聲模式，仍可計時');
    }
  }
  function draw(lines, t) {
    let canvas = $('film'),
      ctx = canvas.getContext('2d'),
      i = Math.min(2, Math.floor(t / 3));
    ctx.resetTransform();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = ['#f4bc89', '#81cdde', '#bc7f99'][i];
    ctx.fillRect(0, 0, 720, 1280);
    ctx.fillStyle = '#fff1bd';
    ctx.beginPath();
    ctx.arc(470, 620 - 250 * Math.sin(t * 0.35), 130, 0, 7);
    ctx.fill();
    ctx.shadowColor = '#23334166';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 15;
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = ['#587889', '#245864', '#153d46'][j];
      ctx.beginPath();
      ctx.moveTo(0, 1280);
      for (let k = 0; k < 6; k++)
        ctx.lineTo(
          k * 150,
          710 + 100 * j + Math.sin(k * 3 + j + t * 0.3) * 120,
        );
      ctx.lineTo(720, 1280);
      ctx.fill();
    }
    ctx.fillStyle = 'white';
    ctx.beginPath();
    let y = 420 + Math.sin(t * 6) * 55;
    ctx.moveTo(t * 60, y);
    ctx.lineTo(t * 60 + 90, 480);
    ctx.lineTo(t * 60 + 180, y);
    ctx.lineTo(t * 60 + 90, 509);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = 'bold 70px sans-serif';
    ctx.fillText(lines[i], 360, 1050, 650);
    $('clock').textContent = t.toFixed(1) + ' / 9 秒 · ' + lines[i];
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
          say('編碼中 ' + (i + 1) + ' / ' + 9 * fps);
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
      say('匯出完成');
    }
    if (exporting) {
      if (!window.MediaRecorder) return say('無法錄製，可下載三張 PNG');
      if (window.VideoEncoder && window.VideoFrame) {
        lock(true);
        try {
          const blob = await encodeFilm(lines);
          draw(lines, 9);
          finish(blob);
          return;
        } catch {
          lock(false);
          say('這台裝置改用即時錄影，請保持分頁在前景。');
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
          say('錄製失敗，請改用 PNG');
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
        return say('無法錄製，可下載三張 PNG');
      }
    }
    function lock(v) {
      document
        .querySelectorAll('button,input,textarea')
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
    const k = e.target.dataset.a;
    if (k !== undefined) actions[k]();
  });
  $('clear').onclick = () => {
    if (!confirm('清除此遊戲的本機資料？')) return;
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
