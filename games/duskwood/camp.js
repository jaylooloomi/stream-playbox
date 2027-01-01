import { tr } from './lang.js';
import { loadRun, saveRun, offers, buy } from './expedition.js';
const roles = [
  '聖騎・每三回合護盾',
  '狂戰・生命≤4 傷害+2',
  '遊俠・射程4 破盾',
  '星術・距離≥3 傷害+1',
  '刺客・射程2，瞬移兩格',
  '德魯伊・走到樹旁回血1',
  '死靈・擊殺復活或治療同伴3',
  '祭司・每回合全隊回血1',
  '時術・每三回合行動+1',
  '馴獸・擲骰時狼咬鄰敵至最低1血',
  '煉金・命中後中毒兩輪',
  '命運・1/2 重擲取高',
].map((key) => tr(key));
const dice = [
  '疾風・1/2 行動+1',
  '鋼鐵・偶數護盾',
  '泉・奇數全隊回血1',
  '火・5/6 全隊下擊+1',
  '金・6 金幣+3',
  '月・1–3 全隊防紫格一次',
  '雷・4 行動+2',
  '虹・1 六種祝福',
].map((key) => tr(key));
const effects = [
  '回血2',
  '護盾',
  '金幣+1',
  '全隊回血1',
  '下擊+1',
  '防紫格一次',
  '清除紫格',
  '敵方護盾',
  '全隊防紫格',
  '敵方中毒',
].map((key) => tr(key));
const triggers = ['骰6', '擊殺', '金晶', '營火或泉', '過層'].map((key) =>
  tr(key),
);
const item = (id) => triggers[Math.floor(id / 6)] + ' → ' + effects[id % 6];
const $ = (id) => document.getElementById(id);
const key = 'duskwood.run.1';
const today = () =>
  Number(
    new Date(Date.now() + 28800000)
      .toISOString()
      .slice(0, 10)
      .replaceAll('-', ''),
  );
export function setupCamp(start) {
  for (const [id, entries] of [
    ['lead', roles],
    ['mate', roles],
    ['dieType', dice],
  ])
    entries.forEach((entry, i) => $(id).add(new Option(entry, i)));
  $('mate').selectedIndex = 7;
  for (const id of ['lead', 'mate'])
    $(id).onchange = () => {
      if ($('lead').value === $('mate').value)
        $(id === 'lead' ? 'mate' : 'lead').selectedIndex =
          (+$(id).value + 1) % 12;
    };
  $('depart').onclick = () => {
    $('options').close();
    start(false, {
      roles: [+$('lead').value, +$('mate').value],
      die: +$('dieType').value,
      daily: $('daily').checked ? today() : 0,
    });
  };
  $('resumeRun').onclick = () => {
    try {
      const saved = loadRun(localStorage.getItem(key));
      $('options').close();
      start(false, { saved });
    } catch {
      $('resumeRun').disabled = true;
    }
  };
  try {
    $('resumeRun').disabled = !localStorage.getItem(key);
  } catch {
    $('resumeRun').disabled = true;
  }
}
export function camp(s, stable, update) {
  $('camp').hidden = !(s.solo && s.depth != null);
  if (!s.run) return;
  const r = s.run;
  const record = key + '.best.' + (r.daily || 0);
  let best = s.depth;
  try {
    best = Math.max(best, Number(localStorage.getItem(record)));
    localStorage.setItem(record, best);
    if (stable && !s.win) {
      localStorage.setItem(key, saveRun(s));
      $('resumeRun').disabled = false;
    }
  } catch {}
  $('pack').textContent = [
    ...r.roles.map((i) => roles[i]),
    dice[r.die],
    ...r.items.map(item),
  ].join(' · ');
  $('world').textContent += '  ◉ ' + r.coins + '  ★ ' + best;
  if (!stable || !r.shop || s.win || $('market').open) return;
  $('omen').textContent =
    '↑ ' + s.depth + ' · ' + effects[r.event] + ' · ◉ ' + r.coins;
  $('shopHint').textContent = r.coins < 3
    ? tr('金幣不足，可免費休息後繼續。')
    : tr('選一項後繼續。購買的效果在本次遠征中持續生效。');
  $('goods').replaceChildren();
  for (const id of [...offers(s), -1]) {
    const button = document.createElement('button');
    button.textContent = id === -1 ? tr('免費休息 · 最低生命者回復 2') : '◉ 3 · ' + item(id);
    button.disabled = id !== -1 && r.coins < 3;
    button.onclick = () => {
      if (buy(s, id)) {
        $('market').close();
        update();
      }
    };
    $('goods').append(button);
  }
  $('market').oncancel = (e) => e.preventDefault();
  $('market').showModal();
}
