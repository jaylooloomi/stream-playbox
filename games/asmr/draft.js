// The latest painting belongs to this tab. Do not persist undo history or send it anywhere.
const key = 'asmr.ink.v1'
export function tabDraft(sheet, restore, notify) {
  let revision = 0,
    empty = false,
    dirty = false,
    timer,
    failed = false
  function commit(data, version) {
    if (version !== revision || !dirty) return
    try {
      if (data) sessionStorage.setItem(key, data)
      else sessionStorage.removeItem(key)
      dirty = false
      if (failed) notify('已恢復分頁暫存')
      failed = false
    } catch {
      failed = true
      notify('暫存失敗，請按「存圖」下載')
    }
  }
  function flush() {
    clearTimeout(timer)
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
      onLoading()
      const img = new Image()
      img.src = data
      await img.decode()
      if (revision) return
      if (img.width !== sheet.width || img.height !== sheet.height)
        throw new Error('Unexpected draft dimensions')
      restore(img)
      notify('已恢復這個分頁的星盤')
    } catch {
      if (!revision) notify('無法讀取暫存，請用「存圖」保存')
    }
  }
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush()
  })
  return { save, load }
}
