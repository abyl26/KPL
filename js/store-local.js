import { applyAction } from './actions.js';
import { seed } from './seed.js';

const KEY = 'kpl-state-v1';
const PARTS = ['clubs', 'players', 'matches', 'events', 'news', 'transfers', 'lineups'];

export function createLocalStore(storage) {
  const listeners = new Set();
  const notify = () => listeners.forEach(fn => fn());
  // Изменения из другой вкладки.
  globalThis.addEventListener?.('storage', e => { if (e.key === KEY) notify(); });

  const read = () => {
    try {
      const state = JSON.parse(storage.getItem(KEY));
      if (PARTS.every(p => Array.isArray(state?.[p]))) return state;
    } catch { /* повреждённые данные: берём примерные */ }
    return structuredClone(seed);
  };

  return {
    async load() { return read(); },
    async apply(action) {
      storage.setItem(KEY, JSON.stringify(applyAction(read(), action)));
      notify();
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
