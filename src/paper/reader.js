import { voyage, dedication } from './voyage';
import {
  languages,
  localeKey,
  currentLanguage,
  labels,
  translateDefaults,
  translatedBook,
  translatedPage,
} from './languages';
import { personalize } from './personal';
import { theatre } from './theatre';
import { narrator } from './narrator';
import { books, storyGroup } from './books';
import './reader.css';
import './starlight.css';

// Text, captions and the action score stay available even without the MP3 bundle.
const editions = import.meta.glob('./night/*.json', { eager: true, import: 'default' });
const readingLabels = {
  'zh-TW': ['閱讀本頁', '收起全文', '短篇', '睡前長篇'],
  en: ['Read this page', 'Close text', 'Short story', 'Bedtime story'],
  ja: ['このページを読む', '本文を閉じる', '短いお話', 'おやすみ長編'],
  ko: ['이 페이지 읽기', '본문 닫기', '짧은 동화', '긴 잠자리 동화'],
};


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


export function read(n, locale = currentLanguage(), previous = null) {
  const zh = locale === 'zh-TW';
  const t = labels(locale);
  const copy = readingLabels[locale];
  const night = editions[`./night/${n}.json`][zh ? 'zh' : locale];
  let short = previous?.short ?? new URLSearchParams(location.search).get('short') === '1';
  let startAt = previous?.paragraph ?? 0;

  const book = zh ? null : translatedBook(locale, n);
  document.documentElement.lang = zh ? 'zh-Hant' : locale;
  const events = new AbortController();
  let cues;

  const [title, images, ...story] = books[n - 1];
  const base = import.meta.env.BASE_URL + 'paper/art/';
  const sheet = (i) => base + Math.ceil(i / 4) + '.webp';
  const key = 'paper.reader.v1.' + n;
  const $ = (id) => document.getElementById(id);
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  if (previous) saved = previous;
  let page =
    Number.isInteger(saved.page) &&
    saved.page >= 0 &&
    saved.page < images.length
      ? saved.page
      : 0;
  let profile = translateDefaults(saved.profile, t);
  let route = profile ? voyage(n, night, locale, profile) : night;
  const main = document.querySelector('main');
  document.title = book?.title ?? title;
  main.hidden = false;
  main.className = 'reader';
  main.innerHTML = `
 <div class="reader-head"><nav><a href="../../#paper-${storyGroup(n - 1)}"><svg aria-hidden="true" width="16" height="20" viewBox="0 0 16 20"><path d="M12 2 4 10l8 8" stroke="currentColor" stroke-width="2" fill="none"/></svg>${t.shelf}</a><label class="locale">
 <svg class="world" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round">
   <circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.15" ry="9.5"/>
   <path d="M2.5 12h19M4.6 6.1Q12 9.4 19.4 6.1M4.6 17.9Q12 14.6 19.4 17.9"/>
 </svg>
 <svg class="fold" aria-hidden="true" viewBox="0 0 18 12">
   <path d="M1 2Q0 0 3 1L9 5V11Z" fill="#ffedb8"/><path d="M17 2Q18 0 15 1L9 5V11Z" fill="#edb968"/>
 </svg>
 <select id="language" aria-label="${t.language}">${Object.entries(
   languages,
 )
   .map(
     ([key, label]) =>
       `<option value="${key}" ${key === locale ? 'selected' : ''}>${label}</option>`,
   )
   .join('')}</select></label><button hidden id="halt">${t.halt}</button></nav>
 <h1>${document.title}</h1></div>
 <section class="volume">
 <div id="spread" role="group"><img id="plate" alt=""><button id="speak" aria-label="${t.play}">▶ ${t.play}</button><span id="folio"></span></div>
 <div class="leaf">
 <p id="guide" hidden></p>
 <div class="filigree">✧　❦　✧</div>
 <div class="copy-stack">
 <div id="host" hidden>
 <svg viewBox="0 0 100 104" width="62" aria-hidden="true">
 <circle cx="50" cy="54" r="46" fill="#164557" stroke="#d49946" stroke-width="3"/>
 <g fill="#ffefd5"><ellipse cx="34" cy="29" rx="10" ry="26" transform="rotate(-14 34 29)"/><ellipse cx="66" cy="29" rx="10" ry="26" transform="rotate(14 66 29)"/><ellipse cx="50" cy="63" rx="37" ry="31"/></g>
 <g fill="#f09c82"><ellipse cx="34" cy="27" rx="4" ry="15" transform="rotate(-14 34 27)"/><ellipse cx="66" cy="27" rx="4" ry="15" transform="rotate(14 66 27)"/><circle cx="26" cy="67" r="5"/><circle cx="74" cy="67" r="5"/></g>
 <g fill="#4c2b27"><circle cx="36" cy="57" r="4"/><circle cx="64" cy="57" r="4"/><ellipse cx="50" cy="64" rx="3" ry="2"/><ellipse id="mouth" cx="50" cy="75" rx="6" ry="1"/></g></svg>
 <span id="subtitle" aria-live="polite"></span></div>
 <p id="line" aria-live="polite"></p>
 <div id="measures" aria-hidden="true"></div></div>
 <div class="turn"><button id="prev" aria-label="${t.prev}">${comet}<span class="meteor"></span></button><div id="dots"></div><button id="next">${comet}<span class="meteor"></span></button></div>
 </div></section>
 <div class="edition-row">
   <button id="transcript" aria-expanded="false" aria-controls="fullText">${copy[0]}</button>
   <button id="edition"></button>
 </div>
 <section id="fullText" hidden></section>
 <small id="notice"  role="status"></small>
 <details id="tailor"><summary><svg width="32" height="26" viewBox="0 0 32 26" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M16 23Q10 19 2 21V3Q10 1 16 5Q22 1 30 3V21Q22 19 16 23V5"/></svg>${t.tailor}</summary>
 <form id="wizard">
 <h2>${t.who}</h2>
 <div class="pair"><label>${t.name}<input name="child" maxlength="12" required placeholder="${t.child}" value="${t.child}"></label>
 <label>${t.age}<select name="age">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${i === 4 ? 'selected' : ''}>${i + 1}${t.years}</option>`).join('')}</select></label></div>
 <label>${t.feeling}<input name="feeling" required maxlength="25" placeholder="${t.mood}" value="${t.mood}"></label>
 <fieldset><legend>${t.friend}</legend>
 ${['月兔', '小熊', '小狐狸'].map((x, i) => `<label><input type="radio" name="pal" value="${x}" ${i ? '' : 'checked'}><span style="background-image:url('${sheet([1, 29, 2][i])}');background-position:${i === 2 ? 100 : 0}% 0%"></span><b class="friend-name">${t.pals[i]}</b></label>`).join('')}</fieldset>
 <p class="explain">${t.explain}</p>
 <button type="submit">${t.create}　✧</button>
 <button type="button" id="original">${t.original}</button>
 </form><div class="extras"><button id="forget">${t.forget}</button></div></details>`;
  const form = $('wizard');
  const draft = translateDefaults(previous?.draft, t) || profile;
  if (draft)
    for (const k of ['child', 'age', 'feeling', 'pal'])
      form.elements.namedItem(k).value = draft[k];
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
    originalAudio = false,
    playbackToken = 0;
  function stop() {
    startAt = 0;
    playbackToken++;
    cancelAnimationFrame(speechFrame);
    originalAudio = false;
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
    if (originalAudio && profile && short) $('notice').textContent = t.recorded;
    if (ok) main.querySelector('.paper-stage').classList.add('closing');
    if (!ok) {
      $('host').hidden = true;
      $('line').hidden = false;
      $('notice').textContent = t.silent;
    }
    schedule(
      () => {
        if (page === story.length - 1) {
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
      originalAudio = true;
      $('host').hidden = false;
      $('line').hidden = true;
      voicePlayer.play(
        page,
        zh ? story[page] : book.pages[page].join(locale === 'ja' ? '' : ' '),
        profile ? (short ? t.recorded : t.trip) : '',
        short ? false : route,
        startAt,
      );
      startAt = 0;
    }
    if (!profile || originalAudio || (!short && (page || startAt))) return recorded();
    function speak() {
      if (token !== playbackToken) return;
      const local = deviceVoice();
      if (state === 'paused') {
        schedule(speak, 0);
        return;
      }
      if (!short) {
        // Only the inscription contains private, free-form input.
        const lines = dedication(profile, locale);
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
          voice.rate = .92;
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
      if (!local) return recorded();
      $('notice').textContent = t.device;
      const lines = zh
        ? [aside, ...spoken.match(/.*?(?:[。！？]」?|$)/gu).filter(Boolean)]
        : aside
          ? [aside, ...cues]
          : cues;
      const offset = aside ? 1 : 0;
      if (!zh) {
        $('host').hidden = false;
        $('line').hidden = true;
      }

      function next(i) {
        if (token !== playbackToken) return;
        if (i === lines.length) return finished();
        if (state === 'paused') {
          schedule(() => next(i), 0);
          return;
        }
        const index = i - offset;
        const count = lines.length - offset;
        const duration = Math.max(
          1250,
          lines[i].length * ({ en: 78, ko: 142, ja: 160 }[locale] || 225),
        );
        let elapsed = 0,
          last = 0;
        function complete() {
          cancelAnimationFrame(speechFrame);
          utterance = null;
          if (index >= 0) stage.direct(index + 1, count);
          next(i + 1);
        }
        function animate() {
          if (!zh) $('subtitle').textContent = lines[i];
          function tick(now) {
            if (token !== playbackToken) return;
            if (last && state === 'playing')
              elapsed += Math.min(now - last, 100);
            last = now;
            if (index >= 0)
              stage.direct(index + Math.min(1, elapsed / duration), count);

            speechFrame = requestAnimationFrame(tick);
          }
          speechFrame = requestAnimationFrame(tick);
        }

        const voice = new SpeechSynthesisUtterance(lines[i]);
        utterance = voice;
        voice.voice = local;
        voice.lang = local.lang;
        voice.rate = profile?.age <= 5 ? 0.82 : 0.94;
        voice.onstart = () => {
          if (voice === utterance) animate();
        };
        voice.onend = () => {
          if (voice === utterance) complete();
        };
        voice.onerror = () => {
          if (voice !== utterance) return;
          cancelAnimationFrame(speechFrame);
          utterance = null;
          if (state === 'paused') schedule(recorded, 0);
          else recorded();
        };
        try {
          synth.speak(voice);
        } catch {
          voice.onerror();
        }
      }
      next(0);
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
    closeText();
    if (profile) voicePlayer.unlock().catch(() => {});
    setState('playing');
    narrate();
  };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    { signal: events.signal },
  );
  const row = main.querySelector('.edition-row');
  function closeText() {
    $('fullText').hidden = true;
    $('transcript').setAttribute('aria-expanded', 'false');
    $('transcript').textContent = copy[0];
  }
  $('transcript').onclick = () => {
    if (!$('fullText').hidden) return closeText();
    $('fullText').hidden = false;
    $('transcript').setAttribute('aria-expanded', 'true');
    $('transcript').textContent = copy[1];
    $('fullText').scrollIntoView({block:'nearest'});
  };
  $('edition').onclick = () => {
    stop();
    short = !short;
    const url = new URL(location.href);
    if (short) url.searchParams.set('short','1');
    else url.searchParams.delete('short');
    history.replaceState(history.state, '', url);
    show();
  };
  function show(backwards = false) {
    closeText();
    row.hidden = false;
    $('transcript').hidden = short;
    $('edition').textContent = short ? copy[3] : copy[2];
    const paragraphs = route[page].map(r => r.script);
    if (profile && !page) paragraphs.unshift(dedication(profile, locale).join(' '));
    $('fullText').replaceChildren(...paragraphs.map(script => {
      const para = document.createElement('p');
      para.textContent = script;
      return para;
    }));
    $('notice').textContent = '';
    const last = page === story.length - 1;
    const id = images[page];
    const img = $('plate');
    img.src = sheet(id);
    img.style.left = (id - 1) % 2 ? '-103%' : '0';
    img.style.top = (id - 1) % 4 > 1 ? '-103%' : '0';
    // Keep the centre of this atlas quadrant fixed when cropping on phones.
    img.style.transformOrigin = (id % 2 ? '24.63%' : '75.37%') + ' center';
    const travelling = !short && profile;
    main.classList.toggle('voyaging', !!travelling);
    stage.scene(id, backwards, n, page, travelling ? null : profile?.pal, travelling);
    document.body.style.setProperty('--scene', 'url(' + sheet(id) + ')');
    document.body.style.setProperty(
      '--position',
      ((id - 1) % 2) * 100 + '% ' + ((id - 1) % 4 > 1 ? 100 : 0) + '%',
    );
    if (!last) new Image().src = sheet(images[page + 1]);
    $('folio').innerHTML = `<span>${page + 1}</span><span> / </span><span>${images.length}</span>`;
    const content = zh
      ? personalize(n, page, story[page], profile)
      : translatedPage(locale, n, page, book, profile, t);
    ({ line: spoken, aside, lines: cues } = content);
    if (travelling) {
      spoken = zh ? story[page] : translatedPage(locale,n,page,book,null,t).line;
      const friend = t.pals[['月兔','小熊','小狐狸'].indexOf(profile.pal)];
      aside = profile.child + '  ·  ' + friend + '　✧　' + route[page].find(r => r.action === 'quest').script;
    }
    $('guide').hidden = !profile;
    $('guide').textContent = aside;
    $('line').textContent = spoken;
    // Reserve only the tallest translation on this page, even after fonts load.
    $('measures').replaceChildren(...Object.keys(languages).map(code => {
      const size = document.createElement('span');
      size.lang = code;
      size.textContent = code === locale ? spoken
        : code === 'zh-TW' ? personalize(n, page, story[page], profile).line
        : translatedPage(code, n, page, translatedBook(code, n), profile, labels(code)).line;
      return size;
    }));
    main.querySelector('h1').classList.toggle('personal', !!profile);
    const heading = travelling ? (book?.title ?? title) :
      content.title ||
      (profile && n === 1 ? title.replace('月兔', profile.pal) : title);
    main.querySelector('h1').textContent =
      (profile ? profile.child + (zh ? '的故事 · ' : ' · ') : '') + heading;
    $('spread').setAttribute(
      'aria-label',
      heading + ' ' + $('folio').textContent,
    );
    $('prev').disabled = page === 0;
    $('next').setAttribute('aria-label', last ? t.again : t.next);
    $('next').classList.toggle('restart', last);
    $('dots').innerHTML = story
      .map((_, i) => (i === page ? '<i class="current"></i>' : '<i></i>'))
      .join('');
    try {
      localStorage.setItem(key, JSON.stringify({ page, profile }));
    } catch {
      $('notice').textContent = t.save;
    }
  }
  $('next').onclick = () => {
    shoot($('next'));
    stop();
    page = (page + 1) % story.length;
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
  $('tailor').open = previous?.expanded || false;
  $('language').onchange = () => {
    const target = $('language').value;
    const top = window.scrollY;
    const active = state === 'playing';

    const data = {
      short,
      paragraph: active && !pending && !short ? voicePlayer.paragraph : 0,
      page,
      profile,
      expanded: $('tailor').open,
      draft: formData(),
    };
    try {
      localStorage.setItem(localeKey, target);
    } catch {}
    stop();
    events.abort();
    voicePlayer.dispose();
    stage.dispose();
    read(n, target, data);
    if (active) $('speak').click();

    $('language').focus({ preventScroll: true });
    window.scrollTo(0, top);
  };
  $('tailor').ontoggle = () => {
    if ($('tailor').open) pause();
  };
  function begin(data) {
    stop();
    profile = data;
    route = profile ? voyage(n, night, locale, profile) : night;
    page = 0;
    $('tailor').open = false;
    show();
    window.scrollTo(0, 0);
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = formData();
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
    begin(data);
  };
  $('original').onclick = () => {
    for (const field of form.querySelectorAll('input'))
      field.setCustomValidity('');
    form.reset();
    begin(null);
  };
  $('forget').onclick = () => {
    for (const field of form.querySelectorAll('input'))
      field.setCustomValidity('');
    form.reset();
    begin(null);
    try {
      localStorage.removeItem(key);
    } catch {}
  };
  show();
}
