import './fruitSlice.css';
import * as THREE from 'three';
import { generateSeed } from '../engine/prng';
import { screenToPlane } from './aim';
import { SliceAudio } from './audio';
import { FRUITS } from './catalog';
import { dailyId, duelUrl, MAX_SCORE, MOTION_TEXT, MOTIONS, parseDuel, rankTitle, ratioText, shareText, SHOTS, TIME_LIMIT, verdict, type Shot } from './challenge';
import { STYLES } from './composer';
import { isChoice, MusicPlayer, NATURE_ONLY, OFF } from './music';
import { QualityGovernor } from './quality';
import { loadProgress, recordFruit, recordTry, triesOf, updateProgress } from './progress';
import { FruitSandbox } from './sandbox';
import { safeStore } from './store';
import { languagePicker, locale } from '../i18n/tr';
import { localize, tr } from './lang';

localize();

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
const host = $('fruit-stage');
const label = $('fruit-name');
const hint = $('fruit-hint');
const line = document.querySelector<SVGLineElement>('#fruit-trail line')!;
const ring = document.querySelector<SVGCircleElement>('#fruit-trail circle')!;

function setHint(text: string): void {
  hint.textContent = text;
  hint.classList.toggle('is-on', !!text);
}

function flash(text: string): void {
  setHint(text);
  setTimeout(() => hint.textContent === text && setHint(''), 2200);
}

const MUSIC_KEY = 'fruit_slice_music';
/** 五位評審評分第一名，見 docs/fruit-slice-music.md */
const DEFAULT_MUSIC = 'orchard';
const store = safeStore(() => localStorage);
const progress = loadProgress(store);
/** 圖鑑縮圖：public/fruit-slice/book.webp 是 10×5 的合圖，順序同 FRUITS */
const thumbStyle = (i: number) => `--x:${(i % 10) / 9 * 100}%;--y:${Math.floor(i / 10) / 4 * 100}%`;

function renderBook(): void {
  const found = FRUITS.filter((f) => progress.seen[f.id]).length;
  const gold = FRUITS.filter((f) => progress.gold[f.id]).length;
  $('book-count').textContent = `${found}/${FRUITS.length}`;
  $('book-title').textContent = tr`水果圖鑑 ${found}/${FRUITS.length}，金色 ${gold}/${FRUITS.length}`;
  $('book-list').innerHTML = FRUITS.map((f) => {
    const n = progress.seen[f.id];
    const style = thumbStyle(FRUITS.indexOf(f));
    if (!n) return `<li class="is-unknown" style="${style}"><i></i><b>${tr('還沒遇到')}</b></li>`;
    return `<li class="${progress.gold[f.id] ? 'is-gold' : ''}" style="${style}"><i></i><b>${tr(f.zh)}</b><span>${tr`切過 ${n} 顆`}</span></li>`;
  }).join('');
}

/** 目標比例的長條示意：小塊在左 */
function renderGoal(index: number, target: number): void {
  $('challenge-hud').className = '';
  document.querySelector<HTMLElement>('#challenge-bar b')!.hidden = true;
  $('challenge-step').textContent = tr`第 ${index + 1} 刀，共 ${SHOTS} 刀`;
  $('challenge-motion').textContent = MOTION_TEXT[MOTIONS[index]];
  $('challenge-goal').textContent = target === 50 ? tr('切成一半') : tr`切成 ${ratioText(target)}`;
  document.querySelector<HTMLElement>('#challenge-bar i')!.style.width = `${target}%`;
}

/** 結果直接寫在題目面板上，並在比例條標出實際切到的位置，一眼看出差多少 */
function showVerdict(shot: Shot): void {
  $('challenge-hud').className = shot.score === 100 ? 'is-done is-perfect' : 'is-done';
  $('challenge-step').textContent =
    shot.actual === null ? tr`目標 ${ratioText(shot.target)}，時間到` : tr`目標 ${ratioText(shot.target)}，你切 ${ratioText(shot.actual, 1)}`;
  $('challenge-goal').innerHTML = `${verdict(shot)}<i>+${shot.score}</i>`;
  const needle = document.querySelector<HTMLElement>('#challenge-bar b')!;
  needle.hidden = shot.actual === null;
  if (shot.actual !== null) needle.style.left = `${shot.actual}%`;
}

/** 無法繼續時明確告訴玩家怎麼辦 */
function fail(text: string): void {
  const cover = $('fruit-loading');
  cover.classList.remove('is-done');
  cover.querySelector('span')!.textContent = text;
  cover.querySelector('div')!.hidden = true;
}

async function start(): Promise<void> {
  const { default: RAPIER } = await import('@dimforge/rapier3d-compat');
  await RAPIER.init();
  const audio = new SliceAudio();
  // 優先順序：網址參數 > 上次選擇 > 預設
  const savedMusic = [params.get('music'), store.getItem(MUSIC_KEY)].find((v) => isChoice(v ?? null));
  const music = new MusicPlayer(savedMusic ?? DEFAULT_MUSIC, generateSeed);
  audio.onReady = (ctx, output) => music.attach(ctx, output);
  let slashed = false;
  /** 本局累計分，與要追的分數（朋友或自己上一次） */
  let total = 0;
  let rival: { who: string; score: number } | null = null;
  const renderTotal = (left: number) => {
    const gap = rival ? rival.score - total : 0;
    const chase = !rival ? '' : left === 1 && gap > 0 ? tr`，最後一刀 ${gap} 分追平${rival.who}` : tr`，${rival.who} ${rival.score}`;
    $('challenge-total').textContent = tr`累計 ${total} 分${chase}`;
  };
  const seedParam = Number(params.get('seed'));
  const box = new FruitSandbox(host, RAPIER, audio, {
    seed: seedParam > 0 ? seedParam : generateSeed(),
    first: params.get('fruit') ?? undefined,
    sync: params.get('debug') === '1' && params.get('manual') === '1',
    onAim(index, target) {
      $('challenge-hud').hidden = false;
      renderGoal(index, target);
      setHint(index === 0 ? tr('在水果上畫一條線，一刀定生死') : index === 2 ? tr('抓準時機再切，按住有 1 秒慢動作') : '');
    },
    onMiss() {
      setHint(tr('沒切到，再畫一次'));
    },
    onShot(shot, index) {
      setHint('');
      showVerdict(shot);
      total += shot.score;
      renderTotal(SHOTS - index - 1);
    },
    onFinish(shots) {
      leaveChallenge();
      showResult(shots);
    },
    onFruit(kind, count, golden) {
      let isNew = false;
      updateProgress(store, progress, (p) => (isNew = recordFruit(p, kind.id, golden)));
      renderBook();
      label.classList.toggle('is-gold', golden);
      label.innerHTML = `<b>${golden ? tr`金色${tr(kind.zh)}` : tr(kind.zh)}</b><span>${locale === 'en' ? '' : kind.en}</span><i>${isNew ? tr('圖鑑新發現！') : tr`第 ${count} 顆`}</i>`;
      label.classList.remove('is-on');
      void label.offsetWidth;
      label.classList.add('is-on');
    },
    onChopped() {
      flash(tr('切夠碎了，換下一顆'));
    },
    onIdle(waiting) {
      if (waiting && !slashed && !box.inChallenge && !hint.textContent) setHint(tr('在水果上畫一刀，或按「下一顆」'));
    },
  });
  await box.prepare((r) => ($('fruit-progress').style.width = `${Math.round(r * 100)}%`));
  $('fruit-loading').classList.add('is-done');

  const settings = $('settings');
  const settingsButton = $<HTMLButtonElement>('btn-settings');
  const openSettings = () => {
    settings.hidden = false;
    settingsButton.setAttribute('aria-expanded', 'true');
  };
  function closeSettings(): void {
    settings.hidden = true;
    settingsButton.setAttribute('aria-expanded', 'false');
  }

  // ── 平分挑戰 ──
  const result = $<HTMLDialogElement>('challenge-result');
  const book = $<HTMLDialogElement>('fruit-book');
  const challengeButton = $<HTMLButtonElement>('btn-challenge');
  let lastShots: Shot[] = [];
  /** 朋友下的戰帖；打完一次就收起來 */
  let duel = parseDuel(params);
  let puzzleId = 0;
  let openedAt = 0;
  let isDaily = false;
  // 另一個分頁可能剛打完，先重讀存檔再判斷
  const playedToday = () => Object.assign(progress, loadProgress(store)).daily.id === dailyId(Date.now());
  function showIdleLabel(): void {
    const played = playedToday();
    const text = duel ? tr('接受戰帖') : !played ? tr('今日挑戰') : progress.unfinished === dailyId(Date.now()) ? tr('重練今日題') : tr('平分挑戰');
    challengeButton.innerHTML = `<b>${text}</b><small>${tr('5 刀切準比例')}</small>`;
    challengeButton.classList.toggle('is-new', !!duel || !played);
  }
  addEventListener('storage', () => {
    if (!box.inChallenge) showIdleLabel();
    renderBook();
  });
  showIdleLabel();
  if (duel) setHint(tr`朋友切了 ${duel.score} 分，按「接受戰帖」切同一組水果`);
  function leaveChallenge(): void {
    music.setDrive(false);
    document.body.classList.remove('is-challenge');
    showIdleLabel();
    $('challenge-hud').hidden = true;
    setHint('');
  }
  function toggleChallenge(): void {
    if (box.inChallenge) {
      box.stopChallenge();
      leaveChallenge();
      return;
    }
    const id = duel?.id ?? (playedToday() ? (progress.unfinished === dailyId(Date.now()) ? progress.unfinished : 1 + (generateSeed() % 9_999_999)) : dailyId(Date.now()));
    beginChallenge(id, duel && { who: tr('朋友'), score: duel.score });
  }
  function beginChallenge(id: number, chase: typeof rival): void {
    closeSettings();
    book.close();
    result.close();
    document.body.classList.add('is-challenge');
    challengeButton.textContent = tr('結束挑戰');
    setHint('');
    puzzleId = id;
    // 一開始就算用掉今天的機會，避免看完分數再重來
    isDaily = id === dailyId(Date.now()) && !playedToday();
    updateProgress(store, progress, (p) => {
      if (isDaily) {
        p.daily = { id, score: 0 };
        p.unfinished = id;
      }
      recordTry(p, id);
    });
    // 焦點留在按鈕上的話，空白鍵會變成「結束挑戰」
    (document.activeElement as HTMLElement | null)?.blur();
    rival = chase;
    total = 0;
    // 立刻回應按鈕，不等水果跳上砧板
    $('challenge-hud').hidden = false;
    renderGoal(0, 50);
    $('challenge-goal').textContent = tr('準備');
    renderTotal(SHOTS);
    box.startChallenge(puzzleId);
    music.setDrive(true);
  }
  function showResult(shots: Shot[]): void {
    lastShots = shots;
    let attempt = 1;
    let record = false;
    const daily = isDaily;
    isDaily = false;
    updateProgress(store, progress, (p) => {
      attempt = triesOf(p, puzzleId);
      if (p.unfinished === puzzleId) p.unfinished = 0;
      // 練熟的同題重打不算個人紀錄
      record = attempt === 1 && total > p.best;
      if (record) p.best = total;
      if (daily) p.daily = { id: puzzleId, score: total };
    });
    $('result-title').textContent = rankTitle(total);
    $('result-score').innerHTML = `<b>${total}</b> / ${MAX_SCORE}`;
    const notes = [record ? tr('個人新紀錄！') : tr`個人最佳 ${progress.best}`];
    if (attempt > 1) notes.push(tr`同題第 ${attempt} 次，不計紀錄`);
    if (rival) {
      const gap = total - rival.score;
      notes.unshift(gap > 0 ? tr`贏${rival.who} ${gap} 分！` : gap < 0 ? tr`輸${rival.who} ${-gap} 分` : tr`跟${rival.who}平手`);
    }
    duel = null;
    if (daily) notes.unshift(tr('今日挑戰完成，明天換新題'));
    showIdleLabel();
    $('result-best').textContent = notes.join('　');
    $('result-list').innerHTML = shots
      .map((s) => `<li><b>${tr(s.kind.zh)}</b><span>${tr`目標 ${ratioText(s.target)}`}</span><span>${s.actual === null ? tr('沒切') : ratioText(s.actual, 1)}</span><i>${s.score}</i></li>`)
      .join('');
    $('result-copy').textContent = tr('複製戰帖');
    if (!result.open) result.showModal();
    openedAt = performance.now();
  }
  challengeButton.onclick = toggleChallenge;
  $('result-again').onclick = () => beginChallenge(puzzleId, rival?.who === tr('朋友') && rival.score >= total ? rival : { who: tr('上次'), score: total });
  $('result-new').onclick = toggleChallenge;
  $('result-close').onclick = () => result.close();
  $('result-copy').onclick = async () => {
    const text = shareText(lastShots, duelUrl(location.origin + location.pathname, { id: puzzleId, score: lastShots.reduce((sum, s) => sum + s.score, 0) }), triesOf(progress, puzzleId));
    try {
      await navigator.clipboard.writeText(text);
      $('result-copy').textContent = tr('已複製');
    } catch {
      prompt(tr('請手動複製戰績'), text);
    }
  };
  const openBook = () => {
    renderBook();
    if (book.open) book.close();
    else if (!box.inChallenge) book.showModal();
  };
  $('btn-book').onclick = openBook;
  $('book-close').onclick = () => book.close();
  for (const dialog of [result, book]) dialog.addEventListener('click', (e) => {
    // 只有點到視窗外才關，內側留白不算
    const r = dialog.getBoundingClientRect();
    // 剛跳出來的半秒內不收，免得連點把成績點掉
    if (e.target === dialog && performance.now() - openedAt > 500 && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
  });
  renderBook();

  // ── 按鈕與快捷鍵 ──
  const autoButton = $<HTMLButtonElement>('btn-auto');
  const soundButton = $<HTMLButtonElement>('btn-sound');
  const setAuto = (on: boolean) => {
    box.auto = on;
    autoButton.setAttribute('aria-pressed', String(on));
    autoButton.textContent = on ? tr('自動循環：開') : tr('自動循環：關');
    setHint(on ? '' : tr('在水果上畫一刀，或按「下一顆」'));
  };
  const setSound = (on: boolean) => {
    audio.setEnabled(on);
    soundButton.setAttribute('aria-pressed', String(on));
    soundButton.textContent = on ? tr('音效：開') : tr('音效：關');
  };
  const toggleUi = () => {
    closeSettings();
    if (!document.body.classList.toggle('is-clean')) return setHint('');
    flash(tr('點一下畫面就能叫回按鈕'));
  };
  const language = document.createElement('label');
  language.append('🌐', languagePicker());
  settings.append(language);
  settingsButton.onclick = () => (settings.hidden ? openSettings() : closeSettings());
  addEventListener('pointerdown', (e) => {
    if (!(e.target as Element).closest?.('#settings, #btn-settings')) closeSettings();
  });
  autoButton.onclick = () => setAuto(!box.auto);
  soundButton.onclick = () => setSound(!audio.enabled);
  const musicSelect = $<HTMLSelectElement>('music-select');
  for (const [value, text] of [...STYLES.map((s) => [s.id, tr(s.zh)]), [NATURE_ONLY, tr('只有環境音')], [OFF, locale === 'zh-TW' ? '關閉' : tr('關')]]) musicSelect.add(new Option(text, value));
  musicSelect.value = music.choice;
  const setMusic = (choice: string) => {
    music.select(choice);
    musicSelect.value = choice;
    store.setItem(MUSIC_KEY, choice);
  };
  musicSelect.onchange = () => {
    audio.unlock();
    setMusic(musicSelect.value);
    // 交還焦點，快捷鍵才不會被選單吃掉
    musicSelect.blur();
  };
  const nextMusic = () => setMusic(musicSelect.options[(musicSelect.selectedIndex + 1) % musicSelect.options.length].value);
  document.addEventListener('visibilitychange', () => audio.setPaused(document.hidden));
  // OBS 等允許自動播放的環境可以直接出聲；一般瀏覽器會等到第一次點擊
  audio.unlock();
  $('btn-next').onclick = () => box.next();
  $('btn-hide').onclick = toggleUi;
  // iOS 只認放開手指之後的手勢，所以多聽幾種
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(type, () => audio.unlock());
  addEventListener('keydown', (e) => {
    audio.unlock();
    if (e.target instanceof HTMLSelectElement || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' && box.inChallenge && (!(e.target instanceof HTMLButtonElement) || e.target === challengeButton)) {
      e.preventDefault();
      box.hurry();
      return;
    }
    if (e.repeat || e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
    if (result.open || book.open) return;
    if (e.key === 'Escape') closeSettings();
    else if (e.key === ' ') {
      e.preventDefault();
      if (!box.hurry()) box.next();
    } else if (e.key === 'a' || e.key === 'A') setAuto(!box.auto);
    else if (e.key === 'm' || e.key === 'M') setSound(!audio.enabled);
    else if (e.key === 'c' || e.key === 'C') toggleChallenge();
    else if (e.key === 'n' || e.key === 'N') nextMusic();
    else if (e.key === 'b' || e.key === 'B') openBook();
    else if (e.key === 'h' || e.key === 'H') toggleUi();
  });
  if (params.get('ui') === '0') document.body.classList.add('is-clean');
  if (params.get('auto') === '0') setAuto(false);

  // ── 畫線切割／點選水果 ──
  const ray = new THREE.Raycaster();
  /** 滑鼠位置轉成 -1～1 的畫面座標 */
  const toScreen = (x: number, y: number) => {
    const r = host.getBoundingClientRect();
    return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
  };
  let from: { x: number; y: number; id: number } | null = null;
  const endTrail = () => {
    from = null;
    box.aiming = false;
    line.classList.remove('is-on');
  };
  host.addEventListener('pointerdown', (e) => {
    if (from || e.button !== 0 || box.hurry()) return;
    from = { x: e.clientX, y: e.clientY, id: e.pointerId };
    box.aiming = true;
    ring.setAttribute('cx', String(e.clientX));
    ring.setAttribute('cy', String(e.clientY));
    host.setPointerCapture(e.pointerId);
  });
  host.addEventListener('pointermove', (e) => {
    if (!from || e.pointerId !== from.id) return;
    line.classList.add('is-on');
    line.setAttribute('x1', String(from.x));
    line.setAttribute('y1', String(from.y));
    line.setAttribute('x2', String(e.clientX));
    line.setAttribute('y2', String(e.clientY));
  });
  host.addEventListener('pointerup', (e) => {
    if (!from || e.pointerId !== from.id) return;
    const start = from;
    endTrail();
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 16) {
      ray.setFromCamera(toScreen(e.clientX, e.clientY), box.stage.camera);
      const kind = box.choose(ray);
      if (kind) {
        flash(tr`下一顆：${tr(kind.zh)}`);
      } else if (document.body.classList.contains('is-clean')) toggleUi();
      return;
    }
    const [p, q] = [toScreen(start.x, start.y), toScreen(e.clientX, e.clientY)];
    const height = box.aimHeight;
    const a = screenToPlane(box.stage.camera, p.x, p.y, height);
    const b = screenToPlane(box.stage.camera, q.x, q.y, height);
    if (a && b && box.slash(a, b)) {
      slashed = true;
      setHint('');
    }
  });
  host.addEventListener('pointercancel', endTrail);
  host.addEventListener('lostpointercapture', endTrail);
  addEventListener('resize', () => box.stage.resize());

  if (params.get('debug') === '1') Object.assign(window, { fruitSandbox: box });
  const timeBar = document.querySelector<HTMLElement>('#challenge-time i')!;
  const marks = $('challenge-marks');
  const spot = new THREE.Vector3();
  const spot2 = new THREE.Vector3();
  /** 讓百分比標籤跟著水果塊移動 */
  const updateOverlay = () => {
    const left = box.timeLeft;
    timeBar.style.transform = `scaleX(${left === null ? 0 : Math.max(0, left / TIME_LIMIT)})`;
    document.body.classList.toggle('is-focused', box.focused);
    ring.style.strokeDashoffset = String(100 - box.focusRatio * 100);
    timeBar.classList.toggle('is-late', left !== null && left < 4);
    while (marks.childElementCount > box.marks.length) marks.lastElementChild!.remove();
    box.marks.forEach(({ mesh, share }, i) => {
      const el = (marks.children[i] as HTMLElement | undefined) ?? marks.appendChild(document.createElement('b'));
      mesh.geometry.boundingSphere ?? mesh.geometry.computeBoundingSphere();
      spot.copy(mesh.geometry.boundingSphere!.center).applyMatrix4(mesh.matrixWorld).project(box.stage.camera);
      // 標籤放在果塊下緣外側，不遮切面
      spot2.copy(mesh.geometry.boundingSphere!.center).applyMatrix4(mesh.matrixWorld);
      spot2.z += mesh.geometry.boundingSphere!.radius * 0.8;
      spot2.project(box.stage.camera);
      const text = `${share.toFixed(1)}%`;
      if (el.textContent !== text) el.textContent = text;
      el.style.transform = `translate(${((spot.x + 1) / 2) * host.clientWidth}px, ${((1 - spot.y) / 2) * host.clientHeight}px) translate(-50%, ${28 + (spot2.y - spot.y) * -0.5 * host.clientHeight}px)`;
    });
  };
  if (params.get('debug') === '1') Object.assign(window, { fruitOverlay: updateOverlay });
  const canvas = box.stage.renderer.domElement;
  let waiting = 0;
  canvas.addEventListener('webglcontextlost', () => {
    setHint(tr('畫面恢復中'));
    clearInterval(waiting);
    let seconds = 0;
    // 分頁在背景時瀏覽器本來就不會恢復，不列入等待
    waiting = window.setInterval(() => {
      if (document.hidden || ++seconds < 6) return;
      clearInterval(waiting);
      fail(tr('畫面沒有恢復，請重新整理頁面'));
    }, 1000);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearInterval(waiting);
    setHint('');
    $('fruit-loading').classList.add('is-done');
  });
  const governor = new QualityGovernor();
  let failures = 0;
  let last = performance.now();
  const frame = (now: number) => {
    const level = governor.sample(now - last);
    if (level !== null) box.stage.setQuality(level);
    const dt = (now - last) / 1000;
    last = now;
    try {
      // 顯示卡重置期間先暫停，倒數也不會偷跑
      if (!box.stage.lost) {
        box.update(dt);
        box.render();
        updateOverlay();
      }
    } catch (error) {
      console.error(error);
      if (++failures > 3) return fail(tr('遊戲出錯了，請重新整理頁面'));
      try {
        box.recover();
      } catch (again) {
        console.error(again);
        return fail(tr('遊戲出錯了，請重新整理頁面'));
      }
      if (document.body.classList.contains('is-challenge')) leaveChallenge();
    }
    requestAnimationFrame(frame);
  };
  // debug 模式的 manual=1 由測試程式自行推進畫格
  if (!(params.get('debug') === '1' && params.get('manual') === '1')) requestAnimationFrame(frame);
}

start().catch((error: unknown) => {
  console.error(error);
  $('fruit-loading').innerHTML = `<p>${tr('無法啟動 3D 畫面。請確認瀏覽器已開啟 WebGL 2 與硬體加速，再重新整理。')}</p>`;
});
