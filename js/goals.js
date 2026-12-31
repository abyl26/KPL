import { score } from './domain.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';
import { bust } from './photos.js';
import { frame, scene, strip } from './tv.js';

const SCORING = ['goal', 'penalty', 'own_goal'];
const FRESH_MS = 5 * 60000; // часы телефона с вводом и зрителя могут немного расходиться
const SHOW_MS = 5500;
const LINEUP_MS = 9000; // одиннадцать фамилий читают дольше
const CLOSE_MS = 3600; // заставка и линии крупным планом
const timeOf = html => html.includes('on-eleven') ? LINEUP_MS : /on-(open|line)"/.test(html) ? CLOSE_MS : SHOW_MS;

// Голы, появившиеся в идущих матчах с прошлой загрузки.
export function newGoals(prev, next, now) {
  if (!prev) return [];
  const seen = new Set(prev.events.map(e => e.id));
  const fresh = next.events.filter(e => SCORING.includes(e.type) && !seen.has(e.id) && now - Date.parse(e.createdAt) < FRESH_MS)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  const counted = next.events.filter(e => !fresh.includes(e));
  const goals = [];
  for (const event of fresh) {
    const match = next.matches.find(m => m.id === event.matchId);
    if (!match || match.status !== 'live') continue;
    const before = score(match, counted);
    counted.push(event);
    const after = score(match, counted);
    goals.push({ event, match, before, after, scorerId: after.home > before.home ? match.homeId : match.awayId });
  }
  return goals;
}

const CARDS = ['sub', 'yellow', 'red'];

// Всё, что стоит показать на весь экран: голы, замены и карточки идущих матчей.
export function newMoments(prev, next, now) {
  if (!prev) return [];
  const seen = new Set(prev.events.map(e => e.id));
  const live = id => next.matches.find(m => m.id === id && m.status === 'live');
  const cards = next.events.filter(e => CARDS.includes(e.type) && !seen.has(e.id) && now - Date.parse(e.createdAt) < FRESH_MS && live(e.matchId))
    .map(event => ({ event, match: live(event.matchId) }));
  return [...newGoals(prev, next, now), ...cards].sort((a, b) => Date.parse(a.event.createdAt) - Date.parse(b.event.createdAt));
}

const person = (state, id, way = '') => {
  const p = state.players.find(x => x.id === id);
  const src = bust(id);
  return `<div class="who-card ${way}">${src ? `<img src="${src}" alt="">` : '<i></i>'}<b>${p?.number || ''}</b><span>${h(p?.name ?? '')}</span></div>`;
};

// Замены и карточки: та же рамка лиги, что у гола.
export function momentView(state, moment, lang) {
  if (moment.before) return goalView(state, moment, lang);
  const { event, match } = moment;
  const club = state.clubs.find(c => c.id === event.clubId);
  const sub = event.type === 'sub';
  const goals = match && score(match, state.events);
  return frame(sub ? 'swap' : 'booking', club?.color, `${sub ? '' : `<i class="card-shape ${event.type}"></i>`}${t(`${event.type}Title`, lang)}`, `${event.minute}'`,
    `<div class="moment-people">${sub ? person(state, event.playerInId, 'in') + person(state, event.playerId, 'out') : person(state, event.playerId)}</div>`,
    match ? strip(state, match, `${goals.home} : ${goals.away}`, lang) : `<p class="moment-club">${crest(club)}${h(club?.name[lang] ?? '')}</p>`, scene(event.clubId));
}

const digit = (before, after) => before === after ? `<b>${after}</b>`
  : `<b class="flip"><i>${before}</i><i>${after}</i></b>`;

export function goalView(state, { event, match, before, after, scorerId }, lang) {
  const scorer = state.clubs.find(c => c.id === scorerId);
  const player = state.players.find(p => p.id === event.playerId);
  const src = bust(player?.id);
  const kind = event.type === 'goal' ? '' : `<small>${t(event.type, lang)}</small>`;
  return frame('strike', scorer?.color, h(scorer?.name[lang] ?? ''), `${event.minute}'`,
    `<div class="tv-strike">${crest(scorer, 'xl')}<strong>ГОЛ!</strong>${src ? `<img src="${src}" alt="">` : ''}</div>`
    + (player ? `<p class="tv-name">${player.number ? `<i>${player.number}</i>` : ''}<b>${h(player.name)}</b>${kind}</p>` : ''),
    strip(state, match, `<span class="nums">${digit(before.home, after.home)}<b>:</b>${digit(before.away, after.away)}</span>`, lang), scene(scorerId));
}

// Показывает голы по очереди; касание убирает текущий.
export function createGoalShow(root) {
  const queue = [];
  let timer = null;
  const next = () => {
    clearTimeout(timer);
    const html = queue.shift();
    root.innerHTML = html ?? '';
    timer = html ? setTimeout(next, timeOf(html)) : null;
  };
  root.addEventListener('click', next);
  return html => { queue.push(html); if (!timer) next(); };
}
