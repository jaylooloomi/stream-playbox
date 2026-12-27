import { library } from './library'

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
