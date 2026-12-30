import qrcode from 'qrcode-generator';
import { tr } from './lang.js';
const $ = (id) => document.getElementById(id);
const reactions = ['👏', '🎲', '🌙', '🔥'];
let last = 0,
  timer;
export function react(id) {
  if (!Number.isInteger(id) || !reactions[id]) return;
  $('mood').textContent = reactions[id];
  clearTimeout(timer);
  timer = setTimeout(() => ($('mood').textContent = ''), 2400);
}
export function initLive(send) {
  $('qr').onclick = () => {
    const code = qrcode(0, 'M');
    code.addData($('invite').value);
    code.make();
    $('scan').src = code.createDataURL(5, 20);
    $('code').showModal();
  };
  for (const [id, icon] of reactions.entries()) {
    const b = document.createElement('button');
    b.textContent = icon;
    b.onclick = () => {
      if (Date.now() - last < 1800) return;
      last = Date.now();
      send({ type: 'emote', id });
      react(id);
    };
    $('reactions').append(b);
  }
}
export function lobby(invite, ready, playing) {
  $('qr').hidden = !invite;
  if (!invite) $('code').close();
  $('ready').hidden = !ready;
  $('reactions').hidden = !playing;
  $('export').hidden = !playing;
}
export function exportReplay(history) {
  const a = document.createElement('a');
  a.download = 'duskwood-replay.json';
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 1, history })], {
      type: 'application/json',
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function audience(s, choices) {
  if (s.round !== 3 || s.intervention || s.win || !choices.size) return '';
  s.intervention = true;
  const counts = [0, 0, 0];
  for (const n of choices.values()) counts[n]++;
  const i = counts.indexOf(Math.max(...counts));
  if (counts.lastIndexOf(counts[i]) !== i) return '';
  if (i === 0) s.danger = [];
  if (i === 1) for (const u of s.units) u.shield = true;
  if (i === 2) for (const u of s.units) u.empowered = true;
  return tr(['清除紫格', '全員護盾', '全員下擊強化'][i]);
}
