// Чтение для посетителей обычными запросами, без большой библиотеки базы.
import { TABLES, PAGE, toSite } from './rows.js';
import { createLive } from './live.js';

const WAIT = 15000;

export function createRestStore(url, key, { fetch: get = (...a) => fetch(...a), Socket } = {}) {
  async function fetchAll(table) {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      const res = await get(`${url}/rest/v1/${table}?select=*&order=id&offset=${from}&limit=${PAGE}`, { headers: { apikey: key }, signal: AbortSignal.timeout(WAIT) });
      if (!res.ok) throw new Error(`${table}: ${res.status}`);
      const part = await res.json();
      rows.push(...part.map(toSite));
      if (part.length < PAGE) return rows;
    }
  }

  let cache = null;

  return {
    async load(only) {
      const names = cache && only ? only.filter(t => TABLES.includes(t)) : TABLES;
      const parts = await Promise.all(names.map(fetchAll));
      cache = { ...cache, ...Object.fromEntries(names.map((t, i) => [t, parts[i]])) };
      return cache;
    },
    subscribe: onTables => createLive({ url, key, onTables, Socket }),
  };
}
