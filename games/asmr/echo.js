// Five first keys and four choices per subsequent key, with no repeated neighbours.
const patterns = 5 * 4 ** 6
export function readCode(value) {
  return /^[1-9]\d{0,4}$/.test(value) && Number(value) <= patterns
    ? Number(value)
    : 0
}
export function roomId(sound, code) {
  return sound + '-' + String(code).padStart(5, '0')
}
export function parseRoom(query, bank) {
  const match = /^#?(\d{2})[- ]?(\d{5})$/.exec(query.normalize('NFKC'))
  if (!match) return null
  const sound = bank[Number(match[1]) - 1]
  const code = readCode(String(Number(match[2])))
  if (!code || sound?.category !== '敲擊') return null
  return { sound, code }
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

export function setupEcho($, track, schedule) {
  const pads = $('pads'),
    action = $('echo'),
    hint = $('hint')
  const compose = $('compose'),
    invite = $('invite'),
    tools = $('echoTools')
  const params = new URLSearchParams(location.search)
  let code = readCode(params.get('echo')),
    sound,
    feedback,
    misses = 0
  function fresh() {
    const previous = code
    code = 1 + Math.floor(Math.random() * patterns)
    if (code === previous) code = (code % patterns) + 1
    misses = 0
  }
  function label() {
    clearTimeout(feedback)
    invite.textContent = '複製同題'
    $('room').textContent = '聲音庫搜尋 ' + roomId(sound, code)
    invite.title = '第 ' + code + ' 組 · 分享給觀眾一起挑戰'
  }
  invite.onclick = async () => {
    if (phase === 'compose') {
      sequence.pop()
      return showDraft()
    }
    const link = new URL(location.pathname, location.origin)
    link.searchParams.set('sound', sound)
    link.searchParams.set('echo', code)
    const current = code
    try {
      await navigator.clipboard.writeText(link.href)
      if (code !== current || phase === 'compose') return
      clearTimeout(feedback)
      invite.textContent = '已複製'
      feedback = setTimeout(label, 1800)
    } catch {
      window.prompt('複製同題挑戰連結', link.href)
    }
  }
  let timer,
    phase = 'idle',
    sequence = [],
    count = 0
  const busy = () => phase === 'demo' || phase === 'input'
  function reset() {
    clearTimeout(timer)
    sequence = []
    misses = 0
    phase = 'idle'
    compose.hidden = false
    compose.textContent = '出題'
    action.disabled = invite.disabled = false
    label()
    action.textContent = '跟敲挑戰'
    hint.textContent = '點亮水晶或按 1–5 自由敲擊'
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
    action.disabled = sequence.length !== 7
    invite.disabled = !sequence.length
    $('room').textContent = sequence.length + ' / 7'
    hint.textContent =
      sequence.length === 7 ? '按完成後可複製同題' : '敲七下，相鄰兩下要不同'
    if (sequence.length) hint.textContent += '　' + sequence.join(' ')
  }
  compose.onclick = () => {
    if (phase === 'compose') return reset()
    reset()
    phase = 'compose'
    compose.textContent = '取消'
    action.textContent = '完成'
    invite.textContent = '退一格'
    showDraft()
    schedule()
  }
  function press(n) {
    if (phase === 'compose') {
      if (sequence.length >= 7) return
      if (sequence.at(-1) === n) {
        hint.textContent = '換一顆水晶　' + sequence.join(' ')
        return
      }
      flash(n)
      sequence.push(n)
      return showDraft()
    }
    if (phase === 'demo') return
    flash(n)
    if (phase !== 'input') return schedule()
    if (sequence[count] !== n) {
      misses++
      phase = 'miss'
      action.textContent = '重試這組'
      hint.textContent =
        '第 ' + (count + 1) + ' 下敲錯了 · 答案 ' + sequence.join(' ')
    } else if (++count === sequence.length) {
      phase = count === 7 ? 'won' : 'next'
      compose.hidden = count !== 7
      action.textContent =
        count === 7 ? '再玩一局' : '挑戰 ' + (count + 1) + ' 下'
      hint.textContent =
        (count === 7 ? '★ 五關全過！失誤 ' + misses + ' 次' : '全對！') +
        '　' +
        sequence.join(' ')
    } else {
      hint.textContent =
        '換你敲　' +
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
      code = custom
      reset()
      phase = 'ready'
      schedule()
      action.textContent = '試玩題目'
      hint.textContent = '出題完成 · 複製同題或分享同題碼'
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
    count = 0
    track()
    schedule()
    action.textContent = '結束挑戰'
    hint.textContent = '記住亮起的順序'
    let i = 0
    function step() {
      if (i === sequence.length) {
        phase = 'input'
        hint.textContent = '換你敲　' + '○ '.repeat(i)
        return
      }
      flash(sequence[i++])
      hint.textContent = '記住順序　' + i + ' / ' + sequence.length
      timer = setTimeout(step, 700)
    }
    timer = setTimeout(step, 400)
  }
  for (let n = 1; n <= 5; n++) {
    const pad = document.createElement('button')
    pad.textContent = n
    pad.style.setProperty('--hue', 167 + 36 * n)
    pad.onclick = () => press(n)
    pads.append(pad)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && phase === 'demo') {
      clearTimeout(timer)
      phase = 'miss'
      action.textContent = '重播示範'
      hint.textContent = '示範已暫停 · 回來後可重播'
    }
  })
  return {
    press,
    busy: () => phase !== 'idle' && phase !== 'won',
    cancel,
    join(number) {
      code = number
      reset()
      action.textContent = '開始同題'
      hint.textContent = '跟著亮起的順序敲 1–5'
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
        action.textContent = '開始同題'
        hint.textContent = '跟著亮起的順序敲 1–5'
      }
      tools.hidden = pads.hidden = !enabled
    },
  }
}
