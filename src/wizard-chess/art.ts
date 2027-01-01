import type { PieceSymbol, Color } from 'chess.js';

const forms: Record<PieceSymbol, string> = {
  p: '<path d="M23 54Q35 43 32 31A12 12 0 1 1 48 31Q45 43 57 54Z"/><path d="M30 32H50L51 37H29Z"/>',
  r: '<path d="M20 9H29V16H36V9H44V16H51V9H60V25L53 30L56 54H24L27 30L20 25Z"/><path d="M22 24H58M27 30H53M37 47V38Q40 32 43 38V47Z"/>',
  b: '<circle cx="40" cy="10" r="4"/><path d="M25 54L31 40Q15 28 40 13Q65 28 49 40L55 54Z"/><path d="M49 20L38 32M28 40H52L53 44H27Z"/>',
  n: '<path d="M18 54Q15 29 33 19L31 8L43 15L51 10L52 20L66 36L60 45L44 38Q38 44 56 54Z"/><path d="M24 46Q25 30 37 24M44 38L40 33M49 26L52 27M57 39L62 35"/>',
  q:
    '<path d="M25 54L28 40L15 17L31 30L28 13L40 28L52 13L49 30L65 17L52 40L55 54Z"/><path d="M27 39Q40 34 53 39L52 44Q40 40 28 44Z"/>' +
    [15, 28, 40, 52, 65]
      .map(
        (x, i) =>
          '<circle cx="' +
          x +
          '" cy="' +
          (9 + Math.abs(i - 2) * 3) +
          '" r="3.5"/>',
      )
      .join(''),
  k: '<path d="M40 4V20M33 10H47" stroke-width="4"/><path d="M24 54L27 41C5 21 28 14 40 25C52 14 75 21 53 41L56 54Z"/><path d="M40 25V37M26 40Q40 35 54 40L53 45Q40 40 27 45Z"/>',
};
export function piece(t: PieceSymbol, c: Color) {
  return `<svg class="piece ${c}" viewBox="0 0 80 80" aria-hidden="true"><g fill="url(#metal${c})" stroke="${c === 'w' ? '#614328' : '#100f24'}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${forms[t]}<path d="M23 53H57L59 59H21Z"/><path d="M21 59H59L65 66V70H15V66Z"/><path d="M17 66H63" stroke="#dcb574" stroke-width="2"/></g></svg>`;
}

export function sky() {
  let seed = 126;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let out = '';
  for (let i = 0; i < 850; i++) {
    const x = rand() * 1600,
      y = rand() * 900;
    out += `<circle cx="${x}" cy="${y}" r="${rand() * 1.5}" opacity="${rand()}"/>`;
    if (i % 19 === 0)
      out += `<path transform="translate(${x} ${y})" d="M0 -9L1 -1L6 0L1 1L0 9L-1 1L-6 0L-1 -1Z"/>`;
  }
  for (let i = 0; i < 3; i++) {
    let d = 'M0 1000';
    for (let x = 0; x <= 1620; x += 15)
      d +=
        'L' +
        x +
        ' ' +
        (565 + i * 105 + Math.sin(x / 87 + i) * 73 + rand() * 42);
    out +=
      '<path fill="' +
      ['#384171', '#1b2451', '#101735'][i] +
      '" d="' +
      d +
      'L1620 1000Z"/>';
  }
  for (const [x, y, s] of [
    [88, 530, 0.7],
    [226, 505, 0.85],
    [160, 415, 1.3],
    [30, 645, 0.8],
    [1490, 525, 1],
    [1560, 420, 1.25],
    [1390, 620, 0.9],
    [132, 625, 0.9],
  ]) {
    out += `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#0a1029" d="M-34 600V18L-42 4V-5H-35L-9 -84L0 -151L9 -84L35 -5H42V4L34 18V600Z"/><path fill="#273159" d="M-34 480V18L-42 4H-12V480ZM-35 -5L0 -122L-12 -5Z"/>`;
    for (let j = 0; j < 20; j++)
      if (rand() > 0.3)
        out += `<path fill="#f8bf74" opacity="${rand() + 0.2}" transform="translate(${(j % 4) * 15 - 25} ${Math.floor(j / 4) * 39 + 35})" d="M0 13V1L2 -4L4 1V13Z"/>`;
    out += '</g>';
  }
  return `<svg id="sky" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" fill="#fff5cb"><defs>
 <linearGradient id="metalw"><stop stop-color="#d2ad75"/><stop offset=".32" stop-color="#fffef3"/><stop offset=".68" stop-color="#fff0ce"/><stop offset="1" stop-color="#b99461"/></linearGradient>
 <linearGradient id="metalb"><stop stop-color="#0e1026"/><stop offset=".28" stop-color="#57587c"/><stop offset=".58" stop-color="#292742"/><stop offset="1" stop-color="#111329"/></linearGradient>
 </defs>${out}</svg>`;
}
