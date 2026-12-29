import { applyAction } from './actions.js';

const TABLES = ['clubs', 'players', 'matches', 'events', 'news', 'transfers'];
const PAGE = 1000; // предел Supabase на один запрос

const rename = (row, fn) => Object.fromEntries(Object.entries(row).map(([k, v]) => [fn(k), v]));
const toSite = row => rename(row, k => k.replace(/_(\w)/g, (_, c) => c.toUpperCase()));
const toDb = row => rename(row, k => k.replace(/[A-Z]/g, c => `_${c.toLowerCase()}`));
const check = ({ error }) => { if (error) throw new Error(error.message); };

export function createSupabaseStore(client) {
  async function fetchAll(table) {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      const result = await client.from(table).select('*').order('id').range(from, from + PAGE - 1);
      check(result);
      rows.push(...result.data.map(toSite));
      if (result.data.length < PAGE) return rows;
    }
  }

  let cache = null;

  // only: какие таблицы скачать заново; без него или без кэша качаются все.
  async function load(only) {
    const names = cache && only ? only.filter(t => TABLES.includes(t)) : TABLES;
    const parts = await Promise.all(names.map(fetchAll));
    cache = { ...cache, ...Object.fromEntries(names.map((t, i) => [t, parts[i]])) };
    return cache;
  }

  return {
    load,
    // Правила действий общие с локальной версией; в базу уходит только разница.
    async apply(action) {
      const before = await load();
      const after = applyAction(before, action);
      for (const table of TABLES) {
        const old = new Map(before[table].map(x => [x.id, x]));
        const changed = after[table].filter(x => old.get(x.id) !== x);
        if (changed.length) check(await client.from(table).upsert(changed.map(toDb)));
      }
      // Удаляем в обратном порядке: сначала то, что ссылается на другое.
      for (const table of [...TABLES].reverse()) {
        const kept = new Set(after[table].map(x => x.id));
        const removed = before[table].map(x => x.id).filter(id => !kept.has(id));
        if (!removed.length) continue;
        const result = await client.from(table).delete().in('id', removed).select('id');
        check(result);
        // Без прав база не выдаёт ошибку, а просто ничего не удаляет.
        if (result.data.length < removed.length) throw new Error('Не удалено: проверь, что вошёл как администратор');
      }
    },
    subscribe(fn) {
      const channel = client.channel('kpl').on('postgres_changes', { event: '*', schema: 'public' }, change => fn(change.table)).subscribe();
      return () => client.removeChannel(channel);
    },
  };
}
