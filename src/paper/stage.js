import { tr } from './lang.js';
// Stable identifiers also used by previously exported v1 storybooks.
const print = new Map(
  Object.entries({
    '☀️': 'sun',
    '☕': 'cup',
    '⚒️': 'fence',
    '⚓': 'anchor',
    '⚙️': 'gear',
    '⚽': 'ball',
    '⛩️': 'gate',
    '⛰️': 'mount',
    '⛵': 'boat',
    '✊': 'heart',
    '🌄': 'mount',
    '🌅': 'sun',
    '🌇': 'house0',
    '🌊': 'rock',
    '🌏': 'earth',
    '🌙': 'moon',
    '🌟': 'lit',
    '🌧️': 'window',
    '🌱': 'plant',
    '🌲': 'pine2',
    '🌳': 'tree4',
    '🌷': 'flower',
    '🌸': 'tree6',
    '🌻': 'flower',
    '🌿': 'plant',
    '🍄': 'mushroom',
    '🍎': 'apple',
    '🍒': 'cherry',
    '🍽️': 'plate',
    '🎀': 'bow',
    '🎁': 'gift',
    '🎂': 'cake',
    '🎈': 'balloon',
    '🎉': 'cake',
    '🎋': 'tree0',
    '🏔️': 'mount',
    '🏙️': 'taipei',
    '🏛️': 'house4',
    '🏝️': 'palm',
    '🏠': 'house0',
    '🏡': 'house3',
    '🏫': 'house0',
    '🏯': 'pagoda',
    '🐄': 'cow',
    '🐇': 'rabbit',
    '🐈': 'cat',
    '🐬': 'dolphin',
    '🐻': 'bear',
    '💍': 'ring',
    '💐': 'flower',
    '💞': 'heart',
    '💤': 'lit',
    '📚': 'books',
    '📷': 'camera',
    '🔎': 'search',
    '🔑': 'key',
    '🔥': 'flame',
    '🔴': 'mars',
    '🔺': 'pyramid',
    '🕊️': 'bird',
    '🕯️': 'candle',
    '🗺️': 'map',
    '🗻': 'mount',
    '🗼': 'tower',
    '🚂': 'train',
    '🛏️': 'bed',
    '🛤️': 'rail',
    '🛶': 'boat',
    '🟦': 'house1',
    '🦆': 'duck',
    '🦊': 'fox',
    '🧒': 'child',
    '🧳': 'camera',
    '🧸': 'bear',
    '🧺': 'basket',
    '🪔': 'lamp',
    '🪟': 'window',
    '🪶': 'quill',
    '🫖': 'teapot',
    '🫘': 'bean',
    '⭐': 'star',
  }),
);
const folder = import.meta.env.BASE_URL + 'paper/';
const labels = {
  1: ['', '點亮星星'],
  5: ['左蠟燭', '中蠟燭', '右蠟燭'],
  6: ['太陽', '地球', '火星'],
  7: ['蘋果', '鴨子', '牛'],
  9: ['', '探索地標'],
  13: ['書架', '燈下', '窗邊'],
};
// x, base and height in percent of the stage. A player can always reach the
// three hot cards; background details have no hit area or keyboard focus.
const arrangements = [
  [
    [31, 68, 21],
    [52, 69, 26],
    [71, 44, 21],
  ],
  [
    [11, 66, 38],
    [53, 66, 20],
    [78, 58, 33],
  ],
  [
    [26, 51, 24],
    [51, 70, 26],
    [68, 66, 17],
  ],
  [
    [31, 47, 26],
    [49, 70, 25],
    [72, 71, 36],
  ],
  [
    [26, 57, 26],
    [51, 68, 32],
    [68, 72, 19],
  ],
  [
    [24, 53, 32],
    [54, 65, 25],
    [78, 45, 16],
  ],
  [
    [24, 58, 17],
    [49, 69, 16],
    [72, 62, 29],
  ],
  [
    [27, 66, 15],
    [51, 62, 28],
    [78, 43, 20],
  ],
  [
    [26, 69, 19],
    [52, 60, 34],
    [72, 72, 16],
  ],
  [
    [33, 61, 23],
    [51, 70, 16],
    [65, 58, 25],
  ],
  [
    [25, 51, 24],
    [51, 65, 30],
    [69, 73, 16],
  ],
  [
    [13, 77, 20],
    [45, 66, 34],
    [63, 57, 24],
  ],
  [
    [23, 68, 21],
    [47, 57, 26],
    [75, 64, 31],
  ],
  [
    [32, 61, 21],
    [53, 70, 24],
    [67, 67, 13],
  ],
  [
    [29, 53, 23],
    [48, 71, 24],
    [68, 65, 26],
  ],
  [
    [25, 63, 32],
    [50, 57, 24],
    [74, 68, 35],
  ],
  [
    [29, 69, 19],
    [48, 61, 32],
    [72, 53, 33],
  ],
  [
    [29, 69, 19],
    [53, 62, 32],
    [71, 73, 19],
  ],
  [
    [32, 58, 29],
    [53, 48, 17],
    [68, 69, 26],
  ],
  [
    [30, 55, 32],
    [48, 70, 25],
    [66, 59, 19],
  ],
];
const garnish = [
  'pine9 13 62 32 bush7 24 72 9 lamp 39 73 12 books 59 71 7 pine11 85 67 34 lit 74 29 5 lit 64 39 4',
  'boat 24 58 14 mushroom 44 68 11 bush0 66 64 10 pine2 87 73 36',
  'fence 34 59 9 flower 42 73 9 tree6 78 58 28',
  'fence 64 66 12 child 34 65 15 basket 57 73 10',
  'gift 35 73 13 lit 66 42 8 flower 74 69 13',
  'lit 41 36 5 star 67 74 6 moon 85 66 10',
  'tree10 11 62 31 fence 63 47 10 plant 37 62 12',
  'house3 16 48 22 tree4 71 69 26 fence 80 74 11',
  'tree0 14 62 23 flower 38 68 11 child 63 72 17',
  'tree4 16 57 31 plant 74 72 12 fence 50 48 10',
  'fence 36 63 9 sheep 34 73 11 basket 61 71 9',
  'fence 51 65 7 bush3 68 66 10 rock 34 71 10',
  'books 36 72 10 quill 59 66 12 books 81 75 14',
  'plant 18 69 24 books 77 61 13 lamp 70 48 17',
  'books 34 74 11 plant 79 71 17 cat 61 69 14',
  'flower 35 70 13 heart 59 71 9 fence 81 73 9',
  'tree6 15 61 30 tree4 64 66 22 fence 73 72 10',
  'plant 17 62 23 basket 61 72 11 bean 41 72 7',
  'pine2 17 67 35 tree4 77 71 32 bird 61 35 8',
  'mushroom 34 68 12 bush3 73 71 10 pine2 84 64 31',
];
function dressing(n, world) {
  let props =
    world === 22
      ? 'boat 13 58 12 rock 79 65 13'
      : world === 21
        ? 'fence 50 68 9 pine11 78 62 32'
        : garnish[n - 1];
  return props
    .match(/\S+ \d+ \d+ \d+/g)
    .map((str) => {
      const [id, x, y, h] = str.split(' ');
      const url = folder + id + '.webp';
      return (
        '<span class="prop detail" style="--x:' +
        x +
        '%;--y:' +
        (100 - y) +
        '%;--height:' +
        h +
        '%;--art:url(' +
        url +
        ');z-index:' +
        y +
        '"><img class="cut" alt="" src="' +
        url +
        '"></span>'
      );
    })
    .join('');
}
export function scene(stage, n, p, icons, hot, btn, esc, state) {
  let world = n;
  if (n === 2 && [2, 4].includes(p)) world = 22;
  if (n === 15 && p) world = 21;
  if (n === 20 && icons.includes('🌲')) world = 23;
  if (n === 16 && p === 1) world = 24;
  const night = [1, 6, 13, 15, 21, 24].includes(world);
  const design = icons.split(' ').map((key) => print.get(key) || 'books');

  if (n === 1 && p === 3) design[2] = 'lit';
  if (n === 2 && p === 0) design[1] = 'fox';

  if (n === 4) design[2] = 'tree5';
  if ((n === 5 && p === 1) || n === 6 || n === 7 || n === 13)
    stage.dataset.even = 'true';
  else delete stage.dataset.even;
  if (n === 2 && p === 4) design[1] = 'beacon';
  if (n === 8 && p === 0) design[0] = 'fence';
  if (n === 8 && p === 2) design[2] = 'house1';
  if (n === 5 && p === 2) design[1] = 'heart';
  if (n === 12) design.splice(0, 3, 'boat', 'palm', 'house2');
  if (n === 15 && !p) design[2] = 'lamp';
  if (n === 17) design[2] = 'pagoda';
  if (n === 18 && p === 3) design[0] = 'bean';
  let extra = dressing(n, world);
  if (n === 12 && Object.keys(state.grid || {}).length) {
    design.splice(0, 3, 'boat', 'rock', 'palm');
    for (const [cell, value] of Object.entries(state.grid)) {
      const row = cell.charCodeAt(0) - 65,
        col = Number(cell[1]) - 1;
      if (!/^[A-D][1-4]$/.test(cell)) continue;
      const id = value === '🗼' ? 'beacon' : print.get(value) || 'house1';
      extra +=
        '<span class="prop detail" style="--x:' +
        (34 + col * 11 + row * 1.7) +
        '%;--y:' +
        (54 - row * 10) +
        '%;--height:15%;z-index:' +
        (55 + row * 10) +
        ';--art:url(' +
        folder +
        id +
        '.webp)"><img class="cut" src="' +
        folder +
        id +
        '.webp" alt=""></span>';
    }
  }
  const backdrop = folder + 'world' + world + '.webp';
  const previous = stage.dataset.cards?.split(',');
  stage.className =
    'stage' + (world === 15 ? ' rain' : '') + (night ? ' night' : '');
  stage.dataset.cards = design.join(',');
  stage.innerHTML =
    '<div class="set"><img class="field" alt="" src="' +
    backdrop +
    '">' +
    extra +
    '</div>' +
    design
      .map((id, i) => {
        const token = icons.split(' ')[i];
        const url = folder + id + '.webp';
        const [x, base, h] =
          n === 12 && Object.keys(state.grid || {}).length
            ? [
                [9, 70, 17],
                [19, 52, 11],
                [81, 60, 23],
              ][i]
            : n === 5 && p === 1
              ? [26 + i * 24, 66, 27]
              : arrangements[n - 1][i];
        const y = 100 - base;
        const changed = previous?.[i] !== id;
        const cls =
          'prop slot' +
          i +
          (changed ? ' opening' : '') +
          (['lit', 'flame', 'lamp', 'moon', 'sun'].includes(id) ? ' glow' : '');
        const attrs =
          'style="--x:' +
          x +
          '%;--y:' +
          y +
          '%;--height:' +
          h +
          '%;z-index:' +
          base +
          ';--delay:' +
          i * 65 +
          'ms;--art:url(' +
          url +
          ')"';
        const face =
          '<img draggable="false" class="cut" src="' + url + '" alt="">';
        return hot[i]
          ? btn(
              '',
              hot[i],
              false,
              false,
              attrs + ' aria-label="' + esc(tr(labels[n]?.[i] || token)) + '"',
            )
              .replace('class=""', 'class="' + cls + '"')
              .replace(
                '</button>',
                face + '<span class="key">' + esc(token) + '</span></button>',
              )
          : '<span class="' + cls + '" ' + attrs + '>' + face + '</span>';
      })
      .join('');
}

export function paperControls(panel, n) {
  if (![7, 10, 12].includes(n)) return;
  const icons = /🍎|🐄|🦆|🏠|🌳|🗼/gu;
  const children = panel.querySelectorAll(
    n === 10 ? 'div' : n === 7 ? 'button' : '.grid button',
  );
  for (const parent of children)
    for (const node of [...parent.childNodes]) {
      if (node.nodeType !== 3 || !node.data.match(icons)) continue;
      const fragment = document.createDocumentFragment();
      const pieces = node.data.split(/(🍎|🐄|🦆|🏠|🌳|🗼)/u);
      for (const key of pieces) {
        if (!print.has(key)) {
          fragment.append(key);
          continue;
        }
        const token = document.createElement('span');
        token.className = 'key';
        token.textContent = key;
        token.setAttribute('aria-hidden', 'true');
        const face = new Image();
        face.className = 'mini';
        face.src =
          folder + (key === '🗼' ? 'beacon' : print.get(key)) + '.webp';
        face.alt = tr({
          '🍎': '蘋果',
          '🐄': '牛',
          '🦆': '鴨子',
          '🏠': '小屋',
          '🌳': '樹',
          '🗼': '燈塔',
        }[key]);
        fragment.append(token, face);
      }
      node.replaceWith(fragment);
    }
}

// Keep subsequent spreads available after initial load, even offline.
export function prepareSpreads(n) {
  const names = {
    1: 'rabbit bear bed moon window star lit',
    2: 'world2 world22 pine2 fox tree4 mushroom rock dolphin boat house3 beacon',
    3: 'heart flower',
    5: 'flame candle balloon cake gift bow heart',
    8: 'fence rail mount anchor train house0 house1',
    9: 'tower mount taipei pyramid',
    11: 'plant tree4',
    12: 'beacon tree4 house0 house2 rock palm boat',
    13: 'books lamp window quill key star',
    14: 'basket house1',
    15: 'world15 world21 pine2 pine11 mount house3 window cup lamp fence books plant cat',
    16: 'world16 world24 tree6 flower heart ring bird house4',
    18: 'plant tree4 basket cherry gear flame bean cup teapot',
    20: 'world20 world23 house0 pine2 rabbit child sun search gift star books',
  }[n];
  if (!names) return;
  const shelf = document.createElement('div');
  shelf.hidden = true;
  for (const name of names.split(' ')) {
    const img = new Image();
    img.alt = '';
    img.src = folder + name + '.webp';
    shelf.append(img);
  }
  document.body.append(shelf);
}
