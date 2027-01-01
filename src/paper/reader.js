import { bindSheets } from './sheets';
import { gild } from './gilt';
import {bindFamily} from './family';
import { bindMemories } from './memories';
import { bindFork } from './fork';
import { bindQueue, address } from './queue';
import { bindCinema } from './cinema';
import {bindSleep} from './sleep';
import {bindCollection,forgetBook} from './collection';
import {bindOffline,availableOffline} from './offline';
import './reading-tools.css';
import { readerKey, longPage } from './bookmark';
import { original } from './original';
import { printSet } from './scenery';
import { voyage, dedication } from './voyage';
import { bindStudio, studioId, remember, restoredStories, noteLines } from './studio';
import {
  languages,
  currentLanguage,
  labels,
  translateDefaults,
  translatedBook,
  translatedPage,
} from './languages';
import { backdrop, companion } from './storybook';
import { saveLocale } from '../i18n/tr';
import { theatre } from './theatre';
import { narrator } from './narrator';
import { books, storyGroup } from './books';
import './reader.css';
import './starlight.css';

// Text, captions and the action score stay available even without the MP3 bundle.
import { loadEdition } from './edition';
const readingLabels = {
  'zh-TW': ['閱讀本頁', '收起全文', '短篇', '睡前長篇'],
  en: ['Read this page', 'Close text', 'Short story', 'Bedtime story'],
  ja: ['このページを読む', '本文を閉じる', '短いお話', 'おやすみ長編'],
  ko: ['이 페이지 읽기', '본문 닫기', '짧은 동화', '긴 잠자리 동화'],
};
const resumeCustom = {
  'zh-TW': '續讀我的童話',
  en: 'Resume my story',
  ja: '自分のお話の続き',
  ko: '내 이야기 이어 읽기',
};


const foldArrow = `<svg class="fold" aria-hidden="true" viewBox="0 0 18 12">
   <path d="M1 2Q0 0 3 1L9 5V11Z" fill="#ffedb8"/><path d="M17 2Q18 0 15 1L9 5V11Z" fill="#edb968"/>
 </svg>`;

const comet = `<span class="comet" aria-hidden="true"><i></i><i></i><i></i></span>`;

function shoot(button) {
  const trail = button.querySelector('.meteor');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  trail.getAnimations().forEach(animation => animation.cancel());
  trail.animate([
    { transform: 'translate(-66px,20px) scale(.25)', opacity: 0 },
    { transform: 'translate(-16px,-4px)', opacity: 1, offset: .38 },
    { transform: 'translate(24px,-20px)', opacity: 1, offset: .72 },
    { transform: 'translate(58px,-26px) scale(.5)', opacity: 0 },
  ], { duration: 560, easing: 'ease-out' });
}


function bindMenu(select, signal, columns = 1, id = select.id) {
  const toggle = document.getElementById(id + 'Toggle');
  const menu = document.getElementById(id + 'Menu');
  const value = toggle.querySelector('span');
  const options = Array.from(select.options, option => {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    button.setAttribute('role', 'menuitemradio');
    button.value = option.value;
    if (select.id === 'language') button.lang = option.value;
    button.textContent = option.value === 'zh-TW' ? '繁體中文' : option.text;
    button.onclick = () => {
      close();
      toggle.focus({ preventScroll: true });
      if (option.selected) return;
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    };
    menu.append(button);
    return button;
  });
  function sync() {
    if (value) value.textContent = select.selectedOptions[0]?.text ?? '';
    options.forEach((button, i) => button.setAttribute('aria-checked', String(i === select.selectedIndex)));
  }
  function close() {
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }
  function open(index) {
    if (menu.hidden) {
      sync();
      menu.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      if (columns > 1) menu.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    options[index].focus({ preventScroll: true });
    options[index].scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  sync();
  select.addEventListener('change', sync);
  toggle.onclick = () => menu.hidden ? open(select.selectedIndex) : close();
  const wrapper = toggle.parentElement;
  wrapper.addEventListener('keydown', e => {
    const i = options.indexOf(document.activeElement);
    const steps = { ArrowDown: columns, ArrowUp: -columns };
    if (columns > 1) Object.assign(steps, { ArrowLeft: -1, ArrowRight: 1 });
    if (e.key === 'Escape' && !menu.hidden) {
      close();
      toggle.focus({ preventScroll: true });
    } else if (e.key === 'Home') open(0);
    else if (e.key === 'End') open(options.length - 1);
    else if (Object.hasOwn(steps, e.key)) {
      open(i < 0 ? select.selectedIndex : (i + steps[e.key] + options.length) % options.length);
    } else return;
    e.preventDefault();
  });
  for (const type of ['pointerdown', 'focusin']) {
    document.addEventListener(type, e => {
      if (!menu.hidden && !wrapper.contains(e.target)) close();
    }, { signal });
  }
  return sync;
}

export function read(n, edition, locale = currentLanguage(), previous = null) {
  const zh = locale === 'zh-TW';
  const t = labels(locale);
  const copy = readingLabels[locale];
  const night = edition.night[zh ? 'zh' : locale];
  let short = previous?.short ?? new URLSearchParams(location.search).get('short') === '1';
  let startAt = previous?.paragraph ?? 0;

  const book = zh ? null : translatedBook(locale, n);
  document.documentElement.lang = zh ? 'zh-Hant' : locale;
  const events = new AbortController();


  const [title, images, ...story] = books[n - 1];
  const base = import.meta.env.BASE_URL + 'paper/art/';
  const sheet = (i) => base + Math.ceil(i / 4) + '.webp';
  const translations = Object.fromEntries(Object.keys(languages).map(code => {
    const lang = code === 'zh-TW' ? 'zh' : code;
    return [code, original(n, edition.night[lang], lang)];
  }));
  const full = translations[locale];
  const stride = full.length/images.length;
  const key = readerKey(n);
  const $ = (id) => document.getElementById(id);
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  let stories = restoredStories(previous?.stories ? previous : saved);
  if (previous?.fromQueue) {
    saved = {page:0, fullPage:0, profile:null, other:saved.profile ? { ...saved, other:undefined, stories:undefined } : saved.other};
  } else if (previous) saved = previous;
  // Keep the active bookmark at the top level for the shelf and legacy saves.
  // The other slot is a flat snapshot, never a chain of earlier versions.
  let other = saved.other ?? null;
  let fullPage = longPage(previous ? { ...saved, format: short ? 'short' : 'full' } : saved, images.length);
  let page = short && !saved.profile ? Math.floor(fullPage / stride) : fullPage;
  let profile = translateDefaults(saved.profile, t);
  let route = profile ? voyage(edition.leads, locale, profile) : full;
  if (profile) short = false;
  const count = () => short ? story.length : route.length;
  const main = document.querySelector('main');
  document.title = book?.title ?? title;
  main.hidden = false;
  main.className = 'reader';
  main.innerHTML = `
 <div class="reader-head"><nav><a href="../../paper-tales/#paper-${storyGroup(n - 1)}"><svg aria-hidden="true" width="16" height="20" viewBox="0 0 16 20"><path d="M12 2 4 10l8 8" stroke="currentColor" stroke-width="2" fill="none"/></svg>${t.shelf}</a><div class="locale">
 <button id="languageToggle" type="button" aria-label="${t.language} · ${languages[locale]}" aria-expanded="false" aria-haspopup="menu" aria-controls="languageMenu">${languages[locale]}
 <svg class="world" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round">
   <circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.15" ry="9.5"/>
   <path d="M2.5 12h19M4.6 6.1Q12 9.4 19.4 6.1M4.6 17.9Q12 14.6 19.4 17.9"/>
 </svg>
 ${foldArrow}
 </button>
 <select id="language" tabindex="-1" aria-hidden="true">${Object.entries(languages).map(([key, label]) =>
   `<option value="${key}" ${key === locale ? 'selected' : ''}>${label}</option>`).join('')}</select>
 <div id="languageMenu" role="menu" aria-label="${t.language}" hidden></div></div><button hidden id="halt">${t.halt}</button></nav>
 <h1>${document.title}</h1></div>
 <section class="volume">
 <div id="spread" role="group"><img id="plate" alt=""><button id="speak" aria-label="${t.play}">▶ ${t.play}</button><span id="folio"></span></div>
 <div class="leaf">
 <p id="guide" hidden></p>
 <div class="filigree">✧　❦　✧</div>
 <div class="copy-stack">
 <div id="host" hidden>
 <svg viewBox="0 0 100 104" width="62" aria-hidden="true">
 <image width="100" height="104" class="pal-icon"/><g class="default-icon"><circle cx="50" cy="54" r="46" fill="#164557" stroke="#d49946" stroke-width="3"/>
 <g fill="#ffefd5"><ellipse cx="34" cy="29" rx="10" ry="26" transform="rotate(-14 34 29)"/><ellipse cx="66" cy="29" rx="10" ry="26" transform="rotate(14 66 29)"/><ellipse cx="50" cy="63" rx="37" ry="31"/></g>
 <g fill="#f09c82"><ellipse cx="34" cy="27" rx="4" ry="15" transform="rotate(-14 34 27)"/><ellipse cx="66" cy="27" rx="4" ry="15" transform="rotate(14 66 27)"/><circle cx="26" cy="67" r="5"/><circle cx="74" cy="67" r="5"/></g>
 <g fill="#4c2b27"><circle cx="36" cy="57" r="4"/><circle cx="64" cy="57" r="4"/><ellipse cx="50" cy="64" rx="3" ry="2"/><ellipse id="mouth" cx="50" cy="75" rx="6" ry="1"/></g></g></svg>
 <span id="subtitle" aria-live="polite"></span></div>
 <p id="line" aria-live="polite"></p>
 <div id="measures" aria-hidden="true"></div></div>
 <div class="turn"><button id="prev" aria-label="${t.prev}">${comet}<span class="meteor"></span></button><div id="dots"></div><button id="next">${comet}<span class="meteor"></span></button></div>
 </div></section>
 <div class="reading-tools"><button id="favoriteStory"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21S2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-10 13-10 13Z"/></svg><span></span></button>
<button id="sleepTimer"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12ZM17 3v6m-3-3h6"/></svg><span></span></button>
<a id="popUp" href="?play=1&lang=${locale}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 19l9-3 9 3V7l-9 3-9-3zM12 10v6M7 8V4l5 2 5-2v4"/></svg><span>${t.popUp}</span></a>
<button id="offlineBook"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4"/></svg><span></span></button>
</div><small role="status" id="downloadStatus"></small>
 <div class="edition-row">
   <button id="transcript" aria-expanded="false" aria-controls="fullText">${copy[0]}</button>
   <button id="edition"></button>
 </div>
 <section id="fullText" hidden></section>
 <small id="notice"  role="status"></small>
 <details id="tailor"><summary><svg width="32" height="26" viewBox="0 0 32 26" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M16 23Q10 19 2 21V3Q10 1 16 5Q22 1 30 3V21Q22 19 16 23V5"/></svg>${t.tailor}</summary>
 <form id="wizard">
 <button type="button" id="resumeCustom">${resumeCustom[locale]}</button>
 <h2>${t.who}</h2>
 <div class="pair"><label>${t.name}<input name="child" maxlength="12" required placeholder="${t.child}" value="${t.child}"></label>
 <div class="agePicker">
   <label id="ageLabel" for="ageToggle">${t.age}</label>
   <button type="button" id="ageToggle" aria-labelledby="ageLabel ageValue" aria-haspopup="menu" aria-expanded="false" aria-controls="ageMenu"><span id="ageValue"></span>${foldArrow}</button>
   <select id="age" name="age" tabindex="-1" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${i === 4 ? 'selected' : ''}>${i + 1}${t.years}</option>`).join('')}</select>
   <div id="ageMenu" role="menu" aria-labelledby="ageLabel" hidden></div>
 </div></div>
 <label>${t.feeling}<input name="feeling" required maxlength="25" placeholder="${t.mood}" value="${t.mood}"></label>
 <fieldset><legend>${t.friend}</legend>
 ${['月兔', '小熊', '小狐狸'].map((x, i) => `<label><input type="radio" name="pal" value="${x}" ${i ? '' : 'checked'}><span style="background-image:url('${sheet([1, 29, 2][i])}');background-position:${i === 2 ? 100 : 0}% 0%"></span><b class="friend-name">${t.pals[i]}</b></label>`).join('')}</fieldset>
 <p class="explain">${t.explain}</p>
 <button type="submit">${t.create}　✧</button>
 <button type="button" id="original">${t.original}</button>
 </form><div class="extras"><button id="forget">${t.forget}</button></div></details>`;
  const form = $('wizard');
  const studio = bindStudio({ form, book:n, locale, t, resume: resumeStory,
    remove: removeStory, update: () => saveStory(true) });
  const draft = translateDefaults(previous?.draft, t) || profile;
  function fillForm(data) {
    for (const k of ['child', 'age', 'feeling', 'pal', 'note', 'coat', 'cover'])
      form.elements.namedItem(k).value = data[k] ?? (k === 'coat' ? 'pine' : '');
  }
  if (draft) fillForm(draft);
  // Only translate untouched placeholders. A child may actually be called Mimi.
  const defaults = new Set(draft ? draft.defaults || [] : ['child', 'feeling']);
  form.addEventListener('input', (e) => defaults.delete(e.target.name));
  form.onreset = () => {
    defaults.add('child');
    defaults.add('feeling');
  };
  const formData = () => ({
    ...Object.fromEntries(new FormData(form)),
    defaults: [...defaults],
  });
  const stage = theatre($('spread'));
  const voicePlayer = narrator(
    n,
    $('subtitle'),
    $('mouth'),
    $('notice'),
    finished,
    stage.direct,
    locale,
    t,
    previous?.mix,
  );
  let state = 'idle',
    timer,
    due,
    remaining,
    pending,
    utterance;
  function setState(next) {
    state = next;
    const active = state === 'playing' || state === 'paused';
    if (active) main.dataset.play = state;
    else delete main.dataset.play;
    $('halt').hidden = !active;
    const control = $('speak');
    const parent = next === 'playing' ? main.querySelector('nav') : $('spread');
    const focused = document.activeElement === control;
    if (control.parentNode !== parent) parent.append(control);
    if (focused) control.focus({ preventScroll: true });
    control.setAttribute(
      'aria-label',
      {
        idle: t.play,
        playing: t.pause,
        paused: t.resume,
        ended: t.replay,
      }[next],
    );
    $('speak').textContent = {
      idle: '▶ ' + t.play,
      playing: t.pause,
      paused: '▶ ' + t.resume,
      ended: '↻ ' + t.replay,
    }[state];
    stage.setPlaying(state === 'playing');
  }
  let speechFrame,
    spoken,
    aside,

    playbackToken = 0;
  const queue = previous?.queue ?? {order:[],position:-1};
  let transition = 0;
  async function openQueued(index) {
    const token = ++transition;
    const next = queue.order[index];
    if (!next) return;
    voicePlayer.unlock().catch(() => {});
    const missing = !navigator.onLine && !await availableOffline(next,locale).catch(()=>false);
    const nextEdition = !missing && await loadEdition(next).catch(() => null);
    if (token !== transition || events.signal.aborted || !allowPlayback()) return;
    if (index > 0 && state === 'paused') {
      remaining = 0;
      pending = () => finished();
      return;
    }
    if (next !== queue.order[index] || (index > 0 && queue.position !== index-1)) {
      if (index > 0) finished();
      return;
    }
    if (!nextEdition) {
      stop();
      if (!$("moreSheet").open) $("moreOpen").click();
      $("tab-queue").click();
      playlist.unavailable(next);
      return;
    }
    const mode = cinema?.snapshot();
    stop(true);
    queue.position = index;
    events.abort();
    const mix = voicePlayer.dispose(true);
    stage.dispose();
    history.replaceState(history.state,'',address(next));
    document.body.dataset.id=String(next);
    read(next,nextEdition,locale,{queue,fromQueue:true,mix,cinema:mode,short:false});
    window.scrollTo(0,0);
    $('speak').click();
  }
  function stop(preserveQueue = false) {
    transition++;
    if (preserveQueue !== true && queue.position >= 0) {
      queue.position = -1;
      playlist.sync();
    }
    startAt = 0;
    playbackToken++;
    cancelAnimationFrame(speechFrame);

    stage.direct(0);
    clearTimeout(timer);
    main.querySelector('.closing')?.classList.remove('closing');
    pending = null;
    voicePlayer.stop();
    if (utterance) {
      utterance.onend = utterance.onerror = null;
      utterance = null;
      speechSynthesis.cancel();
      if (speechSynthesis.paused) speechSynthesis.resume();
    }
    $('host').hidden = true;
    $('line').hidden = false;
    $('notice').textContent = '';
    setState('idle');
  }
  function schedule(fn, ms) {
    pending = fn;
    remaining = ms;
    if (state !== 'playing') return;
    due = performance.now() + ms;
    timer = setTimeout(() => {
      pending = null;
      fn();
    }, ms);
  }
  function finished(ok = true) {
    cancelAnimationFrame(speechFrame);

    if (ok) main.querySelector('.paper-stage').classList.add('closing');
    if (!ok) {
      $('host').hidden = true;
      $('line').hidden = false;
      $('notice').textContent = t.silent;
    }
    schedule(
      () => {
        if (page === count() - 1) {
          memories.complete(profile);
          if (queue.position >= 0 && queue.position+1 < queue.order.length)
            return openQueued(queue.position+1);
          stop();
          setState('ended');
          $('notice').textContent = t.end;
          return;
        }
        $('subtitle').textContent = '';
        page++;
        show();
        schedule(
          narrate,
          matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 680,
        );
      },
      ok ? 300 : Math.max(4800, $('line').textContent.length * 295),
    );
  }
  function narrate() {
    const token = ++playbackToken;
    const synth = window.speechSynthesis;
    const deviceVoice = () =>
      synth
        ?.getVoices()
        .find(
          (v) =>
            v.localService &&
            (zh
              ? /^(zh|cmn)/i.test(v.lang)
              : v.lang.toLowerCase().split(/[-_]/)[0] === locale),
        );
    function recorded() {
      if (token !== playbackToken) return;

      $('host').hidden = false;
      $('line').hidden = true;
      voicePlayer.play(
        page,
        !short ? spoken : zh ? story[page] : book.pages[page].join(locale === 'ja' ? '' : ' '),
        profile ? t.trip : '',
        short ? false : route,
        startAt,
      );
      startAt = 0;
    }
    if (!profile || startAt || (page && !route[page].at(-1).call)) return recorded();
    function speak() {
      if (token !== playbackToken) return;
      const local = deviceVoice();
      if (state === 'paused') {
        schedule(speak, 0);
        return;
      }
      if (!short) {
        // Only the inscription contains private, free-form input.
        const lines = page ? [profile.child] : [...noteLines(profile), ...dedication(profile, locale)];
        $('host').hidden = false;
        $('line').hidden = true;
        function introduce(i) {
          if (token !== playbackToken) return;
          if (state === 'paused') return schedule(() => introduce(i), 0);
          if (i === lines.length) return recorded();
          const display = () => {
            $('subtitle').textContent = lines[i];
            $('notice').textContent = t.trip;
          };
          function silent() {
            display();
            schedule(() => introduce(i+1), Math.max(2200, lines[i].length*115));
          }
          if (!local) return silent();
          const voice = new SpeechSynthesisUtterance(lines[i]);
          utterance = voice;
          voice.voice = local;
          voice.lang = local.lang;
          voice.rate = .92 * voicePlayer.rate;
          voice.volume = voicePlayer.volume;
          voice.onstart = () => {
            if (utterance === voice) display();
          };
          voice.onend = () => {
            if (utterance !== voice) return;
            clearTimeout(timer);
            utterance = null;
            introduce(i+1);
          };
          voice.onerror = () => {
            if (utterance !== voice) return;
            clearTimeout(timer);
            utterance = null;
            silent();
          };
          timer = setTimeout(() => {
            if (utterance !== voice || state === 'paused') return;
            voice.onerror();
            synth.cancel();
          }, 12000);
          try { synth.speak(voice); } catch { voice.onerror(); }
        }
        return introduce(0);
      }
    }
    if (synth && !synth.getVoices().length) schedule(speak, 500);
    else speak();
  }
  function pause() {
    if (state !== 'playing') return;
    setState('paused');
    if (pending) {
      clearTimeout(timer);
      remaining = Math.max(0, due - performance.now());
    } else if (utterance) speechSynthesis.pause();
    else voicePlayer.pause();
  }
  $('halt').onclick = stop;
  $('speak').onclick = () => {
    if (state === 'playing') return pause();
    if (state === 'paused') {
      setState('playing');
      if (pending) schedule(pending, remaining);
      else if (utterance) speechSynthesis.resume();
      else voicePlayer.resume();
      return;
    }
    if (state === 'ended') {
      page = 0;
      show(true);
    }
    setTextOpen(false);
    voicePlayer.restart();
    if (profile) voicePlayer.warm(route);
    setState('playing');
    narrate();
  };
  window.addEventListener('online', () => {
    if (state === 'playing' || state === 'paused') voicePlayer.retry();
  }, { signal: events.signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    { signal: events.signal },
  );
  const row = main.querySelector('.edition-row');
  function setTextOpen(open) {
    $('fullText').hidden = !open;
    $('transcript').setAttribute('aria-expanded', String(open));
    $('transcript').textContent = copy[open ? 1 : 0];
  }
  $('transcript').onclick = () => {
    setTextOpen($('fullText').hidden);
    if (!$('fullText').hidden) $('fullText').scrollIntoView({block:'nearest'});
  };
  $('edition').onclick = () => {
    stop();
    page = short ? fullPage : Math.floor(page/stride);
    short = !short;
    const url = new URL(location.href);
    if (short) url.searchParams.set('short','1');
    else url.searchParams.delete('short');
    history.replaceState(history.state, '', url);
    show();
  };
  function show(backwards = false) {
    $('resumeCustom').style.display = !profile && other?.profile ? '' : 'none';
    $('original').style.display = profile ? '' : 'none';
    fullPage = short ? longPage({page, fullPage}, images.length) : page;
    setTextOpen(false);
    row.hidden = false;
    $('edition').hidden = !!profile;
    $('transcript').hidden = short;
    $('edition').textContent = short ? copy[3] : copy[2];
    const paragraphs = (short ? night : route)[page].map(r => r.script);
    if (profile && !page) {
      paragraphs.unshift(dedication(profile, locale).join(' '));
      if (profile.note) paragraphs.unshift(profile.note);
    }
    main.dataset.coat = profile?.coat || 'pine';
    $('fullText').replaceChildren(...paragraphs.map(script => {
      const para = document.createElement('p');
      para.textContent = script;
      return para;
    }));
    $('notice').textContent = '';
    const last = page === count() - 1;
    const scene = !short ? route[page].at(-1) : null;
    const id = images[!short ? Math.floor(page * images.length / 20) : page];
    const img = $('plate');
    img.style.width = img.style.height = '';
    img.src = profile ? backdrop(n, page, scene) : short ? sheet(id) : printSet(n,page,scene);
    img.classList.toggle('story-plate', !short);
    img.style.left = (id - 1) % 2 ? '-103%' : '0';
    img.style.top = (id - 1) % 4 > 1 ? '-103%' : '0';
    // Keep the centre of this atlas quadrant fixed when cropping on phones.
    img.style.transformOrigin = (id % 2 ? '24.63%' : '75.37%') + ' center';
    const travelling = !!profile;
    main.classList.toggle('original-full',!short && !profile);
    if (!short) img.style.left = img.style.top = '0';
    if (profile) {
      img.style.left = img.style.top = '0';
      $('host').querySelector('image').setAttribute('href', companion(profile));
    }
    main.classList.toggle('voyaging', !!travelling);
    stage.scene(id, backwards, n, page, scene && { ...scene, profile });
    document.body.style.setProperty('--scene', 'url(' + (short || profile ? img.src : sheet(id)) + ')');
    document.body.style.setProperty(
      '--position',
      ((id - 1) % 2) * 100 + '% ' + ((id - 1) % 4 > 1 ? 100 : 0) + '%',
    );
    if (!last && !profile) new Image().src = sheet(images[short ? page+1 : Math.floor((page+1)/stride)]);
    $('folio').innerHTML = `<span>${page + 1}</span><span> / </span><span>${count()}</span>`;
    const content = !short ? { line: profile ? scene.script : paragraphs.join(zh || locale==='ja' ? '' : ' ') } : zh
      ? { line: story[page] } : translatedPage(locale,n,page,book,null,t);
    spoken = content.line;
    const friend = profile && t.pals[['月兔','小熊','小狐狸'].indexOf(profile.pal)];
    aside = profile ? profile.child + '　✧　' + friend : '';
    $('guide').hidden = !profile;
    $('guide').textContent = aside;
    $('line').textContent = spoken;
    // Reserve only the tallest translation on this page, even after fonts load.
    $('measures').replaceChildren(...Object.keys(languages).map(code => {
      const size = document.createElement('span');
      size.lang = code;
      size.textContent = profile || code === locale ? spoken
        : !short ? translations[code][page].map(r => r.script).join(['en','ko'].includes(code) ? ' ' : '')
        : code === 'zh-TW' ? story[page]
        : translatedPage(code, n, page, translatedBook(code, n), profile, labels(code)).line;
      return size;
    }));
    main.querySelector('h1').classList.toggle('personal', !!profile);
    const heading = profile ? (profile.cover || profile.child + ' ✦ ' + friend) : (book?.title ?? title);
    document.title = main.querySelector('h1').textContent = heading;
    $('spread').setAttribute(
      'aria-label',
      heading + ' ' + $('folio').textContent,
    );
    $('prev').disabled = page === 0;
    $('next').setAttribute('aria-label', last ? t.again : t.next);
    $('next').classList.toggle('restart', last);
    $('dots').innerHTML = (short ? story : route)
      .map((_, i) => (i === page ? '<i class="current"></i>' : '<i></i>'))
      .join('');
    stories = remember(stories, snapshot());
    if ($('tailor').open) studio.paint(stories, profile);
    try {
      localStorage.setItem(key, JSON.stringify({ ...snapshot(), other, stories }));
    } catch {
      $('notice').textContent = t.save;
    }
  }
  $('next').onclick = () => {
    if (page === count()-1) memories.complete(profile);
    shoot($('next'));
    stop();
    page = (page + 1) % count();
    show();
  };
  $('prev').onclick = () => {
    shoot($('prev'));
    if (page) {
      stop();
      page--;
      show(true);
    }
  };
  let x;
  $('spread').ontouchstart = (e) => (x = e.touches[0].clientX);
  $('spread').ontouchend = (e) => {
    const dx = e.changedTouches[0].clientX - x;
    if (Math.abs(dx) > 55) $(dx < 0 ? 'next' : 'prev').click();
  };
  window.addEventListener('pagehide', stop, { signal: events.signal });
  $('tailor').open = previous?.expanded ?? (new URLSearchParams(location.search).get('studio') === '1');
  // Both entry points use the same selection, playback state and menu behaviour.
  const quick = document.createElement('div');
  quick.className = 'locale quick-locale';
  const trigger = $('languageToggle').cloneNode(true);
  trigger.id = 'quickLanguageToggle';
  trigger.setAttribute('aria-controls', 'quickLanguageMenu');
  const menu = $('languageMenu').cloneNode(false);
  menu.id = 'quickLanguageMenu';
  quick.append(trigger, menu);
  main.querySelector('nav').append(quick);
  bindMenu($('language'), events.signal, 1, 'quickLanguage');
  bindMenu($('language'), events.signal);
  const syncAge = bindMenu($('age'), events.signal, 3);
  form.addEventListener('reset', () => queueMicrotask(syncAge));
  $('language').onchange = () => {
    const target = $('language').value;
    const fromHeader = quick.contains(document.activeElement);
    const top = window.scrollY;
    const active = state === 'playing' && allowPlayback();

    const data = {
      short,
      paragraph: profile && active && !pending && !short ? voicePlayer.paragraph : 0,
      page,
      fullPage,
      profile,
      other,
      stories,
      expanded: $('tailor').open,
      textOpen: !$('fullText').hidden,
      draft: formData(),
      cinema:cinema?.snapshot(), queue,
    };
    saveLocale(target);
    // Otherwise a reload would go back to the language this page was opened with.
    const url = new URL(location.href);
    url.searchParams.set('lang', target);
    history.replaceState(history.state, '', url);
    stop(true);
    events.abort();
    data.mix = voicePlayer.dispose(true);
    stage.dispose();
    read(n, edition, target, data);
    if (active) $('speak').click();

    $(fromHeader ? 'quickLanguageToggle' : 'moreOpen').focus({ preventScroll: true });
    window.scrollTo(0, top);
  };
  $('tailor').ontoggle = () => {
    if ($('tailor').open) {
      pause();
      studio.paint(stories, profile);
    }
  };
  function snapshot() {
    return { page, fullPage, profile, format: short ? 'short' : 'full' };
  }
  function begin(data, bookmark = {}) {
    stop();
    profile = data;
    short = !profile && bookmark.format === 'short';
    const url = new URL(location.href);
    if (short) url.searchParams.set('short', '1');
    else url.searchParams.delete('short');
    history.replaceState(history.state, '', url);
    route = profile ? voyage(edition.leads, locale, profile) : full;
    fullPage = longPage(bookmark, images.length);
    page = short ? Math.floor(fullPage / stride) : fullPage;
    $('tailor').open = false;
    show();
    window.scrollTo(0, 0);
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    saveStory(false);
  };
  function saveStory(replace) {
    const data = formData();
    data.cover = data.cover.trim();
    data.note = data.note.trim();
    data.id = replace && profile ? studioId(profile) : crypto.randomUUID?.() || String(Date.now());
    for (const name of ['child', 'feeling']) {
      const field = form.elements.namedItem(name);
      data[name] = data[name].trim();
      if (!data[name]) {
        field.setCustomValidity(t.invalid);
        field.oninput = () => field.setCustomValidity('');
        field.reportValidity();
        return;
      }
    }
    if (!profile) other = snapshot();
    begin(data);
  }
  function resetWizard() {
    for (const field of form.querySelectorAll('input'))
      field.setCustomValidity('');
    form.reset();
  }
  $('original').onclick = () => {
    const bookmark = other ?? {};
    other = snapshot();
    resetWizard();
    begin(null, bookmark);
  };
  $('resumeCustom').onclick = () => resumeStory(other);
  function resumeStory(bookmark) {
    if (!profile) other = snapshot();
    resetWizard();
    const data = translateDefaults(bookmark.profile, t);
    fillForm(data);
    syncAge();
    defaults.clear();
    for (const field of data.defaults ?? []) defaults.add(field);
    begin(data, bookmark);
  }
  function removeStory(id) {
    stories = stories.filter(row => studioId(row.profile) !== id);
    if (profile && studioId(profile) === id) {
      const original = other;
      other = stories[0] || null;
      resetWizard();
      begin(null, original ?? {});
    } else {
      if (other?.profile && studioId(other.profile) === id) other = stories[0] || null;
      show();
    }
  }
  $('forget').onclick = () => {
    if (stories.length > 1 && !confirm(studio.confirmReset)) return;
    stories = [];
    forgetBook(n);
    resetWizard();
    other = null;
    begin(null);
    try {
      localStorage.removeItem(key);
    } catch {}
  };
  studio.paint(stories, profile);
  show();
  const tools = { book:n, locale, signal:events.signal };
  const memories = bindMemories({...tools,main});
  if (n === 1) bindFork({...tools,main,stop});
  bindFamily({...tools,main});
  bindCollection({...tools,button:$('favoriteStory')});
  const playlist = bindQueue({...tools,main,queue,open:openQueued,voice:voicePlayer});
  const allowPlayback = bindSleep({...tools,onTick:voicePlayer.fade,button:$('sleepTimer'),stop,notice:$('notice')});
  bindOffline({...tools,button:$('offlineBook'),notice:$('downloadStatus')});
  const cinema = bindCinema({...tools,main,cinema:previous?.cinema});
  bindSheets({main,locale,language:t.language});
  gild(main);
  // Consume the tab-local draft once. Never put the child's details in the URL.
  if (!previous && location.hash === '#new-tale') {
    history.replaceState(history.state, '', location.pathname + location.search);
    try {
      const draftKey = 'tales-draft:' + location.pathname;
      const raw = sessionStorage.getItem(draftKey);
      sessionStorage.removeItem(draftKey);
      if (raw) {
        const pending = JSON.parse(raw);
        fillForm(pending);
        defaults.clear();
        if (pending.defaultMood) defaults.add('feeling');
        syncAge();
        if (form.checkValidity()) saveStory(false);
      }
    } catch { $('studioOpen').click(); }
  }
  if (previous?.textOpen && !short) setTextOpen(true);
}
