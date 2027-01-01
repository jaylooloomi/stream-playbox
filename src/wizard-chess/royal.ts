// The 3D menu reuses the game controls, including the portal's own home link.
// The flat board keeps its original layout on devices without WebGL.
const symbols = {
  home: '<path d="M2 11 12 2l10 9-2 2-1-1v9h-5v-7h-4v7H5v-9l-1 1Z"/>',
  view: '<path d="M2 7h5l2-3h6l2 3h5v14H2Z" fill-rule="evenodd"/><circle cx="12" cy="13.5" r="4.5" fill="#151932" stroke="currentColor"/><circle cx="13" cy="12.5" r="1.5" fill="currentColor"/>',
  book: '<path d="M5 20V4Q2 4 2 8h3m0-4h15v9M2 17h11m-11 0q0 4 3 4h9M8 8h9m-9 4h5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="17.5" cy="17" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M17 14v3l2 1" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  options:
    '<path d="M10 1h4l.8 3 2 .85 2.8-1.4 2.4 3-1.7 2.4.5 2 3 1-.6 4-3 .2-1.3 1.8.7 3-3.7 1.6-1.8-2.3H10l-2 2.3-3.5-1.8.6-2.9-1.5-1.9-3-.3-.4-4 3-.9.6-2L2 6l2.6-2.7L7.2 5l2-.9ZM12 8a4.2 4.2 0 1 0 .01 0" fill-rule="evenodd"/>',
  help: '<path d="M7 7a5 5 0 1 1 8.5 3.6Q12 13 12 15" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="12" cy="20" r="1.8"/>',
  ai: '<rect x="3" y="7" width="18" height="14" rx="4"/><path d="M12 3v5M1 11v6m22 0v-6" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="3" r="2"/><path d="M7 12v3m5 1v1m5-5v3" stroke="var(--inlay)" stroke-width="2.4"/>',
  local:
    '<circle cx="9" cy="7" r="4"/><circle cx="17" cy="8" r="3.2"/><path d="M1 21v-3q1-5 8-5t8 5v3ZM15 13q8-2 8 5v2h-4q0-5-4-7"/>',
  gallery:
    '<path d="M4 21h17v2H4Zm2-2c0-7 8-6 7-11L7 12l-4-2 6-7 1-3 3 3c6 0 8 8 6 16ZM9 6a1 1 0 1 0 2 0 1 1 0 1 0-2 0" fill-rule="evenodd"/>',
  themes:
    '<g stroke="currentColor" stroke-width="1.4" fill="none"><circle cx="12" cy="11" r="8"/><ellipse cx="12" cy="11" rx="11.6" ry="3.2" transform="rotate(-32 12 11)"/><ellipse cx="12" cy="11" rx="4" ry="8" transform="rotate(-27 12 11)"/><path d="M12 19v3m-5 0h10"/></g>',
  undo: '<path d="m1 10 9-8v6q12-1 13 12-5-8-13-6v5Z"/>',
  reset:
    '<path d="M20 7V2l-3 3a9 9 0 1 0 3 11" stroke="currentColor" fill="none" stroke-width="2.7"/><path d="M12 9h10V1Z"/>',
  demo: '<path id="blade" d="m2 1 4 1 12 13 2-2 1.6 1.5-2.4 2.4 3.8 4-2.2 2-3.8-4-2.5 2.4-1.5-1.5 2-2L2.4 5Z"/><use href="#blade" transform="translate(24) scale(-1 1)"/>',
};
function icon(id: keyof typeof symbols) {
  return `<svg aria-hidden="true" class="glyph" viewBox="0 0 24 24" fill="currentColor">${symbols[id]}</svg>`;
}
const star = '<path d="M0 -10 2 -2 8 0 2 2 0 10 -2 2 -8 0 -2 -2Z"/>';
const ornament = `<svg aria-hidden="true" viewBox="0 0 1000 180" class="crest">
<defs>
 <linearGradient id="leaf" x2="0" y2="1"><stop stop-color="#a06522"/><stop offset=".19" stop-color="#fff6c9"/><stop offset=".49" stop-color="#daa460"/><stop offset=".68" stop-color="#fff0aa"/><stop offset="1" stop-color="#94541f"/></linearGradient>
 <linearGradient id="whiteField" x2="0" y2="1"><stop stop-color="#1b365f"/><stop offset=".55" stop-color="#081933"/><stop offset="1" stop-color="#050a1e"/></linearGradient>
 <linearGradient id="blackField" x2="0" y2="1"><stop stop-color="#602032"/><stop offset=".55" stop-color="#310c1c"/><stop offset="1" stop-color="#190716"/></linearGradient>
 <g id="shieldWing" stroke="url(#leaf)" stroke-linejoin="round">
  <path d="M22 86Q24 25 92 25H386L475 80 393 136H49L22 112Z" stroke-width="5"/>
  <path d="M87 31H384L462 80 388 130H54L29 107V82Z" fill="none" stroke-width="1.6"/>
  <path d="M358 26C405 17 420 57 470 54Q431 66 402 44Q418 64 466 74L483 82 433 77Q405 65 386 42Z" stroke-width="1.5"/>
  <path d="M345 136Q391 144 420 116L476 97Q440 96 417 110Q445 91 476 87L423 86 388 112Z" stroke-width="1.5"/>
  <path d="M370 34Q417 91 462 80Q405 87 379 125M136 84H381M134 87H348" fill="none" opacity=".66"/>
  <path fill="url(#leaf)" d="m369 83 7-7 7 7-7 7zM139 26q28-11 56-4l42 4m-97 110q27 9 87 0"/>
 </g>
 <g id="gemRays">${Array.from({ length: 32 }, (_, i) => `<path transform="rotate(${i * 11.25})" d="M-3 -32 0 -${i % 4 === 0 ? 84 : i % 2 ? 54 : 68} 3 -32Z"/>`).join('')}</g>
</defs>
<use href="#shieldWing" fill="url(#whiteField)"/>
<use href="#shieldWing" transform="translate(1000) scale(-1 1)" fill="url(#blackField)"/>
<g transform="translate(500 81)" fill="url(#leaf)">
 <use href="#gemRays"/>
 <path d="M0 -55 55 0 0 55 -55 0Z" stroke="#fff1b1" stroke-width="2"/>
 <path d="M0 -46 46 0 0 46 -46 0Z" fill="#2959a7" stroke="#63350e" stroke-width="2"/>
 <path d="M0 -43 10 -18 43 0 18 10 0 43 -9 19 -43 0 -18 -10Z" fill="#508dd5"/>
 <path d="M0 -34 34 0 0 34 -34 0Z" fill="url(#whiteField)" stroke="#99d6ff"/>
 <text fill="#ffe8aa" font-size="25" text-anchor="middle" y="9" font-weight="bold">VS</text>
</g></svg>`;
const flourish = `<svg viewBox="0 0 400 124" aria-hidden="true" class="finial" fill="url(#leaf)">
<g id="wing"><path d="M200 25Q163 -2 118 28Q150 18 200 37M200 19Q164 1 144 17Q169 7 200 24M200 99Q175 120 122 96Q157 107 200 91"/><path d="M200 12Q181 12 138 26M200 113Q175 118 145 101" fill="none" stroke="url(#leaf)" stroke-width="2"/></g>
<use href="#wing" transform="translate(400) scale(-1 1)"/>
<path d="M200 3 222 26 200 48 178 26Z" stroke="#fff0b4"/><path d="M200 8 217 26 200 41 183 26Z" fill="#132746"/>
<g transform="translate(200 25)">${star}</g><g transform="translate(200 106)">${star}</g></svg>`;

export function mountRoyal() {
  const get = (id: string) => document.getElementById(id)!;
  const hud = document.createElement('div');
  hud.id = 'royal';
  const home = document.querySelector('header a')!;
  home.id = 'home';
  hud.innerHTML = `
 <div class="wordmark"><svg viewBox="0 0 85 85" fill="url(#leaf)" aria-hidden="true"><path d="M78 3Q3 -2 4 80Q14 18 78 3M2 53Q10 7 46 2Q14 12 2 53"/><g transform="translate(18 17) scale(1.5)">${star}</g><g transform="translate(50 15) scale(.65)">${star}</g></svg>星夜巫師棋<small>ASTRAL CHESS</small></div>
 <div class="score">${ornament}
 ${['ivory', 'obsidian'].map((side, i) => `<button id="${side}" class="faction" title="查看${i ? '黑曜軍團' : '聖殿守衛'}棋子"><span class="seal"></span><span class="army">${i ? '黑曜軍團' : '聖殿守衛'}<small id="${i ? 'black' : 'white'}Stat"></small></span></button>`).join('')}
 </div>
 <div class="tools" role="toolbar" aria-label="棋局工具"><button id="options" aria-label="設定" title="設定"></button></div>
 <div class="dock">
 <div class="modes"></div>
 <div class="library">${flourish}</div>
 <div class="actions"></div>
 </div>`;
  get('banners').remove();
  document.body.append(hud);
  const place = (area: string, ids: (keyof typeof symbols)[]) => {
    for (const id of ids) {
      const el = get(id);
      const text =
        area === 'tools' || id === 'undo' || id === 'reset'
          ? ''
          : el.textContent!.replace(/[♞⚔　]/g, '');
      el.innerHTML = icon(id) + (text ? `<span>${text}</span>` : '');
      const slot = document.createElement('div');
      slot.className = 'slot slot-' + id;
      slot.append(el);
      hud.querySelector('.' + area)!.append(slot);
    }
  };
  place('tools', ['home', 'view', 'book', 'options', 'help']);
  place('modes', ['ai', 'local']);
  place('library', ['gallery', 'themes']);
  place('actions', ['undo', 'reset', 'demo']);
  hud.querySelector('.score')!.append(get('turn'));
  document.querySelector('header')!.remove();
  document.querySelector('aside')!.remove();
}
