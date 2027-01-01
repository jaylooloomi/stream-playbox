/**
 * Loaded by every page (vite.config.ts adds it; serpent-apex links it itself).
 * 1. Remembers the last few errors of this game in this browser only. Nothing is sent.
 * 2. Adds a 「回報問題」 link inside the game's own menu, so it hides with the game's UI.
 * 3. Shares its cleaning rules with the report page (window.playboxReport).
 */
(() => {
  const PARAMS =
    /^(lang|mode|seed|clean|quality|play|course|v|track|duel|beat|pts|score|five|target|order|style|theme|challenge|guest|obs|demo|debug)$/;
  /** Page address without anything private: known settings only, never the # part. */
  function cleanUrl(text) {
    let url;
    try {
      url = new URL(text, 'https://x.invalid');
    } catch {
      return '[address]';
    }
    if (!/^https?:$/.test(url.protocol)) return `[${url.protocol.replace(/\W/g, '')}]`;
    const kept = [...url.searchParams].filter(([k, v]) => PARAMS.test(k) && /^[\w.-]{1,23}$/.test(v));
    const query = kept.map(([k, v]) => `${k}=${v}`).join('&');
    const path = url.pathname.replace(/[^/]{24,}/g, (part) => (/^[\w-]+\.\w+$/.test(part) ? part : '[removed]'));
    return (url.host === 'x.invalid' ? '' : url.host) + path + (query && `?${query}`) + (url.hash ? ' (# removed)' : '');
  }
  /** Free text: addresses cleaned, long codes and email addresses removed. */
  function cleanText(text, max = 300) {
    return String(text)
      .replace(/\b(?:https?|wss?|blob|data|file):[^\s)'"<>]+/g, (found) => {
        const place = found.match(/(:\d+){1,2}$/)?.[0] ?? '';
        return cleanUrl(found.slice(0, found.length - place.length)) + place;
      })
      .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[removed]')
      .replace(/#\S*=\S*/g, '[removed]')
      .replace(/(?<![\w./-])[\w+/=-]{24,}(?![\w./-])/g, '[removed]')
      .slice(0, max);
  }
  const pageId = (path) => path.match(/\/games\/([a-z0-9-]+)(?:\/|$)/)?.[1] ?? path.match(/\/(serpent-apex|duskwood|report)(?:\/|$)/)?.[1] ?? 'lobby';
  window.playboxReport = { cleanUrl, cleanText, pageId };

  const script = document.currentScript;
  if (!script) return;
  const id = pageId(location.pathname);
  if (id === 'report') return;

  /* ---------- 1. remember ---------- */
  const KEY = `pawty_report:${id}`;
  const started = Date.now();
  let errors = [];
  try {
    // A reload right after a crash must not lose the crash.
    const before = JSON.parse(localStorage.getItem(KEY));
    if (started - before.at < 30 * 60e3) errors = before.errors.slice(-3);
  } catch {}
  const save = () => {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          at: Date.now(),
          build: script.dataset.build || `page ${document.lastModified}`,
          url: cleanUrl(location.href),
          lang: document.documentElement.lang,
          view: `${innerWidth}x${innerHeight} @${Math.round(devicePixelRatio * 100) / 100}${matchMedia('(pointer: coarse)').matches ? ' touch' : ''}`,
          errors,
        }),
      );
      if (id !== 'lobby') localStorage.setItem('pawty_report_last', id);
    } catch {
      /* Storage blocked: the report page still works, without the error list. */
    }
  };
  const note = (kind, what) => {
    const line = what?.stack ? `${what.name}: ${what.message} | ${String(what.stack).split('\n').filter((l) => /:\d+:\d+/.test(l)).slice(0, 2).map((l) => l.trim()).join(' | ')}` : String(what?.message ?? what);
    const text = `${kind}: ${cleanText(line)}`;
    if (errors.at(-1)?.text === text) return;
    errors = [...errors, { text, second: Math.round((Date.now() - started) / 1000) }].slice(-3);
    save();
  };
  addEventListener('error', (e) => {
    if (e instanceof ErrorEvent) note('error', e.error ?? e.message);
    else if (e.target?.src) note('failed to load', e.target.src);
  }, true);
  addEventListener('unhandledrejection', (e) => note('promise', e.reason));
  addEventListener('webglcontextlost', () => note('graphics', 'webglcontextlost'), true);
  const original = console.error;
  console.error = function (...args) {
    const error = args.find((a) => a instanceof Error);
    if (error) note('console', error);
    return original.apply(this, args);
  };
  addEventListener('DOMContentLoaded', () => setTimeout(save, 1500));
  addEventListener('pagehide', save);

  /* ---------- 2. link ---------- */
  if (id === 'lobby') return; // The lobby has its own.
  /** Where the link goes in each game: [selector, position, extra style]. */
  const IN = 'beforeend';
  const AFTER = 'afterend';
  const MOUNTS = {
    'pawty-crasher': [['#btn-switch-skin', AFTER, 'color:#fff']],
    'snack-sneak': [['#btn-switch-skin', AFTER, 'color:#fff']],
    'crush': [['#intro .bottom', IN, 'display:block;width:fit-content;margin:6px auto 0'], ['#sheet', IN]],
    'fruit-slice': [['#settings', IN]],
    'bubble-rush': [['.links', IN, 'justify-self:center;padding:4px 14px;border-radius:10px;color:#26301c;background:#fffffff0;opacity:1']],
    'spin-arena': [['p.links', IN], ['.box > .row', AFTER]],
    'wizard-chess': [['#report-slot', IN]],
    'mrt-dash': [['.story-card', IN]],
    'serpent-apex': [['#menu .panel', IN], ['#pause .btn-stack', IN]],
    'ink-drop': [['#mixer form', IN]],
    'cat-bank': [['#cb-paused', IN]],
    'ring-sort': [['#rs-audio', IN]],
    'stair-loop': [['#mixer', IN]],
    'peach-studio': [['#mixer', IN]],
    'luge': [['details', IN]],
    'living-pixels': [['.settings', AFTER]],
    'bead-pen': [['#mixer', IN]],
    'stair-drop': [['#sd-paused .sd-card', IN], ['#sd-result .sd-card', IN]],
    'asmr': [['#settings', IN]],
    'sugar-sand': [['#mix form', IN]],
    'dumpling': [['#mixer', IN]],
    'wild-magic': [['#world', IN]],
    'grain-asmr': [['body > header', IN, 'position:absolute;top:100%;left:8px;white-space:nowrap']],
    'marble-loop': [['#ml-sound-panel', IN]],
    '1a2b': [['footer', IN]],
    'slice-parade': [['#title', IN], ['#pause', IN], ['#over', IN]],
    'tsmc-live': [['header', IN]],
    'duskwood': [['dialog:not([id])', IN], ['footer', IN]],
  };
  const mounts = MOUNTS[id] ?? [['.reader .extras', IN, 'color:#7a4a35;opacity:1'], ['main > footer', IN, 'color:#f3e6cb;opacity:1']];
  const LABEL = { zh: '回報問題', en: 'Report a problem', ja: '不具合を報告', ko: '문제 신고' };
  const links = new Map();
  const place = () => {
    const lang = document.documentElement.lang.slice(0, 2);
    const code = LABEL[lang] ? lang : 'zh';
    for (const [selector, position, style = ''] of mounts)
      for (const spot of document.querySelectorAll(selector)) {
        let link = links.get(spot);
        if (!link) {
          for (const old of links.keys()) if (!old.isConnected) links.delete(old);
          link = document.createElement('a');
          link.dataset.report = '';
          link.target = '_blank';
          link.rel = 'noopener';
          link.style.cssText =
            'width:auto;margin:6px 4px;padding:6px 4px;font-size:13px;font-weight:400;line-height:1.4;letter-spacing:normal;color:inherit;background:none;border:0;text-decoration:underline;text-underline-offset:3px;opacity:.8;pointer-events:auto;grid-column:1/-1;align-self:center;' + style;
          // Game shortcuts and drags must not react to this link.
          for (const type of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'touchstart', 'click'])
            link.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
          links.set(spot, link);
        }
        if (!link.isConnected) spot.insertAdjacentElement(position, link);
        if (link.textContent !== LABEL[code]) {
          link.textContent = LABEL[code];
          link.href = `${new URL('report/', script.src)}?game=${id}&lang=${code === 'zh' ? 'zh-TW' : code}`;
        }
      }
  };
  let waiting = 0;
  const later = () => {
    waiting ||= setTimeout(() => {
      waiting = 0;
      place();
    }, 300);
  };
  const watch = () => {
    // No inline display: a game's own rule for hiding links while streaming must win.
    const sheet = document.createElement('style');
    sheet.textContent = ':where(a[data-report]){display:inline-block}';
    document.head.append(sheet);
    place();
    new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['lang'] });
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', watch);
  else watch();
})();
