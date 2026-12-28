import { mousePitch } from './mouse'
import { tr, localize } from './lang'
import { languagePicker, locale } from '../../src/i18n/tr.ts'
import { readLit, ringRule, ringTier, tiers } from './ring'
import { toyKind } from './toys'
import {
  strokeRing,
  lightNext,
  liftRing,
  setRingTier,
  toyStroke,
  toyHold,
  toyKey,
  celebrate,
  toyProgress,
  resetToy,
  liftToy,
} from './scene'
import { switchCount } from './switches'
import {
  rollMouse,
  pressSwitch,
  releaseSwitch,
  foldPaper,
  dropPaper,
} from './scene'
import { paperMode, pull } from './paper'
import { brushMotion } from './brush'
import { isInk } from './ink'
import {
  paint,
  liftPen,
  clearInk,
  saveInk,
  editInk,
  updateInkButtons,
} from './scene'
import { isRain } from './rain'
import { wipeRain, endWipe } from './scene'
import { listeningTest, listeningSeed } from './listening'
import { isPaw } from './paw'
import { squeeze, releasePad } from './scene'
import { setupEcho, parseRoom, roomId } from './echo'
import { isSand, readTray } from './sand'
import {
  pondProgress,
  restartPond,
  sandProgress,
  carve,
  cutLine,
  resetSlab,
  releaseSlab,
} from './scene'
import {
  categories,
  preferences,
  playbackTrail,
  poolAdvice,
  pool,
  nextSound,
  encodeMix,
  decodeMix,
} from './mix'
import {
  dayKey,
  deal,
  currentDeckVersion,
  quizTopics,
  invitationFor,
  invitationHash,
} from './challenge'
import { library as bank } from './library'
import {
  recordingSeconds,
  removeRecording,
  importRecording,
  start,
  volume,
  setSleepEnd,
  resumeAudio,
  prepareSound,
} from './audio'
import { isGel } from './gel'
import { isPop } from './bubbles'
import {
  world as renderWorld,
  preparePainting,
  stirSky,
  touch,
  stretchGel,
  releaseGel,
  bubbleProgress,
  resetBubbles,
  popRow,
  pressBubbles,
  releaseBubbles,
} from './scene'
localize()
const $ = (id) => document.getElementById(id)
$('done').before(languagePicker())
// The dialog still opens with its close button focused, not the language menu.
$('done').autofocus = true
const bestKey = 'asmrQuizBest'
let best = 0,
  streak = 0,
  previous
try {
  best = Number(localStorage.getItem(bestKey)) || 0
} catch {}
const prefs = preferences(
  (() => {
    try {
      return JSON.parse(localStorage.asmrPlayback)
    } catch {
      return null
    }
  })(),
)
const shared = decodeMix(new URLSearchParams(location.search).get('mix'))
const pinLevels = shared?.pins || new Map()
let mainLevel = shared ? shared.gain : 100
const sharedTray = readTray(new URLSearchParams(location.search).get('tray'))
const entry = Number(new URLSearchParams(location.search).get('sound'))
let selected = shared?.selected || bank[entry - 1] || bank[0],
  playing = false,
  main,
  timer,
  auto = false,
  quiz = false,
  answered = false,
  round = 0,
  score = 0,
  filter = '全部',
  bag = []
const trail = playbackTrail()
const layers = new Map([...pinLevels.keys()].map((s) => [s, null]))
let stars = new Set()
try {
  stars = new Set(JSON.parse(localStorage.asmrStars || '[]'))
} catch {}
let lit = new Set()
try {
  lit = readLit(localStorage.asmrLit, new Set(bank.map((s) => s.id)))
} catch {}
function button(parent, label, fn, active = false) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = fn
  b.classList.toggle('on', active)
  $(parent).append(b)
  return b
}
function mix(items) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const echo = setupEcho(
  $,
  () => {
    if (!playing) play(true)
    return main
  },
  schedule,
  () => queueMicrotask(award),
)
const pulls = new Map()
const brushes = new Map()
const inkPointers = new Set()
// Pointer IDs are numeric and keyboard codes are strings. Each held input
// keeps autoplay suspended until the last contact has finished.
const heldInputs = new Set()
function holdInput(id) {
  heldInputs.add(id)
  cancelSchedule()
}
function endInput(id) {
  if (heldInputs.delete(id) && !heldInputs.size) schedule()
}
let warmup, finishFade
function cancelSchedule() {
  clearTimeout(warmup)
  clearTimeout(timer)
}
function schedule() {
  cancelSchedule()
  if (auto && autoLabel()) return
  if (
    playing &&
    auto &&
    !echo.busy() &&
    !heldInputs.size &&
    !quiz &&
    !$('settings').open &&
    !$('library').open
  ) {
    const delay = prefs.seconds * 1000
    warmup = setTimeout(() => {
      const { next, remaining } = nextSound(
        bag,
        pool(prefs, stars, layers),
        selected,
        mingle,
      )
      if (next) {
        // Reserve without consuming. Recheck filters and pins at playback time.
        bag = [...remaining, next]
        prepareSound(next)
        preparePainting(next)
      }
    }, delay - 4000)
    timer = setTimeout(() => shuffle(true), delay)
  }
}
let adjusted,
  panLocked = false,
  statusTimer
function updateSpatial(announce = false) {
  const stereo = main
    ? main.stereo
    : Boolean(window.AudioContext || window.webkitAudioContext)
  $('pan').disabled = !stereo
  const pan = $('pan').valueAsNumber
  const pace = $('pace').valueAsNumber
  const label = !stereo
    ? tr('不支援')
    : !panLocked
      ? tr('自動')
      : pan === 0
        ? tr('中央')
        : pan < 0
          ? tr`左${-pan}%`
          : tr`右${pan}%`
  $('panValue').textContent = label
  $('pan').setAttribute('aria-valuetext', label)
  $('paceValue').textContent = pace + '%'
  $('pace').setAttribute('aria-valuetext', pace + '%')
  if (!quiz && adjusted === selected)
    main?.move(pan / 100, (pace - 80) / 40, panLocked)
  if (announce) {
    clearTimeout(statusTimer)
    $('spatialStatus').textContent = 
      tr`聲像 ${label}` + '　' + tr`速度 ${pace}%`
    statusTimer = setTimeout(() => ($('spatialStatus').textContent = ''), 2300)
  }
}
function adjust(control, announce = false) {
  adjusted = selected
  if (control === 'pan') panLocked = true
  if (control === 'reset') {
    panLocked = false
    $('pan').value = 0
    $('pace').value = 100
  }
  updateSpatial(announce)
}
for (const key of ['pan', 'pace']) $(key).oninput = () => adjust(key)
$('recenter').onclick = () => adjust('reset')
function play(on, transition = false) {
  if (!on) echo.cancel()
  finishFade?.()
  finishFade = null
  const duration = transition && main?.stereo ? 1.2 : 0
  const outgoing = main
  if (!duration) outgoing?.stop()
  main = null
  playing = on
  waitingForCue = on && quiz && !answered
  if (quiz && !answered && !cueStarted) showQuestionHint()
  refreshVote()
  if (on && !sleepDeadline) setSleepEnd(0)
  if (on)
    main = start(
      selected,
      $('vol').value / 100,
      true,
      quiz ? 1 : mainLevel / 100,
      duration,
      quiz ? quizSeed : undefined,
      waitingForCue
        ? () => {
            waitingForCue = false
            if (quiz && !answered) {
              cueStarted = true
              for (const choice of $('choices').children)
                choice.disabled = false
              showQuestionHint()
            }
            refreshVote()
          }
        : undefined,
    )
  if (duration) {
    const interrupt = outgoing.stop(duration)
    finishFade = interrupt
    setTimeout(
      () => {
        if (finishFade === interrupt) finishFade = null
      },
      duration * 1000 + 60,
    )
  }
  if (on && !quiz) updateSpatial()
  for (const [s, v] of layers) {
    // Let pinned ambience run across manual and automatic changes.
    if (v && on && !quiz && s !== selected) continue
    v?.stop()
    layers.set(
      s,
      on && !quiz && s !== selected
        ? start(s, $('vol').value / 100, false, pinLevels.get(s) / 100)
        : null,
    )
  }
  playbackLabel(on)
  schedule()
}
const orbHints = {
  idle: tr('挑一個玩法，或輕點星球開始聽'),
  quiet: tr('輕點星球開始聽'),
  free: tr('滑過星環點亮 9 顆星 · 拖曳星球改變聲音'),
  chase: tr('追光 · 依序滑過發亮的圓圈，畫出九芒星'),
  meteor: tr('流星 · 星環轉得飛快，抓準時機點亮 9 顆'),
}
// Touch screens have no use for keyboard hints.
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches
function forTouch(text) {
  if (!coarse) return text
  return text
    .replace(/或按 1–\d(?= ·|$)/, '')
    .replace(/或按 1–\d ?/, '，')
    .split(' · ')
    .filter((part) => !/^1–5|^R |Shift/.test(part))
    .join(' · ')
}
function orbHint() {
  if (playing) return orbHints[ringRule(selected.id)]
  return $('starters').hidden ? orbHints.quiet : orbHints.idle
}
function playbackLabel(on) {
  $('play').textContent = on ? 'Ⅱ' : '▶'
  $('play').ariaLabel = on ? tr('暫停') : tr('播放')
  const hint = $('hint')
  if (Object.values(orbHints).includes(hint.textContent))
    hint.textContent = orbHint()
}
function popFeedback(hits) {
  if (!hits?.length) return
  for (const hit of hits) main?.pop(hit.x, hit.y)
  if (quiz) return
  updatePopHint()
}
const popHint = forTouch(tr('挑戰一筆全消 · 1–5 選排，按住 Shift 壓整排'))
function updatePopHint() {
  const { count, total, strokes, longest } = bubbleProgress()
  if (!count) {
    $('hint').textContent = popHint
    return
  }
  if (count === total) award()
  if (count < total) {
    $('hint').textContent =
      tr`${count}/${total} 顆` +
      '　' +
      tr`${strokes} 筆` +
      '　' +
      tr`最長連壓 ${longest} 顆`
    return
  }
  const key = 'asmrBubbleBest-' + selected.id
  let best = strokes
  try {
    const previous = Number(localStorage.getItem(key))
    if (Number.isInteger(previous) && previous > 0)
      best = Math.min(strokes, previous)
    localStorage.setItem(key, String(best))
  } catch {}
  $('hint').textContent =
    tr`上一局 ${strokes === 1 ? tr('★ 一筆全消！') : tr`${strokes} 筆全消！`}` +
    '　' +
    tr`最佳 ${best} 筆 · 再玩一次`
}
const pondHint = tr('輕點三尾錦鯉收集金環 · 拖曳撥水')
function showRings({ count, taps, best, feedback }) {
  const tip =
    feedback === 'repeat'
      ? tr('這尾已有金環')
      : feedback === 'miss'
        ? tr('點在魚身上')
        : tr('找到新金環！')
  $('hint').textContent = !taps
    ? pondHint
    : count === 3
      ? tr`三尾集齊！${taps} 下 · 最佳 ${best} 下 · 點水再玩`
      : tr`金環 ${count}/3 · ${taps} 下 · ${tip}`
  if (count === 3) award()
}
const toyHints = {
  dust: tr('刷開灰塵，找回底下的畫 · 1–5 刷一排 · R 重來'),
  food: tr('點哪裡就咬哪裡，把它吃光 · 1–5 也能咬'),
  knead: tr('按住紅色的結揉開，畫小圈更快 · 1–5 按壓'),
}
function toyHint(bestScore) {
  const state = toyProgress()
  const kind = toyKind(selected)
  if (!state?.strokes) return forTouch(toyHints[kind])
  const { strokes } = state
  const used = {
    dust: tr`${strokes} 筆`,
    food: tr`${strokes} 口`,
    knead: tr`${strokes} 按`,
  }[kind]
  if (state.done)
    return (
      {
        dust: tr`✦ 畫作重現！${used}`,
        food: tr`✦ 吃光了！${used}`,
        knead: tr`✦ 全部揉開！${used}`,
      }[kind] +
      (bestScore
        ? ' · ' +
          {
            dust: tr`最佳 ${bestScore} 筆`,
            food: tr`最佳 ${bestScore} 口`,
            knead: tr`最佳 ${bestScore} 按`,
          }[kind]
        : '')
    )
  return kind === 'dust'
    ? tr`已刷開 ${state.percent}% · ${used}`
    : kind === 'food'
      ? tr`還剩 ${state.percent}% · ${used}`
      : tr`揉開 ${state.melted} / ${state.total} · ${used}`
}
function showToy(result) {
  if (quiz || !result) return
  let best
  if (result.finished) {
    const key = 'asmrToyBest-' + selected.id,
      { strokes } = toyProgress()
    best = strokes
    try {
      const saved = Number(localStorage.getItem(key))
      if (Number.isInteger(saved) && saved > 0) best = Math.min(best, saved)
      localStorage.setItem(key, String(best))
    } catch {}
    for (const i of [0, 2, 4, 7]) main?.chime?.(i, 0, i)
    award()
  }
  if (!result.finished && toyProgress().done) return
  const label = toyHint(best)
  if ($('hint').textContent !== label) $('hint').textContent = label
}
let holdTimer
function holdToy() {
  clearInterval(holdTimer)
  if (toyKind(selected) !== 'knead') return
  let beats = 0,
    last = performance.now()
  holdTimer = setInterval(() => {
    // Slow devices skip timer ticks; count the time actually held.
    const now = performance.now()
    const results = toyHold(Math.min(0.4, (now - last) / 1000))
    last = now
    if (!results.length) return clearInterval(holdTimer)
    for (const result of results) {
      if (result.idle) continue
      if (beats % 2 === 0) main?.strike(result.knot.x, 0.5)
      if (result.melted) main?.chime?.(toyProgress().melted, result.knot.x)
      showToy(result)
    }
    beats++
  }, 100)
}
function treasure() {
  if (quiz || !isSand(selected)) return
  const { count, cuts, retained, target, precise } = sandProgress()
  const goal = tr`一筆保留 ${target}%`
  let label = forTouch('★ 0/3　' + tr`連過亮點 · ${goal} · 1–5 直切`)
  if (count === 3) {
    award()
    const result = 
      cuts === 1 ? tr('一筆找到三顆星') : tr`${cuts} 筆找到三顆星`
    label = 
      (precise ? tr`✦ 精雕！${result}` : result) +
      ' · ' +
      tr`保留 ${retained}%`
  } else if (cuts) {
    label =
      '★ ' + count + '/3　' + tr`${cuts} 筆 · 剩 ${retained}% · ${goal}`
  }
  if ($('hint').textContent !== label) $('hint').textContent = label
}
let displayedSound, displayedQuiz
function world(sound, blend = false) {
  if (sound !== displayedSound || quiz !== displayedQuiz) cancelInputs()
  displayedSound = sound
  displayedQuiz = quiz
  renderWorld(
    sound,
    blend,
    quiz,
    sound === bank[entry - 1] ? sharedTray : undefined,
  )
}
function display(blend = false) {
  pulls.clear()
  brushes.clear()
  $('spatialStatus').textContent = ''
  if (!quiz && adjusted !== selected) {
    adjusted = null
    panLocked = false
    $('pan').value = 0
    $('pace').value = 100
  }
  world(quiz ? bank[18] : selected, blend)
  $('undoInk').hidden =
    $('redoInk').hidden =
    $('saveInk').hidden =
      quiz || !isInk(selected)
  refreshInk()
  $('trayTools').hidden = quiz || !isSand(selected)
  $('reform').hidden =
    quiz ||
    !(
      isSand(selected) ||
      isInk(selected) ||
      isPop(selected) ||
      toyKind(selected) ||
      selected.category === '水聲'
    )
  $('reform').textContent =
    isPop(selected) || toyKind(selected) || selected.category === '水聲'
      ? tr('↻ 重來')
      : isInk(selected)
        ? tr('↻ 清空')
        : tr('↻ 重塑')
  $('starters').hidden = quiz || selected.id !== 0 || layers.size > 0
  $('shuffle').textContent = quiz ? tr('跳題') : tr('隨機')
  $('meta').textContent = quiz
    ? tr('猜聲音') + '　' + score + ' / ' + round
    : tr(selected.category) +
      '　✦　' +
      String(selected.id + 1).padStart(3, '0') +
      ' / ' +
      bank.length
  markLit()
  $('title').textContent = quiz
    ? tr('聽見了什麼？')
    : tr(selected.name)
  $('hint').textContent = quiz
    ? tr('聽一聽，從下方選出答案')
    : switchCount(selected) === 2
      ? tr('左右鍵 1、2 · 滾動滑輪或按 3')
      : switchCount(selected)
        ? tr`滑過按鍵或按 1–${switchCount(selected)} · 左右分聲道`
        : toyKind(selected)
          ? toyHint()
          : paperMode(selected)
            ? tr(paperMode(selected).hint)
              : isInk(selected)
                ? tr('在星盤上拖曳作畫 · 抬筆換色 · R 清空')
                : isRain(selected)
                  ? tr('在霧窗上畫圖，輕碰水珠讓它滑落')
                  : isPaw(selected)
                    ? tr('按住肉球滑動 · 試試雙指揉捏')
                    : isGel(selected)
                      ? tr('按住凹陷 · 雙指拉開 · 放手回彈')
                      : isSand(selected)
                        ? tr('拖曳雕刻 · 1–5 直切 · R 重塑')
                        : isPop(selected)
                          ? popHint
                          : selected.category === '水聲'
                            ? pondHint
                            : orbHint()
  if (!quiz) $('hint').textContent = forTouch($('hint').textContent)
  $('nextStar').hidden = true
  if (!quiz && isPop(selected) && bubbleProgress()?.count) updatePopHint()
  if (!quiz && selected.category === '水聲') showRings(pondProgress())
  treasure()
  echo.show(!quiz && selected.category === '敲擊' ? selected.id + 1 : 0)
  if (!quiz) $('hint').textContent = forTouch($('hint').textContent)
  for (const [id, sound, fallback] of [
    ['prev', trail.previous, tr('上一個')],
    ['next', trail.next, tr('下一個')],
  ]) {
    $(id).title = $(id).ariaLabel = sound
      ? fallback + ' · ' + tr(sound.name)
      : fallback
  }
  $('star').textContent = stars.has(selected.id) ? '♥' : '♡'
  $('layers').replaceChildren()
  for (const s of layers.keys())
    button('layers', tr(s.name) + ' ×', () => {
      layers.get(s)?.stop()
      layers.delete(s)
      pinLevels.delete(s)
      display()
      if (auto) schedule()
    })
  $('pin').textContent = layers.has(selected) ? tr('取消疊音') : tr('＋ 疊音')
}
// Alternate one-of-a-kind toys with orbs. The bag is drawn from its end.
function mingle(items) {
  const toys = mix(items.filter((s) => activity(s)))
  const rest = mix(items.filter((s) => !activity(s)))
  const order = []
  while (toys.length || rest.length) {
    if (toys.length) order.push(toys.pop())
    if (rest.length) order.push(rest.pop())
  }
  return order.reverse()
}
// Walk the catalogue visiting each scene once, spreading the toys over all of it.
const met = new Set()
let orbRun = 0
function tour() {
  met.add(selected)
  const ahead = bank.map((_, i) => bank[(selected.id + 1 + i) % bank.length])
  const fresh = ahead.filter((s) => !met.has(s) && !layers.has(s))
  const toys = fresh.filter((s) => activity(s)),
    orbs = fresh.filter((s) => !activity(s))
  orbRun = activity(selected) ? 0 : orbRun + 1
  const wantToy = orbRun >= Math.max(1, Math.round(orbs.length / toys.length))
  return (wantToy ? toys[0] || orbs[0] : orbs[0] || toys[0]) || ahead[0]
}
function choose(s, transition = false) {
  met.add(s)
  $('unlock').hidden = true
  selected = s
  display(transition)
  play(true, transition)
}
function shuffle(automatic = false) {
  if (quiz) return reveal(null)
  const { next, remaining } = nextSound(
    bag,
    pool(prefs, stars, layers),
    selected,
    mingle,
  )
  bag = remaining
  if (!next) {
    const reason = poolAdvice(prefs, stars, layers)
    if (reason && auto) {
      auto = false
      play(false)
      autoLabel()
    }
    if (!automatic || reason)
      $('hint').textContent = reason || tr('只有目前這一種，加入其他聲音即可換曲')
    return
  }
  trail.visit(selected)
  choose(next, automatic === true)
}
// A stream host can wait for chat without imposing a deadline on solo players.
let cueStarted = false,
  waitingForCue = false,
  voting = false,
  remainingMs = 0,
  tickingSince = null,
  voteTimer
function refreshVote() {
  clearTimeout(voteTimer)
  const now = performance.now()
  if (tickingSince !== null)
    remainingMs = Math.max(0, remainingMs - (now - tickingSince))
  tickingSince = null
  const control = $('vote')
  $('clock').hidden = !quiz || answered || !voting || waitingForCue
  $('clock').textContent = Math.ceil(remainingMs / 1000) || tr('時間到')
  $('clock').classList.toggle('late', remainingMs <= 5000)
  control.hidden = !quiz || answered
  control.setAttribute('aria-pressed', String(voting))
  control.classList.toggle('on', voting)
  if (control.hidden) return
  control.textContent = !voting
    ? tr('觀眾倒數')
    : waitingForCue
      ? tr('載入中…')
      : remainingMs > 0
        ? tr`投票 ${Math.ceil(remainingMs / 1000)} 秒`
        : tr('請選答案')
  if (
    voting &&
    !waitingForCue &&
    remainingMs > 0 &&
    playing &&
    !document.hidden
  ) {
    tickingSince = now
    voteTimer = setTimeout(refreshVote, remainingMs % 1000 || 1000)
  }
}
$('vote').onclick = () => {
  voting = !voting
  remainingMs = 15000
  tickingSince = null
  refreshVote()
}
document.addEventListener('visibilitychange', refreshVote)
let deck, results, quizLabel, quizSeed
const incoming = invitationFor(location.hash)
let deckVersion = currentDeckVersion
let invitation = incoming ? incoming.seed : null
let topic = incoming?.topic || ''
function begin(free) {
  $('inviteQuiz').textContent = tr('邀請同題')
  const day = dayKey()
  quizLabel = free
    ? tr('自由練習')
    : invitation !== null
      ? tr('同題挑戰')
      : tr`${day} 每日挑戰`
  quizSeed = free
    ? Math.floor(Math.random() * 4294967296)
    : invitation !== null
      ? invitation
      : Number(day.replaceAll('-', ''))
  deckVersion = invitation !== null ? incoming.version : currentDeckVersion
  invitation = null
  if (topic) quizLabel = tr(topic) + ' · ' + (free ? tr('主題挑戰') : tr('同題挑戰'))
  deck = deal(quizSeed, topic, deckVersion)
  results = []
  score = round = streak = 0
  question()
}
const pickTip = coarse ? tr('點選答案') : tr('按 1、2、3 或點選答案')
function showQuestionHint() {
  $('hint').textContent = !cueStarted
    ? playing
      ? tr('載入聲音中，播放後即可作答')
      : tr('已暫停，按播放聽題後即可作答')
    : topic
      ? tr('同類辨聲') + ' · ' + pickTip
      : round < 2
        ? tr('暖身') + ' · ' + pickTip
        : tr('進階 · 同類聲音，留意細節')
}
function question() {
  cueStarted = false
  answered = false
  remainingMs = 15000
  tickingSince = null
  document.body.classList.remove('revealed', 'right', 'wrong')
  $('shuffle').hidden = false
  const { answer, options } = deck[round]
  choose(answer)
  $('meta').textContent = quizLabel + '　' + (round + 1) + ' / 5'
  showQuestionHint()
  $('choices').replaceChildren()
  options.forEach((option, i) => {
    const choice = button('choices', i + 1 + ' · ' + tr(option.name), () =>
      reveal(option),
    )
    choice.disabled = !cueStarted
  })
}
function reveal(option) {
  if (answered) return
  answered = true
  refreshVote()
  const { answer, options } = deck[round]
  deck[round].pick = option
  const correct = option === answer
  results.push(correct ? '★' : option ? '×' : '–')
  round++
  if (correct) {
    score++
    streak++
    if (streak > best) {
      best = streak
      try {
        localStorage.setItem(bestKey, String(best))
      } catch {}
    }
  } else streak = 0
  document.body.classList.add('revealed', correct ? 'right' : 'wrong')
  world(answer)
  $('shuffle').hidden = true
  $('title').textContent = 
    options.indexOf(answer) + 1 + ' · ' + tr(answer.name)
  $('meta').textContent =
    (correct ? tr('✓ 答對了') : option ? tr('✕ 猜錯了') : tr('已跳過')) +
    '　' +
    results.join(' ') +
    '　' +
    score +
    ' / ' +
    round
  $('hint').textContent =
    !correct && option
      ? tr`你選了 ${options.indexOf(option) + 1 + ' · ' + tr(option.name)}` +
        '　' +
        tr`正解是 ${tr(answer.name)}`
      : tr`連對 ${streak} 題` + '　✦　' + tr`最佳 ${best} 題`
  $('choices').replaceChildren()
  button(
    'choices',
    round === 5 ? tr('查看成績 →') : tr('下一題 →'),
    round === 5 ? summary : question,
    true,
  ).id = 'advance'
  comparePick(round - 1)
}
function comparePick(index) {
  $('comparePick')?.remove()
  const { answer, pick, options } = deck[index]
  if (!pick || pick === answer) return
  const inRecap = Boolean($('recap'))
  const toggle = button('choices', tr('聽我的選項'), () => {
    const mine = selected === answer
    selected = mine ? pick : answer
    world(selected)
    play(true)
    toggle.textContent = mine ? tr('聽正解') : tr('聽我的選項')
    if (!inRecap) $('title').textContent = tr`正解 · ${tr(answer.name)}`
    $('hint').textContent =
      (inRecap ? tr`第 ${index + 1} 題` + ' · ' : '') +
      (mine
        ? tr`試聽你的選項 · ${tr(pick.name)}`
        : inRecap
          ? tr`正解 · ${tr(answer.name)}`
          : tr('試聽正解') + '　' + tr`你選了 ${tr(pick.name)}`)
    toggle.ariaLabel = mine
      ? tr`聽正解 ${tr(answer.name)}`
      : tr`聽我的選項 ${tr(pick.name)}`
  })
  toggle.id = 'comparePick'
  toggle.ariaLabel = tr`聽我的選項 ${tr(pick.name)}`
  toggle.title = options.indexOf(pick) + 1 + ' · ' + tr(pick.name)
}
function summary() {
  const lastAnswer = deck[round - 1].answer
  if (selected !== lastAnswer) {
    selected = lastAnswer
    world(selected)
    if (playing) play(true)
  }
  document.body.classList.remove('right', 'wrong')
  $('title').textContent =
    score +
    ' / 5　' +
    (score === 5 ? tr('全對！') : score >= 3 ? tr('聽力達人') : tr('再接再厲'))
  $('meta').textContent = quizLabel + '　' + results.join(' ')
  $('hint').textContent = tr('點選題號重聽正解')
  $('choices').replaceChildren()
  const row = document.createElement('div')
  row.id = 'recap'
  $('choices').append(row)
  deck.forEach(({ answer }, i) => {
    const b = button('recap', i + 1 + ' ' + results[i], () => {
      selected = answer
      world(answer)
      play(true)
      $('hint').textContent = 
        tr`第 ${i + 1} 題` + ' · ' + tr(answer.name)
      for (const el of row.children) el.classList.toggle('on', el === b)
      comparePick(i)
    })
    const name = document.createElement('small')
    name.textContent = tr(answer.name)
    b.append(name)
    b.ariaLabel = tr`重聽第 ${i + 1} 題 ${tr(answer.name)}`
  })
  button('choices', tr('再玩五題'), () => begin(true), true)
  button('choices', tr('複製戰績'), async () => {
    const message =
      tr('眠星島') +
      ' ' +
      quizLabel +
      ' ' +
      score +
      '/5 ' +
      results.join(' ') +
      ' ' +
      quizLink()
    try {
      await navigator.clipboard.writeText(message)
      $('hint').textContent = tr('已複製戰績與同題連結')
    } catch {
      window.prompt(tr('複製戰績與同題連結'), message)
    }
  })
}
function quizLink() {
  const link = new URL(location.pathname, location.origin)
  link.hash = invitationHash(quizSeed, topic, deckVersion)
  return link.href
}
let inviteTimer
$('inviteQuiz').onclick = async () => {
  const link = quizLink()
  try {
    await navigator.clipboard.writeText(link)
    if (!quiz || link !== quizLink()) return
    clearTimeout(inviteTimer)
    $('inviteQuiz').textContent = tr('已複製')
    inviteTimer = setTimeout(() => {
      $('inviteQuiz').textContent = tr('邀請同題')
    }, 1800)
  } catch {
    window.prompt(tr('複製同題連結'), link)
  }
}
if (invitation !== null) $('quiz').textContent = tr('同題挑戰')
if (location.hash === '#daily') $('quiz').textContent = tr('每日挑戰')
$('quiz').onclick = () => {
  quiz = !quiz
  $('inviteQuiz').hidden = !quiz
  voting = false
  document.body.classList.toggle('guess', quiz)
  $('quiz').textContent = quiz ? tr('退出猜題') : tr('猜聲音')
  $('choices').replaceChildren()
  if (quiz) {
    previous = { selected, playing }
    begin(Boolean(topic) && invitation === null)
  } else {
    document.body.classList.remove('revealed', 'right', 'wrong')
    $('shuffle').hidden = false
    topic = ''
    selected = previous.selected
    display()
    play(previous.playing)
  }
}
function toggleStar(s) {
  if (stars.has(s.id)) stars.delete(s.id)
  else stars.add(s.id)
  try {
    localStorage.asmrStars = JSON.stringify([...stars])
  } catch {}
  if (auto && prefs.favorites) schedule()
  if (s === selected) $('star').textContent = stars.has(selected.id) ? '♥' : '♡'
}
$('star').onclick = () => {
  toggleStar(selected)
}
$('pin').onclick = () => {
  if (layers.has(selected)) {
    layers.delete(selected)
    pinLevels.delete(selected)
  } else if (layers.size < 2) {
    layers.set(selected, null)
    pinLevels.set(selected, 55)
  } else {
    $('hint').textContent = tr('已疊加兩層，點下方名稱即可移除')
    return
  }
  display()
  if (auto) schedule()
  if (layers.has(selected))
    $('hint').textContent = tr('已固定這一層，切換聲音即可混合')
}
function autoLabel() {
  $('auto').classList.toggle('on', auto)
  const choices = auto ? pool(prefs, stars, layers) : []
  const single = choices.length === 1 && choices[0] === selected
  $('auto').textContent = single
    ? tr('單曲循環')
    : auto
      ? prefs.seconds === 20
        ? tr('每 20 秒')
        : tr`${prefs.seconds / 60} 分鐘`
      : tr('自動換音')
  $('auto').setAttribute('aria-pressed', String(auto))
  return single
}
$('auto').onclick = () => {
  auto = !auto
  autoLabel()
  if (auto && !pool(prefs, stars, layers).includes(selected)) return shuffle()
  if (!playing && auto) play(true)
  schedule()
}
$('shuffle').onclick = () => shuffle()
$('next').onclick = () => {
  const next = trail.forward(selected)
  if (!next) trail.visit(selected)
  choose(next || tour())
}
$('prev').onclick = () => {
  const previous = trail.back(selected)
  if (!previous) trail.ahead(selected)
  choose(previous || bank[(selected.id + bank.length - 1) % bank.length])
}
$('play').onclick = () => play(!playing)
$('vol').oninput = () => {
  volume($('vol').value / 100)
}
const dialog = $('library')
let preview = null,
  previewTimer,
  audition = null
function previewMix(muted) {
  // Keep the looping sources alive, including any pinned recordings.
  main?.setLevel(muted ? 0 : mainLevel / 100)
  for (const [sound, voice] of layers)
    voice?.setLevel(muted ? 0 : pinLevels.get(sound) / 100)
  playbackLabel(playing && !muted)
}
function stopPreview(restore = true) {
  clearTimeout(previewTimer)
  if (!preview) return
  preview.stop()
  preview = null
  if (audition) {
    audition.setAttribute('aria-pressed', 'false')
    audition.textContent = '▷'
    audition = null
  }
  if (restore) previewMix(false)
  $('audition').textContent = ''
}
function listenTo(s, control) {
  if (audition === control) {
    stopPreview()
    return
  }
  if (preview) stopPreview(false)
  else {
    finishFade?.()
    finishFade = null
    previewMix(true)
  }
  if (!sleepDeadline) setSleepEnd(0)
  let level = mainLevel
  for (const [sound, value] of pinLevels)
    if (sound !== selected) level = Math.max(level, value)
  preview = start(s, $('vol').value / 100, true, level / 100)
  audition = control
  control.setAttribute('aria-pressed', 'true')
  control.textContent = 'Ⅱ'
  $('audition').textContent = tr`試聽中 · ${tr(s.name)}`
  previewTimer = setTimeout(stopPreview, 5000)
}
function activity(s) {
  if (toyKind(s)) return { dust: '拂塵現畫', food: '大口吃', knead: '揉開結' }[toyKind(s)]
  if (switchCount(s)) return '按鍵互動'
  if (paperMode(s)) return '紙張互動'
  if (isInk(s)) return '星盤繪畫'
  if (isRain(s)) return '霧窗畫圖'
  if (isPaw(s)) return '捏肉球'
  if (isGel(s)) return '揉捏回彈'
  if (isPop(s)) return '一筆全消'
  if (isSand(s)) return '雕刻尋星'
  if (s.category === '敲擊') return '跟敲挑戰'
  if (s.category === '水聲') return '錦鯉金環'
  return ''
}
// Scenes with a goal that can be finished.
const starScenes = bank.filter(
  (s) =>
    !activity(s) ||
    toyKind(s) ||
    isPop(s) ||
    isSand(s) ||
    ['水聲', '敲擊'].includes(s.category),
)
const shortcuts = document.createElement('div')
shortcuts.className = 'shortcuts'
shortcuts.setAttribute('role', 'group')
shortcuts.setAttribute('aria-label', tr('直接玩沙盒'))
const keywords = new Map()
const aliases = new Map([
  ['機械鍵盤', '打字 鍵帽'],
  ['滑鼠點擊', '滾輪 左鍵 右鍵'],
  ['翻書', '翻頁 書本'],
])
const destinations = new Map()
const explored = new Set()
try {
  for (const label of JSON.parse(sessionStorage.asmrExplored || '[]'))
    explored.add(label)
} catch {}
function pickSound(s) {
  if (s !== selected) trail.clear()
  const label = activity(s)
  if (label) {
    explored.add(label)
    try {
      sessionStorage.asmrExplored = JSON.stringify([...explored])
    } catch {}
  }
  stopPreview()
  dialog.close()
  if (layers.has(s) && selected !== s) {
    promoteLayer(s)
    if (!playing) play(true)
  } else choose(s)
}
for (const [number, words] of [
  [106, '水面波紋 魚池 金魚 撥水'],
  [84, '泡泡 按壓 消除'],
  [99, '切沙 星星 挖寶'],
  [13, '貓掌 貓爪 肉墊'],
  [19, '擦窗 畫畫'],
  [66, '節奏 記憶 模仿'],
  [98, '拉伸 軟泥 捏捏 史萊姆'],
  [132, '按鍵'],
  [86, '紙張'],
  [136, '塗鴉 畫畫 星盤 畫筆'],
  [78, '灰塵 擦畫 刷子'],
  [95, '吃東西 咬 食物'],
  [51, '按摩 結 舒壓'],
]) {
  const sound = bank[number - 1]
  const label = activity(sound)
  keywords.set(label, words)
  const card = document.createElement('button')
  card.textContent = tr(label)
  card.title = tr`開玩 ${tr(sound.name)}`
  card.style.backgroundImage =
    'linear-gradient(transparent 13%, #050e26e8), url("' +
    new URL(`./playcards/${number}.jpg`, import.meta.url).href +
    '")'
  card.onclick = () => pickSound(sound)
  destinations.set(label, { sound, card })
}
function showShortcuts(el, all) {
  shortcuts.replaceChildren()
  const unseen = []
  for (const [label, { sound, card }] of destinations) {
    if (!all && shortcuts.childElementCount === 6) break
    const seen = all && explored.has(label)
    card.classList.toggle('visited', seen)
    card.ariaLabel = 
      tr(label) + ' · ' + tr(sound.name) + (seen ? ' · ' + tr('已開啟') : '')
    if (!seen) unseen.push(label)
    shortcuts.append(card)
  }
  if (all) {
    const next = document.createElement('button')
    next.className = 'explore'
    const total = destinations.size
    next.textContent = unseen.length
      ? tr('探索新玩法') +
        '　' +
        (total - unseen.length) +
        ' / ' +
        total +
        ' →'
      : tr('全部開過了 · 隨機再玩 →')
    next.onclick = () => {
      const pool = unseen.length
        ? unseen
        : [...destinations.keys()].filter(
            (label) => label !== activity(selected),
          )
      const label = mix(pool)[0]
      const options = bank.filter(
        (s) => activity(s) === label && !layers.has(s) && s !== selected,
      )
      pickSound(mix(options)[0] || destinations.get(label).sound)
    }
    shortcuts.append(next)
  }
  el.append(shortcuts)
}
// The Chinese words always work. Other languages also search their own text.
function found(text, query) {
  return (
    text?.includes(query) ||
    (locale !== 'zh-TW' &&
      Boolean(text) &&
      tr(text).toLowerCase().includes(query.toLowerCase()))
  )
}
function list() {
  stopPreview()
  const el = $('list')
  el.replaceChildren()
  for (const b of $('categories').children)
    b.setAttribute('aria-pressed', String(b.dataset.filter === filter))
  $('category').value = categories.includes(filter) ? filter : ''
  const query = $('search').value.trim()
  const room = parseRoom(query, bank)
  if (room) {
    $('count').textContent = tr('同題挑戰')
    const { sound, code } = room
    button(
      'list',
      tr('跟敲挑戰') +
        ' · ' +
        tr(sound.name) +
        ' · ' +
        roomId(sound.id + 1, code, room.rests) +
        '　' +
        tr('開始同題 →'),
      () => {
        stopPreview(false)
        dialog.close()
        $('search').value = ''
        play(false)
        trail.clear()
        selected = sound
        display()
        echo.join(code, room.rests)
      },
    ).className = 'joinRoom'
    return
  }
  if (!query && (filter === '全部' || filter === '✦ 互動'))
    showShortcuts(el, filter === '✦ 互動')
  if (!query && filter === '全部') {
    const done = litCount(),
      total = starScenes.length
    const chart = button(
      'list',
      tr`★ 星圖 ${done} / ${total}` +
        '　' +
        (done === total
          ? tr('全島點亮 · 隨機重訪 →')
          : tr('點亮下一顆 →')),
      visitNextStar,
    )
    chart.className = 'joinRoom'
    chart.id = 'starChart'
  }
  if (!query && quizTopics.includes(filter)) {
    const challenge = button(
      'list',
      tr`${tr(filter)} · 主題五題` + '　' + tr('開始猜聲音 →'),
      () => {
        stopPreview()
        dialog.close()
        topic = filter
        invitation = null
        $('quiz').click()
      },
    )
    challenge.className = 'joinRoom'
    challenge.id = 'topicQuiz'
  }
  const matches = bank.filter(
    (s) =>
      (filter === '全部' ||
        filter === s.category ||
        (filter === '✦ 互動' && activity(s)) ||
        (filter === '♥ 收藏' && stars.has(s.id))) &&
      (found(s.name, query) ||
        found(s.category, query) ||
        found(activity(s), query) ||
        found(keywords.get(activity(s)), query) ||
        found(aliases.get(s.name), query) ||
        String(s.id + 1)
          .padStart(3, '0')
          .includes(query)),
  )
  $('count').textContent = tr`${matches.length} 種`
  for (const s of matches) {
    const row = document.createElement('div')
    row.className = 'choice'
    row.classList.toggle('current', s === selected)
    const pick = document.createElement('button')
    pick.className = 'pick'
    pick.onclick = () => pickSound(s)
    const thumb = document.createElement('span')
    thumb.className = 'thumb'
    thumb.style.backgroundPosition =
      ((s.id % 12) * 100) / 11 + '% ' + (Math.floor(s.id / 12) * 100) / 11 + '%'
    const name = document.createElement('span')
    const tag = document.createElement('small')
    tag.textContent =
      String(s.id + 1).padStart(3, '0') +
      ' · ' +
      (layers.has(s) && selected !== s ? tr('⇄ 換主音') : tr(s.category))
    name.append(tag, tr(s.name))
    if (starScenes.includes(s) && lit.has(s.id)) 
      tag.textContent += ' · ' + tr('★ 已點亮')
    if (activity(s)) {
      const badge = document.createElement('span')
      badge.className = 'activity'
      badge.textContent = '✦ ' + tr(activity(s))
      name.append(badge)
    }
    pick.append(thumb, name)
    const listen = document.createElement('button')
    listen.textContent = '▷'
    listen.ariaLabel = tr`試聽五秒 ${tr(s.name)}`
    listen.setAttribute('aria-pressed', 'false')
    listen.onclick = () => listenTo(s, listen)
    const favorite = document.createElement('button')
    function paint() {
      favorite.textContent = stars.has(s.id) ? '♥' : '♡'
      favorite.setAttribute('aria-pressed', String(stars.has(s.id)))
      favorite.ariaLabel = stars.has(s.id)
        ? tr`取消收藏 ${tr(s.name)}`
        : tr`收藏 ${tr(s.name)}`
    }
    paint()
    favorite.onclick = () => {
      toggleStar(s)
      paint()
      if (filter === '♥ 收藏') {
        const old = el.scrollTop
        const neighbour = row.nextElementSibling || row.previousElementSibling
        if (audition === listen) stopPreview()
        row.remove()
        $('count').textContent = tr`${el.children.length} 種`
        el.scrollTop = old
        if (neighbour) neighbour.lastChild.focus()
        else {
          el.textContent = tr('點愛心收藏喜歡的聲音')
          $('categories').lastChild.focus()
        }
      }
    }
    row.append(pick, listen, favorite)
    el.append(row)
  }
  if (!matches.length)
    el.textContent =
      filter === '♥ 收藏' && !query ? tr('點愛心收藏喜歡的聲音') : tr('沒有符合的聲音')
  el.scrollTop = 0
}
for (const cat of ['全部', '✦ 互動', '♥ 收藏']) {
  button('categories', tr(cat), () => {
    filter = cat
    list()
  }).dataset.filter = cat
}
for (const cat of categories) $('category').add(new Option(tr(cat), cat))
$('category').onchange = () => {
  filter = $('category').value || '全部'
  list()
}
$('nextStar').onclick = visitNextStar
for (const [label, number] of [
  ['捏肉球', 13],
  ['壓泡泡', 101],
  ['切沙', 99],
]) {
  const starter = document.createElement('button')
  starter.className = 'starter'
  starter.textContent = tr(label)
  starter.onclick = () => pickSound(bank[number - 1])
  $('sandbox').before(starter)
}
setRingTier(litCount())
$('sandbox').onclick = () => {
  filter = '✦ 互動'
  $('search').value = ''
  $('open').click()
}
$('open').onclick = () => {
  cancelSchedule()
  list()
  echo.cancel()
  dialog.showModal()
}
dialog.onclose = () => {
  stopPreview()
  schedule()
}
$('close').onclick = () => dialog.close()
$('search').oninput = list
const canvas = document.querySelector('canvas')
// Streaming keeps the goal and score on screen. A second press hides them too.
function cycleView() {
  const view = document.body.classList
  if (view.contains('bare')) view.remove('clean', 'bare')
  else view.add(view.contains('clean') ? 'bare' : 'clean')
}
function showControls() {
  document.body.classList.remove('clean', 'bare')
}
$('clean').onclick = cycleView
$('restore').onclick = showControls
let lastDrop = -Infinity
function drag(e) {
  const bounds = canvas.getBoundingClientRect()
  const x = Math.max(
    -1,
    Math.min(1, (2 * (e.clientX - bounds.left)) / bounds.width - 1),
  )
  const y = Math.max(
    0,
    Math.min(1, 1 - (e.clientY - bounds.top) / bounds.height),
  )
  stirSky(x, y)
  if (quiz && !answered) return
  if (!quiz && switchCount(selected)) {
    if (switchCount(selected) === 2) {
      const aspect = bounds.width / bounds.height
      const size = mousePitch(aspect)
      const previousY = wheelPointers.get(e.pointerId)
      if (previousY !== undefined) {
        if (Math.abs(previousY - y) >= size * 0.35) {
          wheelPointers.set(e.pointerId, y)
          wheelClick(previousY - y)
        }
        return
      }
      if (
        e.type === 'pointerdown' &&
        Math.abs(x * aspect) < size * 0.4 &&
        Math.abs(y - 0.545 - size * 0.6) < size * 0.35
      ) {
        wheelPointers.set(e.pointerId, y)
        wheelClick(1)
        return
      }
    }
    const key = pressSwitch(e.pointerId, x, y, switchCount(selected))
    if (key) main?.knock(key)
    return
  }
  const weight = paint(e.pointerId, x, y, e.pressure)
  if (weight !== undefined) {
    if (weight) {
      if (!inkPointers.has(e.pointerId)) {
        inkPointers.add(e.pointerId)
        refreshInk()
      }
      main?.move(x, y)
      main?.strike(x, y, weight)
    }
    return
  }
  const wet = wipeRain(e.pointerId, x, y)
  if (wet !== undefined) {
    main?.move(x, y)
    if (wet) main?.drop(x, y, false)
    return
  }
  const stretch = stretchGel(e.pointerId, x, y)
  if (stretch !== undefined) {
    if (stretch) {
      main?.move(x, y)
      main?.strike(
        x,
        y,
        stretch,
        undefined,
        e.type === 'pointerdown' ? 'press' : 'stretch',
      )
    }
    return
  }
  const pad = squeeze(e.pointerId, x, y, e.pressure)
  if (pad !== undefined) {
    if (pad) {
      if (pad.hit) {
        main?.move(0, y)
        main?.pressPad(e.pointerId, pad.pan, y)
      } else main?.slidePad?.(e.pointerId, pad.pan)
    }
    return
  }
  const depth = carve(e.pointerId, x, y)
  if (depth !== undefined) {
    if (depth > 0) {
      treasure()
      main?.move(x, y)
      main?.strike(
        x,
        y,
        depth,
        undefined,
        e.type === 'pointerdown' ? 'cut' : 'scrape',
      )
    }
    return
  }
  const hits = pressBubbles(e.pointerId, x, y)
  if (hits) {
    popFeedback(hits)
    return
  }
  const down = e.type === 'pointerdown'
  const hit = touch(
    x,
    y,
    down ? 0.043 : e.timeStamp - lastDrop >= 32 ? 0.023 : 0,
    down && !quiz,
  )
  const mode = paperMode(selected)
  if (mode && !quiz) {
    const previous = down ? undefined : pulls.get(e.pointerId)
    const next = pull(
      mode,
      previous,
      e.clientX,
      e.clientY,
      Math.min(bounds.width, bounds.height),
    )
    const moved = foldPaper(
      e.pointerId,
      mode.vertical ? e.clientY : e.clientX,
      Math.min(bounds.width, bounds.height),
      down,
      next.done,
    )
    if (!moved || next === previous) return
    pulls.set(e.pointerId, next)
    if (next.amount) {
      main?.move(x, y)
      main?.strike(x, y, next.amount)
    }
    return
  }
  if (!quiz && !activity(selected))
    showRing(strokeRing(e.pointerId, x, y, down), x)
  const played = quiz ? null : toyStroke(e.pointerId, x, y, down)
  if (played) {
    showToy(played)
    if (toyKind(selected) === 'food') {
      main?.move(x, y)
      if (down) main?.strike(x, y)
      return
    }
    if (toyKind(selected) === 'knead') {
      main?.move(x, y)
      if (played.melted) main?.chime?.(toyProgress().melted, x)
      if (down) holdToy()
      return
    }
  }
  if (selected.category === '刷拭' && !quiz) {
    const previous = down ? undefined : brushes.get(e.pointerId)
    const motion = brushMotion(
      previous,
      e.clientX,
      e.clientY,
      e.timeStamp,
      Math.min(bounds.width, bounds.height),
    )
    if (motion === previous) return
    brushes.set(e.pointerId, motion)
    main?.move(x, 0.65 * y + 0.35 * motion.speed)
    main?.strike(x, y, undefined, motion.speed)
    return
  }
  if (!hit || !down) main?.move(x, y)
  if (hit) {
    if (hit.confirmTap)
      pondTaps.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        radius: e.pointerType === 'touch' ? 12 : 6,
        confirm: hit.confirmTap,
      })
    lastDrop = e.timeStamp
    main?.drop(hit.x, hit.y, down)
  } else if (selected.category !== '水聲') main?.strike(x, y)
}
const wheelPointers = new Map()
let lastWheel = -Infinity
function wheelClick(direction) {
  if (!playing) play(true)
  rollMouse(direction)
  main?.knock(3)
  schedule()
}
canvas.addEventListener(
  'wheel',
  (e) => {
    if (quiz || switchCount(selected) !== 2 || e.ctrlKey || !e.deltaY) return
    e.preventDefault()
    if (performance.now() - lastWheel < 70) return
    lastWheel = performance.now()
    wheelClick(e.deltaY)
  },
  { passive: false },
)
const pondTaps = new Map()
function pendingPondTap(e) {
  const tap = pondTaps.get(e.pointerId)
  if (!tap) return
  if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= tap.radius) return tap
  // A stroke stays a stroke even if it ends back at its starting point.
  pondTaps.delete(e.pointerId)
}
canvas.onpointerup = (e) => {
  const tap = pendingPondTap(e)
  pondTaps.delete(e.pointerId)
  if (tap) showRings(tap.confirm())
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  holdInput(e.pointerId)
  if (!playing) play(true)
  drag(e)
}
canvas.onpointermove = (e) => {
  pendingPondTap(e)
  if (canvas.hasPointerCapture(e.pointerId)) drag(e)
}
canvas.onlostpointercapture = (e) => finishPointer(e.pointerId, true)
canvas.onpointercancel = (e) => finishPointer(e.pointerId, false)
// Every glass orb shares one goal: light its nine stars, then find the next.
function showRing(result, x = 0) {
  if (quiz || !result?.added.length) return
  for (const [order] of result.added.entries())
    main?.chime?.(result.lit - result.added.length + order, x, order)
  const strokes = tr`${result.strokes} 筆`
  if (!result.done) {
    $('hint').textContent = tr`星環 ${result.lit} / 9 · ${strokes}`
    return
  }
  award()
  $('hint').textContent =
    (result.strokes === 1 ? tr('✦ 一筆共鳴！') : tr`✦ 共鳴！${strokes}`) +
    ' · ' +
    tr`最佳 ${result.best} 筆 · 星圖 ${litCount()} / ${starScenes.length}`
}
// Any completed goal earns its scene a star, whatever the toy.
function award() {
  if (quiz || !starScenes.includes(selected)) return
  const first = !lit.has(selected.id)
  if (first) {
    lit.add(selected.id)
    try {
      localStorage.asmrLit = JSON.stringify([...lit])
    } catch {}
    markLit()
  }
  const now = litCount(),
    tier = ringTier(now),
    ahead = tiers.find((item) => item.at > now)
  setRingTier(now)
  if (first && tier.at === now) unlock(tier)
  else if (first && ahead)
    showStatus(tr`再 ${ahead.at - now} 顆，解鎖${tr(ahead.name)}星環`)
  $('starters').hidden = true
  $('nextStar').hidden = false
}
function unlock({ at, name, color }) {
  const card = $('unlock')
  card.style.setProperty('--tier', '#' + color.toString(16).padStart(6, '0'))
  $('unlockCount').textContent = tr`集滿 ${at} 顆星`
  $('unlockName').textContent = tr`${tr(name)}星環`
  card.hidden = false
  celebrate()
  for (const [order, step] of [0, 2, 4, 5, 7, 8].entries())
    main?.chime?.(step, 0, 6 + order * 2)
  clearTimeout(unlock.timer)
  unlock.timer = setTimeout(() => (card.hidden = true), 4200)
}
const kindUse = new Map()
function visitNextStar() {
  const dark = starScenes.filter((s) => !lit.has(s.id) && s !== selected)
  const from = dark.length ? dark : starScenes.filter((s) => s !== selected)
  // Never repeat a kind back to back. Spread the toys over the whole chart,
  // after a first handful that alternates strictly.
  const kindOf = (s) => activity(s) || ringRule(s.id)
  const toys = from.filter((s) => activity(s)),
    orbs = from.filter((s) => !activity(s))
  const wantToy =
    !activity(selected) &&
    (litCount() < 8 || Math.random() < toys.length / (orbs.length || 1))
  const side = (wantToy && toys.length) || !orbs.length ? toys : orbs
  const kinds = [...new Set(side.map(kindOf))]
  const other = kinds.filter((kind) => kind !== kindOf(selected))
  const kind = mix(other.length ? other : kinds).sort(
    (a, b) => (kindUse.get(a) || 0) - (kindUse.get(b) || 0),
  )[0]
  kindUse.set(kind, (kindUse.get(kind) || 0) + 1)
  pickSound(mix(side.filter((s) => kindOf(s) === kind))[0])
}
function litCount() {
  return starScenes.filter((s) => lit.has(s.id)).length
}
function markLit() {
  if (!quiz && lit.has(selected.id) && starScenes.includes(selected))
    $('meta').textContent += '　★'
}
function finishPointer(id, released) {
  liftRing(id)
  liftToy(id)
  pondTaps.delete(id)
  // A delayed lostpointercapture may arrive after a scene change or cancel.
  if (!heldInputs.has(id)) return
  const recoil = releaseGel(id)
  if (released && recoil && playing && !quiz)
    main?.strike(0, 0.85, recoil, undefined, 'release')
  wheelPointers.delete(id)
  releaseSwitch(id)
  dropPaper(id)
  pulls.delete(id)
  brushes.delete(id)
  liftPen(id)
  if (inkPointers.delete(id)) refreshInk()
  endInput(id)
  endWipe(id)
  releasePad(id)
  releaseSlab(id)
  releaseBubbles(id)
  for (const held of heldInputs) if (typeof held === 'number') return
  touch(0, 0.5, 0)
  if (quiz && !answered) return
  if (!quiz && adjusted === selected) updateSpatial()
  else main?.move(0, 0.5, false)
}
window.addEventListener('ink-status', (e) => showStatus(e.detail))
function showStatus(message) {
  clearTimeout(statusTimer)
  $('spatialStatus').textContent = message
  statusTimer = setTimeout(() => ($('spatialStatus').textContent = ''), 3200)
}
window.addEventListener('ink-ready', refreshInk)
function refreshInk() {
  updateInkButtons($('undoInk'), $('redoInk'), $('saveInk'), $('reform'))
}
for (const id of ['undoInk', 'redoInk'])
  $(id).onclick = () => {
    schedule()
    editInk(id === 'redoInk')
    refreshInk()
  }
$('saveInk').onclick = () => saveInk(tr(selected.name))
$('copyTray').onclick = async () => {
  const link = new URL(location.pathname, location.origin)
  link.searchParams.set('sound', selected.id + 1)
  link.searchParams.set('tray', sandProgress().code)
  try {
    await navigator.clipboard.writeText(link.href)
    showStatus(tr('已複製同題連結 · 從完整盤面開始'))
  } catch {
    window.prompt(tr('複製同題連結'), link.href)
  }
}
// A quick tap after a swipe can deliver pointerup without a synthetic click.
const retryTray = $('retryTray')
retryTray.onpointerup = (event) => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return
  if (document.elementFromPoint(event.clientX, event.clientY) === retryTray)
    retrySameTray()
}
retryTray.onclick = (event) => {
  if (event.pointerType !== 'touch') retrySameTray()
}
function retrySameTray() {
  schedule()
  cancelInputs()
  resetSlab(selected, readTray(sandProgress().code))
  treasure()
}
$('reform').onclick = () => {
  schedule()
  if (selected.category === '水聲') {
    cancelInputs()
    restartPond(selected)
    return showRings(pondProgress())
  }
  if (toyKind(selected)) {
    cancelInputs()
    resetToy()
    $('nextStar').hidden = true
    $('hint').textContent = toyHint()
    return
  }
  if (isPop(selected)) {
    cancelInputs()
    resetBubbles()
    return updatePopHint()
  }
  if (isInk(selected)) {
    clearInk()
    return refreshInk()
  }
  cancelInputs()
  resetSlab(selected)
  treasure()
}
addEventListener('keydown', (e) => {
  if (
    !quiz &&
    isInk(selected) &&
    !dialog.open &&
    !$('settings').open &&
    !e.target.matches('input,textarea') &&
    (e.ctrlKey || e.metaKey) &&
    !e.altKey &&
    !e.isComposing &&
    /^[zy]$/i.test(e.key)
  ) {
    e.preventDefault()
    if (!e.repeat)
      $(
        e.shiftKey || e.key.toLowerCase() === 'y' ? 'redoInk' : 'undoInk',
      ).click()
    return
  }
  if (
    dialog.open ||
    $('settings').open ||
    e.repeat ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return
  if (
    quiz &&
    e.key === 'Enter' &&
    answered &&
    !$('recap') &&
    !e.target.matches('button,input')
  ) {
    e.preventDefault()
    $('choices').firstElementChild.click()
    return
  }
  if (e.target.matches('input') && !quiz) return
  if (!quiz && !e.isComposing && /^[adwsx]$/i.test(e.key)) {
    e.preventDefault()
    const key = e.key.toLowerCase()
    if (key === 'x') return adjust('reset', true)
    const control = 'ad'.includes(key) ? 'pan' : 'pace'
    if (key === 'a' || key === 's') $(control).stepDown()
    else $(control).stepUp()
    if (!playing) play(true)
    adjust(control, true)
    return
  }
  if (!$('pads').hidden && /^[1-5]$/.test(e.key)) {
    echo.press(Number(e.key), e.timeStamp)
    return
  }
  if (
    !quiz &&
    (isInk(selected) || isPop(selected) || selected.category === '水聲') &&
    e.key.toLowerCase() === 'r'
  )
    $('reform').click()
  if (!quiz && isSand(selected)) {
    if (e.key.toLowerCase() === 'r') $('reform').click()
    if (/^[1-5]$/.test(e.key)) {
      const n = Number(e.key)
      const amount = cutLine(n)
      if (amount) {
        treasure()
        if (!playing) play(true)
        schedule()
        main.strike((n - 3) * 0.34, 0.5, amount, undefined, 'cut')
      }
      return
    }
  }
  const digit = /^Digit[1-5]$/.test(e.code) ? e.code.at(-1) : e.key
  if (!quiz && !e.isComposing && digit === '3' && switchCount(selected) === 2)
    return wheelClick(1)
  if (
    !quiz &&
    !e.isComposing &&
    /^[1-5]$/.test(digit) &&
    Number(digit) <= switchCount(selected)
  ) {
    if (!playing) play(true)
    holdInput(e.code)
    const key = pressSwitch(
      e.code,
      Number(digit) - 1,
      undefined,
      switchCount(selected),
    )
    if (key) main?.knock(key)
    return
  }
  if (!quiz && isPop(selected) && /^[1-5]$/.test(digit)) {
    const hits = popRow(Number(digit), e.shiftKey)
    if (hits?.length) {
      if (!playing) play(true)
      schedule()
      popFeedback(hits)
    }
    return
  }
  if (!quiz && toyKind(selected)) {
    if (e.key.toLowerCase() === 'r') $('reform').click()
    if (/^[1-5]$/.test(digit)) {
      if (!playing) play(true)
      schedule()
      const result = toyKey(Number(digit))
      if (result.hit || result.added || result.knot) main?.strike(0, 0.5)
      return showToy(result)
    }
  }
  if (!quiz && !activity(selected) && /^[1-5]$/.test(digit)) {
    if (!playing) play(true)
    schedule()
    showRing(lightNext())
    return
  }
  if (quiz && /^[1-3]$/.test(digit) && !answered && !e.isComposing) {
    $('choices').children[Number(digit) - 1]?.click()
    $('advance')?.focus({ preventScroll: true })
    return
  }
  if (e.key.toLowerCase() === 'h') cycleView()
  if (e.key === 'Escape') showControls()
  if (e.target.matches('button')) return
  if (e.code === 'Space') {
    e.preventDefault()
    play(!playing)
  }
  if (e.key === 'ArrowRight' && !quiz) $('next').click()
  if (e.key === 'ArrowLeft' && !quiz) $('prev').click()
})
const settings = $('settings')
const blind = listeningTest(
  $,
  () => {
    const resume = playing
    if (!sleepDeadline) setSleepEnd(0)
    if (playing) play(false)
    return resume
  },
  () => play(true),
)
function openListening(code) {
  $('levelsPage').hidden = $('queuePage').hidden = true
  for (const key of ['levelsTab', 'queueTab', 'blindTab'])
    $(key).setAttribute('aria-pressed', String(key === 'blindTab'))
  settings.scrollTop = 0
  blind.enter(code)
}
$('blindTab').onclick = () => openListening()
function mode(queue) {
  blind.exit()
  $('blindTab').setAttribute('aria-pressed', 'false')
  $('queuePage').hidden = !queue
  $('levelsPage').hidden = queue
  $('levelsTab').setAttribute('aria-pressed', String(!queue))
  $('queueTab').setAttribute('aria-pressed', String(queue))
  settings.scrollTop = 0
}
$('levelsTab').onclick = () => mode(false)
$('queueTab').onclick = () => mode(true)
for (const [name, code] of [
  ['雨夜讀書', '1-88,28-46,86-27'],
  ['螢火溪畔', '106-78,21-42,24-20'],
  ['壁爐書房', '135-76,22-50,25-18'],
])
  button('recipes', tr(name), () => {
    const recipe = decodeMix(code)
    play(false)
    auto = false
    autoLabel()
    layers.clear()
    pinLevels.clear()
    for (const [s, gain] of recipe.pins) {
      layers.set(s, null)
      pinLevels.set(s, gain)
    }
    mainLevel = recipe.gain
    trail.clear()
    choose(recipe.selected)
    drawTracks()
    drawPool()
    $('listen').textContent = tr('暫停')
    $('copyStatus').textContent = tr`正在試聽「${tr(name)}」`
  })
let sleepDeadline = 0,
  sleepTimer
function tickSleep() {
  if (!sleepDeadline) return
  const seconds = Math.ceil((sleepDeadline - Date.now()) / 1000)
  if (seconds <= 0) {
    clearInterval(sleepTimer)
    sleepDeadline = 0
    auto = false
    autoLabel()
    if (!$('blindPage').hidden) {
      blind.exit(false)
      mode(false)
    }
    if (quiz) previous.playing = false
    stopPreview(false)
    play(false)
    $('sleep').value = '0'
    $('sleepLabel').textContent = tr('睡眠定時')
    $('tune').textContent = tr('混音')
    $('listen').textContent = tr('試聽')
    // Leave the output silent until the previous voices have disconnected.
    return
  }
  const remaining =
    Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  $('sleepLabel').textContent = tr`剩餘 ${remaining}`
  $('tune').textContent = tr('混音') + ' ◷'
}
$('sleep').onchange = () => {
  clearInterval(sleepTimer)
  const minutes = Number($('sleep').value)
  sleepDeadline = minutes ? Date.now() + minutes * 60000 : 0
  setSleepEnd(sleepDeadline)
  if (minutes) {
    tickSleep()
    sleepTimer = setInterval(tickSleep, 1000)
  } else {
    $('sleepLabel').textContent = tr('睡眠定時')
    $('tune').textContent = tr('混音')
  }
}
function restoreAudio() {
  tickSleep()
  if (playing && !document.hidden) resumeAudio()
}
document.addEventListener('visibilitychange', restoreAudio)
window.addEventListener('pageshow', restoreAudio)
document.addEventListener('pointerdown', restoreAudio, { capture: true })
window.addEventListener('asmr-playback-error', () => {
  if (!$('blindPage').hidden) {
    blind.stop()
    $('blindProgress').textContent = tr('播放失敗，請重播')
    return
  }
  if (preview) {
    stopPreview()
    $('audition').textContent = tr('試聽失敗，請重試')
    return
  }
  if (!playing) return
  play(false)
  $('listen').textContent = tr('試聽')
  $('hint').textContent = tr('無法播放，請點播放重試或換用支援音訊的瀏覽器')
})

function clipStatus() {
  $('recording').hidden = selected.model !== 'v'
  const seconds = recordingSeconds(selected)
  $('forgetClip').hidden = !seconds
  $('clipStatus').textContent = seconds
    ? tr`${tr(selected.name)} · 本機錄音 ${seconds.toFixed(1)} 秒`
    : tr('可用自己的錄音取代裝置朗讀，保留背景氣聲。')
}
$('browseClip').onclick = () => $('clipFile').click()
$('clipFile').onchange = async (e) => {
  const file = e.target.files[0],
    sound = selected
  if (!file) return
  e.target.value = ''
  $('browseClip').disabled = $('forgetClip').disabled = true
  $('clipStatus').textContent = tr('正在讀取錄音…')
  try {
    await importRecording(sound, file)
    if (selected === sound && !quiz && playing) play(true)
    drawTracks()
  } catch (error) {
    if (selected === sound) $('clipStatus').textContent = error.message
  } finally {
    $('browseClip').disabled = $('forgetClip').disabled = false
  }
}
$('forgetClip').onclick = () => {
  removeRecording(selected)
  if (playing) play(true)
  drawTracks()
}
let promoted = false
function promoteLayer(sound) {
  if (!layers.has(sound) || sound === selected) return
  // Leave any third track running. The former main now plays as ambience.
  trail.clear()
  const level = pinLevels.get(sound)
  const incoming = layers.get(sound)
  main?.setMain(false)
  incoming?.setMain(true)
  layers.delete(sound)
  pinLevels.delete(sound)
  layers.set(selected, main)
  main = incoming
  pinLevels.set(selected, mainLevel)
  selected = sound
  mainLevel = level
  display()
  if (!settings.open) return
  promoted = true
  drawTracks()
  drawPool()
  $('copyStatus').textContent = tr('已切換主音，保留各層音量')
  $('tracks').querySelector('input').focus({ preventScroll: true })
}
function drawTracks() {
  clipStatus()
  updateSpatial()
  $('tracks').replaceChildren()
  const tracks = [
    [selected, mainLevel],
    ...[...pinLevels].filter(([s]) => s !== selected),
  ]
  for (const [s, level] of tracks) {
    const row = document.createElement('div')
    row.className = 'mixTrack'
    const title = document.createElement(s === selected ? 'span' : 'button')
    title.textContent =
      (s === selected ? tr('主音') : tr('疊音')) +
      ' · ' +
      tr(s.name) +
      (recordingSeconds(s) ? tr('（錄音）') : '')
    const input = document.createElement('input')
    input.type = 'range'
    input.ariaLabel = title.textContent
    if (s !== selected) {
      title.ariaLabel = tr`換主音 · ${tr(s.name)}`
      title.textContent = tr(s.name)
      const caption = document.createElement('small')
      caption.textContent = tr('⇄ 換主音')
      title.append(caption)
      title.onclick = () => promoteLayer(s)
    }
    input.value = level
    const value = document.createElement('output')
    value.textContent = level + '%'
    input.oninput = () => {
      const next = input.valueAsNumber
      value.textContent = next + '%'
      if (s === selected) {
        mainLevel = next
        main?.setLevel(next / 100)
      } else {
        pinLevels.set(s, next)
        layers.get(s)?.setLevel(next / 100)
      }
      $('copyStatus').textContent = ''
    }
    row.append(title, input, value)
    $('tracks').append(row)
  }
}
function drawPool() {
  const count = pool(prefs, stars, layers).length
  $('eligible').textContent =
    count === 1 ? tr('單曲循環') : count ? tr`${count} 種可輪播` : tr('無可用聲音')
  $('queueHelp').textContent =
    count === 0
      ? poolAdvice(prefs, stars, layers)
      : count === 1
        ? tr`目前只有「${tr(pool(prefs, stars, layers)[0].name)}」。加入其他符合條件的聲音後會自動換音。`
        : tr('亮色分類會加入輪播。手動選音、固定疊音與每日猜題不受影響。')
  for (const b of $('types').children) {
    const active = !prefs.excluded.includes(b.dataset.type)
    b.classList.toggle('on', active)
    b.setAttribute('aria-pressed', String(active))
  }
}
function changePool() {
  promoted = false
  bag = []
  drawPool()
  autoLabel()
  try {
    localStorage.asmrPlayback = JSON.stringify(prefs)
  } catch {}
}
for (const cat of categories)
  button('types', tr(cat), () => {
    if (prefs.excluded.includes(cat))
      prefs.excluded = prefs.excluded.filter((c) => c !== cat)
    else prefs.excluded.push(cat)
    changePool()
  }).dataset.type = cat
$('allTypes').onclick = () => {
  prefs.excluded = []
  changePool()
}
$('clearTypes').onclick = () => {
  prefs.excluded = [...categories]
  changePool()
}
for (const key of ['favorites', 'noVoice']) {
  $(key).checked = prefs[key]
  $(key).onchange = () => {
    prefs[key] = $(key).checked
    changePool()
  }
}
$('interval').value = prefs.seconds
$('interval').onchange = () => {
  prefs.seconds = Number($('interval').value)
  changePool()
}
$('tune').onclick = () => {
  promoted = false
  cancelSchedule()
  drawTracks()
  drawPool()
  $('copyStatus').textContent = ''
  $('listen').textContent = playing ? tr('暫停') : tr('試聽')
  mode(false)
  echo.cancel()
  settings.showModal()
}
$('listen').onclick = () => {
  play(!playing)
  $('listen').textContent = playing ? tr('暫停') : tr('試聽')
}
$('done').onclick = () => settings.close()
settings.onclose = () => {
  blind.exit()
  if (
    !promoted &&
    auto &&
    playing &&
    !pool(prefs, stars, layers).includes(selected)
  )
    shuffle()
  else schedule()
}
$('copyMix').onclick = async () => {
  const link = new URL(location.pathname, location.origin)
  link.searchParams.set('mix', encodeMix(selected, mainLevel, pinLevels))
  try {
    await navigator.clipboard.writeText(link.href)
    $('copyStatus').textContent = tr('已複製預設與各層音量，不含本機錄音。')
  } catch {
    window.prompt(tr('複製混音連結'), link.href)
  }
}

display()

const survey = listeningSeed(new URLSearchParams(location.search).get('listen'))
if (survey !== null) {
  $('tune').click()
  openListening(survey)
}

window.addEventListener('keyup', (e) => {
  releaseSwitch(e.code)
  endInput(e.code)
})
function cancelInputs() {
  for (const id of heldInputs) {
    if (typeof id === 'number') {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
      finishPointer(id, false)
    } else {
      releaseSwitch(id)
      endInput(id)
    }
  }
  wheelPointers.clear()
  releaseSwitch()
}
window.addEventListener('blur', cancelInputs)
