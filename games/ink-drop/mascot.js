import { tr } from './lang.js';
const labels = {
  lead: '領先',
  rise: '受擊',
  flip: '反超',
  proud: '連勝',
  revenge: '再戰',
  idle: '待命',
  focus: '專注',
  rush: '衝刺',
  attack: '進攻',
  counter: '反擊',
  block: '守住',
  danger: '警戒',
  win: '勝利',
  loss: '落敗',
  clear: '消行',
  draw: '平手',
};

const eyes = {
  focus: 'M17 22h6m6 0h6M20 22v4m12-4v4',
  rush: 'M15 20l8 4m14-4-8 4M19 25h3m8 0h3M24 30h4',
  idle: 'M18 22v5m16-5v5',
  attack: 'M15 21l7 3m15-3-7 3M20 25v2m12-2v2',
  counter: 'M15 21l7 3m15-3-7 3M20 25v2m12-2v2M24 29h4',
  block: 'M16 24h6m8 0h6',
  danger: 'M15 22l6-3m10 0 6 3M19 25v2m14-2v2M24 30q2-4 4 0',
  win: 'M15 25l4-4 4 4m6 0 4-4 4 4M23 28q3 5 6 0',
  loss: 'M16 21l6 6m-6 0 6-6m8 0 6 6m-6 0 6-6',
  clear: 'M16 24l4-3 3 3m10-2v5',
  draw: 'M16 23h5m10 0h5m-12 5h4',
};

// A winged courier and a cat pilot. Keep the visor readable at HUD size.
export function portrait(i) {
  const shell = i
    ? '<path d="M6 23 7 2 20 10H32L45 2 46 23Z"/><path fill="#9a295e" d="M10 7 17 12 10 16ZM42 7 35 12 42 16Z"/>'
    : '<path d="M23 11V5h6v6M9 18 0 13 3 26 11 31M43 18 52 13 49 26 41 31"/>';
  return `<svg class="pilot" viewBox="0 0 52 40" role="img" aria-label="${tr('待命')}">
 ${shell}
 <rect x="6" y="9" width="40" height="30" rx="${i ? 15 : 10}"/>
 <path d="M9 27Q26 40 43 27V32Q26 45 9 32Z" fill="#050c38" opacity=".32"/>
 ${i ? '<path d="M13 11h7l3-6 5 10 3-6 2 2h6" stroke="#481239" fill="none" stroke-linejoin="round" stroke-width="3.5"/><path d="M13 11h7l3-6 5 10 3-6 2 2h6" stroke="white" fill="none" stroke-linejoin="round" stroke-width="1.8"/>' : '<path d="M26-3 29 3 36 4 31 9 32 16 26 13 20 16 21 9 16 4 23 3Z" fill="#ffda45" stroke="#7a450b" stroke-width="1.2"/>'}
 <rect x="10" y="16" width="32" height="17" rx="8" fill="#090c20"/>
 ${i ? '<path d="M12 27h5v2h-5zm23 0h5v2h-5z" fill="#ff699e"/>' : ''}
 <path class="eyes" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.4" d="${eyes.idle}"/>
 <path class="gesture" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"/>
 <path class="glove" stroke="#07132d" stroke-width="1.4" fill="currentColor"/>
 <g class="badge" stroke="#090c20" stroke-width="2" stroke-linejoin="round">
 <path class="shield" fill="#5affcd" d="M42 21 51 24V30Q51 36 42 40Q33 36 33 30V24Z"/>
 <path class="bolt" fill="#ffde56" d="M43 17H51L45 26H52L38 40 41 31H34Z"/>
 </g></svg>`;
}
export function poseFor(board, side, outcome, impacts, heat = 0) {
  if (outcome !== null)
    return outcome < 0 ? 'draw' : outcome === side ? 'win' : 'loss';
  const hit = impacts.findLast((p) => p.side === side && p.event.lines)?.event;
  if (hit?.blocked) return hit.sent ? 'counter' : 'block';
  if (hit?.sent) return 'attack';
  if (board.pending || board.grid.slice(0, 4).some((row) => row.some(Boolean)))
    return 'danger';
  return hit ? 'clear' : heat >= 0.7 ? 'rush' : heat >= 0.32 ? 'focus' : 'idle';
}

// Full-size stage figure: same head, eyes and gestures over a drawn torso.
export function figure(i) {
  const body = i
    ? '<g class="torso"><path d="M39 58q15 3 13-9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M15 38h22l5 23q-16 8-32 0Z"/><path d="M15 38h22l2 9q-13 6-26 0Z" fill="#050c38" opacity=".35"/><path d="M17 52h5l2-4 4 8 2-4h5" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"/><path d="M15 62v6h8v-5M29 63v5h8v-6"/></g>'
    : '<g class="torso"><path d="M14 38h24l3 22q-15 6-30 0Z"/><path d="M14 38h24l1 9q-13 6-26 0Z" fill="#050c38" opacity=".35"/><path d="M26 47l2 4 4 .6-3 3 .8 4.4L26 57l-3.800 2 .8-4.400-3-3 4-.6Z" fill="#ffda45"/><path d="M13 61v7h10v-6M29 62v6h10v-7"/><path d="M12 41l-5 13M40 41l5 13" stroke="#ffda45" stroke-width="1.6"/></g>';
  return portrait(i)
    .replace('viewBox="0 0 52 40"', 'viewBox="-8 -10 68 82"')
    .replace(
      'class="pilot"',
      'class="pilot figure" style="fill:url(#lit-' + (i ? 'pink' : 'blue') + ')"',
    )
    .replace(/(role="img" aria-label="[^"]*">)/, '$1' + body);
}

// NOVA salutes and holds formation. PULSE leads with her paws.
const looks = {
  lead: [
    'M16 23l4-3 3 3m7 0 3-3 3 3M23 27q3 4 7 0',
    'M15 23l6-2m10 0 5 2M22 26q2 5 5 1q3 3 5-2',
  ],
  rise: [
    'M16 20l6 4-6 2m20-6-6 4 6 2M23 30q3-5 6 0',
    'M17 21l5-2m8 0 5 2M19 24v3m14-3v3M24 27h4v3h-4Z',
  ],
  block: [
    'M16 20l6 2m8 0 6-2M20 24h1m10 0h1M23 27q4 4 7 0',
    'M16 25l4-4 3 3m7-1h6M22 27q3 4 5 0q3 4 5-1',
  ],
  flip: [
    'M16 24l4-4 3 3m6 0 3-3 4 4M22 27q4 6 8 0Z',
    'M15 23l6-3m10 1 4 4M20 24h1m2 3q4 5 9-1Z',
  ],
  loss: [
    'M16 23l5-2m10 0 5 2M19 26v2m14-2v2M24 29q2-3 4 0',
    'M16 20l6 5m0-5-6 5m14-5 6 5m0-5-6 5M23 30l3-3 4 3',
  ],
  win: [eyes.win, 'M16 23l4-3 3 3m7 0 3-3 3 3M21 26q3 6 6 1q3 5 6-1'],
  revenge: [eyes.rush, eyes.attack],
};
const hands = {
  lead: [
    [3, 31, 43, 13],
    [6, 34, 41, 26],
  ],
  rise: [
    [1, 9, 51, 9],
    [11, 23, 41, 23],
  ],
  block: [
    [14, 32, 43, 23],
    [5, 13, 40, 28],
  ],
  flip: [
    [1, 5, 50, 5],
    [4, 27, 48, 5],
  ],
  loss: [
    [5, 39, 47, 39],
    [14, 28, 38, 28],
  ],
  revenge: [
    [9, 28, 43, 28],
    [3, 16, 49, 16],
  ],
  win: [
    [3, 14, 49, 14],
    [3, 4, 49, 4],
  ],
};
function gesture(el, pose, i) {
  const points = hands[pose]?.[i];
  let arms = '',
    gloves = '';
  if (points)
    for (let j = 0; j < 2; j++) {
      const x = points[j * 2],
        y = points[j * 2 + 1];
      arms += 'M' + (j ? 43 : 9) + ' 32L' + x + ' ' + y;
      gloves += 'M' + (x - 5) + ' ' + y + 'a5 5 0 1 0 10 0a5 5 0 1 0 -10 0';
    }
  el.querySelector('.gesture').setAttribute('d', arms);
  el.querySelector('.glove').setAttribute('d', gloves);
}
export function dress(el, pose, style, i) {
  el.dataset.pose = pose;
  el.setAttribute('aria-label', tr(labels[pose]));
  el.querySelector('.eyes').setAttribute('d', looks[style]?.[i] ?? eyes[style]);
  gesture(el, style, i);
}
export function faces(streak = 0) {
  let last = 0,
    flipUntil = -1;

  const portraits = ['blue', 'pink'].map((side) => [
    ...document.querySelectorAll('.' + side + ' .pilot'),
  ]);
  const captions = document.querySelectorAll('.record .reaction');
  const calls = document.querySelectorAll('.stats .callout');
  const poses = [];
  return (boards, outcome, impacts, heat, time) => {
    const diff = boards[0].score - boards[1].score;
    const sign = Math.sign(diff);
    if (time !== null && sign) {
      if (last && last !== sign) flipUntil = time + 950;
      last = sign;
    }
    boards.forEach((b, i) => {
      let pose = poseFor(b, i, outcome, impacts, heat);
      const ahead = diff * (i ? -1 : 1);
      const hit = impacts.findLast((p) => p.side === i)?.event;
      if (outcome === null) {
        if (hit?.rise) pose = 'rise';
        else if (hit?.blocked) pose = 'block';
        else if (time !== null && time < flipUntil && ahead > 0) pose = 'flip';
        else if (time !== null && time < 2200 && Math.abs(streak) >= 2)
          pose = streak * (i ? -1 : 1) > 0 ? 'proud' : 'revenge';
        else if (
          ahead >= 100 &&
          !['danger', 'attack', 'counter'].includes(pose)
        )
          pose = 'lead';
      }
      const style = pose === 'proud' ? 'lead' : pose;
      if (poses[i] === pose) return;
      poses[i] = pose;
      calls[i].textContent = captions[i].textContent =
        pose === 'idle'
          ? ''
          : pose === 'proud'
            ? tr`${Math.abs(streak)}連勝`
            : pose === 'revenge'
              ? i
                ? tr('不服！')
                : tr('再戰')
              : tr(labels[pose]);
      for (const el of portraits[i]) dress(el, pose, style, i);
    });
  };
}
