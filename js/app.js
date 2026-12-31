import { roster, PLAYERS } from './squads.js';
import { bust } from './photos.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { createRestStore } from './store-rest.js';
import { readCache, writeCache } from './cache.js';
import { t } from './i18n.js';
import * as views from './views.js';
import { compareView } from './report.js';
import { matchDay } from './fans.js';
import { playerView, searchView, searchResults } from './profile.js';
import { goalView, newMoments, momentView, createGoalShow } from './goals.js';
import { tvShow } from './tv.js';
import { themed, themeStyle } from './themes.js';
import { demoState, useSample } from './demo.js';
import { voteView, createVotes } from './vote.js';

// Демо-режим без базы нужен только при разработке, поэтому подгружается по требованию.
const store = SUPABASE_URL ? createRestStore(SUPABASE_URL, SUPABASE_KEY)
  : (await (await import('./store.js')).openStore()).store;
const $ = id => document.getElementById(id);
let lang = localStorage.getItem('kpl-lang') === 'kz' ? 'kz' : 'ru';
let shown = '';
let shownHash = null;
let query = '';
// Голосование есть только на настоящем сайте: в примере матчи выдуманы.
const votes = SUPABASE_URL ? createVotes(SUPABASE_URL, SUPABASE_KEY) : null;
const tallies = new Map();
function loadTally(id) {
  tallies.set(id, tallies.get(id) ?? null);
  // Нет таблицы прогнозов или связи: блок просто не показываем.
  votes.counts(id).then(c => { tallies.set(id, c); render(); }).catch(() => {});
}
// Сначала показываем то, что видели в прошлый раз, и тут же обновляем.
let state = SUPABASE_URL ? readCache(localStorage) : null;
let stale = state !== null;
let failed = false;
let favorites = [];
try { favorites = JSON.parse(localStorage.getItem('kpl-fav')) ?? []; } catch { /* повреждённое значение */ }
if (!Array.isArray(favorites)) favorites = [];

const celebrate = createGoalShow($('goal'));
let sampled = null, sampledFrom = null;
function visible() {
  if (!useSample(location.search, state)) return state;
  if (sampledFrom !== state) [sampled, sampledFrom] = [demoState(state), state];
  return sampled;
}
// Адрес с ?goal показывает пример анимации, в базу ничего не пишется.
let preview = new URLSearchParams(location.search).has('goal');

function showPreview() {
  const [home, away] = ['kairat', 'aktobe'];
  if (!preview || !state?.clubs.some(c => c.id === home)) return;
  preview = false;
  const hero = state.players.find(p => p.clubId === home && PLAYERS[p.id]?.[0] === 'FW' && bust(p.id));
  celebrate(goalView({ ...themed(state), players: [{ ...hero, id: hero?.id ?? 'demo', name: `${hero?.name ?? ''} (${t('example', lang)})`.trim() }] },
    { event: { type: 'goal', playerId: hero?.id ?? 'demo', minute: 23 }, match: { homeId: home, awayId: away },
      before: { home: 0, away: 0 }, after: { home: 1, away: 0 }, scorerId: home }, lang));
}

// Выбранная на поле команда переживает обновление счёта.
let picked = 'home';
function showSide() {
  const box = $('app').querySelector('.teams');
  if (!box?.querySelector('.switch')) return;
  box.dataset.show = picked;
  for (const button of box.querySelectorAll('[data-side]')) button.setAttribute('aria-pressed', button.dataset.side === picked);
}

// Адрес с ?cards показывает пример замены и карточек, в базу ничего не пишется.
let cards = new URLSearchParams(location.search).has('cards');
function showCards() {
  const squad = state?.players.filter(p => p.clubId === 'kairat' && bust(p.id)) ?? [];
  if (!cards || squad.length < 3) return;
  cards = false;
  for (const [type, player, on, minute] of [['sub', squad[1], squad[2], 61], ['yellow', squad[2], null, 70], ['red', squad[1], null, 84]]) {
    celebrate(momentView(themed(state), { event: { id: 'demo', type, clubId: 'kairat', playerId: player.id, playerInId: on?.id, minute } }, lang));
  }
}

// При сбое связи остаются последние загруженные данные и видна пометка.
async function refresh(only) {
  // Старые данные из памяти не сравниваем: прошедший гол не должен «случиться» снова.
  const before = stale ? null : state;
  try {
    state = await store.load(only); failed = false; stale = false;
    if (SUPABASE_URL) writeCache(localStorage, state);
  }
  catch { failed = true; }
  render();
  for (const moment of newMoments(before, state ?? { events: [], matches: [] }, Date.now())) celebrate(momentView(themed(state), moment, lang));
  showPreview();
  showCards();
}

function render() {
  const [, page = 'matches', id = null, tab] = location.hash.split('/');
  const sample = useSample(location.search, state);
  const note = failed ? t('offline', lang) : stale ? t('updating', lang) : sample ? t('sample', lang) : SUPABASE_URL ? '' : t('demo', lang);
  // Переключатель тестовых результатов; пропадёт сам, когда начнётся настоящий сезон.
  const other = sample ? ['?real', 'showReal'] : state && useSample('', state) ? ['?', 'showSample'] : null;
  $('demo').innerHTML = `${note ? `<span>${note}</span>` : ''}${other ? `<a href="./${other[0]}${views.escapeHtml(location.hash)}">${t(other[1], lang)}</a>` : ''}`;
  $('demo').hidden = !$('demo').textContent;
  $('tabs').innerHTML = views.tabsView(page, lang);
  if (!state) {
    // Данные не пришли вовсе: вместо вечной загрузки говорим об этом.
    if (failed) $('app').innerHTML = `<p class="empty">${t('offline', lang)}</p>`;
    return;
  }
  const now = new Date();
  const fresh = visible();
  const data = themed({ ...fresh, players: roster(fresh.players) });
  // Страница клуба целиком берёт его цвета.
  const look = page === 'club' ? themeStyle(id) : page === 'player' ? themeStyle(state.players.find(p => p.id === id)?.clubId) : '';
  document.body.style.cssText = look;
  document.body.classList.toggle('clubbed', look !== '');
  const pages = {
    matches: () => views.matchesView(data, lang, now, id ?? 'all', favorites),
    table: () => views.tableView(data, lang, id),
    match: () => views.matchView(data, id, lang, now, tab),
    clubs: () => views.clubsView(data, lang, favorites, id),
    club: () => views.clubView(data, id, lang, now, favorites, tab),
    player: () => playerView(data, id, lang, now),
    compare: () => compareView(data, id, tab, lang),
    search: () => searchView(lang),
    news: () => views.newsView(data, lang),
    transfers: () => views.transfersView(data, id, lang),
  };
  let html = (pages[page] ?? pages.matches)();
  if (page === 'match' && votes && !sample && (!tab || tab === 'overview')
    && data.matches.find(m => m.id === id)?.status === 'scheduled') {
    if (!tallies.has(id)) loadTally(id);
    if (tallies.get(id)) html += voteView(id, tallies.get(id), votes.mine(id), lang);
  }
  $('app').dataset.page = Object.hasOwn(pages, page) ? page : 'matches';
  // Не перерисовываем без изменений, чтобы страница не дёргалась.
  if (html !== shown) {
    // Появление по очереди только при открытии страницы, а не при каждом обновлении счёта.
    $('app').classList.toggle('enter', location.hash !== shownHash);
    shownHash = location.hash;
    $('app').innerHTML = html;
    shown = html;
  }
  showSide();
  // Звёздочки в списках отмечаем после отрисовки.
  for (const pin of $('app').querySelectorAll('.pin')) {
    const on = favorites.includes(pin.dataset.fav);
    pin.textContent = on ? '★' : '☆';
    pin.setAttribute('aria-pressed', on);
  }
  // Поиск переписывает только список, чтобы поле ввода не теряло набранное.
  if (page === 'search') {
    $('q').value = query;
    $('found').innerHTML = searchResults(data, query, lang);
  }
  document.documentElement.lang = lang === 'kz' ? 'kk' : 'ru';
  $('lang').textContent = lang === 'ru' ? 'ҚАЗ' : 'РУС';
}

$('lang').addEventListener('click', () => {
  lang = lang === 'ru' ? 'kz' : 'ru';
  localStorage.setItem('kpl-lang', lang);
  render();
});
$('app').addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.pin')) { e.preventDefault(); e.target.click(); }
});
$('app').addEventListener('input', e => {
  if (e.target.id !== 'q') return;
  query = e.target.value;
  $('found').innerHTML = searchResults(themed(visible()), query, lang);
});
$('app').addEventListener('change', e => {
  if (!e.target.dataset.compare) return;
  const [a, b] = ['a', 'b'].map(k => $('app').querySelector(`[data-compare=${k}]`).value);
  location.hash = `#/compare/${a}/${b}`;
});
function saveDay(id) {
  const data = themed(visible());
  const link = Object.assign(document.createElement('a'), { download: `${id}.ics`, href: URL.createObjectURL(new Blob([matchDay(data, data.matches.find(m => m.id === id), lang)], { type: 'text/calendar' })) });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
async function share(button) {
  try {
    if (navigator.share) return await navigator.share({ title: document.title, url: location.href });
    await navigator.clipboard.writeText(location.href);
    button.textContent = t('copied', lang);
    setTimeout(() => { button.textContent = t('share', lang); }, 2000);
  } catch { /* человек закрыл окно «Поделиться» */ }
}
$('app').addEventListener('click', e => {
  const cal = e.target.closest('[data-cal]')?.dataset.cal;
  if (cal) return saveDay(cal);
  if (e.target.closest('[data-share]')) return share(e.target.closest('[data-share]'));
  const side = e.target.closest('[data-side]')?.dataset.side;
  if (side) { picked = side; return showSide(); }
  const tv = e.target.closest('[data-tv]')?.dataset.tv;
  if (tv) {
    const data = themed(visible());
    return tvShow(data, data.matches.find(m => m.id === tv), lang).forEach(celebrate);
  }
  const pick = e.target.closest('[data-pick]')?.dataset.pick;
  if (pick) {
    const match = e.target.closest('.vote').dataset.match;
    votes.cast(match, pick).then(() => loadTally(match)).catch(() => alert(t('offline', lang)));
    return;
  }
  const id = e.target.closest('[data-fav]')?.dataset.fav;
  if (!id) return;
  // Звёздочка лежит внутри ссылки на матч: переход не нужен.
  e.preventDefault();
  favorites = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
  localStorage.setItem('kpl-fav', JSON.stringify(favorites));
  render();
});
addEventListener('hashchange', e => {
  // Переключение вкладок того же матча или клуба не прыгает наверх.
  const same = url => /#\/(match|club)\/[^/]+|#\/compare|#\/clubs/.exec(url)?.[0];
  const stay = same(e.newURL) && same(e.newURL) === same(e.oldURL);
  let done = false;
  const show = () => { done = true; if (!stay) scrollTo(0, 0); render(); };
  if (stay || !document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return show();
  // Эмблема, на которую нажали, перелетает в шапку клуба.
  const flying = pressed?.isConnected && location.hash.startsWith('#/club/') ? pressed : null;
  if (flying) {
    for (const el of document.querySelectorAll('.clubhead .crest.xl')) el.style.viewTransitionName = 'none';
    flying.style.viewTransitionName = 'crest';
  }
  const move = document.startViewTransition(show);
  // На медленном телефоне страница важнее красоты: не ждём кадр дольше 0,15 с.
  setTimeout(() => { if (!done) move.skipTransition(); }, 150);
  // Прерванный переход не ошибка: страница всё равно уже показана.
  for (const step of [move.ready, move.finished]) step.catch(() => {});
});
let pressed = null;
addEventListener('click', e => { pressed = e.target.closest?.('a[href^="#/club/"]')?.querySelector('.crest') ?? null; }, true);
setInterval(render, 15000);
// Запасное полное обновление; в скрытой вкладке не качаем.
setInterval(() => { if (!document.hidden) refresh(); }, 300000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
render();
refresh().then(() => store.subscribe(table => refresh(table ? [table] : undefined)));
