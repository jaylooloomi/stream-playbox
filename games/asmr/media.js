// Some embedded browsers expose media playback but no Web Audio graph.
import { carvingStrength } from './attacks'
import { bellWav, chimeRate } from './ring'
let bellUrl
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

export function mediaTrack(
  url,
  gain,
  report,
  trim = 1,
  key = null,
  onReady,
  foreground = true,
) {
  const player = new Audio(url)
  let stopped = false
  const groups = new Map()
  const clips = []
  const names =
    key === 'slime'
      ? ['slime-press', 'slime-stretch', 'slime-release']
      : key === 'click'
        ? ['click', 'wheel']
        : key
          ? [key]
          : []
  let restore,
    bed = 1,
    lastStrike = -Infinity
  const sounding = new Map()
  const bells = [],
    ringing = new Set()
  let nextBell = 0,
    loudness = 0
  function prepareClips() {
    if (clips.length || stopped) return
    for (const name of names) {
      const variants = []
      for (let i = 0; taps['./taps/' + name + '-' + i + '.wav']; i++) {
        const clip = new Audio(taps['./taps/' + name + '-' + i + '.wav'])
        clip.preservesPitch = false
        clip.preload = 'auto'
        variants.push(clip)
        clips.push(clip)
      }
      groups.set(name, { variants, last: -1 })
    }
    for (const clip of clips)
      clip.onended = () => {
        sounding.delete(clip)
        refresh()
      }
  }
  if (foreground) prepareClips()
  function release(el) {
    el.pause()
    el.removeAttribute('src')
    el.load()
  }
  function playClip(name, rate, hold, strength = 1) {
    const bank = groups.get(name)
    if (!bank?.variants.length) return false
    const { variants, last } = bank
    bank.last =
      (last +
        1 +
        Math.floor(
          Math.random() * (last < 0 ? variants.length : variants.length - 1),
        )) %
      variants.length
    const clip = variants[bank.last]
    bed = 0.065
    clearTimeout(restore)
    function recover() {
      if (stopped) return
      if (!sounding.size) bed = Math.min(1, bed + 0.055)
      refresh()
      if (bed < 1) restore = setTimeout(recover, 30)
    }
    restore = setTimeout(recover, hold)
    sounding.set(clip, strength)
    refresh()
    clip.playbackRate = rate
    clip.currentTime = 0
    clip.play()?.catch(() => {
      if (stopped) return
      sounding.delete(clip)
      if (!sounding.size) bed = 1
      refresh()
    })
    return true
  }
  player.loop = true
  player.preservesPitch = false
  const track = {
    setMain(value) {
      if (value) prepareClips()
      else player.playbackRate = 1
      refresh()
    },
    weight: () => gain * trim,
    update(total) {
      const level = Math.max(0, Math.min(1, total * gain * trim))
      player.volume = level * bed
      loudness = gain ? Math.min(1, total) : 0
      for (const bell of bells) bell.volume = loudness
      for (const clip of clips) {
        clip.volume =
          (level * 0.92 * (sounding.get(clip) || 1)) /
          Math.max(1, sounding.size)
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
      const name = key === 'click' && n === 3 ? 'wheel' : key
      if (!playClip(name, 0.69 + 0.1 * n + Math.random() * 0.023, 1150)) {
        this.move(0, n / 5)
        this.pop()
      }
    },
    chime(step, x, order = 0) {
      // Rotate a few players so quick notes can overlap.
      const later = setTimeout(() => {
        ringing.delete(later)
        if (!loudness) return
        bellUrl ??= URL.createObjectURL(
          new Blob([bellWav()], { type: 'audio/wav' }),
        )
        const slot = nextBell++ % 4
        const bell = (bells[slot] ??= new Audio(bellUrl))
        bell.preservesPitch = false
        bell.volume = loudness
        bell.playbackRate = chimeRate(step)
        bell.currentTime = 0
        bell.play()?.catch(() => {})
      }, order * 55)
      ringing.add(later)
    },
    pressPad(id, x, y) {
      this.strike(x, y, undefined, undefined, undefined, id)
    },
    strike(x, y, amount, brushSpeed, phase, padId) {
      if (stopped || !clips.length) return
      const now = performance.now()
      if (phase === 'cut' || phase === 'scrape') {
        if (phase === 'scrape' && now - lastStrike < 63) return
        lastStrike = now
        playClip(key, 0.94 + Math.random() * 0.12, 380, carvingStrength(amount))
        return
      }
      if (
        padId === undefined &&
        (!phase || phase === 'stretch') &&
        now - lastStrike < 108
      )
        return
      if (phase !== 'release') lastStrike = now
      const name = phase ? 'slime-' + phase : key
      const rate = phase
        ? 0.91 + Math.random() * 0.08 + amount * 0.016
        : 0.94 + Math.random() * 0.12
      playClip(name, rate, 120)
    },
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
      for (const later of ringing) clearTimeout(later)
      ringing.clear()
      for (const bell of bells) release(bell)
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
