// Some embedded browsers expose media playback but no Web Audio graph.
const taps = import.meta.glob('./taps/*.wav', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})
const active = new Set()
let master = 1,
  end = 0,
  timer
function refresh() {
  const remaining = end ? Math.max(0, end - Date.now()) : Infinity
  // Native elements bypass the mix compressor. Preserve their ratios while
  // reserving room for all active elements to peak at the same instant.
  let sum = 0
  for (const track of active) sum += track.weight()
  const total = (master * Math.min(1, remaining / 8000)) / Math.max(1, sum)
  for (const track of active) track.update(total)
  if (!remaining || !active.size || !end) {
    clearInterval(timer)
    timer = null
  } else if (!timer) timer = setInterval(refresh, 150)
}
export function mediaVolume(value) {
  master = value
  refresh()
}
export function mediaDeadline(value) {
  end = value
  refresh()
}

export function mediaTrack(url, gain, report, trim = 1, key = null, onReady) {
  const player = new Audio(url)
  let stopped = false
  const clips = key
    ? [0, 1, 2]
        .map((i) => taps['./taps/' + key + '-' + i + '.wav'])
        .filter(Boolean)
        .map((src) => {
          const clip = new Audio(src)
          clip.preservesPitch = false
          clip.preload = 'auto'
          return clip
        })
    : []
  let last = -1,
    restore,
    bed = 1
  const sounding = new Set()
  for (const clip of clips)
    clip.onended = () => {
      sounding.delete(clip)
      refresh()
    }
  function release(el) {
    el.pause()
    el.removeAttribute('src')
    el.load()
  }
  player.loop = true
  player.preservesPitch = false
  const track = {
    weight: () => gain * trim,
    update(total) {
      const level = Math.max(0, Math.min(1, total * gain * trim))
      player.volume = level * bed
      for (const clip of clips) {
        clip.volume = (level * 0.92) / Math.max(1, sounding.size)
        clip.muted = !level
      }
      player.muted = !player.volume || !gain || !total
    },
    setLevel(value) {
      gain = value
      refresh()
    },
    move(x, y) {
      player.playbackRate = 0.8 + 0.4 * y
    },
    knock(n) {
      if (stopped) return
      if (!clips.length) {
        this.move(0, n / 5)
        return this.pop()
      }
      last =
        (last +
          1 +
          Math.floor(
            Math.random() * (last < 0 ? clips.length : clips.length - 1),
          )) %
        clips.length
      const clip = clips[last]
      bed = 0.065
      clearTimeout(restore)
      function recover() {
        if (stopped) return
        if (!sounding.size) bed = Math.min(1, bed + 0.055)
        refresh()
        if (bed < 1) restore = setTimeout(recover, 30)
      }
      restore = setTimeout(recover, 1150)
      sounding.add(clip)
      refresh()
      clip.playbackRate = 0.69 + 0.1 * n + Math.random() * 0.023
      clip.currentTime = 0
      clip.play()?.catch(() => {
        if (stopped) return
        sounding.delete(clip)
        if (!sounding.size) bed = 1
        refresh()
        this.pop()
      })
    },
    strike() {},
    pop() {
      if (player.readyState >= 2) player.currentTime = 0
    },
    drop(x, y, down) {
      if (down && player.readyState >= 2) player.currentTime = 0
    },
    stop() {
      stopped = true
      active.delete(track)
      clearTimeout(restore)
      for (const clip of clips) {
        clip.onended = null
        release(clip)
      }
      sounding.clear()
      release(player)
      refresh()
    },
  }
  active.add(track)
  refresh()
  Promise.resolve(player.play()).then(
    () => {
      if (!stopped) onReady?.()
    },
    () => {
      if (!stopped) report()
    },
  )
  return track
}
