import { languagePicker, localize, tr } from './lang.js';
import { frameMonitor } from './stalls';
import { contact, shards } from './contact.js';
import { Review, copyPair } from './retry';
import {
  createSolo,
  difficulties,
  scorecard,
  summary,
  verdict,
} from './solo.js';
import { equip, goals, savedStars, stars } from './goals.js';
import { PERFECT } from './board';
import { createBroadcast } from './broadcast';
import { dress, faces, figure, portrait } from './mascot';
import { createStory, episode, streakAfter } from './story';
import './rivals.css';
import './focus.css';
import { controlsFor, movePiece } from './controls';
import { createHud } from './hud';
import { pressure } from './pressure';
import {
  setupAudio,
  soundtrack,
  effect,
  resultEffect,
  strike,
  movement,
} from './effects';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { H, suggest } from './board';
import { createChallenge } from './challenge';
import {
  createPair,
  tick,
  winner,
  DURATION,
  soloPace,
  STEP,
} from './duel';
import { Highlights, sampleReplay, NOTICE_MS, IMPACT_MS } from './replay';
import { ink, cheer } from './ink';
import { moodOf, moodAfter } from './mood';
// Translate the fixed page text before anything reads or replaces it.
localize();
const $ = (s) => document.querySelector(s);
$('footer').append(languagePicker());
// The stream already composites two alpha canvases, a chart and live text.
// Avoid a multisampled framebuffer resolve on every board update.
const streamView = new URLSearchParams(location.search).get('clean') === '1';
const renderer = new T.WebGLRenderer({ alpha: true, antialias: !streamView });
$('#arena').append(renderer.domElement);
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(0, 25, 16, 0, 0.1, 50);
camera.position.z = 20;
const light = new T.DirectionalLight(0xffffff, 2.3);
light.position.set(-4, 8, 6);
scene.add(light, new T.HemisphereLight(0xfafaff, 0x8084dd, 1.65));
const palette = [
  0, 0x37dfff, 0xffbc33, 0xb784ff, 0x46efac, 0xff7189, 0x508aff, 0xff8150,
  0x8896b2, 0xf4f0ff, 0xc7e645, 0x17b89c, 0xff6fd8,
];
const cubes = new T.InstancedMesh(
  new RoundedBoxGeometry(0.96, 0.96, 0.68, 1, 0.13),
  new T.MeshStandardMaterial({ roughness: 0.31 }),
  640,
);
cubes.frustumCulled = false;
scene.add(cubes);
const ghost = new T.InstancedMesh(
  new T.BoxGeometry(0.87, 0.87, 0.01),
  new T.MeshBasicMaterial({ transparent: true, opacity: 0.24 }),
  12,
);
ghost.frustumCulled = false;
scene.add(ghost);
const rims = [...document.querySelectorAll('.well')];
const m = new T.Matrix4(),
  color = new T.Color();
function cube(x, y, v, size = 1, mesh = cubes) {
  mesh.setMatrixAt(
    mesh.count,
    m.makeScale(size, size, size).setPosition(x, y, 0),
  );
  mesh.setColorAt(mesh.count++, color.setHex(palette[v]));
}
let dirty = true,
  unavailable = false;
const drawn = [];
renderer.domElement.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  unavailable = true;
  input.reset();
  $('#graphics').hidden = false;
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  dirty = true;
  unavailable = false;
  previous = performance.now();
  $('#graphics').hidden = true;
});
// Solo play enlarges the player's own well. CSS owns the layout, and each
// board is drawn into the rectangle its well occupies.
let views = null;
function present() {
  if (!views) {
    renderer.render(scene, camera);
    return;
  }
  views.forEach(({ x, y, w, h, bleed }, i) => {
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(x, y, w, h);
    camera.left = 1 + 14 * i - bleed;
    camera.right = 10 + 14 * i + bleed;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  });
}
function resize() {
  dirty = true;
  const w = $('#arena').clientWidth;
  const focus = rims[0].offsetWidth > rims[1].offsetWidth * 1.3;
  const h = w * (focus ? 16 / 15.8 : 0.64);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1440 / Math.max(w, 1)));
  renderer.setSize(w, h, false);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, w, h);
  camera.left = 0;
  camera.right = 25;
  camera.updateProjectionMatrix();
  views = null;
  if (!focus) return;
  renderer.clear();
  renderer.setScissorTest(true);
  const bleed = 0.3;
  views = [
    [0.5, 0, 1],
    [10.6, 0, 0.5],
  ].map(([left, bottom, scale]) => {
    const unit = w / 15.8;
    return {
      x: (left - bleed * scale) * unit,
      y: bottom * unit,
      w: (9 + 2 * bleed) * scale * unit,
      h: 16 * scale * unit,
      bleed,
    };
  });
}
const names = ['NOVA', 'PULSE'],
  buttons = [...document.querySelectorAll('footer button')];
let mode = 0,
  paused = false,
  round = 0,
  wins = [0, 0],
  boards,
  left,
  delay,
  impacts = [];
const hud = createHud(palette);
const layout = new ResizeObserver(resize);
[$('#arena'), ...rims].forEach((el) => layout.observe(el));
const solo = createSolo();
let waiting = false,
  roundSeed,
  hints = true;

const broadcast = createBroadcast();
const challenge = createChallenge(palette, effect, () => {
  document.body.classList.remove('clean');
  select(1);
});
const input = controlsFor(act, () => (challenge.open || mixer.open ? 0 : mode));
input.boards(document.querySelectorAll('.well'));
// Pointer users can immediately return to keyboard play. Tab focus stays native.
document.addEventListener('click', (e) => {
  if (e.detail > 0 && document.activeElement === e.target.closest?.('button'))
    document.activeElement.blur();
});
$('#try').onclick = () => {
  input.reset();
  challenge.start();
};
let level = 1;
const guess = $('#guess'),
  choices = [...guess.querySelectorAll('button')];
let pick = -1,
  streak = 0;
function updateGuess() {
  if (mode) return;
  const open = left > 50000 && !delay && pick < 0;
  const status =
    pick >= 0
      ? tr`已選 ${names[pick]}`
      : open
        ? tr`猜誰贏？ ${Math.ceil((left - 50000) / 1000)} 秒`
        : tr('本局已封盤');
  const label = status + ' · ' + tr`連中 ${streak}`;
  if (guess.querySelector('span').textContent === label) return;
  guess.querySelector('span').textContent = label;
  choices.forEach((el, i) => {
    el.disabled = !open;
    el.setAttribute('aria-pressed', String(pick === i));
  });
}
choices.forEach(
  (el, i) =>
    (el.onclick = () => {
      if (pick < 0 && left > 50000 && !delay) {
        pick = i;
        updateGuess();
      }
    }),
);
const levels = difficulties.map((label, index) => {
  const choice = document.createElement('button');
  choice.textContent = tr(index === 0 ? '練習 · 有提示' : label);
  choice.onclick = () => {
    if (index === 0 && level === 0) {
      hints = !hints;
      solo.setHints(hints);
      difficultyState();
      return;
    }
    if (level === index || (!waiting && !delay && !paused)) return;
    hints = true;
    level = index;
    select(1);
  };
  $('#options').append(choice);
  return choice;
});
function difficultyState() {
  levels.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(level === index));
    const toggle = index === 0 && level === 0;
    if (index === 0)
      button.textContent = tr(
        toggle
          ? hints
            ? '練習 · 提示開'
            : '練習 · 提示關'
          : '練習 · 有提示',
      );
    button.dataset.stars = stars(savedStars(index));
    button.disabled = !toggle && !waiting && !delay && !paused;
    button.title = tr(
      toggle
        ? '切換提示 · G'
        : button.disabled
          ? '暫停後可換難度重開'
          : '切換難度會重開',
    );
  });
}
const mixer = setupAudio();
mixer.onclose = () => {
  input.reset();
  previous = performance.now();
};
let updateFaces;
const fight = $('#fight'),
  shield = $('#shield');
fight.dataset.call = tr('開戰！');
// Purely decorative. The match clock never waits for it.
function announceFight() {
  fight.dataset.round = 'ROUND ' + round;
  fight.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  fight.classList.remove('go');
  void fight.offsetWidth;
  fight.classList.add('go');
  effect('fight');
}
let ko = null,
  wasBusy = false;
let season = 0,
  story,
  task;
const mission = document.querySelector('aside strong');
let history,
  clip,
  replayTime = null,
  autoReplay = false,
  accumulator = 0;
let review,
  stepping = false;
const pendingKeys = [[], []];
const drops = [false, false];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const replayLabel = $('#replay');
replayLabel.dataset.hint = tr('↻  慢動作回放  ·  點此跳過');
replayLabel.dataset.cleanHint = tr('↻  慢動作回放');
function toggleReplay() {
  if (!clip || paused) return;
  autoReplay = false;
  if ($('#result .watch')) $('#result .watch').textContent = tr('精彩回放');
  replayTime = replayTime === null ? 0 : null;
  delay = mode ? Infinity : 1800;
  impacts = [];
  hud.reset();
  input.reset();
  document.body.classList.toggle('replaying', replayTime !== null);
}
replayLabel.onclick = toggleReplay;
function start(seed = Math.floor(Math.random() * 4294967296), checkpoint) {
  roundSeed = seed;
  waiting = mode !== 0;
  if (waiting && document.activeElement?.matches('button'))
    $('#arena').focus({ preventScroll: true });
  solo.reset(mode, level, hints);
  difficultyState();
  $('#result').classList.toggle('human', waiting);

  replayTime = null;
  clip = null;
  autoReplay = false;
  document.body.classList.remove('replaying');
  history = new Highlights();
  broadcast.reset();
  story = createStory();
  task = null;
  accumulator = 0;
  pendingKeys.forEach((queue) => (queue.length = 0));
  drops.fill(false);
  input.reset();
  hud.reset();
  cheer('加油', -1, true);
  ko = null;
  fight.classList.remove('go');
  boards = checkpoint
    ? copyPair(checkpoint.boards)
    : createPair(mode, roundSeed, false, level);
  if (mode === 1 && !checkpoint) equip(boards, level);
  shield.hidden = mode !== 1 || level > 1;
  left = checkpoint?.left ?? DURATION;
  review = mode === 1 ? new Review() : null;
  review?.capture(boards, left);
  if (checkpoint) solo.rewind(boards[0], checkpoint.steps);
  history.record(boards, left, null);
  pick = -1;
  updateGuess();
  delay = 0;
  impacts = [];
  $('#result').textContent = '';
  delete $('#result').dataset.stamp;
  $('#round').textContent = 'ROUND ' + String(++round).padStart(2, '0');
  $('.stats').innerHTML = boards
    .map(
      (b, i) =>
        `<div class="${i ? 'pink' : 'blue'}">${portrait(i)}<span class="pilot-name">${names[i]}<span class="seat"> · ${b.auto ? 'CPU' : i + 1 + 'P'}</span><span class="callout"></span></span><b></b></div>`,
    )
    .join('');
  hud.score(wins);
  document.querySelectorAll('.record').forEach((el, i) => {
    el.innerHTML =
      figure(i) +
      names[i] +
      `<div class="reaction"></div><small>${tr('消行')}</small><b>0</b><small>${tr('發送行數')}</small><b>0</b><small>${tr('最高連擊')}</small><b>0</b>`;
  });
  document.querySelectorAll('.corner').forEach((el, i) => {
    el.innerHTML = figure(i);
  });
  updateFaces = faces(mode ? 0 : season);
  if (!mode) announceFight();
}
function pause() {
  if (!paused && mode && delay && replayTime === null) return;
  paused = !paused;
  difficultyState();
  document.body.classList.toggle('paused', paused);
  if (paused) document.body.classList.remove('busy');
  wasBusy = false;
  input.reset();
  $('#pause').textContent = paused ? tr('暫停中 · P 繼續') : '';
  buttons[3].textContent = tr(paused ? '繼續' : '暫停');
}
function select(n) {
  if (mode !== n) streak = 0;
  mode = n;
  document.body.classList.toggle('duo', n === 2);
  document.body.classList.toggle('solo', n === 1);
  guess.hidden = !!mode;
  document.body.classList.toggle('play', !!mode);
  round = 0;
  wins = [0, 0];
  if (paused) pause();
  buttons.forEach((b, i) => b.classList.toggle('active', i === n));
  $('nav').innerHTML =
    n === 2
      ? navigator.maxTouchPoints
        ? tr('點預覽換塊一次') +
          '<br>' +
          tr('輕點旋轉 · 左右拖曳移動 · 下滑直落')
        : tr('1P　A D 移動　W 旋轉　S 快落　空白鍵直落　Q 換塊') +
          '<br>' +
          tr('2P　← → 移動　↑ 旋轉　↓ 快落　Enter 直落　/ 換塊')
      : tr('60 秒搶分 · 連消可攻擊或抵銷 · 堆頂即敗 · H 隱藏介面');
  $('#level').hidden = n !== 1;
  if (n === 1) {
    $('nav').innerHTML =
      `<span class="keys">${tr('← → 移動　↑ 旋轉　↓ 快落')}<br><span>${tr('空白鍵直落')}</span>　<span>${tr('Q 換塊')}</span><br></span>`;
    input.touch($('nav'));
    const rule =
      tr('60 秒結束時高分勝 · 誰先堆頂誰輸') +
      '<br>' +
      tr`全清棋盤 +${PERFECT.score} 分、多送 ${PERFECT.rows} 行` +
      '<br>' +
      tr`三星目標　消 ${goals[level].lines} 行 · 送 ${goals[level].sent} 行 · 獲勝`;
    $('nav').insertAdjacentHTML(
      'beforeend',
      '<div class="win-rule">' + rule + '</div>',
    );
    // Phones list the rules under the difficulty buttons instead.
    $('#rules').innerHTML = rule;
  }
  start();
}
$('#learn').onclick = () => {
  level = 0;
  hints = true;
  select(1);
};
function guideMove(align) {
  const b = boards[0];
  if (
    mode !== 1 ||
    level !== 0 ||
    !hints ||
    Boolean(b.cleared) !== align ||
    (align && !solo.helping) ||
    b.dead ||
    challenge.open ||
    mixer.open
  )
    return;
  act(0, 'guide');
}
// Exactly one legal placement per deliberate tap, using the ordinary moves.
// Before the first clear the tap also drops, afterwards it only lines up.
function followGuide(b) {
  for (const step of suggest(b).path) if (!b.follow(step)) return 'align';
  dirty = true;
  return b.cleared ? 'align' : 'drop';
}
$('#place-guide').onclick = () => guideMove(false);
$('#align-guide').onclick = () => guideMove(true);
buttons.slice(0, 3).forEach((b, i) => (b.onclick = () => select(i)));
document
  .querySelectorAll('.swap')
  .forEach((button, i) => (button.onclick = () => act(i, 'swap')));
buttons[3].onclick = pause;
buttons[4].onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
function describe(e) {
  return [
    tr`${e.lines} 行`,
    e.blocked && tr`抵銷 ${e.blocked}`,
    e.sent && tr`攻擊 ${e.sent}`,
  ]
    .filter(Boolean)
    .join(' · ');
}
function feedback(i, e) {
  const { lines, gain } = e;
  const b = boards[i];
  strike(e, i);
  impacts.push({ event: e, side: i, age: 0 });
  if (e.rescued) {
    effect('shield');
    hud.announce(i, tr('護盾發動！清空下半場'));
    return;
  }
  if (e.perfect) {
    effect('shield');
    cheer('太漂亮', i, true);
    hud.announce(i, tr`全清！ +${gain}`, 'perfect');
    return;
  }
  if (lines) {
    if (b.blocked) cheer('守住', i);
    else if (b.combo >= 2) cheer('連擊', i);
    else if (lines >= 3) cheer('爆發', i);
    else if (lines >= 2) cheer('漂亮', i);
    const event = describe(e);
    hud.announce(
      i,
      (b.combo > 1 ? tr`${b.combo} 連擊` + ' · ' : '') + event + '  +' + gain,
    );
  }
}
// Add colour but leave the canvas alpha alone. Plain additive blending also
// raised the alpha, which darkened the page behind every fading glow.
const emissive = {
  blending: T.CustomBlending,
  blendSrc: T.SrcAlphaFactor,
  blendDst: T.OneFactor,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
};
// One instanced layer for contact highlights and the exact pre-collapse rows.
const glints = new T.InstancedMesh(
  new T.PlaneGeometry(),
  new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    ...emissive,
  }),
  320,
);
glints.frustumCulled = false;
glints.count = 0;
scene.add(glints);
// Narrow at the tail, bright at contact. One quad per occupied column.
const ribbon = new T.PlaneGeometry();
const vertices = ribbon.getAttribute('position');
vertices.setX(0, -0.1);
vertices.setX(1, 0.1);
ribbon.setAttribute(
  'color',
  new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1], 3),
);
const trails = new T.InstancedMesh(
  ribbon,
  new T.MeshBasicMaterial({
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    ...emissive,
  }),
  96,
);
trails.frustumCulled = false;
trails.count = 0;
scene.add(trails);
function glow(x, y, w, h, tint, alpha, mesh = glints) {
  if (mesh.count >= mesh.instanceMatrix.count) return;
  mesh.setMatrixAt(mesh.count, m.makeScale(w, h, 1).setPosition(x, y, 0.4));
  mesh.setColorAt(mesh.count++, color.setHex(tint).multiplyScalar(alpha));
}
function chip(x, y, w, h, tint, alpha, angle) {
  if (glints.count >= glints.instanceMatrix.count) return;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  glints.setMatrixAt(
    glints.count,
    m.set(w * c, -h * s, 0, x, w * s, h * c, 0, y, 0, 0, 1, 0.415, 0, 0, 0, 1),
  );
  glints.setColorAt(glints.count++, color.setHex(tint).multiplyScalar(alpha));
}
function drawImpact({ event: e, side, age }) {
  const base = 1 + 14 * side,
    tint = side ? 0xff629a : 0x48e6ff;
  if (e.rescued)
    for (let row = 0; row < H / 2; row++) {
      const t = (age - row * 38) / 330;
      if (t < 0 || t > 1) continue;
      glow(base + 4.5, row + 0.5, 9, 0.94, 0xffd75e, 0.85 * (1 - t) ** 2);
    }
  // An emptied well lights up from the floor, row by row.
  if (e.perfect)
    for (let row = 0; row < H; row++) {
      const t = (age - row * 24) / 300;
      if (t < 0 || t > 1) continue;
      const alpha = (1 - t) ** 2;
      glow(base + 4.5, row + 0.5, 9, 0.94, tint, 0.5 * alpha);
      glow(base + 4.5, row + 0.5, 9 * (1 - t), 0.2, 0xffffff, alpha);
    }
  // Trail from each exposed top edge. Never extend past the actual starting row.
  if (e.travel > 0 && age < 180) {
    const fade = (1 - age / 180) ** 2;
    const length = Math.min(e.travel, 9) * Math.sqrt(fade);
    e.shape[0].forEach((_, k) => {
      const j = e.shape.findIndex((row) => row[k]);
      if (j < 0) return;
      const x = base + e.x + k + 0.5,
        y = H - e.y - j;
      glow(x, y + length / 2, 0.86, length, tint, 0.5 * fade, trails);
      glow(
        x,
        y + length * 0.32,
        0.12,
        length * 0.64,
        0xffffff,
        0.84 * fade,
        trails,
      );
    });
  }
  if (!e.lines && age < 140) {
    const fade = 1 - age / 140;
    e.shape.forEach((row, j) =>
      row.forEach((v, k) => {
        if (!v || e.shape[j + 1]?.[k]) return;
        const x = base + e.x + k + 0.5,
          y = H - e.y - j + e.rise - 0.93;
        if (y >= H) return;
        glow(x, y, 0.86, 0.14, 0xffffff, fade * 0.75);
        if (e.travel >= 3) {
          const t = 1 - fade;
          for (const dir of [-1, 1]) {
            if (e.shape[j][k + dir]) continue;
            const sx = x + dir * (0.38 + 0.86 * t);
            if (sx > base + 0.09 && sx < base + 8.91)
              glow(sx, y + 2.35 * t * (1 - t), 0.17, 0.17, tint, fade);
          }
        }
      }),
    );
  }
  const fade = (1 - age / 450) ** 2;
  if (fade > 0)
    for (const row of e.rows) {
      const y = H - row - 0.5;
      glow(base + 4.5, y, 9, 0.9 * fade, tint, fade * 0.24);
      glow(base + 4.5, y, 9, 0.15 * fade, 0xffffff, fade * 0.48);
      for (const dir of [-1, 1]) {
        glow(base + 4.5 + dir * 4.4, y, 0.19, 0.86, tint, fade);
      }
    }
  shards({ event: e, side, age }, chip);
  // One projectile per outgoing row. Separate eastbound and westbound lanes.
  for (let k = 0; k < e.sent; k++) {
    const t = (age - k * 44) / 420;
    if (t < 0 || t > 1) continue;
    const lane = side ? 8.45 : 9.9;
    const from = H - e.rows[k % e.rows.length] - 0.5;
    const y =
      t < 0.32
        ? from + ((lane - from) * t) / 0.32
        : lane + (0.55 - lane) * Math.max(0, (t - 0.68) / 0.32);
    const x = 5.5 + 14 * (side ? 1 - t : t);
    glow(x, y, 0.92, 0.54, tint, 1);
    glow(x, y, 0.48, 0.3, 0xffffff, 1);
  }
  if (e.rise && age < 540) {
    for (let row = 0; row < e.rise; row++) {
      glow(
        base + 4.5,
        row + 0.5,
        9,
        0.85,
        side ? 0x48e6ff : 0xff629a,
        0.7 * (1 - age / 540),
      );
    }
  }
}
function finish(i) {
  // Leave a losing player's stack in place, since the retry note refers to it.
  ko = { age: 0, sides: boards.map((b) => b.dead && (!mode || b.auto)) };
  $('#result').dataset.stamp = boards.some((b) => b.dead) ? 'K.O.' : 'TIME UP';
  if (!mode) season = streakAfter(season, i);
  clip = history.clip(i);
  if (clip) {
    challenge.save(clip.puzzle, round, names[clip.side]);
    broadcast.invite(clip.puzzle, tr`第 ${round} 局 · ${names[clip.side]}`);
  }
  autoReplay = !!clip && !mode && !reducedMotion.matches;
  delay = mode ? Infinity : autoReplay ? 1700 : 3500;
  solo.finish();
  if (i >= 0) wins[i]++;
  if (mode === 1 && i !== 0) cheer('再來', -1, true);
  else cheer(i < 0 ? '再來' : '太漂亮', i, true);
  if (!mode && pick >= 0 && i >= 0) streak = pick === i ? streak + 1 : 0;
  const outcome =
    mode || pick < 0 || i < 0 ? '' : '　' + tr(pick === i ? '預測成功！' : '下局再猜');
  hud.score(wins);
  input.reset();
  effect(resultEffect(mode, i));
  const reason = boards.every((b) => b.dead)
    ? tr('同時堆頂')
    : boards.some((b) => b.dead)
      ? tr`${names[boards[0].dead ? 0 : 1]} 堆頂`
      : tr('時間到');
  if (!mode)
    $('#result').innerHTML =
      (i < 0 ? tr('平手！') : tr`${names[i]} 勝出！`) +
      '<small>' +
      reason +
      '　' +
      boards[0].score +
      ' : ' +
      boards[1].score +
      outcome +
      '</small>';
  if (!mode && i >= 0) {
    // Winner portrait on the broadcast banner.
    $('#result').insertAdjacentHTML(
      'afterbegin',
      '<div class="victor ' + (i ? 'pink' : 'blue') + '">' + figure(i) + '</div>',
    );
    dress($('#result .pilot'), 'win', 'win', i);
  }
  if (mode) {
    const result = $('#result');
    const title =
      i < 0
        ? tr('平手！')
        : mode === 1
          ? i === 0
            ? tr('你贏了！')
            : tr('電腦勝出')
          : tr`${names[i]} 勝出！`;
    result.textContent = title;
    // Solo buttons share one grid: a primary next step above the rest.
    const actions = document.createElement('div');
    actions.className = 'actions';
    const details = document.createElement('small');
    details.textContent =
      (mode === 1 ? verdict(boards) : reason) +
      '　' +
      boards[0].score +
      ' : ' +
      boards[1].score;
    result.append(details);
    if (mode === 1) {
      const stats = document.createElement('small');
      stats.textContent = summary(boards[0], level);
      result.append(scorecard(boards[0], level, i === 0), stats);
      const point = review.result();
      const reason = document.createElement('small');
      reason.className = 'turn-note';
      reason.textContent = point.text;
      const redo = document.createElement('button');
      redo.className = 'rewind';
      redo.textContent = tr('回到這手');
      redo.dataset.key = 'B';
      redo.onclick = () => {
        if (!paused) start(roundSeed, point);
      };
      actions.append(redo);
      result.append(reason);
      result.insertAdjacentHTML(
        'afterbegin',
        '<div class="victor blue">' + figure(0) + '</div>',
      );
      const pose = i === 0 ? 'win' : i < 0 ? 'draw' : 'loss';
      dress(result.querySelector('.pilot'), pose, pose, 0);
    }
    for (const [label, style] of [
      ['下一局', 'next'],
      ['同牌重試', 'retry'],
    ]) {
      const button = document.createElement('button');
      button.textContent = tr(label);
      button.className = style;
      button.onclick = () => {
        if (!paused) start(style === 'retry' ? roundSeed : undefined);
      };
      actions.append(button);
    }
    result.append(actions);
  }
  difficultyState();
  if (clip) {
    const watch = document.createElement('button');
    watch.className = 'watch';
    watch.textContent = tr(autoReplay ? '即將回放' : '精彩回放');
    watch.dataset.key = 'R';
    watch.onclick = toggleReplay;
    ($('#result .actions') ?? $('#result')).append(watch);
  }
}
function act(i, action) {
  const b = boards[i];
  if (paused || unavailable || delay || b.auto) return;
  if (drops[i]) {
    pendingKeys[i].push(action);
    return;
  }
  if (
    document.activeElement?.matches('button') &&
    !challenge.open &&
    !mixer.open
  )
    $('#arena').focus({ preventScroll: true });
  if (action === 'guide') action = followGuide(b);
  if (action === 'swap') {
    if (b.swapped) return;
    if (!b.swapNext()) {
      hud.announce(
        i,
        tr(
          b.pieceId === b.sequence[b.index]
            ? '同形，保留換塊'
            : '空間不足，保留換塊',
        ),
      );
      return;
    }
    review?.capture(boards, left);
    effect('spin');
    hud.announce(i, tr('已交換 · 原塊排下一手'));
  }
  if (waiting) {
    waiting = false;
    solo.begin();
    announceFight();
    difficultyState();
    previous = performance.now();
  }
  if (movePiece(b, action, effect)) movement(action, i);
  if (action === 'drop') drops[i] = true;
  // Submit the visible position inside the input task. A hard drop is
  // previewed at its destination; both seats still lock on the same tick.
  if (!stepping) {
    if (drops[i]) dirty = true;
    renderBoard(boards, visibleImpacts(impacts));
  }
}
addEventListener('keydown', (e) => {
  if (challenge.open || mixer.open) return;
  if (
    mode &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    (e.code === 'KeyQ' || (e.code === 'Slash' && mode === 2))
  ) {
    e.preventDefault();
    act(e.code === 'KeyQ' ? 0 : 1, 'swap');
    return;
  }
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyG' && mode === 1 && level === 0) levels[0].click();
  if (e.code === 'KeyF' && mode === 1 && level === 0 && hints)
    guideMove(Boolean(boards[0].cleared));
  if (e.code === 'KeyH') document.body.classList.toggle('clean');
  if (e.code === 'KeyP') pause();
  if (e.code === 'KeyR') toggleReplay();
  if (mode && delay && !paused && replayTime === null) {
    if (mode === 1 && e.code === 'KeyB') $('#result .rewind')?.click();
    if (e.code === 'KeyN') start();
    if (e.code === 'KeyT') start(roundSeed);
  }
});
if (streamView) document.body.classList.add('clean');
select(0);
challenge.loadShared();
addEventListener('hashchange', () => {
  if (!challenge.open) challenge.loadShared();
});
let previous = performance.now();
document.addEventListener('visibilitychange', () => {
  previous = performance.now();
  input.reset();
  if (document.hidden && mode && !paused && !challenge.open && !delay) pause();
});
function syncSound() {
  soundtrack(
    {
      puzzle: challenge.open,
      waiting,
      heat: pressure(boards, left),
      margin: boards[0].score - boards[1].score,
      left,
      result: !!delay,
      replay: replayTime !== null,
    },
    unavailable || (paused && !challenge.open && !mixer.open),
  );
}
const monitorFrame = frameMonitor();
function frame(now) {
  monitorFrame(now, round, roundSeed);
  const dt = Math.max(0, Math.min(1000, now - previous));
  previous = now;
  requestAnimationFrame(frame);
  if (unavailable || mixer.open || challenge.open || paused) syncSound();
  if (unavailable || mixer.open) return;
  if (challenge.open) {
    challenge.tick(dt);
    return;
  }
  if (paused) {
    if (dirty) present();
    dirty = false;
    return;
  }
  if (impacts.length)
    impacts = impacts.filter((p) => (p.age += dt) < NOTICE_MS);
  if (replayTime !== null) {
    replayTime += dt;
    if (replayTime >= clip.duration) {
      // The audience already saw the result before the highlight. Only
      // interactive rounds need to return to the result and retry buttons.
      if (mode) toggleReplay();
      else start();
    }
  } else if (delay) {
    if (ko && ko.age < 1500 && !reducedMotion.matches) {
      ko.age += dt;
      if (ko.sides.some(Boolean)) dirty = true;
    }
    delay -= dt;
    if (delay <= 0) {
      if (autoReplay) toggleReplay();
      else start();
    }
  } else {
    if (!waiting) accumulator += dt;
    while (accumulator >= STEP && !delay) {
      accumulator -= STEP;
      stepping = true;
      input.tick(STEP);
      left -= STEP;
      if (left === 10000) cheer('最後衝');
      const events = tick(boards, left, drops, mode ? soloPace(level, boards[1].index) : 1);
      if (!mode && events) task = story(boards, events, DURATION - left);
      drops.fill(false);
      if (events?.[0]) review?.record(boards, events[0], left);
      history.record(boards, left, events);
      if (events) broadcast.record(boards, left);
      events?.forEach((event, i) => {
        if (event) feedback(i, event);
      });
      const result = winner(boards, left);
      if (result !== null) finish(result);
      else
        for (let i = 0; i < 2; i++) {
          const keys = pendingKeys[i];
          while (keys.length && !drops[i]) act(i, keys.shift());
        }
      stepping = false;
    }
  }
  syncSound();
  const replay = replayTime === null ? null : sampleReplay(clip, replayTime);
  const view = replay?.boards ?? boards;
  const goal = !mode && !delay && !replay ? task : null;
  const title = episode(goal) || 'VS';
  if (mission.textContent !== title) mission.textContent = title;
  const badge = goal ? 'objective ' + (goal.side ? 'pink' : 'blue') : '';
  if (mission.className !== badge) mission.className = badge;
  const notices = replay?.notices ?? impacts;
  const active = visibleImpacts(notices);
  for (let i = 0; i < 2; i++) {
    const row =
      goal?.side === i && !goal.done && goal.kind === 'dig'
        ? String(goal.row)
        : '';
    if (rims[i].dataset.target !== row) {
      rims[i].dataset.target = row;
      rims[i].style.setProperty(
        '--target',
        ((Number(row) + 0.5) * 100) / H + '%',
      );
    }
    const hit = notices.findLast((p) => p.side === i && p.age < 480);
    rims[i].classList.toggle('rescued', !!hit?.event.rescued);
    const label = !hit
      ? ''
      : hit.event.rescued
        ? '護盾'
        : hit.event.perfect
          ? '全清'
          : contact(hit.event, hit.age).label;
    if (rims[i].dataset.contact !== label) {
      // The Chinese label stays the styling key. The caption is what shows.
      rims[i].dataset.contact = label;
      rims[i].dataset.caption = label && tr(label);
    }
  }
  if (replay) {
    const title =
      names[clip.side] +
      ' · ' +
      clip.title +
      (replay.impact
        ? ' +' +
          clip.gain +
          '｜' +
          tr`消${clip.event.lines}` +
          (clip.event.blocked ? ' ' + tr`守${clip.event.blocked}` : '') +
          (clip.event.sent ? ' ' + tr`攻${clip.event.sent}` : '')
        : '');
    if (replayLabel.textContent !== title) replayLabel.textContent = title;
    replayLabel.className = clip.side ? 'pink' : 'blue';
    replayLabel.style.setProperty('--progress', replay.progress * 100 + '%');
  } else ink(dt, delay ? moodAfter(boards, mode) : moodOf(boards, left));
  updateGuess();
  hud.render(
    view,
    replay?.left ?? left,
    dt,
    !paused && !delay && !replay ? mode : 0,
    replay?.notices ?? impacts,
  );
  broadcast.render(replay?.left ?? left);
  updateFaces(
    view,
    replay ? null : winner(boards, left),
    replay?.impacts ?? impacts.filter((p) => p.age < IMPACT_MS),
    pressure(view, replay?.left ?? left),
    replay ? null : DURATION - left,
  );
  if (!shield.hidden) {
    const text = tr(boards[0].rescue ? '護盾 ×1' : '護盾已用');
    if (shield.textContent !== text) shield.textContent = text;
    shield.classList.toggle('spent', !boards[0].rescue);
  }
  const busy = mode === 1 && !waiting && !delay && !paused;
  if (busy !== wasBusy)
    document.body.classList.toggle('busy', (wasBusy = busy));
  solo.render(boards[0], !delay);
  renderBoard(view, active);
}
function visibleImpacts(entries) {
  return reducedMotion.matches
    ? []
    : entries.filter(
        ({ event: e, age }) =>
          age <
          Math.max(
            contact(e, age).duration,
            e.rescued ? 640 : 0,
            e.perfect ? 680 : 0,
            e.sent
              ? IMPACT_MS
              : e.rise
                ? 540
                : e.lines
                  ? 450
                  : e.travel
                    ? 180
                    : 140,
          ),
      );
}
function renderBoard(view, active) {
  // Keep the composited WebGL image between board steps. The handwriting,
  // clock and HUD above are driven independently.
  if (
    !dirty &&
    !active.length &&
    view.every((b, i) => {
      const last = drawn[i];
      return (
        last &&
        last.shape === b.shape &&
        last.x === b.x &&
        last.y === b.y &&
        last.grid === b.grid &&
        last.dead === b.dead &&
        last.drop === (view === boards && drops[i])
      );
    })
  )
    return;
  dirty = false;
  cubes.count = ghost.count = glints.count = trails.count = 0;
  view.forEach((b, i) => {
    drawn[i] = {
      shape: b.shape,
      x: b.x,
      y: b.y,
      grid: b.grid,
      dead: b.dead,
      drop: view === boards && drops[i],
    };
    const score = $('.stats').children[i].querySelector('b');
    const value = String(b.score).padStart(5, '0');
    if (score.textContent !== value) {
      score.textContent = value;
      const stats = document
        .querySelectorAll('.record')
        [i].querySelectorAll('b');
      [b.cleared, b.attacks, b.bestCombo].forEach(
        (v, k) => (stats[k].textContent = v),
      );
    }
    const lock = active.findLast((p) => p.side === i);
    const response = lock ? contact(lock.event, lock.age) : null;
    const draw = (rows, x, y, mesh) =>
      rows.forEach((row, j) =>
        row.forEach((v, k) => {
          if (!v) return;
          const px = 1.5 + 14 * i + x + k;
          let py = H - 0.5 - y - j;
          if (rows === b.grid && view === boards && ko?.sides[i]) {
            // The beaten stack drops out from the floor up.
            const lag = (H - 1 - j) * 0.026 + (((k * 7 + j * 5) % 9) / 9) * 0.16;
            const t = Math.max(0, ko.age / 1000 - 0.12 - lag);
            py -= 19 * t * t;
            if (py < -0.6) return;
            cube(px, py, v);
            return;
          }
          if (rows !== b.grid || !response || response.t >= 1) {
            cube(px, py, v, 1, mesh);
            return;
          }
          const hit = lock.event;
          const near = hit.lines
            ? j >= Math.min(...hit.rows) - 2
            : hit.shape[j + hit.rise - hit.y]?.[k - hit.x];
          const press = near ? response.squash : 0;
          const offset =
            response.kind === 'cancel' ? Math.sign(4 - k) * response.force : 0;
          cubes.setMatrixAt(
            cubes.count,
            m
              .makeScale(1 + press * 0.32, 1 - press, 1)
              .setPosition(px + offset, py - press * 0.45 - response.force, 0),
          );
          cubes.setColorAt(cubes.count++, color.setHex(palette[v]));
        }),
      );
    const rise = lock?.event.rise || 0;
    draw(b.grid, 0, rise ? rise * (1 - response.t) ** 4 : 0);
    if (!b.dead) {
      draw(b.shape, b.x, b.landing ?? b.dropY(), ghost);
      draw(b.shape, b.x, view === boards && drops[i] ? b.dropY() : b.y);
    }
  });
  active.forEach(drawImpact);
  // Draw a thin perimeter on the next landing above every pulse and shard.
  if (active.length)
    view.forEach((b, i) => {
      if (b.dead) return;
      const y = b.landing ?? b.dropY();
      b.shape.forEach((row, j) =>
        row.forEach((v, k) => {
          if (!v) return;
          const x = 1.5 + 14 * i + b.x + k,
            cy = H - y - j - 0.5;
          for (const dir of [-1, 1]) {
            if (!b.shape[j - dir]?.[k])
              chip(x, cy + dir * 0.435, 0.9, 0.055, 0xffffff, 0.76, 0);
            if (!row[k + dir])
              chip(x + dir * 0.435, cy, 0.055, 0.9, 0xffffff, 0.76, 0);
          }
        }),
      );
    });
  dirty = active.length > 0;
  for (const mesh of [cubes, ghost, glints, trails]) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  present();
}
requestAnimationFrame(frame);
