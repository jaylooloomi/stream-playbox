import { personalize } from './personal';
import { theatre } from './theatre';
import { narrator } from './narrator';
import { books, storyGroup } from './books';
import './reader.css';

export function read(n) {
  const [title, images, ...story] = books[n - 1];
  const base = import.meta.env.BASE_URL + 'paper/art/';
  const sheet = (i) => base + Math.ceil(i / 4) + '.webp';
  const key = 'paper.reader.v1.' + n;
  const $ = (id) => document.getElementById(id);
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  let page =
    Number.isInteger(saved.page) &&
    saved.page >= 0 &&
    saved.page < images.length
      ? saved.page
      : 0;
  let profile = saved.profile || null;
  const main = document.querySelector('main');
  document.title = title;
  main.className = 'reader';
  main.innerHTML = `
 <nav><a href="../../#paper-${storyGroup(n - 1)}">‹　童話館</a><span>✦　${String(n).padStart(2, '0')} / 20</span><button hidden id="halt">停止</button></nav>
 <h1>${title}</h1>
 <section class="volume">
 <div id="spread" role="group"><img id="plate" alt=""><button id="speak" aria-label="播放故事">▶ 播放</button><span id="folio"></span></div>
 <div class="leaf">
 <p id="guide" hidden></p>
 <div id="host" hidden>
 <svg viewBox="0 0 100 104" width="62" aria-hidden="true">
 <circle cx="50" cy="54" r="46" fill="#164557" stroke="#d49946" stroke-width="3"/>
 <g fill="#ffefd5"><ellipse cx="34" cy="29" rx="10" ry="26" transform="rotate(-14 34 29)"/><ellipse cx="66" cy="29" rx="10" ry="26" transform="rotate(14 66 29)"/><ellipse cx="50" cy="63" rx="37" ry="31"/></g>
 <g fill="#f09c82"><ellipse cx="34" cy="27" rx="4" ry="15" transform="rotate(-14 34 27)"/><ellipse cx="66" cy="27" rx="4" ry="15" transform="rotate(14 66 27)"/><circle cx="26" cy="67" r="5"/><circle cx="74" cy="67" r="5"/></g>
 <g fill="#4c2b27"><circle cx="36" cy="57" r="4"/><circle cx="64" cy="57" r="4"/><ellipse cx="50" cy="64" rx="3" ry="2"/><ellipse id="mouth" cx="50" cy="75" rx="6" ry="1"/></g></svg>
 <span id="subtitle" aria-live="polite"></span></div>
 <div class="filigree">✧　❦　✧</div>
 <p id="line" aria-live="polite"></p>
 <div class="turn"><button id="prev">‹ 上一頁</button><div id="dots"></div><button id="next">下一頁 ›</button></div>
 </div></section>
 <small id="notice" role="status"></small>
 <details id="tailor"><summary>✦　訂做我的童話　✦</summary>
 <form id="wizard">
 <h2>今晚，誰是小主角？</h2>
 <div class="pair"><label>我的名字<input name="child" maxlength="12" required placeholder="小米" value="小米"></label>
 <label>幾歲了？<select name="age">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${i === 4 ? 'selected' : ''}>${i + 1} 歲</option>`).join('')}</select></label></div>
 <label>今天的心情<input name="feeling" required maxlength="25" placeholder="有一點怕黑" value="有一點怕黑"></label>
 <fieldset><legend>選一位夢境夥伴</legend>
 ${['月兔', '小熊', '小狐狸'].map((x, i) => `<label><input type="radio" name="pal" value="${x}" ${i ? '' : 'checked'}><span style="background-image:url('${sheet([1, 29, 2][i])}');background-position:${i === 2 ? 100 : 0}% 0%"></span>${x}</label>`).join('')}</fieldset>
 <p class="explain">個人化台詞使用本機中文語音。若裝置不支援，將保留專屬導讀文字，由曉伊朗讀原作。</p>
 <button type="submit">製作我的故事　✧</button>
 <button type="button" id="original">讀原來的故事</button>
 </form></details>
 <div class="extras"><a href="?play=1">原版互動體驗 ↗</a><button id="forget">清除本書紀錄</button></div>`;
  const form = $('wizard');
  if (profile)
    for (const k of ['child', 'age', 'feeling', 'pal'])
      form.elements.namedItem(k).value = profile[k];
  const stage = theatre($('spread'));
  const voicePlayer = narrator(
    n,
    $('subtitle'),
    $('mouth'),
    $('notice'),
    finished,
    stage.direct,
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
        idle: '播放故事',
        playing: '暫停',
        paused: '繼續播放',
        ended: '重播故事',
      }[next],
    );
    $('speak').textContent = {
      idle: '▶ 播放',
      playing: 'Ⅱ 暫停',
      paused: '▶ 繼續',
      ended: '↻ 重播',
    }[state];
    stage.setPlaying(state === 'playing');
  }
  let speechFrame,
    spoken,
    aside,
    originalAudio = false,
    playbackToken = 0;
  function stop() {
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
    if (originalAudio && profile)
      $('notice').textContent = '曉伊朗讀原作，專屬導讀可一起念。';
    if (ok) main.querySelector('.paper-stage').classList.add('closing');
    if (!ok) {
      $('host').hidden = true;
      $('line').hidden = false;
      $('notice').textContent = '旁白暫時無法播放，將按文字長度自動翻頁。';
    }
    schedule(
      () => {
        if (page === story.length - 1) {
          stop();
          setState('ended');
          $('notice').textContent = '故事說完了，晚安。';
          return;
        }
        $('subtitle').textContent = '';
        page++;
        show();
        schedule(
          narrate,
          matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 1730,
        );
      },
      ok ? 780 : Math.max(4800, $('line').textContent.length * 295),
    );
  }
  function narrate() {
    const token = ++playbackToken;
    const synth = window.speechSynthesis;
    const deviceVoice = () =>
      synth
        ?.getVoices()
        .find((v) => v.localService && /^(zh|cmn)/i.test(v.lang));
    function recorded() {
      if (token !== playbackToken) return;
      originalAudio = true;
      $('host').hidden = false;
      $('line').hidden = true;
      voicePlayer.play(
        page,
        story[page],
        profile ? '曉伊朗讀原作，專屬導讀可一起念。' : '',
      );
      if (profile) $('notice').textContent = '曉伊朗讀原作，專屬導讀可一起念。';
    }
    if (!profile || originalAudio) return recorded();
    function speak() {
      if (token !== playbackToken) return;
      const local = deviceVoice();
      if (!local) return recorded();
      if (state === 'paused') {
        schedule(speak, 0);
        return;
      }
      $('notice').textContent = '使用本機中文語音朗讀專屬故事';
      const lines = [
        aside,
        ...spoken.match(/.*?(?:[。！？]」?|$)/gu).filter(Boolean),
      ];
      function next(i) {
        if (token !== playbackToken) return;
        if (i === lines.length) return finished();
        if (state === 'paused') {
          schedule(() => next(i), 0);
          return;
        }
        const voice = new SpeechSynthesisUtterance(lines[i]);
        utterance = voice;
        voice.voice = local;
        voice.lang = local.lang;
        voice.rate = profile.age <= 5 ? 0.82 : 0.94;
        let elapsed = 0,
          last = 0;
        voice.onstart = () => {
          if (i === 0 || voice !== utterance) return;
          function tick(now) {
            if (voice !== utterance) return;
            if (last && state === 'playing')
              elapsed += Math.min(now - last, 100);
            last = now;
            stage.direct(
              i -
                1 +
                Math.min(1, elapsed / Math.max(900, lines[i].length * 225)),
              lines.length - 1,
            );
            speechFrame = requestAnimationFrame(tick);
          }
          speechFrame = requestAnimationFrame(tick);
        };
        voice.onend = voice.onerror = (e) => {
          if (voice !== utterance) return;
          cancelAnimationFrame(speechFrame);
          utterance = null;
          if (e.type === 'end') {
            stage.direct(i, lines.length - 1);
            next(i + 1);
          } else if (state === 'paused') schedule(recorded, 0);
          else recorded();
        };
        synth.speak(voice);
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
    if (profile) voicePlayer.unlock().catch(() => {});
    setState('playing');
    narrate();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  function show(backwards = false) {
    $('notice').textContent = '';
    const last = page === story.length - 1;
    const id = images[page];
    const img = $('plate');
    img.src = sheet(id);
    img.style.left = (id - 1) % 2 ? '-103%' : '0';
    img.style.top = (id - 1) % 4 > 1 ? '-103%' : '0';
    stage.scene(id, backwards, n, page, profile?.pal);
    document.body.style.setProperty('--scene', 'url(' + sheet(id) + ')');
    document.body.style.setProperty(
      '--position',
      ((id - 1) % 2) * 100 + '% ' + ((id - 1) % 4 > 1 ? 100 : 0) + '%',
    );
    if (!last) new Image().src = sheet(images[page + 1]);
    $('folio').textContent = page + 1 + ' / ' + images.length;
    ({ line: spoken, aside } = personalize(n, page, story[page], profile));
    $('guide').hidden = !profile;
    $('guide').textContent = aside;
    $('line').textContent = spoken;
    main.querySelector('h1').textContent = profile
      ? profile.child +
        '的故事 · ' +
        (n === 1 ? title.replace('月兔', profile.pal) : title)
      : title;
    $('spread').setAttribute('aria-label', title + '，第' + (page + 1) + '頁');
    $('prev').disabled = page === 0;
    $('next').textContent = last ? '再讀一次' : '下一頁 ›';
    $('dots').textContent = story
      .map((_, i) => (i === page ? '◆' : '◇'))
      .join(' ');
    try {
      localStorage.setItem(key, JSON.stringify({ page, profile }));
    } catch {
      $('notice').textContent = '瀏覽器無法保存進度';
    }
  }
  $('next').onclick = () => {
    stop();
    page = (page + 1) % story.length;
    show();
  };
  $('prev').onclick = () => {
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
  window.addEventListener('pagehide', stop);
  $('tailor').ontoggle = () => {
    if ($('tailor').open) pause();
  };
  function begin(data) {
    stop();
    profile = data;
    page = 0;
    $('tailor').open = false;
    show();
    window.scrollTo(0, 0);
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const name of ['child', 'feeling']) {
      const field = form.elements.namedItem(name);
      data[name] = data[name].trim();
      if (!data[name]) {
        field.setCustomValidity('請填寫內容，不能只有空白');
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
