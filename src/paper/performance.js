import { propURL } from './props';
import { shot, wings } from './scenery';
import { frameScene } from './film';
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
const percent = (x) => x + '%';
const fur = {
  child: '#ebbb8b',
  girl: '#f5bd87',
  grandma: '#eed2a3',
  bear: '#ca874a',
  rabbit: '#fff1cb',
  fox: '#ed8032',
  cat: '#ed9b44',
};

// Joint coordinates are in the same 100 x 100 stage as the prop anchors.
// A separate forearm meets the object at its moving pivot, including handoffs.
function limb(deck, name, side) {
  if (!fur[name]) return () => {};
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.classList.add('joint');
  svg.innerHTML = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path stroke="#7c461f" stroke-width="4.1"/><path stroke="${fur[name]}" stroke-width="3.4"/>
    <path stroke="#fff6ce" stroke-width=".52"/></g><circle r="2" fill="${fur[name]}" stroke="#a36b32" stroke-width=".44"/>`;
  deck.append(svg);
  const paths = svg.querySelectorAll('path'),
    hand = svg.lastElementChild;
  return (x, y, tx, ty, fold = 2) => {
    const dx = tx - x,
      dy = ty - y,
      reach = Math.min(1, 13 / Math.max(1, Math.hypot(dx, dy * 0.73)));
    const hx = x + dx * reach,
      hy = y + dy * reach;
    const d = `M${x} ${100 - y} Q${x + side * 3} ${100 - (hy + y) / 2 + fold} ${hx} ${100 - hy}`;
    paths.forEach((p) => p.setAttribute('d', d));
    hand.setAttribute('cx', hx);
    hand.setAttribute('cy', 100 - hy);
  };
}

export function perform(book, page, deck, active, other, item, sign, scene) {
  const plan = shot(book, page),
    verb = plan[6],
    { actor, partner, prop } = scene;
  deck.dataset.verb = verb;
  deck.dataset.place = plan[0];
  wings(deck, plan);
  const reach = limb(deck, book === 1 && page === 5 ? null : actor, sign),
    receive = limb(deck, partner, -sign);
  if (book === 3 && [17, 19].includes(page))
    item.insertAdjacentHTML('beforeend', '<i class="caterpillar"></i>');
  const fx = document.createElement('div');
  fx.className = 'gesture-fx';
  const symbols = {
    pour: '•••',
    sing: '♪♫♬',
    sleep: 'zzz',
    light: '✶✧✦',
    laugh: '✧✦✧',
    cry: '◝◝◝',
    knock: '✦✴✦',
    blow: '﹏﹏﹏',
    splash: '◜◝◜',
    write: '﹏﹏﹏',
    hug: '♥♥♥',
    shiver: '⌇⌇⌇',
  };
  fx.innerHTML = [...(symbols[verb] || '')].map((s) => '<i>' + s + '</i>').join('');
  deck.append(fx);
  const h = parseFloat(active.style.getPropertyValue('--h'));
  const k = other ? parseFloat(other.style.getPropertyValue('--h')) : 0;
  const door = prop === 'window' || prop === 'gate';
  const mirror = (x) => 50 + sign * (x - 50);
  const move = (el, x, y) => {
    el.style.left = percent(mirror(x));
    el.style.bottom = percent(y);
  };
  const rotate = (el, r) => (el.style.transform = 'rotate(' + sign * r + 'deg)');
  const hood = book === 5 && prop === 'cap';
  const pillow = book === 1 && (page === 5 || page === 6);

  if (verb === 'open' && prop === 'letter')
    item.insertAdjacentHTML('beforeend', '<i class="envelope-flap"></i>');
  const extinguish = book === 5 && verb === 'blow' && prop === 'flame';
  const candle = extinguish ? document.createElement('img') : null;
  if (candle) {
    candle.alt = '';
    candle.src = propURL('candle');
    candle.className = 'wick';
    item.append(candle);
  }
  const corner = book === 1 && [0, 1, 4, 15, 17, 19].includes(page);
  if (corner) {
    const cushion = document.createElement('div');
    cushion.className = 'worry-pocket';
    cushion.innerHTML = '<img alt="" src="' + propURL('pillow') + '"><i></i>';
    if ([4, 19].includes(page)) item.append(cushion);
    else if (page === 1) other.append(cushion);
    else deck.append(cushion);
  }
  const fruit = book === 10 && page === 1;
  if (fruit) {
    const share = document.createElement('div');
    share.className = 'orchard';
    share.innerHTML = Array.from(
      { length: 12 },
      (_, i) => '<img alt="" style="--order:' + i + '" src="' + propURL('apple') + '">',
    ).join('');
    deck.append(share);
  }
  const atmosphere = plan.includes('petals')
    ? 'petals'
    : plan.includes('rain')
      ? 'rain'
      : plan[0] === 'snow'
        ? 'snow'
        : plan.includes('waves')
          ? 'waves'
          : plan.includes('sparks')
            ? 'sparks'
            : '';
  const air = [];
  if (atmosphere) {
    const field = document.createElement('div');
    field.className = 'breeze ' + atmosphere;
    for (let i = 0; i < 10; i++) {
      const fleck = document.createElement('i');
      fleck.style.left = percent((page * 13 + 29 * i) % 96);
      field.append(fleck);
      air.push(fleck);
    }
    deck.querySelector('.cut-wings').append(field);
  }
  const birds = [];
  for (const el of [active, other]) {
    if (!el) continue;
    const role = el.dataset.actor;
    if (['swan', 'swanLeft', 'duck', 'bird'].includes(role)) {
      const feather = document.createElement('i');
      feather.className = 'feathers';
      if (role === 'swanLeft' || el.firstChild.style.scale.startsWith('-'))
        feather.classList.add('facing');
      el.append(feather);
      birds.push(feather);
    }
    if (role === 'train') el.insertAdjacentHTML('beforeend', '<i class="chimney"></i>');
  }
  const steam = [...deck.querySelectorAll('.chimney')];
  const second = book === 1 && [7, 13].includes(page) ? limb(deck, actor, -sign) : null;
  const frame = frameScene(deck, active, other, sign, plan);
  return (u, breath, seconds, phrase) => {
    frame(u,seconds);
    const t = smooth((u - 0.09) / 0.74),
      arc = Math.sin(t * Math.PI),
      beat = Math.sin(6 * Math.PI * t),
      tap = Math.abs(beat);
    const handoff = smooth((u - 0.32) / 0.37);
    let x = other ? 29 : 34,
      y = 12 + breath * 0.75,
      ox = 71,
      oy = 14,
      angle = breath * 1.6;
    let px = 50,
      py = 22,
      rot = 0,
      scale = 0.8,
      armX = 0,
      armY = 0,
      open = 0;
    let hold = false,
      accept = false,
      alpha = 1;
    switch (verb) {
      case 'pocket':
        x += 6 * t;
        px = 42 + 17 * t;
        py = 32 + 6 * arc - 9 * t;
        scale = 0.78 - 0.56 * t;
        hold = true;
        break;
      case 'push':
        x += 10 * t + tap * 2;
        px = x + 14;
        py = 20 + tap * 3;
        angle += 12 * tap;
        hold = true;
        ox += 5 * t;
        break;
      case 'pull':
        x += 7 * (1 - t);
        px = x + 12;
        py = 23 + 5 * arc;
        angle -= 13 * arc;
        hold = true;
        break;
      case 'knock':
        x += 6 * arc;
        armX = 12 + 4 * tap;
        armY = 26 + tap * 4;
        angle += 6 * tap;
        py = 31;
        break;
      case 'toss':
      case 'offer':
        x += 6 * t;
        ox -= 6 * t;
        px = 42 + 16 * handoff;
        py = 23 + Math.sin(handoff * Math.PI) * (verb === 'toss' ? 29 : 6);
        hold = true;
        accept = true;
        break;
      case 'catch':
        px = 67 - 26 * t;
        py = 48 + 16 * arc - 23 * t;
        x += 6 * arc;
        y += 12 * arc;
        hold = true;
        break;
      case 'hug':
        x += 11 * t;
        ox -= 11 * t;
        angle += 8 * t;
        px = 50;
        py = 26 + 3 * t;
        hold = accept = true;
        scale = 0.66;
        break;
      case 'cry':
        angle += 9 * t;
        px = x + 5;
        py = y + h * 0.57 - 24 * t;
        scale = 0.22 + 0.24 * t;
        // Bring the paw to the cheek without covering the mouth.
        armX = 6 + 1.3 * beat;
        armY = h * 0.56 + tap;
        break;
      case 'laugh':
        y += 5 * tap;
        angle -= 11 * tap;
        armY = 12;
        armX = 1;
        px = 50 + beat * 2;
        py = 20 + tap * 5;
        break;
      case 'run':
      case 'chase':
      case 'sneak':
        x = 20 + 23 * t;
        ox = 64 + 15 * t;
        y += tap * (verb === 'sneak' ? 1 : 6);
        angle += 9 + beat * 4;
        armX = 8 + beat * 6;
        armY = 13 - 7 * beat;
        px = x + 18;
        py = 20 + arc * 4;
        break;
      case 'bow':
        angle += 20 * arc;
        armX = 11;
        armY = 8;
        px = 48;
        py = 18;
        break;
      case 'point':
        angle += 6 * arc;
        armX = 13;
        armY = 22 + 12 * t;
        py = 35 + 23 * t;
        px = 53;
        break;
      case 'fly':
        x = 21 + 29 * t;
        y += 24 * arc;
        angle += beat * 9;
        armX = 14;
        armY = 20 + beat * 12;
        py = 16 + 12 * t;
        px = 48 + 12 * t;
        break;
      case 'spin':
        rot = 360 * t;
        py = 26 + 6 * arc;
        px = 47 + 4 * beat;
        hold = true;
        angle += 6 * beat;
        if (actor === 'rotor' || actor === 'gear' || actor === 'yarn') angle = 540 * t;
        if (prop === 'pillow') rot = 180 * t;
        if (prop === 'beam') rot = beat * 19;
        if (book === 1 && page === 13) {
          scale = 0.27 + 0.7 * t;
          x += 7 * t;
          ox -= 7 * t;
          accept = true;
        }
        break;
      case 'splash':
        y += 15 * arc;
        angle = beat * 14;
        px = 48;
        py = 14 + tap * 9;
        scale = 0.55 + arc * 0.65;
        break;
      case 'plant':
        angle += 17 * arc;
        px = 44;
        py = 29 - 18 * t;
        hold = true;
        scale = 0.72 - 0.44 * t;
        break;
      case 'pour':
        angle += 29 * arc;
        py = 25 - 10 * t;
        armX = 13;
        armY = 24;
        break;
      case 'drink':
        px = x + 11 - 7 * arc;
        py = 19 + 15 * arc;
        rot = -28 * arc;
        hold = true;
        scale = 0.55;
        break;
      case 'write':
        px = x + 14 + 6 * t;
        py = 20 + 3 * tap;
        rot = 19 + beat * 12;
        angle += 9;
        hold = true;
        break;
      case 'read':
        x += 3 * t;
        angle += 6 * t;
        px = x + 9;
        py = 21 + 2 * arc;
        rot = beat * 5;
        hold = true;
        break;
      case 'blow':
        angle += 12 * arc;
        px = 42 + 21 * t;
        py = 33 + 18 * t;
        scale = 0.56 + 0.49 * t;
        armX = 8;
        armY = 23;
        break;
      case 'sing':
        angle -= 9 * tap;
        py = 30 + 32 * t;
        px = 43 + 10 * t;
        armX = 11;
        armY = 15 + tap * 10;
        break;
      case 'shiver':
        x += 1.5 * beat;
        angle += beat * 7;
        px = 44;
        py = 21 + tap;
        armX = -1;
        armY = 15;
        break;
      case 'sleep':
        angle += 25 * t;
        x += 5 * t;
        py = 15;
        armY = 15;
        armX = 1;
        break;
      case 'peek':
        x += 8 * arc;
        angle += 15 * arc;
        py = 26 + 4 * arc;
        armX = 6;
        armY = 25;
        break;
      case 'climb':
        x += 9 * t;
        y += 25 * t;
        angle += beat * 6;
        armX = 11;
        armY = 24 + beat * 11;
        py = 24;
        scale = 1.24;
        break;
      case 'sail':
        x = 23 + 19 * t;
        angle = beat * 6;
        y += beat * 2;
        px = x + 8;
        py = 10;
        scale = 1 + arc * 0.25;
        break;
      case 'fall':
        py = 66 - 51 * t;
        rot = 65 * t;
        px = 45 + 7 * arc;
        angle += 14 * t;
        break;
      case 'light':
        py = 33 + 16 * t;
        scale = 0.58 + 0.65 * t;
        armX = 11;
        armY = 23;
        alpha = 0.4 + 0.6 * t;
        break;
      case 'dance':
        y += tap * 9;
        angle += beat * 19;
        rot = -beat * 13;
        break;
      case 'carry':
        x = 20 + 20 * t;
        px = x + 11;
        y += tap * 2;
        py = y + 10;
        hold = true;
        break;
      case 'listen':
        angle += 11 * arc;
        armX = 4;
        armY = 24;
        rot = 18 * beat;
        py = 22 + arc * 6;
        break;
      case 'wave':
        armX = 8 + 6 * beat;
        armY = 27 + 5 * tap;
        angle += 4 * beat;
        py = 27 + 10 * arc;
        break;
      case 'open':
        x += 6 * arc;
        armX = 13;
        armY = 27;
        open = t;
        py = 28;
        scale = 0.58 + 0.54 * t;
        break;
      case 'fold':
        hold = true;
        px = 44;
        py = 23;
        rot = 36 * arc;
        item.style.scale = 1 - 0.61 * t + ' 1';
        break;
    }
    if (extinguish) {
      px = 50;
      py = 16;
      rot = 0;
      scale = 1.24;
      const out = smooth((u - 0.4) / 0.15);
      item.firstChild.style.opacity = String(1 - out);
      candle.style.opacity = String(out);
      deck.style.setProperty('--snuff', percent(19 * out));
    }
    if (prop === 'boat') {
      px = 40 + 20 * t;
      py = 13 + 2 * beat;
      scale = 0.9;
      rot = 5 * beat;
    }
    if (prop === 'moon' || prop === 'sun') {
      py = 50 + 15 * t;
      px = 43 + 11 * t;
      rot = 0;
      scale = 1.03;
    }
    if (book === 12 && page === 7) {
      x = 21 + 16 * t;
      px = 57;
      py = 12;
      scale = 1;
    }
    if (prop === 'beacon') {
      scale = 1.24;
      py = 20;
    }
    if (book === 18 && page === 13) {
      angle = t * 360;
      y += 22 * arc;
      active.style.transformOrigin = 'center';
    }
    if (book === 18 && page === 5) item.style.filter = 'hue-rotate(80deg)';
    if (book === 6 && page === 18) {
      x = 29 + 4 * t;
      ox = 71 - 4 * t;
    }
    if (book === 20 && [15, 17].includes(page)) {
      px = 36;
      py = 7;
      scale = 1.64;
      x = 30 + 7 * t;
      y = 15;
      angle = 6 * arc;
      active.style.clipPath = 'inset(0 0 ' + t * 21 + '% 0)';
      item.style.zIndex = '5';
    }
    if (book === 20 && [6, 7].includes(page)) {
      armX = 10;
      armY = 12;
    }
    if (verb === 'point' && prop === 'camera') {
      px = x + 11;
      py = y + 9 + arc * 8;
      hold = true;
    }
    if (verb === 'pull' && book === 4) ox -= 11 * t;
    if (book === 10 && page === 7) {
      px = 46 + 15 * t;
      py = 70 - (63 - k * 0.61) * t;
      scale = 0.58;
    }
    if (book === 16 && verb === 'hug') {
      x = 29 + 5 * t;
      ox = 71 - 5 * t;
      angle = 3 * arc;
    }
    if (book === 3 && page === 6) {
      px = 49 - 6 * arc;
      py = 19;
      scale = 1.14;
    }
    if (book === 1 && page === 3) {
      ox = 60 + 28 * t;
      oy = 14 + tap;
    }
    if (book === 1 && page === 11) {
      ox = 79;
    }
    if (book === 1 && page === 0) {
      px = 42 + 10 * t;
      py = 33 - 14 * t;
      alpha = 1 - smooth((t - 0.7) / 0.3);
    }
    if (book === 1 && page === 15) {
      px = 42 + 12 * handoff;
      py = 22 + arc * 9;
    }
    if (book === 1 && page === 17) {
      scale = 0.8 - 0.39 * t;
    }
    if (book === 10 && page === 4) {
      px = 40;
      py = 12;
      scale = 0.72;
      x = 28 + 9 * t;
      item.style.zIndex = 2;
    }
    if (book === 10 && page === 15) {
      py = 26 - 16 * t;
      alpha = 1 - smooth((t - 0.78) / 0.22);
    }
    if (book === 10 && page === 17) {
      px = 47 + 11 * t;
      py = 12;
      scale = 0.24 + 0.42 * t;
      item.style.filter = 'hue-rotate(80deg)';
    }
    if (fruit) deck.style.setProperty('--apples', 12 * t);
    if (book === 19 && page === 7) {
      py = 64 - 43 * t;
      alpha = 1 - smooth((t - 0.65) / 0.35);
    }
    if (book === 19 && page === 16) {
      armX = 13;
      armY = 18;
      ox = 69 - 19 * t;
      oy = 34 + 12 * arc;
      other.style.scale = String(1 - 0.54 * t);
    }
    if (verb === 'peek') {
      px = 55;
      py = 20;
      scale = 0.65;
    }
    if (book === 7) {
      if (page === 5 || page === 6) {
        ox = 55 + 20 * t;
        oy = 12 + tap;
        px = page === 5 ? 40 + 35 * t : ox;
        py = oy + 14 + 5 * arc;
        scale = 0.75;
        x = 26 + 18 * t;
      }
      if (page === 7 || page === 9) {
        x = page === 7 ? 30 - 12 * t : 29;
        ox = 67;
        px = x + (page === 9 ? 8 * beat : 0);
        y = 13 + 5 * arc;
        py = y + 16 + 3 * arc;
        scale = 0.74;
        angle = beat * 12;
        rot = angle;
      }
      if (page === 11) {
        px = x + 15;
        py = y + 14 + 6 * t;
        scale = 0.94;
      }
      if (page === 16) {
        px = 48 - 18 * t;
        py = 20 + 12 * t;
        scale = 0.78 - 0.43 * t;
      }
      if (page === 17) {
        px = 44 + 27 * t;
        py = 24 + 7 * arc;
      }
      if (page === 18) {
        px = 41 + 43 * t;
        py = 18 + 6 * t + beat;
        scale = 1 - 0.52 * t;
      }
    }
    if (book === 14 && page === 5) active.style.scale = String(1 - 0.87 * t);
    if (book === 14 && page === 13) y = 12 + 11 * arc;
    if (verb === 'carry') {
      py = y + 5;
      scale = 0.62;
    }
    if (verb === 'chase' && prop === 'tree6') {
      px = 61;
      py = 18;
      scale = 0.68;
      item.style.zIndex = '1';
    }
    if (verb === 'fly') {
      py = 29 + 38 * t;
      px = 38 + 24 * t;
      rot = beat * 18;
    }
    if (book === 3 && page === 1) {
      py = 35 + 31 * t;
      px = 48 + 17 * t;
      scale = 0.85;
    }
    if (book === 2 && [7, 13].includes(page) && prop === 'thorn') {
      px = x - 13 - (page === 13 ? 7 * t : 0);
      py = 13;
      scale = 0.55;
      rot = beat * 13;
    }
    if (book === 8 && page >= 18 && prop === 'sun') {
      px = 52;
      py = 49 + 18 * t;
      scale = 1.14;
    }
    if (book === 15 && page === 1) {
      y = 41 - 30 * t;
      py = 13;
      scale = 0.5;
      px = x + 10;
    }
    if (book === 15 && page === 18) {
      oy += 6 * tap;
      ox += beat * 5;
    }
    if (door) {
      px = 50;
      py = 57;
      scale = 0.9;
      if (verb === 'open' || verb === 'knock') {
        py = 32;
        scale = 0.9;
        x = 30 + 5 * arc;
      }
      item.style.setProperty('--opening', open * 122 + 'deg');
      if (verb === 'open') item.style.setProperty('--glow', open);
    }
    if (prop === 'gate') {
      py = 35;
      scale = 1.08;
      if (verb === 'open') {
        item.style.transformOrigin = 'left center';
        item.style.rotate = 'y ' + -open * 76 + 'deg';
      }
    }
    if (pillow) {
      x = 36;
      px = 37;
      py = 13;
      scale = 1.35;
      y = 9 + 23 * t;
      angle = beat * 6;
      active.style.clipPath = 'inset(0 0 ' + (page === 5 ? 85 - 36 * t : 48 * (1 - t)) + '% 0)';
      if (page === 5) y = 36 - h * 0.85 + 13 * t;
      if (page === 6) {
        y = 14 + 15 * t + 6 * arc;
        x -= 10 * t;
        px += 9 * t;
        py -= 3 * t;
      }
    }
    if (prop === 'beam') {
      py = 34;
      px = 53;
      rot = beat * 16;
      scale = 1;
      item.style.scale = sign + ' 1';
    }
    if (book === 13 && page === 11) {
      py = 13;
      rot = 19 + 4 * beat;
    }
    if (book === 13 && page === 18) alpha = 1 - t;
    if (book === 19 && page === 14) {
      px = 66;
      py = 56;
      x = 22 + 16 * t;
    }
    if (book === 4 && page === 10) {
      x = 30;
      y = 23;
      ox = 69 - 9 * t;
      px = 30;
      py = 13;
      scale = 1.6;
      open = 1;
      item.style.zIndex = 1;
      item.style.setProperty('--opening', '120deg');
      active.style.scale = '.71';
      armY = 22;
      armX = 8 + 4 * beat;
    }
    if (book === 11) {
      if (page === 10) {
        py = 58;
        px = 54;
        scale = 0.8;
      }
      if (page === 12) {
        py = 13;
        scale = 0.15 + 0.62 * t;
        px = 51;
      }
      if (page === 13) {
        y = 12;
        angle = beat * 3;
        active.style.scale = String(0.45 + 0.55 * t);
        px = 38;
        py = y + 22 * t;
        scale = 0.55 * t;
      }
      if (page === 15) {
        alpha = 1 - smooth(u / 0.45);
        py = 11;
      }
    }
    if (book === 12 && page === 7) x = 18 + 12 * t;
    if (book === 19 && page === 5) {
      item.style.zIndex = '1';
      py = 12;
      px = 54;
      rot = 0;
      scale = 1.28;
    }
    if (hood) {
      px = actor === 'dolphin' ? x : ox;
      py = actor === 'dolphin' ? y + 32 : oy + 31;
      scale = page === 7 ? 1 - t : 0.72;
    }
    if (actor === 'rotor' && verb !== 'spin') angle += 120 * t;
    if (actor === 'bird') y += 5 + 3 * beat;
    if (verb === 'light' || (verb === 'blow' && prop === 'star'))
      item.style.filter = 'drop-shadow(0 0 ' + t * 17 + 'px #ffbd37)';
    if (verb === 'pocket' && book === 1 && page === 17) {
      px = 41 + 10 * t;
      py = 29 - 10 * t;
    }
    // React to the actual localised caption onset, including an answer
    // from the second character, rather than looping at a fixed cadence.
    const nod = phrase > 0 && phrase < .76 ? Math.sin(Math.PI * phrase / .76) ** 2 : 0;
    if (['listen', 'laugh', 'sing', 'peek', 'wave'].includes(verb)) {
      angle += nod * 4;
      if (other) oy += nod * 1.1;
    }
    move(active, x, y);
    rotate(active, angle);
    if (other) {
      move(other, ox, oy);
      rotate(other, -arc * 5 - breath * 2);
    }
    move(item, px, py);
    item.style.transform = 'rotate(' + rot * sign + 'deg) scale(' + scale + ')';
    item.style.opacity = String(alpha);
    const sy = y + h * 0.35;
    const tx = hold ? px - 4 : x + (armX || 9),
      ty = hold ? py + 7 : y + (armY || 11 + arc * 5);
    reach(mirror(x + 4), sy, mirror(tx), ty);
    receive(
      mirror(ox - 4),
      oy + k * 0.34,
      mirror(accept ? px + 4 : ox - 8),
      accept ? py + 6 : oy + 12 + 4 * arc,
    );
    if (second)
      second(
        mirror(x - 4),
        sy,
        mirror(page === 7 ? x : 47 + beat * 2),
        page === 7 ? y + 10 : py + 6,
      );
    [...fx.children].forEach((el, i) => {
      const v = (u * 2 + i / 3) % 1;
      const low = ['splash', 'write'].includes(verb);
      el.style.left = percent(mirror((low ? px : x + 8) + (i - 1) * 5 + v * 4));
      el.style.bottom = percent((low ? py : y + h * 0.71) + (verb === 'cry' ? -1 : 1) * v * 19);
      if (verb === 'pour') {
        el.style.left = percent(mirror(44 + 6 * v));
        el.style.bottom = percent(48 - 28 * v);
      }
      el.style.opacity = String(Math.sin(v * Math.PI));
    });
    air.forEach((el, i) => {
      const v = (i * 0.3819 + u * (atmosphere === 'rain' ? 6 : 1.5)) % 1;
      const flutter = Math.sin(2 * Math.PI * v);
      el.style.top = percent(atmosphere === 'waves' ? 56 + (i % 5) * 2 : 65 * v);
      el.style.transform =
        atmosphere === 'waves'
          ? 'translateX(' + flutter * 65 + '%)'
          : atmosphere === 'rain'
            ? 'translateX(' + -26 * v + 'px) rotate(18deg)'
            : 'translateX(' + flutter * 13 + 'px) rotate(' + 360 * v + 'deg)';
      el.style.opacity = String(Math.sin(v * Math.PI) * 0.87);
    });
    for (const wing of birds) wing.style.rotate = beat * (verb === 'fly' ? 37 : 16) + 8 + 'deg';
    for (const cloud of steam) {
      const puff = (u * 4) % 1;
      cloud.style.transform =
        'translate(' + -115 * puff + '%,' + -160 * puff + '%) scale(' + (1 + puff) + ')';
      cloud.style.opacity = String(1 - puff);
    }
    deck.style.setProperty('--unfold', -174 * open + 'deg');
    deck.style.setProperty('--inch', percent(15 + 45 * t));
    deck.style.setProperty('--breeze', beat * 4 + 'deg');
    deck.style.setProperty('--drift', breath * 2 + '%');
  };
}
