import { openStore } from './store.js';
import { t } from './i18n.js';
import * as views from './views.js';
import { newGoals, goalView, createGoalShow } from './goals.js';

const { store, client } = await openStore();
const $ = id => document.getElementById(id);
let lang = localStorage.getItem('kpl-lang') === 'kz' ? 'kz' : 'ru';
let shown = '';
let state = null;
let failed = false;
let favorites = [];
try { favorites = JSON.parse(localStorage.getItem('kpl-fav')) ?? []; } catch { /* повреждённое значение */ }
if (!Array.isArray(favorites)) favorites = [];

const celebrate = createGoalShow($('goal'));
// Адрес с ?goal показывает пример анимации, в базу ничего не пишется.
let preview = new URLSearchParams(location.search).has('goal');

function showPreview() {
  const [home, away] = ['kairat', 'aktobe'];
  if (!preview || !state?.clubs.some(c => c.id === home)) return;
  preview = false;
  celebrate(goalView({ ...state, players: [{ id: 'demo', name: t('example', lang) }] },
    { event: { type: 'goal', playerId: 'demo', minute: 23 }, match: { homeId: home, awayId: away },
      before: { home: 0, away: 0 }, after: { home: 1, away: 0 }, scorerId: home }, lang));
}

// При сбое связи остаются последние загруженные данные и видна пометка.
async function refresh(only) {
  const before = state;
  try { state = await store.load(only); failed = false; }
  catch { failed = true; }
  render();
  for (const goal of newGoals(before, state ?? { events: [], matches: [] }, Date.now())) celebrate(goalView(state, goal, lang));
  showPreview();
}

function render() {
  const [, page = 'matches', id = null] = location.hash.split('/');
  $('demo').textContent = failed ? t('offline', lang) : client ? '' : t('demo', lang);
  $('demo').hidden = !$('demo').textContent;
  $('tabs').innerHTML = views.tabsView(page, lang);
  if (!state) {
    // Данные не пришли вовсе: вместо вечной загрузки говорим об этом.
    if (failed) $('app').innerHTML = `<p class="empty">${t('offline', lang)}</p>`;
    return;
  }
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
