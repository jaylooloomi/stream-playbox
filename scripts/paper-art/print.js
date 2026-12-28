// Paper spec • 1440 × 810, 43° down, focus band 37–73%, 7px maximum blur.
// 3 inks per foliage family + brick, indigo, ochre and bone spot inks. Warm NW key
// at 55°, 42% fill. Stock 2% thick, low tooth, short fibres. Alternate slotted
// trees and layered architecture around the three stage hinges. No sky or horizon.
import * as P from '/lib/paperkit-2d.js';
import * as E from '/examples/countryside.js';
const canvas = (w, h = w) =>
  Object.assign(document.createElement('canvas'), { width: w, height: h });
let random = P.rng(345);
const pick = (a) => a[Math.floor(random() * a.length)];
const sheet = P.paperSheet({
  size: 512,
  color: '#fff7e8',
  fibres: 1.9,
  grain: 0.09,
  tooth: 0.11,
  mottle: 0.1,
});
const ink = '#302538',
  cream = '#ffedc5',
  gold = '#f8b63c',
  rust = '#bb4130',
  mint = '#458477',
  navy = '#284563',
  sky = '#87c1bf',
  wood = '#90512f',
  pink = '#e79692',
  green = '#799145';
const cards = {};
function nature(id, type, col, seed) {
  const r = P.rng(seed),
    leaf = col,
    trunk = '#653e2a',
    w = 4;
  let [pts, paint] = {
    tree: () => [
      E.shape.tree(r, { w, h: 5.7, canopy: 0.73, lobes: 9 }),
      E.paintTree({ leaf, trunk }, { trunkTop: 0.27, leaves: 28, branches: 6 }),
    ],
    pine: () => [
      E.shape.pine(r, { w, h: 7, tiers: 5 }),
      E.paintPine({ leaf, trunk }, { tiers: 5 }),
    ],
    bush: () => [
      P.shape.mound(r, { w, h: 2, lobes: 8 }),
      E.paintBush({ leaf }, { bands: 2, flowers: seed % 2 === 0 }),
    ],
    rock: () => [
      P.shape.mound(r, { w, h: 2.6, lobes: 5 }),
      E.paintRock({ stone: col, ink }, { moss: true }),
    ],
    house: () => [
      E.shape.house({ w: 5, wallH: 3.5, roofH: 2.4 }),
      E.paintHouse(
        { wall: cream, roof: col, window: gold, ink },
        { wallH: 3.5 },
      ),
    ],
    fence: () => [
      E.shape.fence({ w: 6, h: 2, pickets: 7 }),
      E.paintWood({ wood: col }, { planks: 1 }),
    ],
    mushroom: () => [E.props.mushroom(3), E.paintMushroom()],
    fox: () => E.critter.fox(3),
    duck: () => E.critter.duck(3),
    cat: () => E.critter.cat(3),
    sheep: () => E.critter.sheep(3),
  }[type]();
  const pr = P.printCard(P.roughen(pts, r), {
    sheet,
    seed,
    pxPerUnit: 45,
    paint: (p) => {
      paint(p);
      p.rim({ width: 0.055 });
    },
  });
  cards[id] = pr.canvas;
}
function art(id, draw) {
  const c = canvas(384),
    g = c.getContext('2d');
  g.scale(1.92, 1.92);
  function paint(d, color, line = 1.1) {
    const path = typeof d === 'string' ? new Path2D(d) : d;
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.lineWidth = line;
    g.strokeStyle = '#482426b8';
    g.shadowColor = '#2b112772';
    g.shadowOffsetY = 3;
    g.shadowBlur = 4;
    if (color) {
      g.fillStyle = color;
      g.fill(path);
    }
    g.shadowColor = 'transparent';
    if (line) g.stroke(path);
    g.restore();
  }
  const oval = (x, y, w, h, c, a = 0) => {
    let d = new Path2D();
    d.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    paint(d, c, w < 4 ? 0 : 0.8);
  };
  const rect = (x, y, w, h, c, r = 2) => {
    let d = new Path2D();
    d.roundRect(x, y, w, h, r);
    paint(d, c);
  };
  const line = (d, c, w = 2) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.stroke(new Path2D(d));
  };
  const star = (x, y, r, c = gold, n = 5) => {
    let d = new Path2D();
    for (let j = 0; j < n * 2; j++) {
      let a = (j * Math.PI) / n - Math.PI / 2,
        l = j % 2 ? r * 0.49 : r;
      d.lineTo(x + l * Math.cos(a), y + l * Math.sin(a));
    }
    d.closePath();
    paint(d, c);
  };
  const row = (n, fn) => {
    for (let j = 0; j < n; j++) fn(j);
  };
  const face = (x, y, w) => {
    for (const i of [-1, 1]) {
      oval(x + i * w, y, 3, 4, ink);
      oval(x + i * w * 1.5, y + 6, 6, 3, pink);
    }
    line('M' + (x - 5) + ' ' + (y + 6) + 'q5 7 10 0', ink, 1.7);
  };
  const flower = (x, y, r, c) => {
    row(6, (i) => {
      let a = (i * Math.PI) / 3;
      oval(
        x + Math.cos(a) * r * 0.57,
        y + Math.sin(a) * r * 0.57,
        r * 0.46,
        r * 0.29,
        c,
        a,
      );
    });
    oval(x, y, r * 0.35, r * 0.35, gold);
  };
  const stripe = (x, y, w, c) =>
    row(Math.floor(w / 10), (i) =>
      paint('M' + (x + i * 10) + ' ' + y + 'l5 6 5-6Z', c, 0),
    );
  draw({
    g,
    p: paint,
    o: oval,
    r: rect,
    l: line,
    s: star,
    f: flower,
    face,
    row,
    stripe,
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  const base = canvas(384);
  base.getContext('2d').drawImage(c, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.drawImage(sheet, 0, 0);
  const v = g.createLinearGradient(0, 0, 220, 384);
  v.addColorStop(0, '#ffefdb');
  v.addColorStop(0.52, '#fffdf8');
  v.addColorStop(1, '#bfaa96');
  g.fillStyle = v;
  g.fillRect(0, 0, 384, 384);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(base, 0, 0);
  const pixels = g.getImageData(0, 0, 384, 384).data;
  let left = 384,
    top = 384,
    right = 0,
    bottom = 0;
  for (let i = 3; i < pixels.length; i += 4)
    if (pixels[i] > 120) {
      let x = (i >> 2) % 384,
        y = Math.floor(i / 1536);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  const out = canvas(right - left + 9, bottom - top + 10),
    ctx = out.getContext('2d');
  ctx.drawImage(c, 6 - left, 8 - top);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#73482c';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(c, 1 - left, 1 - top);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = '#ffedbe';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(c, 2 - left, 3 - top);
  cards[id] = out;
}
function extras() {
  art('taipei', ({ r, p, l, row }) => {
    r(97, 3, 6, 30, gold);
    r(91, 21, 18, 23, navy);
    row(8, (i) => {
      let y = 35 + 16 * i,
        w = 22 + i * 1.75;
      p(
        'M' +
          (100 - w) +
          ' ' +
          y +
          'h' +
          2 * w +
          'l-7 19h-' +
          (2 * w - 14) +
          'Z',
        mint,
      );
      l('M' + (100 - w) + ' ' + y + 'h' + 2 * w, cream, 2);
      l('M100 ' + y + 'v16', navy, 3);
    });
    r(59, 165, 82, 27, navy);
    row(7, (i) => r(68 + 10 * i, 171, 5, 13, sky));
  });
  art('pyramid', ({ p, l, o, row }) => {
    o(154, 67, 32, 32, gold);
    p('M5 153L99 27 194 168 116 185Z', '#ebb358');
    p('M99 27L194 168 116 185Z', wood);
    row(6, (i) =>
      l(
        'M' +
          (87 - i * 13) +
          ' ' +
          (50 + i * 18) +
          'l' +
          (12 + 16 * i) +
          ' ' +
          (3 + 4 * i),
        '#bc7d36',
        2,
      ),
    );
    p('M87 44L99 27 112 46 101 51Z', cream);
  });
  art('beacon', ({ p, r, l, o, row }) => {
    p('M77 54H123L147 182H53Z', cream);
    row(3, (i) =>
      p(
        'M' +
          (74 - i * 7) +
          ' ' +
          (72 + 34 * i) +
          'h' +
          (52 + 14 * i) +
          'l4 17h-' +
          (60 + 14 * i) +
          'Z',
        rust,
      ),
    );
    r(67, 49, 66, 12, navy);
    r(79, 28, 42, 21, gold);
    p('M64 29L100 5 136 29Z', rust);
    r(90, 156, 20, 26, navy);
    o(100, 39, 7, 8, cream);
  });
  art('rail', ({ p, r, l, row }) => {
    row(6, (i) => r(45 - i * 7, 33 + i * 26, 110 + i * 14, 13, wood));
    for (let d of [-1, 1])
      l('M' + (100 + 32 * d) + ' 17l' + d * 29 + ' 170', ink, 8);
  });
  art('anchor', ({ r, p, o, l }) => {
    o(100, 35, 22, 22, navy);
    o(100, 35, 11, 11, cream);
    r(93, 51, 14, 120, navy);
    r(49, 68, 102, 12, gold);
    p(
      'M15 92L56 117 38 121Q100 194 162 121L145 117 185 92 182 145 173 134Q100 223 27 134L18 144Z',
      navy,
    );
  });
  art('plate', ({ o }) => {
    o(100, 118, 96, 49, navy);
    o(100, 112, 96, 47, cream);
    o(100, 112, 75, 37, mint);
    o(100, 112, 65, 32, cream);
  });
  art('bow', ({ p, o, r, l }) => {
    p(
      'M91 95L36 179 74 165 87 190 103 97 129 190 145 166 175 183 111 84Z',
      rust,
    );
    for (let d of [-1, 1]) {
      o(100 + 42 * d, 65, 48, 39, rust, -d * 0.25);
      o(100 + 42 * d, 71, 35, 16, '#87253b', -d * 0.32);
    }
    r(82, 54, 36, 45, gold, 12);
  });
  art('gear', ({ o, s }) => {
    s(100, 100, 97, wood, 14);
    o(100, 100, 74, 74, wood);
    o(100, 100, 58, 58, gold);
    o(100, 100, 46, 46, navy);
    o(100, 100, 17, 17, cream);
  });
  art('search', ({ l, o }) => {
    l('M113 113L176 176', wood, 21);
    o(81, 80, 66, 66, gold);
    o(81, 80, 54, 54, navy);
    o(81, 80, 49, 49, sky);
    o(60, 56, 7, 17, cream, 0.72);
  });
}
function print() {
  extras();
  const leaves = [
    '#657032',
    '#a08238',
    '#405d46',
    '#478679',
    '#c55328',
    '#e0a442',
    '#ce7770',
    '#658597',
    '#814959',
    '#385558',
    '#547848',
    '#a7aca1',
  ];
  leaves.forEach((color, i) => {
    for (let type of ['pine', 'tree', 'bush'])
      nature(type + i, type, color, i * 23 + 43);
  });
  [rust, navy, mint, '#916043', '#e1ddd0'].forEach((col, i) =>
    nature('house' + i, 'house', col, i + 42),
  );
  ['rock', 'fence', 'mushroom', 'fox', 'cat', 'duck', 'sheep'].forEach((x, i) =>
    nature(x, x, i ? '#b77643' : '#998778', i + 27),
  );
  for (const kind of ['rabbit', 'bear', 'child', 'cow'])
    art(kind, ({ o, p, r, s, l, face, f, row, stripe }) => {
      const fur = kind === 'bear' ? '#ca7940' : cream;
      for (let d of [-1, 1]) {
        if (kind === 'rabbit') {
          o(100 + d * 22, 52, 14, 44, fur, d * 0.19);
          o(100 + d * 22, 51, 7, 31, pink, d * 0.19);
        } else if (kind === 'cow') {
          o(100 + d * 47, 68, 18, 11, ink, d * 0.41);
          o(100 + d * 39, 55, 6, 15, gold, d * 0.3);
        } else o(100 + d * 39, 62, 18, 19, kind === 'child' ? ink : fur);
        o(100 + d * 21, 179, 16, 9, wood);
        o(100 + d * 37, 138, 13, 25, fur, d * 0.62);
      }
      p(
        'M73 107L127 107 143 171Q100 188 57 171Z',
        kind === 'bear' ? navy : kind === 'cow' ? ink : mint,
      );
      stripe(66, 163, 70, gold);
      r(74, 110, 51, 29, rust, 9);
      s(100, 148, 12);
      o(100, 84, 51, 44, fur);
      o(100, 98, 31, 22, kind === 'cow' ? pink : cream);
      if (kind === 'child')
        p(
          'M49 91Q35 37 90 31Q158 23 153 91L123 56 113 69 110 56Q84 78 49 91',
          ink,
        );
      if (kind === 'cow') o(122, 80, 15, 17, wood);
      face(100, 88, 18);
      if (kind !== 'child') o(100, 95, 5, 3, ink);
      if (kind === 'bear') r(70, 43, 64, 12, gold, 6);
      f(134, 122, 10, cream);
    });
  art('moon', ({ p, s, o, l }) => {
    p('M127 9A92 92 0 1 0 190 129Q119 154 87 95Q66 42 127 9', gold);
    p('M47 38Q3 162 164 159Q83 216 28 143Q-4 92 47 38', '#da722e');
    s(144, 70, 39, cream);
    s(177, 32, 11);
    s(120, 115, 10, cream);
    l('M35 99q10 12 20 0', ink, 3);
    o(36, 114, 9, 5, pink);
  });
  for (let j = 0; j < 2; j++)
    art(j ? 'lit' : 'star', ({ s, o, face }) => {
      s(100, 103, 98, j ? gold : rust);
      s(100, 103, 80, j ? cream : gold);
      face(100, 98, 18);
      o(100, 57, 4, 4, cream);
    });
  art('bed', ({ p, r, o, l, row, s, stripe }) => {
    r(17, 48, 163, 133, wood, 9);
    r(25, 55, 147, 105, cream, 15);
    o(101, 82, 42, 30, '#f0c492');
    p('M61 78Q82 27 133 62L146 92 107 67 102 77 95 65Z', ink);
    l('M79 87q6 6 12 0M108 87q6 6 12 0', ink);
    p('M22 99Q107 77 172 100L183 162H15Z', navy);
    row(5, (i) => s(39 + 30 * i, 123 + (i % 2) * 13, 10, cream));
    r(10, 154, 180, 21, rust);
    stripe(17, 161, 170, gold);
    for (let x of [9, 177]) {
      r(x, 99, 14, 88, wood);
      o(x + 7, 97, 10, 10, gold);
    }
  });
  art('window', ({ p, r, o, s, l, row }) => {
    r(24, 21, 152, 158, wood, 48);
    r(33, 29, 134, 142, navy, 44);
    o(121, 79, 31, 32, cream);
    row(6, (i) => s(55 + i * 17, 66 + (i % 3) * 29, 5));
    r(96, 31, 8, 143, wood);
    r(30, 90, 140, 8, wood);
    p(
      'M24 20Q100 0 176 20L182 171 139 171 157 111Q129 83 147 30Q100 59 53 30Q71 84 43 111L61 171H18Z',
      rust,
    );
    r(10, 171, 180, 12, wood);
    r(18, 109, 31, 8, gold);
    r(150, 109, 31, 8, gold);
  });
  art('camera', ({ r, o, row }) => {
    r(52, 23, 88, 50, wood);
    r(27, 32, 19, 21, rust);
    r(9, 48, 182, 120, navy, 12);
    r(9, 61, 182, 32, cream);
    r(139, 66, 29, 20, ink);
    for (const [i, col] of [wood, gold, ink, sky, navy].entries())
      o(92, 108, 54 - 8 * i, 54 - 8 * i, col);
    o(82, 99, 7, 7, cream);
  });
  art('gift', ({ r, o, stripe }) => {
    for (let d of [-1, 1]) {
      o(100 + d * 28, 45, 37, 21, rust, d * -0.44);
      o(100 + d * 28, 45, 20, 9, gold, d * -0.44);
    }
    r(22, 64, 156, 118, mint);
    r(10, 56, 180, 37, '#70aba1');
    stripe(17, 69, 170, cream);
    r(83, 55, 34, 127, rust);
    o(100, 55, 21, 16, rust);
  });
  art('cake', ({ p, r, o, l, row, stripe }) => {
    o(100, 167, 95, 17, sky);
    r(24, 77, 152, 90, pink, 12);
    r(24, 121, 152, 14, cream);
    stripe(30, 140, 140, rust);
    o(100, 78, 76, 17, cream);
    row(8, (i) => o(34 + i * 19, 87, 10, 14, cream));
    for (let i of [53, 100, 147]) {
      r(i - 5, 36, 10, 44, mint);
      o(i, 24, 8, 16, gold, 0.1);
      o(i, 29, 4, 8, cream);
    }
  });
  for (const lit of [true, false])
    art(lit ? 'flame' : 'candle', ({ o, r, l, row }) => {
      o(100, 176, 53, 12, wood);
      r(76, 74, 48, 102, rust);
      row(5, (i) => l('M77 ' + (95 + i * 18) + 'l45 -18', cream, 6));
      o(100, 74, 24, 8, cream);
      r(98, 55, 4, 20, ink);
      if (lit) {
        o(100, 34, 21, 31, gold, 0.28);
        o(101, 45, 11, 19, cream);
      }
    });
  art('balloon', ({ o, l, p }) => {
    for (let i of [-1, 1, 0]) {
      let x = 100 + i * 52,
        y = i ? 81 : 48;
      l('M100 184L' + x + ' ' + y, ink);
      o(x, y, 39, 46, [mint, rust, gold][i + 1]);
      o(x - 16, y - 19, 6, 12, cream, 0.6);
    }
  });
  for (let k of ['sun', 'mars', 'earth', 'ball'])
    art(k, ({ o, p, s, l, row, face }) => {
      if (k === 'sun') s(100, 100, 100, '#dc7327', 16);
      o(
        100,
        100,
        78,
        78,
        k === 'earth'
          ? '#347697'
          : k === 'sun'
            ? gold
            : k === 'ball'
              ? cream
              : rust,
      );
      if (k === 'earth') {
        p(
          'M31 72L58 44 86 38 120 46 110 59 89 57 84 78 106 98 85 116 62 97 46 97Z',
          '#a7b966',
        );
        p('M88 105L132 107 143 123 104 168 92 138Z', green);
        p('M154 55Q191 102 155 147L142 121 150 109 131 93Z', mint);
        l('M39 94h25M113 77h37M60 126h15M94 40h21', cream, 4);
      } else if (k === 'mars') {
        row(14, (i) =>
          o(
            100 + Math.sin(i * 4) * 58,
            98 + Math.cos(i * 3) * 47,
            8 + (i % 6),
            7,
            i % 3 ? '#8f3528' : '#e98641',
          ),
        );
        p('M65 33Q100 13 139 34L95 40Z', cream);
      } else if (k === 'ball') {
        row(6, (i) => {
          let a = (i * Math.PI) / 3;
          o(100 + Math.cos(a) * 60, 100 + Math.sin(a) * 58, 14, 19, navy, a);
        });
        s(100, 100, 35, navy, 6);
      } else {
        face(100, 103, 22);
        row(22, (i) =>
          o(
            100 + 60 * Math.cos(i * 0.286),
            100 + 60 * Math.sin(i * 0.286),
            3,
            3,
            cream,
          ),
        );
      }
    });
  art('apple', ({ p, l, o, face }) => {
    l('M99 67Q92 33 114 13', wood, 10);
    o(135, 35, 30, 13, green, -0.39);
    p(
      'M99 66C12 12 -10 157 72 185L100 179 125 185C190 174 216 16 99 66Z',
      '#cb3923',
    );
    o(54, 95, 8, 15, '#f29d55', 0.53);
    face(106, 122, 27);
  });
  for (let k of ['plant', 'flower', 'cherry', 'palm'])
    art(k, ({ l, f, p, o, row }) => {
      l(
        'M99 177Q99 126 110 49',
        k === 'palm' ? wood : green,
        k === 'palm' ? 19 : 7,
      );
      if (k === 'palm') {
        row(7, (i) => {
          let a = i * 0.88;
          o(
            103 + Math.cos(a) * 37,
            62 + Math.sin(a) * 18,
            52,
            14,
            i % 2 ? mint : green,
            Math.sin(a) * 0.55,
          );
        });
        o(104, 76, 11, 12, wood);
        o(121, 79, 11, 12, wood);
        o(99, 178, 90, 12, gold);
        return;
      }
      for (let i of [-1, 1]) {
        o(100 + i * 33, 107 + 18 * i, 43, 17, i > 0 ? green : mint, -i * 0.6);
        l('M100 ' + (127 + 18 * i) + 'l' + i * 61 + ' -40', cream, 1.6);
      }
      if (k === 'flower') f(107, 53, 49, rust);
      if (k === 'cherry') {
        o(66, 135, 37, 40, rust);
        o(135, 145, 35, 39, '#db6634');
      }
      p('M64 147H139L130 190H72Z', wood);
    });
  art('basket', ({ o, l, p, r, row, stripe }) => {
    l('M27 96Q94 -52 175 98', wood, 14);
    row(5, (i) =>
      o(43 + 27 * i, 95 - (i % 2) * 21, 23, 23, i % 2 ? gold : rust),
    );
    p('M13 96H187L161 173H39Z', '#b67436');
    row(4, (i) =>
      l(
        'M' + (24 + i * 5) + ' ' + (109 + i * 16) + 'h' + (152 - 10 * i),
        gold,
        5,
      ),
    );
    stripe(38, 121, 120, cream);
    r(11, 93, 178, 11, wood);
  });
  art('cup', ({ o, l, r, p, row, s }) => {
    o(97, 163, 87, 16, mint);
    o(156, 111, 32, 33, cream);
    o(155, 111, 21, 22, wood);
    p('M15 78H156Q149 168 82 164Q18 166 15 78', cream);
    o(85, 78, 70, 21, mint);
    o(85, 80, 64, 16, wood);
    o(76, 79, 31, 8, '#d49c68');
    s(85, 125, 22, rust);
    row(3, (i) => l('M' + (58 + i * 26) + ' 53q-13 -9 0 -20t0 -22', cream, 6));
  });
  art('books', ({ r, l, row, p }) => {
    row(4, (j) => {
      let y = 50 + j * 32,
        x = 15 + (j % 2) * 10;
      r(x, y, 158, 33, [mint, navy, rust, wood][j], 10);
      r(x + 12, y + 5, 146, 22, cream);
      l('M' + (x + 28) + ' ' + (y + 12) + 'h117', '#bd8350');
      r(x + 22, y, 8, 33, gold);
    });
    p('M91 76H120V142L105 126 91 142Z', rust);
  });
  art('lamp', ({ r, o, p, l, s }) => {
    o(100, 175, 48, 10, wood);
    r(92, 64, 16, 112, wood);
    o(100, 101, 25, 24, gold);
    p('M68 21H132L167 99H33Z', mint);
    r(28, 94, 144, 12, gold);
    s(100, 61, 27, cream);
    l('M145 104v40', ink, 2);
    o(145, 145, 6, 6, rust);
  });
  art('key', ({ o, l, r }) => {
    o(65, 60, 44, 44, gold);
    o(65, 60, 23, 23, wood);
    l('M87 88L175 176', gold, 18);
    l('M161 161l-25 24M134 134l-18 18', gold, 15);
  });
  art('quill', ({ p, l, row }) => {
    p('M28 168Q21 57 174 12Q181 143 28 168Z', cream);
    p('M28 168L174 12Q181 143 28 168', sky);
    l('M13 186L159 31', wood, 5);
    row(6, (i) =>
      l('M' + (39 + i * 18) + ' ' + (159 - 19 * i) + 'l34 -3', navy),
    );
  });
  art('ring', ({ o, p, l }) => {
    o(100, 118, 64, 65, gold);
    o(100, 118, 49, 50, '#945038');
    p('M48 34L70 13H130L152 34 100 92Z', sky);
    p('M48 34H152L100 92Z', mint);
    p('M77 34L100 13 123 34 100 92Z', cream);
  });
  art('heart', ({ p, f, l }) => {
    p('M100 184C-98 46 79 -27 100 60C125 -29 296 46 100 184', '#c84649');
    l('M43 62q16 -27 35 1', cream, 5);
    f(100, 109, 31, cream);
  });
  art('boat', ({ p, l, r, row, o }) => {
    p('M8 132Q93 160 192 124L158 174H42Z', wood);
    p('M91 17L25 125H92Z', cream);
    p('M107 37L107 127 180 112Z', rust);
    l('M100 14V142', ink, 5);
    p('M103 15L149 26 103 39Z', gold);
    row(5, (i) => o(59 + i * 21, 158, 5, 5, cream));
  });
  art('dolphin', ({ p, o, l }) => {
    p(
      'M15 140L43 110Q47 69 90 63L115 27 124 66Q177 77 168 149L191 133 179 174 143 181 156 153Q124 89 62 136Z',
      navy,
    );
    p('M27 137Q119 81 156 153Q122 110 69 141Z', sky);
    o(65, 105, 5, 6, ink);
    l('M74 46Q65 20 49 18M81 42Q86 24 96 20', sky, 6);
  });
  art('mount', ({ p, l, o, row }) => {
    o(151, 53, 37, 37, rust);
    p('M3 164L69 76 102 30 194 164Z', navy);
    p('M102 30L74 165H4Z', mint);
    p('M58 92L102 30 143 91 113 81 105 98 92 79 75 99 77 84Z', cream);
    row(3, (i) => l('M' + (26 + i * 42) + ' ' + (149 + i * 8) + 'h47', sky, 4));
  });
  art('gate', ({ r, p, l }) => {
    for (let x of [44, 139]) {
      r(x, 43, 18, 140, rust);
      r(x, 161, 18, 22, ink);
    }
    r(24, 76, 152, 11, rust);
    r(14, 39, 172, 13, rust);
    p('M3 22Q98 39 197 22L186 41H14Z', ink);
    r(91, 49, 19, 35, navy);
    r(96, 52, 9, 22, gold);
  });
  art('tower', ({ p, l, r, row }) => {
    p('M92 18H108Q117 140 181 184H138Q101 120 62 184H19Q79 136 92 18Z', wood);
    row(6, (i) =>
      l(
        'M' + (86 - 6 * i) + ' ' + (59 + i * 16) + 'l' + (25 + 12 * i) + ' 15',
        gold,
        3,
      ),
    );
    r(51, 129, 98, 10, ink);
    r(71, 79, 58, 7, ink);
    r(98, 7, 4, 15, ink);
  });
  art('pagoda', ({ p, r, row, o }) => {
    r(97, 6, 6, 65, gold);
    row(4, (i) => {
      let y = 33 + 38 * i,
        w = 49 + 11 * i;
      r(122 - w, y, 2 * w - 44, 39, rust);
      for (let j of [-1, 0, 1]) r(96 + j * 14, y + 18, 8, 18, gold);
      p(
        'M100 ' +
          (y - 17) +
          'q' +
          w * 0.61 +
          ' 29 ' +
          w +
          ' 16l-11 19h-' +
          (2 * w - 22) +
          'l-11 -19Q' +
          (100 - w * 0.55) +
          ' ' +
          (y + 10) +
          ' 100 ' +
          (y - 17),
        navy,
      );
    });
  });
  art('train', ({ r, o, p, l, row, stripe }) => {
    r(18, 55, 76, 98, rust);
    r(11, 42, 87, 15, navy);
    r(30, 66, 46, 36, sky);
    r(84, 95, 91, 55, mint, 8);
    r(136, 62, 23, 35, ink);
    r(129, 49, 38, 18, navy);
    r(11, 138, 174, 18, wood);
    stripe(26, 116, 60, gold);
    row(3, (i) => {
      o(45 + i * 56, 158, 23, 23, navy);
      o(45 + i * 56, 158, 14, 14, gold);
    });
    l('M45 158H157', rust, 7);
    o(173, 109, 12, 13, gold);
    row(3, (i) => o(144 - i * 23, 35 - i * 9, 11 + i * 4, 9 + i * 2, cream));
  });
  art('map', ({ p, l, o, row }) => {
    p('M9 44L70 23 130 49 191 32V159L130 177 70 150 9 171Z', cream);
    p('M70 23L130 49V177L70 150Z', '#dfb874');
    p('M19 91L43 53 97 75 76 115 47 119Z', mint);
    p('M115 110L158 66 176 136 146 145Z', sky);
    row(13, (i) => o(30 + i * 11, 130 - 49 * Math.sin(i * 0.26), 3, 3, rust));
    o(139, 79, 20, 20, rust);
    o(139, 79, 9, 9, cream);
  });
  art('bird', ({ p, o }) => {
    p(
      'M5 93L34 81Q60 61 91 99L183 16Q184 98 127 107L185 150 113 152Q50 167 34 103Z',
      cream,
    );
    p('M70 111L31 16Q103 47 116 111Z', sky);
    o(44, 90, 5, 5, ink);
  });
  art('tent', ({ p, l }) => {
    p('M9 169L111 28 192 169Z', gold);
    p('M111 28L94 169H192Z', '#be642c');
    p('M37 169L89 106 85 169Z', navy);
    l('M11 168L125 12', wood, 5);
  });
  art('bean', ({ o, l }) => {
    for (let [x, y] of [
      [60, 65],
      [134, 88],
      [76, 141],
    ]) {
      o(x, y, 37, 49, wood, 0.6);
      l('M' + (x + 19) + ' ' + (y - 38) + 'q-36 8 -23 38t-23 36', cream, 5);
    }
  });
  art('teapot', ({ p, o, r, l, f }) => {
    o(152, 108, 39, 42, navy);
    o(152, 108, 29, 31, cream);
    p('M51 141L8 69 32 71 72 106Z', mint);
    o(93, 118, 63, 55, mint);
    o(93, 64, 44, 13, navy);
    o(93, 48, 13, 12, gold);
    f(93, 121, 27, cream);
  });
}
export function start(only = false) {
  if (only) extras();
  else print();
  return Object.keys(cards);
}
export function card(id) {
  return cards[id].toDataURL('image/webp', 0.95);
}
// Each print has its own ground dye, deep wash, leaves, architecture and focal route.
const settings = [
  ['66658d', '303965', [7, 9, 8], 'snow', 'house4 house4 pine11 house1'],
  ['aeb580', '435e4c', [0, 2, 10], 'brook', 'mushroom tree0 mushroom pine10'],
  ['ccbd95', '9c6165', [6, 4, 1], 'school', 'house0 house0 house0 fence'],
  ['cead7b', '8c6546', [1, 4, 5], 'orchard', 'house3 apple tree4 fence'],
  ['d3ac9a', '973a51', [6, 4, 8], 'party', 'balloon gift cake gift'],
  ['364667', '101839', [7, 8, 9], 'orbit', 'lit star moon star'],
  ['b4bd78', '5a813d', [0, 5, 10], 'pasture', 'house0 fence sheep tree10'],
  ['c1a786', '735034', [1, 4, 0], 'rail', 'house3 train fence house0'],
  ['d7c195', '99673a', [5, 1, 3], 'atlas', 'mount tower tent pagoda'],
  ['c7b087', '985130', [4, 1, 0], 'market', 'basket apple fence house0'],
  ['c8bd73', '7b893d', [1, 5, 10], 'field', 'house0 fence sheep flower'],
  ['4b9d9e', '174e6b', [0, 3, 5], 'lagoon', 'boat palm rock bush3'],
  ['a36f51', '512d36', [8, 1, 4], 'library', 'books lamp books window'],
  ['c99566', '764043', [4, 5, 10], 'home', 'basket window lamp plant'],
  ['567481', '233549', [7, 3, 9], 'rain', 'house1 house2 house1 lamp'],
  ['debfa2', '9d5c66', [6, 8, 11], 'garden', 'flower heart fence house4'],
  ['d59267', '7e3734', [4, 6, 5], 'kyoto', 'gate pagoda pagoda house1'],
  ['a58c61', '503328', [2, 10, 0], 'coffee', 'bean house3 basket plant'],
  ['dda174', 'a5414c', [4, 8, 1], 'dawn', 'mount bird house0 tree4'],
  ['99adaa', '47676b', [3, 7, 10], 'tale', 'house2 mushroom tree3 window'],
  ['b3c4d4', '384970', [7, 9, 11], 'snow', 'house4 house4 pine11 house1'],
  ['71adae', '295776', [2, 3, 9], 'lagoon', 'boat palm rock bush3'],
  ['909d75', '364937', [0, 2, 9], 'brook', 'fox tree2 mushroom pine9'],
  ['c0786d', '453552', [8, 4, 7], 'garden', 'flower house0 lamp fence'],
];
export function world(n) {
  random = P.rng(1267 * n);
  const [base, deep, leaves, kind, objects] = settings[n - 1],
    floor = '#' + base,
    tint = '#' + deep,
    props = objects.split(' ');
  const c = canvas(1440, 810),
    g = c.getContext('2d'),
    rnd = (a, b) => a + (b - a) * random(),
    is = (...tags) => tags.includes(kind);
  const dark = [1, 6, 13, 15, 24].includes(n),
    sea = is('lagoon'),
    interior = is('home', 'library', 'party'),
    space = is('orbit');
  const ring = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    g.fill();
  };
  const line = (d, color, w) => {
    g.lineWidth = w;
    g.strokeStyle = color;
    g.stroke(new Path2D(d));
  };
  const glow = (x, y, a, b, col, alpha) => {
    g.save();
    g.translate(x, y);
    g.scale(a, b);
    let v = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    v.addColorStop(0, P.rgba(col, alpha));
    v.addColorStop(1, P.rgba(col, 0));
    g.fillStyle = v;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  g.fillStyle = floor;
  g.fillRect(0, 0, 1440, 810);
  for (let i = 0; i < 200; i++)
    glow(
      rnd(0, 1440),
      rnd(0, 810),
      rnd(45, 280),
      rnd(28, 150),
      pick([cream, tint, tint]),
      0.19,
    );
  const path = 'M' + (n % 2 ? 350 : 990) + ' -100C1360 291 93 437 851 906';
  if (interior) {
    for (let j = 0; j < 810; j += 57) {
      line('M0 ' + j + 'h1440', tint, 4);
      line('M0 ' + (j + 4) + 'h1440', cream, 1);
      for (let i = 0; i < 5; i++)
        line('M' + rnd(0, 1440) + ' ' + j + 'v57', tint, 2);
    }
    for (let i = 0; i < 5; i++)
      ring(
        720,
        490,
        534 - i * 13,
        201 - i * 8,
        [tint, cream, rust, gold, n === 13 ? '#975549' : '#bc7861'][i],
      );
    for (let i = 0; i < 60; i++) {
      let a = i * 0.10472;
      ring(720 + 500 * Math.cos(a), 490 + 183 * Math.sin(a), 7, 5, gold);
    }
  } else if (space) {
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.ellipse(304, 432, 240 + i * 115, 140 + i * 78, -0.19, 0, Math.PI * 2);
      g.strokeStyle = '#f5deb28a';
      g.lineWidth = 2;
      g.stroke();
    }
  } else if (!sea) {
    if (is('field', 'coffee', 'market', 'pasture'))
      for (let x = -400; x < 1550; x += 80)
        line('M' + x + ' 0l350 820', P.rgba(tint, 0.28), 47);
    for (let i = 0; i < 4; i++)
      line(path, P.rgba(dark ? '#cbbcc2' : cream, 0.25), 226 - i * 24);
    if (is('rail', 'kyoto')) {
      const road = 'M-150 127C877 156 542 672 1620 605';
      line(road, wood, 86);
      g.setLineDash([8, 15]);
      line(road, '#583729', 101);
      g.setLineDash([]);
      line(road, cream, 54);
      line(road, wood, 44);
    }
    if (is('brook', 'pasture', 'rain', 'dawn', 'atlas', 'tale')) {
      let river =
        n % 2
          ? 'M1090 -110C411 306 1900 278 1141 947'
          : 'M443 -134C-437 401 1206 550 45 972';
      for (let i = 0; i < 4; i++)
        line(river, [cream, '#619591', '#3b807c', '#397576'][i], 196 - i * 23);
      g.setLineDash([38, 58]);
      line(river, '#a5c6ac', 4);
      g.setLineDash([]);
    }
  } else {
    for (let j = 0; j < 5; j++)
      ring(
        716,
        437,
        559 - j * 25,
        239 - j * 17,
        ['#86c8b3', cream, '#d6ab6c', '#e4c186', '#ddd298'][j],
      );
  }
  for (let i = 0; i < 3600; i++) {
    let x = rnd(0, 1440),
      y = rnd(0, 810);
    g.globalAlpha = rnd(0.15, 0.73);
    if (sea)
      line(
        'M' + x + ' ' + y + 'q8 -4 17 0',
        pick([cream, tint, sky]),
        rnd(1, 4),
      );
    else if (interior)
      line('M' + x + ' ' + y + 'h' + rnd(3, 33), pick([cream, tint]), 1);
    else if (space || n === 1) {
      let a = rnd(0.3, 2);
      ring(x, y, a, a, cream);
      if (i % 35 === 0) line('M' + x + ' ' + y + 'v9m-4 -4h8', cream, 1.6);
    } else if (i % 3)
      ring(x, y, rnd(1, 5), rnd(1, 3), pick([cream, cream, tint, wood]));
    else line('M' + x + ' ' + y + 'l-3 -7m4 6l3 -10', pick([cream, tint]), 1.8);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = g.createPattern(sheet, 'repeat');
  g.fillRect(0, 0, 1440, 810);
  g.globalCompositeOperation = 'source-over';
  const rows = [];
  function put(id, x, y, h, tilt = 0) {
    rows.push({ id, x, y, h, tilt });
  }
  const foliage = () => pick(leaves);
  const plant = () => pick(['tree', 'pine']) + foliage();
  if (interior) {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 15; i++)
        put(
          is('library') ? 'books' : pick(props),
          i * 109 + 12,
          45 + 76 * j,
          rnd(91, 144),
          rnd(-0.12, 0.12),
        );
    for (let x of [104, 1336])
      for (let i = 0; i < 7; i++)
        put(pick(props), x + rnd(-82, 82), 185 + 87 * i, rnd(86, 228));
  } else if (space) {
    for (let i = 0; i < 40; i++)
      put(
        pick(['lit', 'rock', 'star']),
        rnd(0, 1440),
        pick([rnd(0, 204), rnd(677, 870)]),
        rnd(14, 68),
      );
  } else {
    for (let i = 0; i < 48; i++) {
      let x = rnd(-50, 1490),
        y = rnd(-5, 274);
      if (sea && i % 5) continue;
      put(
        sea ? pick(['rock', 'boat', 'palm']) : i % 4 ? plant() : pick(props),
        x,
        y,
        rnd(88, 240),
        rnd(-0.1, 0.1),
      );
    }
    for (let j = 0; j < 4; j++) {
      const x = 177 + 355 * j + rnd(-52, 52);
      put(props[j], x, rnd(202, 300), rnd(122, 216), rnd(-0.05, 0.05));
    }
    for (let side of [0, 1440]) {
      for (let i = 0; i < 12; i++)
        put(
          sea ? pick(['rock', 'palm', 'boat']) : plant(),
          side + rnd(-147, 147),
          rnd(215, 750),
          rnd(152, 360),
          rnd(-0.12, 0.12),
        );
    }
    for (let i = 0; i < 23; i++) {
      let x = rnd(0, 1440),
        y = rnd(280, 783);
      if (x > 140 && x < 1300 && y < 658) continue;
      put(pick(props), x, y, rnd(49, 126));
    }
  }
  for (let i = 0; i < 44 && !space; i++) {
    let x = rnd(-10, 1450),
      y = pick([rnd(242, 310), rnd(670, 922), rnd(669, 900)]);
    if (interior) y = y < 350 ? 246 : y + 47;
    const h = y > 800 ? rnd(105, 255) : rnd(36, 90);
    put(
      interior
        ? pick(props)
        : pick([
            'bush' + foliage(),
            'rock',
            'bush' + foliage(),
            'flower',
            ...props,
          ]),
      x,
      y,
      h,
      rnd(-0.15, 0.15),
    );
  }
  for (let x of [90, 1350, 526, 951]) {
    if (space || interior) continue;
    for (let j = 0; j < 7; j++)
      put(
        pick(['bush' + foliage(), 'flower', 'mushroom', 'rock']),
        x + rnd(-53, 51),
        rnd(515, 588),
        rnd(28, 76),
      );
  }
  rows.sort((a, b) => a.y - b.y);
  function lay({ id, x, y, h, tilt }, shadow) {
    const card = cards[id],
      w = ((h * card.width) / card.height) * (id.startsWith('pine') ? 1.05 : 1);
    g.save();
    g.translate(x, y);
    if (shadow) {
      glow(0, 0, w * 0.67, h * 0.13, dark ? '#18142f' : '#452723', 0.77);
      g.transform(1, 0, -0.66, 0.32, 0, 0);
      g.globalAlpha = 0.33;
      const small = canvas(120, 120),
        q = small.getContext('2d');
      q.drawImage(card, 5, 5, 110, 110);
      q.globalCompositeOperation = 'source-in';
      q.fillStyle = dark ? '#0e1234' : '#47242a';
      q.fillRect(0, 0, 120, 120);
      g.filter = 'blur(5px)';
      g.drawImage(small, -w * 0.54, -h, w * 1.08, h);
    } else {
      g.transform(1, tilt * 0.52, tilt, 1, 0, 0);
      const blur = Math.min(8, Math.max(0, Math.abs(y - 460) - 180) * 0.024);
      if (blur > 0.4) g.filter = 'blur(' + blur + 'px)';
      g.drawImage(card, -w / 2, -h, w, h);
      if (id.startsWith('pine')) {
        g.filter =
          'brightness(68%)' + (blur > 0.4 ? ' blur(' + blur + 'px)' : '');
        g.drawImage(card, -w * 0.09, -h, w * 0.2, h);
      }
    }
    g.restore();
  }
  rows.forEach((v) => lay(v, true));
  rows.forEach((v) => lay(v, false));
  if (dark) {
    g.fillStyle = space ? '#19173731' : '#0e144692';
    g.fillRect(0, 0, 1440, 810);
    for (let v of rows)
      if (v.id.startsWith('house') || v.id === 'lamp') {
        glow(v.x, v.y - v.h * 0.25, 68, 62, '#ffba5c', 0.7);
        ring(v.x, v.y - v.h * 0.25, 6, 8, cream);
      }
    glow(671, 462, 583, 367, '#ffcc8b', 0.55);
  } else glow(529, 289, 671, 492, '#fff2ba', 0.24);
  const edge = g.createRadialGradient(700, 408, 284, 700, 408, 846);
  edge.addColorStop(0, '#37212700');
  edge.addColorStop(1, dark ? '#101437c7' : '#3e1d246e');
  g.fillStyle = edge;
  g.fillRect(0, 0, 1440, 810);
  // Depth of field also applies to printed marks on the ground.
  const lens = canvas(1440, 810),
    l = lens.getContext('2d');
  l.filter = 'blur(6px)';
  l.drawImage(c, 0, 0);
  l.filter = 'none';
  const mask = l.createLinearGradient(0, 0, 0, 810);
  ['#000', '#0000', '#0000', '#000'].forEach((v, i) =>
    mask.addColorStop([0, 0.34, 0.74, 1][i], v),
  );
  l.globalCompositeOperation = 'destination-in';
  l.fillStyle = mask;
  l.fillRect(0, 0, 1440, 810);
  g.drawImage(lens, 0, 0);
  return c.toDataURL('image/webp', 0.91);
}
