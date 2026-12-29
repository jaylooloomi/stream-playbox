import { dots, clearDie, tossDie, duration } from './tableDie.js';
import { rollTurn } from './rules.js';
import { cue } from './audio.js';
import { tr } from './lang.js';

const el = (id) => document.getElementById(id);
const cube = el('cube');
const rotations = [
  [0, 0],
  [0, 90],
  [90, 0],
  [-90, 0],
  [0, -90],
  [0, 180],
];
for (const [i, [x, y]] of rotations.entries()) {
  const face = document.createElement('span');
  face.style.transform =
    'rotateX(' + x + 'deg) rotateY(' + y + 'deg) translateZ(19px)';
  for (let j = 0; j < 9; j++) {
    const pip = document.createElement('i');
    if (dots[i].includes(j)) pip.className = 'pip';
    face.append(pip);
  }
  cube.append(face);
}
let timer,
  turns = 0;
export function resetDice() {
  clearTimeout(timer);
  clearDie();
  cube.style.transition = 'none';
  cube.style.transform = 'rotateX(-15deg) rotateY(-24deg)';
  turns = 0;
  el('step').disabled = false;
}
export function throwDice(s, update, random) {
  if (s.rolling || !rollTurn(s, random)) return;
  s.rolling = true;
  el('toss').disabled = true;
  el('step').disabled = true;
  el('step').textContent = tr('擲骰中…');
  el('throw').textContent = tr('骰子滾動中');
  const [x, y] = rotations[s.roll - 1];
  turns += 720;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  cube.style.transition = reduced
    ? 'none'
    : 'transform .76s cubic-bezier(.16,.62,.35,1)';
  cube.style.transform =
    'rotateY(' + (turns - y) + 'deg) rotateX(' + (turns - x) + 'deg)';
  if (!reduced) tossDie(s);
  cue(reduced ? 'step' : 'dice', 31);
  timer = setTimeout(
    () => {
      s.rolling = false;
      el('step').disabled = false;
      update();
    },
    reduced ? 50 : duration,
  );
}
export function duelHud(s) {
  document.body.classList.toggle('duelling', !!s.duel);
  el('dice').hidden = !s.duel;
  if (!s.duel) return;
  const name = s.side ? tr('玩家 2 · 赤焰') : tr('玩家 1 · 霜月');
  document.body.style.setProperty('--side', s.side ? '#ff9379' : '#79eaff');
  el('turn').textContent = s.win ? tr(s.win) : name;
  el('hp').innerHTML = ['霜月', '赤焰']
    .map(
      (label, i) =>
        '<span style="color:' +
        (i ? '#ff947c' : '#89eaff') +
        '">' +
        tr(label) +
        ' ♥ ' +
        s.units.filter((u) => u.team === i).reduce((n, u) => n + u.hp, 0) +
        '</span>',
    )
    .join('　');
  el('throw').textContent = s.win
    ? tr('本局結束')
    : s.rolling
      ? tr('骰子滾動中')
      : s.roll
        ? tr`骰出 ${s.roll} 點 · 剩 ${s.ap} 行動`
        : tr`${name} 擲骰`;
  el('budget').textContent = s.win
    ? tr('再戰換新地圖')
    : s.roll && !s.rolling
      ? tr`剩餘攻擊 ${2 - s.attacks} 次`
      : tr('點擊或上滑擲骰');
  if (s.win) return;
  if (!s.roll) {
    el('note').textContent =
      s.round === 1 && s.first === s.side
        ? tr('隨機先手 · 擲骰後行動')
        : tr`請交給${name}`;
    el('step').textContent = tr('擲骰子');
  } else if (!s.rolling) {
    el('note').textContent +=
      s.attacks === 2 ? tr(' · 僅可移動') : tr(' · 點亮格移動或紅框攻擊');
    el('step').textContent = tr('結束回合');
  }
}
