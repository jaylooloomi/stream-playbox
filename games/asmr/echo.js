export function setupEcho($, track, schedule) {
  const pads = $('pads'),
    action = $('echo'),
    hint = $('hint')
  let timer,
    phase = 'idle',
    sequence = [],
    count = 0
  const busy = () => phase === 'demo' || phase === 'input'
  function reset() {
    clearTimeout(timer)
    sequence = []
    phase = 'idle'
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
  function press(n) {
    if (phase === 'demo') return
    flash(n)
    if (phase !== 'input') return
    if (sequence[count] !== n) {
      phase = 'miss'
      action.textContent = '重試這組'
      hint.textContent =
        '第 ' + (count + 1) + ' 下敲錯了 · 答案 ' + sequence.join(' ')
    } else if (++count === sequence.length) {
      phase = count === 7 ? 'won' : 'next'
      action.textContent =
        count === 7 ? '再玩一局' : '挑戰 ' + (count + 1) + ' 下'
      hint.textContent =
        (count === 7 ? '★ 五關全過！' : '全對！') + '　' + sequence.join(' ')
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
    if (busy()) return reset()
    if (phase === 'won') sequence = []
    if (phase !== 'miss') {
      const length = Math.max(3, sequence.length + 1)
      while (sequence.length < length) {
        const n = 1 + Math.floor(Math.random() * 5)
        sequence.push(n === sequence.at(-1) ? (n % 5) + 1 : n)
      }
    }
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
    if (document.hidden && busy()) cancel()
  })
  return {
    press,
    busy,
    cancel,
    show(enabled) {
      if (enabled || !pads.hidden) {
        const label = hint.textContent
        reset()
        if (!enabled) hint.textContent = label
      }
      action.hidden = pads.hidden = !enabled
    },
  }
}
