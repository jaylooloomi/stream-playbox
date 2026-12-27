// Keep a circular in-memory history. No serialization, clock reads or storage
// during healthy frames. The only durable data lives on this origin.
export function frameMonitor(save = storeLocal) {
  const intervals = new Float32Array(4096);
  let previous,
    cursor = 0,
    used = 0;
  return (now, round, seed) => {
    const dt = now - previous;
    previous = now;
    if (!(dt > 0)) return;
    if (dt > 1000) {
      const recent = [];
      let duration = 0;
      for (let i = 1; i <= used && duration < 10000; i++) {
        const value =
          intervals[(cursor - i + intervals.length) % intervals.length];
        recent.push(value);
        duration += value;
      }
      save({ round, seed, gapMs: dt, beforeMs: recent.reverse() });
    }
    intervals[cursor] = dt;
    cursor = (cursor + 1) % intervals.length;
    used = Math.min(used + 1, intervals.length);
  };
}

function storeLocal(entry) {
  const write = () => {
    try {
      const request = indexedDB.open('ink-drop-local', 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore('stalls', { autoIncrement: true });
      request.onsuccess = () => {
        const db = request.result;
        try {
          const store = db
            .transaction('stalls', 'readwrite')
            .objectStore('stalls');
          store.add(entry);
          const oldest = store.openKeyCursor(null, 'prev');
          let count = 0;
          oldest.onsuccess = () => {
            const cursor = oldest.result;
            if (!cursor) return;
            if (++count > 6) store.delete(cursor.primaryKey);
            cursor.continue();
          };
        } finally {
          db.close();
        }
      };
    } catch {
      /* Storage may be disabled. Gameplay never depends on this log. */
    }
  };
  if (globalThis.requestIdleCallback)
    requestIdleCallback(write, { timeout: 1800 });
  else setTimeout(write, 1);
}
