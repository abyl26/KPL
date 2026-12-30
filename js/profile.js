// Страница игрока и поиск.
import { playerStats } from './domain.js';
import { t } from './i18n.js';
import { photo, bust } from './photos.js';
import { PLAYERS } from './squads.js';
import { THEMES, themeStyle } from './themes.js';
import { crest, escapeHtml as h, matchCard } from './views.js';

const face = (p, size) => photo(p.id) ? `<img class="face" src="${photo(p.id)}" alt="" loading="lazy" width="${size}" height="${size}">` : '<i class="face none"></i>';

export const numbers = list => '<div class="numbers">' + list.map(([n, label]) => `<div><b>${n}</b><small>${label}</small></div>`).join('') + '</div>';

export function playerView(state, id, lang, now) {
  const p = state.players.find(x => x.id === id);
  if (!p) return `<p class="empty">${t('notFound', lang)}</p>`;
  const club = state.clubs.find(c => c.id === p.clubId);
  const [pos, age] = PLAYERS[p.id] ?? [];
  const s = playerStats(id, state.matches, state.events, state.lineups);
  const facts = [[t('position', lang), pos && t(`pos${pos}`, lang)], [t('age', lang), age], [t('number', lang), p.number || '']]
    .filter(([, value]) => value).map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
  const games = state.matches.filter(m => (m.status === 'live' || m.status === 'finished')
    && (state.lineups?.some(l => l.matchId === m.id && l.players.includes(id))
      || state.events.some(e => e.matchId === m.id && (e.playerId === id || e.playerInId === id))))
    .sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff));
  const words = p.name.split(' ');
  return `<div class="person p-${THEMES[p.clubId]?.pattern ?? 'plain'}" style="${themeStyle(p.clubId)}">`
    + (p.number ? `<span class="shirt" aria-hidden="true">${h(p.number)}</span>` : '') + (bust(p.id) ? `<img class="face" src="${bust(p.id)}" alt="" width="640" height="653">` : '')
    + `<div class="bio">${club ? `<a href="#/club/${h(club.id)}">${crest(club)} ${h(club.name[lang])}</a>` : ''}`
    + `<h2>${words.length > 1 ? `<small>${h(words.slice(0, -1).join(' '))}</small> ` : ''}${h(words.at(-1))}</h2><dl>${facts}</dl></div></div>`
    + `<h3>${t('season27', lang)}</h3>`
    + numbers([[s.played, t('matches', lang)], [s.minutes, t('minutes', lang)], [s.goals, t('goals', lang)],
      [s.assists, t('assists', lang)], [s.yellow, t('yellows', lang)], [s.red, t('reds', lang)]])
    + (games.length ? `<h3>${t('matches', lang)}</h3>${games.map(m => matchCard(state, m, lang, now)).join('')}` : '');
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
