// Рекорды игрока: в чём он среди трёх лучших лиги по цифрам 2026 года и кто рядом.
import { SOFA } from './sofa.js';
import { PLAYERS } from './squads.js';
import { deep } from './deep.js';
import { sofaNote } from './rating.js';
import { escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const ENOUGH = 900;
const METRICS = [['goals', id => SOFA[id][8]], ['assists', id => SOFA[id][9]], ['rating', id => SOFA[id][7] >= ENOUGH ? SOFA[id][5] : 0], ['minutes', id => SOFA[id][7]],
  ...['saves', 'cleanSheets', 'keyPasses', 'dribbles', 'shots', 'onTarget', 'recoveries', 'clearances'].map(key => [key, id => deep(id)?.stats?.[key] ?? 0])];
// Прошлый сезон не меняется, поэтому таблицы считаем один раз.
let tables = null;
const league = () => tables ??= METRICS.map(([key, of]) => ({ key, rows: Object.keys(SOFA).filter(id => PLAYERS[id] && SOFA[id][6]).map(id => ({ id, value: of(id) })).filter(r => r.value > 0).sort((a, b) => b.value - a.value) }));

export function records(id) {
  return league().flatMap(({ key, rows }) => {
    const me = rows.find(r => r.id === id);
    if (!me) return [];
    const place = 1 + rows.filter(r => r.value > me.value).length, rival = place === 1 ? rows.find(r => r.id !== id) : rows[0];
    return place <= 3 && rival ? [{ key, place, value: me.value, rival }] : [];
  }).sort((a, b) => a.place - b.place).slice(0, 4);
}

export function recordsView(state, id, lang) {
  const list = records(id), show = (key, n) => key === 'rating' ? n.toFixed(2).replace('.', ',') : n;
  const name = key => t(key === 'rating' || key === 'minutes' ? key : `n_${key}`, lang);
  if (!list.length) return '';
  return `<h3>${t('recTitle', lang)}</h3><ul class="records">${list.map(r => {
    const man = state.players.find(p => p.id === r.rival.id), who = man ? `<a href="#/player/${h(man.id)}">${h(man.name.split(' ').at(-1))}</a>, ` : '';
    return `<li class="p${r.place}"><b>${show(r.key, r.value)}</b><span><strong>${name(r.key)}</strong><em>${t('nthPlace', lang).replace('{n}', r.place)}</em><small>${t(r.place === 1 ? 'recNext' : 'recFirst', lang)} ${who}${show(r.key, r.rival.value)}</small></span></li>`;
  }).join('')}</ul>${sofaNote('recNote', lang)}`;
}
