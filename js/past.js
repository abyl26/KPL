// Прошлые сезоны: таблицы, матчи по турам, лучшие игроки, чемпионы и очные встречи.
import { ARCHIVE } from './archive.js';
import { escapeHtml as h, badge, crest, chips, podium } from './views.js';
import { formatKickoff } from './time.js';
import { t } from './i18n.js';

// Клубы, которых в нынешней лиге нет: файл эмблемы и название по-казахски.
export const OLD = { Жетысу: ['zhetysu', 'Жетісу'], Кайсар: ['kaisar', 'Қайсар'], Аксу: ['aksu', 'Ақсу'], Мактаарал: ['maktaaral', 'Мақтаарал'], Тараз: ['taraz', 'Тараз'], Акжайык: [null, 'Ақжайық'] };
const span = (from, to, id) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, id]);
// Чемпионы с 1992 года; клубы под нынешними названиями.
export const CHAMPIONS = Object.fromEntries([[1992, 'kairat'], [1993, 'irtysh'], ...span(1994, 1995, 'elimai'), [1996, 'Тараз'], [1997, 'irtysh'], [1998, 'elimai'], [1999, 'irtysh'],
  ...span(2000, 2001, 'zhenis'), ...span(2002, 2003, 'irtysh'), [2004, 'kairat'], [2005, 'aktobe'], [2006, 'zhenis'], ...span(2007, 2009, 'aktobe'), [2010, 'tobol'], ...span(2011, 2012, 'shakhter'),
  [2013, 'aktobe'], ...span(2014, 2019, 'astana'), [2020, 'kairat'], [2021, 'tobol'], [2022, 'astana'], [2023, 'ordabasy'], ...span(2024, 2025, 'kairat'), [2026, 'ordabasy']]);
export const YEARS = Object.keys(ARCHIVE).map(Number).sort((a, b) => b - a);

const cache = new Map();
export function gamesOf(year) {
  if (!cache.has(year)) {
    const { table, games } = ARCHIVE[year], n = x => parseInt(x, 36);
    cache.set(year, (games.match(/.{7}/g) ?? []).map(g => ({ round: n(g[0]), date: new Date(Date.UTC(year, 0, 1 + n(g.slice(1, 3)))).toISOString().slice(0, 10),
      home: table[n(g[3])][0], away: table[n(g[4])][0], hs: n(g[5]), as: n(g[6]) })));
  }
  return cache.get(year);
}
// Матчи двух клубов между собой, сначала новые.
export const meetings = (a, b) => YEARS.flatMap(gamesOf).filter(g => (g.home === a && g.away === b) || (g.home === b && g.away === a)).sort((x, y) => y.date.localeCompare(x.date));

const clubOf = (state, id) => state.clubs.find(c => c.id === id);
const mark = (state, id) => clubOf(state, id) ? crest(clubOf(state, id)) : OLD[id]?.[0] ? `<img class="crest" src="img/crests/${OLD[id][0]}.png" alt="" loading="lazy">` : '<i class="crest none"></i>';
const name = (state, id, lang) => h(clubOf(state, id)?.name[lang] ?? (lang === 'kz' ? OLD[id]?.[1] : null) ?? id);
export const oldBadge = (state, id, lang) => clubOf(state, id) ? badge(clubOf(state, id), lang) : `<span class="club">${mark(state, id)}<span class="name">${name(state, id, lang)}</span></span>`;

export function oldGame(state, g, lang, withYear = false) {
  const day = formatKickoff(`${g.date}T12:00:00+05:00`, lang).date;
  return `<li class="old-game"><time datetime="${g.date}">${h(day)}${withYear ? `<small>${g.date.slice(0, 4)}</small>` : ''}</time>`
    + `<span class="${g.hs > g.as ? 'won' : ''}">${mark(state, g.home)}${name(state, g.home, lang)}</span><b>${g.hs}</b><span class="${g.as > g.hs ? 'won' : ''}">${mark(state, g.away)}${name(state, g.away, lang)}</span><b>${g.as}</b></li>`;
}

function tableOf(state, lang, year) {
  const rows = ARCHIVE[year].table, next = ARCHIVE[year + 1]?.table.map(r => r[0]) ?? state.clubs.map(c => c.id);
  const head = ['played', 'won', 'drawn', 'lost', 'goalsDiff', 'points'].map(k => `<th class="c-${k}">${t(k, lang)}</th>`).join('');
  const body = rows.map(([id, p, w, d, l, gf, ga, pts], i) => `<tr class="${i === 0 ? 'champion' : next.includes(id) ? '' : 'down'}"><td>${i + 1}</td><td>${oldBadge(state, id, lang)}</td>`
    + `<td>${p}</td><td class="c-won">${w}</td><td class="c-drawn">${d}</td><td class="c-lost">${l}</td><td>${gf}:${ga}</td><td><b>${pts}</b></td></tr>`).join('');
  return podium(state, rows.map(r => [r[0], r[7]]), lang) + `<table class="standings"><thead><tr><th>#</th><th></th>${head}</tr></thead><tbody>${body}</tbody></table>`
    + `<p class="legend"><span class="gone-next">${t('goneNext', lang)}</span></p>`;
}

function roundOf(state, lang, year, asked) {
  const games = gamesOf(year), rounds = [...new Set(games.map(g => g.round))].filter(Boolean).sort((a, b) => a - b);
  const round = rounds.includes(asked) ? asked : rounds.at(-1), i = rounds.indexOf(round);
  const step = (r, sign, label) => r === undefined ? '<span></span>' : `<a href="#/table/${year}/r${r}" aria-label="${t(label, lang)}">${sign}</a>`;
  const list = games.filter(g => g.round === round), moved = i === rounds.length - 1 ? games.filter(g => !g.round) : [];
  return `<nav class="rounds">${step(rounds[i - 1], '‹', 'prevRound')}<b>${t('round', lang)} ${round}<span class="of"> / ${rounds.at(-1)}</span></b>${step(rounds[i + 1], '›', 'nextRound')}</nav>`
    + `<ul class="old-games">${[...list, ...moved].map(g => oldGame(state, g, lang)).join('')}</ul>`;
}

const top = (state, lang, title, list) => `<section class="block old-best"><h2>${title}</h2><ol>${list.map(([who, id, n], i) =>
  `<li><i>${list.findIndex(x => x[2] === n) + 1}</i>${mark(state, id)}<span>${h(who)}<small>${name(state, id, lang)}</small></span><b>${n}</b></li>`).join('')}</ol></section>`;

// season2026: лучшие за 2026 год с портретами, их рисует views.js.
export function pastSeason(state, lang, year, view = '', season2026 = '') {
  const { scorers, assists } = ARCHIVE[year], kind = view === 'best' ? 'best' : /^r\d+$/.test(view) ? 'games' : 'table';
  const menu = chips([['', 'table'], [`/r${Math.max(...gamesOf(year).map(g => g.round))}`, 'results'], ['/best', 'bestOf']].map(([path, label], i) =>
    [`#/table/${year}${path}`, t(label, lang), kind === ['table', 'games', 'best'][i]])).replace('class="chips"', 'class="chips sub"');
  return menu + (kind === 'games' ? roundOf(state, lang, year, Number(view.slice(1)))
    : kind === 'best' ? season2026 || `<div class="two">${top(state, lang, t('scorers', lang), scorers)}${assists ? top(state, lang, t('assists', lang), assists) : ''}</div>`
    : tableOf(state, lang, year)) + `<p class="note">${t('leagueData', lang)}</p>`;
}

export function championsView(state, lang) {
  const count = {};
  for (const id of Object.values(CHAMPIONS)) count[id] = (count[id] ?? 0) + 1;
  const best = Object.entries(count).sort((a, b) => b[1] - a[1]);
  return `<div class="most">${best.map(([id, n]) => { const body = `${mark(state, id)}<span>${name(state, id, lang)}</span><b>${n}</b>`; return clubOf(state, id) ? `<a href="#/club/${h(id)}">${body}</a>` : `<div>${body}</div>`; }).join('')}</div>`
    + `<ol class="reign">${Object.entries(CHAMPIONS).reverse().map(([y, id]) => `<li><b>${y}</b>${mark(state, id)}<span>${name(state, id, lang)}</span></li>`).join('')}</ol><p class="note">${t('championsNote', lang)}</p>`;
}

// Кто сколько раз выиграл; played это матчи нынешнего сезона в том же виде.
export function versus(state, home, away, lang, played = []) {
  const list = [...played, ...meetings(home, away)];
  if (!list.length) return '';
  const won = id => list.filter(g => (g.home === id && g.hs > g.as) || (g.away === id && g.as > g.hs)).length, a = won(home), b = won(away), d = list.length - a - b;
  const part = (n, label, cls) => `<span class="${cls}" style="flex-grow:${n}"></span>`;
  return `<h3>${t('h2h', lang)}</h3><div class="tally"><p>${mark(state, home)}<b>${a}</b><small>${t('wins', lang)}</small></p><p><b>${d}</b><small>${t('draws', lang)}</small></p><p>${mark(state, away)}<b>${b}</b><small>${t('wins', lang)}</small></p></div>`
    + `<div class="tally-bar" aria-hidden="true">${part(a, '', 'a')}${part(d, '', 'd')}${part(b, '', 'b')}</div><ul class="old-games">${list.slice(0, 10).map(g => oldGame(state, g, lang, true)).join('')}</ul><p class="note">${t('since2022', lang)}</p>`;
}

export function clubYears(id, lang) {
  return `<h3>${t('byYears', lang)}</h3><ol class="years">${YEARS.map(y => { const i = ARCHIVE[y].table.findIndex(r => r[0] === id);
    return `<li class="${i === 0 ? 'first' : i < 0 ? 'out' : ''}"><a href="#/table/${y}">${y}</a>${i < 0 ? `<span>${t('notInLeague', lang)}</span>` : `<b>${i + 1}</b><span>${ARCHIVE[y].table[i][7]} ${t('pts', lang)}</span>`}</li>`; }).join('')}</ol>`;
}
