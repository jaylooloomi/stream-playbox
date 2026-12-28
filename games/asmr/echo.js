import { tr } from './lang'
// Five first keys and four choices per subsequent key, with no repeated neighbours.
const patterns = 5 * 4 ** 6
export function readCode(value) {
  return /^[1-9]\d{0,4}$/.test(value) && Number(value) <= patterns
    ? Number(value)
    : 0
}
// Each of the six gaps can carry one extra beat. Old rooms have no suffix.
export function roomId(sound, code, rests = 0) {
  return (
    sound +
    '-' +
    String(code).padStart(5, '0') +
    (rests ? '-' + String(rests).padStart(2, '0') : '')
  )
}
export function gapMs(rests, index) {
  return rests & (1 << index) ? 1400 : 700
}
// Timing is coaching only. Ignore reaction time before the first strike.
export function rhythmTip(times, rests) {
  if (!rests || !times || times.length < 2) return ''
  let worst = 0.25,
    tip = tr('節奏吻合')
  for (let i = 1; i < times.length; i++) {
    const expected = gapMs(rests, i - 1)
    const difference = (times[i] - times[i - 1] - expected) / expected
    if (Math.abs(difference) > worst) {
      worst = Math.abs(difference)
      tip = 
        difference < 0 ? tr`第${i + 1}下稍等一下` : tr`第${i + 1}下早一點敲`
    }
  }
  return tip
}
export function parseRoom(query, bank) {
  const match = /^#?(\d{2})[- ]?(\d{5})(?:[- ]?(\d{2}))?$/.exec(
    query.normalize('NFKC'),
  )
  if (!match) return null
  const sound = bank[Number(match[1]) - 1]
  const code = readCode(String(Number(match[2])))
  if (!code || sound?.category !== '敲擊') return null
  if (!match[3]) return { sound, code }
  const rests = Number(match[3])
  return rests > 0 && rests < 64 ? { sound, code, rests } : null
}
export function echoKeys(code) {
  // A permutation keeps consecutive room numbers from sharing most of a pattern.
  let index = ((code - 1) * 7919 + 4231) % patterns
  const keys = [1 + (index % 5)]
  index = Math.floor(index / 5)
  while (keys.length < 7) {
    const digit = 1 + (index % 4)
    keys.push(digit >= keys.at(-1) ? digit + 1 : digit)
    index = Math.floor(index / 4)
  }
  return keys
}

// Rank a custom pattern in the same five-by-four ordering as echoKeys.
export function patternCode(keys) {
  if (
    keys.length !== 7 ||
    keys.some(
      (n, i) => !Number.isInteger(n) || n < 1 || n > 5 || n === keys[i - 1],
    )
  )
    return 0
  let rank = keys[0] - 1
  for (let i = 1; i < 7; i++) {
    const digit = keys[i] - 1 - Number(keys[i] > keys[i - 1])
    rank += 5 * 4 ** (i - 1) * digit
  }
  // 16399 reverses the 7919 shuffle modulo the 20480 valid sequences.
  return 1 + (((rank + patterns - 4231) * 16399) % patterns)
}

export function readEchoDraft(value) {
  const match = /^([1-5]{1,7}):(0|[1-9][0-9]?)$/.exec(value)
  if (!match) return null
  const keys = Array.from(match[1], Number)
  if (keys.some((n, i) => n === keys[i - 1])) return null
  const gaps = Number(match[2])
  // An incomplete sequence can already have a rest after its last key.
  if (gaps >= 2 ** Math.min(6, keys.length)) return null
  return { keys, gaps }
}

export function setupEcho($, track, schedule, onWin) {
  const pads = $('pads'),
    action = $('echo'),
    hint = $('hint')
  const compose = $('compose'),
    invite = $('invite'),
    tools = $('echoTools')
  const params = new URLSearchParams(location.search)
  const rest = $('rest')
  let rests = /^(?:[1-9]|[1-5][0-9]|6[0-3])$/.test(params.get('rests'))
    ? Number(params.get('rests'))
    : 0
  let draftRests = 0
  let code = readCode(params.get('echo')),
    sound,
    feedback,
    misses = 0
  // One tab-local draft per percussion sound, separate from shared rooms.
  const drafts = new Map()
  function savedDraft() {
    if (!sound) return null
    if (!drafts.has(sound)) {
      let value
      try {
        value = sessionStorage.getItem('asmr.echo.v1.' + sound)
      } catch {}
      drafts.set(sound, value)
    }
    return readEchoDraft(drafts.get(sound))
  }
  function saveDraft(clear = false) {
    const key = 'asmr.echo.v1.' + sound
    const value =
      clear || !sequence.length ? null : sequence.join('') + ':' + draftRests
    drafts.set(sound, value)
    try {
      if (value) sessionStorage.setItem(key, value)
      else sessionStorage.removeItem(key)
    } catch {}
  }
  function composeLabel() {
    return savedDraft() ? tr('續編') : tr('出題')
  }
  function fresh() {
    rests = 0
    const previous = code
    code = 1 + Math.floor(Math.random() * patterns)
    if (code === previous) code = (code % patterns) + 1
    misses = 0
  }
  function label() {
    clearTimeout(feedback)
    invite.textContent = tr('複製同題')
    $('room').textContent =
      rests
        ? tr`同題碼 ${roomId(sound, code, rests)}`
        : tr`聲音庫搜尋 ${roomId(sound, code, rests)}`
    invite.title = tr`第 ${code} 組 · 分享給觀眾一起挑戰`
  }
  invite.onclick = async () => {
    if (phase === 'preview') return
    if (phase === 'compose') {
      sequence.pop()
      draftRests &= (1 << Math.max(0, sequence.length - 1)) - 1
      return showDraft()
    }
    const link = new URL(location.pathname, location.origin)
    link.searchParams.set('sound', sound)
    link.searchParams.set('echo', code)
    if (rests) link.searchParams.set('rests', rests)
    const current = code
    try {
      await navigator.clipboard.writeText(link.href)
      if (code !== current || phase === 'compose') return
      clearTimeout(feedback)
      invite.textContent = tr('已複製')
      feedback = setTimeout(label, 1800)
    } catch {
      window.prompt(tr('複製同題挑戰連結'), link.href)
    }
  }
  let timer,
    times = [],
    phase = 'idle',
    sequence = [],
    count = 0
  const busy = () => phase === 'demo' || phase === 'input'
  function reset() {
    clearTimeout(timer)
    sequence = []
    misses = 0
    phase = 'idle'
    compose.disabled = false
    rest.hidden = true
    $('room').hidden = false
    draftRests = 0
    compose.hidden = false
    compose.textContent = composeLabel()
    action.disabled = invite.disabled = false
    label()
    action.textContent = tr('跟敲挑戰')
    hint.textContent = tr('點亮水晶或按 1–5 自由敲擊')
    for (const pad of pads.children) pad.classList.remove('lit')
    schedule()
  }
  function cancel() {
    if (!pads.hidden) reset()
  }
  function flash(n) {
    const pad = pads.children[n - 1]
    clearTimeout(pad.fade)
    pad.classList.add('lit')
    pad.fade = setTimeout(() => pad.classList.remove('lit'), 340)
    track().knock(n)
  }
  function showDraft() {
    saveDraft()
    action.disabled = sequence.length !== 7
    invite.disabled = !sequence.length
    rest.disabled = !sequence.length
    const waiting =
      sequence.length < 7 &&
      !rest.disabled &&
      Boolean(draftRests & (1 << (sequence.length - 1)))
    rest.setAttribute('aria-pressed', String(waiting))
    rest.textContent =
      sequence.length === 7
        ? tr('試聽七下')
        : waiting
          ? tr('取消停頓')
          : tr('加停頓')
    rest.title =
      sequence.length === 7
        ? tr('播放整題，保留編輯內容')
        : tr('下一下多等一拍')
    const pattern = sequence
      .map((n, i) => (i && draftRests & (1 << (i - 1)) ? ' ─ ' : ' ') + n)
      .join('')
    hint.textContent = !sequence.length
      ? tr('敲七下，相鄰兩下要不同')
      : sequence.length + ' / 7　' + pattern + (waiting ? ' ─' : '')
  }
  function endPreview() {
    clearTimeout(timer)
    phase = 'compose'
    compose.disabled = false
    for (const pad of pads.children) pad.classList.remove('lit')
    showDraft()
  }
  rest.onclick = () => {
    if (phase === 'preview') return endPreview()
    if (rest.disabled || phase !== 'compose') return
    if (sequence.length === 7) {
      phase = 'preview'
      compose.disabled = action.disabled = invite.disabled = true
      rest.textContent = tr('停止試聽')
      rest.title = tr('停止試聽並返回編輯')
      hint.textContent = tr('試聽整題')
      track()
      playSequence(draftRests)
      return
    }
    draftRests ^= 1 << (sequence.length - 1)
    showDraft()
  }
  compose.onclick = () => {
    if (phase === 'next') {
      // Replay this prefix without recording a miss or advancing.
      phase = 'miss'
      action.click()
      return
    }
    if (phase === 'compose') {
      saveDraft(true)
      return reset()
    }
    const draft = savedDraft()
    reset()
    if (draft) {
      sequence = draft.keys
      draftRests = draft.gaps
    }
    phase = 'compose'
    rest.hidden = false
    $('room').hidden = true
    compose.textContent = tr('捨棄')
    action.textContent = tr('完成')
    invite.textContent = tr('退一格')
    showDraft()
    schedule()
  }
  function press(n, time = performance.now()) {
    if (phase === 'compose') {
      if (sequence.length >= 7) return
      if (sequence.at(-1) === n) {
        hint.textContent = tr('換一顆水晶') + '　' + sequence.join(' ')
        return
      }
      flash(n)
      sequence.push(n)
      return showDraft()
    }
    if (phase === 'demo' || phase === 'preview') return
    flash(n)
    if (phase !== 'input') return schedule()
    times?.push(time)
    if (sequence[count] !== n) {
      misses++
      phase = 'miss'
      action.textContent = tr('重試這組')
      hint.textContent =
        tr`第 ${count + 1} 下敲錯了 · 答案 ${sequence.join(' ')}`
    } else if (++count === sequence.length) {
      phase = count === 7 ? 'won' : 'next'
      if (count === 7) onWin?.()
      const tip = rhythmTip(times, rests)
      compose.hidden = count !== 7 && !tip
      compose.textContent = count === 7 ? composeLabel() : tr('再練')
      action.textContent =
        count === 7 ? tr('再玩一局') : tr`挑戰 ${count + 1} 下`
      hint.textContent =
        (count === 7 ? tr`★ 五關全過！失誤 ${misses} 次` : tr('全對！')) +
        '　' +
        (tip || sequence.join(' '))
    } else {
      hint.textContent =
        tr('換你敲') +
        '　' +
        sequence.slice(0, count).join(' ') +
        '　' +
        '○ '.repeat(sequence.length - count)
    }
    schedule()
  }
  action.onclick = () => {
    if (phase === 'compose') {
      const custom = patternCode(sequence)
      if (!custom) return
      rests = draftRests
      saveDraft(true)
      code = custom
      reset()
      phase = 'ready'
      schedule()
      action.textContent = tr('試玩題目')
      hint.textContent = tr('出題完成 · 複製同題或分享同題碼')
      return
    }
    if (busy()) return reset()
    if (phase === 'won') {
      fresh()
      label()
      sequence = []
    }
    if (phase !== 'miss')
      sequence = echoKeys(code).slice(0, Math.max(3, sequence.length + 1))
    compose.hidden = true
    phase = 'demo'
    times = []
    count = 0
    track()
    schedule()
    action.textContent = tr('結束挑戰')
    hint.textContent = tr('記住亮起的順序')
    playSequence(rests)
  }
  function playSequence(gaps) {
    const preview = phase === 'preview'
    let i = 0
    function step() {
      if (i === sequence.length) {
        if (preview) return endPreview()
        phase = 'input'
        hint.textContent = tr('換你敲') + '　' + '○ '.repeat(i)
        return
      }
      flash(sequence[i++])
      hint.textContent =
        (preview ? tr('試聽整題') : tr('記住順序')) +
        '　' +
        i + ' / ' + sequence.length
      timer = setTimeout(step, i < sequence.length ? gapMs(gaps, i - 1) : 700)
    }
    timer = setTimeout(step, 400)
  }
  for (let n = 1; n <= 5; n++) {
    const pad = document.createElement('button')
    pad.textContent = n
    pad.style.setProperty('--hue', 167 + 36 * n)
    pad.onclick = (event) => press(n, event.timeStamp)
    pads.append(pad)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && phase === 'preview') endPreview()
    if (document.hidden && phase === 'input') times = null
    if (document.hidden && phase === 'demo') {
      clearTimeout(timer)
      phase = 'miss'
      action.textContent = tr('重播示範')
      hint.textContent = tr('示範已暫停 · 回來後可重播')
    }
  })
  return {
    press,
    busy: () => phase !== 'idle' && phase !== 'won',
    cancel,
    join(number, gaps = 0) {
      rests = gaps
      code = number
      reset()
      action.textContent = tr('開始同題')
      hint.textContent = tr('跟著亮起的順序敲 1–5')
    },
    show(number) {
      const enabled = Boolean(number)
      if (number !== sound) {
        if (
          sound !== undefined ||
          !code ||
          Number(params.get('sound')) !== number
        )
          fresh()
        sound = number
      }
      misses = 0
      if (enabled || !pads.hidden) {
        const label = hint.textContent
        reset()
        if (!enabled) hint.textContent = label
      }
      if (enabled && code === readCode(params.get('echo'))) {
        action.textContent = tr('開始同題')
        hint.textContent = tr('跟著亮起的順序敲 1–5')
      }
      tools.hidden = pads.hidden = !enabled
    },
  }
}
