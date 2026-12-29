import { nightMotion } from './night-motion';
import { directions } from './directions';
import { propURL } from './props';
import './acting.css';

// The stage is measured in percentages; motion is relative to a paper
// figure's bottom edge, independently of the page-opening hinge.
function pose(track, time) {
  let start = [0, track.x, track.y, 0, 1, 1];
  for (const [end, x, y, angle = 0, size = 1, opacity = 1] of track.keys) {
    const target = [end, x, y, angle, size, opacity];
    if (time < end) {
      const u = Math.max(0, (time - start[0]) / (end - start[0]));
      const mix = u * u * (3 - 2 * u);
      return target.map((v, i) => start[i] + mix * (v - start[i]));
    }
    start = target;
  }
  return start;
}
const clamp = (t) => Math.max(0, Math.min(t, 1));
function detail(node, name, book, page) {
  if (
    name === 'window' &&
    ((book === 1 && page === 1) || (book === 13 && page === 2))
  ) {
    const shutters = document.createElement('div');
    shutters.className = 'shutters';
    shutters.innerHTML = '<i></i><i></i>';
    node.append(shutters);
    return (t) => {
      const open = clamp((t - (book === 1 ? 2.23 : 1)) / 0.46);
      shutters.style.setProperty('--opening', open * 119 + 'deg');
    };
  }
  if (book === 1 && page === 1 && ['rabbit', 'bear', 'fox'].includes(name)) {
    const hand = document.createElement('i');
    hand.className = 'hand ' + name;
    node.append(hand);
    return (t) => {
      hand.style.transform =
        'rotate(' +
        (64 - 85 * clamp((t - 2) / 0.34) + 51 * clamp((t - 2.7) / 0.3)) +
        'deg)';
    };
  }
  if (book === 1 && page === 2 && ['rabbit', 'bear', 'fox'].includes(name)) {
    const hands = [-1, 1].map((sign) => {
      const hand = document.createElement('i');
      hand.className = 'hand ' + name;
      node.append(hand);
      return { hand, sign };
    });
    return (t) =>
      hands.forEach(({ hand, sign }) => {
        hand.style.transform =
          'rotate(' +
          (sign * (18 + 15 * Math.sin(t * 32)) * (1 - clamp(t)) +
            35 * clamp((t - 1) * 2)) +
          'deg)';
      });
  }
}
export function popups(book, page, pal, trip) {
  const deck = document.createElement('div');
  deck.className = 'paper-stage directed';
  deck.dataset.scene = book + '-' + (page + 1);
  deck.setAttribute('aria-hidden', 'true');
  const cast = [...directions(book, page)];
  const moves = [];
  // Shared story characters and the child's guide are separate roles.
  const guide = { 月兔: 'rabbit', 小熊: 'bear', 小狐狸: 'fox' }[pal];
  if (guide && (book !== 1 || !cast.some((a) => a.name === 'rabbit'))) {
    cast.push({
      name: guide,
      x: 11,
      y: 91,
      h: 20,
      keys: [
        [0.22, 11, 91, 14],
        [0.54, 11, 91, -8],
        [0.88, 11, 91],
      ],
    });
  }
  for (const [index, actor] of cast.entries()) {
    let { name, x, y, h } = actor;
    if (guide && book === 1 && name === 'rabbit') name = guide;
    const stand = document.createElement('div');
    stand.className = 'stand';
    stand.dataset.actor = name;
    if (y < 79 || actor.keys.length) stand.classList.add('moving');
    const w = Math.min(40, h * 0.68);
    stand.style.cssText =
      '--x:' +
      x +
      '%;--y:' +
      (100 - y) +
      '%;--w:' +
      w +
      '%;--h:' +
      h +
      '%;--i:' +
      Math.min(index, 4);
    const cut = new Image();
    cut.alt = '';
    cut.src = propURL(name === 'swanLeft' ? 'swan' : name);
    cut.draggable = false;
    stand.append(cut);
    const extra = detail(stand, name, book, page);
    deck.append(stand);
    if (!actor.keys.length && !extra) continue;
    moves.push((t) => {
      const [, px, py, angle, size, opacity] = pose(actor, t);
      const center = ['gear', 'rotor', 'yarn'].includes(name);
      stand.style.transformOrigin = center ? '50% 50%' : '50% 100%';
      stand.style.transform =
        'translate(' +
        ((px - x) * 100) / w +
        '%,' +
        ((py - y) * 100) / h +
        '%) rotate(' +
        angle +
        'deg) scale(' +
        size +
        ')';
      stand.style.opacity = opacity;
      extra?.(t);
    });
  }
  // Fit the final gesture into the remaining narration, including short single-line pages.
  const end = Math.max(...cast.flatMap((a) => a.keys.map((k) => k[0])));
  const perform = nightMotion(book, page, deck, end);
  const sail = trip ? paperBoat(deck,trip) : null;
  const seek = (t, count, score) => {
    const moment = perform(score);
    sail?.(score);
    if (score) return moves.forEach(fn => fn(moment));
    if (end > count && t > count - 1) t += (t - count + 1) * (end - count);
    moves.forEach((fn) => fn(t));
  };
  seek(0);
  return { deck, seek };
}

// The fixed leaf covers half the new panorama. The rotating sheet carries the
// outgoing print on the front and the other half of the incoming print on its back.
export function turn(previous, current, backwards) {
  const book = document.createElement('div');
  book.className = 'book-turn' + (backwards ? ' backwards' : '');
  const leaf = document.createElement('div');
  leaf.className = 'turning';
  const face = (type, print) => {
    const side = document.createElement('div');
    side.className = type;
    const picture = print.cloneNode();
    picture.removeAttribute('id');
    const frame = document.createElement('div');
    frame.append(picture);
    side.append(frame);
    return side;
  };
  leaf.append(face('recto', previous), face('verso', current));
  book.append(face('fixed-page', previous), leaf);
  leaf.onanimationend = (e) => {
    if (e.target === leaf) book.remove();
  };
  return book;
}

// A folded skiff carries the guide in front of the original cast.
function paperBoat(deck, profile) {
  const boat = document.createElement('div');
  boat.className = 'skiff';
  boat.innerHTML = `<img alt=""><svg viewBox="0 0 120 100">
    <path fill="#c07b35" d="M3 56 59 73 117 56 94 91H27Z"/>
    <path fill="#fff1c9" d="M30 68 61 20 87 70Z"/>
    <path fill="#eeb76e" d="M61 20 61 73 87 70Z"/>
    <path fill="#963e27" d="M3 56 94 91H27Z"/>
    <path fill="#e0884d" stroke="#ffdf98" stroke-width="1.6" d="M117 56 27 91H94Z"/>
    <path fill="#fff2bb" d="m81 73 2 5 5 1-5 2-2 5-1-5-6-2 6-1Z"/>
    <path fill="none" stroke="#ffe4a2" d="M5 57 59 78 M24 96 Q56 100 101 95"/>
  </svg><i></i>`;
  boat.firstChild.src = propURL({月兔:'rabbit',小熊:'bear',小狐狸:'fox'}[profile.pal]);
  deck.append(boat);
  const spark = boat.lastChild;
  return score => {
    const { action, fraction:f=0, mood, time=0 } = score || {};
    const wave = Math.sin(f*Math.PI);
    const swell = action === 'feeling' && mood === 2 ? 2.5 : 1;
    const reach = action === 'quest' ? 13 : action === 'sail' ? 31 : 4;
    const bob = action ? wave : Math.sin(time*1.5)*.12;
    boat.style.transform = 'translate('+reach*bob+'%,'+(-8*bob*swell)+'%) rotate('+bob*6*swell+'deg)';
    boat.firstChild.style.transform = 'rotate('+(action === 'hand' ? 18 : 7)*bob+'deg)';
    boat.children[1].style.transform = 'scaleX('+(action==='fold' ? 1-.65*wave : 1)+')';
    spark.style.opacity = action==='feeling' || action==='home' ? String(wave) : '0';
    spark.style.transform = 'translateY('+(-wave*130)+'%) scale('+(1+wave)+')';
    spark.style.background = ['#ffe87a','#b8ecff','#ff9866','#ffafcf','#ffebc7'][mood] || '#fff';
  };
}
