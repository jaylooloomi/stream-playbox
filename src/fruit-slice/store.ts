export type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** 瀏覽器封鎖儲存（無痕、停用網站資料）時改用記憶體，遊戲照常能玩，只是關掉就忘記。 */
export function safeStore(open: () => Store): Store {
  const memory = new Map<string, string>();
  let real: Store | null = null;
  try {
    real = open();
  } catch {
    // 連讀取 localStorage 屬性都會丟例外
  }
  return {
    getItem(key) {
      if (memory.has(key)) return memory.get(key)!;
      try {
        return real?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      try {
        if (!real) throw new Error('no storage');
        real.setItem(key, value);
        memory.delete(key);
      } catch {
        memory.set(key, value);
      }
    },
  };
}
