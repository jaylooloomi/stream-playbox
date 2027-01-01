import { initLive, react, lobby, exportReplay, audience } from './live.js';
import { setupCamp, camp } from './camp.js';
import { embark, layer } from './expedition.js';
import { aimDie } from './tableDie.js';
import { zone, biomes } from './biomes.js';
import { forecast, threats } from './tactics.js';
import { forest, shift, drift, advances } from './forest.js';
import { captureEdge, clearEdge } from './scene.js';
import { standards, wound } from './heralds.js';
import { cpuAction } from './cpu.js';
import { connectRoom } from './room.js';
import { boardState, validCommand, decodeStep } from './protocol.js';
import { createDuel } from './rules.js';
import { duelHud, resetDice, throwDice } from './duel.js';
import { TwitchChat, channelId } from '../../src/marble-loop/twitch.ts';
import { arrivalHp, journey, vote, tally, bless } from './rules.js';
import { cue, soundtrack } from './audio.js';
import { languagePicker, locale } from '../../src/i18n/tr.ts';
import { inLanguage, localize, tr } from './lang.js';
import {
  create,
  apply,
  next,
  choose,
  targets,
  moves,
  connected,
  resolve,
} from './rules.js';
import { sync, render, picking, lightning, anchor } from './scene.js';
let slide,
  shifts = [];
function beginSlide() {
  const delta = shifts.shift();
  captureEdge(delta);
  const carried = shift(s, delta);
  if (delta === 9) layer(s);
  if (delta === 9) for (const step of queue) step.p += 9;
  if (
    queue.some(
      (step) =>
        step.p >= 63 ||
        s.walls.has(step.p) ||
        s.units.some((u) => u.p === step.p),
    )
  )
    queue = [];
  pending = null;
  slide = { delta, carried, time: 0 };
  cue('drift', 31);
}
const $ = (id) => document.getElementById(id);
localize();
let seed,
  s,
  mode,
  selected,
  action,
  elapsed,
  wait,
  paused,
  speed = 1,
  queue = [],
  clock = 0,
  last = 0;
const cpuTurn = () => (mode === 4 || mode === 5) && s.side === 1 && !s.win;
const automated = () => cpuTurn() || !mode || (s.solo && s.side);
const active = () => s.units.filter((u) => u.team === s.side);
let guess,
  streak = 0,
  practice,
  settled,
  labels = new Map();
const teamNames = ['霜月', '赤焰'];
const roomId = new URLSearchParams(location.hash.slice(1)).get('room');
const team = roomId ? 1 : 0;
let online = false,
  send,
  stopRoom,
  seq = 0,
  asking = false,
  playing = false;
let mineReady = false,
  peerReady = false;
const record = [];
function remember(m) {
  if (m.type === 'start') record.length = 0;
  if (['start', 'move', 'dice', 'pass'].includes(m.type)) {
    const { type, seed, events, wind, arena, seq, face, from, to } = m;
    record.push({ type, seed, events, wind, arena, seq, face, from, to });
  }
}
function checkReady() {
  if (mineReady && peerReady && !team && !playing) newMatch();
}
$('ready').onclick = () => {
  if (!send || mineReady) return;
  mineReady = true;
  $('ready').disabled = true;
  $('roomStatus').textContent = tr('等待對方準備');
  send({ type: 'ready' });
  checkReady();
};
initLive((m) => send?.(m));
$('export').onclick = () => exportReplay(record);
const inbox = [];
const mine = () =>
  !cpuTurn() && (!online || (playing && s.side === team && !asking));
function roomHud() {
  $('network').hidden = !online;
  $('follow').hidden = online && !playing;
  $('createRoom').hidden = online || !s.duel;
  if (!online) return;
  const canPlay = s.win ? playing && team === 0 : mine();
  $('step').disabled = !canPlay || !!s.rolling;
  if (!playing) {
    $('step').textContent = tr('尚未連線');
    $('note').textContent = tr('線上雙人');
    return;
  }
  $('roomStatus').textContent =
    tr`● 你是${tr(teamNames[team])} · ${s.win ? tr(s.win) : mine() ? tr('輪到你') : asking ? tr('等待骰點') : tr('對方回合')}`;
  if (!canPlay) {
    $('step').textContent = s.win
      ? tr('等房主再戰')
      : asking
        ? tr('擲骰中…')
        : tr('等待對方');
    $('note').textContent = s.win ? tr(s.win) : tr('對方操作中');
  } else if (!s.roll && !s.win) $('note').textContent = tr('輪到你了，請擲骰');
}
function newMatch() {
  seq = 0;
  asking = false;
  playing = true;
  lobby(false, false, true);
  start();
  send({
    type: 'start',
    seed,
    events: s.events,
    wind: s.wind,
    arena: s.depth != null,
  });
}
function rollOnline() {
  if (team) {
    asking = true;
    send({ type: 'request', seq, board: boardState(s) });
    roomHud();
  } else {
    throwDice(s, update);
    send({ type: 'dice', face: s.roll, seq: seq++, board: boardState(s) });
  }
}
function drain() {
  if (slide || !playing || !inbox.length || action || queue.length || s.rolling)
    return;
  const m = inbox.shift();
  if (m.type === 'start' && team && s.win) {
    if (!joinMatch(m)) stopRoom('無效的棋局');
    return;
  }
  if (
    !validCommand(s, m, seq, team) ||
    (['dice', 'request'].includes(m.type) && m.board !== boardState(s)) ||
    (m.type === 'dice' && s.side === team && !asking)
  ) {
    stopRoom('棋局不同步，請重新開房');
    return;
  }
  if (m.type === 'request') {
    rollOnline();
    return;
  }
  seq++;
  if (m.type === 'dice') {
    asking = false;
    throwDice(s, update, () => (m.face - 0.5) / 6);
  } else if (m.type === 'pass') {
    change(() => next(s));
    update();
  } else {
    const step = decodeStep(s, m);
    selected = step.u;
    queue = [{ ...step, remote: true }];
    wait = 0;
  }
}
function joinMatch(m) {
  if (
    !Number.isInteger(m.seed) ||
    m.seed < 0 ||
    m.seed > 4294967295 ||
    typeof m.events !== 'boolean' ||
    typeof m.wind !== 'boolean' ||
    typeof m.arena !== 'boolean'
  )
    return false;
  $('wind').checked = m.wind;
  $('arena').checked = m.arena;
  seed = m.seed;
  $('events').checked = m.events;
  playing = true;
  lobby(false, false, true);
  asking = false;
  seq = 0;
  start(true);
  return true;
}
async function openRoom() {
  if (online) return;
  if (mode === 5) $('arena').checked = true;
  $('mode').selectedIndex = 2;
  $('options').close();
  online = true;
  for (const id of ['mode', 'retry', 'fresh', 'events']) $(id).disabled = true;
  $('leave').hidden = false;
  $('roomStatus').textContent = tr('正在連線…');
  start();
  function stop(reason) {
    lobby(false, false, false);
    playing = false;
    send = null;
    inbox.length = 0;
    $('roomStatus').textContent = tr(reason);
    $('copyLink').hidden = $('invite').hidden = true;
    $('leave').textContent = tr('返回');
    roomHud();
  }
  try {
    stopRoom = await connectRoom(
      roomId,
      (url) => {
        lobby(true, false, false);
        $('invite').value = url;
        $('copyLink').hidden = $('invite').hidden = false;
        $('roomStatus').textContent = tr('等待朋友加入');
      },
      (m) => {
        if (!m || typeof m.type !== 'string' || inbox.length >= 64)
          return false;
        if (m.type === 'ready') {
          peerReady = true;
          checkReady();
          return true;
        }
        if (m.type === 'emote') {
          if (playing) react(m.id);
          return true;
        }
        remember(m);
        if (!playing) return !!(team && m.type === 'start' && joinMatch(m));
        inbox.push(m);
        return true;
      },
      (write) => {
        send = (m) => {
          remember(m);
          write(m);
        };
        lobby(false, true, false);
        $('copyLink').hidden = $('invite').hidden = true;
        $('roomStatus').textContent = tr('同步棋局…');
        $('roomStatus').textContent = tr('準備就緒');
      },
      stop,
    );
  } catch {
    stop('無法啟動連線，請檢查邀請網址並使用 HTTPS');
  }
}
$('createRoom').onclick = openRoom;
$('copyLink').onclick = async () => {
  const input = $('invite');
  try {
    await navigator.clipboard.writeText(input.value);
    $('copyLink').textContent = tr('已複製');
  } catch {
    input.select();
    $('copyLink').textContent = tr('請手動複製');
  }
};
$('leave').onclick = () => {
  $('leave').disabled = true;
  stopRoom?.('離開');
  const lang = new URLSearchParams(location.search).get('lang');
  history.replaceState(
    null,
    '',
    '?mode=duel' + (lang ? '&lang=' + locale : ''),
  );
  setTimeout(() => location.reload(), 500);
};

function watch() {
  const done = !!s.win;
  $('pick').hidden = !!mode || done;
  $('choices').hidden = practice || guess != null || s.round > 2;
  $('prompt').textContent = practice
    ? tr('自由演練')
    : (guess != null
        ? tr`預測 ${tr(teamNames[guess])}`
        : s.round > 2
          ? tr('預測截止')
          : tr('猜誰勝？')) + tr` · 連中 ${streak}`;
  $('result').hidden = !done;
  if (done && !settled) {
    settled = true;
    const draw = s.win === '平局';
    const correct = guess != null && s.win === teamNames[guess] + '勝利';
    const scored = !mode && !practice && !draw && guess != null;
    if (scored) streak = correct ? streak + 1 : 0;
    $('winner').textContent = tr(s.win);
    $('summary').textContent =
      tr`第 ${s.round} 輪` +
      (scored ? (correct ? tr` · 猜中！連中 ${streak}` : tr(' · 沒猜中')) : '');
  }
}
for (const [i, id] of ['blue', 'red'].entries())
  $(id).onclick = () => {
    if (!mode && !practice && guess == null && s.round <= 2) {
      guess = i;
      watch();
    }
  };
function label(className) {
  const node = document.createElement('div');
  node.className = className;
  document.body.append(node);
  return node;
}
function vitals() {
  for (const [u, node] of labels)
    if (!s.units.includes(u)) {
      node.remove();
      labels.delete(u);
    }
  for (const u of s.units) {
    if (!labels.has(u)) labels.set(u, label('token'));
    const node = labels.get(u);
    node.textContent =
      (u.poison ? '☠ ' : '') +
      (u.ward ? '◇ ' : '') +
      (u.empowered ? '↑ ' : '') +
      (u.boss ? tr('巨像 ') : '') +
      (u.shield ? '◈ ' : '') +
      '♥ ' +
      u.hp;
    node.style.color = u.team ? '#ff9d86' : '#85ebff';
  }
}
function change(fn) {
  const round = s.round;
  const forward = action && advances(s, action.u, action.u.p, action.p);
  const before = s.units.map((u) => [u, u.hp, u.shield]);
  fn();
  shifts = drift(s, round, forward);
  if (shifts.length) beginSlide();
  for (const [u, hp, shield] of before) {
    const delta = Math.max(0, u.hp) - hp;
    const blocked = shield && !u.shield;
    if (s.duel && delta < 0) wound(u.team, delta);
    if (!delta && !blocked) continue;
    const node = label('hit');
    node.textContent =
      (blocked ? tr('格擋 ') : '') +
      (delta > 0 ? '+' + delta : delta || '') +
      (u.hp <= 0 ? tr(' 擊倒') : '');
    node.style.color = delta < 0 ? '#ffac87' : '#baffca';
    anchor(node, u.p, 1.65);
    setTimeout(() => node.remove(), 1000);
  }
}

let chat, pending, replayParty;
const choices = new Map();
const ballots = new Map();
function votes() {
  const counts = tally(ballots);
  $('votes').textContent =
    chat && !mode
      ? (s.round <= 2 ? tr('投票中') : tr('已截止')) +
        tr`　霜月 ${counts[0]} · 赤焰 ${counts[1]}`
      : '';
  return counts;
}
$('connect').onclick = () => {
  if (chat) {
    chat.close();
    chat = null;
    $('status').textContent = '';
    $('connect').textContent = tr('連線');
  } else {
    const id = channelId($('channel').value);
    if (!id) {
      $('status').textContent = tr('請輸入有效頻道');
      return;
    }
    chat = new TwitchChat(
      id,
      ({ user, text }) => {
        if (!mode && !s.win && s.round <= 2) {
          const n = ['!mist', '!guard', '!flame'].indexOf(
            text.trim().toLowerCase(),
          );
          if (n >= 0) choices.set(user, n);
          vote(ballots, user, text);
          votes();
        }
      },
      (state) =>
        ($('status').textContent = {
          online: tr('已連線'),
          connecting: tr('連線中'),
          offline: tr('重新連線中'),
        }[state]),
    );
    $('connect').textContent = tr('中斷');
    if (!mode) practice = true;
  }
  choices.clear();
  ballots.clear();
  update();
};
$('mode').selectedIndex =
  { sandbox: 0, solo: 1, duel: 2, quest: 3, cpu: 4, forest: 5 }[
    new URLSearchParams(location.search).get('mode') ??
      document.documentElement.dataset.mode
  ] ?? (new URLSearchParams(location.search).get('clean') === '1' ? 0 : 4);
for (const id of ['spring', 'ward'])
  $(id).onclick = () => {
    $('relic').close();
    start(false, { stage: s.stage + 1, party: s.units, relic: id });
  };
function advance() {
  if (s.win !== '穿越光門') return start();
  $('relicTitle').textContent = tr`第 ${s.stage + 1} 境` + ' · ' + tr('選擇遺物');
  for (const id of ['spring', 'ward']) {
    const hp = (mage) => arrivalHp(s.units, mage, id);
    $(id).querySelector('small').textContent =
      tr('劍士') + ' ♥ ' + hp(0) + '  ·  ' + tr('術士') + ' ♥ ' + hp(1);
  }
  $('relic').showModal();
}

function start(same = false, run = null) {
  clearDrag();
  slide = null;
  shifts = [];
  clearEdge();
  resetDice();
  pending = null;
  choices.clear();
  ballots.clear();
  if (!same) replayParty = run;

  practice = same || !!chat;
  guess = null;
  settled = false;
  document.querySelectorAll('.hit').forEach((n) => n.remove());
  mode = $('mode').selectedIndex;
  if (!same) seed = (Math.random() * 4294967296) >>> 0;
  if (mode === 5 && run?.daily) seed = run.daily;
  s =
    mode === 5
      ? forest(seed)
      : mode === 3
        ? journey(
            seed,
            replayParty?.stage,
            replayParty?.party,
            replayParty?.relic,
          )
        : mode === 2 || mode === 4
          ? $('arena').checked
            ? forest(seed, true)
            : createDuel(seed)
          : create(seed, mode === 1);
  s.events = $('events').checked;
  $('windSetting').hidden = !s.duel || online;
  $('arenaSetting').hidden = online || !s.duel || mode === 5;
  if (s.duel) s.wind = $('wind').checked;
  if (mode === 5 && run?.saved) {
    s = run.saved;
    seed = s.forestSeed;
    replayParty = { ...s.run };
    $('wind').checked = s.wind;
  } else if (mode === 5 && replayParty?.roles) {
    embark(s, replayParty.roles, replayParty.die);
    s.run.daily = replayParty.daily;
  }
  $('pack').textContent = '';
  updateForestHint();
  $('step').disabled = false;
  if (s.depth == null) soundtrack(seed % 4);
  selected = s.units[0];
  paused = false;
  action = null;
  queue = [];
  wait = 0.8;
  $('brush').hidden = !!mode;
  $('brush').selectedIndex = 0;
  update();
}
function update() {
  if (chat && !mode) s.omen ||= audience(s, choices);
  const counts = votes();
  if (chat && !mode && !s.win) bless(s, counts);
  $('event').textContent = [
    s.round === 3 && s.omen,
    slide
      ? tr('地形突變') +
        ' ' +
        (slide.delta === 9 ? '↓' : slide.delta === 1 ? '→' : '←')
      : '',
    s.stage
      ? tr`第 ${s.stage} 境` +
        (s.stage === 3 && s.units.some((u) => u.boss) ? tr(' · 擊倒巨像') : '')
      : '',
    s.altar != null ? tr('綠環祭壇 +3') : '',
  ]
    .filter(Boolean)
    .join(' · ');

  watch();
  vitals();
  if (!active().includes(selected)) selected = active()[0];
  const opts = new Map();
  const tactical =
    $('preview').checked &&
    mine() &&
    !automated() &&
    !s.win &&
    !slide &&
    !action &&
    !queue.length &&
    (!s.duel || (s.roll && !s.rolling));
  const danger = tactical ? threats(s) : new Set();
  for (const p of danger) if (!s.danger.includes(p)) opts.set(p, 0xb52a44);
  if (!automated() && !s.win && (!s.duel || s.roll)) {
    for (const [p, path] of moves(s, selected))
      if (path.length <= s.ap) {
        const color =
          tactical && s.danger.includes(p)
            ? 0xe375ff
            : danger.has(p)
              ? 0xff7043
              : tactical && [3, 4, 7, 9].includes(s.terrain.get(p))
                ? 0x65ff96
                : 0x64fbff;
        opts.set(p, color);
      }
    for (const v of targets(s, selected)) opts.set(v.p, 0xff4935);
  }
  for (const p of pending?.route ?? []) opts.set(p, 0xffca58);
  sync(s, seed, opts, selected?.p);
  $('world').textContent =
    tr`${tr(['霧松林', '冰月谷', '琥珀丘', '紫夜沼'][seed % 4])} ・ 第 ${s.round} 輪`;
  if (s.depth != null) {
    const region = zone(seed, s.depth);
    soundtrack(biomes[region][5]);
    $('world').textContent =
      tr(
        [
          '暮光森林',
          '迷霧沼澤',
          '灰燼森林',
          '凜冬雪境',
          '月蝕神殿',
          '幻夢菌林',
          '亡者墓園',
          '星界裂縫',
        ][region],
      ) +
      '   ↑ ' +
      s.depth +
      '   ◆ ' +
      s.count;
  }
  $('hp').innerHTML = ['#65e9ff', '#ff8b75']
    .map(
      (c, i) =>
        '<span style="color:' +
        c +
        '">♥ ' +
        s.units.reduce((n, u) => n + (u.team === i ? u.hp : 0), 0) +
        '</span>',
    )
    .join('　');
  $('turn').textContent =
    (s.win && tr(s.win)) ||
    tr(teamNames[s.side]) +
      '　' +
      '◆'.repeat(s.ap) +
      '◇'.repeat(Math.max(0, 3 - s.ap));
  $('note').textContent = s.win
    ? mode
      ? s.win === '穿越光門'
        ? tr('選擇遺物進入下一境')
        : tr('重演或換境再戰')
      : tr('即將進入下一境')
    : !mode
      ? tr('選工具暫停，點棋格改造')
      : (s.solo && mode !== 5 ? tr`金晶 ${s.count}/3　` : '') +
        (automated()
          ? tr('守衛行動中')
          : tr(selected.mage ? '術士' : '劍士') + ' ♥ ' + selected.hp);
  $('step').textContent = !mode
    ? paused
      ? tr('繼續')
      : tr('暫停')
    : s.win
      ? s.win === '穿越光門'
        ? tr('選遺物')
        : tr('再戰')
      : tr('結束回合');
  duelHud(s);
  standards(s);
  roomHud();
  $('cpuSettings').hidden = mode !== 4;
  $('rune').hidden = !cpuTurn();
  if (mode === 4 || mode === 5) {
    $('step').disabled = !!s.rolling || cpuTurn();
    if (!s.win) {
      $('turn').textContent = cpuTurn() ? tr('電腦 · 赤焰') : tr('你 · 霜月');
      if (cpuTurn()) {
        $('note').textContent = s.roll ? tr('電腦思考中') : tr('電腦準備擲骰');
        $('step').textContent = tr('電腦回合');
        if (!s.roll) $('budget').textContent = tr('等待電腦擲骰');
      } else if (!s.roll) $('note').textContent = tr('輪到你了，請擲骰');
      if (!s.roll) $('throw').textContent = $('turn').textContent;
    }
  }
  document.body.classList.toggle(
    'canRoll',
    !!(s.duel && mine() && !s.roll && !s.win),
  );
  if (mode === 5 && !s.win && !s.side && s.roll && !s.rolling && s.depth === 0)
    $('note').textContent = tr('向上踏入前三排推進森林');
  camp(s, !action && !queue.length && !slide && !s.rolling, update);
  showForecast(tactical ? pending : null);
  if (slide) $('step').disabled = true;
  if (!online) {
    const guardTurn = !s.win && s.solo && !s.duel && s.side === 1;
    if (guardTurn) $('step').textContent = tr('守衛行動中');
    $('step').disabled = !!(slide || s.rolling || cpuTurn() || guardTurn);
  }
  $('toss').disabled = !!slide || !mine() || !!(s.roll || s.win || s.rolling);
}
$('brush').onchange = () => {
  if ($('brush').selectedIndex) {
    paused = true;
    action = null;
    update();
  }
};
function edit(i) {
  const type = $('brush').selectedIndex;
  if (!type || s.win) return;
  wait = 0.45;
  const u = s.units.find((v) => v.p === i);
  if (type === 5) {
    lightning(i);
    cue('bolt', i);
    if (!u) return;
    change(() => {
      u.hp -= 2;
      resolve(s);
    });
  } else {
    if (u) return;
    const walls = new Set(s.walls);
    if (type <= 2) walls.add(i);
    else walls.delete(i);
    if (!connected(walls)) {
      $('note').textContent = tr('請保留通路');
      return;
    }
    s.walls = walls;
    if (type === 6) s.terrain.delete(i);
    else s.terrain.set(i, type);
  }
  practice = true;
  update();
}
picking(
  (i) => {
    if (slide) return;
    if (!mine()) return;
    if (i < 0 || queue.length || s.win || (s.duel && (!s.roll || s.rolling)))
      return;
    if (action) {
      if (mode || !$('brush').selectedIndex) return;
      action = null;
    }
    if (!mode) return edit(i);
    if (automated()) return;
    const v = s.units.find((u) => u.p === i);
    if (v?.team === s.side) {
      pending = null;
      selected = v;
      update();
      return;
    }
    const plan = forecast(s, selected, i);
    if (!plan) {
      pending = null;
      update();
      return;
    }
    if ($('preview').checked && pending?.i !== i) {
      pending = plan;
      update();
      return;
    }
    pending = null;
    showForecast(null);
    queue = v
      ? [{ u: selected, v }]
      : plan.route.map((p) => ({ u: selected, p }));
    wait = 0;
  },
  (i) => {
    if (
      !$('preview').checked ||
      pending ||
      !mine() ||
      automated() ||
      slide ||
      action ||
      queue.length
    )
      return;
    showForecast(i < 0 ? null : forecast(s, selected, i));
  },
);

function showForecast(plan) {
  const box = $('forecast');
  box.hidden = !plan;
  if (!plan) return;
  box.textContent = [
    plan.hit != null
      ? tr`傷害 ${plan.hit} → 敵方 ♥ ${plan.hp}`
      : tr`移動 ${plan.route.length} 格`,
    tr`剩 ${plan.left} 行動`,
    plan.forward && tr('↑ 森林推進'),
    plan.forward && s.run && s.depth % 4 === 3 && tr('下一排進商店'),
    plan.left === 0 && s.wind && s.side !== s.first && tr('輪末小心橫移。'),
    plan.danger && tr('紫格 · 輪末 −2'),
    plan.exposed && tr('敵方射程內'),
    pending && tr('再點確認'),
  ]
    .filter(Boolean)
    .join('  ·  ');
}
$('preview').onchange = () => {
  pending = null;
  update();
};
const toss = $('toss');
let downY, downX, downTime;
toss.onpointerdown = (e) => {
  downY = e.clientY;
  downX = e.clientX;
  downTime = e.timeStamp;
  toss.setPointerCapture(e.pointerId);
};
function clearDrag() {
  toss.style.translate = '';
  downY = null;
}
toss.onpointermove = (e) => {
  if (downY == null || toss.disabled) return;

  toss.style.translate =
    e.clientX - downX + 'px ' + Math.min(0, e.clientY - downY) + 'px';
};
toss.onpointercancel = clearDrag;
toss.onpointerup = (e) => {
  toss.style.translate = '';
  if (downY != null && downY - e.clientY > 20 && !toss.disabled) {
    aimDie(e.clientX - downX, downY - e.clientY, e.timeStamp - downTime);
    toss.click();
  }
  downY = null;
};
toss.onclick = () => {
  if (s.duel && !s.roll && !s.win && mine()) $('step').click();
};
$('step').onclick = () => {
  if (slide || cpuTurn()) return;
  if (online) {
    if (!playing || action || queue.length || s.rolling) return;
    if (s.win) {
      if (!team) newMatch();
      return;
    }
    if (!mine()) return;
    if (!s.roll) {
      rollOnline();
      return;
    }
    send({ type: 'pass', seq: seq++ });
  }
  if (!mode) {
    paused = !paused;
    if (paused) action = null;
  } else if (s.win) return advance();
  else if (s.duel && !s.roll)
    return throwDice(s, update, s.run ? s.rng : undefined);
  else if (!automated() && !action && !queue.length) {
    pending = null;
    change(() => next(s));
  }
  update();
};
$('arena').onchange = () => {
  if (!online) start();
};
function updateForestHint() {
  const hint = $('forestHint');
  hint.hidden = s.depth == null;
  hint.textContent = [
    tr('向上走入前三排推進，金晶全隊回血 2。'),
    s.solo && tr('每四排可能增援。'),
    s.wind && tr('輪末小心橫移。'),
  ]
    .filter(Boolean)
    .join(' ');
}
$('wind').onchange = () => {
  if (s.duel && !online) s.wind = $('wind').checked;
  updateForestHint();
  update();
};
$('settings').onclick = () => $('options').showModal();
$('help').onclick = () => {
  const dialog = $('guide');
  const chapter =
    mode === 5 ? 'forestGuide' : s.duel ? 'duelGuide' : 'questGuide';
  for (const details of dialog.querySelectorAll('details'))
    details.open = details.id === chapter;
  dialog.showModal();
  dialog.scrollTop = 0;
};
// Changing language reloads: ask before dropping a match, and stay in this mode.
const picker = languagePicker();
const reload = picker.onchange;
const started = () =>
  !mode
    ? streak || practice
    : s.stage > 1 ||
      s.win === '穿越光門' ||
      (!s.win &&
        (s.round > 1 || s.side !== s.first || s.roll || (!s.duel && s.ap < 3)));
function confirmLanguage(ask) {
  const translate = inLanguage(picker.value);
  const dialog = document.createElement('dialog');
  dialog.id = 'switchLanguage';
  dialog.lang = picker.value;
  dialog.setAttribute('aria-labelledby', 'switchTitle');
  dialog.setAttribute('aria-describedby', 'switchWarning');
  dialog.innerHTML = `<strong id="switchTitle"></strong><p id="switchWarning"></p>
    <form method="dialog"><button autofocus value="cancel"></button>
    <button value="switch"></button></form>`;
  dialog.querySelector('strong').textContent = translate('切換語言');
  dialog.querySelector('p').textContent = translate(ask);
  dialog.querySelector('[value=cancel]').textContent = translate('取消');
  dialog.querySelector('[value=switch]').textContent = translate('切換語言');
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === 'switch');
    };
    dialog.showModal();
  });
}
picker.onchange = async (e) => {
  const ask = online
    ? '切換語言會離開房間，線上棋局會結束，需要重新邀請。要切換嗎？'
    : '切換語言會重新載入，目前這局不會保留。要切換嗎？';
  if ((online || started()) && !(await confirmLanguage(ask))) {
    picker.value = locale;
    return;
  }
  const url = new URL(location.href);
  if (online) {
    stopRoom?.('離開');
    url.searchParams.delete('host');
    url.hash = '';
  }
  url.searchParams.set(
    'mode',
    mode === 2 && s.depth != null
      ? 'arena'
      : ['sandbox', 'solo', 'duel', 'quest', 'cpu', 'forest'][mode],
  );
  url.searchParams.delete('arena');
  if (mode === 4 && s.depth != null) url.searchParams.set('arena', '1');
  history.replaceState(null, '', url);
  if (online) {
    // Give the encrypted leave message the same grace period as manual exit.
    picker.disabled = true;
    setTimeout(() => reload.call(picker, e), 500);
  } else reload.call(picker, e);
};
$('language').append(picker);
$('mode').onchange = () => start();
for (const id of ['retry', 'fresh'])
  $(id).onclick = () => {
    $('options').close();
    start(id === 'retry');
  };
$('speed').onclick = () => {
  $('speed').textContent = (speed = speed === 4 ? 1 : speed * 2) + '×';
};
document.body.classList.toggle(
  'clean',
  new URLSearchParams(location.search).get('clean') === '1',
);
window.onkeydown = (e) => {
  if (e.key.toLowerCase() === 'h') document.body.classList.toggle('clean');
};
const focus = $('focus');
focus.checked = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const duration = () => (action?.v ? (action.u.mage ? 0.98 : 0.84) : 0.41);
function frame(now) {
  if (online && playing) drain();
  const dt = Math.min(0.15, (now - last) / 1000);
  last = now;
  clock += dt;
  if (!paused && !document.querySelector('dialog[open]')) {
    wait -= dt * (s.win ? 1 : speed);
    if (slide) {
      slide.time +=
        dt *
        (matchMedia('(prefers-reduced-motion: reduce)').matches ? 20 : 1.55);
      if (slide.time >= 1) {
        clearEdge();
        slide = null;
        if (shifts.length) beginSlide();
        update();
      }
    } else if (action) {
      elapsed += dt * speed;
      const progress = elapsed / duration();
      if (action.v && !action.swung && progress >= 0.23) {
        action.swung = true;
        cue(action.u.mage ? 'cast' : 'swing', action.u.p);
      }
      if (!action.hit && progress >= (action.v ? 0.59 : 0.9)) {
        action.hit = true;
        cue(
          !action.v
            ? 'step'
            : action.v.shield
              ? 'guard'
              : action.u.mage
                ? 'magic'
                : 'steel',
          action.v?.p ?? action.p,
        );
      }
      if (progress >= 1) {
        if (online && !action.remote && playing)
          send({
            type: 'move',
            from: action.u.p,
            to: action.v?.p ?? action.p,
            seq: seq++,
          });
        change(() => apply(s, action));
        action = null;
        if (!mode && s.round > 40 && !s.win) s.win = '平局';
        if (s.win) queue = [];
        wait = s.win ? 3 : queue.length ? 0.04 : 0.42;
        update();
      }
    } else if (wait <= 0) {
      if (s.win) {
        if (!mode) start();
      } else if (cpuTurn() && !s.roll) {
        throwDice(
          s,
          () => {
            wait = 0.7;
            update();
          },
          s.run ? s.rng : undefined,
        );
      } else if (!s.rolling && (queue.length || automated())) {
        action =
          queue.shift() ||
          (cpuTurn()
            ? cpuAction(
                s,
                Number($('difficulty').querySelector(':checked').value),
                s.run ? s.rng : undefined,
              )
            : choose(s));
        if (cpuTurn() && action) {
          selected = action.u;
          const name = tr(selected.mage ? '術士' : '劍士');
          $('note').textContent = action.v ? tr`${name}攻擊` : tr`${name}移動`;
        }
        elapsed = 0;
        if (!action) {
          change(() => next(s));
          wait = 0.4;
          update();
        }
      }
    }
  }
  render(
    s,
    clock,
    action,
    elapsed / duration(),
    focus.checked && speed === 1,
    slide,
  );
  for (const [u, node] of labels) {
    node.hidden = action?.u === u || !!slide?.carried.includes(u);
    anchor(node, u.p, u.boss ? 2.06 : u.mage ? 1.56 : 1.39);
  }
  requestAnimationFrame(frame);
}
setupCamp(start);
const query = new URLSearchParams(location.search);
if (query.get('mode') === 'cpu' && query.get('arena') === '1')
  $('arena').checked = true;
if (query.get('mode') === 'arena') {
  $('arena').checked = true;
  $('mode').selectedIndex = 2;
}
const host = query.get('host') === '1';
if (host || roomId) $('mode').selectedIndex = 2;
start();
if (host || roomId) openRoom();
else if (mode === 5 && query.get('camp') === '1') $('options').showModal();
requestAnimationFrame(frame);
