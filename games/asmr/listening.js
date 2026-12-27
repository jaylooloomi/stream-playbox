import { deal } from './challenge'
import { sampleKey, start, volume } from './audio'

export function listeningReport(rows) {
  const header = [
    '題組',
    '題次',
    '聲音編號',
    '正解',
    '底音',
    '作答',
    '正確',
    '刺耳',
    '聽見接點',
    '想再聽',
    '播放秒數',
    '重播次數',
    '音量',
  ]
  const data = rows.map(
    (
      {
        seed,
        answer,
        choice,
        harsh = false,
        seam = false,
        again = false,
        elapsed,
        replays,
        level,
      },
      i,
    ) => [
      seed,
      i + 1,
      answer.id + 1,
      answer.name,
      sampleKey(answer),
      choice?.name || '不確定',
      Number(choice === answer),
      Number(harsh),
      Number(seam),
      Number(again),
      (elapsed / 1000).toFixed(1),
      replays,
      level,
    ],
  )
  return '\uFEFF' + [header, ...data].map((row) => row.join(',')).join('\r\n')
}

export function listeningSeed(value) {
  if (!/^(0|[1-9]\d{0,9})$/.test(value) || Number(value) > 4294967295)
    return null
  return Number(value)
}

export function listeningTest($, suspend, restore) {
  let deck,
    seed,
    rows = [],
    track,
    started,
    elapsed,
    replays,
    resume = false,
    clock
  const page = $('blindPage'),
    form = $('blindForm')
  function stop() {
    if (!track) return
    if (started !== null) elapsed += performance.now() - started
    else $('blindTime').textContent = Math.floor(elapsed / 1000) + ' 秒'
    clearInterval(clock)
    track.stop()
    track = null
    $('blindPlay').textContent = '重播'
  }
  function exit(resumeAllowed = true) {
    if (page.hidden) return
    stop()
    page.hidden = true
    if (resume && resumeAllowed) restore()
    resume = false
  }
  function drawTime() {
    $('blindTime').textContent =
      Math.floor((elapsed + performance.now() - started) / 1000) + ' 秒'
  }
  function listen() {
    if (track) return stop()
    started = null
    $('blindTime').textContent = '載入中…'
    $('blindProgress').textContent = '耳機盲測　' + (rows.length + 1) + ' / 5'

    track = start(
      deck[rows.length].answer,
      Number($('blindVol').value) / 100,
      true,
      1,
      0,
      seed,
      () => {
        if (elapsed > 0) replays++
        started = performance.now()
        $('blindNext').disabled = false
        drawTime()
        clock = setInterval(drawTime, 500)
      },
    )
    $('blindPlay').textContent = '暫停'
  }
  function question() {
    form.reset()
    elapsed = replays = 0
    $('blindNext').disabled = true
    $('blindOptions').replaceChildren()
    const options = deck[rows.length].options
    for (const [i, s] of [...options, null].entries()) {
      const label = document.createElement('label')
      const input = document.createElement('input')
      input.type = 'radio'
      input.name = 'guess'
      input.value = i
      input.required = true
      label.append(input, s ? s.name : '不確定')
      $('blindOptions').append(label)
    }
    $('blindNext').textContent = rows.length === 4 ? '查看結果' : '下一題'
    $('settings').scrollTop = 0
    listen()
    $('blindPlay').focus({ preventScroll: true })
  }
  function prepare(code) {
    seed = code ?? Math.floor(Math.random() * 4294967296)
    $('blindCode').textContent = '第 ' + seed + ' 組'
  }
  $('copyBlind').onclick = async () => {
    const url = new URL(location.pathname, location.origin)
    url.searchParams.set('listen', seed)
    const current = seed
    try {
      await navigator.clipboard.writeText(url.href)
      if (current === seed)
        $('blindCode').textContent = '已複製第 ' + seed + ' 組'
    } catch {
      window.prompt('複製盲測連結', url.href)
    }
  }
  function begin() {
    if (!form.hidden) return
    if (!$('blindResults').hidden) prepare()
    $('blindInvite').hidden = true
    deck = deal(seed)
    rows = []
    $('blindIntro').hidden = true
    $('blindResults').hidden = true
    form.hidden = false
    question()
  }
  $('blindPlay').onclick = listen
  $('blindVol').oninput = () => volume(Number($('blindVol').value) / 100)
  form.onsubmit = (e) => {
    e.preventDefault()
    if ($('blindNext').disabled) return
    stop()
    const { answer, options } = deck[rows.length]
    const choice = options[Number(form.elements.guess.value)]
    rows.push({
      seed,
      answer,
      choice,
      elapsed,
      replays,
      level: $('blindVol').value,
      harsh: $('harsh').checked,
      seam: $('seam').checked,
      again: $('again').checked,
    })
    if (rows.length < 5) return question()
    form.hidden = true
    $('blindInvite').hidden = false
    $('blindResults').hidden = false
    $('blindProgress').textContent =
      '辨認正確　' + rows.filter((r) => r.answer === r.choice).length + ' / 5'
    $('blindList').replaceChildren()
    for (const r of rows) {
      const item = document.createElement('li')
      item.textContent =
        r.answer.name +
        ' · ' +
        (r.choice === r.answer
          ? '答對'
          : '選了' + (r.choice?.name || '不確定')) +
        [r.harsh ? '刺耳' : '', r.seam ? '接點' : '', r.again ? '想再聽' : '']
          .filter(Boolean)
          .map((v) => ' · ' + v)
          .join('')
      $('blindList').append(item)
    }
    $('settings').scrollTop = 0
    $('saveBlind').focus({ preventScroll: true })
  }
  $('saveBlind').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([listeningReport(rows)], { type: 'text/csv;charset=utf-8' }),
    )
    a.download = 'asmr-' + seed + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }
  $('beginBlind').onclick = $('retryBlind').onclick = begin
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  return {
    exit,
    stop,
    enter(code) {
      if (!page.hidden) return
      prepare(code)
      $('blindInvite').hidden = false
      resume = suspend()
      page.hidden = false
      $('blindVol').value = $('vol').value
      $('blindProgress').textContent = '耳機盲測'
      $('blindIntro').hidden = false
      form.hidden = $('blindResults').hidden = true
    },
  }
}
