import { propURL } from './props';
import './scenery.css';

const plans = Object.assign(
  {},
  ...Object.values(import.meta.glob('./sets/*.js', { eager: true, import: 'default' })),
);
export function shot(book, page) {
  return plans[book][page].split(/\s+/);
}
const ink = {
  dusk: '322548 96526b ffc67e 613754 292441',
  dawn: '454673 ed9774 ffe9aa 936264 41384f',
  rose: '853953 f79d89 ffe2af ae485e 552341',
  mint: '124860 67b4a6 ffe9a1 297776 113c46',
  gold: '764243 e49247 ffe99e 9b5939 482735',
  blue: '0e2757 3883ab bdebf6 1d517e 142d51',
  night: '090f32 30467a ffd690 293a68 101932',
  plum: '261837 7e508f ffc599 633563 271736',
};
const many = (count, f) => Array.from({ length: count }, (_, i) => f(i)).join('');
const line = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const cut = (d, c, edge = '#ffeca26b') =>
  `<path d="${d}" fill="${c}" stroke="${edge}" stroke-width="1.6"/>`;
const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const star = 'M0 -15 3 -3 12 0 3 3 0 15 -3 3 -12 0 -3 -3Z';
const arch = 'M0 570V0H960V570H888V335C888 124 737 42 480 24C223 42 72 124 72 335V570Z';
const pine =
  'M0 0L-35 63L-21 59L-54 113L-31 109L-68 174L-8 164V193H8V164L68 174L31 109L54 113L21 59L35 63Z';
const water = ['lake', 'river', 'sea', 'harbor', 'island'];
const inside = [
  'room',
  'attic',
  'hall',
  'school',
  'train',
  'bakery',
  'workshop',
  'stage',
  'library',
];
const specials =
  'arch curtains roof shelf fence trail stairs rug desk village woods grass waves reeds petals garland constellations stars beams rain fog sparks'.split(
    ' ',
  );

// Each plate is a complete print. Its SVG coordinates include the outer wings
// of the stage, so a narrow viewport can retain both edges.
export function printSet(book, page, scene) {
  const [place, tone, ...parts] = shot(book, page);
  const [a, b, c, d, e] = ink[tone].split(' ').map((hex) => '#' + hex);
  let seed = book * 371 + page * 1171;
  const rand = (n) => (seed = (seed * 16807) % 2147483647) % n;
  const paper = 'url(#vellum)',
    rim = '#f5c980',
    dark = '#251729',
    glow = 'url(#light)';
  const layer = (body) => `<g filter="url(#lift)">${body}</g>`;
  const twinkle = (x, y, r) => at(x, y, r, cut(star, c));
  const grove = (offset, color) =>
    many(14, (i) =>
      at(
        i * 80 - 36,
        offset + rand(69),
        0.45 + rand(80) / 100,
        cut(pine, color) + cut('M0 0V164L68 174L31 109L54 113L21 59L35 63Z', '#020b253e', 'none'),
      ),
    );
  const homes = (offset, color) =>
    many(14, (i) =>
      at(
        i * 74 - 24,
        offset - rand(60),
        0.68 + rand(45) / 100,
        cut('M0 0H85V180H0Z', color) +
          cut('M-8 3L37 -52L91 3Z', e) +
          cut('M38 -50L38 0H86Z', '#0003') +
          many(6, (k) =>
            cut(
              'M' + (12 + 21 * (k % 3)) + ' ' + (18 + 41 * Math.floor(k / 3)) + 'h9v20h-9Z',
              rand(3) ? c : e,
              'none',
            ),
          ),
      ),
    );
  const spray = many(32, (i) =>
    at(
      i * 33,
      437 + rand(82),
      0.62 + rand(60) / 100,
      cut('M0 0Q-35 -20 -24 -84Q4 -52 0 0Q8 -86 47 -87Q32 -20 0 0', i % 2 ? d : e) +
        line('M-20 -71L0 0L37 -74', rim, 1),
    ),
  );
  const waves = many(
    5,
    (i) =>
      cut(
        'M-10 ' +
          (326 + i * 43) +
          many(9, (j) => 'q27 ' + (-15 - rand(33)) + ' 55 0t55 0') +
          'V560H-10Z',
        i % 2 ? d : e,
      ) +
      many(14, () =>
        line('M' + rand(940) + ' ' + (333 + i * 43 + rand(22)) + 'h' + rand(70), c + '99', 2),
      ),
  );
  const side = (body) => body + `<g transform="translate(960 0) scale(-1 1)">${body}</g>`;
  const drape = side(
    cut('M0 0H300Q224 154 88 223L158 509H0Z', d) +
      cut('M0 0H220Q155 153 62 201L94 498H0Z', e) +
      line('M286 0Q188 159 72 202L139 481M139 0Q112 110 46 188L38 463', rim, 5) +
      cut('M0 197L104 214L97 242L0 226Z', rim) +
      circle(92, 232, 14, c) +
      line('M90 240L91 315', rim, 8),
  );
  const windowFrame =
    cut(arch, e) +
    line('M85 420V322Q97 70 480 38Q863 70 875 322V420', rim, 5) +
    side(line('M270 72V409M0 224H480', e, 14) + line('M273 76V406M0 218H480', rim, 2));
  const shelf = many(3, (i) =>
    at(
      0,
      144 + i * 126,
      1,
      many(38, (j) =>
        at(
          j * 26,
          0,
          1,
          cut('M0 0V-' + (56 + rand(57)) + 'H23V0Z', [a, b, d, '#803646', '#245158'][rand(5)]) +
            line('M2 -14H21M2 -38H21', rim, 3),
        ),
      ) + cut('M0 0H960V18H0Z', dark),
    ),
  );
  const bridge =
    cut('M0 318H960V540H810Q750 322 630 540H580Q480 259 380 540H330Q210 322 150 540H0Z', e) +
    many(20, (i) => line('M' + i * 50 + ' 250v68', e, 12)) +
    line('M0 250H960', rim, 9);
  const beams = cut('M80 0L466 523H772L216 0ZM302 0L798 510H914L387 0Z', '#fff5c225', 'none');
  const fence =
    many(20, (i) => at(i * 51, 286, 1, cut('M0 18L16 0L32 18V126H0Z', d))) +
    line('M0 325H960M0 381H960', e, 17);
  const garland = many(12, (i) =>
    at(
      40 + 80 * i,
      22 + 70 * Math.sin((Math.PI * (i + 0.5)) / 12),
      1,
      line('M-43 -2H43', rim) + cut('M-26 0H26L0 54Z', ['#bb473d', rim, '#337b83'][i % 3]),
    ),
  );
  const stars = many(65, () => twinkle(rand(960), rand(328), 0.1 + rand(41) / 100));
  const trail = cut(
    'M460 294Q870 317 544 386Q329 429 865 540H136Q-37 405 482 360Q748 323 460 294',
    c + '9c',
  );
  const constellation =
    line('M112 115L248 182L390 62L516 194L680 126L822 172', rim, 2) +
    [
      [112, 115],
      [248, 182],
      [390, 62],
      [516, 194],
      [680, 126],
      [822, 172],
    ]
      .map(([x, y]) => twinkle(x, y, 1.4))
      .join('');
  const desk = cut('M82 362H878L952 435H8ZM8 435H952V484H8Z', d) + line('M8 443H952', rim, 7);
  const details = {
    arch: cut(arch, e) + line('M92 414V345Q97 81 480 42Q863 81 868 345V414', rim, 5),
    curtains: drape,
    roof: cut('M0 177L480 0H0ZM960 177L480 0H960Z', e) + line('M0 187L480 9L960 187', rim, 9),
    shelf,
    fence,
    trail,
    stairs: many(6, (i) =>
      cut(
        'M' +
          (360 - i * 49) +
          ' ' +
          (298 + i * 33) +
          'h' +
          (240 + i * 98) +
          'v33h-' +
          (240 + i * 98) +
          'Z',
        i % 2 ? d : e,
      ),
    ),
    rug: '<ellipse cx="480" cy="449" rx="393" ry="65" fill="#962f3f" stroke="#ffd792" stroke-width="8"/>',
    desk,
    village: homes(273, d),
    woods: grove(170, e),
    grass: spray,
    waves,
    reeds: spray,
    garland,
    stars,
    beams,
    constellations: constellation,
    petals: many(40, () =>
      at(
        rand(951),
        rand(406),
        0.4 + rand(60) / 100,
        cut('M0 0Q-23 -23 13 -19Q23 0 0 0', '#ffc7b9'),
      ),
    ),
    rain: many(122, () => line('M' + rand(999) + ' ' + rand(510) + 'l-13 37', '#d3f7ffc4')),
    fog: many(14, () => circle(rand(960), 180 + rand(180), 99, '#ffefde10')),
    sparks: many(32, () => circle(rand(960), rand(432), 3 + rand(6), glow)),
  };
  let body = cut('M0 0H960V540H0Z', paper);
  const horizon = [268, 480, 688][rand(3)],
    height = 85 + rand(110);
  const skyObject = [...parts, scene?.prop, scene?.actor, scene?.partner].some((k) =>
    ['moon', 'sun', 'mount'].includes(k),
  );
  body +=
    circle(horizon, height, 226, glow) +
    (skyObject ? '' : circle(horizon, height, 35 + rand(48), c)) +
    stars;
  if (place === 'space') {
    body += many(
      4,
      (i) =>
        `<ellipse cx="480" cy="231" rx="${250 + i * 84}" ry="${80 + i * 43}" stroke="${rim}" stroke-width="2" fill="none" transform="rotate(-18 480 231)"/>`,
    );
  } else {
    body += layer(
      many(2, (i) =>
        cut(
          'M-30 540' +
            many(14, (k) => 'L' + (k * 84 - 40) + ' ' + (174 + i * 102 + rand(112))) +
            'V540Z',
          i ? d : b,
        ),
      ),
    );
    if (['forest', 'snow', 'hill', 'garden', 'river'].includes(place)) body += layer(grove(188, d));
    if (['street', 'city', 'school', 'bridge', 'harbor', 'room', 'attic'].includes(place))
      body += layer(homes(250, d));
    if (water.includes(place)) body += layer(waves);
    else if (place !== 'sky')
      body += layer(cut('M0 315Q268 277 480 347Q788 285 960 330V540H0Z', e));
    if (inside.includes(place))
      body +=
        layer(windowFrame) +
        cut('M0 384H960V550H0Z', d) +
        many(15, (i) => line('M480 312L' + (i * 122 - 360) + ' 600', e, 3));
    const signature = {
      room: drape,
      attic: details.roof,
      hall: details.arch,
      school: garland,
      stage: drape,
      library: shelf,
      workshop: desk,
      bakery: garland + desk,
      street: trail,
      forest: grove(246, e),
      garden: spray,
      field: fence,
      snow: many(120, () => circle(rand(960), rand(421), rand(5) + 1, '#fffbea')),
      bridge,
      train:
        line('M0 328H960M0 362H960', rim, 8) +
        many(16, (i) => line('M' + i * 64 + ' 303l-45 83', dark, 13)),
      cave: side(cut('M0 0H440L246 80L193 32L84 235L170 470H0Z', e)),
      island: cut('M0 430Q494 204 960 458V540H0Z', d),
      night: constellation,
      sky: beams,
      harbor: line('M0 355H960', dark, 28),
      hill: trail,
    };
    if (signature[place]) body += layer(signature[place]);
  }
  // Scenic cuts share the same light but occupy different planes.
  parts.slice(0, 4).forEach((name, i) => {
    if (!details[name]) return;
    let art = details[name];
    if (i === 0 || i === 2) art = `<g clip-path="url(#${i ? 'right' : 'left'})">${art}</g>`;
    body += ['fog', 'rain', 'stars', 'sparks', 'beams'].includes(name) ? art : layer(art);
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" preserveAspectRatio="none"><defs>
    <clipPath id="left"><path d="M0 0H384L280 540H0Z"/></clipPath><clipPath id="right"><path d="M960 0H576L680 540H960Z"/></clipPath>
    <linearGradient id="vellum" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".52" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
    <radialGradient id="light"><stop stop-color="#fff6bd"/><stop offset="1" stop-color="#ffbf56" stop-opacity="0"/></radialGradient>
    <filter id="lift" x="-15%" y="-20%" width="130%" height="150%"><feDropShadow dx="3" dy="7" stdDeviation="5" flood-color="#160b26" flood-opacity=".64"/></filter>
    </defs>${body}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function wings(deck, plan) {
  const parts = plan.slice(2, 6);
  const wings = document.createElement('div');
  wings.className = 'cut-wings';
  parts.forEach((name, i) => {
    if (name === '-' || specials.includes(name)) return;
    const img = new Image();
    img.alt = '';
    img.src = propURL(name === 'bed' ? 'emptyBed' : name);
    img.dataset.wing = name;
    img.className = 'wing-' + i;
    wings.append(img);
  });
  deck.prepend(wings);
}
