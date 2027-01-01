import { bindLanguage, tr, localize, localizedLink } from './lang';
import { unlockEffects, soundEnabled, toggleSound } from './impact';
import { styles } from './motion';
import { sampleMatch, type Sample } from './samples';
import { arena } from './arena';
import { Chess, type Square, type PieceSymbol, type Move } from 'chess.js';
import { piece, sky } from './art';
import './style.css';
import './themes.css';
import { mountRoyal } from './royal';
import './royal.css';
const $ = (s: string) => document.querySelector<HTMLElement>('#' + s)!;
declare global {
  interface Window {
    chessArrival: {
      artwork: Promise<void[]>;
      advance(message: string, units?: number): void;
    };
  }
}
const { artwork, advance } = window.chessArrival;
const nextPaint = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
document.querySelector('#arrival h1')!.textContent = tr('星夜巫師棋');
document
  .querySelector('#arrival .track')!
  .setAttribute('aria-label', tr('棋局載入進度'));
advance(tr('展開星夜棋盤'));
await nextPaint();
const game = new Chess(),
  dialog = document.querySelector('dialog')!;
const names = {
  p: '兵',
  r: '城堡',
  b: '主教',
  k: '國王',
  q: '皇后',
  n: '騎士',
};
const value = { p: 100, r: 500, b: 320, k: 0, q: 900, n: 310 };
let selected: Square | null = null,
  local = new URLSearchParams(location.search).get('mode') === 'local',
  timer = 0;
let busy = false;
const canvas = $('arena') as HTMLCanvasElement;
function startArena() {
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true }))
    return null;
  // Size the visible layout before measuring the camera or allocating its framebuffer.
  document.body.classList.add('three');
  try {
    return arena(canvas, (sq) => selectSquare(sq as Square));
  } catch (error) {
    console.error(tr('3D 棋盤初始化失敗'), error);
    document.body.classList.remove('three');
    return null;
  }
}
const world = startArena();
if (world) mountRoyal();
else document.body.insertAdjacentHTML('afterbegin', sky());
advance(tr('喚醒石像'));
function lock(b: boolean) {
  busy = b;
  document
    .querySelectorAll<HTMLSelectElement>('.chess-picker')
    .forEach((el) => (el.disabled = b));
  for (const btn of document.querySelectorAll<HTMLButtonElement>(
    'aside button,#royal .dock button,#royal .faction,#royal #view',
  ))
    btn.disabled = b;
}
function render() {
  if (world) world.sync(game, selected);

  const moves = selected ? game.moves({ square: selected, verbose: true }) : [];
  const history = game.history({ verbose: true }),
    last = history.at(-1);
  if (!world) {
    let html = '';
    for (let i = 0; i < 64; i++) {
      const file = 'abcdefgh'[i % 8],
        rank = 8 - Math.floor(i / 8),
        sq = (file + rank) as Square;
      const p = game.get(sq),
        move = moves.find((m) => m.to === sq);
      const marks = [
        (i + rank) % 2 ? 'dark' : '',
        sq === selected ? 'chosen' : '',
        move ? (move.captured ? 'hit' : 'legal') : '',
        last && (sq === last.from || sq === last.to) ? 'last' : '',
        p?.type === 'k' && p.color === game.turn() && game.inCheck()
          ? 'danger'
          : '',
      ];
      html += `<button id="${sq}" class="${marks.join(' ')}" aria-label="${sq} ${p ? tr(p.color === 'w' ? '白' : '黑') + ' ' + tr(names[p.type]) : ''}">${p ? piece(p.type, p.color) : ''}${i % 8 === 0 ? '<i>' + rank + '</i>' : ''}${rank === 1 ? '<small>' + file + '</small>' : ''}</button>`;
    }
    $('board').innerHTML = html;
  }
  const white = game.turn() === 'w',
    end = game.isGameOver();
  const status = tr(
    game.isCheckmate()
      ? white
        ? '黑方獲勝'
        : '白方獲勝'
      : game.isDraw()
        ? '和棋'
        : !local && !white
          ? '電腦思考中…'
          : white
            ? '白方回合'
            : '黑方回合',
  );
  const hint = tr(
    game.isCheckmate()
      ? '將死'
      : game.isStalemate()
        ? '逼和'
        : game.isThreefoldRepetition()
          ? '三次重複局面'
          : game.isInsufficientMaterial()
            ? '子力不足'
            : end
              ? '五十回合規則'
              : game.inCheck()
                ? '將軍！請保護國王'
                : !local && !white
                  ? '黑方正在施法'
                  : selected
                    ? tr(names[game.get(selected)!.type]) +
                      ' · ' +
                      selected +
                      '　' +
                      tr('選擇落點')
                    : local
                      ? '點選棋子開始移動'
                      : '你執白棋，點選棋子移動',
  );
  if (!world)
    $('turn').innerHTML =
      piece('k', game.isCheckmate() ? (white ? 'b' : 'w') : game.turn()) +
      '<div><strong>' +
      status +
      '</strong><br>' +
      hint +
      '</div>';
  else {
    const extra =
      end || game.inCheck()
        ? hint
        : selected
          ? tr(names[game.get(selected)!.type]) + ' ' + selected
          : '';
    $('turn').innerHTML =
      piece('k', game.isCheckmate() ? (white ? 'b' : 'w') : game.turn()) +
      '<strong>' +
      status +
      (extra ? '<span class="extra">' + extra + '</span>' : '') +
      '</strong>';
    $('turn').title = hint;
  }
  $('moves').innerHTML =
    history
      .map(
        (m, i) =>
          (i % 2 ? '' : '<em>' + (1 + i / 2) + '.</em>') +
          '<span>' +
          m.san +
          '</span>',
      )
      .join('') || '<p>✧　尚未走棋　✧</p>';
  $('moves').scrollTop = $('moves').scrollHeight;
  const remaining = game
    .board()
    .flat()
    .filter((p) => p?.color === 'w').length;
  const black = game
    .board()
    .flat()
    .filter((p) => p?.color === 'b').length;
  $('whiteStat').innerHTML =
    tr('在陣') + ' ' + remaining + ' · ' + tr('擊破') + ' ' + (16 - black);
  $('blackStat').innerHTML =
    tr('在陣') + ' ' + black + ' · ' + tr('擊破') + ' ' + (16 - remaining);
  $('ivory').classList.toggle('current', white);
  $('obsidian').classList.toggle('current', !white);
  $('count').textContent = tr('{0} 手', history.length);
  $('undo').toggleAttribute('disabled', !last);
  $('local').setAttribute('aria-pressed', String(local));
  $('ai').setAttribute('aria-pressed', String(!local));
  $('local').classList.toggle('active', local);
  $('ai').classList.toggle('active', !local);
}
async function play(m: Move) {
  if (busy) return;
  if (world) {
    lock(true);
    await world.animate(m);
    lock(false);
  }

  game.move(m);
  selected = null;
  render();
  if (!world) {
    const cell = $(m.to),
      size = cell.offsetWidth;
    const dx = (m.from.charCodeAt(0) - m.to.charCodeAt(0)) * size,
      dy = (+m.to[1] - +m.from[1]) * size;
    const actor = cell.querySelector('svg')!;
    actor.style.zIndex = '2';
    actor.animate(
      [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }],
      { duration: 260, easing: 'ease-out' },
    ).onfinish = () => (actor.style.zIndex = '');
    if (m.captured) {
      const target = m.isEnPassant() ? $(m.to[0] + m.from[1]) : cell;
      const fx = document.createElement('div');
      fx.className = 'burst';
      target.append(fx);
      fx.innerHTML = piece(m.captured, game.turn());
      fx.animate(
        [
          { opacity: 1 },
          { opacity: 1, offset: 0.35 },
          {
            opacity: 0,
            transform: 'scale(1.4)',
            filter: 'brightness(4) blur(5px)',
          },
        ],
        550,
      ).onfinish = () => fx.remove();
      for (let i = 0; i < 20; i++) {
        const shard = document.createElement('b');
        target.append(shard);
        shard.animate(
          [
            { opacity: 0 },
            { opacity: 1, offset: 0.05 },
            {
              opacity: 0,
              transform: `rotate(${i * 137}deg) translateY(${size * (0.55 + Math.random())}px) rotate(120deg)`,
            },
          ],
          { duration: 540, delay: 190, fill: 'both' },
        ).onfinish = () => shard.remove();
      }
    }
  }
  if (!local && game.turn() === 'b' && !game.isGameOver())
    timer = window.setTimeout(reply, 850);
}
function reply() {
  let best = -Infinity,
    choice: Move | undefined;
  for (const move of game.moves({ verbose: true })) {
    game.move(move);
    const replies = game.moves({ verbose: true });
    const loss = Math.max(
      0,
      ...replies.map((m) =>
        m.san.endsWith('#') ? 100000 : m.captured ? value[m.captured] : 0,
      ),
    );
    const center = 'd4 e4 d5 e5'.includes(move.to) ? 30 : 0;
    const score =
      (move.captured ? value[move.captured] : 0) +
      (move.promotion ? value[move.promotion] - 100 : 0) +
      (move.san.endsWith('#') ? 100000 : 0) +
      center -
      loss +
      Math.random() * 25;
    game.undo();
    if (score > best) {
      best = score;
      choice = move;
    }
  }
  if (choice) play(choice);
}
function popup(html: string) {
  $('content').innerHTML = html;
  localize($('content'));
  if (!dialog.open) dialog.showModal();
}
$('board').onclick = (e) => {
  const sq = (e.target as Element).closest('button')?.id as Square;
  if (sq) selectSquare(sq);
};
function selectSquare(sq: Square) {
  if (busy || game.isGameOver() || (!local && game.turn() === 'b')) return;
  const options = selected
    ? game.moves({ square: selected, verbose: true }).filter((m) => m.to === sq)
    : [];
  if (options.length > 1) {
    popup(
      '<h2>選擇升變棋子</h2>' +
        options
          .map(
            (m) =>
              '<button id="promote' +
              m.promotion +
              '">' +
              names[m.promotion as PieceSymbol] +
              '</button>',
          )
          .join(''),
    );
    for (const m of options)
      $('promote' + m.promotion).onclick = () => {
        dialog.close();
        play(m);
      };
  } else if (options.length) play(options[0]);
  else {
    selected =
      sq !== selected && game.get(sq)?.color === game.turn() ? sq : null;
    render();
  }
}
$('undo').onclick = () => {
  clearTimeout(timer);
  game.undo();
  if (!local && game.turn() === 'b') game.undo();
  selected = null;
  render();
};
function reset(mode: boolean) {
  clearTimeout(timer);
  local = mode;
  game.reset();
  selected = null;
  render();
}
$('reset').onclick = () => reset(local);
$('ai').onclick = () => {
  if (local) reset(false);
};
$('local').onclick = () => {
  if (!local) reset(true);
};
$('close').onclick = () => dialog.close();
$('view').onclick = () => {
  if (world && !busy)
    $('view').setAttribute('aria-pressed', String(world.toggle()));
};
canvas.addEventListener('pointerdown', unlockEffects);
const demoButton = $('demo') as HTMLButtonElement;
function attackMenu() {
  if (!world || busy) return;
  const columns = (['w', 'b'] as const)
    .map(
      (side) =>
        '<section><strong>' +
        (side === 'w' ? '聖殿守衛' : '黑曜軍團') +
        '</strong>' +
        order
          .map((t) => {
            const id = `${side}${t}` as Sample;
            return (
              '<button data-attack="' +
              id +
              '"><small>' +
              names[t] +
              '</small>' +
              styles[id].name +
              '</button>'
            );
          })
          .join('') +
        '</section>',
    )
    .join('');
  popup(
    '<h2>招式演練</h2><div class="attacks">' +
      columns +
      '</div><button id="effects"></button>',
  );
  const effects = $('effects');
  function soundLabel() {
    effects.textContent = tr(soundEnabled() ? '撞擊音效　開' : '撞擊音效　關');
    effects.setAttribute('aria-pressed', String(soundEnabled()));
  }
  soundLabel();
  effects.onclick = () => {
    toggleSound();
    soundLabel();
  };
  document.querySelectorAll<HTMLButtonElement>('[data-attack]').forEach(
    (btn) =>
      (btn.onclick = () => {
        dialog.close();
        unlockEffects();
        void showDuel(false, btn.dataset.attack as Sample);
      }),
  );
}
demoButton.onclick = attackMenu;
async function showDuel(still = false, id: Sample = 'wn') {
  if (!world || busy) return;
  clearTimeout(timer);
  lock(true);
  const { game: sample, from, to } = sampleMatch(id);
  world.sync(sample, null);
  $('turn').innerHTML =
    '<strong>' +
    tr(id[0] === 'w' ? '象牙' : '黑曜') +
    ' ' +
    tr(names[id[1] as PieceSymbol]) +
    '　⚔　' +
    tr(styles[id].name) +
    '</strong>';
  await world.animate(
    sample.move({ from, to }),
    true,
    still
      ? (resume) => {
          const caption = demoButton.querySelector('span')!;
          const label = caption.textContent;
          caption.classList.add('resume');
          demoButton.disabled = false;
          caption.textContent = tr('▶ 繼續播放');
          demoButton.onclick = () => {
            demoButton.disabled = true;
            caption.textContent = label;
            caption.classList.remove('resume');
            demoButton.onclick = attackMenu;
            const url = new URL(location.href);
            url.searchParams.delete('duel');
            history.replaceState(null, '', url);
            resume();
          };
        }
      : undefined,
  );
  lock(false);
  render();
  if (!local && game.turn() === 'b' && !game.isGameOver())
    timer = window.setTimeout(reply, 500);
}
$('book').onclick = () =>
  popup(
    '<h2>' +
      tr('對弈紀錄') +
      ' · ' +
      $('count').textContent +
      '</h2><div class="history">' +
      $('moves').innerHTML +
      '</div>',
  );
const order: PieceSymbol[] = ['k', 'q', 'b', 'n', 'r', 'p'];
let faction: 'w' | 'b' = 'w',
  index = 3,
  inspecting = false;
const equipment = {
  w: [
    '王冠與聖劍',
    '月冠與新月長戟',
    '雙尖冠與牧杖',
    '馬首、長劍與鳶盾',
    '城垛塔盾與戰鎚',
    '長矛與圓盾',
  ],
  b: [
    '日冕與黑曜巨劍',
    '日輪與雙鐮',
    '熔晶法杖',
    '焰鬃、長槍與日盾',
    '重裝城垛與巨拳',
    '戰斧與圓盾',
  ],
};
function inspect(side = faction, i = index) {
  if (!world || busy) return;
  clearTimeout(timer);
  inspecting = true;
  faction = side;
  index = i;
  document.body.classList.add('gallery');
  $('inspector').hidden = false;
  const t = order[i];
  const url = new URL(location.href);
  url.searchParams.delete('knight');
  url.searchParams.set('piece', side + t);
  history.replaceState(null, '', url);
  document.body.classList.remove('enlarged');
  $('name').textContent = tr(names[t]);
  $('weapon').textContent = tr(equipment[side][i]);
  $('teamw').classList.toggle('active', side === 'w');
  $('teamb').classList.toggle('active', side === 'b');
  $('concept').className = side;
  $('concept').style.backgroundPosition =
    [side === 'w' ? '3%' : '2%', '50%', '98%'][i % 3] +
    ' ' +
    (i < 3 ? '1%' : '96%');
  world.inspect({ color: side, type: t });
  $('zoom').textContent = tr('放大細節');
  document
    .querySelectorAll('[data-angle]')
    .forEach((b, j) => b.classList.toggle('active', !j));

  order.forEach((v, j) => $('type' + v).classList.toggle('active', i === j));
}
function leave() {
  const url = new URL(location.href);
  url.searchParams.delete('knight');
  url.searchParams.delete('piece');
  history.replaceState(null, '', url);
  if (!inspecting || !world) return;
  inspecting = false;
  document.body.classList.remove('gallery', 'enlarged');
  $('inspector').hidden = true;
  world.inspect(null);
  render();
  if (!local && game.turn() === 'b' && !game.isGameOver())
    timer = window.setTimeout(reply, 500);
}
$('types').innerHTML = order
  .map((t) => '<button id="type' + t + '">' + names[t] + '</button>')
  .join('');
order.forEach((t, i) => ($('type' + t).onclick = () => inspect(faction, i)));
$('gallery').onclick = () => inspect();
$('ivory').onclick = $('teamw').onclick = () =>
  inspect('w', inspecting ? index : 0);
$('obsidian').onclick = $('teamb').onclick = () =>
  inspect('b', inspecting ? index : 0);
$('return').onclick = leave;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') leave();
});
$('help').onclick = () =>
  popup(
    '<h2>巫師棋玩法</h2><p>白方先行。按住滑鼠左鍵左右拖曳可旋轉棋盤，上下拖曳可調整俯仰角，滾輪或雙指捏合可縮放。按相機按鈕可切換全盤斜視與俯視，並重設縮放。「示範吃子」可試玩十二種招式及開關音效，不影響棋局。點選棋子，再點光點移動或點紅圈吃子。將死對方國王即可獲勝。</p><p>車走直線，主教走斜線，皇后兩者皆可。騎士跳日字，國王走一格。兵直行斜吃，起步可走兩格。</p><p>支援王車易位、吃過路兵與升變。三次重複局面或五十回合未動兵且未吃子會自動和棋。切換模式會重新開局。</p><a href="../../wizard-chess/chess-js-license.txt" target="_blank" rel="noopener">chess.js 授權</a><div id="report-slot"></div>',
  );

if (world)
  $('options').onclick = () => {
    if (busy) return;
    popup(
      '<h2>遊戲設定</h2><div class="preferences"><button id="soundSetting"></button><button id="skinSetting">切換場景</button></div>',
    );
    $('content').append(picker());
    const sound = $('soundSetting');
    const refresh = () => {
      sound.textContent = tr(soundEnabled() ? '撞擊音效　開' : '撞擊音效　關');
      sound.setAttribute('aria-pressed', String(soundEnabled()));
    };
    refresh();
    sound.onclick = () => {
      toggleSound();
      refresh();
    };
    $('skinSetting').onclick = () => {
      dialog.close();
      $('themes').click();
    };
  };
const themes = { orbit: '星軌天儀', mist: '雲海丹青', forge: '熔火戰境' };
type Theme = keyof typeof themes;
const params = new URLSearchParams(location.search);
let theme: Theme = 'orbit';
function choose(id: Theme) {
  theme = id;
  document.body.dataset.theme = id;
  ($('themes').querySelector('span') ?? $('themes')).textContent = tr(
    themes[id],
  );
  world?.theme(id);
}
$('themes').onclick = () => {
  popup(
    '<h2>選擇場景</h2><div class="options">' +
      (Object.keys(themes) as Theme[])
        .map(
          (id, i) =>
            '<button data-skin="' +
            id +
            '" class="' +
            (id === theme ? 'active' : '') +
            '"><span>' +
            String.fromCharCode(65 + i) +
            '　' +
            tr(themes[id]) +
            '</span></button>',
        )
        .join('') +
      '</div>',
  );
  document.querySelectorAll<HTMLButtonElement>('[data-skin]').forEach(
    (b) =>
      (b.onclick = () => {
        const id = b.dataset.skin as Theme;
        choose(id);
        const url = new URL(location.href);
        url.searchParams.set('theme', id);
        history.replaceState(null, '', url);
        dialog.close();
      }),
  );
};
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-angle]'))
  b.onclick = () => {
    document
      .querySelectorAll('[data-angle]')
      .forEach((x) => x.classList.toggle('active', x === b));
    world?.orient(
      b.dataset.angle === 'concept' ? undefined : Number(b.dataset.angle),
    );
  };
$('zoom').onclick = () => {
  $('zoom').textContent = document.body.classList.toggle(
    'enlarged',
    world?.magnify() ?? false,
  )
    ? tr('全身')
    : tr('放大細節');
};
function syncLanguage() {
  const home = document.querySelector<HTMLAnchorElement>('#home, header a');
  if (home) home.href = localizedLink(home.href);
  if (world)
    ($('themes').querySelector('span') ?? $('themes')).textContent = tr(
      themes[theme],
    );
  if ($('soundSetting') && dialog.open) $('options').click();
  render();
}
const picker = bindLanguage(world ? $('royal') : document.body, syncLanguage);
if (world) {
  let prepared = 0;
  let lastPaint = performance.now();
  for (const piece of game.board().flat()) {
    if (!piece) continue;
    world.prepare(piece);
    advance(tr('喚醒石像') + '　' + ++prepared + ' / 32');
    if (performance.now() - lastPaint > 16) {
      await nextPaint();
      lastPaint = performance.now();
    }
  }
} else advance(tr('配置平面棋子'), 32);
await artwork;
advance(tr('點亮棋盤'), 0);
await nextPaint();
const initial = params.get('theme');
choose(initial === 'mist' || initial === 'forge' ? initial : 'orbit');
render();
const demoID = params.get('attack') ?? '';
const requested = params.get('piece') ?? '';
if (/^[wb][kqbnrp]$/.test(requested))
  inspect(
    requested[0] as 'w' | 'b',
    order.indexOf(requested[1] as PieceSymbol),
  );
else if (params.has('knight')) inspect('w', 3);
else if (Object.hasOwn(styles, demoID))
  void showDuel(params.has('duel'), demoID as Sample);
else if (params.has('attack')) attackMenu();
else if (params.has('duel')) void showDuel(true);

// Reveal only after layout and the submitted frame.
await nextPaint();
advance(tr('棋局就緒'));
await nextPaint();
document.body.classList.remove('loading');
$('arrival').remove();
