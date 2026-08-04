type Entry<T> = { value: T; expiresAt: number };

const store = new Map<string, Entry<unknown>>();

export const weatherMemoryCache = {
  get<T>(key: string): T | null {
    const entry = store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      store.delete(key);
      return null;
    }
    return entry.value as T;
  },

  set<T>(key: string, value: T, ttlSeconds: number) {
    store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  },

  delete(key: string) {
    store.delete(key);
  },

  clear() {
    store.clear();
  },

  clearMatching(predicate: (key: string) => boolean) {
    for (const key of [...store.keys()]) {
      if (predicate(key)) store.delete(key);
    }
  },
};
