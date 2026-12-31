// «Что если?»: счёт оставшихся матчей ставит посетитель, таблица пересчитывается сразу.
import { standings } from './domain.js';
import { TABLE_2026 } from './info.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const open = m => m.status !== 'finished';
const valid = p => Array.isArray(p) && p.length === 2 && p.every(n => Number.isInteger(n) && n >= 0 && n <= 9);

export const cleanPicks = (state, picks) => Object.fromEntries(Object.entries(picks ?? {})
  .filter(([id, p]) => valid(p) && state.matches.some(m => m.id === id && open(m))));

export function applyPicks(state, picks) {
  const chosen = cleanPicks(state, picks);
  const goals = Object.entries(chosen).flatMap(([id, score]) => {
    const m = state.matches.find(x => x.id === id);
    return [m.homeId, m.awayId].flatMap((clubId, side) => Array.from({ length: score[side] }, (_, i) => ({ id: `if-${id}-${side}-${i}`, matchId: id, type: 'goal', clubId, playerId: null, minute: 1 })));
  });
  return { ...state, matches: state.matches.map(m => chosen[m.id] ? { ...m, status: 'finished' } : m),
    events: [...state.events.filter(e => !chosen[e.matchId]), ...goals] };
}

// Нажатие добавляет гол, после девяти снова ноль; без стороны счёт стирается.
export function bump(picks, id, side) {
  const { [id]: old = [0, 0], ...rest } = picks;
  if (side === null) return rest;
  return { ...rest, [id]: old.map((n, i) => i === side ? (n + 1) % 10 : n) };
}

// Заполнить тур: чем выше клуб был в 2026 году, тем вероятнее его голы.
export function fillRound(state, picks, round, random = Math.random) {
  const power = id => { const i = TABLE_2026.findIndex(r => r[0] === id); return 1.75 - (i < 0 ? 15 : i) * .06; };
  const goals = mean => { let n = 0, p = random(); const limit = Math.exp(-mean); while (p > limit && n < 6) { n += 1; p *= random(); } return n; };
  const next = { ...picks };
  for (const m of state.matches) if (m.round === round && open(m) && !valid(next[m.id])) next[m.id] = [goals(power(m.homeId) + .25), goals(power(m.awayId))];
  return next;
}

export function whatIfView(state, lang, picks, asked) {
  const rounds = [...new Set(state.matches.filter(open).map(m => m.round))].sort((a, b) => a - b);
  if (!rounds.length) return `<p class="empty">${t('empty', lang)}</p>`;
  const round = rounds.includes(asked) ? asked : rounds[0], i = rounds.indexOf(round);
  const name = id => h(state.clubs.find(c => c.id === id)?.name[lang] ?? '?'), club = id => state.clubs.find(c => c.id === id);
  const step = (j, sign, label) => rounds[j] === undefined ? '<span></span>' : `<a href="#/table/whatif/r${rounds[j]}" aria-label="${label}">${sign}</a>`;
  const digit = (m, side) => `<button type="button" data-bump="${h(m.id)}:${side}" aria-label="${name(side ? m.awayId : m.homeId)}: +1">${valid(picks[m.id]) ? picks[m.id][side] : '–'}</button>`;
  const games = state.matches.filter(m => m.round === round && open(m)).map(m => `<li class="${valid(picks[m.id]) ? 'set' : ''}"><span>${name(m.homeId)}${crest(club(m.homeId))}</span>${digit(m, 0)}${digit(m, 1)}<span>${crest(club(m.awayId))}${name(m.awayId)}</span>`
    + `${valid(picks[m.id]) ? `<button type="button" class="wipe" data-bump="${h(m.id)}:x" aria-label="${t('wipe', lang)}">×</button>` : ''}</li>`).join('');
  const now = standings(state.clubs, state.matches, state.events).map(r => r.clubId), after = applyPicks(state, picks);
  const rows = standings(after.clubs, after.matches, after.events).map((r, place, all) => {
    const move = now.indexOf(r.clubId) - place;
    const zone = place === 0 ? 'cl' : place < 3 ? 'co' : all.length > 13 && place >= all.length - 2 ? 'down' : '';
    return `<li class="${zone ? `z-${zone}` : ''}"><b>${place + 1}</b>${crest(club(r.clubId))}<a href="#/club/${h(r.clubId)}">${name(r.clubId)}</a><i class="${move > 0 ? 'up' : move < 0 ? 'fall' : ''}">${move ? `${move > 0 ? '▲' : '▼'}${Math.abs(move)}` : ''}</i><small>${r.played}</small><strong>${r.points}</strong></li>`;
  }).join('');
  const set = Object.keys(cleanPicks(state, picks)).length;
  return `<section class="whatif"><div class="if-games"><p class="lead">${t('ifHint', lang)}</p><nav class="rounds">${step(i - 1, '‹', t('prevRound', lang))}<b>${t('round', lang)} ${h(round)}</b>${step(i + 1, '›', t('nextRound', lang))}</nav><ul>${games}</ul>`
    + `<div class="tools"><button type="button" data-fill="${h(round)}">${t('ifFill', lang)}</button><button type="button" data-fill="all">${t('ifFillAll', lang)}</button>${set ? `<button type="button" data-fill="none">${t('ifReset', lang)}</button>` : ''}</div></div>`
    + `<div class="if-table"><ol>${rows}</ol><button type="button" class="go" data-story="table">${t('storyTable', lang)}</button></div></section>`;
}
