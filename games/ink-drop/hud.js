import { tr } from './lang.js';
import { receipt, pressure } from './pressure';
import './pressure.css';

export function createHud(palette) {
  const all = (s) => [...document.querySelectorAll(s)];
  const wells = all('.well'),
    warnings = all('.warning'),
    messages = all('.message'),
    previews = all('.preview div'),
    swaps = all('.swap'),
    nextNames = all('.next-name');
  const lead = document.querySelector('#lead'),
    clock = document.querySelector('#time'),
    wins = document.querySelector('#wins');
  const last = [],
    remaining = [];
  const arena = document.querySelector('#arena');
  const lanes = all('.route');
  const outcomes = all('.receipt');
  let previous = 0,
    overtook = 0;
  function announce(i, text, style = '') {
    const el = messages[i];
    el.dataset.style = style;
    el.textContent = text;
    remaining[i] = 1100;
    el.getAnimations().forEach((animation) => {
      animation.currentTime = 0;
      animation.play();
    });
  }
  function render(boards, left, dt, players, impacts) {
    const seconds = Math.ceil(left / 1000);
    const time =
      seconds === 60 ? '1:00' : '0:' + String(seconds).padStart(2, '0');
    if (clock.textContent !== time) clock.textContent = time;
    const heat = Math.floor(pressure(boards, left) * 4);
    if (arena.dataset.heat !== String(heat)) arena.dataset.heat = heat;
    const diff = boards[0].score - boards[1].score;
    const side = Math.sign(diff);
    overtook = side * previous < 0 ? 1400 : overtook - dt;
    if (side) previous = side;
    const label = diff
      ? (diff > 0 ? '◀ ' : '') +
        (overtook > 0
          ? tr`反超 ${Math.abs(diff)}`
          : tr`領先 ${Math.abs(diff)}`) +
        (diff < 0 ? ' ▶' : '')
      : tr('平手');
    if (lead.textContent !== label) {
      lead.textContent = label;
      lead.className = diff > 0 ? 'blue' : diff < 0 ? 'pink' : '';
    }
    boards.forEach((b, i) => {
      const flight = impacts.findLast((p) => p.side === i && p.event.sent);
      const sent = flight?.event.sent;
      const arrow = (i ? '◀' : '▶').repeat(Math.min(3, sent || 0));
      const route = sent ? arrow + ' ' + tr`${sent} 行` : '';
      if (lanes[i].textContent !== route) lanes[i].textContent = route;
      if (flight) {
        const t = Math.max(0, Math.min(1, (flight.age - 100) / 230));
        lanes[i].style.setProperty('--travel', (i ? 1 - t : t) * 100 + '%');
      }
      const resolved = impacts.findLast(
        (p) => p.side === i && (p.event.blocked || p.event.rise),
      );
      const result = resolved ? receipt(resolved.event) : '';
      if (outcomes[i].textContent !== result) outcomes[i].textContent = result;
      wells[i].classList.toggle('ahead', side === (i ? -1 : 1));
      if ((remaining[i] -= dt) <= 0 && messages[i].textContent)
        messages[i].textContent = '';
      const danger = b.grid.slice(0, 4).some((row) => row.some(Boolean));
      wells[i].classList.toggle('danger', danger);
      const warning = b.pending
        ? tr`⚠來襲${b.pending}行`
        : danger
          ? tr('⚠ 即將堆頂')
          : '';
      if (warnings[i].textContent !== warning)
        warnings[i].textContent = warning;
      const canSwap = i < players && !b.swapped && !b.dead;
      const title =
        'NEXT' +
        (canSwap
          ? ' · ' + tr('換 ×1')
          : i < players && b.swapped
            ? ' · ' + tr('已換')
            : document.body.classList.contains('solo')
              ? ''
              : ' ' + (i + 1));
      if (nextNames[i].textContent !== title) nextNames[i].textContent = title;
      nextNames[i].classList.toggle('spent', i < players && b.swapped);
      if (swaps[i].hidden === canSwap) swaps[i].hidden = !canSwap;
      if (last[i] === b.next) return;
      last[i] = b.next;
      const box = previews[i];
      box.style.gridTemplateColumns = 'repeat(' + b.next[0].length + ',1fr)';
      box.innerHTML = b.next
        .flat()
        .map((v) =>
          v
            ? '<i style="background:#' +
              palette[v].toString(16).padStart(6, '0') +
              '"></i>'
            : '<span></span>',
        )
        .join('');
    });
  }
  return {
    announce,
    render,
    reset() {
      previous = overtook = 0;
      last.length = 0;
      messages.forEach((el) => (el.textContent = ''));
    },
    score(tally) {
      wins.innerHTML =
        '<span class="blue">' +
        tally[0] +
        '</span> : <span class="pink">' +
        tally[1] +
        '</span>';
    },
  };
}
