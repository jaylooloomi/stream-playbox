// Some embedded browsers expose media playback but no Web Audio graph.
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

export function mediaTrack(url, gain, report, trim = 1) {
  const player = new Audio(url)
  let stopped = false
  player.loop = true
  player.preservesPitch = false
  const track = {
    weight: () => gain * trim,
    update(total) {
      player.volume = Math.max(0, Math.min(1, total * gain * trim))
      player.muted = !player.volume || !gain || !total
    },
    setLevel(value) {
      gain = value
      refresh()
    },
    move(x, y) {
      player.playbackRate = 0.82 + 0.36 * y
    },
    knock(n) {
      this.move(0, n / 5)
      this.pop()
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
      player.pause()
      player.removeAttribute('src')
      player.load()
      refresh()
    },
  }
  active.add(track)
  refresh()
  player.play()?.catch(() => {
    if (!stopped) report()
  })
  return track
}
