import { chimeRate } from './ring'
import { tr } from './lang'
import { localeTag } from '../../src/i18n/tr.ts'
import {
  carving,
  carvingVariants,
  carvingStrength,
  pawAttacks,
  gelVariants,
  tapVariants,
} from './attacks'
import levels from './levels.json'

// Preserve impact transients and headroom by attenuating only louder beds.
export function bedTrim(key) {
  return 10 ** (Math.min(0, -25.5 - (levels[key] || -25.5)) / 20)
}
import { mediaVolume, mediaDeadline, mediaTrack } from './media'
const files = import.meta.glob('./*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
})
const beds = [
  'purr fur fur lick eat catdrink breath brush eat eat fur fur slime fur slime leaves wood',
  'rain rain wave stream fire leaves crickets cafe fan fan rain',
  'breath breath breath breath breath breath breath breath',
  'mouth mouth mouth breath breath soda catdrink',
  'fur wood leaves brush massage soap brush',
  'massage brush massage massage massage massage massage',
  'brush scissors soap fan brush spray massage click',
  'glass wood click metal glass wood wood wood',
  'fur brush brush wood brush fur fur soap',
  'paper paper pop tape page page paper foil',
  'eat ice ice slime slime eat mouth soda',
  'slime sand sand pop sand soap soap slime',
  'water water bottle water water spray wave soap',
  'scissors brush brush click metal wave breath breath cafe brush',
  'leaves fan fur pop click brush breath wood',
  'keys click pencil pencil brush brush wood sand knife paper',
].map((s) => s.split(' '))
const lines = [
  '靠近一點，聽見了嗎？',
  '慢慢呼吸，放鬆肩膀。',
  '',
  '左邊，然後，右邊。',
  '輕輕的，輕輕的。',
  '今天的你，已經很棒了。',
  '月亮升起，小貓乘著雲朵，回到星星的家。',
  '五，四，三，二，一。',
]
const extraIds = [
  1, 10, 8, 9, 14, 15, 16, 18, 26, 36, 39, 42, 43, 44, 45, 46, 47, 50, 51, 53,
  55, 60, 61, 63, 64, 67, 69, 70, 71, 72, 73, 76, 77, 78, 80, 82, 86, 87, 89,
  91, 92, 93, 94, 95, 99, 100, 101, 104, 105, 108, 109, 111, 112, 113, 114, 116,
  118, 122, 123, 127, 128, 130, 134, 136, 137, 138,
]
const foley = {
  捏肉球: 'paw-pad',
  雨天房間: 'indoor-rain',
  手掌遠近: 'palm-air',
  手工製作: 'craft-snips',
  梳頭髮: 'hair-comb',
  羽毛輕掃: 'feather',
  擠海綿: 'sponge',
  畫畫上色: 'watercolor',
}
const detailSamples = {
  洗頭起泡: 'shampoo',
  揉泡沫: 'foam-knead',
  肩頸按摩: 'shoulders',
  手掌摩擦: 'hand-rub',
  寵物梳毛: 'pet-brush',
  咖啡廳店員: 'barista',
}
const distinctSamples = {
  摸頭: 'head-pats',
  摸耳朵: 'ear-strokes',
  絨毛: 'plush',
  撫摸鏡頭: 'lens-cloth',
  熟睡呼吸: 'cat-sleep',
  慢速律動: 'slow-pulse',
  啵啵聲: 'lip-pops',
  口腔氣泡: 'mouth-bubbles',
  左右掏耳: 'ear-pick',
  耳鼻喉檢查: 'ear-exam',
  噴水: 'fountain',
  腦神經檢查: 'reflex',
  拔除負能量: 'pluck-air',
}
export const sampleKey = (s) => distinctSamples[s.name] || secondSampleKey(s)
export function secondSampleKey(s) {
  return detailSamples[s.name] || originalSampleKey(s)
}
export function originalSampleKey(s) {
  if (foley[s.name]) return foley[s.name]
  const extra = 'fx' + extraIds.indexOf(s.id)
  return files['./' + extra + '.mp3'] ? extra : beds[s.group][s.j]
}
let ctx,
  master,
  analyser,
  sleepBus,
  sleepEnd = 0
const recordings = new Map()
let narration,
  masterLevel = 1,
  fadeTimer
export function recordingSeconds(s) {
  return recordings.get(s.id)?.duration || 0
}
export function removeRecording(s) {
  recordings.delete(s.id)
}
export async function importRecording(s, file) {
  if (s.model !== 'v' || file.size > 8 * 1024 * 1024)
    throw Error(tr('請選擇 8 MB 以內的錄音'))
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext
  if (!Offline || !(window.AudioContext || window.webkitAudioContext))
    throw Error(tr('此瀏覽器不支援錄音混音'))
  const decoder = new Offline(2, 1, 24000)
  const buffer = await decoder
    .decodeAudioData(await file.arrayBuffer())
    .catch(() => null)
  if (!buffer) throw Error(tr('讀取失敗，請試用 WAV 或 MP3'))
  if (
    buffer.duration > 30 ||
    buffer.duration < 0.2 ||
    buffer.numberOfChannels > 2
  )
    throw Error(tr('請使用 0.2–30 秒的單聲道或立體聲錄音'))
  let peak = 0
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < data.length; i++)
      peak = Math.max(peak, Math.abs(data[i]))
  }
  if (!Number.isFinite(peak) || peak < 0.0001) throw Error(tr('錄音沒有可用的聲音'))
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < data.length; i++)
      data[i] *=
        Math.min(1, 0.65 / peak) *
        Math.min(1, i / 240, (data.length - 1 - i) / 480)
  }
  recordings.set(s.id, buffer)
}
function stopNarration() {
  if (!narration) return
  narration = null
  window.speechSynthesis?.cancel()
}
export function setSleepEnd(end) {
  clearTimeout(fadeTimer)
  if (end)
    fadeTimer = setTimeout(stopNarration, Math.max(0, end - Date.now() - 8000))
  sleepEnd = end
  mediaDeadline(end)
  if (!sleepBus) return
  const gain = sleepBus.gain,
    now = ctx.currentTime
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(1, now)
  if (end) {
    const remaining = Math.max(0, (end - Date.now()) / 1000)
    gain.setValueAtTime(1, now + Math.max(0, remaining - 8))
    gain.linearRampToValueAtTime(0, now + remaining)
  }
}
const spectrum = new Uint8Array(128)
export function energy() {
  if (!analyser) return 0
  analyser.getByteTimeDomainData(spectrum)
  let sum = 0
  for (const value of spectrum) sum += (value - 128) ** 2
  return Math.min(1, Math.sqrt(sum / 128) * 0.1)
}
const cache = new Map()
export function volume(value) {
  if (value < masterLevel) stopNarration()
  masterLevel = value
  mediaVolume(value)
  if (master) master.gain.setTargetAtTime(value, ctx.currentTime, 0.04)
}
function getSample(key) {
  const url = files['./' + key + '.mp3']
  if (!url) return Promise.resolve(null)
  if (cache.size >= 12 && !cache.has(key))
    cache.delete(cache.keys().next().value)
  if (!cache.has(key)) {
    const abort = new AbortController()
    const deadline = setTimeout(() => abort.abort(), 12000)
    const request = fetch(url, { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error('Sample unavailable')
        return r.arrayBuffer()
      })
      .then((b) => ctx.decodeAudioData(b))
      .catch(() => {
        if (cache.get(key) === request) cache.delete(key)
        return null
      })
      .finally(() => clearTimeout(deadline))
    cache.set(key, request)
  }
  return cache.get(key)
}
// Damped resonators for hard surfaces, swept resonances for liquids,
// filtered noise grains for brushing and irregular fracture bursts.
// Reproduce the same noise grains across replays without touching sandbox randomness.
function challengeRandom(seed, id) {
  let state = (seed ^ Math.imul(id + 1, 0x9e3779b1)) >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function render(s, rate = 24000, seed) {
  const random = seed === undefined ? Math.random : challengeRandom(seed, s.id)
  const { hz, model: m, tail } = s,
    long = 'prhfi'.includes(m)
  const a = new Float32Array(rate * (long ? 6 : 4))
  let low = 0,
    fast = 0,
    phase = 0,
    peak = 0,
    sum = 0,
    crack = 0
  for (
    let start = 0;
    start < a.length;
    start += Math.ceil((rate * (0.73 + random() * 0.5)) / s.rate)
  ) {
    const f = hz * (0.89 + random() * 0.22),
      duration = long ? 6 : tail * 0.001 * (0.86 + random() * 0.3)
    for (let i = 0; i < duration * rate && start + i < a.length; i++) {
      const t = i / rate,
        u = t / duration,
        n = random() * 2 - 1
      low += Math.min(0.92, f * 0.00024) * (n - low)
      fast += Math.min(0.98, f * 0.0008) * (n - fast)
      const noise = fast - low,
        angle = 6.283185 * f * t
      let v = noise * Math.sin(Math.PI * u)
      if (m === 't' || m === 'm')
        v =
          Math.exp(-6 * u) *
          (0.56 * Math.sin(angle) +
            0.28 * Math.sin(angle * 2.71) +
            0.15 * Math.sin(angle * 4.18) +
            n * Math.exp(-65 * u))
      if (m === 'w')
        v = Math.exp(-5 * u) * Math.sin(angle * (0.64 + 0.83 * u)) + 0.16 * v
      if (m === 'c' || m === 'f') {
        crack = random() < (long ? 0.0008 : 0.014) ? 1 : crack * 0.985
        v = (noise * crack + 0.055 * low) * Math.sin(Math.PI * u)
      }
      if (m === 'p') {
        phase += ((6.283185 * hz) / rate) * (1 + 0.035 * Math.sin(3 * t))
        v =
          (0.5 + 0.32 * Math.sin(3.14 * t)) *
          (0.27 * Math.sin(phase * 3) + 0.22 * Math.sin(phase * 4) + low) *
          (1 + 0.45 * Math.sin(phase))
      }
      if (m === 'h' || m === 'r')
        v =
          low * (0.62 + 0.26 * Math.sin(2.094 * t) + 0.09 * Math.sin(6.28 * t))
      if (m === 'i')
        v =
          Math.sin(angle + 0.6 * Math.sin(t * 160)) *
          (0.5 + 0.5 * Math.sin(60 * t)) ** 4 *
          (0.5 + 0.5 * Math.sin(9 * t)) ** 3
      a[start + i] += v
    }
    if (long) break
  }
  for (const x of a) {
    sum += x * x
    peak = Math.max(peak, Math.abs(x))
  }
  const scale = Math.min(0.85 / peak, 0.081 / Math.sqrt(sum / a.length))
  for (let i = 0; i < a.length; i++)
    a[i] *= scale * Math.min(1, i / 240, (a.length - i) / 240)
  return a
}
// Preserve low-level detail exactly. Above the knee, approach the ceiling
// smoothly even if simultaneous interactions outrun compressor attack.
export function outputCurve() {
  return Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1
    const excess = Math.abs(x) - 0.58
    return excess <= 0
      ? x
      : Math.sign(x) * (0.58 + 0.31 * Math.tanh(excess / 0.31))
  })
}
export function resumeAudio() {
  if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return
  ctx
    .resume()
    .catch(() => window.dispatchEvent(new Event('asmr-playback-error')))
}
export function prepareSound(sound) {
  if (ctx && sound) void getSample(sampleKey(sound))
}
// Equal-power fades keep uncorrelated ambience from dipping at the midpoint.
export const fadeIn = Float32Array.from({ length: 65 }, (_, i) =>
  Math.sin((i * Math.PI) / 128),
)
const fadeOut = fadeIn.slice().reverse()
// A decoded buffer can be shared by the main sound, previews and pinned layers.
const loopBounds = new WeakMap()
// Skip recorded lead-ins and fades on sustained backgrounds only. Percussive
// clips retain the complete timeline used by the interactive attack markers.
const loopTrims = {
  purr: [0.72, 0],
  stream: [0.08, 0.56],
  leaves: [0.16, 0.64],
  fan: [0.56, 0.24],
  water: [0.28, 1.4],
  bottle: [0.48, 1.24],
  fx53: [0.72, 0.24], // barber clippers
  fx62: [0.15, 0.2], // fountain pen
}
export function blendLoop(buffer, key) {
  if (loopBounds.has(buffer)) return loopBounds.get(buffer)
  const [intro, outro] = loopTrims[key] || [0, 0]
  const trim = buffer.length > (intro + outro + 1) * buffer.sampleRate
  const headStart = trim ? Math.round(intro * buffer.sampleRate) : 0
  const end = buffer.length - (trim ? Math.round(outro * buffer.sampleRate) : 0)
  const n = Math.min(
    Math.floor(buffer.sampleRate * 0.16),
    Math.floor((end - headStart) / 2),
  )
  if (n < 2) return { start: 0, end }
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
    buffer.getChannelData(i),
  )
  // Estimate one correlation across both channels. Matching waveforms need
  // less gain than independent ambience. Never boost anti-phase material.
  let head = 0,
    tail = 0,
    cross = 0
  for (const data of channels) {
    for (let i = 0; i < n; i++) {
      const a = data[end - n + i],
        b = data[headStart + i]
      head += b * b
      tail += a * a
      cross += a * b
    }
  }
  const similarity = Math.max(
    0,
    Math.min(1, cross / Math.sqrt(head * tail) || 0),
  )
  // Preserve transients: only compensate a dip relative to adjacent windows.
  // Never make an already prominent seam louder than a linear crossfade.
  let before = 0,
    after = 0,
    middle = 0
  const width = Math.floor(n / 2)
  if (end - headStart >= 3 * n) {
    for (const data of channels) {
      for (let j = 0; j < width; j++) {
        const i = Math.floor(n / 4) + j
        const t = i / (n - 1)
        before += data[end - n - width + j] ** 2
        after += data[headStart + n + j] ** 2
        middle += ((1 - t) * data[end - n + i] + t * data[headStart + i]) ** 2
      }
    }
  }
  const ceiling = middle
    ? Math.max(1, Math.sqrt(Math.sqrt(before * after) / middle))
    : 1
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const gain = Math.min(
      ceiling,
      1 / Math.sqrt(1 - 2 * (1 - similarity) * t * (1 - t)),
    )
    for (const data of channels)
      data[end - n + i] =
        ((1 - t) * data[end - n + i] + t * data[headStart + i]) * gain
  }
  const bounds = { start: headStart + n, end }
  loopBounds.set(buffer, bounds)
  return bounds
}

export function start(
  s,
  level,
  main,
  gain = main ? 1 : 0.55,
  fadeSeconds = 0,
  challengeSeed,
  onReady,
) {
  if (!ctx) {
    const Context = window.AudioContext || window.webkitAudioContext
    if (Context) {
      try {
        ctx = new Context()
      } catch {}
    }
    if (!ctx) {
      mediaVolume(level)
      return mediaTrack(
        files['./' + sampleKey(s) + '.mp3'],
        gain,
        () => window.dispatchEvent(new Event('asmr-playback-error')),
        bedTrim(sampleKey(s)),
        carving[sampleKey(s)] ||
          ['敲擊', '吃播'].includes(s.category) ||
          ['機械鍵盤', '滑鼠點擊', '捏肉球', '史萊姆'].includes(s.name)
          ? sampleKey(s)
          : null,
        onReady,
        main,
      )
    }
    master = ctx.createGain()
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -12
    const ceiling = ctx.createWaveShaper()
    ceiling.curve = outputCurve()
    analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    sleepBus = ctx.createGain()
    master
      .connect(limit)
      .connect(ceiling)
      .connect(sleepBus)
      .connect(analyser)
      .connect(ctx.destination)
    setSleepEnd(sleepEnd)
  }
  resumeAudio()
  volume(level)
  const bed = ctx.createGain()
  const bus = ctx.createGain(),
    pan = ctx.createStereoPanner(),
    sources = []
  bus.gain.value = 0
  const transition = ctx.createGain()
  bus.connect(pan).connect(transition).connect(master)
  bed.connect(bus)
  let dead = false,
    grainTime = -1
  const controlled = challengeSeed !== undefined
  let fixedRate = controlled ? 1 : undefined
  function loop(buffer, gain, offset, bounds) {
    const src = ctx.createBufferSource(),
      g = ctx.createGain()
    src.buffer = buffer
    src.loop = true
    if (bounds) {
      src.loopStart = bounds.start / buffer.sampleRate
      src.loopEnd = bounds.end / buffer.sampleRate
    }
    src.playbackRate.value = fixedRate || 0.96 + Math.random() * 0.08
    g.gain.value = 0
    g.gain.setTargetAtTime(gain, ctx.currentTime, 0.075)
    src.connect(g).connect(bed)
    src.start(0, offset)
    sources.push(src)
  }
  const samples = render(s, 24000, challengeSeed),
    buf = ctx.createBuffer(1, samples.length, 24000)
  buf.copyToChannel(samples, 0)
  if (!controlled) loop(buf, 0.54, 0)
  if (fadeSeconds)
    transition.gain.setValueCurveAtTime(fadeIn, ctx.currentTime, fadeSeconds)
  const key = sampleKey(s)
  let retrySample,
    pawSample,
    taps = [],
    tapBuffer,
    lastTap = -1,
    lastPad = -1
  let contactClips
  const lastContact = {}
  let dragTime = -1
  let wheelBuffer,
    wheelTaps = [],
    lastWheelTap = -1
  if (!controlled && s.name === '滑鼠點擊') {
    getSample('wheel').then((buffer) => {
      if (dead || !buffer) return
      wheelBuffer = buffer
      wheelTaps = tapVariants('wheel', buffer)
    })
  }
  async function attachSample(attempt = 0) {
    const b = await getSample(key)
    if (dead) return
    if (!b) {
      if (attempt < 2)
        retrySample = setTimeout(
          () => attachSample(attempt + 1),
          500 * 3 ** attempt,
        )
      else if (controlled)
        window.dispatchEvent(new Event('asmr-playback-error'))
      return
    }
    const bounds = blendLoop(b, key)
    if (
      s.category === '敲擊' ||
      s.category === '吃播' ||
      ['機械鍵盤', '滑鼠點擊'].includes(s.name)
    ) {
      taps = tapVariants(key, b)
      tapBuffer = b
    }
    if (s.name === '史萊姆' && !controlled) {
      contactClips = gelVariants(b)
      tapBuffer = b
    }
    if (!controlled && s.category === '解壓') {
      const cuts = carvingVariants(key, b)
      if (cuts.length) {
        contactClips = { cut: cuts, scrape: cuts }
        tapBuffer = b
      }
    }
    if (key === 'paw-pad') pawSample = b
    if (controlled) loop(buf, 0.54, 0)
    const offset = bounds.start / b.sampleRate
    loop(
      b,
      0.91 * bedTrim(key),
      controlled ? offset : offset + Math.random() * 0.8,
      bounds,
    )
    onReady?.()
  }
  attachSample()
  bus.gain.setTargetAtTime(gain, ctx.currentTime, 0.05)
  const text = tr(
    s.group === 2
      ? lines[s.j]
      : s.name === '戀人陪伴'
        ? '我在這裡，陪著你。'
        : s.name === '哄睡'
          ? '閉上眼睛，晚安。'
          : '',
  )
  const speech = window.speechSynthesis
  const recording = controlled ? undefined : recordings.get(s.id)
  let spoken
  function stopOwnVoice() {
    if (spoken && narration === spoken) stopNarration()
  }
  function say() {
    if (dead || !gain || !masterLevel) return
    if (sleepEnd && Date.now() >= sleepEnd - 8000) return
    if (recording) {
      if (spoken || ctx.state !== 'running') return
      const clip = ctx.createBufferSource()
      clip.buffer = recording
      const trim = ctx.createGain()
      trim.gain.value = 0.45
      clip.connect(trim).connect(bus)
      clip.start()
      clip.onended = () => {
        if (spoken === clip) spoken = null
      }
      spoken = clip
      return
    }
    if (
      !main ||
      !text ||
      !speech ||
      speech.speaking ||
      speech.pending ||
      ctx.state !== 'running'
    )
      return
    const voice = speech
      .getVoices()
      .filter((v) => v.localService && v.lang.toLowerCase().startsWith(localeTag.slice(0, 2)))
      .sort(
        (a, b) =>
          Number(/TW|Hant/i.test(b.lang)) - Number(/TW|Hant/i.test(a.lang)),
      )[0]
    if (!voice) return
    const u = new SpeechSynthesisUtterance(text)
    u.voice = voice
    u.rate = 0.73
    u.volume = masterLevel * gain * 0.29
    spoken = narration = u
    u.onend = u.onerror = () => {
      if (narration === u) narration = null
    }
    speech.speak(u)
  }
  let manual = false
  const wander = setInterval(() => {
    if (!controlled && !manual && main)
      pan.pan.setTargetAtTime(
        Math.sin(ctx.currentTime * 1.27) *
          (s.name.includes('左右') ? 0.94 : 0.26),
        ctx.currentTime,
        0.1,
      )
  }, 170)
  let timer, first
  function scheduleVoice() {
    clearTimeout(first)
    clearInterval(timer)
    if (recording || (!controlled && main && text)) {
      timer = setInterval(
        say,
        recording ? (recording.duration + 3) * 1000 : 12000,
      )
      first = setTimeout(say, 420)
    }
  }
  scheduleVoice()
  let nextPop = 0,
    nextDrop = 0,
    dropLoad = 0,
    lastDrop = -1
  let recentHits = 0,
    lastHit = -1
  const padVoices = new Map()
  const handle = {
    setMain(value) {
      if (dead || main === value) return
      main = value
      if (!main) {
        manual = false
        pan.pan.setTargetAtTime(0, ctx.currentTime, 0.065)
        if (fixedRate !== undefined) {
          fixedRate = 1
          for (const src of sources)
            src.playbackRate.setTargetAtTime(1, ctx.currentTime, 0.08)
        }
      }
      // Imported recordings belong to their own layer. Only synthetic
      // narration follows the foreground role.
      if (text && !recording) {
        if (!main) stopOwnVoice()
        scheduleVoice()
      }
    },
    setLevel(value) {
      if (value < gain) stopOwnVoice()
      gain = value
      bus.gain.setTargetAtTime(value, ctx.currentTime, 0.035)
    },
    pop(x, y) {
      const now = ctx.currentTime
      // Give every crossed cell its own short transient, including sparse pointer events.
      const at = Math.max(now, nextPop)
      nextPop = at + 0.027
      bed.gain.cancelScheduledValues(now)
      bed.gain.setTargetAtTime(0.035, now, 0.012)
      bed.gain.setTargetAtTime(1, at + 1.25, 0.32)
      const tone = ctx.createOscillator(),
        amp = ctx.createGain(),
        position = ctx.createStereoPanner()
      const hz =
        (s.name === '氣泡紙' ? 820 : 430) *
        (1 + y * 0.23) *
        (0.92 + Math.random() * 0.16)
      position.pan.value = x
      tone.frequency.setValueAtTime(hz * 1.45, at)
      tone.frequency.exponentialRampToValueAtTime(hz * 0.59, at + 0.036)
      amp.gain.setValueAtTime(0, at)
      amp.gain.linearRampToValueAtTime(0.23, at + 0.0015)
      amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.085)
      tone.connect(amp).connect(position).connect(bus)
      tone.start(at)
      tone.stop(at + 0.09)
    },
    // A soft bell for each star found around the glass orb.
    chime(step, x, order = 0) {
      const at = ctx.currentTime + order * 0.055
      const hz = 523.25 * chimeRate(step)
      const position = ctx.createStereoPanner()
      position.pan.value = Math.max(-1, Math.min(1, x)) * 0.6
      position.connect(bus)
      for (const [ratio, level, tail] of [
        [1, 0.085, 1.1],
        [2.76, 0.018, 0.35],
      ]) {
        const tone = ctx.createOscillator(),
          env = ctx.createGain()
        tone.frequency.value = hz * ratio
        env.gain.setValueAtTime(0, at)
        env.gain.linearRampToValueAtTime(level, at + 0.012)
        env.gain.exponentialRampToValueAtTime(0.0001, at + tail)
        tone.connect(env).connect(position)
        tone.start(at)
        tone.stop(at + tail)
      }
    },
    drop(x, y, down) {
      const now = ctx.currentTime
      if (!down && now - grainTime < 0.084) return
      grainTime = now
      // Space simultaneous contacts just enough to separate their attacks.
      // Keep single drops unchanged and avoid queuing delayed splashes.
      const at = Math.min(now + 0.028, Math.max(now, nextDrop))
      nextDrop = at + 0.004
      dropLoad = 1 + dropLoad * Math.exp(-(now - lastDrop) / 0.038)
      lastDrop = now
      const drop = ctx.createOscillator(),
        position = ctx.createStereoPanner(),
        env = ctx.createGain()
      const base =
        (330 + 42 * s.j) * (1 + y * 0.37) * (0.87 + Math.random() * 0.26)
      drop.frequency.setValueAtTime(base, at)
      drop.frequency.exponentialRampToValueAtTime(base * 2.16, at + 0.085)
      env.gain.setValueAtTime(0, at)
      env.gain.linearRampToValueAtTime(
        (down ? 0.16 : 0.072) / Math.sqrt(dropLoad),
        at + 0.004,
      )
      env.gain.exponentialRampToValueAtTime(0.0001, at + 0.205)
      position.pan.value = x
      drop.connect(env).connect(position).connect(bus)
      drop.start(at)
      drop.stop(at + 0.22)
    },
    knock(n, bite = false) {
      const now = ctx.currentTime
      bed.gain.cancelScheduledValues(now)
      bed.gain.setTargetAtTime(0.065, now, 0.012)
      bed.gain.setTargetAtTime(1, now + 1.15, 0.35)
      const hit = ctx.createBufferSource()
      const spatial = ctx.createStereoPanner()
      const level = ctx.createGain()
      spatial.pan.value = bite ? 0 : (n - 3) * 0.39
      // The mouse reserves center for the wheel. Keep its history separate.
      const wheel = n === 3 && wheelTaps.length > 0
      const variants = wheel ? wheelTaps : taps
      const previous = wheel ? lastWheelTap : lastTap
      let tap
      if (variants.length) {
        const range = previous < 0 ? variants.length : variants.length - 1
        const index =
          (previous + 1 + Math.floor(Math.random() * range)) % variants.length
        if (wheel) lastWheelTap = index
        else lastTap = index
        tap = variants[index]
      }
      hit.buffer = tap ? (wheel ? wheelBuffer : tapBuffer) : buf
      hit.playbackRate.value = bite
        ? 0.94 + Math.random() * 0.12
        : 0.69 + 0.1 * n + Math.random() * 0.023
      const duration =
        (tap ? tap.duration : Math.min(0.7 / s.rate, s.tail / 1000)) /
        hit.playbackRate.value
      // Estimate simultaneous energy using the material's transient decay.
      recentHits =
        1 +
        recentHits *
          Math.exp(-(now - lastHit) / Math.max(0.045, duration * 0.21))
      lastHit = now
      const strength = (tap ? tap.gain : 0.67) / Math.sqrt(recentHits)
      level.gain.setValueAtTime(0, now)
      level.gain.linearRampToValueAtTime(strength, now + 0.002)
      level.gain.setTargetAtTime(0, now + duration * 0.68, duration * 0.06)
      hit.connect(level).connect(spatial).connect(bus)
      hit.start(now, tap ? tap.offset : 0)
      hit.stop(now + duration)
    },
    slidePad(id, x) {
      padVoices.get(id)?.pan.setTargetAtTime(x, ctx.currentTime, 0.018)
    },
    pressPad(id, x, y) {
      this.strike(x, y, undefined, undefined, undefined, id)
    },
    strike(x, y, amount, brushSpeed, phase, padId) {
      if (phase && contactClips?.[phase]?.length) {
        const now = ctx.currentTime
        // Throttle only continuous dragging. Both fingers can release together.
        const carving = phase === 'cut' || phase === 'scrape'
        if (phase === 'scrape' && now - dragTime < 0.063) return
        if (phase === 'stretch' && now - dragTime < 0.108) return
        if (phase !== 'release') dragTime = now
        const clips = contactClips[phase]
        const family = carving ? 'cut' : phase
        const prev = lastContact[family]
        const index =
          prev === undefined
            ? Math.floor(Math.random() * clips.length)
            : (prev + 1 + Math.floor(Math.random() * (clips.length - 1))) %
              clips.length
        lastContact[family] = index
        const clip = clips[index]
        const src = ctx.createBufferSource(),
          env = ctx.createGain()
        src.buffer = tapBuffer
        if (carving) {
          bed.gain.cancelScheduledValues(now)
          bed.gain.setTargetAtTime(0.2, now, 0.016)
          bed.gain.setTargetAtTime(1, now + 0.38, 0.27)
        }
        src.playbackRate.value = carving
          ? 0.94 + 0.12 * Math.random()
          : 0.91 + Math.random() * 0.08 + amount * 0.016
        const duration = clip.duration / src.playbackRate.value
        recentHits = 1 + recentHits * Math.exp(-(now - lastHit) / 0.09)
        lastHit = now
        const strength =
          (clip.gain *
            (carving ? carvingStrength(amount) : 0.65 + 0.035 * amount)) /
          Math.sqrt(recentHits)
        env.gain.setValueAtTime(0, now)
        env.gain.linearRampToValueAtTime(strength, now + 0.004)
        env.gain.setTargetAtTime(0, now + duration * 0.55, duration * 0.065)
        src.connect(env).connect(bus)
        src.start(now, clip.offset)
        src.stop(now + duration)
        return
      }
      const now = ctx.currentTime
      const brushing = brushSpeed !== undefined
      const interval = brushing
        ? 0.16 - 0.1 * brushSpeed
        : amount
          ? 0.056
          : 0.115
      if (padId === undefined && now - grainTime < interval) return
      grainTime = now
      if (s.category === '吃播' && taps.length && !controlled) {
        this.knock(3, true)
        return
      }
      const grain = ctx.createBufferSource(),
        env = ctx.createGain()
      let offset = amount ? 0.063 : 0
      if (pawSample) {
        // Select a different squeeze each time, starting just before its attack.
        lastPad =
          (lastPad + 1 + Math.floor(Math.random() * (pawAttacks.length - 1))) %
          pawAttacks.length
        offset = pawAttacks[lastPad]
      }
      grain.buffer = pawSample || buf
      grain.playbackRate.value = brushing
        ? 0.78 + 0.43 * brushSpeed + Math.random() * 0.05
        : 0.78 + y * 0.44 + Math.random() * 0.08
      const length = pawSample
        ? 0.21
        : Math.min(0.42, Math.max(0.09, s.tail * 0.001))
      env.gain.setValueAtTime(0, now)
      env.gain.linearRampToValueAtTime(
        brushing
          ? 0.36 + 0.08 * brushSpeed
          : amount
            ? Math.min(1, 0.28 + amount * 0.052)
            : 0.57,
        now + 0.008,
      )
      env.gain.exponentialRampToValueAtTime(0.001, now + length)
      grain.connect(env)
      if (padId !== undefined) {
        const spatial = ctx.createStereoPanner()
        spatial.pan.value = x
        padVoices.set(padId, spatial)
        // Attenuate overlapping contacts, keeping each moving independently.
        recentHits = 1 + recentHits * Math.exp(-(now - lastHit) / 0.105)
        lastHit = now
        const level = ctx.createGain()
        level.gain.value = 1 / Math.sqrt(recentHits)
        env.connect(level).connect(spatial).connect(bus)
        grain.onended = () => {
          if (padVoices.get(padId) === spatial) padVoices.delete(padId)
          spatial.disconnect()
        }
      } else env.connect(bus)
      grain.start(now, offset)
      grain.stop(now + length)
    },
    stereo: true,
    move(x, y, dragging = true) {
      manual = dragging
      fixedRate = 0.8 + 0.4 * y
      pan.pan.setTargetAtTime(x, ctx.currentTime, 0.065)
      for (const src of sources)
        src.playbackRate.setTargetAtTime(fixedRate, ctx.currentTime, 0.08)
    },
    stop(duration = 0) {
      dead = true
      clearTimeout(retrySample)
      clearInterval(wander)
      clearTimeout(first)
      clearInterval(timer)
      stopOwnVoice()
      const now = ctx.currentTime
      if (duration) transition.gain.setValueCurveAtTime(fadeOut, now, duration)
      else bus.gain.setTargetAtTime(0, now, 0.032)
      const end = now + (duration || 0.19)
      if (recording && spoken) spoken.stop(end)
      for (const src of sources) src.stop(end)
      const cleanup = setTimeout(
        () => pan.disconnect(),
        (duration || 0.19) * 1000 + 40,
      )
      if (duration)
        return () => {
          clearTimeout(cleanup)
          bus.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
          setTimeout(() => pan.disconnect(), 140)
        }
    },
  }

  return handle
}
