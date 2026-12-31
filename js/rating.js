// Оценки игроков: цвет по уровню, среднее и лучшие за сезон 2026 (данные Sofascore).
import { SOFA, SOFA_URL } from './sofa.js';
import { PLAYERS } from './squads.js';
import { t } from './i18n.js';

const LEVELS = [[9, 'r9'], [8, 'r8'], [7, 'r7'], [6.5, 'r65'], [6, 'r6'], [0, 'r5']];
export const rate = n => n > 0 ? `<em class="rate ${LEVELS.find(([from]) => Math.round(n * 10) / 10 >= from)[1]}">${n.toFixed(1)}</em>` : '';

export function average(list) {
  const known = list.filter(n => n > 0);
  return known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length * 100) / 100 : 0;
}

export const season = id => SOFA[id]?.[5] ?? 0;
// Случайные выходы на замену в лучшие не попадают: нужно 900 минут.
const ENOUGH = 900;
export const best = (players, minutes = ENOUGH) => players.filter(p => season(p.id) && SOFA[p.id][7] >= minutes)
  .sort((a, b) => season(b.id) - season(a.id));

export function bestEleven(players) {
  const list = best(players);
  return Object.entries({ GK: 1, DF: 4, MF: 3, FW: 3 }).flatMap(([pos, n]) => list.filter(p => PLAYERS[p.id]?.[0] === pos).slice(0, n));
}

export const sofaNote = (key, lang) => `<p class="note">${t(key, lang)} <a href="${SOFA_URL}" target="_blank" rel="noopener">Sofascore</a></p>`;
