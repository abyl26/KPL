// Чтение для посетителей обычными запросами: большая библиотека базы
// нужна только для живых обновлений и грузится уже после показа страницы.
import { TABLES, PAGE, toSite } from './rows.js';

const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

export function createRestStore(url, key, { fetch: get = (...a) => fetch(...a), importLib = () => import(LIB) } = {}) {
  async function fetchAll(table) {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      const res = await get(`${url}/rest/v1/${table}?select=*&order=id&offset=${from}&limit=${PAGE}`, { headers: { apikey: key } });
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
    async subscribe(fn) {
      try {
        const { createClient } = await importLib();
        createClient(url, key).channel('kpl')
          .on('postgres_changes', { event: '*', schema: 'public' }, change => fn(change.table))
          // Пока подключались, гол мог пройти мимо: перечитываем матчи и события.
          .subscribe(status => { if (status === 'SUBSCRIBED') { fn('matches'); fn('events'); } });
      } catch { /* без живых обновлений остаётся полное обновление по таймеру */ }
    },
  };
}
