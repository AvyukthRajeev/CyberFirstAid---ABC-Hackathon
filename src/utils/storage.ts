export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

export const STORAGE_KEYS = {
  goldenHour: 'cfa.goldenHour.v1',
  panicPrefix: 'cfa.panic.v1.',
  scamHistory: 'cfa.scamHistory.v1',
  blastRadius: 'cfa.blastRadius.v1',
} as const;
