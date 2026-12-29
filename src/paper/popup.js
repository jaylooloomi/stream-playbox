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
export function popups(book, page, pal) {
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
  const seek = (t, count, score) => {
    const moment = perform(score);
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
