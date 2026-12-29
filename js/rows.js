export const TABLES = ['clubs', 'players', 'matches', 'events', 'news', 'transfers', 'lineups'];
export const PAGE = 1000; // предел Supabase на один запрос

export const rename = (row, fn) => Object.fromEntries(Object.entries(row).map(([k, v]) => [fn(k), v]));
export const toSite = row => rename(row, k => k.replace(/_(\w)/g, (_, c) => c.toUpperCase()));
