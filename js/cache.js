// Последние данные в браузере: при повторном входе сайт показывает их сразу.
import { TABLES } from './rows.js';

const KEY = 'kpl-cache';

export function readCache(storage) {
  try {
    const data = JSON.parse(storage.getItem(KEY));
    return TABLES.every(t => Array.isArray(data?.[t])) ? data : null;
  } catch { return null; }
}

export function writeCache(storage, state) {
  try { storage.setItem(KEY, JSON.stringify(state)); } catch { /* память запрещена или полна */ }
}
