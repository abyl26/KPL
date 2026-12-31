// Вкладка «Статистика» у клуба: когда забивает, дома и в гостях, кто забивает, какой состав и прошлый сезон.
import { score, standings, ranking } from './domain.js';
import { PLAYERS } from './squads.js';
import { SOFA } from './sofa.js';
import { deep } from './deep.js';
import { TABLE_2026 } from './info.js';
import { rate, best, season, average, sofaNote } from './rating.js';
import { face } from './report.js';
import { escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const SCORING = ['goal', 'penalty', 'own_goal'];
const comma = (n, digits = 1) => n.toFixed(digits).replace('.', ',');
const isGoal = e => e.type === 'goal' || e.type === 'penalty';
const ours = (state, id) => state.matches.filter(m => m.status === 'finished' && (m.homeId === id || m.awayId === id));

// Голы по четвертям часа; добавленное время идёт в последний отрезок.
export function goalTimes(state, id) {
  const result = { scored: Array(6).fill(0), missed: Array(6).fill(0) }, games = new Set(ours(state, id).map(m => m.id));
  for (const e of state.events) {
    if (!games.has(e.matchId) || !SCORING.includes(e.type)) continue;
    const mine = (e.clubId === id) !== (e.type === 'own_goal');
    result[mine ? 'scored' : 'missed'][Math.max(0, Math.min(5, Math.ceil((e.minute || 1) / 15) - 1))]++;
  }
  return result;
}

// Показатель клуба и его место в лиге.
function numbersOf(state, id) {
  return state.clubs.map(c => {
    const games = ours(state, c.id), side = m => m.homeId === c.id ? 0 : 1;
    if (!games.length) return null;
    const goals = games.map(m => { const s = score(m, state.events); return side(m) ? [s.away, s.home] : [s.home, s.away]; });
    const mean = f => { const list = games.map(f).filter(n => n !== undefined); return list.length ? average(list) : null; };
    return { id: c.id, scoredAvg: average(goals.map(g => g[0])), concededAvg: average(goals.map(g => g[1])), clean: goals.filter(g => !g[1]).length, noGoals: goals.filter(g => !g[0]).length,
      ...Object.fromEntries(['possession', 'shots', 'onTarget', 'corners', 'fouls', 'offsides'].map(k => [k, mean(m => m.stats?.[k]?.[side(m)])])) };
  }).filter(Boolean);
}
const LOW = new Set(['concededAvg', 'noGoals', 'fouls', 'offsides']);

const people = (list, lang) => `<ol class="tops">${list.map(({ p, n }) => `<li><a href="#/player/${h(p.id)}">${face(p.id)}<span>${h(p.name)}</span><b>${n}</b></a></li>`).join('')}</ol>`;
const facts = list => `<dl class="facts-grid">${list.map(([name, value, extra]) => `<div><dt>${name}</dt><dd>${value}${extra ? `<small>${extra}</small>` : ''}</dd></div>`).join('')}</dl>`;

export function clubStats(state, id, lang) {
  const games = ours(state, id), own = state.players.filter(p => p.clubId === id), out = [];
  if (games.length) {
    const { scored, missed } = goalTimes(state, id), top = Math.max(1, ...scored, ...missed);
    out.push(`<h3>${t('whenGoals', lang)}</h3><div class="quarters"><p><i class="for"></i>${t('scored', lang)}<i class="against"></i>${t('conceded', lang)}</p><ol>${scored.map((n, i) =>
      `<li><span class="for" style="--h:${Math.round(n / top * 100)}%"><b>${n}</b></span><span class="against" style="--h:${Math.round(missed[i] / top * 100)}%"><b>${missed[i]}</b></span><small>${i * 15 + 1}–${(i + 1) * 15}</small></li>`).join('')}</ol></div>`);
    const row = side => standings(state.clubs, state.matches, state.events, side).find(r => r.clubId === id);
    out.push(`<h3>${t('homeAway', lang)}</h3><table class="split-table"><thead><tr><th></th>${['played', 'won', 'drawn', 'lost', 'goalsDiff', 'points'].map(k => `<th>${t(k, lang)}</th>`).join('')}</tr></thead><tbody>${[['atHome', 'home'], ['atAway', 'away']].map(([name, side]) => {
      const r = row(side);
      return `<tr><th>${t(name, lang)}</th><td>${r.played}</td><td>${r.won}</td><td>${r.drawn}</td><td>${r.lost}</td><td>${r.gf}:${r.ga}</td><td><b>${r.points}</b></td></tr>`;
    }).join('')}</tbody></table>`);
    const all = numbersOf(state, id), mine = all.find(x => x.id === id);
    const line = k => {
      if (mine[k] === null) return null;
      const place = 1 + all.filter(x => x[k] !== null && (LOW.has(k) ? x[k] < mine[k] : x[k] > mine[k])).length;
      return [t(k, lang), k === 'possession' ? `${Math.round(mine[k])}%` : k === 'clean' || k === 'noGoals' ? mine[k] : comma(mine[k]), t('nthPlace', lang).replace('{n}', place)];
    };
    out.push(`<h3>${t('inLeague', lang)}</h3>${facts(['scoredAvg', 'concededAvg', 'clean', 'noGoals', 'possession', 'shots', 'onTarget', 'corners', 'fouls', 'offsides'].map(line).filter(Boolean))}<p class="note">${t('inLeagueHint', lang)}</p>`);
    const events = state.events.filter(e => games.some(m => m.id === e.matchId));
    const lists = [['goals', e => isGoal(e) && e.playerId], ['assists', e => isGoal(e) && e.playerInId], ['yellows', e => e.type === 'yellow' && e.playerId]]
      .map(([key, pick]) => [key, ranking(events, own, pick, 5).map(r => ({ p: r.player, n: r.n }))]).filter(([, list]) => list.length);
    if (lists.length) out.push(`<h3>${t('season27', lang)}</h3><div class="top-lists">${lists.map(([key, list]) => `<section><h4>${t(key, lang)}</h4>${people(list, lang)}</section>`).join('')}</div>`);
  }
  const ages = own.map(p => PLAYERS[p.id]?.[1]).filter(Boolean), tall = own.map(p => SOFA[p.id]?.[2]).filter(Boolean), lands = own.map(p => SOFA[p.id]?.[3]).filter(Boolean);
  const worth = own.reduce((n, p) => n + (deep(p.id)?.value ?? 0), 0);
  const squad = [own.length && [t('players', lang), own.length], ages.length && [t('avgAge', lang), comma(average(ages)), t('years', lang)], tall.length && [t('avgHeight', lang), Math.round(average(tall)), t('cm', lang)],
    lands.length && [t('foreigners', lang), lands.filter(x => x !== 'KZ').length], ages.length && [t('under21', lang), ages.filter(n => n <= 21).length], worth && [t('squadValue', lang), `€${comma(worth / 1e6)}`, t('mln', lang)]].filter(Boolean);
  if (squad.length) out.push(`<h3>${t('squadNow', lang)}</h3>${facts(squad)}`);
  const place = TABLE_2026.findIndex(r => r[0] === id), old = TABLE_2026[place];
  if (old) out.push(`<h3>${t('season26', lang)}</h3>${facts([[t('place', lang), place + 1], [t('ptsTitle', lang), old[7]], [t('wins', lang), old[2]], [t('draws', lang), old[3]], [t('losses', lang), old[4]], [t('goalsTitle', lang), `${old[5]}:${old[6]}`]])}`);
  const known = own.filter(p => SOFA[p.id]?.[6]), by = i => known.filter(p => SOFA[p.id][i]).sort((a, b) => SOFA[b.id][i] - SOFA[a.id][i]).slice(0, 5).map(p => ({ p, n: SOFA[p.id][i] }));
  const past = [['goals', by(8)], ['assists', by(9)], ['rating', best(own, 450).slice(0, 5).map(p => ({ p, n: rate(season(p.id)) }))]].filter(([, list]) => list.length);
  if (past.length) out.push(`<h3>${t('squadIn26', lang)}</h3><div class="top-lists">${past.map(([key, list]) => `<section><h4>${t(key, lang)}</h4>${people(list, lang)}</section>`).join('')}</div>${sofaNote('sofaData', lang)}`);
  return out.join('') || `<p class="empty">${t('empty', lang)}</p>`;
}
