import {profileKey} from './profiles';
import { books } from './books';
import { translatedBook } from './languages';
import { propURL } from './props';
import './memories.css';

const storageKey = profileKey('paper.memories.v1');
const locales = ['zh-TW','en','ja','ko'];
const strings = {
  title: ['我們的星光手帳','Our starlight journal','星あかりの読書手帳','별빛 독서 일기'],
  hint: ['開啟後，只在這台裝置記下讀完的故事與日期。不記姓名。','Save finished stories and dates on this device only. No names are stored.','読んだ本と日付をこの端末だけに記録します。名前は保存しません。','다 읽은 책과 날짜만 이 기기에 저장해요. 이름은 남기지 않아요.'],
  opt: ['記錄閱讀回憶','Keep a reading journal','読書を記録する','독서 기록 켜기'],
  together: ['共讀模式','Reading together','いっしょに読む','함께 읽기'],
  empty: ['讀完一本故事，這裡就會多一枚紙雕章。','Finish a story to add a paper stamp here.','お話を読み終えると、紙のスタンプが届きます。','책을 다 읽으면 종이 도장이 생겨요.'],
  stamps: ['紙雕紀念章','Paper stamps','紙のスタンプ','종이 도장'],
  calendar: ['閱讀月曆','Reading calendar','読書カレンダー','독서 달력'],
  read: ['閱讀日','Reading days','読んだ日','읽은 날'],
  shared: ['共讀日','Shared days','いっしょに読んだ日','함께 읽은 날'],
  friends: ['常讀的夥伴','Frequent companions','よく会う仲間','자주 만난 친구'],
  favorite: ['我的最愛','My favorite','お気に入り','가장 좋아하는 친구'],
  choose: ['點選夥伴，標記最愛。','Choose a companion to mark as your favorite.','仲間を選んでお気に入りに。','친구를 눌러 가장 좋아하는 친구를 골라요.'],
  card: ['晚安卡','Goodnight card','おやすみカード','잘 자요 카드'],
  wish: ['晚安，願你夢裡也有星光。','Good night. May stars light your dreams.','おやすみ。夢にも星が輝きますように。','잘 자요. 꿈속에도 별빛이 가득하길.'],
  save: ['儲存晚安卡','Save card','カードを保存','카드 저장'],
  clear: ['清除手帳','Clear journal','手帳を消去','일기 지우기'],
  confirm: ['清除手帳、紙雕章與共讀日？書籤和收藏會保留。','Clear the journal, stamps and shared days? Bookmarks and favorite books will stay.','手帳、スタンプ、共読記録を消去しますか？しおりと本のお気に入りは残ります。','일기, 도장, 함께 읽은 날을 지울까요? 책갈피와 찜한 책은 남아요.'],
  failed: ['無法儲存，請檢查瀏覽器設定。','Could not save. Check browser settings.','保存できません。ブラウザの設定をご確認ください。','저장할 수 없어요. 브라우저 설정을 확인해 주세요.'],
  previous: ['上個月','Previous month','前の月','이전 달'],
  next: ['下個月','Next month','次の月','다음 달'],
  earned: ['收到一枚紙雕章','Paper stamp earned','紙のスタンプが届きました','종이 도장을 받았어요'],
};

// Each original unlocks a character and one cutout from the book.
const tokens = [
  ['rabbit','star'], ['fox','map'], ['bear','flower'], ['grandma','camera'],
  ['wind','cake'], ['earth','mars'], ['duck','apple'], ['train','mount'],
  ['child','ticket'], ['cow','basket'], ['rotor','seed'], ['palm','lamp'],
  ['lamp','books'], ['cat','ball'], ['drop','teapot'], ['swan','petal'],
  ['wind','cap'], ['plant','cup'], ['bird','sun'], ['child','quill'],
];
export const names = {
  rabbit: ['月兔','Moon Rabbit','月うさぎ','달토끼'], fox: ['狐狸','Fox','キツネ','여우'],
  bear: ['小熊','Bear','こぐま','아기 곰'], grandma: ['奶奶','Grandma','おばあちゃん','할머니'],
  wind: ['風','Wind','風','바람'], earth: ['地球','Earth','地球','지구'],
  duck: ['小鴨','Duck','アヒル','오리'], train: ['火車','Train','汽車','기차'],
  child: ['孩子','Child','子ども','아이'], cow: ['乳牛','Cow','牛','젖소'],
  rotor: ['風車','Windmill','風車','풍차'], palm: ['棕櫚樹','Palm','ヤシの木','야자수'],
  lamp: ['星燈','Lamp','星の灯り','별 등불'], cat: ['橘子貓','Cat','猫','고양이'],
  drop: ['雨滴','Raindrop','雨粒','빗방울'], swan: ['天鵝','Swan','白鳥','백조'],
  plant: ['小苗','Sprout','若葉','새싹'], bird: ['紙鶴','Crane','折り鶴','종이학'],
};
const pals = { 月兔:'rabbit', 小狐狸:'fox', 小熊:'bear' };
const pad = n => String(n).padStart(2,'0');
export const dayKey = date => [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join('-');
const fresh = () => ({ enabled:false, together:false, favorite:null, days:{} });

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    const clean = fresh();
    if (!data || !data.days) return clean;
    clean.enabled = data.enabled === true;
    clean.together = data.together === true;
    if (Object.hasOwn(names, data.favorite)) clean.favorite = data.favorite;
    for (const [day, entries] of Object.entries(data.days)) {
      if (!/^\d{4}-\d\d-\d\d$/.test(day)) continue;
      for (const [id, entry] of Object.entries(entries || {})) {
        if (String(+id) !== id || !tokens[id-1] || !Object.hasOwn(names,entry?.actor)) continue;
        (clean.days[day] ??= {})[id] = { actor:entry.actor, shared:entry.shared === true };
      }
    }
    return clean;
  } catch { return fresh(); }
}

// Completion is idempotent per local day and title. Replaying a book solo
// never erases an earlier shared reading. No names or custom scripts here.
export function addMemory(data, book, pal, date = new Date()) {
  if (!data.enabled || !tokens[book-1]) return false;
  const today = data.days[dayKey(date)] ??= {};
  const first = !today[book];
  const actor = Object.hasOwn(pals,pal) ? pals[pal] : tokens[book-1][0];
  today[book] = { actor, shared:!!(data.together || today[book]?.shared) };
  return first;
}

export function bindMemories({book, locale, main, signal}) {
  const col = locales.indexOf(locale);
  const t = Object.fromEntries(Object.entries(strings).map(([key,row]) => [key,row[col]]));
  const title = id => col ? translatedBook(locale,id).title : books[id-1][0];
  const el = document.createElement('details');
  el.id = 'memories';
  el.innerHTML = `<summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18l-7-4-7 4z"/><path d="m12 5 1.6 3.4 3.4 1.6-3.4 1.6L12 15l-1.6-3.4L7 10l3.4-1.6Z"/></svg>${t.title}<span></span></summary>
    <p>${t.hint}</p>
    <label><input id="memoryOpt" type="checkbox">${t.opt}</label>
    <label><input id="memoryTogether" type="checkbox">${t.together}</label>
    <div role="status"></div>
    <section hidden>
      <h3>${t.stamps}</h3><div class="album"></div>
      <h3>${t.friends}</h3><p>${t.choose}</p><div class="cast"></div>
      <h3>${t.calendar}</h3>
      <div class="months"><button aria-label="${t.previous}">‹</button><strong></strong><button aria-label="${t.next}">›</button></div>
      <div class="calendar"></div>
      <p class="tally"></p><p class="night"></p>
      <div class="dream"><canvas width="900" height="570" role="img"></canvas></div>
      <a download="goodnight.png">${t.save}</a>
    </section><button id="memoryClear">${t.clear}</button>`;
  main.append(el);
  const get = selector => el.querySelector(selector);
  const opt = get('#memoryOpt'), together = get('#memoryTogether');
  let data = read(), selected, month = new Date(), version = 0;
  const status = get('[role=status]');
  function commit(next) {
    try {
      if (next) localStorage.setItem(storageKey,JSON.stringify(next));
      else localStorage.removeItem(storageKey);
      data = next ?? fresh();
      render();
      return true;
    } catch {
      data = read();
      render();
      status.textContent = t.failed;
      return false;
    }
  }
  opt.onchange = () => commit({ ...read(), enabled:opt.checked });
  together.onchange = () => commit({ ...read(), together:together.checked });
  get('#memoryClear').onclick = () => {
    if (confirm(t.confirm)) {
      selected = null;
      month = new Date();
      commit(null);
    }
  };
  const months = get('.months');
  months.querySelectorAll('button').forEach((button,i) => {
    button.onclick = () => {
      month = new Date(month.getFullYear(),month.getMonth() + (i ? 1 : -1),1);
      renderAlbum();
    };
  });
  function render() {
    version++;
    const days = Object.keys(data.days);
    get('summary span').textContent = days.length ? '✦ ' + days.length : '';
    opt.checked = data.enabled;
    together.checked = data.together;
    together.parentElement.hidden = !data.enabled;
    status.textContent = data.enabled && !days.length ? t.empty : '';
    get('section').hidden = !days.length;
    get('#memoryClear').hidden = !days.length && !data.enabled;
    if (!days.length) {
      get('.album').replaceChildren();
      get('.cast').replaceChildren();
      get('.calendar').replaceChildren();
      get('.night').textContent = '';
      get('a').removeAttribute('href');
      get('canvas').width = 900;
    } else if (el.open) renderAlbum();
  }
  function renderAlbum() {
    const dates = Object.keys(data.days).sort().reverse();
    const stamps = new Map(), visits = new Map();
    for (const date of dates) {
      for (const [id,{actor}] of Object.entries(data.days[date])) {
        if (!stamps.has(id)) stamps.set(id, {date,actor});
        visits.set(actor,(visits.get(actor)||0)+1);
      }
    }
    const album = get('.album'), cast = get('.cast');
    album.replaceChildren();
    cast.replaceChildren();
    for (const [id,{date,actor}] of stamps) {
      const stamp = document.createElement('button');
      stamp.innerHTML = `<i><img alt="" src="${propURL(actor)}"><img alt="" src="${propURL(tokens[id-1][1])}"></i><span></span>`;
      stamp.lastChild.textContent = title(+id);
      stamp.onclick = () => {
        month = new Date(date+'T12:00:00');
        selected = date;
        calendar();
        card(date,id);
      };
      album.append(stamp);
    }
    for (const [actor,count] of [...visits].sort((a,b)=>b[1]-a[1])) {
      const item = document.createElement('button');
      item.setAttribute('aria-pressed',String(data.favorite === actor));
      item.setAttribute('aria-label',t.favorite+' · '+names[actor][col]);
      item.innerHTML = `<img alt="" src="${propURL(actor)}">${names[actor][col]} · ${count}`;
      item.onclick = () => {
        const latest = read();
        latest.favorite = latest.favorite === actor ? null : actor;
        commit(latest);
      };
      cast.append(item);
    }
    calendar();
  }
  function calendar() {
    const y = month.getFullYear(), m = month.getMonth();
    const now = new Date();
    const prefix = dayKey(month).slice(0,7);
    const dates = Object.keys(data.days).filter(d => d.startsWith(prefix)).sort();
    if (!dates.includes(selected)) selected = dates.at(-1);
    months.querySelector('strong').textContent = month.toLocaleDateString(locale,{year:'numeric',month:'long'});
    months.lastElementChild.disabled = prefix >= dayKey(now).slice(0,7);
    const days = get('.calendar');
    days.replaceChildren();
    for(let i=1;i<=7;i++) {
      const head = document.createElement('small');
      head.textContent = new Date(2023,0,i).toLocaleDateString(locale,{weekday:'narrow'});
      days.append(head);
    }
    const last = new Date(y,m+1,0).getDate();
    for (let i=1;i<=last;i++) {
      const date = prefix+'-'+pad(i);
      const stories = data.days[date];
      const cell = document.createElement(stories ? 'button' : 'span');
      if (i===1) cell.style.gridColumnStart = String(new Date(y,m,1).getDay()+1);
      cell.textContent = String(i);
      if (stories) {
        cell.setAttribute('aria-pressed',String(date===selected));
        cell.setAttribute('aria-label',date+' · '+Object.keys(stories).map(id=>title(+id)).join('、'));
        cell.onclick = () => {
          selected = date;
          calendar();
        };
      }
      days.append(cell);
    }
    const shared = dates.filter(d=>Object.values(data.days[d]).some(row=>row.shared));
    get('.tally').textContent = t.read+' '+dates.length+'　'+t.shared+' '+shared.length;
    get('.night').textContent = selected ?
      (shared.includes(selected) ? '♥ '+t.together+' · ' : '')+
      Object.keys(data.days[selected]).map(id=>title(+id)).join(' · ') : '';
    get('.dream').hidden = get('a').hidden = !selected;
    if (selected) card(selected,Object.keys(data.days[selected]).at(-1));
  }
  async function card(date,id) {
    const serial = ++version;
    const actor = data.days[date][id].actor;
    const canvas = get('canvas'), save = get('a');
    save.removeAttribute('href');
    const image = new Image();
    image.src = propURL(actor);
    try { await image.decode(); } catch { /* Keep the printable text on missing art. */ }
    if (signal.aborted || serial !== version) return;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0,0,900,570);
    gradient.addColorStop(0,'#162137');
    gradient.addColorStop(.6,'#204656');
    gradient.addColorStop(1,'#9e674e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,900,570);
    ctx.strokeStyle = '#eac584';
    ctx.lineWidth = 3;
    ctx.strokeRect(19,19,862,532);
    ctx.fillStyle = '#fdd68b';
    ctx.textAlign = 'center';
    for (let i=1;i<28;i++) {
      ctx.font = (i%4===0 ? 26 : 14)+'px serif';
      ctx.fillText('✦', 56+i*149%780, 70+i*53%210);
    }
    if (image.naturalWidth) {
      const h = 208, w = h * image.naturalWidth/image.naturalHeight;
      ctx.drawImage(image,450-w/2,57,w,h);
    }
    for (const [text,size,y] of [[date,28,325],[title(+id),44,405],[t.wish,36,485]]) {
      ctx.fillStyle = y===405 ? '#fff3d6' : '#ffd997';
      ctx.font = 'bold '+size+'px serif';
      ctx.fillText(text,450,y,785);
    }
    canvas.setAttribute('aria-label',t.card+' · '+title(+id)+' · '+t.wish);
    save.href = canvas.toDataURL();
  }

  el.ontoggle = () => { if (el.open) { data = read(); render(); } };
  window.addEventListener('storage', e => {
    if (!e.key || e.key===storageKey) { data=read(); render(); }
  },{signal});
  render();
  return {
    complete(profile) {
      const next = read();
      if (!next.enabled) return;
      const first = addMemory(next,book,profile?.pal);
      selected = dayKey(new Date());
      month = new Date();
      if (commit(next) && first) {
        get('summary span').textContent = '✦ '+t.earned;
      }
    },
  };
}
