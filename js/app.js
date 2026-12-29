import { openStore } from './store.js';
import { t } from './i18n.js';
import * as views from './views.js';

const { store, client } = await openStore();
const $ = id => document.getElementById(id);
let lang = localStorage.getItem('kpl-lang') === 'kz' ? 'kz' : 'ru';
let shown = '';
let state = null;
let failed = false;
let favorites = [];
try { favorites = JSON.parse(localStorage.getItem('kpl-fav')) ?? []; } catch { /* повреждённое значение */ }
if (!Array.isArray(favorites)) favorites = [];

// При сбое связи остаются последние загруженные данные и видна пометка.
async function refresh(only) {
  try { state = await store.load(only); failed = false; }
  catch { failed = true; }
  render();
}

function render() {
  const [, page = 'matches', id = null] = location.hash.split('/');
  $('demo').textContent = failed ? t('offline', lang) : client ? '' : t('demo', lang);
  $('demo').hidden = !$('demo').textContent;
  if (!state) return;
  const now = new Date();
  const pages = {
    matches: () => views.matchesView(state, lang, now, id ?? 'all', favorites),
    table: () => views.tableView(state, lang, id),
    match: () => views.matchView(state, id, lang, now),
    clubs: () => views.clubsView(state, lang, favorites),
    club: () => views.clubView(state, id, lang, now, favorites),
    news: () => views.newsView(state, lang),
    transfers: () => views.transfersView(state, id, lang),
  };
  const html = (pages[page] ?? pages.matches)();
  $('app').dataset.page = Object.hasOwn(pages, page) ? page : 'matches';
  // Не перерисовываем без изменений, чтобы страница не дёргалась.
  if (html !== shown) { $('app').innerHTML = html; shown = html; }
  document.documentElement.lang = lang === 'kz' ? 'kk' : 'ru';
  $('lang').textContent = lang === 'ru' ? 'ҚАЗ' : 'РУС';
  $('tabs').innerHTML = ['matches', 'table', 'clubs', 'news', 'transfers']
    .map(p => `<a href="#/${p}" class="${p === page ? 'on' : ''}">${t(p, lang)}</a>`).join('');
}

$('lang').addEventListener('click', () => {
  lang = lang === 'ru' ? 'kz' : 'ru';
  localStorage.setItem('kpl-lang', lang);
  render();
});
$('app').addEventListener('click', e => {
  const id = e.target.closest('[data-fav]')?.dataset.fav;
  if (!id) return;
  favorites = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
  localStorage.setItem('kpl-fav', JSON.stringify(favorites));
  render();
});
addEventListener('hashchange', () => { scrollTo(0, 0); render(); });
store.subscribe(table => refresh(table ? [table] : undefined));
setInterval(render, 15000);
// Запасное полное обновление; в скрытой вкладке не качаем.
setInterval(() => { if (!document.hidden) refresh(); }, 300000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
refresh();
