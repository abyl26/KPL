// Полезное болельщику: цифры клубов, итоги тура, ближайшие соперники, сравнение перед матчем, календарь.
import { score, standings } from './domain.js';
import { rate, season, average, best } from './rating.js';
import { PLAYERS } from './squads.js';
import { CLUB_INFO, TABLE_2026 } from './info.js';
import { themeStyle } from './themes.js';
import { crest, escapeHtml as h } from './views.js';
import { dream } from './pitch.js';
import { versus, face } from './report.js';
import { t } from './i18n.js';

const done = state => state.matches.filter(m => m.status === 'finished');
const club = (state, id) => state.clubs.find(c => c.id === id);
const comma = n => n.toFixed(1).replace('.', ',');

function table(state) {
  const games = done(state);
  return standings(state.clubs, state.matches, state.events).filter(r => r.played).map(r => {
    const mine = games.filter(m => m.homeId === r.clubId || m.awayId === r.clubId).sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff));
    const side = m => m.homeId === r.clubId ? 0 : 1;
    const goals = mine.map(m => { const s = score(m, state.events); return side(m) ? [s.away, s.home] : [s.home, s.away]; });
    const stat = k => { const list = mine.filter(m => m.stats?.[k]).map(m => m.stats[k][side(m)]); return list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0; };
    const streak = goals.findIndex(([a, b]) => a < b);
    return { ...r, clean: goals.filter(g => !g[1]).length, streak: streak < 0 ? goals.length : streak, shots: stat('shots'), possession: stat('possession') };
  });
}

export function clubNumbers(state, lang) {
  const rows = table(state);
  if (!rows.length) return '';
  const lists = [['bestAttack', r => r.gf / r.played, comma, 'perGame'], ['bestDefence', r => -r.ga / r.played, n => comma(Math.abs(n)), 'perGame'], ['clean', r => r.clean, String, 'matches'],
    ['unbeaten', r => r.streak, String, 'matches'], ['possession', r => r.possession, n => `${Math.round(n)}%`, 'avg'], ['shots', r => r.shots, comma, 'perGame']];
  return `<div class="club-numbers">${lists.map(([key, pick, format, unit]) => {
    const list = [...rows].sort((a, b) => pick(b) - pick(a)).slice(0, 5), all = rows.map(pick), low = Math.min(...all), high = Math.max(...all);
    return `<section><h3>${t(key, lang)}</h3><small>${t(unit, lang)}</small><ol>${list.map((r, i) => `<li style="${themeStyle(r.clubId)};--p:${Math.round(20 + (high > low ? (pick(r) - low) / (high - low) : 1) * 80)}%"><b>${i + 1}</b><a href="#/club/${h(r.clubId)}">${crest(club(state, r.clubId))}${h(club(state, r.clubId)?.name[lang] ?? '')}</a><strong>${format(pick(r))}</strong></li>`).join('')}</ol></section>`;
  }).join('')}</div>`;
}

const lastRound = state => {
  const list = done(state).map(m => m.round);
  return list.length ? Math.max(...list) : null;
};
const roundPlayers = (state, games) => games.flatMap(m => Object.entries(m.ratings ?? {}).map(([id, n]) => ({ p: state.players.find(x => x.id === id), n }))).filter(x => x.p).sort((a, b) => b.n - a.n);

export function roundReport(state, lang) {
  const round = lastRound(state);
  if (round === null) return '';
  const games = done(state).filter(m => m.round === round), goals = games.map(m => { const s = score(m, state.events); return { m, n: s.home + s.away, s }; });
  const total = goals.reduce((n, g) => n + g.n, 0), big = [...goals].sort((a, b) => b.n - a.n)[0], [hero] = roundPlayers(state, games);
  return `<section class="round-report"><h2>${t('roundTotals', lang).replace('{n}', h(round))}</h2><div>`
    + `<p><b>${total}</b><small>${t('goals', lang)}</small></p><p><b>${comma(total / games.length)}</b><small>${t('perGame', lang)}</small></p>`
    + `<a href="#/match/${h(big.m.id)}"><span>${crest(club(state, big.m.homeId))}<b>${big.s.home}:${big.s.away}</b>${crest(club(state, big.m.awayId))}</span><small>${t('topScoring', lang)}</small></a>`
    + (hero ? `<a class="hero-man" href="#/player/${h(hero.p.id)}" style="${themeStyle(hero.p.clubId)}">${face(hero.p.id)}<span><small>${t('roundHero', lang)}</small><b>${h(hero.p.name.split(' ').at(-1))}</b></span>${rate(hero.n)}</a>` : '')
    + `</div>${hero ? `<a class="more" href="#/table/round">${t('roundTeam', lang)}</a>` : ''}</section>`;
}

export function roundEleven(state, lang) {
  const round = lastRound(state), list = round === null ? [] : roundPlayers(state, done(state).filter(m => m.round === round));
  const eleven = Object.entries({ GK: 1, DF: 4, MF: 3, FW: 3 }).flatMap(([pos, n]) => list.filter(x => PLAYERS[x.p.id]?.[0] === pos).slice(0, n));
  if (eleven.length < 11) return `<p class="empty">${t('empty', lang)}</p>`;
  const marks = new Map(eleven.map(x => [x.p.id, x.n]));
  return `<h3>${t('roundTeam', lang)}: ${t('round', lang)} ${h(round)}</h3>${dream(state, eleven.map(x => x.p), '4-3-3', lang, id => marks.get(id))}<p class="note">${t('ratingSample', lang)}</p>`;
}

// Пять ближайших соперников и их место: видно, лёгкий впереди отрезок или тяжёлый.
export function rivals(state, id, lang) {
  const next = state.matches.filter(m => m.status === 'scheduled' && (m.homeId === id || m.awayId === id)).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff)).slice(0, 5);
  if (!next.length) return '';
  const rows = standings(state.clubs, state.matches, state.events), fresh = !rows.some(r => r.played);
  return `<h3>${t('nextRivals', lang)}</h3><div class="rivals">${next.map(m => {
    const other = m.homeId === id ? m.awayId : m.homeId, place = fresh ? TABLE_2026.findIndex(r => r[0] === other) + 1 : rows.findIndex(r => r.clubId === other) + 1;
    return `<a href="#/match/${h(m.id)}" class="${!place ? '' : place <= 5 ? 'hard' : place > 11 ? 'easy' : 'even'}">${crest(club(state, other), 'lg')}<b>${h(club(state, other)?.name[lang] ?? '')}</b><small>${t(m.homeId === id ? 'atHome' : 'atAway', lang)}</small><span>${place ? t('nthPlace', lang).replace('{n}', place) : '–'}</span></a>`;
  }).join('')}</div>${fresh ? `<p class="note">${t('place26Note', lang)}</p>` : ''}`;
}

export function duelPreview(state, match, lang) {
  const ids = [match.homeId, match.awayId], rows = table(state), all = standings(state.clubs, state.matches, state.events);
  const [a, b] = ids.map(id => rows.find(r => r.clubId === id));
  const old = ids.map(id => TABLE_2026.findIndex(r => r[0] === id) + 1);
  const level = ids.map(id => average(best(state.players.filter(p => p.clubId === id), 450).slice(0, 11).map(p => season(p.id))));
  const lines = [];
  if (a && b) lines.push(versus(t('place', lang), all.findIndex(r => r.clubId === ids[0]) + 1, all.findIndex(r => r.clubId === ids[1]) + 1, String, true), versus(t('ptsTitle', lang), a.points, b.points),
    versus(t('scoredAvg', lang), a.gf / a.played, b.gf / b.played, comma), versus(t('concededAvg', lang), a.ga / a.played, b.ga / b.played, comma, true), versus(t('clean', lang), a.clean, b.clean));
  if (old[0] && old[1]) lines.push(versus(t('place26', lang), old[0], old[1], String, true));
  if (level[0] && level[1]) lines.push(versus(t('squadLevel', lang), level[0], level[1], n => n.toFixed(2).replace('.', ',')));
  if (!lines.length) return '';
  const star = id => { const [p] = best(state.players.filter(x => x.clubId === id), 450); return p ? `<a href="#/player/${h(p.id)}" style="${themeStyle(id)}">${face(p.id)}<span><b>${h(p.name.split(' ').at(-1))}</b><small>${t('season26', lang)}</small></span>${rate(season(p.id))}</a>` : '<span></span>'; };
  const accent = id => themeStyle(id).match(/--accent-club:([^;]+)/)?.[1] ?? '#2cc4e0';
  return `<h3>${t('compareClubs', lang)}</h3><ul class="versus" style="--one:${accent(ids[0])};--two:${accent(ids[1])}">${lines.join('')}</ul><h3>${t('keyPlayers', lang)}</h3><div class="key-men">${ids.map(star).join('')}</div>`;
}

// Время начала лига объявляет ближе к туру, поэтому в календарь идёт весь день.
const localDay = (iso, add = 0) => new Date(Date.parse(iso) + 5 * 3600000 + add * 86400000).toISOString().slice(0, 10).replaceAll('-', '');
const calendar = events => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KPL Live//RU', ...events, 'END:VCALENDAR', ''].join('\r\n');
function calendarDay(state, match, lang) {
  const name = `${club(state, match.homeId)?.name[lang]} – ${club(state, match.awayId)?.name[lang]}`, info = CLUB_INFO[match.homeId];
  const safe = s => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, ' ');
  return ['BEGIN:VEVENT', `UID:${match.id}@kpl-live`, `DTSTAMP:${localDay(match.kickoff)}T000000Z`,
    `DTSTART;VALUE=DATE:${localDay(match.kickoff)}`, `DTEND;VALUE=DATE:${localDay(match.kickoff, 1)}`, `SUMMARY:${safe(name)}`, `DESCRIPTION:${safe(`${t('round', lang)} ${match.round}. ${t('calNote', lang)}`)}`,
    ...(info ? [`LOCATION:${safe(`${info.stadium}, ${info.city[lang]}`)}`] : []), 'END:VEVENT'];
}
export const matchDay = (state, match, lang) => calendar(calendarDay(state, match, lang));
// Все оставшиеся матчи клуба одним файлом.
export const seasonCalendar = (state, id, lang) => calendar(state.matches.filter(m => m.status === 'scheduled' && (m.homeId === id || m.awayId === id)).flatMap(m => calendarDay(state, m, lang)));
export const matchTools = (match, lang) => `<div class="tools">${match.status === 'scheduled' ? `<button type="button" data-cal="${h(match.id)}">${t('toCalendar', lang)}</button>` : ''}<button type="button" data-story="match" data-id="${h(match.id)}">${t('story', lang)}</button><button type="button" data-share>${t('share', lang)}</button></div>`;
