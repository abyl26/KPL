import { WORLD, living, guide } from './world.js';
import { clubStats } from './clubstats.js';
import { THEMES, themeStyle } from './themes.js';
import { climb, score, standings, form, ranking, headToHead } from './domain.js';
import { numbers } from './profile.js';
import { formatKickoff, liveMinute, sortForList } from './time.js';
import { t } from './i18n.js';
import { land } from './profile.js';
import { deep } from './deep.js';
import { face, spotNames } from './report.js';
import { coachFace } from './coach.js';
import { clubNumbers, roundReport, roundEleven, rivals, duelPreview, matchTools } from './fans.js';
import { CRESTS } from './crests.js';
import { pitch, dream } from './pitch.js';
import { best, bestEleven, rate, season, sofaNote } from './rating.js';
import { SOFA } from './sofa.js';
import { STATS } from './stats.js';
import { photo, bust, chest, head as portrait, figure } from './photos.js';
import { CLUB_INFO, TABLE_2026, SCORERS_2026, ASSISTS_2026 } from './info.js';
import { PLAYERS, COACHES } from './squads.js';
import { HISTORY, PLACES } from './history.js';
import { postOf, clubOfPost, postView } from './insta.js';
import { cover, pictured, largeShot, newsSubject, newsClubs } from './covers.js';
import { SOUL } from './soul.js';
import { ART } from './clubart.js';
import { SHOTS, FOCUS, GALLERY } from './shots.js';
import { NEWS_PHOTOS, GONE, ARRIVED } from './newsphotos.js';
import { plate, duelColors } from './plate.js';
import { leagueMap, roadFacts, tripLine } from './map.js';
import { chooseClub, myClub } from './home.js';
import { YEARS, pastSeason, championsView, versus, clubYears, oldBadge } from './past.js';
import { leadersView, movesView, clubNewsView } from './clubplus.js';

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ENTITIES[c]);
const h = escapeHtml;

export function safeUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch { return null; }
}

const color = c => /^#[0-9a-f]{6}$/i.test(c ?? '') ? c : '#888888';
const byId = (list, id) => list.find(x => x.id === id);
const empty = lang => `<p class="empty">${t('empty', lang)}</p>`;
const notFound = lang => `<p class="empty">${t('notFound', lang)}</p>`;
const source = (u, lang) => safeUrl(u)
  ? `<a class="source" href="${h(safeUrl(u))}" target="_blank" rel="noopener">${t('source', lang)}</a>` : '';

// Откуда новость: имя сайта и ссылка на оригинал.
const siteOf = u => { const url = safeUrl(u); return url ? new URL(url).hostname.replace(/^www\./, '') : ''; };
const original = (u, lang) => safeUrl(u) ? `<a class="source" href="${h(safeUrl(u))}" target="_blank" rel="noopener">${t('readAt', lang)} ${h(siteOf(u))}</a>` : '';
const titled = n => safeUrl(n.sourceUrl) ? `<a href="${h(safeUrl(n.sourceUrl))}" target="_blank" rel="noopener">${h(n.title)}</a>` : h(n.title);

// Тёмные буквы на светлом щите, белые на тёмном.
const ink = hex => {
  const [r, g, bl] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + bl * 0.114 > 150 ? '#10202f' : '#ffffff';
};

export function crest(club, size = '') {
  if (club && CRESTS.has(club.id)) return `<img class="crest ${size}" src="img/crests/${h(club.id)}.png" alt="">`;
  const bg = color(club?.color);
  return `<i class="crest shield ${size}" style="background:${bg};color:${ink(bg)}">${h(club?.short ?? '')}</i>`;
}

// Заставка раздела: снимок, знак лиги и название, как титр перед эфиром.
export const banner = (title, id, lang, face = '') => `<header class="banner" style="${themeStyle(id)}">`
  + (face ? `<img class="sign" src="img/crests/${h(id)}.png" alt="">` : SHOTS[`${id}-hero`] ? `<img class="view" src="img/shots/${h(id)}-hero.webp" alt="" style="object-position:${FOCUS[id]}">` : '')
  + `${face ? `<img class="man" src="${face}" alt="">` : ''}<b class="tv-mark">КПЛ</b><h1>${t(title, lang)}</h1></header>`;

export function badge(club, lang, marks = '') {
  return `<span class="club">${crest(club)}<span class="name">${h(club?.name[lang] ?? '?')}</span>${marks}</span>`;
}

// Середина строки: время до игры, счёт во время и после неё.
function centre(match, goals, lang, now) {
  if (goals) {
    const minute = liveMinute(match, now);
    const note = match.status === 'live' ? (minute.kind === 'half' ? t('half', lang) : h(minute.text)) : '';
    const over = match.status === 'finished' ? `<small class="ft">${t('ft', lang)}</small>` : '';
    return `<b class="g">${goals.home}</b><i>:</i><b class="g">${goals.away}</b>${note ? `<small class="live">${note}</small>` : ''}${over}`;
  }
  if (match.status === 'postponed') return `<small>${t('postponed', lang)}</small>`;
  const { time, day } = formatKickoff(match.kickoff, lang);
  // Полночь означает, что точное время ещё не объявлено.
  return time === '00:00' ? `<b class="kickday">${day}</b>` : `<b class="time">${time}</b>`;
}

const reds = (state, match, clubId) => state.events
  .filter(e => e.matchId === match.id && e.clubId === clubId && e.type === 'red')
  .map(() => '<em class="rc"></em>').join('');

const started = match => match.status === 'live' || match.status === 'finished';

export function matchCard(state, match, lang, now) {
  const goals = started(match) ? score(match, state.events) : null;
  const side = (key, other) => {
    const id = match[`${key}Id`];
    const club = byId(state.clubs, id);
    const lost = match.status === 'finished' && goals[key] < goals[other] ? ' lost' : '';
    return `<span class="team ${key}${lost}">${crest(club)}<span class="name">${h(club?.name[lang] ?? '?')}</span>${reds(state, match, id)}</span>`;
  };
  return `<a class="card match ${h(match.status)}" href="#/match/${h(match.id)}" style="--home:${color(byId(state.clubs, match.homeId)?.color)};--away:${color(byId(state.clubs, match.awayId)?.color)}">`
    + side('home', 'away') + `<span class="mark">${centre(match, goals, lang, now)}</span>` + side('away', 'home')
    + `<span class="pin" role="button" tabindex="0" data-fav="${h(match.id)}" aria-label="${t('favorite', lang)}">☆</span></a>`;
}

// Матчи по дням: дата один раз заголовком, а не в каждой строке.
function byDay(state, matches, lang, now, dated = true) {
  let last = '';
  return matches.map(m => {
    const { date } = formatKickoff(m.kickoff, lang);
    const head = !dated || date === last ? '' : `<h3 class="day">${h(date)}</h3>`;
    last = date;
    return head + matchCard(state, m, lang, now);
  }).join('');
}

const ICON_PATHS = {
  matches: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  table: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  clubs: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  games: '<path d="M7 7h10a5 5 0 015 5l-1 5a2 2 0 01-3.6 1L15 15H9l-2.4 3A2 2 0 013 17l-1-5a5 5 0 015-5zM7.5 9.5v4M5.5 11.5h4M15.5 11h.01M17.5 13h.01"/>',
  news: '<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h4"/>',
  fan: '<path d="M12 4l2.5 5 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z"/>',
};

const HOME = { transfers: 'news', guess: 'games', eleven: 'games', rating: 'games', path: 'games' };
export const tabsView = (page, lang) => Object.entries(ICON_PATHS).map(([p, path]) =>
  `<a href="#/${p}" class="${p === (HOME[page] ?? page) ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>${t(p, lang)}</a>`).join('');

// Номер календарного дня в Казахстане (UTC+5).
const day = value => Math.floor((new Date(value).getTime() + 5 * 3600000) / 86400000);

function plural(n, lang) {
  if (lang === 'kz') return t('dayMany', lang);
  const tail = n % 100;
  if (tail > 10 && tail < 20) return t('dayMany', lang);
  return t(n % 10 === 1 ? 'dayOne' : n % 10 >= 2 && n % 10 <= 4 ? 'dayFew' : 'dayMany', lang);
}

// Места прошлого сезона; новички лиги в конце.
const rank = id => { const i = TABLE_2026.findIndex(r => r[0] === id); return i < 0 ? TABLE_2026.length : i; };

// Афиша: матч избранного клуба, а без него самый сильный матч ближайшего тура.
// Новички, у которых есть фото в новом клубе.
// Вход в игры с главной.
const playLinks = lang => `<nav class="play"><a href="#/guess"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-7 8-7s8 2 8 7"/></svg>${t('fGuess', lang)}<small>${t('fGuessHint', lang)}</small></a>`
  + `<a href="#/eleven"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16v18H4zM4 12h16"/><circle cx="12" cy="12" r="3"/></svg>${t('fEleven', lang)}<small>${t('fElevenHint', lang)}</small></a></nav>`;

function newcomers(state, lang) {
  const cards = [...state.transfers].sort((a, b) => b.date.localeCompare(a.date)).flatMap(x => {
    const club = state.clubs.find(c => c.name.ru === x.to || c.name.kz === x.to);
    const player = club && state.players.find(p => p.clubId === club.id && p.name === x.playerName);
    const src = player && bust(player.id);
    return src ? [`<a href="#/player/${h(player.id)}" style="${themeStyle(club.id)};--kit:${color(club.color)}"><img src="${src}" alt="" loading="lazy">`
      + `<b>${h(player.name)}</b><small>${crest(club)} ${h(club.name[lang])}</small></a>`] : [];
  }).slice(0, 14);
  return cards.length ? `<section class="newcomers"><h2><a href="#/transfers">${t('newcomers', lang)}</a></h2><div>${cards.join('')}</div></section>` : '';
}

// Лента без повторов: своя заметка без фото уступает новости источника о том же игроке.
function feed(state) {
  const list = state.news.filter(n => !postOf(n.sourceUrl)).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const hero = n => newsSubject({ title: n.title, body: '' }, state).player?.id;
  const told = list.filter(n => n.id.startsWith('auto-') && pictured(n)).map(n => [hero(n), Date.parse(n.publishedAt)]).filter(([id]) => id);
  return list.filter(n => pictured(n) || n.id.startsWith('auto-') || !told.some(([id, at]) => Math.abs(at - Date.parse(n.publishedAt)) < 3 * 86400000 && id === hero(n)));
}

function headlines(state, lang) {
  const list = feed(state).slice(0, 6);
  return list.length ? `<section class="headlines"><h2><a href="#/news">${t('latestNews', lang)}</a></h2>`
    + list.map(n => `<a href="#/news">${cover(n, state)}<span><b>${h(n.title)}</b><small>${h(formatKickoff(n.publishedAt, lang).date)}, ${h(siteOf(n.sourceUrl))}</small></span></a>`).join('') + '</section>' : '';
}

// Идущий матч крупно: эмблемы, счёт и минута.
function onAir(state, match, lang, now) {
  const [home, away] = [match.homeId, match.awayId].map(id => byId(state.clubs, id));
  const side = club => `<span>${crest(club, 'xl')}<b>${h(club?.name[lang] ?? '?')}</b></span>`;
  const goals = score(match, state.events);
  const minute = liveMinute(match, now);
  return `<section class="countdown onair" style="--home:${color(home?.color)};--away:${color(away?.color)}">${split(match)}`
    + `<a class="duel" href="#/match/${h(match.id)}">${side(home)}<i class="now">${goals.home} : ${goals.away}</i>${side(away)}</a>`
    + `<p><em>${minute.kind === 'half' ? t('half', lang) : h(minute.text)}</em></p>${lastEvents(state, match)}</section>`;
}

// Верх главной зависит от дня: идёт матч, только что сыграли или ждём следующий.
// stage показывает нужное состояние на тестовом сезоне: before, live или after.
function top(state, lang, now, favorites, mine, stage) {
  const fan = mine && mine !== '-' ? [mine, ...favorites] : favorites, own = m => fan.some(id => m.homeId === id || m.awayId === id);
  const first = list => (mine && list.find(m => m.homeId === mine || m.awayId === mine)) || list.find(own);
  const live = sortForList(state.matches.filter(m => m.status === 'live'));
  const over = state.matches.filter(m => m.status === 'finished' && (stage === 'after' || day(now) - day(m.kickoff) <= 1 && day(now) >= day(m.kickoff)))
    .sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff));
  const latest = over.filter(m => m.round === over[0].round);
  const recent = first(over) ?? [...latest].sort((a, b) => rank(a.homeId) + rank(a.awayId) - rank(b.homeId) - rank(b.awayId))[0];
  const head = live.length && (!stage || stage === 'live') ? onAir(state, first(live) ?? live[0], lang, now)
    : recent && stage !== 'before' ? afterMatch(state, recent, lang)
    : countdown(state, lang, now, fan);
  return head;
}

const lastName = p => h(p?.name.split(' ').at(-1) ?? '');

// После матча: счёт, авторы голов и лучший игрок.
function afterMatch(state, match, lang) {
  const [home, away] = [match.homeId, match.awayId].map(id => byId(state.clubs, id)), goals = score(match, state.events);
  const side = club => `<span>${crest(club, 'xl')}<b>${h(club?.name[lang] ?? '?')}</b></span>`;
  const [id, mark] = Object.entries(match.ratings ?? {}).sort((a, b) => b[1] - a[1])[0] ?? [], man = byId(state.players, id);
  return `<section class="countdown after" style="--home:${color(home?.color)};--away:${color(away?.color)}">${split(match)}`
    + `<a class="duel" href="#/match/${h(match.id)}">${side(home)}<i class="now">${goals.home} : ${goals.away}</i>${side(away)}</a><p class="when">${t('round', lang)} ${h(match.round)}, ${h(formatKickoff(match.kickoff, lang).date)}</p>${scorersLine(state, match)}`
    + (man ? `<a class="best-man" href="#/player/${h(man.id)}">${face(man.id)}<span><small>${t('bestMan', lang)}</small><b>${h(man.name)}</b></span>${rate(mark)}</a>` : '')
    + `<a class="pick" href="#/match/${h(match.id)}/${match.ratings || state.lineups?.some(l => l.matchId === match.id) ? 'rates' : 'overview'}">${t('fanTitle', lang)}</a></section>`;
}

// Последние события идущего матча, свежие сверху.
function lastEvents(state, match) {
  const list = state.events.filter(e => e.matchId === match.id).sort((a, b) => b.minute - a.minute).slice(0, 4);
  return list.length ? `<ul class="feed-events">${list.map(e => { const who = byId(state.players, e.type === 'sub' ? e.playerInId : e.playerId);
    return `<li${['goal', 'penalty', 'own_goal'].includes(e.type) ? ' class="scored"' : ''}><b>${h(`${e.minute}'`)}</b>${face(who?.id)}<span>${lastName(who)}</span><i class="ic">${ICONS[e.type] ?? ''}</i>${crest(byId(state.clubs, e.clubId))}</li>`; }).join('')}</ul>` : '';
}

function countdown(state, lang, now, favorites) {
  const next = sortForList(state.matches.filter(m => m.status === 'scheduled' && day(m.kickoff) >= day(now)))[0];
  if (!next) return '';
  const left = day(next.kickoff) - day(now);
  const round = state.matches.filter(m => m.round === next.round && m.status === 'scheduled');
  const mine = round.find(m => favorites.includes(m.homeId) || favorites.includes(m.awayId));
  const main = mine ?? [...round].sort((x, y) => rank(x.homeId) + rank(x.awayId) - rank(y.homeId) - rank(y.awayId))[0];
  const [home, away] = [main.homeId, main.awayId].map(id => byId(state.clubs, id));
  const side = club => `<span>${crest(club, 'xl')}<b>${h(club?.name[lang] ?? '?')}</b></span>`;
  const label = `${plural(left, lang)} ${t('before', lang)} ${h(next.round)}`;
  return `<section class="countdown${left ? '' : ' today'}" style="--home:${color(home?.color)};--away:${color(away?.color)}">${split(main)}`
    + `<a class="duel" href="#/match/${h(main.id)}">${side(home)}<i>–</i>${side(away)}</a>`
    + (left ? '' : `<p><b>${t('today', lang)}</b><span>${t('round', lang)} ${h(next.round)}</span></p>`)
    + (!left ? '' : `<p><b>${left}</b><span>${lang === 'kz' ? `${t('round', lang)} ${h(next.round)} ${t('before', lang)} ${plural(left, lang)}` : label}</span>`
    + `<small>${t('from', lang).replace('{date}', h(formatKickoff(next.kickoff, lang).date))}</small></p>`)
    + '</section>';
}

// Крупное табло на странице матча.
// Авторы голов под счётом, как на телевизионном табло.
function scorersLine(state, match) {
  const goals = state.events.filter(e => e.matchId === match.id && ['goal', 'penalty', 'own_goal'].includes(e.type)).sort((a, b) => a.minute - b.minute);
  if (!goals.length) return '';
  // Один игрок одной строкой: лицо, фамилия и все его минуты.
  const side = home => {
    const men = new Map();
    for (const e of goals.filter(e => ((e.clubId === match.homeId) !== (e.type === 'own_goal')) === home)) men.set(e.playerId, [...(men.get(e.playerId) ?? []), `${e.minute}'`]);
    return `<span>${[...men].map(([id, minutes]) => { const p = byId(state.players, id);
      return `<b>${p ? face(id) : ''}<i>${h(p?.name.split(' ').at(-1) ?? '')}</i> <em>${h(minutes.join(', '))}</em><s aria-hidden="true">⚽</s></b>`; }).join('')}</span>`;
  };
  return `<div class="scorers-line">${side(true)}${side(false)}</div>`;
}
function hero(state, match, lang, now, slim) {
  const [home, away] = [match.homeId, match.awayId].map(id => byId(state.clubs, id));
  const goals = started(match) ? score(match, state.events) : null;
  const rows = slim ? [] : standings(state.clubs, state.matches, state.events);
  const standing = club => { const i = rows.findIndex(r => r.clubId === club?.id); return rows[i]?.played ? `<small>${i + 1} ${t('place', lang).toLowerCase()} ${formDots(state, club.id, lang)}</small>` : ''; };
  const team = club => `<a class="side-team" href="#/club/${h(club?.id)}">${crest(club, 'xl')}<span>${h(club?.name[lang] ?? '?')}</span>${standing(club)}</a>`;
  const kickoff = formatKickoff(match.kickoff, lang);
  const minute = liveMinute(match, now);
  const note = match.status === 'finished' ? t('finished', lang)
    : match.status === 'live' ? (minute.kind === 'half' ? t('half', lang) : h(minute.text))
    : match.status === 'postponed' ? t('postponed', lang) : h(kickoff.date);
  return `<div class="hero ${h(match.status)}${slim ? ' slim' : ''}" style="--home:${color(home?.color)};--away:${color(away?.color)}">${SHOTS[`${match.homeId}-hero`] ? `<img class="venue" src="img/shots/${h(match.homeId)}-hero.webp" alt="" style="object-position:${FOCUS[match.homeId]}">` : ''}`
    + `<small class="round">${t('round', lang)} ${h(match.round)}</small>` + team(home)
    + `<span class="mid"><b class="score">${goals ? `${goals.home} : ${goals.away}` : kickoff.time === '00:00' ? '—' : kickoff.time}</b><small>${note}</small></span>`
    + team(away) + scorersLine(state, match) + '</div>';
}

export const chips = items => '<nav class="chips">'
  + items.map(([href, label, on]) => `<a href="${href}" class="${on ? 'on' : ''}">${label}</a>`).join('') + '</nav>';

// Два соперника в таблице; до первого тура по итогам прошлого сезона.
function pairTable(state, match, lang) {
  const all = standings(state.clubs, state.matches, state.events), fresh = !all.some(r => r.played);
  const rows = [match.homeId, match.awayId].map(id => {
    const i = fresh ? TABLE_2026.findIndex(r => r[0] === id) : all.findIndex(r => r.clubId === id), r = fresh ? TABLE_2026[i] : all[i];
    const [played, gd, points] = !r ? ['–', '–', '–'] : fresh ? [r[1], r[5] - r[6], r[7]] : [r.played, r.gd, r.points];
    return { id, place: i + 1 || 99, played, gd: gd > 0 ? `+${gd}` : gd, points };
  }).sort((a, b) => a.place - b.place);
  return `<h3>${t(fresh ? 'pair26' : 'pairNow', lang)}</h3><table class="pair-table"><thead><tr><th></th><th></th>${['played', 'diff', 'points'].map(k => `<th>${t(k, lang)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="duo" style="${themeStyle(r.id)}"><td>${r.place === 99 ? '–' : r.place}</td><td>${badge(byId(state.clubs, r.id), lang)}</td><td>${r.played}</td><td>${r.gd}</td><td><b>${r.points}</b></td></tr>`).join('')}</tbody></table>`;
}

const formDots = (state, clubId, lang) => '<span class="form">' + form(clubId, state.matches, state.events)
  .map(r => `<i class="f ${r}">${t({ W: 'won', D: 'drawn', L: 'lost' }[r], lang)}</i>`).join('') + '</span>';

const KINDS = { live: m => m.status === 'live', results: m => m.status === 'finished',
  upcoming: m => m.status === 'scheduled' || m.status === 'postponed' };

// Снимок клуба из шапки в уменьшенном виде: для плиток и афиши.
const card = id => SHOTS[`${id}-hero`] ? `<img src="img/shots/${h(id)}-card.webp" alt="" loading="lazy" style="object-position:${FOCUS[id]}">` : '<i></i>';
// Снимки двух клубов под матчем: браузер сам берёт файл нужного размера, чтобы не тянуть мелкий.
const sizes = id => `srcset="img/shots/${h(id)}-card.webp ${['kairat', 'shakhter'].includes(id) ? 720 : 900}w, img/shots/${h(id)}-mid.webp 1400w, img/shots/${h(id)}-hero.webp 2000w" sizes="(min-width:800px) 1800px, 190vw"`;
const split = match => `<span class="split" aria-hidden="true">${[match.homeId, match.awayId].map(id => SHOTS[`${id}-hero`]
  ? `<img src="img/shots/${h(id)}-mid.webp" ${sizes(id)} alt="" style="object-position:${FOCUS[id]}">` : '<i></i>').join('')}</span>`;

const tiles = (clubs, lang, favorites = []) => '<div class="grid">' + clubs.map(c =>
  `<a class="tile" href="#/club/${h(c.id)}" style="--c:${color(c.color)}">${card(c.id)}${crest(c, 'lg')}<span>${h(c.name[lang])}</span>`
  + (favorites.includes(c.id) ? '<em class="star">★</em>' : '') + '</a>').join('') + '</div>';

function miniTable(state, lang) {
  if (!state.clubs.length) return '';
  // Пока никто не сыграл, таблица из нулей бесполезна: показываем прошлый сезон.
  const played = state.matches.some(started);
  const list = played ? standings(state.clubs, state.matches, state.events).map(r => [r.clubId, r.points])
    : TABLE_2026.filter(r => byId(state.clubs, r[0])).map(r => [r[0], r[7]]);
  const rows = list.map(([id, points], i) =>
    `<li><a href="#/club/${h(id)}"><b>${i + 1}</b>${badge(byId(state.clubs, id), lang)}<b>${points}</b></a></li>`).join('');
  return `<aside class="side"><h2>${t(played ? 'table' : 'season26', lang)}</h2><ol>${rows}</ol></aside>`;
}

// Клубы лиги столбцом слева, как список лиг во Flashscore; свои клубы первыми.
const rail = (state, lang, favorites) => `<nav class="rail" aria-label="${t('clubs', lang)}"><h2>${t('clubs', lang)}</h2>${[...state.clubs].sort((a, b) => favorites.includes(b.id) - favorites.includes(a.id) || a.name[lang].localeCompare(b.name[lang], 'ru'))
  .map(c => `<a href="#/club/${h(c.id)}" style="--c:${color(c.color)}">${crest(c)}<span>${h(c.name[lang])}</span>${favorites.includes(c.id) ? '<em class="star">★</em>' : ''}</a>`).join('')}</nav>`;

// Зоны таблицы: еврокубки сверху, вылет снизу.
const zone = (i, n) => i === 0 ? 'cl' : i < 3 ? 'co' : n > 13 && i >= n - 2 ? 'down' : '';
const zones = lang => `<p class="zones"><span class="cl">${t('zoneCl', lang)}</span><span class="co">${t('zoneCo', lang)}</span><span class="down">${t('zoneDown', lang)}</span><small>${t('zoneNote', lang)}</small></p>`;

export function matchesView(state, lang, now, filter = 'all', favorites = [], mine = undefined, stage = null) {
  if (!state.matches.length) return empty(lang) + (state.clubs.length ? `<h2>${t('clubs', lang)}</h2>${tiles(state.clubs, lang, favorites)}` : '');
  const kind = Object.hasOwn(KINDS, filter) ? filter : 'all';
  const menu = chips([['#/matches', t('all', lang), kind === 'all'], ['#/matches/live', t('liveNow', lang), kind === 'live'],
    ['#/matches/results', t('results', lang), kind === 'results'], ['#/matches/upcoming', t('upcoming', lang), kind === 'upcoming']]);
  let list = sortForList(state.matches).filter(KINDS[kind] ?? (() => true));
  // В длинном сезоне показываем по одному туру, иначе это сотни строк.
  const all = [...new Set(state.matches.map(m => m.round))].sort((a, b) => a - b);
  let picker = '', poster = '', oneDay = false;
  if (all.length > 2 && kind === 'all') {
    const open = state.matches.filter(m => m.status === 'scheduled').map(m => m.round);
    const asked = Number(/^r(\d+)$/.exec(filter)?.[1]);
    const round = all.includes(asked) ? asked : open.length ? Math.min(...open) : all.at(-1);
    list = list.filter(m => m.round === round || (!all.includes(asked) && m.status === 'live'));
    const i = all.indexOf(round);
    const step = (j, sign) => all[j] === undefined ? '<span></span>' : `<a href="#/matches/r${all[j]}">${sign}</a>`;
    const games = state.matches.filter(m => m.round === round), days = new Set(games.map(m => formatKickoff(m.kickoff, lang).date));
    oneDay = days.size === 1;
    picker = `<nav class="rounds">${step(i - 1, '‹')}<b>${t('round', lang)} ${round}<span class="of"> / ${all.at(-1)}</span>${oneDay ? `<small>${h([...days][0])}</small>` : ''}</b>${step(i + 1, '›')}</nav>`;
    poster = `<button type="button" class="go round-pic" data-story="round" data-id="${round}">${t(games.every(m => m.status === 'finished') ? 'posterDone' : 'posterRound', lang)}</button>`;
  }
  if (all.length > 2 && kind === 'upcoming') {
    const next = [...new Set(list.map(m => m.round))].sort((a, b) => a - b).slice(0, 2);
    list = list.filter(m => next.includes(m.round));
  }
  if (!list.length) return `${rail(state, lang, favorites)}<div class="feed">${menu}${empty(lang)}</div>${miniTable(state, lang)}`;
  const cards = (matches, dated = !oneDay) => `<div class="panel">${byDay(state, matches, lang, now, dated)}</div>`;
  const block = (title, matches, cls = '') => matches.length
    ? `<section class="block"><h2${cls}>${title}</h2>${cards(matches, !cls && !oneDay)}</section>` : '';
  const starred = list.filter(m => [m.id, m.homeId, m.awayId].some(x => favorites.includes(x)));
  list = list.filter(m => !starred.includes(m));
  const live = list.filter(m => m.status === 'live');
  const rest = list.filter(m => m.status !== 'live');
  const rounds = [...new Set(rest.map(m => m.round))].sort((a, b) => kind === 'results' ? b - a : a - b);
  return rail(state, lang, favorites) + '<div class="feed">' + (filter === 'all' ? top(state, lang, now, favorites, mine, stage) : '') + (picker ? `<div class="listbar">${picker}${menu}</div>` : menu) + block(`★ ${t('myMatches', lang)}`, starred) + block('LIVE', live, ' class="live"')
    + rounds.map(r => picker && rounds.length === 1 ? `<section class="block">${cards(rest)}</section>` : block(`${t('round', lang)} ${h(r)}`, rest.filter(m => m.round === r))).join('') + poster
    + (filter === 'all' ? playLinks(lang) + (mine === null ? chooseClub(state, lang) : mine && mine !== '-' ? myClub(state, mine, lang) : '') + roundReport(state, lang) + newcomers(state, lang) + headlines(state, lang) : '') + `</div>${miniTable(state, lang)}`;
}

// Клуб из базы или только название (вылетевшие в базе не числятся).
const clubOr = (state, id, lang) => oldBadge(state, id, lang);

// Первые трое рядом, крупно и в цветах своих клубов; остальные списком.
const topThree = (state, lang, title, list) => {
  const pic = (x, cls) => x.id && bust(x.id) ? `<img src="${bust(x.id)}" alt="" loading="lazy">` : x.src ? `<img src="${x.src}" alt="" loading="lazy">` : figure(cls, x.number);
  const small = x => x.id ? face(x.id) : x.src ? `<img class="face bust gone" src="${x.src}" alt="" loading="lazy">` : figure('face bust none');
  const link = (x, cls, body, style = '') => x.id ? `<a class="${cls}" href="#/player/${h(x.id)}"${style}>${body}</a>` : `<span class="${cls}"${style}>${body}</span>`;
  const card = x => { const [first, ...rest] = x.name.split(' ');
    return link(x, 'ace', `${pic(x, 'cut')}<b>${x.n}</b><span style="--l:${Math.max(...x.name.split(/[ -]/).map(p => p.length))}">${rest.length ? `<i>${h(first)}</i> ${h(rest.join(' '))}` : h(first)}<small>${clubOr(state, x.clubId, lang)}</small></span>`, ` style="${themeStyle(x.clubId)}"`); };
  const row = (x, i) => `<li style="${themeStyle(x.clubId)}"><b>${i + 4}</b>${small(x)}${link(x, 'who', `${h(x.name)}<small>${clubOr(state, x.clubId, lang)}</small>`)}<b class="n">${x.n}</b></li>`;
  return `<section class="block leaders"><h2>${title}</h2><div class="trio">${list.slice(0, 3).map(card).join('')}</div>`
    + (list.length > 3 ? `<ol start="4">${list.slice(3).map(row).join('')}</ol>` : '') + '</section>';
};
const leaders = (state, lang, title, list) => topThree(state, lang, `${title} · 2026`, list.map(([name, clubId, n]) => {
  const p = state.players.find(x => x.name === name);
  return { id: p?.id, number: p?.number, name, clubId, n, src: GONE[name] };
}));

// Тройка лидеров крупно, первое место в середине.
export function podium(state, rows, lang) {
  const top = rows.slice(0, 3).map(([id, points], i) => ({ club: byId(state.clubs, id), points, place: i + 1 })).filter(x => x.club);
  return top.length ? `<div class="podium">${top.map(({ club, points, place }) => `<a class="step s${place}" href="#/club/${h(club.id)}" style="--c:${color(club.color)}">`
    + `${card(club.id)}${crest(club, 'xl')}<b>${h(club.name[lang])}</b><span>${points}<small>${t('pts', lang)}</small></span><i>${place}</i></a>`).join('')}</div>` : '';
}

// Четыре списка лидеров; пока событий нет, голы и передачи показываем за прошлый сезон.
function seasonLeaders(state, lang) {
  const isGoal = e => e.type === 'goal' || e.type === 'penalty';
  const lists = [['goals', e => isGoal(e) && e.playerId], ['assists', e => isGoal(e) && e.playerInId],
    ['yellows', e => e.type === 'yellow' && e.playerId], ['reds', e => e.type === 'red' && e.playerId]];
  const blocks = lists.map(([key, pick]) => {
    const best = ranking(state.events, state.players, pick);
    return best.length ? topThree(state, lang, t(key, lang), best.map(r => ({ ...r.player, n: r.n }))) : '';
  }).join('');
  return `<div class="boards">${blocks || leaders(state, lang, t('goals', lang), SCORERS_2026) + leaders(state, lang, t('assists', lang), ASSISTS_2026)}</div>`;
}

// Сборная сезона и двадцатка лучших по средней оценке.
// Лидеры 2026 по отдельным умениям.
function skillLeaders(state, lang) {
  const known = state.players.map(p => ({ p, s: deep(p.id)?.stats })).filter(x => x.s);
  return `<h3>${t('skill26', lang)}</h3><div class="skills">${['keyPasses', 'shots', 'dribbles', 'recoveries', 'saves', 'cleanSheets'].map(key => {
    const list = known.filter(x => key !== 'cleanSheets' || PLAYERS[x.p.id]?.[0] === 'GK').sort((a, b) => b.s[key] - a.s[key]).slice(0, 5).filter(x => x.s[key]);
    return list.length ? `<section class="block leaders"><h2>${t(`n_${key}`, lang)}</h2><ol>${list.map(({ p, s }, i) => `<li style="${themeStyle(p.clubId)}"><b>${i + 1}</b>${face(p.id)}<a class="who" href="#/player/${h(p.id)}">${h(p.name)}<small>${badge(byId(state.clubs, p.clubId), lang)}</small></a><b class="n">${s[key]}</b></li>`).join('')}</ol></section>` : '';
  }).join('')}</div>`;
}

function ratingsPage(state, lang) {
  const eleven = bestEleven(state.players);
  const rows = best(state.players).slice(0, 20).map((p, i) => `<li style="${themeStyle(p.clubId)}"><b>${i + 1}</b>${face(p.id)}`
    + `<a class="who" href="#/player/${h(p.id)}">${h(p.name)}<small>${badge(byId(state.clubs, p.clubId), lang)}</small></a>${rate(season(p.id))}</li>`).join('');
  return (eleven.length === 11 ? `<h3>${t('team26', lang)}</h3>${dream(state, eleven, '4-3-3', lang)}` : '')
    + (rows ? `<section class="block leaders rated"><h2>${t('top26', lang)}</h2><ol>${rows}</ol></section>${sofaNote('ratingMin', lang)}${skillLeaders(state, lang)}` : empty(lang));
}

// Четыре раздела сверху, подробности внутри них.
const PEOPLE = ['scorers', 'ratings', 'round'];
const sub = items => chips(items).replace('class="chips"', 'class="chips sub"');
// Стрелка у места: на сколько строк клуб сдвинулся за тур.
const step = (n, lang) => n ? `<span class="climb ${n > 0 ? 'up' : 'down'}" title="${t(n > 0 ? 'wentUp' : 'wentDown', lang)}">${n > 0 ? '▲' : '▼'}${Math.abs(n)}</span>` : '';

// Раскрытая строка: пять последних матчей и ближайший соперник.
function rowMore(state, id, lang) {
  const own = state.matches.filter(m => m.homeId === id || m.awayId === id).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
  const rival = m => byId(state.clubs, m.homeId === id ? m.awayId : m.homeId), where = m => t(m.homeId === id ? 'atHome' : 'atAway', lang);
  const last = own.filter(m => m.status === 'finished').slice(-5).map(m => {
    const s = score(m, state.events), [mine, theirs] = m.homeId === id ? [s.home, s.away] : [s.away, s.home];
    return `<a class="${mine > theirs ? 'W' : mine < theirs ? 'L' : 'D'}" href="#/match/${h(m.id)}" title="${h(rival(m)?.name[lang])}, ${where(m)}">${crest(rival(m))}<b>${mine}:${theirs}</b></a>`;
  }).join('');
  const next = own.find(m => m.status === 'live') ?? own.find(m => m.status === 'scheduled');
  return `<tr class="row-more" id="row-${h(id)}" style="--c:${color(byId(state.clubs, id)?.color)}" hidden><td colspan="9"><div>`
    + (last ? `<section><small>${t('lastGames', lang)}</small><p class="past">${last}</p></section>` : '')
    + (next ? `<section><small>${t('nextMatch', lang)}</small><a class="soon" href="#/match/${h(next.id)}">${crest(rival(next))}<b>${h(rival(next)?.name[lang])}</b><span>${h(formatKickoff(next.kickoff, lang).date)}, ${where(next).toLowerCase()}</span></a></section>` : '')
    + `<a class="go" href="#/club/${h(id)}">${t('toClubPage', lang)}</a></div></td></tr>`;
}

export function tableView(state, lang, tab, whatif = '', view = '') {
  const past = tab === 'champions' || YEARS.includes(Number(tab));
  const first = standings(state.clubs, state.matches, state.events)[0];
  const menu = banner('table', first?.played ? first.clubId : 'ordabasy', lang) + chips([['#/table', t('table', lang), !past && ![...PEOPLE, 'clubs'].includes(tab)],
    ['#/table/scorers', t('players', lang), PEOPLE.includes(tab)], ['#/table/clubs', t('clubs', lang), tab === 'clubs'], ['#/table/2026', t('seasons', lang), past]])
    + (PEOPLE.includes(tab) ? sub([['#/table/scorers', t('leaders', lang), tab === 'scorers'], ['#/table/ratings', t('ratings', lang), tab === 'ratings'], ['#/table/round', t('roundTeam', lang), tab === 'round']])
      : past ? sub([...YEARS.map(y => [`#/table/${y}`, y, tab === String(y)]), ['#/table/champions', t('allChampions', lang), tab === 'champions']]) : tab === 'clubs' ? '' : sub([['#/table', t('all', lang), !['home', 'away', 'whatif'].includes(tab)], ['#/table/home', t('atHome', lang), tab === 'home'], ['#/table/away', t('atAway', lang), tab === 'away'], ['#/table/whatif', t('whatif', lang), tab === 'whatif']]));
  if (tab === 'whatif') return menu + whatif;
  if (tab === 'champions') return menu + championsView(state, lang);
  if (past) return menu + pastSeason(state, lang, Number(tab), view, tab === '2026' ? `<div class="two">${leaders(state, lang, t('goals', lang), SCORERS_2026)}${leaders(state, lang, t('assists', lang), ASSISTS_2026)}</div>` : '');
  if (tab === 'ratings') return menu + ratingsPage(state, lang);
  if (tab === 'clubs') return menu + (clubNumbers(state, lang) || empty(lang));
  if (tab === 'round') return menu + roundEleven(state, lang);
  if (tab === 'scorers') return menu + seasonLeaders(state, lang);
  const side = tab === 'home' || tab === 'away' ? tab : undefined;
  const head = ['played', 'won', 'drawn', 'lost', 'goalsDiff', 'points', 'form']
    .map(k => `<th class="c-${k}">${t(k, lang)}</th>`).join('');
  const rows = standings(state.clubs, state.matches, state.events, side);
  const moved = side ? new Map() : climb(state.clubs, state.matches, state.events);
  const body = rows.map((r, i) =>
    `<tr class="${r.played ? `z-${zone(i, rows.length)}` : ''}" style="--c:${color(byId(state.clubs, r.clubId)?.color)}"><td>${i + 1}${step(moved.get(r.clubId), lang)}</td><td><button type="button" data-row="${h(r.clubId)}" aria-expanded="false" aria-controls="row-${h(r.clubId)}" title="${t('rowOpen', lang)}">${badge(byId(state.clubs, r.clubId), lang)}</button></td>`
    + `<td>${r.played}</td><td class="c-won">${r.won}</td><td class="c-drawn">${r.drawn}</td><td class="c-lost">${r.lost}</td>`
    + `<td>${r.gf}:${r.ga}</td><td><b>${r.points}</b></td><td class="c-form">${formDots(state, r.clubId, lang)}</td></tr>${rowMore(state, r.clubId, lang)}`).join('');
  return `${menu}<table class="standings"><thead><tr><th>#</th><th></th>${head}</tr></thead><tbody>${body}</tbody></table>${rows[0]?.played && !side ? zones(lang) : ''}`;
}

const ICONS = { goal: '⚽', penalty: '⚽', own_goal: '⚽', yellow: '<em class="yc"></em>', red: '<em class="rc"></em>', sub: '⇄', missed: '<em class="mp">✕</em>' };

// Ход матча по таймам: у каждого тайма свой счёт.
function timeline(state, match, lang) {
  const name = pid => {
    const p = byId(state.players, pid);
    const words = p?.name.split(' ') ?? [], last = words.pop();
    return p ? `<a href="#/player/${h(p.id)}">${words.length ? `<i class="fn">${h(words.join(' '))} </i>` : ''}${h(last)}</a>` : '';
  };
  const events = state.events.filter(e => e.matchId === match.id).sort((a, b) => a.minute - b.minute);
  if (!events.length) return '';
  const row = e => {
    const goal = ['goal', 'penalty', 'own_goal'].includes(e.type);
    const extra = e.type === 'sub' ? name(e.playerInId) : goal && e.playerInId ? `(${name(e.playerInId)})` : '';
    const who = e.type === 'sub' ? `<b>${extra}</b> <small>${name(e.playerId)}</small>`
      : `<b>${name(e.playerId)}</b> ${extra ? `<small>${extra}</small>` : `<small>${e.type === 'goal' ? '' : t(e.type, lang)}</small>`}`;
    // Счёт после гола: считаем по событиям до этого включительно.
    const after = goal ? score(match, events.slice(0, events.indexOf(e) + 1)) : null;
    const icon = after ? `<b class="after">${after.home}:${after.away}</b>` : `<i class="ic">${ICONS[e.type] ?? ''}</i>`;
    return `<li class="${e.clubId === match.homeId ? 'home' : 'away'}${goal ? ' scored' : ''}"><b class="min">${h(`${e.minute}'`)}</b>${icon}<span class="what">${who}</span></li>`;
  };
  return [['half1', e => e.minute <= 45], ['half2', e => e.minute > 45]].map(([key, inHalf]) => {
    const list = events.filter(inHalf);
    if (!list.length && !(key === 'half1')) return '';
    const total = score(match, list);
    return `<p class="half-head"><span>${t(key, lang)}</span><b>${total.home}:${total.away}</b></p><ul class="events">${list.map(row).join('')}</ul>`;
  }).join('');
}

function statsView(state, match, lang) {
  const cards = type => [match.homeId, match.awayId].map(cid =>
    state.events.filter(e => e.matchId === match.id && e.clubId === cid && e.type === type).length);
  const rows = [['possession', match.stats?.possession, '%'], ...STATS.map(k => [k, match.stats?.[k], '']),
    ...['yellow', 'red'].map(type => [`${type}s`, cards(type).some(n => n) ? cards(type) : null, ''])].filter(r => r[1]);
  if (!rows.length) return '';
  const bar = (value, other, total) => `<i class="${value > other ? 'lead' : ''}"><u style="width:${total ? Math.round(value / total * 100) : 0}%"></u></i>`;
  const [a, b] = duelColors(byId(state.clubs, match.homeId)?.color, byId(state.clubs, match.awayId)?.color);
  return `${plate(t('stats', lang))}<ul class="stats" style="--home:${a};--away:${b}">` + rows.map(([key, [x, y], unit]) =>
    `<li><b>${x}${unit}</b><span>${t(key, lang)}</span><b>${y}${unit}</b>${bar(x, y, x + y)}${bar(y, x, x + y)}</li>`).join('') + '</ul>';
}

// Маленький счёт над вкладками: виден, когда большое табло ушло вверх.
function mini(state, match) {
  const goals = started(match) ? score(match, state.events) : null, [a, b] = [match.homeId, match.awayId].map(id => crest(byId(state.clubs, id)));
  return `<span class="bar-score" aria-hidden="true">${a}<b>${goals ? `${goals.home}:${goals.away}` : '–'}</b>${b}</span>`;
}

export function matchView(state, id, lang, now, tab, rates = '') {
  const match = byId(state.matches, id);
  if (!match) return notFound(lang);
  const lineups = pitch(state, match, lang);
  const events = timeline(state, match, lang);
  const met = headToHead(state.matches, match).map(m => { const s = score(m, state.events); return { date: m.kickoff.slice(0, 10), home: m.homeId, away: m.awayId, hs: s.home, as: s.away }; });
  const meetings = versus(state, match.homeId, match.awayId, lang, met);
  const forms = [match.homeId, match.awayId].map(cid =>
    `<li>${badge(byId(state.clubs, cid), lang)} ${formDots(state, cid, lang)}</li>`).join('');
  const history = `<h3>${t('form', lang)}</h3><ul class="forms">${forms}</ul>`
    + meetings;
  const preview = tripLine(match, lang) + pairTable(state, match, lang) + duelPreview(state, match, lang), named = state.lineups?.some(l => l.matchId === id);
  const names = ['overview', 'lineups', 'stats', ...(rates ? ['rates'] : []), 'h2h'];
  const open = names.includes(tab) ? tab : !events && named ? 'lineups' : 'overview';
  const menu = chips(names.map(k =>
    [`#/match/${h(id)}${k === 'overview' ? '/overview' : `/${k}`}`, t(k, lang), k === open]));
  const stats = statsView(state, match, lang);
  const poster = named ? `<button type="button" class="go" data-story="lineup" data-id="${h(id)}">${t('storyLineup', lang)}</button>` : '';
  const body = open === 'lineups' ? lineups + poster || empty(lang)
    : open === 'stats' ? stats || empty(lang)
    : open === 'rates' ? rates
    : open === 'h2h' ? preview + history : events ? `<div class="cols even"><div>${events}</div><div>${stats}${pairTable(state, match, lang)}${history}</div></div>` : preview + history;
  const info = CLUB_INFO[match.homeId];
  const venue = info?.stadium ? `<p class="venue">${h(info.stadium)}, ${h(info.city[lang])}</p>` : '';
  const show = `<button type="button" class="tv-play" data-tv="${h(id)}" aria-label="${t('tvPlay', lang)}"><i aria-hidden="true"></i><span class="full">${t('tvPlay', lang)}</span><span class="brief">${t('tvShort', lang)}</span></button>`;
  return hero(state, match, lang, now, open !== 'overview') + `<div class="under">${mini(state, match)}${menu}</div><div class="place">${venue}<div class="acts">${show}<details class="extra"><summary aria-label="${t('more', lang)}"><i aria-hidden="true"></i></summary>${matchTools(match, lang)}</details></div></div>` + body;
}

export function clubsView(state, lang, favorites = [], picked = null) {
  if (!state.clubs.length) return empty(lang);
  const rows = standings(state.clubs, state.matches, state.events);
  const chosen = byId(state.clubs, picked) ?? byId(state.clubs, favorites.find(f => THEMES[f])) ?? byId(state.clubs, rows[0]?.played ? rows[0].clubId : 'ordabasy') ?? state.clubs[0];
  const info = CLUB_INFO[chosen.id];
  // Карта и справка о выбранном клубе; ниже обложки, у каждого клуба своей формы.
  const about = `<div class="map-club" style="${themeStyle(chosen.id)}">${crest(chosen, 'xl')}<h2>${h(chosen.name[lang])}</h2>${ART[chosen.id] ? `<p class="motto">${h(ART[chosen.id].motto[lang])}</p>` : ''}`
    + `${info ? `<p>${h([info.city[lang], info.stadium].filter(Boolean).join(', '))}</p>` : ''}${roadFacts(state, chosen.id, lang)}<a class="go" href="#/club/${h(chosen.id)}">${t('openClub', lang)}</a></div>`;
  const cover = c => {
    const i = rows.findIndex(r => r.clubId === c.id), r = rows[i];
    return `<a class="tile f-${THEMES[c.id]?.form ?? 'shield'}" href="#/club/${h(c.id)}" style="--c:${color(c.color)};${themeStyle(c.id)}">${card(c.id)}<i class="slab" aria-hidden="true"></i><span class="who">${crest(c, 'lg')}<strong>${h(c.name[lang])}</strong>`
      + `${ART[c.id] ? `<small>${h(ART[c.id].motto[lang])}</small>` : ''}</span>${r?.played ? `<span class="state"><b>${t('nthPlace', lang).replace('{n}', i + 1).replace(/^(\d+)(.*)$/, '$1<i>$2</i>')}</b>${formDots(state, c.id, lang)}</span>` : ''}${favorites.includes(c.id) ? '<em class="star">★</em>' : ''}</a>`;
  };
  return banner('clubs', 'kairat', lang) + `<section class="atlas">${leagueMap(state, lang, chosen.id)}${about}<p class="note">${t('mapHint', lang)}</p></section>`
    + `<div class="grid covers">${[...state.clubs].sort((a, b) => a.name[lang].localeCompare(b.name[lang], 'ru')).map(cover).join('')}</div>`;
}

// Ближайший матч афишей: два клуба, дата и дорога гостей.
export function nextPoster(state, match, lang) {
  const [a, b] = [match.homeId, match.awayId].map(x => byId(state.clubs, x)), { date } = formatKickoff(match.kickoff, lang);
  const side = c => `<span>${crest(c, 'xl')}<b>${h(c?.name[lang] ?? '?')}</b></span>`;
  return `<a class="next-poster" href="#/match/${h(match.id)}" style="--home:${color(a?.color)};--away:${color(b?.color)}">${split(match)}${side(a)}<em>${match.status === 'live' ? 'LIVE' : h(date)}<small>${t('round', lang)} ${h(match.round)}</small></em>${side(b)}${tripLine(match, lang)}</a>`;
}

// Сезон клуба по турам: соперник, счёт и место после тура.
function steps(state, id, played, lang) {
  if (!played.length) return '';
  const cells = played.map(m => {
    const s = score(m, state.events), home = m.homeId === id, [own, their] = home ? [s.home, s.away] : [s.away, s.home];
    const upTo = state.matches.filter(x => x.round <= m.round), place = standings(state.clubs, upTo, state.events).findIndex(r => r.clubId === id) + 1;
    const other = byId(state.clubs, home ? m.awayId : m.homeId);
    return `<li class="leg ${own > their ? 'win' : own < their ? 'loss' : 'draw'}"><a href="#/match/${h(m.id)}" aria-label="${h(other?.name[lang] ?? '')}"><small>${t('round', lang)} ${h(m.round)}</small>${crest(other)}<b>${own}:${their}</b><span>${place}</span></a></li>`;
  });
  return `<h3>${t('seasonSteps', lang)}</h3><ol class="legs">${cells.join('')}</ol><p class="note">${t('stepNote', lang)}</p>`;
}

export function clubView(state, id, lang, now = new Date(), favorites = [], tab = 'all', fan = undefined) {
  const club = byId(state.clubs, id);
  if (!club) return notFound(lang);
  const on = favorites.includes(id);
  const place = standings(state.clubs, state.matches, state.events).findIndex(r => r.clubId === id);
  const row = standings(state.clubs, state.matches, state.events)[place];
  const summary = row.played ? `<dl class="summary">${[[t('place', lang), place + 1], [t('ptsTitle', lang), row.points], [t('goalsTitle', lang), `${row.gf}:${row.ga}`]]
    .map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}<div class="last"><dt>${t('form', lang)}</dt><dd>${formDots(state, id, lang)}</dd></div></dl>` : '';
  const own = state.players.filter(p => p.clubId === id);
  // Строка состава: лицо по плечи, позиция и главные цифры прошлого сезона.
  const person = p => {
    const age = PLAYERS[p.id]?.[1], keeper = PLAYERS[p.id]?.[0] === 'GK', s = SOFA[p.id], d = deep(p.id)?.stats;
    const [first, ...rest] = p.name.split(' '), about = [spotNames(p.id, lang)[0], age && `${age} ${t('years', lang)}`, land(s?.[3], lang)].filter(Boolean).join(', ');
    const cells = [s?.[6], keeper ? d?.saves : s?.[8], keeper ? d?.cleanSheets : s?.[9]].map(n => `<em>${s?.[6] ? n ?? '–' : '–'}</em>`).join('');
    return `<li><a href="#/player/${h(p.id)}"><b class="num">${p.number || ''}</b>${face(p.id)}<span${Math.max(...p.name.split(' ').map(x => x.length)) > 10 ? ' class="long"' : ''}>${rest.length ? `<i>${h(first)}</i> ${h(rest.join(' '))}` : h(first)}<small>${about}</small></span>${cells}<u>${rate(s?.[5]) || '–'}</u></a></li>`;
  };
  const group = (pos, title) => {
    const list = own.filter(p => (PLAYERS[p.id]?.[0] ?? 'other') === pos).sort((x, y) => (x.number || 999) - (y.number || 999));
    return list.length ? `<section class="block squad"><h2>${title}</h2><p class="roster-head"><span>2026</span><em>${t('mShort', lang)}</em><em>${t(pos === 'GK' ? 'savesShort' : 'gShort', lang)}</em><em>${t(pos === 'GK' ? 'cleanShort' : 'aShort', lang)}</em><u>${t('markShort', lang)}</u></p><ul class="roster" style="--kit:${color(byId(state.clubs, id)?.color)};${themeStyle(id)}">${list.map(person).join('')}</ul></section>` : '';
  };
  const squad = group('GK', t('gk', lang)) + group('DF', t('df', lang)) + group('MF', t('mf', lang)) + group('FW', t('fw', lang)) + group('other', t('squad', lang));
  const info = CLUB_INFO[id];
  const before = TABLE_2026.findIndex(r => r[0] === id);
  const theme = THEMES[id] ?? {};
  const fact = (label, value) => value ? `<div><small>${label}</small><span>${value}</span></div>` : '';
  const facts = `<div class="facts">${COACHES[id] ? `<div class="boss">${coachFace(id)}<p><small>${t('coach', lang)}</small><span>${h(COACHES[id])}</span></p></div>` : ''}`
    + `${fact(t('season26', lang), before < 0 ? t('firstLeague', lang) : `${t('place', lang)} <b>${before + 1}</b>, ${t('points', lang)} <b>${TABLE_2026[before][7]}</b>`)}</div>`;
  const mine = sortForList(state.matches.filter(m => m.homeId === id || m.awayId === id));
  const games = list => list.map(m => matchCard(state, m, lang, now)).join('');
  const open = ['all', 'overview', 'matches', 'squad', 'stats', 'history'].includes(tab) ? tab : 'overview', has = name => open === 'all' || open === name;
  const menu = chips(['overview', 'stats', 'squad', 'matches', 'history'].map(k => [`#/club/${h(id)}/${k}`, t(k, lang), k === (open === 'all' ? 'overview' : open)]));
  const played = mine.filter(m => m.status === 'finished').sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
  const conceded = played.map(m => score(m, state.events)[m.homeId === id ? 'away' : 'home']);
  const record = numbers([[row.played, t('matches', lang)], [row.won, t('wins', lang)], [row.drawn, t('draws', lang)], [row.gf, t('scored', lang)],
    [row.ga, t('conceded', lang)], [conceded.filter(n => n === 0).length, t('clean', lang)]]);
  const next = mine.filter(m => m.status === 'live' || m.status === 'scheduled').slice(0, 1);
  const last = played.slice(-3).reverse();
  const history = HISTORY[id] ?? { titles: [], cups: [], moments: [] };
  const art = ART[id];
  // У каждого клуба свои названия разделов, свой знак рядом с ними и свой порядок.
  const head = (key, name) => `<h3 class="sign">${art ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${art.mark}"/></svg>` : ''}${art?.heads[key]?.[lang] ?? t(name, lang)}</h3>`;
  const parts = { trophies: trophies(history, lang, head('trophies', 'trophies')), faces: faces(own, club, lang, head('faces', 'faces')),
    moments: moments(history, lang, head('moments', 'moments')), arena: info?.stadium ? groundCard(history.ground, info, lang, head('arena', 'home')) : '' };
  // Порядок этих блоков у каждого клуба свой.
  const blocks = {
    next: next.length ? `${head('next', 'nextMatch')}${nextPoster(state, next[0], lang)}` : '', people: leadersView(state, id, lang, head('leaders', 'whoIsWho')),
    season: steps(state, id, played, lang), faces: parts.faces, news: clubNewsView(state, id, lang), moves: movesView(state, id, lang),
    results: last.length && open === 'overview' ? `${head('results', 'results')}${games(last)}` : '', record: row.played ? head('season27', 'season27') + record : '',
    guide: WORLD[id] ? guide(state, id, lang, head('guide', 'guideTitle')) : '',
  };
  const road = roadFacts(state, id, lang) ? `<h3>${t('roadTitle', lang)}</h3><section class="atlas">${leagueMap(state, lang, id, x => `#/club/${x}`)}${roadFacts(state, id, lang)}</section>` : '';
  const body = open === 'squad'
    ? (squad ? `${COACHES[id] ? `<p class="boss lead">${coachFace(id)}<span><small>${t('coach', lang)}</small><strong>${h(COACHES[id])}</strong></span></p>` : ''}${squad}<p class="note">${t('rosterHint', lang)}</p><p class="note">${t('squadNote', lang)} ${t('photoSource', lang)} ${t('coachSource', lang)}</p>${sofaNote('ratingAvg', lang)}` : empty(lang))
    : open === 'stats' ? clubStats(state, id, lang)
    : (has('overview') ? summary + (WORLD[id]?.order ?? Object.keys(blocks)).map(k => blocks[k] ?? '').join('') + (art ? '' : facts) : '')
      + (has('matches') ? rivals(state, id, lang) + road + (open === 'matches' ? games(mine) || empty(lang) : '') : '')
      + (has('history') ? clubYears(id, lang) + (art?.order ?? Object.keys(parts)).filter(k => k !== 'faces').map(k => parts[k]).join('') + gallery(id, lang) : '');
  const line = [info?.city[lang], info?.stadium].filter(Boolean).join(', ');
  const key = (label, value) => value ? `<div><b>${value}</b><small>${t(label, lang)}</small></div>` : '';
  const keys = key('founded', theme.founded) + key('champs', history.titles.length) + key('cupsShort', history.cups.length) + key('place26', before + 1);
  return `<div class="clubpage" data-club="${h(id)}" data-form="${theme.form ?? ''}" style="${themeStyle(id)}"><div class="clubhead p-${theme.pattern ?? 'plain'}" style="${themeStyle(id)};--home:${color(club.color)};--ink:${ink(color(club.color))}" data-look="${art?.look ?? 'center'}">`
    + (SHOTS[`${id}-hero`] ? `<img class="backdrop" src="img/shots/${h(id)}-hero.webp" alt="" fetchpriority="high" style="object-position:${FOCUS[id]}">` : '')
    + `<div class="lockup">${crest(club, 'xl')}<div class="title"><h2>${h(club.name[lang])}</h2>${art ? `<p class="motto">${h(art.motto[lang])}</p>` : ''}${line ? `<p>${h(line)}</p>` : ''}</div></div>`
    + (keys ? `<div class="keys">${keys}</div>` : '') + (SHOTS[`${id}-hero`] ? credit(`${id}-hero`, lang) : '')
    + `<button class="fav" data-fav="${h(id)}" aria-pressed="${on}">${on ? '★' : '☆'} ${t(on ? 'favorited' : 'favorite', lang)}</button>${fan === undefined ? '' : `<button class="own" data-mine="${fan === id ? '' : h(id)}">${t(fan === id ? 'myClub' : 'makeMine', lang)}</button>`}</div>`
    + menu + (art && has('overview') ? soul(id, art, facts, lang) : '') + body
    + (theme.site && has('overview') ? `<a class="site" href="${theme.site}" target="_blank" rel="noopener">${t('officialSite', lang)}</a>` : '') + '</div>';
}

// Автор и лицензия обязательны для фото с Wikimedia Commons.
// Фото из Wikimedia лежат в places, снимки с сайтов клубов и СМИ в shots.
export const pic = name => `img/${SHOTS[name] ? 'shots' : 'places'}/${name}.webp`;
export const credit = (name, lang) => {
  const [author, link] = SHOTS[name] ?? [PLACES[name].slice(0, 2).join(', '), PLACES[name][2]];
  return `<a class="credit" href="${h(link)}" target="_blank" rel="noopener">${t('photoBy', lang)}: ${h(author)}</a>`;
};

const CUPS = {
  titles: '<path d="M20 8h24v14c0 9-5 15-12 15s-12-6-12-15z"/><path d="M20 12h-9c0 9 4 14 11 15M44 12h9c0 9-4 14-11 15" fill="none" stroke="currentColor" stroke-width="3.500"/><path d="M29 36h6v8h-6zM22 44h20v5H22zM18 50h28v6H18z"/>',
  cups: '<path d="M22 6h20l-3 22c-1 5-4 8-7 8s-6-3-7-8z"/><path d="M30 35h4v11h-4zM24 46h16v4H24zM20 51h24v5H20z"/><path d="M22 10c-7 1-8 10 3 14M42 10c7 1 8 10-3 14" fill="none" stroke="currentColor" stroke-width="3"/>',
};
// Герои шапки: лучшие бомбардиры и ассистенты прошлого сезона, затем нападающие и полузащитники.
// Рассказ о клубе в его собственном виде: мысль, история, вехи и справка.
const soul = (id, art, facts, lang) => `<section class="soul soul-${h(id)}" style="${themeStyle(id)}"><div class="tale"><h3>${h(SOUL[id].title[lang])}</h3><p class="story">${h(art.story[lang])}</p></div>`
  + `${living(id, lang)}${facts}</section>`;
function trophies(history, lang, head) {
  const list = ['titles', 'cups'].filter(k => history[k].length).map(k => `<div class="${k}"><svg viewBox="0 0 64 60" fill="currentColor" aria-hidden="true">${CUPS[k]}</svg>`
    + `<b>${history[k].length}</b><strong>${t(k, lang)}</strong><ul>${history[k].map(y => `<li>${y}</li>`).join('')}</ul></div>`).join('');
  return list ? `${head}<div class="trophies">${list}</div>` : '';
}

// Моменты со снимком идут крупными кадрами, остальные строками летописи.
function moments(history, lang, head) {
  if (!history.moments.length) return '';
  const [shots, lines] = [history.moments.filter(x => x.photo), history.moments.filter(x => !x.photo)];
  return `${head}<div class="moments">${shots.map(x => `<figure><img src="${pic(x.photo)}" alt="" loading="lazy" data-photo="${x.photo}">`
    + `<figcaption><b>${x.year}</b><p>${h(x.text[lang])}</p>${credit(x.photo, lang)}</figcaption></figure>`).join('')}</div>`
    + (lines.length ? `<ol class="timeline">${lines.map(x => `<li><b>${x.year}</b><p>${h(x.text[lang])}</p></li>`).join('')}</ol>` : '');
}

const gallery = (id, lang) => GALLERY[id] ? `<h3>${t('gallery', lang)}</h3><div class="gallery">${GALLERY[id].map(name =>
  `<figure><img src="${pic(name)}" alt="" loading="lazy">${credit(name, lang)}</figure>`).join('')}</div>` : '';

const groundCard = (name, info, lang, head) => `${head}<figure class="arena${name ? '' : ' plain'}">${name ? `<img src="${pic(name)}" alt="" loading="lazy">` : ''}`
  + `<figcaption><b>${h(info.stadium)}</b><p>${h(info.city[lang])}${info.capacity ? `, ${info.capacity.toLocaleString('ru-RU')} ${t('seats', lang)}` : ''}</p>${name ? credit(name, lang) : ''}</figcaption></figure>`;

// Пятёрка с портретами: вратарь, защитник, полузащитники, нападающий.
function faces(own, club, lang, head) {
  const seen = own.filter(p => photo(p.id));
  const line = (pos, n) => seen.filter(p => PLAYERS[p.id]?.[0] === pos).slice(0, n);
  const top = best(seen, 450).slice(0, 6);
  const list = top.length > 3 ? top : [...line('FW', 2), ...line('MF', 2), ...line('DF', 1), ...line('GK', 1)];
  return list.length ? `${head}<div class="faces" style="${themeStyle(club.id)};--kit:${color(club.color)}">${list.map(p =>
    `<a href="#/player/${h(p.id)}"><img src="${bust(p.id)}" alt="" loading="lazy"><b>${p.number || ''}</b>${rate(season(p.id))}<span style="--l:${Math.max(8, p.name.split(' ').at(-1).length)}">${h(p.name.split(' ').at(-1))}</span></a>`).join('')}</div>${top.length > 3 ? sofaNote('ratingAvg', lang) : ''}` : '';
}

const photoBy = (n, lang) => NEWS_PHOTOS[n.id]
  ? `<a class="by" href="${h(NEWS_PHOTOS[n.id][2])}" target="_blank" rel="noopener">${t('photoBy', lang)}: ${h(NEWS_PHOTOS[n.id][1])}</a>` : '';

const feedTabs = (page, lang) => chips([['news', t('news', lang)], ['news/instagram', 'Instagram'], ['transfers', t('transfers', lang)]].map(([k, label]) => [`#/${k}`, label, k === page]));

export function newsView(state, lang, clubId) {
  const all = feed(state).slice(0, 60);
  const grams = state.news.filter(n => postOf(n.sourceUrl)).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  if (clubId === 'instagram') return banner('news', 'aktobe', lang) + feedTabs('news/instagram', lang) + (grams.length ? `<p class="note hourly">${t('gramNote', lang)}</p><div class="grams">${grams.slice(0, 24).map(n => postView(n, lang)).join('')}</div>` : empty(lang));
  if (!all.length && !grams.length) return empty(lang);
  const shown = clubId ? grams.filter(n => clubOfPost(n) === clubId || newsClubs(n, state).includes(clubId)).slice(0, 6) : grams.slice(0, 3);
  const posts = shown.length ? `<section class="block"><h2><a href="#/news/instagram">${t('gramPosts', lang)}</a></h2><div class="grams">${shown.map(n => postView(n, lang)).join('')}</div></section>` : '';
  const list = clubId ? all.filter(n => newsClubs(n, state).includes(clubId)) : all;
  const top = banner('news', 'aktobe', lang) + feedTabs('news', lang) + `<nav class="chips scroll"><a href="#/news" class="${clubId ? '' : 'on'}">${t('all', lang)}</a>`
    + state.clubs.map(c => `<a href="#/news/${h(c.id)}" class="${c.id === clubId ? 'on' : ''}">${h(c.name[lang])}</a>`).join('') + `</nav><p class="note hourly">${t('hourly', lang)}</p>`;
  if (!list.length) return top + (posts || empty(lang));
  // Наверху новость с крупным снимком, но не старше трёх дней от самой свежей.
  const fresh = list.filter(n => Date.parse(list[0].publishedAt) - Date.parse(n.publishedAt) < 3 * 86400000);
  const lead = fresh.find(largeShot) ?? list.find(pictured);
  const seen = list.filter(n => n !== lead && pictured(n)), plain = list.filter(n => n !== lead && !seen.includes(n));
  const briefs = plain.length ? `<section class="briefs"><h2>${t('brief', lang)}</h2>${plain.map(n => { const { club } = newsSubject(n, state);
    return `<article>${club ? crest(club) : '<i class="tv-mark">КПЛ</i>'}<div><h3>${titled(n)}</h3><p>${h(n.body)}</p><small>${h(formatKickoff(n.publishedAt, lang).date)}</small> ${original(n.sourceUrl, lang)}</div></article>`; }).join('')}</section>` : '';
  const cards = lead ? [lead, ...seen] : [];
  const tiles = cards.map((n, i) => `<article${i ? '' : ' class="lead"'}>${cover(n, state)}<div class="story"><small>${h(formatKickoff(n.publishedAt, lang).date)}</small>`
    + `<h3>${titled(n)}</h3>${n.body ? `<p>${h(n.body)}</p>` : ''}${photoBy(n, lang)}${original(n.sourceUrl, lang)}</div></article>`);
  const older = tiles.length > 13 ? `<details class="older"><summary>${t('olderNews', lang)}</summary><div class="stories">${tiles.slice(13).join('')}</div></details>` : '';
  const second = tiles.slice(4, 13).join('');
  return `${top}<div class="stories">${tiles.slice(0, 4).join('')}</div>${posts}${second ? `<div class="stories">${second}</div>` : ''}${older}${briefs}`;
}

export function transfersView(state, clubId, lang) {
  // На заставке свежий новичок выбранного клуба или лиги.
  const newest = [...state.transfers].sort((a, b) => b.date.localeCompare(a.date))
    .map(x => state.players.find(p => p.name === x.playerName && (!clubId || p.clubId === clubId) && bust(p.id))).find(Boolean);
  const filter = banner('transfers', newest?.clubId ?? clubId ?? 'astana', lang, bust(newest?.id)) + feedTabs('transfers', lang) + `<nav class="chips scroll"><a href="#/transfers" class="${clubId ? '' : 'on'}">${t('all', lang)}</a>`
    + state.clubs.map(c => `<a href="#/transfers/${h(c.id)}" class="${c.id === clubId ? 'on' : ''}">${h(c.name[lang])}</a>`).join('') + '</nav>';
  // Один переход из двух источников показываем один раз.
  const once = [...new Map(state.transfers.map(x => [`${x.playerName}|${x.to}`, x])).values()];
  const list = once.filter(x => !clubId || x.clubIds.includes(clubId))
    .sort((a, b) => b.date.localeCompare(a.date) || a.playerName.localeCompare(b.playerName, 'ru'));
  if (!list.length) return filter + empty(lang);
  // В базе клубы записаны названиями; узнаём свои, чтобы поставить эмблему.
  const find = name => state.clubs.find(c => c.name.ru === name || c.name.kz === name);
  const big = x => {
    const url = safeUrl(x.sourceUrl), p = state.players.find(q => q.name === x.playerName);
    const src = (p && bust(p.id)) || GONE[x.playerName], shot = !src && ARRIVED[x.playerName];
    // Слева прежний клуб, справа новый; клуб не из лиги остаётся серым.
    const [from, to] = [find(x.from), find(x.to)];
    const art = src ? `<img class="man" src="${src}" alt="" loading="lazy">` : shot ? `<img class="shot" src="${shot[0]}" alt="" loading="lazy" style="object-position:${shot[1]}">` : '';
    const about = p ? [spotNames(p.id, lang)[0], PLAYERS[p.id]?.[1] && `${PLAYERS[p.id][1]} ${t('years', lang)}`, land(SOFA[p.id]?.[3], lang)].filter(Boolean).join(', ') : '';
    const side = (c, name, key, cls) => `<span class="${cls}"><small>${t(key, lang)}</small>${c ? `<a href="#/club/${h(c.id)}">${h(c.name[lang])}</a>` : /^[\s—–-]*$/.test(name) ? t(cls === 'was' ? 'arrived' : 'moved', lang) : h(name)}</span>`;
    return `<li class="deal big" style="--from:${from ? color(from.color) : '#3a4d61'};--to:${to ? color(to.color) : '#3a4d61'}"><div class="stage">${from ? crest(from, 'was') : '<i class="crest was"></i>'}${art}${to ? crest(to, 'now') : '<i class="crest now"></i>'}</div>`
      + `<div class="words"><b>${p ? `<a href="#/player/${h(p.id)}">${h(x.playerName)}</a>` : h(x.playerName)}${p ? rate(season(p.id)) : ''}</b>${about ? `<small>${about}</small>` : ''}<p>${side(from, x.from, 'fromClub', 'was')}<i aria-hidden="true"></i>${side(to, x.to, 'toClub', 'now')}</p>`
      + `<footer><time>${h(formatKickoff(`${x.date}T12:00:00Z`, lang).date)}</time>${url ? `<a class="source" href="${h(url)}" target="_blank" rel="noopener" aria-label="${t('source', lang)}: ${h(x.playerName)}">${t('source', lang)}</a>` : ''}</footer></div></li>`;
  };
  // Обычный переход занимает одну строку: лицо, откуда, куда.
  const row = x => {
    const url = safeUrl(x.sourceUrl), p = state.players.find(q => q.name === x.playerName), [from, to] = [find(x.from), find(x.to)];
    const src = (p && chest(p.id)) || GONE[x.playerName] || ARRIVED[x.playerName]?.[0], none = name => /^[\s—–-]*$/.test(name);
    const end = (c, name, key) => `<span>${c ? crest(c) : ''}${c ? `<a href="#/club/${h(c.id)}">${h(c.name[lang])}</a>` : `<i>${none(name) ? t(key, lang) : h(name)}</i>`}</span>`;
    return `<li class="deal" style="--from:${from ? color(from.color) : '#3a4d61'};--to:${to ? color(to.color) : '#3a4d61'}"><span class="pic">${src ? `<img src="${src}" alt="" loading="lazy"${src === ARRIVED[x.playerName]?.[0] ? ` style="object-position:${ARRIVED[x.playerName][1]}"` : ''}>` : figure()}</span>`
      + `<div><b>${p ? `<a href="#/player/${h(p.id)}">${h(x.playerName)}</a>` : h(x.playerName)}${p ? rate(season(p.id)) : ''}</b><p>${end(from, x.from, 'arrived')}<i class="to" aria-hidden="true"></i>${end(to, x.to, 'moved')}</p></div>`
      + `<footer><time>${h(formatKickoff(`${x.date}T12:00:00Z`, lang).date)}</time>${url ? `<a class="source" href="${h(url)}" target="_blank" rel="noopener" aria-label="${t('source', lang)}: ${h(x.playerName)}">${t('source', lang)}</a>` : ''}</footer></li>`;
  };
  const block = (title, rows) => rows.length
    ? `<section class="block moves"><h2>${title}</h2><ul>${rows.slice(0, 12).map(row).join('')}</ul>${rows.length > 12 ? `<details class="rest"><summary>${t('showMore', lang).replace('{n}', rows.length - 12)}</summary><ul>${rows.slice(12).map(row).join('')}</ul></details>` : ''}</section>` : '';
  const club = clubId && byId(state.clubs, clubId);
  if (club) {
    const incoming = list.filter(x => find(x.to) === club);
    return filter + block(t('incoming', lang), incoming) + block(t('outgoing', lang), list.filter(x => !incoming.includes(x)));
  }
  // Сколько игроков каждый клуб взял и отпустил.
  const moves = state.clubs.map(c => ({ c, plus: once.filter(x => find(x.to) === c).length, minus: once.filter(x => find(x.from) === c).length })).filter(x => x.plus + x.minus).sort((a, b) => b.plus - a.plus || a.minus - b.minus);
  const balance = moves.length ? `<section class="balance"><h2>${t('balance', lang)}</h2><div>${moves.map(({ c, plus, minus }) => `<a href="#/transfers/${h(c.id)}" style="${themeStyle(c.id)}">${crest(c)}<b>${h(c.name[lang])}</b><span><em class="plus">+${plus}</em><em class="minus">−${minus}</em></span></a>`).join('')}</div></section>` : '';
  // Крупно показываем самых дорогих из тех, чей портрет есть и кто остался в лиге.
  const main = list.map(x => ({ x, p: state.players.find(q => q.name === x.playerName) })).filter(({ x, p }) => p && bust(p.id) && find(x.to))
    .sort((a, b) => (deep(b.p.id)?.value ?? 0) - (deep(a.p.id)?.value ?? 0)).slice(0, 3).map(({ x }) => x);
  const rest = list.filter(x => !main.includes(x));
  return filter + (main.length ? `<section class="block moves"><h2>${t('mainMoves', lang)}</h2><ul>${main.map(big).join('')}</ul></section>` : '') + balance + [...new Set(rest.map(x => x.date.slice(0, 7)))]
    .map(d => block(t(`month${Number(d.slice(5))}`, lang), rest.filter(x => x.date.startsWith(d)))).join('');
}
