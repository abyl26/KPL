// Герой шапки и карточка игрока, которая выезжает по нажатию в расстановке.
import { playerStats } from './domain.js';
import { bust, figure } from './photos.js';
import { rate, season, sofaNote } from './rating.js';
import { SOFA } from './sofa.js';
import { PLAYERS } from './squads.js';
import { spotNames } from './report.js';
import { themeStyle } from './themes.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const begun = m => m.status === 'live' || m.status === 'finished';

// Лучший по оценке из состава, до матча лучший по прошлому сезону. Нужен портрет.
export function matchStar(state, match, clubId) {
  const line = state.lineups?.find(l => l.matchId === match.id && l.clubId === clubId)?.players;
  const list = state.players.filter(p => p.clubId === clubId && bust(p.id) && (!line || line.includes(p.id)));
  const mark = p => (begun(match) && match.ratings?.[p.id]) || season(p.id) / 100;
  return list.sort((a, b) => mark(b) - mark(a))[0] ?? null;
}

export function playerCard(state, match, id, lang) {
  const p = state.players.find(x => x.id === id);
  if (!p) return '';
  const club = state.clubs.find(c => c.id === p.clubId), words = p.name.split(' '), last = SOFA[id], started = begun(match);
  const where = spotNames(id, lang).slice(0, 2).join(', ') || (PLAYERS[id]?.[0] ? t(`pos${PLAYERS[id][0]}`, lang) : '');
  const cells = list => `<div class="cells">${list.map(([value, key]) => `<div><b>${value}</b><small>${t(key, lang)}</small></div>`).join('')}</div>`;
  const s = playerStats(id, [match], state.events, state.lineups);
  const subs = state.events.filter(e => e.matchId === match.id && e.type === 'sub');
  const off = subs.find(e => e.playerId === id), on = subs.find(e => e.playerInId === id);
  // В идущем матче минуты ещё не известны, их не показываем.
  const now = cells([...(match.status === 'finished' ? [[s.minutes, 'minutes']] : []), [s.goals, 'goals'], [s.assists, 'assists']]);
  const signs = [s.yellow ? `<li><em class="yc"></em>${t('yellow', lang)}</li>` : '', s.red ? `<li><em class="rc"></em>${t('red', lang)}</li>` : '',
    on ? `<li class="up">↑ ${t('cameOn', lang)} ${h(`${on.minute}'`)}</li>` : '', off ? `<li class="down">↓ ${t('wentOff', lang)} ${h(`${off.minute}'`)}</li>` : ''].join('');
  const before = last?.[6] ? `<h3>${t('season26', lang)}</h3>${cells([[last[6], 'matches'], [last[8], 'goals'], [last[9], 'assists']])}${sofaNote('sofaData', lang)}` : '';
  return `<article style="${themeStyle(p.clubId)}"><header>${crest(club, 'xl')}${p.number ? `<i aria-hidden="true">${h(p.number)}</i>` : ''}`
    + (bust(id) ? `<img src="${bust(id)}" alt="" width="640" height="653">` : figure('', p.number || ''))
    + `<div><small>${h(words.slice(0, -1).join(' '))}</small><h2>${h(words.at(-1))}</h2><p>${[club?.name[lang], where].filter(Boolean).map(h).join(', ')}</p></div>`
    + `${rate(started ? match.ratings?.[id] ?? 0 : season(id))}</header>`
    + `<div class="in">${started ? `<h3>${t('inMatch', lang)}</h3>${now}${signs ? `<ul>${signs}</ul>` : ''}${match.ratings?.[id] ? `<p class="note">${t('ratingSample', lang)}</p>` : ''}` : ''}${before}</div>`
    + `<footer><a class="go" href="#/player/${h(id)}">${t('playerPage', lang)}</a><button type="button" data-close>${t('close', lang)}</button></footer></article>`;
}
