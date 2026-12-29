import { score } from './domain.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const SCORING = ['goal', 'penalty', 'own_goal'];
const FRESH_MS = 5 * 60000; // часы телефона с вводом и зрителя могут немного расходиться
const SHOW_MS = 5500;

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

const digit = (before, after) => before === after ? `<b>${after}</b>`
  : `<b class="flip"><i>${before}</i><i>${after}</i></b>`;

export function goalView(state, { event, match, before, after, scorerId }, lang) {
  const club = id => state.clubs.find(c => c.id === id);
  const scorer = club(scorerId);
  const color = /^#[0-9a-f]{6}$/i.test(scorer?.color ?? '') ? scorer.color : '#2cc4e0';
  const player = state.players.find(p => p.id === event.playerId)?.name;
  const kind = event.type === 'goal' ? '' : `<em>${t(event.type, lang)}</em>`;
  const team = id => `<span>${crest(club(id), 'lg')}${h(club(id)?.name[lang] ?? '?')}</span>`;
  return `<div class="goal" style="--club:${color}"><div class="stripe">${crest(scorer, 'xl')}<strong>ГОЛ!</strong></div>`
    + `<p class="scorer">${player ? `<b>${h(player)}</b> ` : ''}${h(`${event.minute}'`)} ${kind}</p>`
    + `<div class="board">${team(match.homeId)}<span class="nums">${digit(before.home, after.home)}<b>:</b>${digit(before.away, after.away)}</span>${team(match.awayId)}</div></div>`;
}

// Показывает голы по очереди; касание убирает текущий.
export function createGoalShow(root) {
  const queue = [];
  let timer = null;
  const next = () => {
    clearTimeout(timer);
    const html = queue.shift();
    root.innerHTML = html ?? '';
    timer = html ? setTimeout(next, SHOW_MS) : null;
  };
  root.addEventListener('click', next);
  return html => { queue.push(html); if (!timer) next(); };
}
