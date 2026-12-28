import { tr } from './lang'
// The latest painting belongs to this tab. Do not persist undo history or send it anywhere.
const key = 'asmr.ink.v1'
const queueKey = key + '.pending'
export function tabDraft(sheet, restore, notify) {
  let revision = 0,
    empty = false,
    dirty = false,
    timer,
    failed = false
  let queued = null
  function commit(data, version) {
    if (version !== revision || !dirty) return
    try {
      if (data) sessionStorage.setItem(key, data)
      else sessionStorage.removeItem(key)
      sessionStorage.removeItem(queueKey)
      dirty = false
      if (failed) notify(tr('已恢復分頁暫存'))
      failed = false
    } catch {
      failed = true
      notify(tr('暫存失敗，請按「存圖」下載'))
    }
  }
  function flush() {
    clearTimeout(timer)
    // If a second navigation interrupts PNG decoding, preserve the input
    // separately. The previous bitmap stays intact until replay is encoded.
    if (queued?.length) {
      try {
        sessionStorage.setItem(queueKey, JSON.stringify(queued))
      } catch {
        notify(tr('筆畫暫存失敗，請等星盤恢復後存圖'))
      }
      return
    }
    if (!dirty) return
    revision++
    commit(empty ? null : sheet.toDataURL('image/png'), revision)
  }
  function save(blank) {
    clearTimeout(timer)
    const version = ++revision
    empty = blank
    dirty = true
    if (blank) return commit(null, version)
    // Encode between gestures. A late encode must not undo a newer stroke or clear.
    timer = setTimeout(() => {
      sheet.toBlob((blob) => {
        if (version !== revision) return
        if (!blob) return flush()
        const reader = new FileReader()
        reader.onload = () => commit(reader.result, version)
        reader.onerror = () => {
          if (version === revision) flush()
        }
        reader.readAsDataURL(blob)
      })
    }, 450)
  }
  async function load(onLoading) {
    try {
      const data = sessionStorage.getItem(key)
      if (!data || !data.startsWith('data:image/png;base64,')) return
      let saved
      try {
        saved = JSON.parse(sessionStorage.getItem(queueKey))
      } catch {
        // A malformed input queue must not prevent loading the painting.
      }
      queued = onLoading(Array.isArray(saved) ? saved : [])
      const img = new Image()
      img.src = data
      await img.decode()
      if (revision) return
      if (img.width !== sheet.width || img.height !== sheet.height)
        throw new Error('Unexpected draft dimensions')
      restore(img)
      notify(tr('已恢復這個分頁的星盤'))
    } catch {
      if (!revision) notify(tr('無法讀取暫存，請用「存圖」保存'))
    } finally {
      queued = null
    }
  }
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush()
  })
  return { save, load }
}
