import './cinema.css';

const labels = {
  'zh-TW': ['睡前電影院', '退出電影院', '暖色夜燈', '兒童鎖', '長按兩秒解鎖'],
  en: ['Bedtime cinema', 'Exit cinema', 'Warm light', 'Child lock', 'Hold for two seconds to unlock'],
  ja: ['おやすみシアター', 'シアターを閉じる', '暖色ライト', 'チャイルドロック', '2秒間長押しで解除'],
  ko: ['잠자리 영화관', '영화관 닫기', '따뜻한 조명', '어린이 잠금', '2초간 길게 눌러 잠금 해제'],
};
const glyph = {
  expand: 'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5M12 8q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4Z',
  exit: 'M5 5l14 14M5 19 19 5',
  lamp: 'M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12ZM17 3q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4Z',
  lock: 'M7 10V8a5 5 0 0 1 10 0v2M5 10h14v11H5zM12 14v3',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  play: 'M7 4l13 8-13 8Z',
  stop: 'M6 6h12v12H6z',
};
const icon = (name) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyph[name]}"/></svg>`;

// Keep the actual reader mounted so its AudioContext, captions and page clock
// continue uninterrupted when changing orientation or leaving full screen.
export function bindCinema({ main, locale, signal, cinema }) {
  const [title, exit, lamp, lock, unlock] = labels[locale];
  const spread = main.querySelector('#spread');
  const speak = main.querySelector('#speak');
  const halt = main.querySelector('#halt');
  const landscape = matchMedia('(orientation: landscape) and (pointer: coarse)');
  const toggle = document.createElement('button');
  toggle.id = 'cinemaToggle';
  toggle.innerHTML = icon('expand');
  toggle.setAttribute('aria-label', title);
  toggle.title = title;
  spread.append(toggle);

  const bar = document.createElement('div');
  bar.id = 'cinemaBar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', title);
  const add = (name, label) => {
    const button = document.createElement('button');
    button.id = 'cinema-' + name;
    button.type = 'button';
    button.innerHTML = icon(name);
    button.title = label;
    button.setAttribute('aria-label', label);
    bar.append(button);
    return button;
  };
  const light = add('lamp', lamp);
  const child = add('lock', lock);
  const play = add('pause', speak.getAttribute('aria-label'));
  const stop = add('stop', halt.textContent);
  const close = add('exit', exit);
  const hint = document.createElement('span');
  hint.textContent = unlock;
  bar.append(hint);
  main.append(bar);

  let mode = cinema?.mode;
  let locked = cinema?.locked ?? false;
  let warm = cinema?.warm ?? false;
  let dismissed = cinema?.dismissed ?? false;
  let fade, hold;
  function reveal() {
    clearTimeout(fade);
    bar.classList.remove('asleep');
    if (mode && main.dataset.play === 'playing') {
      fade = setTimeout(() => bar.classList.add('asleep'), 3500);
    }
  }
  function render() {
    main.toggleAttribute('data-cinema', !!mode);
    main.toggleAttribute('data-warm', !!mode && warm);
    bar.toggleAttribute('data-locked', locked);
    light.setAttribute('aria-pressed', String(warm));
    child.setAttribute('aria-pressed', String(locked));
    child.title = locked ? unlock : lock;
    child.setAttribute('aria-label', child.title);
    play.innerHTML = icon(main.dataset.play === 'paused' ? 'play' : 'pause');
    play.title = speak.getAttribute('aria-label');
    play.setAttribute('aria-label', play.title);
    reveal();
  }
  function cancelHold() {
    clearTimeout(hold);
    hold = null;
    child.classList.remove('holding');
  }
  function leave() {
    if (!mode) return;
    mode = null;
    locked = false;
    dismissed = !!main.dataset.play;
    cancelHold();
    render();
    if (document.fullscreenElement === main) document.exitFullscreen().catch(() => {});
    toggle.focus({ preventScroll: true });
  }
  toggle.onclick = () => {
    mode = 'manual';
    if (!main.dataset.play) speak.click();
    render();
    // iPhone, an embedded reader or a denied request can still use CSS cinema.
    main.requestFullscreen?.().catch(() => {});
    play.focus({ preventScroll: true });
  };
  function sync() {
    if (!main.dataset.play) {
      leave();
      dismissed = false;
      return;
    }
    if (mode === 'landscape' && !landscape.matches && !locked) {
      leave();
      dismissed = false;
      return;
    }
    if (!dismissed && !mode && landscape.matches) mode = 'landscape';
    render();
  }
  const observer = new MutationObserver(sync);
  observer.observe(main, { attributes: true, attributeFilter: ['data-play'] });
  landscape.addEventListener('change', sync, { signal });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && mode === 'manual') leave();
  }, { signal });

  play.onclick = () => speak.click();
  stop.onclick = () => halt.click();
  close.onclick = leave;
  light.onclick = () => {
    warm = !warm;
    render();
  };

  // Lock on click, unlock only on an uninterrupted hold. A release after
  // unlocking must not accidentally reactivate the lock.
  let unlocking = false;
  child.onclick = () => {
    if (unlocking) return;
    locked = true;
    render();
  };
  function startHold(e) {
    unlocking = locked;
    if (!locked || hold) return;
    e.preventDefault();
    if (e.type === 'pointerdown') child.setPointerCapture(e.pointerId);
    reveal();
    child.classList.add('holding');
    hold = setTimeout(() => {
      cancelHold();
      locked = false;
      sync();
    }, 2000);
  }
  child.onpointerdown = startHold;
  child.oncontextmenu = e => e.preventDefault();
  child.onkeydown = e => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    if (e.repeat) e.preventDefault();
    else startHold(e);
  };
  for (const event of ['pointercancel', 'pointerup', 'lostpointercapture', 'keyup', 'blur']) {
    child.addEventListener(event, cancelHold);
  }
  document.addEventListener('keydown', e => {
    if (!mode) return;
    reveal();
    if (e.key === 'Escape') leave();
  }, { signal });
  main.addEventListener('pointerdown', () => {
    if (mode) reveal();
  }, { signal });
  // Disable the regular reader's swipe-to-turn, including when locked.
  for (const event of ['touchstart', 'touchend']) {
    spread.addEventListener(event, e => {
      if (mode) e.stopImmediatePropagation();
    }, { signal, capture: true });
  }
  signal.addEventListener('abort', () => {
    clearTimeout(fade);
    cancelHold();
    observer.disconnect();
    main.removeAttribute('data-cinema');
    main.removeAttribute('data-warm');
    toggle.remove();
    bar.remove();
  }, { once: true });
  render();
  return { snapshot: () => ({ mode, locked, warm, dismissed }) };
}
