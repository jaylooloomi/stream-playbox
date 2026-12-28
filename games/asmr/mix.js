import { library } from './library'
import { tr } from './lang'

export const categories = [...new Set(library.map((s) => s.category))]
export function preferences(raw) {
  return {
    excluded: Array.isArray(raw?.excluded)
      ? categories.filter((c) => raw.excluded.includes(c))
      : [],
    favorites: raw?.favorites === true,
    noVoice: raw?.noVoice === true,
    seconds: [20, 60, 180, 600].includes(raw?.seconds) ? raw.seconds : 20,
  }
}
export function pool(prefs, stars, pinned) {
  return library.filter(
    (s) =>
      !pinned.has(s) &&
      !prefs.excluded.includes(s.category) &&
      (!prefs.favorites || stars.has(s.id)) &&
      (!prefs.noVoice || s.model !== 'v'),
  )
}
// Explain the first filter that leaves no choices, without changing preferences.
export function poolAdvice(prefs, stars, pinned) {
  let candidates = library.filter((s) => !prefs.favorites || stars.has(s.id))
  if (!candidates.length) return tr('先點愛心收藏聲音，或關閉「只播收藏」')
  candidates = candidates.filter((s) => !prefs.excluded.includes(s.category))
  if (!candidates.length)
    return prefs.favorites ? tr('請選取收藏所在的分類') : tr('請至少選取一個分類')
  candidates = candidates.filter((s) => !prefs.noVoice || s.model !== 'v')
  if (!candidates.length)
    return tr('只剩語音，請增加其他聲音或關閉「略過語音預設」')
  if (candidates.every((s) => pinned.has(s)))
    return tr('符合的聲音都已固定，請取消疊音或增加其他聲音')
  return ''
}
export function nextSound(bag, eligible, current, shuffle) {
  // Preserve the unplayed order even if a pin or a favourite has changed.
  const valid = bag.filter((s) => s !== current && eligible.includes(s))
  const choices = valid.length
    ? valid
    : shuffle(eligible.filter((s) => s !== current))
  return { next: choices.pop(), remaining: choices }
}

// Only sound indices and relative gains are shared. The listener controls master volume.
export function encodeMix(selected, mainGain, pins) {
  return [[selected, mainGain], ...[...pins].filter(([s]) => s !== selected)]
    .map(([s, gain]) => s.id + 1 + '-' + gain)
    .join(',')
}
export function decodeMix(value) {
  if (typeof value !== 'string' || !value || value.length > 23) return null
  const entries = value.split(',')
  if (entries.length > 3) return null
  const tracks = new Map()
  for (const item of entries) {
    if (!/^[1-9]\d{0,2}-(?:0|[1-9]\d?|100)$/.test(item)) return null
    const [index, level] = item.split('-').map(Number)
    const sound = library[index - 1]
    if (!sound || tracks.has(sound)) return null
    tracks.set(sound, level)
  }
  const [[selected, gain]] = tracks
  tracks.delete(selected)
  return { selected, gain, pins: tracks }
}

// A manual library choice starts a new route. Browsing back and forward
// never consumes the random bag or records previews and quiz answers.
export function playbackTrail(limit = library.length) {
  const past = [],
    future = []
  function remember(stack, sound) {
    if (stack.length === limit) stack.shift()
    stack.push(sound)
  }
  function visit(current) {
    remember(past, current)
    future.length = 0
  }
  return {
    visit,
    back(current) {
      if (!past.length) return
      remember(future, current)
      return past.pop()
    },
    forward(current) {
      if (!future.length) return
      remember(past, current)
      return future.pop()
    },
    // Stepping back past the start still lets the listener return.
    ahead(current) {
      remember(future, current)
    },
    get previous() {
      return past.at(-1)
    },
    get next() {
      return future.at(-1)
    },
    clear() {
      past.length = future.length = 0
    },
  }
}
