import { useSyncExternalStore } from 'react';

/**
 * A list of ids shared by every component and persisted in localStorage.
 * All localStorage access for favourites / compare / recently viewed lives here.
 */
export interface IdStore {
  get(): string[];
  set(next: string[]): void;
  subscribe(listener: () => void): () => void;
}

export function createIdStore(key: string, isValid: (id: string) => boolean, max?: number): IdStore {
  const listeners = new Set<() => void>();

  const read = (): string[] => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      if (!Array.isArray(parsed)) return [];
      const ids = parsed.filter((x): x is string => typeof x === 'string' && isValid(x));
      return [...new Set(ids)].slice(0, max);
    } catch {
      return [];
    }
  };

  let state = read();

  const set = (next: string[]) => {
    state = max ? next.slice(0, max) : next;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // storage full or disabled — keep in-memory state
    }
    listeners.forEach(l => l());
  };

  // Keep tabs in sync.
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', e => {
      if (e.key === key) {
        state = read();
        listeners.forEach(l => l());
      }
    });
  }

  return {
    get: () => state,
    set,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useIdStore(store: IdStore): string[] {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
