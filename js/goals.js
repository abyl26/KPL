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
const GOAL_MS = 7600; // вспышка, игрок, новый счёт
const LINEUP_MS = 9000; // одиннадцать фамилий читают дольше
const CLOSE_MS = 3600; // заставка и линии крупным планом
const timeOf = html => html.includes('on-strike') ? GOAL_MS : html.includes('on-eleven') ? LINEUP_MS : /on-(open|line)"/.test(html) ? CLOSE_MS : SHOW_MS;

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

const CARDS = ['sub', 'yellow', 'red', 'missed'];

// Перерыв, конец матча и лучший игрок: по смене отрезка между двумя загрузками.
function newPhases(prev, next) {
  return next.matches.flatMap(match => {
    const old = prev.matches.find(m => m.id === match.id);
    if (old?.status !== 'live') return [];
    if (match.status === 'live' && match.period === 'half' && old.period !== 'half') return [{ phase: 'half', match }];
    if (match.status !== 'finished') return [];
    const [id, mark] = Object.entries(match.ratings ?? {}).sort((a, b) => b[1] - a[1])[0] ?? [];
    return [{ phase: 'full', match }, ...(next.players.some(p => p.id === id) ? [{ phase: 'best', match, playerId: id, mark }] : [])];
  });
}

// Какой это гол игрока в матче: автоголы не считаем.
export function tallyOf(state, event) {
  if (!event.playerId || event.type === 'own_goal') return 0;
  const own = state.events.filter(e => e.matchId === event.matchId && e.playerId === event.playerId && ['goal', 'penalty'].includes(e.type));
  return Math.max(1, own.filter(e => e.id === event.id || Date.parse(e.createdAt) < Date.parse(event.createdAt)
    || (e.createdAt === event.createdAt && own.indexOf(e) < own.findIndex(x => x.id === event.id))).length);
}

// Всё, что стоит показать на весь экран: голы, замены и карточки идущих матчей.
export function newMoments(prev, next, now) {
  if (!prev) return [];
  const seen = new Set(prev.events.map(e => e.id));
  const live = id => next.matches.find(m => m.id === id && m.status === 'live');
  const cards = next.events.filter(e => CARDS.includes(e.type) && !seen.has(e.id) && now - Date.parse(e.createdAt) < FRESH_MS && live(e.matchId))
    .map(event => ({ event, match: live(event.matchId) }));
  return [...[...newGoals(prev, next, now), ...cards].sort((a, b) => Date.parse(a.event.createdAt) - Date.parse(b.event.createdAt)), ...newPhases(prev, next)];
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
    + `<header>${crest(club)}<b>${title || h(club?.name[lang] ?? '')}</b>${minute ? `<em>${minute}&#39;</em>` : ''}</header>${inner}</div>`;
}
const nameRow = (p, note = '') => p ? `<p class="hit-name" style="--long:${Math.max(p.name.length, 12)}">${p.number ? `<i>${p.number}</i>` : ''}<b>${h(p.name)}</b>${note}</p>` : '';

// Замены и карточки: тот же кадр, что у гола.
export function momentView(state, moment, lang) {
  if (moment.before) return goalView(state, moment, lang);
  if (moment.phase) return phaseView(state, moment, lang);
  const { event, match } = moment, missed = event.type === 'missed', find = id => state.players.find(p => p.id === id);
  const club = state.clubs.find(c => c.id === event.clubId), sub = event.type === 'sub', title = t(`${event.type}Title`, lang);
  const goals = match && score(match, state.events), foot = match ? scoreline(state, match, `${goals.home}<b>:</b>${goals.away}`, lang) : '';
  const man = (p, way, label) => `<figure class="hit-man ${way}">${portrait(p)}<figcaption><small>${t(label, lang)}</small>${nameRow(p)}</figcaption></figure>`;
  const body = sub ? `<div class="hit-pair">${man(find(event.playerInId), 'in', 'cameOn')}${man(find(event.playerId), 'out', 'wentOff')}</div>${foot}`
    : `<div class="hit-stage">${portrait(find(event.playerId))}<strong class="shout small">${missed ? '' : `<i class="card-shape ${event.type}"></i>`}${title}</strong></div><div class="hit-low">${nameRow(find(event.playerId))}${foot}</div>`;
  return frame(sub ? 'swap' : missed ? 'booking on-missed' : 'booking', club?.color, title, `${event.minute}'`, hit(club, event.minute, sub ? title : '', body, lang), '', scene(event.clubId));
}

// Перерыв и финал: счёт двух команд и кто забил. Лучший игрок: портрет и оценка.
function phaseView(state, { phase, match, playerId, mark }, lang) {
  const find = id => state.clubs.find(c => c.id === id), goals = score(match, state.events), title = t(`phase_${phase}`, lang);
  if (phase === 'best') {
    const p = state.players.find(x => x.id === playerId), club = find(p?.clubId);
    return frame('booking on-best', club?.color, title, '', hit(club, '', '', `<div class="hit-stage">${portrait(p)}<strong class="shout small">${title}</strong></div>`
      + `<div class="hit-low">${nameRow(p, `<span class="best-mark">${mark.toFixed(1)}</span>`)}${scoreline(state, match, `${goals.home}<b>:</b>${goals.away}`, lang)}</div>`, lang), '', scene(club?.id));
  }
  const side = (id, home) => {
    const men = new Map();
    for (const e of state.events.filter(e => e.matchId === match.id && SCORING.includes(e.type) && ((e.clubId === match.homeId) !== (e.type === 'own_goal')) === home).sort((a, b) => a.minute - b.minute)) {
      men.set(e.playerId, [...(men.get(e.playerId) ?? []), `${e.minute}&#39;`]);
    }
    const list = [...men].slice(0, 4).map(([pid, when]) => `<li>${h(state.players.find(p => p.id === pid)?.name.split(' ').at(-1) ?? t('goal', lang))} ${when.join(', ')}</li>`).join('');
    return `<span>${crest(find(id), 'xl')}<b>${h(find(id)?.name[lang] ?? '?')}</b>${list ? `<ul>${list}</ul>` : ''}</span>`;
  };
  return frame('score on-phase', find(match.homeId)?.color, title, '', `<h2 class="phase-word">${title}</h2><div class="tv-final">${side(match.homeId, true)}<strong>${goals.home} : ${goals.away}</strong>${side(match.awayId, false)}</div>`, '', scene(match.homeId, match.awayId));
}

// Вспышка: экран закрывает цвет клуба и раскрывается так, как принято у этого клуба.
const burst = id => `<div class="burst b-${h(id)}" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}${ART[id] ? `<svg viewBox="0 0 24 24"><path d="${ART[id].mark}"/></svg>` : ''}</div>`;

// Что изменил гол: счёт сравнялся, команда вышла вперёд или это самые последние минуты.
function turn(event, match, before, after, scorerId, lang) {
  if (event.minute >= 88) return t('turnLate', lang);
  const [mine, theirs] = scorerId === match.homeId ? ['home', 'away'] : ['away', 'home'];
  if (after[mine] === after[theirs]) return t('turnLevel', lang);
  return before[mine] === before[theirs] ? t('turnLead', lang) : '';
}

export function goalView(state, { event, match, before, after, scorerId, tally = tallyOf(state, event) }, lang) {
  const club = state.clubs.find(c => c.id === scorerId), player = state.players.find(p => p.id === event.playerId);
  const note = [event.type === 'goal' ? '' : t(event.type, lang), turn(event, match, before, after, scorerId, lang)].filter(Boolean).map(x => `<small>${x}</small>`).join('');
  const word = t(tally === 2 ? 'shoutTwo' : tally === 3 ? 'shoutThree' : 'shoutGoal', lang);
  return frame('strike', club?.color, h(club?.name[lang] ?? ''), `${event.minute}'`,
    hit(club, event.minute, '', `<div class="hit-stage">${player ? portrait(player) : ''}<strong class="shout" style="--w:${word.length}">${word}</strong></div>`
      + `<div class="hit-low">${nameRow(player)}${note ? `<p class="hit-notes">${note}</p>` : ''}${scoreline(state, match, `${digit(before.home, after.home)}<b>:</b>${digit(before.away, after.away)}`, lang)}</div>`, lang) + (club ? burst(club.id) : ''), '', scene(scorerId));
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
