// Keep the original array readable, but write independent flags so concurrent
// exploration in another tab cannot overwrite a different discovery.
export function discoveries(key, count) {
  const found = new Set();
  function refresh() {
    try {
      for (let i = 0; i < count; i++) {
        if (localStorage.getItem(key + "." + i) === "1") found.add(i);
      }
      const legacy = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(legacy))
        for (const id of legacy)
          if (Number.isInteger(id) && id >= 0 && id < count) found.add(id);
    } catch {
      // Storage may be disabled or legacy data malformed.
    }
  }
  refresh();
  return {
    refresh,
    has: (id) => found.has(id),
    get size() {
      return found.size;
    },
    add(id) {
      if (found.has(id)) return false;
      found.add(id);
      try {
        localStorage.setItem(key + "." + id, "1");
      } catch {
        // Still retain progress for this session.
      }
      return true;
    },
  };
}
