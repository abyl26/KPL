import { heightOf } from './insta.js';
import { roster, PLAYERS } from './squads.js';
import { bust } from './photos.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { createRestStore } from './store-rest.js';
import { playerCard } from './card.js';
import { oneAtATime, pollEvery } from './live.js';
import { readCache, writeCache } from './cache.js';
import { t } from './i18n.js';
import * as views from './views.js';
import { tellMark } from './world.js';
import { compareView } from './report.js';
import { matchDay, seasonCalendar } from './fans.js';
import { fanView } from './hub.js';
import { playerView, searchView, searchResults } from './profile.js';
import { goalView, newMoments, momentView, createGoalShow } from './goals.js';
import { tvShow } from './tv.js';
import { themed, themeStyle } from './themes.js';
import { demoState, useSample } from './demo.js';
import { voteView, createVotes } from './vote.js';
import { pickMine } from './home.js';
import { whatIfView, bump, fillRound, cleanPicks, applyPicks } from './whatif.js';
import { createFanRatings, fanRateView, sampleTotals } from './fanrate.js';
import { playerStats } from './domain.js';
import { helloView, seeHello } from './brand.js';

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
const fanRatings = SUPABASE_URL ? createFanRatings(SUPABASE_URL, SUPABASE_KEY) : null;
const totals = new Map(), sampleSent = new Set();
function loadTotals(id) {
  totals.set(id, totals.get(id) ?? null);
  fanRatings.totals(id).then(x => { totals.set(id, x); render(); }).catch(() => {});
}
// Ползунки ещё не отправленных оценок переживают обновление страницы.
let draft = { match: null, marks: {}, best: null };
function showDraft() {
  const form = $('app').querySelector('.fan-rate');
  if (!form) return;
  if (draft.match !== form.dataset.match) draft = { match: form.dataset.match, marks: {}, best: null };
  for (const input of form.querySelectorAll('[data-mark]')) {
    const n = draft.marks[input.dataset.mark];
    if (n) input.value = n;
    input.closest('li').classList.toggle('set', n > 0);
    input.closest('li').querySelector('output').textContent = n ? n.toFixed(1) : '–';
  }
  for (const star of form.querySelectorAll('[data-best]')) star.setAttribute('aria-pressed', star.dataset.best === draft.best);
  const send = form.querySelector('[data-send]');
  if (send) send.disabled = !Object.keys(draft.marks).length;
}
const read = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) ?? empty; } catch { return empty; } };
// Счёт из «Что если?»: у примера и настоящего сезона свои.
const ifKey = () => useSample(location.search, state) ? 'kpl-if-sample' : 'kpl-if';
let stage = null;
let hello = seeHello(localStorage);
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
// ?goal=shakhter показывает вспышку другого клуба, ?moments особые кадры.
const asks = new URLSearchParams(location.search);
let preview = asks.has('goal'), special = asks.has('moments');

function showPreview() {
  const asked = asks.get('goal'), home = state?.clubs.some(c => c.id === asked) ? asked : 'kairat', away = home === 'aktobe' ? 'kairat' : 'aktobe';
  if (!preview || !state?.clubs.some(c => c.id === home)) return;
  preview = false;
  const hero = state.players.find(p => p.clubId === home && PLAYERS[p.id]?.[0] === 'FW' && bust(p.id));
  celebrate(goalView({ ...themed(state), players: [{ ...hero, id: hero?.id ?? 'demo', name: `${hero?.name ?? ''} (${t('example', lang)})`.trim() }] },
    { event: { type: 'goal', playerId: hero?.id ?? 'demo', minute: 23 }, match: { homeId: home, awayId: away },
      before: { home: 0, away: 0 }, after: { home: 1, away: 0 }, scorerId: home }, lang));
}

function showSpecial() {
  const squad = state?.players.filter(p => p.clubId === 'kairat' && bust(p.id)) ?? [];
  if (!special || squad.length < 3) return;
  special = false;
  const men = squad.map((p, i) => i < 3 ? { ...p, name: `${p.name} (${t('example', lang)})` } : p), hero = men.find(p => PLAYERS[p.id]?.[0] === 'FW') ?? men[0];
  const match = { id: 'demo', homeId: 'kairat', awayId: 'aktobe', ratings: {} };
  const events = [12, 55, 89].map((minute, i) => ({ id: `d${i}`, matchId: 'demo', clubId: 'kairat', playerId: hero.id, type: 'goal', minute }));
  const world = { ...themed(state), players: [...men.map(p => p.id === hero.id && !p.name.includes('(') ? { ...p, name: `${p.name} (${t('example', lang)})` } : p), ...state.players.filter(p => p.clubId !== 'kairat')], events };
  const goal = (i, tally) => ({ event: events[i], match, before: { home: i, away: 1 }, after: { home: i + 1, away: 1 }, scorerId: 'kairat', tally });
  for (const m of [goal(1, 2), goal(2, 3), { event: { ...events[0], type: 'missed', minute: 74 }, match }, { phase: 'half', match }, { phase: 'full', match }, { phase: 'best', match, playerId: hero.id, mark: 9.1 }]) celebrate(momentView(world, m, lang));
}

// Выбранные команда и показатель переживают обновление счёта.
let picked = 'home', lens = 'rating';
function showSide() {
  const box = $('app').querySelector('.teams');
  if (!box) return;
  box.dataset.view = lens;
  for (const button of box.querySelectorAll('[data-lens]')) button.setAttribute('aria-pressed', button.dataset.lens === lens);
  if (!box.querySelector('.switch')) return;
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

// Раскрытая строка таблицы переживает обновление счёта.
let openRow = null;
function showRow() {
  for (const button of $('app').querySelectorAll('[data-row]')) {
    const open = button.dataset.row === openRow;
    button.setAttribute('aria-expanded', open);
    document.getElementById(`row-${button.dataset.row}`).hidden = !open;
  }
}

// При сбое связи остаются последние загруженные данные и видна пометка.
async function reload(only) {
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
  showSpecial();
}
const refresh = oneAtATime(reload);

// Установка на телефон: кнопка там, где браузер это умеет, для айфона подсказка.
let installer = null;
const installWay = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone ? null
  : installer ? 'button' : /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; render(); });
addEventListener('appinstalled', () => { installer = null; render(); });
// Фото источника не открылось: остаётся эмблема клуба под ним.
addEventListener('message', e => {
  if (e.origin !== 'https://www.instagram.com') return;
  const tall = heightOf(e.data), frame = tall && [...document.querySelectorAll('.gram iframe')].find(f => f.contentWindow === e.source);
  if (frame) frame.style.height = `${tall}px`;
});
addEventListener('error', e => { if (e.target.matches?.('.far')) e.target.remove(); }, true);
// Без интернета приложение открывается из памяти телефона.
if (SUPABASE_URL && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

function render() {
  const [, page = 'matches', id = null, tab] = location.hash.split('/');
  const sample = useSample(location.search, state);
  const note = failed ? t('offline', lang) : stale ? t('updating', lang) : sample ? t('sample', lang) : SUPABASE_URL ? '' : t('demo', lang);
  // Переключатель тестовых результатов; пропадёт сам, когда начнётся настоящий сезон.
  const other = sample ? ['?real', 'showReal'] : state && useSample('', state) ? ['?', 'showSample'] : null;
  $('demo').innerHTML = `${note ? `<span>${note}</span>` : ''}${other ? `<a href="./${other[0]}${views.escapeHtml(location.hash)}">${t(other[1], lang)}</a>` : ''}`;
  // В играх счёта нет, пометка о тестовых матчах там лишняя.
  $('demo').hidden = !$('demo').textContent || GAMES.includes(page) && !failed;
  $('tabs').innerHTML = views.tabsView(page, lang);
  $('hello').hidden = !hello || page !== 'matches' || id !== null; $('hello').innerHTML = hello ? helloView(lang) : '';
  $('foot').textContent = t('footNote', lang);
  document.querySelector('.logo span').firstChild.data = lang === 'kz' ? 'ҚПЛ ' : 'КПЛ ';
  if (!state) {
    // Данные не пришли вовсе: вместо вечной загрузки говорим об этом.
    if (failed) $('app').innerHTML = `<p class="empty">${t('offline', lang)}</p>`;
    return;
  }
  const now = new Date();
  const fresh = visible();
  const data = themed({ ...fresh, players: roster(fresh.players) });
  const mine = pickMine(localStorage.getItem('kpl-mine'), favorites, data.clubs);
  // Цвета клуба живут на его странице и у его игроков. Остальной сайт всегда в наших цветах, чтобы его узнавали.
  const look = page === 'club' ? themeStyle(id) : page === 'player' ? themeStyle(state.players.find(p => p.id === id)?.clubId) : '';
  document.body.style.cssText = look;
  if (sample && page === 'matches' && !id) $('demo').insertAdjacentHTML('beforeend', `<nav>${[['before', 'stBefore'], ['live', 'stLive'], ['after', 'stAfter']].map(([k, label]) => `<button type="button" data-stage="${k}" aria-pressed="${k === (stage ?? 'live')}">${t(label, lang)}</button>`).join('')}</nav>`);
  document.body.classList.toggle('clubbed', look !== '');
  const pages = {
    matches: () => views.matchesView(data, lang, now, id ?? 'all', favorites, mine, sample ? stage : null),
    table: () => views.tableView(data, lang, id, id === 'whatif' ? whatIfView(data, lang, read(ifKey(), {}), Number(tab?.slice(1))) : '', tab),
    match: () => views.matchView(data, id, lang, now, tab, ratesOf(data, id, sample)),
    clubs: () => views.clubsView(data, lang, favorites, id),
    club: () => views.clubView(data, id, lang, now, favorites, tab ?? 'overview', mine),
    player: () => playerView(data, id, lang, now, tab ?? 'overview'),
    compare: () => compareView(data, id, tab, lang),
    search: () => searchView(lang),
    fan: () => fanView(data, lang, now, { mine, install: installWay() }),
    posts: () => posts ? posts.postsView(themed(state), lang, now) : (import('./posts.js').then(m => { posts = m; render(); }), `<p class="loading" role="status"><i aria-hidden="true"></i>${t('storyWait', lang)}</p>`),
    ...Object.fromEntries(GAMES.map(k => [k, () => play(k)])),
    news: () => views.newsView(data, lang, id),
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
    // Открытая вкладка всегда на виду, даже если ряд длиннее экрана.
    for (const on of $('app').querySelectorAll('.chips > .on')) { const row = on.parentElement; row.scrollLeft += on.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - on.offsetWidth) / 2; }
  }
  showSide();
  showRow();
  showDraft();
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

// Игры подгружаем, только когда их открыли.
const GAMES = ['games', 'guess', 'eleven', 'rating', 'path'];
let games = null;
function play(kind) {
  if (games) return games[kind]();
  Promise.all([import('./games.js'), import('./daily.js')]).then(([m, d]) => {
    const ways = { data: () => { const s = visible(); return themed({ ...s, players: roster(s.players) }); }, lang: () => lang, render, draw: drawEleven }, a = m.createGames(ways), b = d.createDaily(ways);
    games = { ...b, ...a, input: el => a.input(el) || b.input(el), click: el => a.click(el) || b.click(el), leave() { a.leave(); b.leave(); } };
    render();
  }).catch(() => {});
  return `<p class="loading" role="status"><i aria-hidden="true"></i>${t('storyWait', lang)}</p>`;
}
// Таймер до новых загадок идёт, пока раздел открыт.
setInterval(() => { if (location.hash === '#/games') render(); }, 60000);
async function drawEleven(team) {
  const box = $('story');
  box.innerHTML = `<p class="loading" role="status"><i aria-hidden="true"></i>${t('storyWait', lang)}</p>`; box.showModal();
  try { showPicture(box, await (await import('./story.js')).makeStory('eleven', themed(state), { team, lang }), 'kpl-eleven.png'); } catch { pictureFailed(box); }
}

function ratesOf(data, id, sample) {
  const match = data.matches.find(m => m.id === id);
  if (match?.status !== 'finished') return '';
  if (sample) return fanRateView(data, match, sampleTotals(match), sampleSent.has(id), lang);
  if (!fanRatings) return '';
  if (!totals.has(id)) loadTotals(id);
  return totals.get(id) ? fanRateView(data, match, totals.get(id), fanRatings.sent(id), lang) : '';
}

// Пост для Instagram: та же рамка просмотра, что у сторис. Берём настоящие данные, а не тестовый сезон.
let posts = null;
async function post(button) {
  const box = $('story'), { post: kind, id, size } = button.dataset;
  box.innerHTML = `<p class="loading" role="status"><i aria-hidden="true"></i>${t('storyWait', lang)}</p>`; box.showModal();
  try { showPicture(box, await posts.makePost(kind, themed(state), { id, size, lang }), `kpl-${kind}${kind === 'club' ? `-${id}` : ''}.png`); } catch { pictureFailed(box); }
}
async function copyText(button) {
  const old = button.textContent;
  try { await navigator.clipboard.writeText(button.dataset.copy); button.textContent = lang === 'kz' ? 'Көшірілді' : 'Скопировано'; } catch { button.textContent = lang === 'kz' ? 'Көшірілмеді' : 'Не получилось'; }
  setTimeout(() => { button.textContent = old; }, 1800);
}

function showPicture(box, blob, name) {
  const file = new File([blob], name, { type: 'image/png' }), url = URL.createObjectURL(blob);
  box.innerHTML = `<img src="${url}" alt="${t('story', lang)}"><div>${navigator.canShare?.({ files: [file] }) ? `<button type="button" class="go" data-send-file>${t('share', lang)}</button>` : ''}<a class="go" href="${url}" download="${file.name}">${t('save', lang)}</a><button type="button" data-close>${t('close', lang)}</button></div>`;
  box.querySelector('[data-send-file]')?.addEventListener('click', () => navigator.share({ files: [file] }).catch(() => {}));
  box.addEventListener('close', () => URL.revokeObjectURL(url), { once: true });
}
const pictureFailed = box => { box.innerHTML = `<p>${t('storyFail', lang)}</p><div><button type="button" data-close>${t('close', lang)}</button></div>`; };

// Картинка для сторис: рисуем, показываем, дальше человек делится или сохраняет.
async function story(button) {
  const box = $('story'), { story: kind, id } = button.dataset, data = themed(visible()), sample = useSample(location.search, state);
  const mine = pickMine(localStorage.getItem('kpl-mine'), favorites, data.clubs);
  box.innerHTML = `<p class="loading" role="status"><i aria-hidden="true"></i>${t('storyWait', lang)}</p>`;
  box.showModal();
  try {
    const { makeStory, playerNumbers, cardFacts } = await import('./story.js');
    const match = data.matches.find(m => m.id === id), player = data.players.find(p => p.id === id);
    const picks = kind === 'table' ? cleanPicks(data, read(ifKey(), {})) : {}, own = Object.keys(picks).length > 0;
    const side = $('app').querySelector('.teams')?.dataset.show ?? 'home';
    const s = player && playerStats(id, data.matches, data.events, data.lineups);
    const last26 = player && (await import('./sofa.js')).SOFA[id];
    const blob = await makeStory(kind, kind === 'table' ? applyPicks(data, picks) : data, { match, player, own, lang, round: Number(id), sample: sample && !(player && (!s.played || cardFacts(id, lang).numbers.length))
      && !(kind === 'round' && data.matches.every(m => m.round !== Number(id) || m.status === 'scheduled')), mine: mine === '-' ? null : mine,
      clubId: match && (side === 'away' ? match.awayId : match.homeId),
      stats: player && playerNumbers(id, s, last26 && { games: last26[6], goals: last26[8] }, lang) });
    showPicture(box, blob, `kpl-${kind}.png`);
  } catch {
    pictureFailed(box);
  }
}
$('story').addEventListener('click', e => { if (e.target === $('story') || e.target.closest('[data-close]')) $('story').close(); });
$('hello').addEventListener('click', e => { if (!e.target.closest('[data-hello]')) return; hello = false; localStorage.setItem('kpl-hello', '3'); $('hello').hidden = true; });
$('demo').addEventListener('click', e => { if (e.target.dataset.stage) { stage = e.target.dataset.stage; render(); } });

$('lang').addEventListener('click', () => {
  lang = lang === 'ru' ? 'kz' : 'ru';
  localStorage.setItem('kpl-lang', lang);
  render();
});
$('app').addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.pin')) { e.preventDefault(); e.target.click(); }
});
$('app').addEventListener('input', e => {
  if (e.target.dataset.mark) { draft.marks[e.target.dataset.mark] = Number(e.target.value); return showDraft(); }
  if (games?.input(e.target)) return;
  if (e.target.id !== 'q') return;
  query = e.target.value;
  $('found').innerHTML = searchResults(themed(visible()), query, lang);
});
$('app').addEventListener('change', e => {
  if (!e.target.dataset.compare) return;
  const [a, b] = ['a', 'b'].map(k => $('app').querySelector(`[data-compare=${k}]`).value);
  location.hash = `#/compare/${a}/${b}`;
});
function saveFile(name, text) {
  const link = Object.assign(document.createElement('a'), { download: name, href: URL.createObjectURL(new Blob([text], { type: 'text/calendar' })) });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
const saveDay = id => { const data = themed(visible()); saveFile(`${id}.ics`, matchDay(data, data.matches.find(m => m.id === id), lang)); };
async function share(button) {
  try {
    if (navigator.share) return await navigator.share({ title: document.title, url: location.href });
    await navigator.clipboard.writeText(location.href);
    button.textContent = t('copied', lang);
    setTimeout(() => { button.textContent = t('share', lang); }, 2000);
  } catch { /* человек закрыл окно «Поделиться» */ }
}
// Нажатие на игрока в расстановке открывает карточку; с Ctrl или в новой вкладке ссылка работает как обычно.
$('card').addEventListener('click', e => { if (e.target === $('card') || e.target.closest('[data-close], a')) $('card').close(); });
addEventListener('click', e => { for (const box of document.querySelectorAll('details.extra[open]')) if (!box.contains(e.target) || e.target.closest('.tools')) box.open = false; });
$('app').addEventListener('click', e => {
  const man = e.target.closest('.teams a.dot');
  if (man && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    const data = themed(visible()), match = data.matches.find(m => m.id === location.hash.split('/')[2]);
    const html = match ? playerCard(data, match, man.hash.split('/')[2], lang) : '';
    if (html) { e.preventDefault(); $('card').innerHTML = html; $('card').showModal(); }
    return;
  }
  // Строка таблицы открывается нажатием в любом месте.
  const line = e.target.closest('.standings tr:has([data-row])')?.querySelector('[data-row]').dataset.row;
  if (line) { openRow = openRow === line ? null : line; return showRow(); }
  const cal = e.target.closest('[data-cal]')?.dataset.cal;
  if (cal) return saveDay(cal);
  const whole = e.target.closest('[data-calall]')?.dataset.calall;
  if (whole) return saveFile(`kpl-${whole}.ics`, seasonCalendar(themed(visible()), whole, lang));
  if (e.target.closest('[data-install]')) { installer?.prompt(); installer = null; return render(); }
  if (e.target.closest('[data-share]')) return share(e.target.closest('[data-share]'));
  if (e.target.closest('[data-told]')) return tellMark(e.target.closest('[data-told]'));
  if (games?.click(e.target)) return;
  const drawn = e.target.closest('[data-story]');
  if (drawn) return story(drawn);
  if (e.target.closest('[data-post]')) return post(e.target.closest('[data-post]'));
  if (e.target.closest('[data-copy]')) return copyText(e.target.closest('[data-copy]'));
  const club = e.target.closest('[data-mine]')?.dataset.mine;
  if (club !== undefined) {
    // Пустое значение: сменить клуб, значит спросить заново.
    if (club) localStorage.setItem('kpl-mine', club); else { localStorage.removeItem('kpl-mine'); favorites = favorites.filter(id => !state.clubs.some(c => c.id === id)); localStorage.setItem('kpl-fav', JSON.stringify(favorites)); }
    render();
    if (club && club !== '-') scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const tap = e.target.closest('[data-bump]')?.dataset.bump, fill = e.target.closest('[data-fill]')?.dataset.fill;
  if (tap || fill) {
    let picks = read(ifKey(), {});
    if (tap) { const i = tap.lastIndexOf(':'), side = tap.slice(i + 1); picks = bump(picks, tap.slice(0, i), side === 'x' ? null : Number(side)); }
    else if (fill === 'none') picks = {};
    else for (const round of fill === 'all' ? new Set(visible().matches.map(m => m.round)) : [Number(fill)]) picks = fillRound(visible(), picks, round);
    localStorage.setItem(ifKey(), JSON.stringify(picks));
    render();
    // Кнопка перерисована: возвращаем на неё фокус для клавиатуры.
    if (tap) $('app').querySelector(`[data-bump="${tap}"]`)?.focus({ preventScroll: true });
    return;
  }
  const top = e.target.closest('[data-best]')?.dataset.best;
  if (top) { draft.best = draft.best === top ? null : top; if (draft.best) draft.marks[top] ??= 8; return showDraft(); }
  const send = e.target.closest('[data-send]')?.dataset.send;
  if (send) {
    if (useSample(location.search, state)) { sampleSent.add(send); return render(); }
    e.target.disabled = true;
    fanRatings.send(send, draft.marks, draft.best).then(() => { loadTotals(send); render(); }).catch(() => { showDraft(); alert(t('offline', lang)); });
    return;
  }
  const side = e.target.closest('[data-side]')?.dataset.side;
  if (side) { picked = side; return showSide(); }
  const seen = e.target.closest('[data-lens]')?.dataset.lens;
  if (seen) { lens = seen; return showSide(); }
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
  const same = url => /#\/(match|club|player)\/[^/]+|#\/compare|#\/clubs|#\/table\/whatif/.exec(url)?.[0];
  const stay = same(e.newURL) && same(e.newURL) === same(e.oldURL);
  let done = false;
  const show = () => { done = true; if (!stay) { games?.leave(); scrollTo(0, 0); } render(); };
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
let live = null, checked = Date.now(), whole = Date.now();
// Запасной путь к счёту, если живой связи нет; в скрытой вкладке не качаем.
setInterval(() => {
  const now = Date.now();
  if (document.hidden || now - checked < pollEvery(state, live?.up?.() ?? false, new Date(now))) return;
  checked = now;
  if (!state || stale || now - whole >= 300000) { whole = now; refresh(); } else refresh(['matches', 'events', 'lineups']);
}, 2000);
const wake = () => { if (!document.hidden) { live?.wake?.(); checked = Date.now(); refresh(); } };
document.addEventListener('visibilitychange', wake);
addEventListener('online', wake);
render();
refresh();
live = store.subscribe(tables => refresh(Array.isArray(tables) ? tables : undefined));

// Высота шапки нужна липким вкладкам; маленький счёт появляется, когда табло ушло вверх.
const bar = document.querySelector('.top');
new ResizeObserver(() => document.documentElement.style.setProperty('--bar', `${bar.offsetHeight}px`)).observe(bar);
const past = () => document.body.classList.toggle('scrolled', ($('app').querySelector('.under')?.previousElementSibling?.getBoundingClientRect().bottom ?? 1e4) < bar.offsetHeight);
addEventListener('scroll', past, { passive: true });
