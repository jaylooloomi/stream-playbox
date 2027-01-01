import './gilt.css';

// Transparent cut-paper ornaments. The upper arch and lower leaves keep the
// same proportions as the spread gets taller on a phone.
const gold = 'url(#foil-glint)';
const goldStops = `<stop stop-color="#fff6c6"/><stop offset=".24" stop-color="#d6943b"/>
  <stop offset=".41" stop-color="#fff3aa"/><stop offset=".58" stop-color="#efbd57"/>
  <stop offset=".77" stop-color="#9f5117"/><stop offset=".9" stop-color="#efba5c"/>
  <stop offset="1" stop-color="#ffeab0"/>`;
const leaf = `<g id="foil-petal">
    <path d="M0 0Q-26-27 0-64Q21-32 0 0" fill="${gold}" stroke="#ffd683"/>
    <path d="M0-1Q-4-20 0-62Q17-27 0-1" fill="#7e350c" opacity=".36"/>
    <path d="M0-1Q-4-20 0-62M-2-22l8-13M-2-28l-7-11" stroke="#ffe990" stroke-width="1.6" fill="none"/>
  </g>`;
const petals = Array.from({length:6},(_,i)=>`<g transform="rotate(${60*i})">
  <path d="M0 0C-30-23-9-38 0-37C18-39 20-15 0 0" fill="url(#foil-silk)" stroke="#ffefb8"/>
  <path d="M0 0L-3-23L4-6" fill="#bd8c57" opacity=".48"/>
</g>`).join('');
const flower = `<g id="foil-flower">${petals}
  <circle r="11" fill="${gold}" stroke="#a96922" stroke-width="2"/>
  <circle r="6" stroke="#7b3506" stroke-width="4" stroke-dasharray="2 3" fill="#ffd96e"/>
</g>`;
const sprig = `<g id="foil-sprig">
  <path d="M15 317C38 108 222 67 457 66M99 156Q120 83 195 43M195 105Q236 68 304 52M47 217Q23 184 33 136"
    fill="none" stroke="#ffe5a3" stroke-width="4"/>
  <path d="M15 317C38 108 222 67 457 66" fill="none" stroke="#c78934" stroke-width="2"/>
  <use href="#foil-petal" transform="translate(43 220) rotate(46) scale(.83)"/>
  <use href="#foil-petal" transform="translate(27 266) rotate(54)"/>
  <use href="#foil-petal" transform="translate(63 190) rotate(-12) scale(.7)"/>
  <use href="#foil-petal" transform="translate(122 134) rotate(20)"/>
  <use href="#foil-petal" transform="translate(136 131) rotate(100) scale(.72)"/>
  <use href="#foil-petal" transform="translate(175 111) rotate(43) scale(.88)"/>
  <use href="#foil-petal" transform="translate(218 93) rotate(4) scale(.9)"/>
  <use href="#foil-petal" transform="translate(239 90) rotate(94)"/>
  <use href="#foil-petal" transform="translate(275 59) rotate(42) scale(.85)"/>
  <use href="#foil-petal" transform="translate(295 54) rotate(77)"/>
  <use href="#foil-petal" transform="translate(340 72) rotate(105) scale(.8)"/>
  <path d="M161 65l-2-26m7 26 19-23" stroke="#f7bb5a" stroke-width="2"/>
  <g fill="url(#foil-red)" stroke="#c25d39">
   <circle cx="159" cy="38" r="9"/><circle cx="185" cy="42" r="10"/>
   <circle cx="31" cy="137" r="10"/><circle cx="18" cy="157" r="7"/>
  </g>
  <use href="#foil-flower" transform="translate(91 157) rotate(16) scale(.76)"/>
  <use href="#foil-flower" transform="translate(257 65) rotate(-8) scale(.89)"/>
  <use href="#foil-star" transform="translate(373 37) scale(.46)"/>
</g>`;
const arch = `<svg class="gilt-arch" aria-hidden="true" viewBox="0 0 1000 320">
  <defs>
    <linearGradient id="foil-glint" x2=".8" y2="1">${goldStops}</linearGradient>
    <linearGradient id="foil-silk" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="#fff"/><stop offset=".64" stop-color="#ffefd5"/><stop offset="1" stop-color="#c39258"/></linearGradient>
    <radialGradient id="foil-red" cx=".32" cy=".22" r=".8"><stop stop-color="#ffb27b"/><stop offset=".42" stop-color="#c63817"/><stop offset="1" stop-color="#640b0b"/></radialGradient>
    <path id="foil-star" d="M0-44L7-10L24-19L12-5L40 0L11 6L22 19L6 10L0 44L-6 10L-22 19L-11 5L-40 0L-12-5L-24-19L-7-10Z" fill="${gold}" stroke="#fff4bb" stroke-width="2"/>
    ${leaf}${flower}${sprig}
  </defs>
  <path d="M0 0H1000V320Q980 65 500 65Q20 65 0 320Z" fill="#0b2530"/>
  <path d="M8 320Q24 64 500 65Q976 64 992 320" fill="none" stroke="${gold}" stroke-width="7"/>
  <path d="M17 320Q33 74 500 75Q967 74 983 320" fill="none" stroke="#ffdda1" stroke-width="2"/>
  <use href="#foil-sprig"/><use href="#foil-sprig" transform="translate(1000) scale(-1 1)"/>
  <g stroke-linejoin="round">
    <path d="M498 8A69 69 0 1 0 549 126A65 65 0 0 1 498 8Z" fill="${gold}" stroke="#fff1c4" stroke-width="4"/>
    <path d="M468 25A57 57 0 0 0 513 135Q439 114 468 25Z" stroke="#975816" stroke-width="2" fill="none"/>
    <path d="M467 33A52 52 0 0 0 500 131" stroke="#ffedac" stroke-dasharray="3 7" stroke-width="8" fill="none"/>
    <path d="M474 39Q449 103 514 128" stroke="#fff0a6" stroke-width="4" fill="none"/>
    <use href="#foil-star" transform="translate(534 64) scale(.94 1.07)"/>
    <use href="#foil-star" transform="translate(567 22) scale(.32)"/>
  </g>
</svg>`;

// Each repeated line uses the same spine notch so the two stacks of pages
// stay aligned even when the caption block grows to accommodate a translation.
function binding(top) {
  const edge = top ? 'M-10 37Q249-20 482 29Q500 39 518 29Q751-20 1010 37'
    : 'M-10 9Q236-21 467 0C479 13 521 13 533 0Q764-21 1010 9';
  const stack = [4,8,14,18,23,26].map((offset,i)=>
    `<path transform="translate(0 ${offset})" d="${edge}" stroke="${i%2?'#77400e':'#fff4bd'}" stroke-width="${i%2?2:3}" fill="none"/>`).join('');
  return `<svg aria-hidden="true" class="gilt-${top?'hinge':'foot'}" viewBox="0 0 1000 ${top?64:50}">
    ${top?`<defs><linearGradient id="book-bevel">${goldStops}</linearGradient></defs>`:''}
    <g transform="translate(0 ${top?0:18})">
      <path d="${edge}V80H-10Z" stroke="#fff2cb" stroke-width="4" fill="url(#book-bevel)"/>
      <path d="${edge}V80H-10Z" stroke="#fffadf" stroke-width="2" fill="url(#foil-silk)" opacity=".46"/>
      <path d="${edge}" stroke="url(#book-bevel)" stroke-width="19" transform="translate(0 16)" fill="none"/>
      ${stack}
    </g>
  </svg>`;
}

export function gild(main) {
  const spread = main.querySelector('#spread');
  spread.insertAdjacentHTML('beforeend',arch+binding(true));
  const page = main.querySelector('.leaf');
  page.insertAdjacentHTML('beforeend',binding(false));
  page.querySelector('.filigree').innerHTML='<small>✦</small>　✦　<small>✦</small>';
}
