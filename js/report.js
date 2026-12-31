// Подробный отчёт об игроке: оценка, показатели, позиции, карьера по клубам и сравнение двоих.
import { deep } from './deep.js';
import { SOFA } from './sofa.js';
import { PLAYERS } from './squads.js';
import { seasons } from './seasons.js';
import { rate, season, sofaNote } from './rating.js';
import { bust, chest, figure } from './photos.js';
import { themeStyle } from './themes.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const ENOUGH = 900;
const PERCENT = new Set(['passAcc', 'longAcc', 'dribbleAcc', 'duels', 'aerial']);
const minutes = id => SOFA[id]?.[7] ?? 0;
const group = id => Object.keys(SOFA).filter(x => PLAYERS[x]?.[0] === PLAYERS[id]?.[0] && minutes(x) >= ENOUGH);

// Счётные показатели сравниваем за 90 минут, проценты как есть.
export function per90(id, key) {
  if (key === 'goals' || key === 'assists') return minutes(id) ? SOFA[id][key === 'goals' ? 8 : 9] * 90 / minutes(id) : 0;
  const n = deep(id)?.stats?.[key] ?? 0;
  return PERCENT.has(key) ? n : minutes(id) ? n * 90 / minutes(id) : 0;
}

export function betterThan(id, key) {
  const rest = group(id).filter(x => x !== id && deep(x)?.stats), mine = per90(id, key);
  return rest.length ? Math.round(rest.filter(x => per90(x, key) < mine).length / rest.length * 100) : 0;
}

export function placeAmong(id) {
  const list = group(id).filter(season).sort((a, b) => season(b) - season(a));
  return { place: list.indexOf(id) + 1, of: list.length };
}

export const SHOW = { GK: ['cleanSheets', 'saves', 'passAcc', 'longAcc', 'recoveries'], DF: ['duels', 'aerial', 'recoveries', 'clearances', 'passAcc', 'keyPasses'],
  MF: ['keyPasses', 'assists', 'passAcc', 'recoveries', 'duels', 'dribbles'], FW: ['goals', 'shots', 'onTarget', 'keyPasses', 'dribbles', 'aerial'] };
const number = (id, key, lang) => PERCENT.has(key) ? `${per90(id, key)}%` : per90(id, key).toFixed(2).replace('.', ',');

function radar(skills, lang) {
  const keys = ['attacking', 'technical', 'tactical', 'defending', 'creativity'], at = (i, r) => {
    const a = (i * 72 - 90) * Math.PI / 180;
    return `${(110 + Math.cos(a) * r).toFixed(1)},${(98 + Math.sin(a) * r).toFixed(1)}`;
  };
  const ring = r => `<polygon class="ring" points="${keys.map((_, i) => at(i, r)).join(' ')}"/>`;
  const names = keys.map((k, i) => { const [x, y] = at(i, 84).split(','); return `<text x="${x}" y="${y}" text-anchor="${Math.abs(x - 110) < 5 ? 'middle' : x > 110 ? 'start' : 'end'}">${t(k, lang)}<tspan x="${x}" dy="15">${skills[k]}</tspan></text>`; });
  return `<svg class="radar" viewBox="-40 -6 300 208" role="img" aria-label="${t('skills', lang)}">${[70, 47, 24].map(ring).join('')}<polygon class="area" points="${keys.map((k, i) => at(i, Math.min(100, skills[k]) * .7)).join(' ')}"/>${names.join('')}</svg>`;
}

// Все цифры прошлого сезона по смыслу: сколько всего и сколько за 90 минут.
const GROUPS = [['gKeeper', ['saves', 'cleanSheets']], ['gAttack', ['goals', 'assists', 'shots', 'onTarget', 'accuracy', 'conversion', 'perGoal', 'dribbles', 'dribbleAcc']], ['gPass', ['keyPasses', 'passAcc', 'longAcc']],
  ['gDefence', ['duels', 'aerial', 'recoveries', 'clearances', 'blocks']], ['gFair', ['fouls', 'fouled', 'yellow', 'red']]];
export function statGroups(id, lang) {
  const d = deep(id)?.stats, s = SOFA[id];
  if (!d || !s?.[7]) return [];
  const all = { ...d, goals: s[8], assists: s[9] }, share = (a, b) => b ? `${Math.round(a / b * 100)}%` : null;
  const made = { accuracy: share(d.onTarget, d.shots), conversion: share(s[8], d.shots), perGoal: s[8] ? Math.round(s[7] / s[8]) : null };
  const row = key => key in made ? { key, total: made[key], per: '' } : PERCENT.has(key) ? { key, total: `${all[key]}%`, per: '' } : { key, total: all[key], per: (all[key] * 90 / s[7]).toFixed(2).replace('.', ',') };
  const keeper = PLAYERS[id]?.[0] === 'GK';
  return GROUPS.filter(([key]) => keeper ? key !== 'gAttack' : key !== 'gKeeper').map(([key, keys]) => ({ key, rows: keys.map(row).filter(r => r.total !== null && r.total !== undefined && r.total !== '0%').map(r => ({ ...r, name: t(`n_${r.key}`, lang) })) }));
}
const allStats = (id, lang) => {
  const groups = statGroups(id, lang);
  return groups.length ? `<h3>${t('allNumbers', lang)}</h3><div class="allstats">${groups.map(g => `<table><thead><tr><th>${t(g.key, lang)}</th><th>${t('total', lang)}</th><th>${t('per90', lang)}</th></tr></thead><tbody>${g.rows.map(r => `<tr><th>${r.name}</th><td>${r.total}</td><td>${r.per}</td></tr>`).join('')}</tbody></table>`).join('')}</div>` : '';
};

const SPOTS = { GK: [50, 91], DC: [50, 76], DL: [17, 72], DR: [83, 72], DM: [50, 61], MC: [50, 48], ML: [15, 46], MR: [85, 46], AM: [50, 33], LW: [18, 23], RW: [82, 23], ST: [50, 13] };
export const spotNames = (id, lang) => (deep(id)?.positions ?? []).filter(x => SPOTS[x]).map(x => t(`spot${x}`, lang));
const spots = (id, lang) => {
  const list = (deep(id)?.positions ?? []).filter(x => SPOTS[x]);
  return list.length ? `<div class="spots" role="img" aria-label="${list.map(x => t(`spot${x}`, lang)).join(', ')}">${list.map((x, i) => `<b${i ? '' : ' class="main"'} style="left:${SPOTS[x][0]}%;top:${SPOTS[x][1]}%">${t(`spot${x}`, lang)}</b>`).join('')}</div>` : '';
};

const level = n => /class="rate (\w+)"/.exec(rate(n))?.[1] ?? '';

function run(state, games, lang) {
  if (games.length < 2) return '';
  const club = g => state.clubs.find(c => c.id === g.clubId);
  const sorted = [...games].sort((a, b) => b.rating - a.rating), top = sorted[0], low = sorted.at(-1);
  const card = (g, key) => `<div>${rate(g.rating)}<span><small>${t(key, lang)}</small>${club(g) ? `${crest(club(g))}${h(club(g).name[lang])}` : t('leftLeague', lang)}</span></div>`;
  return `<div class="run">${games.map(g => `<i class="${level(g.rating)}" style="--h:${Math.round(Math.max(8, Math.min(100, (g.rating - 5) * 27)))}%" title="${h(club(g)?.name[lang] ?? '')} ${g.rating.toFixed(1)}">${club(g) ? crest(club(g)) : ''}</i>`).join('')}</div>`
    + `<div class="run-facts">${card(top, 'bestGame')}${card(low, 'worstGame')}<div><b>${games.filter(g => g.rating >= 7).length}</b><span><small>${t('goodGames', lang)}</small>${t('outOf', lang).replace('{n}', games.length)}</span></div></div>`;
}

// part: main для обзора, stats для вкладки цифр, без него всё сразу.
export function playerReport(state, p, lang, part = 'all') {
  const d = deep(p.id), s = SOFA[p.id];
  if (!d || !s?.[5]) return part !== 'stats' && d?.positions.length ? `<h3>${t('spotsTitle', lang)}</h3>${spots(p.id, lang)}${sofaNote('sofaData', lang)}` : '';
  const pos = PLAYERS[p.id]?.[0], enough = minutes(p.id) >= ENOUGH && d.stats, rankIn = placeAmong(p.id);
  const bars = enough ? `<h3>${t('versusSame', lang)}</h3><ul class="scale">${(SHOW[pos] ?? SHOW.MF).map(k => {
    const n = betterThan(p.id, k);
    return `<li><span>${t(`n_${k}`, lang)}</span><b>${number(p.id, k, lang)}</b><i style="--p:${n}%" class="${n >= 67 ? 'hi' : n >= 34 ? 'mid' : 'lo'}"></i><small>${n}%</small></li>`;
  }).join('')}</ul><p class="note">${t('scaleHint', lang)}</p>` : '';
  const main = part !== 'stats', all = part !== 'main';
  return (main ? `<h3>${t('ratingTitle', lang)}</h3><section class="report"><div class="verdict"><div class="big">${rate(s[5])}<small>${t('avgGames', lang).replace('{n}', s[6])}</small></div>`
    + (enough && rankIn.place ? `<p><b>${rankIn.place}</b> ${t('placeOf', lang).replace('{n}', rankIn.of)} <span>${t(`among${pos}`, lang)}</span></p>` : `<p><span>${t('fewMinutes', lang)}</span></p>`) + '</div>'
    + run(state, d.games, lang) + '</section>' : '') + (all ? bars + allStats(p.id, lang) : '')
    + (main && (d.skills || d.positions.length) ? `<div class="traits">${d.skills ? `<div><h3>${t('skills', lang)}</h3>${radar(d.skills, lang)}</div>` : ''}${d.positions.length ? `<div><h3>${t('spotsTitle', lang)}</h3>${spots(p.id, lang)}</div>` : ''}</div>` : '')
    + sofaNote('sofaData', lang);
}

// Карьера одним взглядом: итоги, оценка по годам и вклад в каждый клуб.
export function careerReport(state, p, lang) {
  const list = seasons(p.id).filter(r => !r.nation && !/ (Reserves?|U\d\d)$/.test(r.name));
  if (!list.length) return '';
  const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
  const by = (key, rows) => rows.reduce((m, r) => m.set(key(r), [...(m.get(key(r)) ?? []), r]), new Map());
  const clubs = [...by(r => r.teamId, list).values()].map(rows => ({ rows, own: state.clubs.find(c => c.id === rows[0].clubId), played: sum(rows, 'played') }));
  const max = Math.max(...clubs.map(c => c.played)), home = list.filter(r => r.clubId);
  const tiles = [[sum(list, 'played'), 'matches'], [sum(list, 'goals'), 'goals'], [sum(list, 'assists'), 'assists'], [new Set(list.map(r => r.season)).size, 'seasonsN'], ...(home.length && home.length < list.length ? [[sum(home, 'played'), 'forKpl']] : [])];
  const years = [...by(r => r.season, list).entries()].map(([name, rows]) => {
    const known = rows.filter(r => r.rating), n = sum(known, 'played');
    return { name, value: n ? known.reduce((s, r) => s + r.rating * r.played, 0) / n : 0 };
  }).filter(y => y.value).slice(0, 8).reverse();
  return `<h3>${t('careerTotal', lang)}</h3><div class="totals">${tiles.map(([n, k]) => `<div><b>${n}</b><small>${t(k, lang)}</small></div>`).join('')}</div>`
    + (years.length > 1 ? `<h3>${t('byYear', lang)}</h3><div class="years">${years.map(y => `<div><i class="${level(y.value)}" style="--h:${Math.round(Math.max(10, Math.min(100, (y.value - 5.8) * 50)))}%">${rate(y.value)}</i><small>${y.name}</small></div>`).join('')}</div>` : '')
    + `<h3>${t('byClub', lang)}</h3><ul class="by-club">${clubs.map(({ rows, own, played }) => {
      const span = [rows.at(-1).season, rows[0].season];
      return `<li style="--part:${Math.round(played / max * 100)}%${own ? `;${themeStyle(own.id)}` : ''}">${own ? crest(own, 'lg') : `<img class="crest lg" src="img/teams/${rows[0].teamId}.webp" alt="" loading="lazy">`}`
        + `<span><b>${h(own ? own.name[lang] : rows[0].name)}</b><small>${span[0] === span[1] ? span[0] : `${span[0]} – ${span[1]}`}</small></span>`
        + `<em><b>${played}</b>${t('mShort', lang)}</em><em><b>${sum(rows, 'goals')}</b>${t('gShort', lang)}</em><em><b>${sum(rows, 'assists')}</b>${t('aShort', lang)}</em></li>`;
    }).join('')}</ul><p class="note">${t('careerNote', lang)}</p>`;
}

export function compareView(state, left, right, lang) {
  const known = state.players.filter(p => SOFA[p.id]?.[6] && deep(p.id)?.stats);
  const strong = known.filter(p => PLAYERS[p.id]?.[0] === 'FW' && minutes(p.id) >= ENOUGH).sort((a, b) => season(b.id) - season(a.id));
  const find = id => known.find(p => p.id === id);
  const a = find(left) ?? strong.find(p => p.id !== right), b = find(right) ?? [...(a ? group(a.id).sort((x, y) => season(y) - season(x)).map(find) : []), ...strong].find(p => p && p.id !== a?.id);
  if (!a || !b) return `<p class="empty">${t('empty', lang)}</p>`;
  const select = (side, on) => `<select data-compare="${side}" aria-label="${t('pickPlayer', lang)}">${state.clubs.map(c => {
    const list = known.filter(p => p.clubId === c.id);
    return list.length ? `<optgroup label="${h(c.name[lang])}">${list.map(p => `<option value="${h(p.id)}"${p.id === on.id ? ' selected' : ''}>${h(p.name)}</option>`).join('')}</optgroup>` : '';
  }).join('')}</select>`;
  const card = (p, side) => {
    const club = state.clubs.find(c => c.id === p.clubId);
    return `<div class="rival" style="${themeStyle(p.clubId)}"><a href="#/player/${h(p.id)}">${bust(p.id) ? `<img src="${bust(p.id)}" alt="">` : crest(club, 'xl')}</a>${select(side, p)}<p>${crest(club)}${h(club?.name[lang] ?? '')}</p></div>`;
  };
  const S = (p, i) => SOFA[p.id][i];
  const lines = [['rating', S(a, 5), S(b, 5), 2], ['matches', S(a, 6), S(b, 6)], ['minutes', S(a, 7), S(b, 7)], ['goals', S(a, 8), S(b, 8)], ['assists', S(a, 9), S(b, 9)],
    ...['shots', 'keyPasses', 'dribbles', 'passAcc', 'duels', 'aerial', 'recoveries', 'clearances', 'saves'].map(k => [`n_${k}`, per90(a.id, k), per90(b.id, k), PERCENT.has(k) ? 0 : 2, PERCENT.has(k) ? '%' : ''])].filter(([, x, y]) => x || y);
  return `<h1 class="page-title">${t('compare', lang)}</h1><p class="note">${t('compareHint', lang)}</p><div class="rivals-two">${card(a, 'a')}<i>VS</i>${card(b, 'b')}</div>`
    + `<ul class="versus" style="--one:${themeStyle(a.clubId).match(/--accent-club:([^;]+)/)?.[1] ?? '#2cc4e0'};--two:${themeStyle(b.clubId).match(/--accent-club:([^;]+)/)?.[1] ?? '#ffc52e'}">${lines.map(([k, x, y, digits = 0, unit = '']) => versus(t(k, lang), x, y, v => `${v.toFixed(digits).replace('.', ',')}${unit}`)).join('')}</ul>${sofaNote('sofaData', lang)}`;
}

// Строка сравнения: больше значение, длиннее полоса; low значит «меньше лучше».
export const versus = (name, x, y, format = String, low = false) => {
  const max = Math.max(x, y) || 1, win = low ? x < y : x > y;
  return `<li class="versus"><b${win ? ' class="win"' : ''}>${format(x)}</b><span>${name}</span><b${x !== y && !win ? ' class="win"' : ''}>${format(y)}</b><i style="--w:${Math.round(x / max * 100)}%"></i><i style="--w:${Math.round(y / max * 100)}%"></i></li>`;
};
export const face = id => chest(id) ? `<img class="face bust" src="${chest(id)}" alt="" loading="lazy" width="240" height="240">` : figure('face bust none');
