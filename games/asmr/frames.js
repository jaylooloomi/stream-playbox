import foxTall from './fox-tall.webp'
import purrTall from './purr-tall.webp'
const pictures = import.meta.glob('./paintings/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
export function frame(id, aspect = 16 / 9) {
  if (id === 0 && aspect < 1.08) return purrTall
  if (id === 140 && aspect < 0.8) return foxTall
  const base = './paintings/' + (id + 1)
  return pictures[base + '-hd.webp'] || pictures[base + '.webp']
}

const backups = new Map()
for (const [path, url] of Object.entries(pictures)) {
  if (path.endsWith('-hd.webp')) {
    const backup = pictures[path.replace('-hd.webp', '.webp')]
    if (backup) backups.set(url, backup)
  }
}
backups.set(purrTall, frame(0))
backups.set(foxTall, frame(140))

// Keep the displayed painting until a replacement is decoded. A slow response
// from an earlier selection must never overwrite a more recent choice.
export function createGallery(load, display, capacity = 3, burstMs = 0) {
  const cache = new Map()
  let selected, active, retry, queued
  let lastChange = -Infinity
  // Never delay a cached picture, the first selection, or audio playback.
  function select(url) {
    if (!burstMs) return show(url)
    clearTimeout(queued)
    const now = performance.now()
    const rapid = now - lastChange < burstMs
    lastChange = now
    if (!rapid || cache.has(url)) return show(url)
    clearTimeout(retry)
    selected = url
    queued = setTimeout(() => show(url), burstMs)
  }
  async function show(url, attempt = 0, preload = false) {
    if (!preload) {
      clearTimeout(retry)
      selected = url
    }
    if (url === active) return
    let pending = cache.get(url)
    cache.delete(url)
    if (!pending) pending = load(attempt === 3 ? backups.get(url) : url)
    cache.set(url, pending)
    let painting
    try {
      painting = await pending
    } catch {
      if (cache.get(url) === pending && (!preload || selected !== url)) {
        cache.delete(url)
        if (!preload && selected === url && attempt < 3) {
          if (attempt === 2) {
            if (backups.has(url)) return show(url, 3)
            return
          }
          retry = setTimeout(() => show(url, attempt + 1), 500 * 3 ** attempt)
        }
      }
      return
    }
    if (
      !preload &&
      cache.get(url) === pending &&
      selected === url &&
      active !== url
    ) {
      active = url
      display(painting)
    }
    for (const [key, value] of cache) {
      if (cache.size <= capacity) break
      if (key === active || key === selected) continue
      cache.delete(key)
      value.then(
        (texture) => texture.dispose(),
        () => {},
      )
    }
  }
  select.prepare = (url) => show(url, 0, true)
  return select
}
