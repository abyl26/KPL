// Дополнения к странице игрока: чем он силён, какой он в своём клубе и на кого похож.
import { SOFA } from './sofa.js';
import { PLAYERS } from './squads.js';
import { deep } from './deep.js';
import { betterThan, face, SHOW } from './report.js';
import { rate, season } from './rating.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const ENOUGH = 900;
const known = id => SOFA[id]?.[7] >= ENOUGH && deep(id)?.stats && SHOW[PLAYERS[id]?.[0]];
// Сравнение со всей лигой считается один раз: данные прошлого сезона не меняются.
const shares = new Map();
function profile(id) {
  if (!shares.has(id)) shares.set(id, SHOW[PLAYERS[id][0]].map(key => ({ key, share: betterThan(id, key) })));
  return shares.get(id);
}

export const strengths = id => known(id) ? profile(id).filter(x => x.share >= 70).sort((a, b) => b.share - a.share).slice(0, 3) : [];

export function similar(id, players) {
  if (!known(id)) return [];
  const mine = profile(id), far = p => profile(p.id).reduce((n, x, i) => n + (x.share - mine[i].share) ** 2, 0);
  return players.filter(p => p.id !== id && known(p.id) && PLAYERS[p.id][0] === PLAYERS[id][0])
    .map(p => ({ p, n: far(p) })).sort((a, b) => a.n - b.n).slice(0, 4).map(x => x.p);
}

// Место среди партнёров по цифрам прошлого сезона; нулевые показатели пропускаем.
export function clubPlaces(players, p) {
  const team = players.filter(x => x.clubId === p.clubId && SOFA[x.id]?.[6]);
  return [['rating', 5], ['minutes', 7], ['goals', 8], ['assists', 9]].filter(([, i]) => SOFA[p.id]?.[i]).map(([key, i]) =>
    ({ key, value: SOFA[p.id][i], place: 1 + team.filter(x => SOFA[x.id][i] > SOFA[p.id][i]).length, of: team.length }));
}

export function strongView(id, lang) {
  const list = strengths(id);
  return list.length ? `<h3>${t('strongIn', lang)}</h3><ul class="strong">${list.map(x => `<li style="--p:${x.share}%"><b>${x.share}%</b><span>${t(`n_${x.key}`, lang)}</span></li>`).join('')}</ul><p class="note">${t(`strongHint${PLAYERS[id][0]}`, lang)}</p>` : '';
}

export function inClubView(state, p, lang) {
  const list = clubPlaces(state.players, p);
  return list.length && list[0].of > 3 ? `<h3>${t('inClub', lang)}</h3><ul class="in-club">${list.map(x => `<li><span>${t(x.key, lang)}</span><em>${x.key === 'rating' ? rate(x.value) : x.value}</em><b>${t('nthPlace', lang).replace('{n}', x.place)}</b></li>`).join('')}</ul><p class="note">${t('inClubHint', lang).replace('{n}', list[0].of)}</p>` : '';
}

export function similarView(state, id, lang) {
  const list = similar(id, state.players);
  return list.length ? `<h3>${t('similar', lang)}</h3><ul class="alike">${list.map(p => `<li><a href="#/player/${h(p.id)}">${face(p.id)}<span>${h(p.name)}<small>${crest(state.clubs.find(c => c.id === p.clubId))}${h(state.clubs.find(c => c.id === p.clubId)?.name[lang] ?? '')}</small></span>${rate(season(p.id))}</a></li>`).join('')}</ul>` : '';
}
