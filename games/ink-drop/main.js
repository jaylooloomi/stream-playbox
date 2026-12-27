import { frameMonitor } from './stalls';
import { contact, shards } from './contact.js';
import { Review, copyPair } from './retry';
import { createSolo, difficulties, summary, verdict } from './solo.js';
import { createBroadcast } from './broadcast';
import { faces, portrait } from './mascot';
import { createStory, episode, streakAfter } from './story';
import './rivals.css';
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
import { createPair, tick, winner, DURATION, STEP } from './duel';
import { Highlights, sampleReplay, NOTICE_MS, IMPACT_MS } from './replay';
import { ink, cheer } from './ink';
const $ = (s) => document.querySelector(s);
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
  0x8896b2,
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
function resize() {
  dirty = true;
  const w = $('#arena').clientWidth;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1440 / Math.max(w, 1)));
  renderer.setSize(w, w * 0.64, false);
}
new ResizeObserver(resize).observe($('#arena'));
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
const rims = [...document.querySelectorAll('.well')];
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
      ? '已選 ' + names[pick]
      : open
        ? '猜誰贏？ ' + Math.ceil((left - 50000) / 1000) + ' 秒'
        : '本局已封盤';
  const label = status + ' · 連中 ' + streak;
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
  choice.textContent = index === 0 ? '練習 · 有提示' : label;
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
      button.textContent = toggle
        ? '練習 · 提示' + (hints ? '開' : '關')
        : '練習 · 有提示';
    button.disabled = !toggle && !waiting && !delay && !paused;
    button.title = toggle
      ? '切換提示 · G'
      : button.disabled
        ? '暫停後可換難度重開'
        : '切換難度會重開';
  });
}
const mixer = setupAudio();
mixer.onclose = () => {
  input.reset();
  previous = performance.now();
};
let updateFaces;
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
function toggleReplay() {
  if (!clip || paused) return;
  autoReplay = false;
  if ($('#result .watch')) $('#result .watch').textContent = '精彩回放 · R';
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
  cheer('加油');
  boards = checkpoint
    ? copyPair(checkpoint.boards)
    : createPair(mode, roundSeed, false, level);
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
      $('.stats').children[i].querySelector('svg').outerHTML +
      names[i] +
      '<div class="reaction"></div><small>消行</small><b>0</b><small>發送行數</small><b>0</b><small>最高連擊</small><b>0</b>';
  });
  updateFaces = faces(mode ? 0 : season);
}
function pause() {
  if (!paused && mode && delay && replayTime === null) return;
  paused = !paused;
  difficultyState();
  document.body.classList.toggle('paused', paused);
  input.reset();
  $('#pause').textContent = paused ? '暫停中 · P 繼續' : '';
  buttons[3].textContent = paused ? '繼續' : '暫停';
}
function select(n) {
  if (mode !== n) streak = 0;
  mode = n;
  document.body.classList.toggle('duo', n === 2);
  guess.hidden = !!mode;
  document.body.classList.toggle('play', !!mode);
  round = 0;
  wins = [0, 0];
  if (paused) pause();
  buttons.forEach((b, i) => b.classList.toggle('active', i === n));
  $('nav').innerHTML =
    n === 2
      ? navigator.maxTouchPoints
        ? '點預覽換塊一次<br>輕點旋轉 · 左右拖曳移動 · 下滑直落'
        : '1P　A D 移動　W 旋轉　S 快落　空白鍵直落　Q 換塊<br>2P　← → 移動　↑ 旋轉　↓ 快落　Enter 直落　/ 換塊'
      : '60 秒搶分 · 連消可攻擊或抵銷 · 堆頂即敗 · H 隱藏介面';
  $('#level').hidden = n !== 1;
  if (n === 1) {
    $('nav').innerHTML =
      '<span class="keys">← → 移動　↑ 旋轉　↓ 快落　空白鍵直落　Q 換塊<br></span>';
    input.touch($('nav'));
    $('nav').insertAdjacentHTML(
      'beforeend',
      '<div class="win-rule">60 秒結束時高分勝 · 誰先堆頂誰輸</div>',
    );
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
    b.dead ||
    delay ||
    paused ||
    unavailable ||
    drops[0] ||
    challenge.open ||
    mixer.open
  )
    return;
  // Exactly one legal placement per deliberate tap, never schedule another
  // piece. Use the same route and ordinary drop/lock/score as manual input.
  for (const { dx, shape } of suggest(b).path) {
    if (!b.move(dx, 0, shape)) return;
  }
  if (align) {
    dirty = true;
    act(0, 'align');
  } else act(0, 'drop');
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
    e.lines + ' 行',
    e.blocked && '抵銷 ' + e.blocked,
    e.sent && '攻擊 ' + e.sent,
  ]
    .filter(Boolean)
    .join(' · ');
}
function feedback(i, e) {
  const { lines, gain } = e;
  const b = boards[i];
  strike(e, i);
  impacts.push({ event: e, side: i, age: 0 });
  if (lines) {
    if (b.blocked) cheer('守住');
    else if (b.combo >= 2) cheer('連擊');
    else if (lines >= 2) cheer('漂亮');
    const event = describe(e);
    hud.announce(
      i,
      (b.combo > 1 ? b.combo + ' 連擊 · ' : '') + event + '  +' + gain,
    );
  }
}
// One instanced layer for contact highlights and the exact pre-collapse rows.
const glints = new T.InstancedMesh(
  new T.PlaneGeometry(),
  new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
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
    blending: T.AdditiveBlending,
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
  if (!mode) season = streakAfter(season, i);
  clip = history.clip(i);
  if (clip) {
    challenge.save(clip.puzzle, round, names[clip.side]);
    broadcast.invite(clip.puzzle, '第 ' + round + ' 局 · ' + names[clip.side]);
  }
  autoReplay = !!clip && !mode && !reducedMotion.matches;
  delay = mode ? Infinity : autoReplay ? 1700 : 3500;
  solo.finish();
  difficultyState();
  if (i >= 0) wins[i]++;
  if (!mode && pick >= 0 && i >= 0) streak = pick === i ? streak + 1 : 0;
  const outcome =
    mode || pick < 0 || i < 0 ? '' : pick === i ? '　預測成功！' : '　下局再猜';
  hud.score(wins);
  input.reset();
  effect(resultEffect(mode, i));
  const reason = boards.every((b) => b.dead)
    ? '同時堆頂'
    : boards.some((b) => b.dead)
      ? names[boards[0].dead ? 0 : 1] + ' 堆頂'
      : '時間到';
  if (!mode)
    $('#result').innerHTML =
      (i < 0 ? '平手！' : names[i] + ' 勝出！') +
      '<small>' +
      reason +
      '　' +
      boards[0].score +
      ' : ' +
      boards[1].score +
      outcome +
      '</small>';
  if (mode) {
    const result = $('#result');
    const title =
      i < 0
        ? '平手！'
        : mode === 1
          ? i === 0
            ? '你贏了！'
            : '電腦勝出'
          : names[i] + ' 勝出！';
    result.textContent = title;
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
      result.append(stats);
      const point = review.result();
      const reason = document.createElement('small');
      reason.className = 'turn-note';
      reason.textContent = point.text;
      const redo = document.createElement('button');
      redo.className = 'rewind';
      redo.textContent = '回到這手 · B';
      redo.onclick = () => {
        if (!paused) start(roundSeed, point);
      };
      result.append(reason, redo);
    }
    for (const [label, style] of [
      ['下一局', 'next'],
      ['同牌重試', 'retry'],
    ]) {
      const button = document.createElement('button');
      button.textContent = label;
      button.className = style;
      button.onclick = () => {
        if (!paused) start(style === 'retry' ? roundSeed : undefined);
      };
      result.append(button);
    }
  }
  if (clip) {
    const watch = document.createElement('button');
    watch.className = 'watch';
    watch.textContent = autoReplay ? '即將回放 · R' : '精彩回放 · R';
    watch.onclick = toggleReplay;
    $('#result').append(watch);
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
  if (action === 'swap') {
    if (b.swapped) return;
    if (!b.swapNext()) {
      hud.announce(
        i,
        b.pieceId === b.sequence[b.index]
          ? '同形，保留換塊'
          : '空間不足，保留換塊',
      );
      return;
    }
    review?.capture(boards, left);
    effect('spin');
    hud.announce(i, '已交換 · 原塊排下一手');
  }
  if (waiting) {
    waiting = false;
    solo.begin();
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
    if (dirty) renderer.render(scene, camera);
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
      const events = tick(boards, left, drops, mode ? [3.4, 1.9, 1][level] : 1);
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
    const label = hit ? contact(hit.event, hit.age).label : '';
    if (rims[i].dataset.contact !== label) rims[i].dataset.contact = label;
  }
  if (replay) {
    const title =
      names[clip.side] +
      ' · ' +
      clip.title +
      (replay.impact
        ? ' +' +
          clip.gain +
          '｜消' +
          clip.event.lines +
          (clip.event.blocked ? ' 守' + clip.event.blocked : '') +
          (clip.event.sent ? ' 攻' + clip.event.sent : '')
        : '');
    if (replayLabel.textContent !== title) replayLabel.textContent = title;
    replayLabel.className = clip.side ? 'pink' : 'blue';
    replayLabel.style.setProperty('--progress', replay.progress * 100 + '%');
  } else ink(dt);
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
          const px = 1.5 + 14 * i + x + k,
            py = H - 0.5 - y - j;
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
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
