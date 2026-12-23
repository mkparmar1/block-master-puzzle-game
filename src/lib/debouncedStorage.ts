import type { StateStorage } from 'zustand/middleware';

const pendingWrites = new Map<string, string>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

const DEBOUNCE_MS = 250;

function flushKey(name: string): void {
  const timer = timers.get(name);
  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(name);
  }
  const value = pendingWrites.get(name);
  if (value !== undefined) {
    pendingWrites.delete(name);
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
}

export function flushPendingStorage(): void {
  for (const key of Array.from(pendingWrites.keys())) {
    flushKey(key);
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushPendingStorage();
  });
  window.addEventListener('pagehide', flushPendingStorage);
}

/**
 * Debounced StateStorage for Zustand persist.
 * Prevents 5-7 synchronous localStorage.setItem + JSON writes on every block move
 * while flushing immediately whenever the app is backgrounded or closed.
 */
export const debouncedLocalStorage: StateStorage = {
  getItem: (name) => {
    if (pendingWrites.has(name)) {
      return pendingWrites.get(name) ?? null;
    }
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    pendingWrites.set(name, value);
    const existing = timers.get(name);
    if (existing !== undefined) {
      clearTimeout(existing);
    }
    timers.set(
      name,
      setTimeout(() => {
        flushKey(name);
      }, DEBOUNCE_MS)
    );
  },
  removeItem: (name) => {
    const timer = timers.get(name);
    if (timer !== undefined) {
      clearTimeout(timer);
      timers.delete(name);
    }
    pendingWrites.delete(name);
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore
    }
  },
};
