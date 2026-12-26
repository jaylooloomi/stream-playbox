import { dayKey, deal } from './challenge'
import { library as bank } from './library'
import { start, volume } from './audio'
import { isPop } from './bubbles'
import { world, touch, popRow, pressBubbles, releaseBubbles } from './scene'
const $ = (id) => document.getElementById(id)
const bestKey = 'asmrQuizBest'
let best = 0,
  streak = 0,
  previous
try {
  best = Number(localStorage.getItem(bestKey)) || 0
} catch {}
const categories = [...new Set(bank.map((s) => s.category))]
const entry = Number(new URLSearchParams(location.search).get('sound'))
let selected = bank[entry - 1] || bank[0],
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
const layers = new Map()
let stars = new Set()
try {
  stars = new Set(JSON.parse(localStorage.asmrStars || '[]'))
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
function schedule() {
  clearTimeout(timer)
  if (playing && auto && !quiz) timer = setTimeout(shuffle, 20000)
}
function play(on) {
  main?.stop()
  main = null
  playing = on
  if (on) main = start(selected, $('vol').value / 100, true)
  for (const [s, v] of layers) {
    // Let pinned ambience run across manual and automatic changes.
    if (v && on && !quiz && s !== selected) continue
    v?.stop()
    layers.set(
      s,
      on && !quiz && s !== selected
        ? start(s, $('vol').value / 100, false)
        : null,
    )
  }
  $('play').textContent = on ? 'Ⅱ' : '▶'
  $('play').ariaLabel = on ? '暫停' : '播放'
  schedule()
}
function display() {
  world(quiz ? bank[18] : selected)
  $('shuffle').textContent = quiz ? '跳題' : '隨機'
  $('meta').textContent = quiz
    ? '猜聲音　' + score + ' / ' + round
    : selected.category +
      '　✦　' +
      String(selected.id + 1).padStart(3, '0') +
      ' / ' +
      bank.length
  $('title').textContent = quiz ? '聽見了什麼？' : selected.name
  $('hint').textContent = quiz
    ? '聽一聽，從下方選出答案'
    : isPop(selected)
      ? '滑過泡泡或按 1–5 選排 · 按完自動翻面'
      : selected.category === '水聲'
        ? '點水面濺起水花，拖曳讓波紋交會'
        : '輕點星球播放 · 左右移動聲音，上下改變速度'
  $('star').textContent = stars.has(selected.id) ? '♥' : '♡'
  $('layers').replaceChildren()
  for (const s of layers.keys())
    button('layers', s.name + ' ×', () => {
      layers.get(s)?.stop()
      layers.delete(s)
      display()
    })
  $('pin').textContent = layers.has(selected) ? '取消疊音' : '＋ 疊音'
}
function choose(s) {
  selected = s
  display()
  play(true)
}
function shuffle() {
  if (quiz) return reveal(null)
  if (!bag.length)
    bag = mix(bank.filter((s) => s !== selected && !layers.has(s)))
  if (bag.at(-1) === selected) bag.unshift(bag.pop())
  const next = bag.pop()
  if (next === selected || layers.has(next)) return shuffle()
  choose(next)
}
let deck, results, day, practice
function begin(free) {
  practice = free
  day = dayKey()
  deck = deal(
    free
      ? Math.floor(Math.random() * 4294967296)
      : Number(day.replaceAll('-', '')),
  )
  results = []
  score = round = streak = 0
  question()
}
function question() {
  answered = false
  document.body.classList.remove('revealed')
  $('shuffle').hidden = false
  const { answer, options } = deck[round]
  choose(answer)
  $('meta').textContent =
    (practice ? '自由練習' : day + ' 每日挑戰') + '　' + (round + 1) + ' / 5'
  $('hint').textContent =
    round < 2 ? '暖身 · 按 1、2、3 或點選答案' : '進階 · 留意相似的聲音'
  $('choices').replaceChildren()
  options.forEach((option, i) =>
    button('choices', i + 1 + ' · ' + option.name, () => reveal(option)),
  )
}
function reveal(option) {
  if (answered) return
  answered = true
  const { answer, options } = deck[round]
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
  document.body.classList.add('revealed')
  world(answer)
  $('shuffle').hidden = true
  $('title').textContent = options.indexOf(answer) + 1 + ' · ' + answer.name
  $('meta').textContent =
    (correct ? '答對了' : option ? '猜錯了' : '已跳過') +
    '　' +
    results.join(' ') +
    '　' +
    score +
    ' / ' +
    round
  $('hint').textContent = '連對 ' + streak + ' 題　✦　最佳 ' + best + ' 題'
  $('choices').replaceChildren()
  button(
    'choices',
    round === 5 ? '查看成績 →' : '下一題 →',
    round === 5 ? summary : question,
    true,
  )
}
function summary() {
  $('title').textContent =
    score +
    ' / 5　' +
    (score === 5 ? '全對！' : score >= 3 ? '聽力達人' : '再接再厲')
  $('meta').textContent =
    (practice ? '自由練習' : day + ' 每日挑戰') + '　' + results.join(' ')
  $('hint').textContent = '點選題號重聽正解'
  $('choices').replaceChildren()
  const row = document.createElement('div')
  row.id = 'recap'
  $('choices').append(row)
  deck.forEach(({ answer }, i) => {
    const b = button('recap', i + 1 + ' ' + results[i], () => {
      selected = answer
      world(answer)
      play(true)
      $('hint').textContent = '第 ' + (i + 1) + ' 題 · ' + answer.name
      for (const el of row.children) el.classList.toggle('on', el === b)
    })
    b.ariaLabel = '重聽第 ' + (i + 1) + ' 題 ' + answer.name
  })
  button('choices', '再玩五題', () => begin(true), true)
  button('choices', '複製戰績', async () => {
    const link = new URL(location.pathname, location.origin)
    link.hash = 'daily'
    const message =
      '眠星島 ' +
      (practice ? '自由練習' : day + ' 每日挑戰') +
      ' ' +
      score +
      '/5 ' +
      results.join(' ') +
      ' ' +
      link.href
    try {
      await navigator.clipboard.writeText(message)
      $('hint').textContent = '已複製戰績與每日挑戰連結'
    } catch {
      window.prompt('複製戰績與每日挑戰連結', message)
    }
  })
}
if (location.hash === '#daily') $('quiz').textContent = '每日挑戰'
$('quiz').onclick = () => {
  quiz = !quiz
  document.body.classList.toggle('guess', quiz)
  $('quiz').textContent = quiz ? '退出猜題' : '猜聲音'
  $('choices').replaceChildren()
  if (quiz) {
    previous = { selected, playing }
    begin(false)
  } else {
    document.body.classList.remove('revealed')
    $('shuffle').hidden = false
    selected = previous.selected
    display()
    play(previous.playing)
  }
}
$('star').onclick = () => {
  if (stars.has(selected.id)) stars.delete(selected.id)
  else stars.add(selected.id)
  try {
    localStorage.asmrStars = JSON.stringify([...stars])
  } catch {}
  display()
}
$('pin').onclick = () => {
  if (layers.has(selected)) layers.delete(selected)
  else if (layers.size < 2) layers.set(selected, null)
  else {
    $('hint').textContent = '已疊加兩層，點下方名稱即可移除'
    return
  }
  display()
  if (layers.has(selected))
    $('hint').textContent = '已固定這一層，切換聲音即可混合'
}
$('auto').onclick = () => {
  auto = !auto
  $('auto').classList.toggle('on', auto)
  $('auto').textContent = auto ? '每 20 秒換曲' : '自動換曲'
  if (!playing && auto) play(true)
  schedule()
}
$('shuffle').onclick = shuffle
$('next').onclick = () => choose(bank[(selected.id + 1) % bank.length])
$('prev').onclick = () =>
  choose(bank[(selected.id + bank.length - 1) % bank.length])
$('play').onclick = () => play(!playing)
$('vol').oninput = () => {
  volume($('vol').value / 100)
  if (!$('vol').valueAsNumber) window.speechSynthesis?.cancel()
}
const dialog = document.querySelector('dialog')
function list() {
  $('list').replaceChildren()
  $('categories').replaceChildren()
  for (const cat of ['全部', '✦ 互動', '♥ 收藏', ...categories])
    button(
      'categories',
      cat,
      () => {
        filter = cat
        list()
      },
      filter === cat,
    )
  const query = $('search').value.trim()
  const matches = bank.filter(
    (s) =>
      (filter === '全部' ||
        filter === s.category ||
        (filter === '✦ 互動' && (isPop(s) || s.category === '水聲')) ||
        (filter === '♥ 收藏' && stars.has(s.id))) &&
      (s.name.includes(query) ||
        String(s.id + 1)
          .padStart(3, '0')
          .includes(query)),
  )
  $('count').textContent = matches.length + ' 種'
  for (const s of matches) {
    const b = button(
      'list',
      s.name,
      () => {
        dialog.close()
        choose(s)
      },
      s === selected,
    )
    const tag = document.createElement('small')
    tag.textContent = String(s.id + 1).padStart(3, '0')
    b.prepend(tag)
  }
  if (!matches.length) $('list').textContent = '沒有符合的聲音'
  $('list').scrollTop = 0
}
$('open').onclick = () => {
  list()
  dialog.showModal()
}
$('close').onclick = () => dialog.close()
$('search').oninput = list
const canvas = document.querySelector('canvas')
$('clean').onclick = () => document.body.classList.add('clean')
$('restore').onclick = () => document.body.classList.remove('clean')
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
  const hits = pressBubbles(e.pointerId, x, y)
  if (hits) {
    for (const hit of hits) main?.pop(hit.x, hit.y)
    return
  }
  const down = e.type === 'pointerdown'
  const hit = touch(
    x,
    y,
    down ? 0.043 : e.timeStamp - lastDrop >= 32 ? 0.023 : 0,
  )
  main?.move(x, y)
  if (hit) {
    lastDrop = e.timeStamp
    main?.drop(hit.x, hit.y, down)
  } else if ((quiz && !answered) || selected.category !== '水聲')
    main?.strike(x, y)
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  if (!playing) play(true)
  drag(e)
}
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) drag(e)
}
canvas.onlostpointercapture = (e) => {
  releaseBubbles(e.pointerId)
  touch(0, 0.5, 0)
  main?.move(0, 0.5, false)
}
addEventListener('keydown', (e) => {
  if (dialog.open || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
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
  if (!quiz && isPop(selected) && /^[1-5]$/.test(e.key)) {
    const hits = popRow(Number(e.key))
    if (hits?.length) {
      if (!playing) play(true)
      for (const h of hits) main.pop(h.x, h.y)
    }
    return
  }
  if (quiz && '123'.includes(e.key) && !answered)
    $('choices').children[Number(e.key) - 1]?.click()
  if (e.key.toLowerCase() === 'h') document.body.classList.toggle('clean')
  if (e.key === 'Escape') document.body.classList.remove('clean')
  if (e.target.matches('button')) return
  if (e.code === 'Space') {
    e.preventDefault()
    play(!playing)
  }
  if (e.key === 'ArrowRight' && !quiz) $('next').click()
  if (e.key === 'ArrowLeft' && !quiz) $('prev').click()
})
display()
