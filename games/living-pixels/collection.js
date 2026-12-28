// Collection bits only unlock. Include progress saved by other tabs since load.
export function unlock(key, bits, index, mask) {
  let next = bits | (1 << index);
  try {
    next |= Number(localStorage.getItem(key)) & mask;
    localStorage.setItem(key, String(next));
  } catch {
    // Retain session progress if browser storage is unavailable.
  }
  return next;
}
