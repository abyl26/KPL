import { score } from './domain.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';
import { bust, figure } from './photos.js';
import { ART } from './clubart.js';
import { themeStyle } from './themes.js';
import { light } from './plate.js';
import { frame, scene } from './tv.js';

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

// Кадр во весь экран: знак клуба сзади, крупный игрок, снизу имя и счёт.
const digit = (before, after) => before === after ? `<b>${after}</b>` : `<b class="flip"><i>${before}</i><i>${after}</i></b>`;
function scoreline(state, match, middle, lang) {
  const side = id => { const c = state.clubs.find(x => x.id === id); return `<span>${crest(c)}<b>${h(c?.name[lang] ?? '?')}</b></span>`; };
  return `<div class="hit-score">${side(match.homeId)}<strong>${middle}</strong>${side(match.awayId)}</div>`;
}
const portrait = p => bust(p?.id) ? `<img src="${bust(p.id)}" alt="" width="640" height="653">` : figure('', p?.number || '');
function hit(club, minute, title, inner, lang) {
  const art = ART[club?.id];
  return `<div class="hit" data-look="${art?.look ?? 'left'}" style="${themeStyle(club?.id)};--on:${light(club?.color) ? '#0a1420' : '#ffffff'}">`
    + (art ? `<svg class="hit-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="${art.mark}"/></svg>` : '')
    + `<header>${crest(club)}<b>${title || h(club?.name[lang] ?? '')}</b><em>${minute}&#39;</em></header>${inner}</div>`;
}
const nameRow = (p, note = '') => p ? `<p class="hit-name" style="--long:${Math.max(p.name.length, 12)}">${p.number ? `<i>${p.number}</i>` : ''}<b>${h(p.name)}</b>${note}</p>` : '';

// Замены и карточки: тот же кадр, что у гола.
export function momentView(state, moment, lang) {
  if (moment.before) return goalView(state, moment, lang);
  const { event, match } = moment, find = id => state.players.find(p => p.id === id);
  const club = state.clubs.find(c => c.id === event.clubId), sub = event.type === 'sub', title = t(`${event.type}Title`, lang);
  const goals = match && score(match, state.events), foot = match ? scoreline(state, match, `${goals.home}<b>:</b>${goals.away}`, lang) : '';
  const man = (p, way, label) => `<figure class="hit-man ${way}">${portrait(p)}<figcaption><small>${t(label, lang)}</small>${nameRow(p)}</figcaption></figure>`;
  const body = sub ? `<div class="hit-pair">${man(find(event.playerInId), 'in', 'cameOn')}${man(find(event.playerId), 'out', 'wentOff')}</div>${foot}`
    : `<div class="hit-stage">${portrait(find(event.playerId))}<strong class="shout small"><i class="card-shape ${event.type}"></i>${title}</strong></div><div class="hit-low">${nameRow(find(event.playerId))}${foot}</div>`;
  return frame(sub ? 'swap' : 'booking', club?.color, title, `${event.minute}'`, hit(club, event.minute, sub ? title : '', body, lang), '', scene(event.clubId));
}

export function goalView(state, { event, match, before, after, scorerId }, lang) {
  const club = state.clubs.find(c => c.id === scorerId), player = state.players.find(p => p.id === event.playerId);
  const note = event.type === 'goal' ? '' : `<small>${t(event.type, lang)}</small>`;
  return frame('strike', club?.color, h(club?.name[lang] ?? ''), `${event.minute}'`,
    hit(club, event.minute, '', `<div class="hit-stage">${player ? portrait(player) : ''}<strong class="shout">ГОЛ!</strong></div>`
      + `<div class="hit-low">${nameRow(player, note)}${scoreline(state, match, `${digit(before.home, after.home)}<b>:</b>${digit(before.away, after.away)}`, lang)}</div>`, lang), '', scene(scorerId));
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
