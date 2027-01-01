// Страница игрока и поиск.
import { playerStats, score } from './domain.js';
import { playerReport, careerReport, face as portrait } from './report.js';
import { deep } from './deep.js';
import { t } from './i18n.js';
import { bust, head, figure } from './photos.js';
import { SOFA } from './sofa.js';
import { career } from './career.js';
import { seasons, teamByName } from './seasons.js';
import { rate, sofaNote } from './rating.js';
import { PLAYERS } from './squads.js';
import { THEMES, themeStyle } from './themes.js';
import { strongView, inClubView, similarView } from './playerplus.js';
import { recordsView } from './records.js';
import { crest, escapeHtml as h, nextPoster, chips } from './views.js';

const face = (p, size) => head(p.id) ? `<img class="face" src="${head(p.id)}" alt="" loading="lazy" width="${size}" height="${size}">` : `<i class="face-slot" style="${themeStyle(p.clubId)}">${figure('face none')}</i>`;

export const numbers = list => '<div class="numbers">' + list.map(([n, label]) => `<div><b>${n}</b><small>${label}</small></div>`).join('') + '</div>';

const LANDS = { EN: ['Англия', 'Англия'], SX: ['Шотландия', 'Шотландия'], WA: ['Уэльс', 'Уэльс'], XK: ['Косово', 'Косово'] };
export function land(code, lang) {
  if (!code) return '';
  if (LANDS[code]) return LANDS[code][lang === 'kz' ? 1 : 0];
  try { return new Intl.DisplayNames([lang === 'kz' ? 'kk' : 'ru'], { type: 'region' }).of(code); } catch { return ''; }
}

// Карьера сверху вниз: клуб, годы, аренда. Свежий переход из нашей ленты дополняет её.
function careerView(state, p, lang) {
  const list = career(p.id);
  const moved = (state.transfers ?? []).filter(x => x.playerName === p.name).sort((a, b) => b.date.localeCompare(a.date))[0];
  const club = state.clubs.find(c => moved && (c.name.ru === moved.to || c.name.kz === moved.to));
  if (club && list.length && list[0].clubId !== club.id && moved.date.slice(0, 7) >= list[0].from) {
    list[0] = { ...list[0], to: moved.date.slice(0, 7) };
    list.unshift({ from: moved.date.slice(0, 7), to: null, team: club.name.ru, clubId: club.id, kind: 3 });
  }
  if (!list.length) return '';
  const date = d => `${d.slice(5)}.${d.slice(0, 4)}`;
  const words = { 'No team': 'noClub', 'Career break': 'noClub', Unknown: 'noClub', Retired: 'retired' };
  return `<h3>${t('moves', lang)}</h3><ol class="career">` + list.map(x => {
    const own = state.clubs.find(c => c.id === x.clubId);
    const name = words[x.team] ? t(words[x.team], lang) : own ? own.name[lang] : x.team;
    const kind = x.kind === 1 ? t('loan', lang) : x.kind === 2 ? t('loanEnd', lang) : '';
    return `<li${own ? ` style="${themeStyle(own.id)}"` : ''}>${own ? crest(own) : teamByName(x.team) ? `<img class="crest" src="img/teams/${teamByName(x.team)}.webp" alt="" loading="lazy">` : '<i class="spot"></i>'}<span>${own ? `<a href="#/club/${h(own.id)}">${h(name)}</a>` : h(name)}${kind ? `<small>${kind}</small>` : ''}</span>`
      + `<time>${date(x.from)}, ${x.to ? date(x.to) : t('now', lang)}</time></li>`;
  }).join('') + `</ol>${sofaNote('sofaData', lang)}`;
}

// Карьера по сезонам, как в Sofascore: сезон, команда, матчи, голы, передачи, оценка.
const RESERVES = { Aktobe: 'aktobe', Astana: 'astana', Atyrau: 'atyrau', 'Irtysh Pavlodar': 'irtysh', 'FC Altay': 'altai', Kyzylzhar: 'kyzylzhar', Okzhetpes: 'okzhetpes', 'FC Tobol Kostanay': 'tobol',
  'Ordabasy Shymkent': 'ordabasy', 'FK Zhenys': 'zhenis', Ulytau: 'ulytau', 'Shakhter Karagandy': 'shakhter', 'FC Turan': 'turan', 'FC Yelimay': 'elimai', 'FC Kaspiy Aktau': 'kaspiy' };
function seasonTable(state, rows, lang) {
  let last = '';
  const line = r => {
    const spare = / Reserves?$/.test(r.name) ? r.name.replace(/ Reserves?$/, '') : null;
    const own = state.clubs.find(c => c.id === (r.clubId ?? RESERVES[spare]));
    const [code, age] = (r.nation ?? '').split(' U');
    const name = r.nation ? `${land(code, lang)}${age ? ` <small>${t('youth', lang).replace('{n}', age)}</small>` : ''}`
      : `${h(own ? own.name[lang] : spare ?? r.name)}${spare ? ` <small>${t('reserve', lang)}</small>` : ''}`;
    const mark = own ? crest(own) : `<img class="crest" src="img/teams/${r.teamId}.webp" alt="" loading="lazy">`;
    const same = r.season === last; last = r.season;
    return `<tr${same ? ' class="same"' : ''}${own ? ` style="${themeStyle(own.id)}"` : ''}><td>${same ? '' : r.season}</td><td>${own ? `<a href="#/club/${h(own.id)}">` : '<span>'}${mark}<b>${name}</b>${own ? '</a>' : '</span>'}</td>`
      + `<td>${r.played}</td><td>${r.goals || '–'}</td><td>${r.assists || '–'}</td><td>${r.rating ? rate(r.rating) : '–'}</td></tr>`;
  };
  const sum = key => rows.reduce((n, r) => n + r[key], 0);
  const scored = rows.filter(r => r.rating), played = scored.reduce((n, r) => n + r.played, 0);
  return `<table class="seasons"><thead><tr>${['colSeason', 'colTeam', 'colGames', 'colGoals', 'colAssists', 'colRating'].map(k => `<th>${t(k, lang)}</th>`).join('')}</tr></thead><tbody>${rows.map(line).join('')}</tbody>`
    + `<tfoot><tr><td></td><td>${t('total', lang)}</td>${['played', 'goals', 'assists'].map(k => `<td><b>${sum(k)}</b></td>`).join('')}<td>${played ? rate(scored.reduce((n, r) => n + r.rating * r.played, 0) / played) : '–'}</td></tr></tfoot></table>`;
}

function seasonsView(state, id, lang) {
  const list = seasons(id), clubs = list.filter(r => !r.nation), nation = list.filter(r => r.nation);
  return (clubs.length ? `<h3>${t('bySeason', lang)}</h3>${seasonTable(state, clubs, lang)}` : '')
    + (nation.length ? `<h3>${t('national', lang)}</h3>${seasonTable(state, nation, lang)}` : '')
    + (list.length ? `<p class="note">${t('colHint', lang)}</p>${sofaNote('sofaData', lang)}` : '');
}

// Матчи игрока строкой: соперник, минуты, гол, пас, оценка и результат. Пропущенные тоже видны.
function lastGames(state, p, lang, limit = Infinity) {
  const list = state.matches.filter(m => (m.status === 'live' || m.status === 'finished') && (m.homeId === p.clubId || m.awayId === p.clubId || state.events.some(e => e.matchId === m.id && e.playerId === p.id)))
    .sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff)).slice(0, limit);
  const line = m => {
    const own = state.lineups?.find(l => l.matchId === m.id && l.players.includes(p.id))?.clubId ?? state.events.find(e => e.matchId === m.id && (e.playerId === p.id || e.playerInId === p.id))?.clubId ?? p.clubId;
    const home = m.homeId === own, rival = state.clubs.find(c => c.id === (home ? m.awayId : m.homeId)), s = score(m, state.events), [us, them] = home ? [s.home, s.away] : [s.away, s.home];
    const mine = state.events.filter(e => e.matchId === m.id), did = f => mine.filter(f).length, minutes = playerStats(p.id, [m], mine, state.lineups).minutes, goal = e => e.type === 'goal' || e.type === 'penalty';
    const goals = did(e => e.playerId === p.id && goal(e)), passes = did(e => e.playerInId === p.id && goal(e)), card = ['red', 'yellow'].find(c => did(e => e.playerId === p.id && e.type === c));
    const res = us > them ? 'w' : us < them ? 'l' : 'd', played = minutes > 0 || m.ratings?.[p.id];
    return `<li class="outing${played ? '' : ' out'}"><a href="#/match/${h(m.id)}"><span class="vs">${crest(rival)}<b>${h(rival?.name[lang] ?? '')}</b><small>${t('round', lang)} ${h(m.round)}, ${t(home ? 'atHome' : 'atAway', lang).toLowerCase()}</small></span>`
      + (played ? `<span class="signs">${minutes ? `<em class="min">${minutes}'</em>` : ''}${goals ? `<em class="g">⚽${goals > 1 ? goals : ''}</em>` : ''}${passes ? `<em class="a" title="${t('assists', lang)}">${t('aShort', lang)}${passes > 1 ? passes : ''}</em>` : ''}${card ? `<em class="${card === 'red' ? 'rc' : 'yc'}"></em>` : ''}${rate(m.ratings?.[p.id])}</span>` : `<span class="signs none">${t('didNotPlay', lang)}</span>`)
      + `<strong>${us}:${them}</strong>${m.status === 'live' ? '<b class="res live">LIVE</b>' : `<b class="res ${res}">${t({ w: 'won', d: 'drawn', l: 'lost' }[res], lang)}</b>`}</a></li>`;
  };
  return list.length ? `<h3>${t(limit < 99 ? 'lastGames' : 'matches', lang)}</h3><ul class="plays">${list.map(line).join('')}</ul>${list.some(m => m.ratings) ? `<p class="note">${t('ratingSample', lang)}</p>` : ''}` : '';
}

function season26(id, lang) {
  const s = SOFA[id];
  if (!s?.[6]) return '';
  return `<h3>${t('season26', lang)}</h3>` + numbers([...(s[5] ? [[rate(s[5]), t('rating', lang)]] : []), [s[6], t('matches', lang)], [s[7], t('minutes', lang)],
    [s[8], t('goals', lang)], [s[9], t('assists', lang)]]) + sofaNote('sofaData', lang);
}

export function playerView(state, id, lang, now, tab = 'all') {
  const p = state.players.find(x => x.id === id);
  if (!p) return `<p class="empty">${t('notFound', lang)}</p>`;
  const club = state.clubs.find(c => c.id === p.clubId);
  const [pos, age] = PLAYERS[p.id] ?? [];
  const s = playerStats(id, state.matches, state.events, state.lineups);
  const facts = [[t('position', lang), pos && t(`pos${pos}`, lang)], [t('age', lang), age], [t('number', lang), p.number || ''],
    [t('height', lang), SOFA[id]?.[2] && `${SOFA[id][2]} ${t('cm', lang)}`], [t('foot', lang), SOFA[id]?.[4] && t(`foot${SOFA[id][4]}`, lang)], [t('country', lang), land(SOFA[id]?.[3], lang)],
    [t('value', lang), deep(id)?.value ? `€${deep(id).value >= 1e6 ? `${(deep(id).value / 1e6).toFixed(1).replace('.', ',')} ${t('mln', lang)}` : `${Math.round(deep(id).value / 1000)} ${t('ths', lang)}`}` : '']]
    .filter(([, value]) => value).map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
  const games = state.matches.filter(m => (m.status === 'live' || m.status === 'finished')
    && (state.lineups?.some(l => l.matchId === m.id && l.players.includes(id))
      || state.events.some(e => e.matchId === m.id && (e.playerId === id || e.playerInId === id))))
    .sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff));
  const words = p.name.split(' ');
  const tabs = { stats: playerReport(state, p, lang, 'stats'), career: careerReport(state, p, lang) + seasonsView(state, id, lang) };
  const moves = careerView(state, p, lang), known = { overview: true, stats: tabs.stats, career: tabs.career || moves, matches: games.length };
  const open = tab === 'all' || known[tab] ? tab : 'overview', on = name => open === 'all' || open === name;
  const names = Object.keys(known).filter(k => known[k]);
  const next = [...state.matches].filter(m => (m.status === 'live' || m.status === 'scheduled') && (m.homeId === p.clubId || m.awayId === p.clubId)).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))[0];
  const cols = (main, side) => main && side ? `<div class="cols"><div>${main}</div><aside>${side}</aside></div>` : main + side;
  return `<div class="person p-${THEMES[p.clubId]?.pattern ?? 'plain'}" style="${themeStyle(p.clubId)}">`
    + (p.number ? `<span class="shirt" aria-hidden="true">${h(p.number)}</span>` : '') + (bust(p.id) ? `<img class="face" src="${bust(p.id)}" alt="" width="640" height="653">` : figure('face'))
    + `<div class="bio">${club ? `<a href="#/club/${h(club.id)}">${crest(club)} ${h(club.name[lang])}</a>` : ''}`
    + `<h2>${words.length > 1 ? `<small>${h(words.slice(0, -1).join(' '))}</small> ` : ''}${h(words.at(-1))}</h2><dl>${facts}</dl><p class="acts">${SOFA[id]?.[6] && deep(id)?.stats ? `<a class="compare-link" href="#/compare/${h(id)}">${t('compareWith', lang)}</a>` : ''}<button type="button" class="compare-link" data-story="player" data-id="${h(id)}">${t('cardPic', lang)}</button></p></div></div>`
    + (names.length > 1 ? chips(names.map(k => [`#/player/${h(id)}/${k}`, t(k, lang), k === (open === 'all' ? 'overview' : open)])) : '')
    + (on('overview') ? (s.played ? `<h3>${t('season27', lang)}</h3>` + numbers([[s.played, t('matches', lang)], [s.minutes, t('minutes', lang)], [s.goals, t('goals', lang)],
      [s.assists, t('assists', lang)], [s.yellow, t('yellows', lang)], [s.red, t('reds', lang)]]) : '') + season26(id, lang) + recordsView(state, id, lang)
      + cols((games.length ? lastGames(state, p, lang, 5) : '') + strongView(id, lang) + playerReport(state, p, lang, 'main'), (next ? `<h3>${t('nextMatch', lang)}</h3>${nextPoster(state, next, lang)}` : '') + inClubView(state, p, lang) + similarView(state, id, lang)) : '')
    + (on('stats') ? tabs.stats : '') + (on('career') ? cols(tabs.career, moves) : '')
    + (on('matches') ? lastGames(state, p, lang) : '');
}

export const searchView = lang => `<input id="q" type="search" class="search" autocomplete="off" placeholder="${t('searchHint', lang)}" aria-label="${t('search', lang)}"><ul id="found" class="roster"></ul>`;

const plain = s => String(s).toLowerCase().replaceAll('ё', 'е');

export function searchResults(state, query, lang) {
  const q = plain(query).trim();
  if (q.length < 2) return '';
  const clubs = state.clubs.filter(c => plain(`${c.name.ru} ${c.name.kz}`).includes(q))
    .map(c => `<li><a href="#/club/${h(c.id)}">${crest(c, 'lg')}<span>${h(c.name[lang])}</span></a></li>`);
  const players = state.players.filter(p => plain(p.name).includes(q)).slice(0, 30).map(p => {
    const club = state.clubs.find(c => c.id === p.clubId);
    return `<li><a href="#/player/${h(p.id)}">${face(p, 44)}<span>${h(p.name)}</span><small>${h(club?.name[lang] ?? '')}</small></a></li>`;
  });
  return [...clubs, ...players].join('') || `<li class="empty">${t('notFound', lang)}</li>`;
}
