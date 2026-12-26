import { library as bank } from './library'
import { start, volume, sampleKey } from './audio'
import { world, touch } from './scene'
const $ = (id) => document.getElementById(id)
const bestKey = 'asmrQuizBest'
let best = 0,
  streak = 0,
  previous
try {
  best = Number(localStorage.getItem(bestKey)) || 0
} catch {}
const categories = [...new Set(bank.map((s) => s.category))]
let selected = bank[0],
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
function random(items) {
  return items[Math.floor(Math.random() * items.length)]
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
  if (quiz) {
    if (!answered) streak = 0
    return question()
  }
  if (!bag.length)
    bag = mix(bank.filter((s) => s !== selected && !layers.has(s)))
  if (bag.at(-1) === selected) bag.unshift(bag.pop())
  const next = bag.pop()
  if (next === selected || layers.has(next)) return shuffle()
  choose(next)
}
function question() {
  answered = false
  const answer = random(
    bank.filter(
      (s) => s !== selected && s.model !== 'v' && s.category !== '視覺',
    ),
  )
  const wrong = []
  for (const s of mix(
    bank.filter((s) => s.model !== 'v' && s.category !== '視覺'),
  )) {
    if (
      [answer, ...wrong].every(
        (v) => v.category !== s.category && sampleKey(v) !== sampleKey(s),
      )
    )
      wrong.push(s)
    if (wrong.length === 2) break
  }
  choose(answer)
  $('choices').replaceChildren()
  for (const [wrongIndex, option] of mix([answer, ...wrong]).entries())
    button('choices', wrongIndex + 1 + ' · ' + option.name, () => {
      if (answered) return
      answered = true
      round++
      if (option === answer) {
        score++
        streak++
        if (streak > best) {
          best = streak
          try {
            localStorage.setItem(bestKey, String(best))
          } catch {}
        }
      } else streak = 0
      $('title').textContent =
        option === answer ? '猜對了！' : '答案是 ' + answer.name
      $('meta').textContent = '猜聲音　' + score + ' / ' + round
      $('hint').textContent = '連對 ' + streak + ' 題　✦　最佳 ' + best + ' 題'
      $('choices').replaceChildren()
      button('choices', '下一題 →', question, true)
    })
}
$('quiz').onclick = () => {
  quiz = !quiz
  document.body.classList.toggle('guess', quiz)
  $('quiz').textContent = quiz ? '退出猜題' : '猜聲音'
  $('choices').replaceChildren()
  if (quiz) {
    previous = { selected, playing }
    round = score = streak = 0
    question()
  } else {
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
  for (const cat of ['全部', '♥ 收藏', ...categories])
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
function drag(e) {
  const x = Math.max(-1, Math.min(1, (e.clientX / innerWidth) * 2 - 1)),
    y = 1 - e.clientY / innerHeight
  touch(x, y)
  main?.move(x, y)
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
canvas.onlostpointercapture = () => {
  touch(0, 0.5)
  main?.move(0, 0.5, false)
}
addEventListener('keydown', (e) => {
  if (dialog.open || e.target.matches('input')) return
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
