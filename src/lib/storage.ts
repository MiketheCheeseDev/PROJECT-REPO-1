/** localStorage, or null where the browser refuses access to it (reading it can throw). */
export function defaultStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch (err) {
    console.warn('No access to localStorage', err);
    return null;
  }
}

/** Reads and parses a JSON value. Returns null when missing, unreadable or corrupt. Never throws. */
export function readJson(key: string, storage: Storage | null = defaultStorage()): unknown | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

/** Writes a value as JSON. Returns false when it could not be stored. Never throws. */
export function writeJson(key: string, value: unknown, storage: Storage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`Could not save ${key}`, err);
    return false;
  }
}

/** Removes a key. Never throws. */
export function removeKey(key: string, storage: Storage | null = defaultStorage()): void {
  try {
    storage?.removeItem(key);
  } catch {
    /* nothing to do */
  }
}
