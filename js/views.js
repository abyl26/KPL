import { score, standings, form, scorers, headToHead } from './domain.js';
import { formatKickoff, liveMinute, sortForList } from './time.js';
import { t } from './i18n.js';
import { CRESTS } from './crests.js';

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

function badge(club, lang, marks = '') {
  return `<span class="club">${crest(club)}<span class="name">${h(club?.name[lang] ?? '?')}</span>${marks}</span>`;
}

// Время или минута слева, счёт по командам справа.
function timing(match, lang, now) {
  const kickoff = formatKickoff(match.kickoff, lang);
  if (match.status === 'postponed') return `<b>—</b><small>${t('postponed', lang)}</small>`;
  // Полночь означает, что точное время ещё не объявлено.
  if (match.status === 'scheduled') return kickoff.time === '00:00'
    ? `<b>${h(kickoff.date)}</b>` : `<b>${kickoff.time}</b><small>${h(kickoff.date)}</small>`;
  const minute = liveMinute(match, now);
  if (match.status === 'finished') return `<b>${h(kickoff.date)}</b><small>${t('finished', lang)}</small>`;
  return `<b class="live">${minute.kind === 'half' ? t('half', lang) : h(minute.text)}</b>`;
}

const reds = (state, match, clubId) => state.events
  .filter(e => e.matchId === match.id && e.clubId === clubId && e.type === 'red')
  .map(() => '<em class="rc"></em>').join('');

const started = match => match.status === 'live' || match.status === 'finished';

function card(state, match, lang, now) {
  const goals = started(match) ? score(match, state.events) : null;
  const side = (key, other) => {
    const id = match[`${key}Id`];
    const lost = match.status === 'finished' && goals[key] < goals[other] ? ' lost' : '';
    return `<span class="line${lost}">${badge(byId(state.clubs, id), lang, reds(state, match, id))}`
      + `<b class="g">${goals ? goals[key] : ''}</b></span>`;
  };
  return `<a class="card match ${h(match.status)}" href="#/match/${h(match.id)}">`
    + `<span class="when">${timing(match, lang, now)}</span>`
    + `<span class="teams">${side('home', 'away')}${side('away', 'home')}</span></a>`;
}

// Крупное табло на странице матча.
function hero(state, match, lang, now) {
  const [home, away] = [match.homeId, match.awayId].map(id => byId(state.clubs, id));
  const goals = started(match) ? score(match, state.events) : null;
  const team = club => `<a class="side-team" href="#/club/${h(club?.id)}">${crest(club, 'xl')}<span>${h(club?.name[lang] ?? '?')}</span></a>`;
  const kickoff = formatKickoff(match.kickoff, lang);
  const minute = liveMinute(match, now);
  const note = match.status === 'finished' ? t('finished', lang)
    : match.status === 'live' ? (minute.kind === 'half' ? t('half', lang) : h(minute.text))
    : match.status === 'postponed' ? t('postponed', lang) : h(kickoff.date);
  return `<div class="hero ${h(match.status)}" style="--home:${color(home?.color)};--away:${color(away?.color)}">`
    + `<small class="round">${t('round', lang)} ${h(match.round)}</small>` + team(home)
    + `<span class="mid"><b class="score">${goals ? `${goals.home} : ${goals.away}` : kickoff.time === '00:00' ? '—' : kickoff.time}</b><small>${note}</small></span>`
    + team(away) + '</div>';
}

const chips = items => '<nav class="chips">'
  + items.map(([href, label, on]) => `<a href="${href}" class="${on ? 'on' : ''}">${label}</a>`).join('') + '</nav>';

const formDots = (state, clubId, lang) => '<span class="form">' + form(clubId, state.matches, state.events)
  .map(r => `<i class="f ${r}">${t({ W: 'won', D: 'drawn', L: 'lost' }[r], lang)}</i>`).join('') + '</span>';

const KINDS = { live: m => m.status === 'live', results: m => m.status === 'finished',
  upcoming: m => m.status === 'scheduled' || m.status === 'postponed' };

const tiles = (clubs, lang, favorites = []) => '<div class="grid">' + clubs.map(c =>
  `<a class="tile" href="#/club/${h(c.id)}">${crest(c, 'lg')}<span>${h(c.name[lang])}</span>`
  + (favorites.includes(c.id) ? '<em class="star">★</em>' : '') + '</a>').join('') + '</div>';

function miniTable(state, lang) {
  if (!state.clubs.length) return '';
  const rows = standings(state.clubs, state.matches, state.events).map((r, i) =>
    `<li><a href="#/club/${h(r.clubId)}"><b>${i + 1}</b>${badge(byId(state.clubs, r.clubId), lang)}<b>${r.points}</b></a></li>`).join('');
  return `<aside class="side"><h2>${t('table', lang)}</h2><ol>${rows}</ol></aside>`;
}

export function matchesView(state, lang, now, filter = 'all', favorites = []) {
  if (!state.matches.length) return empty(lang) + (state.clubs.length ? `<h2>${t('clubs', lang)}</h2>${tiles(state.clubs, lang, favorites)}` : '');
  const kind = Object.hasOwn(KINDS, filter) ? filter : 'all';
  const menu = chips([['#/matches', t('all', lang), kind === 'all'], ['#/matches/live', t('liveNow', lang), kind === 'live'],
    ['#/matches/results', t('results', lang), kind === 'results'], ['#/matches/upcoming', t('upcoming', lang), kind === 'upcoming']]);
  let list = sortForList(state.matches).filter(KINDS[kind] ?? (() => true));
  // В длинном сезоне показываем по одному туру, иначе это сотни строк.
  const all = [...new Set(state.matches.map(m => m.round))].sort((a, b) => a - b);
  let picker = '';
  if (all.length > 2 && kind === 'all') {
    const open = state.matches.filter(m => m.status === 'scheduled').map(m => m.round);
    const asked = Number(/^r(\d+)$/.exec(filter)?.[1]);
    const round = all.includes(asked) ? asked : open.length ? Math.min(...open) : all.at(-1);
    list = list.filter(m => m.round === round || (!all.includes(asked) && m.status === 'live'));
    const i = all.indexOf(round);
    const step = (j, sign) => all[j] === undefined ? '<span></span>' : `<a href="#/matches/r${all[j]}">${sign}</a>`;
    picker = `<nav class="rounds">${step(i - 1, '‹')}<b>${t('round', lang)} ${round} / ${all.at(-1)}</b>${step(i + 1, '›')}</nav>`;
  }
  if (all.length > 2 && kind === 'upcoming') {
    const next = [...new Set(list.map(m => m.round))].sort((a, b) => a - b).slice(0, 2);
    list = list.filter(m => next.includes(m.round));
  }
  if (!list.length) return `<div class="feed">${menu}${empty(lang)}</div>${miniTable(state, lang)}`;
  const cards = matches => matches.map(m => card(state, m, lang, now)).join('');
  const block = (title, matches, cls = '') => matches.length
    ? `<section class="block"><h2${cls}>${title}</h2>${cards(matches)}</section>` : '';
  const mine = list.filter(m => favorites.includes(m.homeId) || favorites.includes(m.awayId));
  list = list.filter(m => !mine.includes(m));
  const live = list.filter(m => m.status === 'live');
  const rest = list.filter(m => m.status !== 'live');
  const rounds = [...new Set(rest.map(m => m.round))].sort((a, b) => kind === 'results' ? b - a : a - b);
  return '<div class="feed">' + menu + picker + block(`★ ${t('myMatches', lang)}`, mine) + block('LIVE', live, ' class="live"')
    + rounds.map(r => block(`${t('round', lang)} ${h(r)}`, rest.filter(m => m.round === r))).join('')
    + `</div>${miniTable(state, lang)}`;
}

export function tableView(state, lang, tab) {
  const menu = chips([['#/table', t('table', lang), tab !== 'scorers'], ['#/table/scorers', t('scorers', lang), tab === 'scorers']]);
  if (tab === 'scorers') {
    const rows = scorers(state.events, state.players).map((r, i) => `<li><b>${i + 1}</b>`
      + `<span class="who">${h(r.player.name)}<small>${badge(byId(state.clubs, r.player.clubId), lang)}</small></span>`
      + `<b class="n">${r.goals}${r.penalties ? `<small>${r.penalties} ${t('ofPenalty', lang)}</small>` : ''}</b></li>`).join('');
    return menu + (rows ? `<ol class="scorers">${rows}</ol>` : empty(lang));
  }
  const head = ['played', 'won', 'drawn', 'lost', 'goalsDiff', 'points', 'form']
    .map(k => `<th class="c-${k}">${t(k, lang)}</th>`).join('');
  const body = standings(state.clubs, state.matches, state.events).map((r, i) =>
    `<tr><td>${i + 1}</td><td><a href="#/club/${h(r.clubId)}">${badge(byId(state.clubs, r.clubId), lang)}</a></td>`
    + `<td>${r.played}</td><td class="c-won">${r.won}</td><td class="c-drawn">${r.drawn}</td><td class="c-lost">${r.lost}</td>`
    + `<td>${r.gf}:${r.ga}</td><td><b>${r.points}</b></td><td class="c-form">${formDots(state, r.clubId, lang)}</td></tr>`).join('');
  return `${menu}<table><thead><tr><th>#</th><th></th>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

const ICONS = { goal: '⚽', penalty: '⚽', own_goal: '⚽', yellow: '<em class="yc"></em>', red: '<em class="rc"></em>', sub: '⇄' };

export function matchView(state, id, lang, now) {
  const match = byId(state.matches, id);
  if (!match) return notFound(lang);
  const name = pid => h(byId(state.players, pid)?.name ?? '');
  const events = state.events.filter(e => e.matchId === id).sort((a, b) => a.minute - b.minute);
  const rows = events.map((e, i) => {
    const who = e.type === 'sub' ? `${name(e.playerId)} → ${name(e.playerInId)}` : name(e.playerId);
    // Счёт после гола: считаем по событиям до этого включительно.
    const after = ['goal', 'penalty', 'own_goal'].includes(e.type) ? score(match, events.slice(0, i + 1)) : null;
    return `<li class="${e.clubId === match.homeId ? 'home' : 'away'}"><b>${h(`${e.minute}'`)}</b> `
      + `<i class="ic">${ICONS[e.type] ?? ''}</i> <span class="who">${who}<small>${t(e.type, lang)}</small></span>`
      + (after ? ` <b class="after">${after.home}:${after.away}</b>` : '') + '</li>';
  }).join('');
  const meetings = headToHead(state.matches, match).map(m => card(state, m, lang, now)).join('');
  const forms = [match.homeId, match.awayId].map(cid =>
    `<li>${badge(byId(state.clubs, cid), lang)} ${formDots(state, cid, lang)}</li>`).join('');
  return hero(state, match, lang, now) + (rows ? `<ul class="events">${rows}</ul>` : empty(lang))
    + `<h3>${t('form', lang)}</h3><ul class="forms">${forms}</ul>`
    + (meetings ? `<h3>${t('h2h', lang)}</h3>${meetings}` : '');
}

export function clubsView(state, lang, favorites = []) {
  if (!state.clubs.length) return empty(lang);
  return tiles(state.clubs, lang, favorites);
}

export function clubView(state, id, lang, now = new Date(), favorites = []) {
  const club = byId(state.clubs, id);
  if (!club) return notFound(lang);
  const on = favorites.includes(id);
  const place = standings(state.clubs, state.matches, state.events).findIndex(r => r.clubId === id);
  const row = standings(state.clubs, state.matches, state.events)[place];
  const summary = row.played ? `<p class="summary">${t('place', lang)}: <b>${place + 1}</b> `
    + `${t('points', lang)}: <b>${row.points}</b> ${formDots(state, id, lang)}</p>` : '';
  const squad = state.players.filter(p => p.clubId === id).sort((a, b) => a.number - b.number)
    .map(p => `<li><b>${h(p.number)}</b> ${h(p.name)}</li>`).join('');
  const mine = sortForList(state.matches.filter(m => m.homeId === id || m.awayId === id));
  const games = mine.map(m => card(state, m, lang, now)).join('');
  return `<div class="clubhead" style="--home:${color(club.color)}">${crest(club, 'xl')}<h2>${h(club.name[lang])}</h2></div>`
    + `<button class="fav" data-fav="${h(id)}" aria-pressed="${on}">${on ? '★' : '☆'} ${t(on ? 'favorited' : 'favorite', lang)}</button>`
    + summary + `<h3>${t('matches', lang)}</h3>${games || empty(lang)}`
    + `<h3>${t('squad', lang)}</h3>${squad ? `<ul class="squad">${squad}</ul>` : empty(lang)}`;
}

export function newsView(state, lang) {
  const list = [...state.news].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  if (!list.length) return empty(lang);
  return list.map(n => `<article><small>${h(formatKickoff(n.publishedAt, lang).date)}</small>`
    + `<h3>${h(n.title)}</h3><p>${h(n.body)}</p>${source(n.sourceUrl, lang)}</article>`).join('');
}

export function transfersView(state, clubId, lang) {
  const filter = `<nav class="chips"><a href="#/transfers" class="${clubId ? '' : 'on'}">${t('all', lang)}</a>`
    + state.clubs.map(c => `<a href="#/transfers/${h(c.id)}" class="${c.id === clubId ? 'on' : ''}">${h(c.name[lang])}</a>`).join('') + '</nav>';
  const list = state.transfers.filter(x => !clubId || x.clubIds.includes(clubId))
    .sort((a, b) => b.date.localeCompare(a.date));
  return filter + (list.length ? list.map(x => `<article><small>${h(x.date)}</small><h3>${h(x.playerName)}</h3>`
    + `<p>${h(x.from)} → ${h(x.to)}</p>${source(x.sourceUrl, lang)}</article>`).join('') : empty(lang));
}
