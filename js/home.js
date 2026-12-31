// «Мой клуб»: выбор клуба, его сводка и новости на главной.
import { standings, score, form } from './domain.js';
import { best, rate, season } from './rating.js';
import { THEMES, themeStyle } from './themes.js';
import { light } from './plate.js';
import { formatKickoff } from './time.js';
import { face } from './report.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

// Сохранённый клуб; «-» значит, что человек отказался выбирать.
export function pickMine(saved, favorites, clubs) {
  if (saved === '-') return saved;
  const known = id => clubs.some(c => c.id === id);
  return known(saved) ? saved : favorites.find(known) ?? null;
}

// Названия склоняются: «Астаны», «Кайрата», поэтому ищем по основе слова.
export function clubNews(state, id) {
  const club = state.clubs.find(c => c.id === id);
  if (!club) return [];
  const stems = Object.values(club.name).map(n => `«${n.replace(/[аыяйи]$/, '')}`);
  return state.news.filter(n => stems.some(s => n.title.includes(s) || n.body.includes(s)))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export const chooseClub = (state, lang) => `<section class="choose"><div><h2>${t('chooseTitle', lang)}</h2><p>${t('chooseHint', lang)}</p></div>`
  + `<ul>${[...state.clubs].sort((a, b) => a.name[lang].localeCompare(b.name[lang], 'ru')).map(c => `<li><button type="button" data-mine="${h(c.id)}">${crest(c, 'lg')}<span>${h(c.name[lang])}</span></button></li>`).join('')}</ul>`
  + `<button type="button" class="later" data-mine="-">${t('chooseLater', lang)}</button></section>`;

export function myClub(state, id, lang) {
  const club = state.clubs.find(c => c.id === id);
  if (!club) return '';
  const rows = standings(state.clubs, state.matches, state.events), place = rows.findIndex(r => r.clubId === id), row = rows[place];
  const mine = state.matches.filter(m => m.homeId === id || m.awayId === id).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
  const last = mine.filter(m => m.status === 'finished').at(-1), next = mine.find(m => m.status === 'scheduled');
  const game = (m, label) => {
    if (!m) return '';
    const other = state.clubs.find(c => c.id === (m.homeId === id ? m.awayId : m.homeId)), s = m.status === 'finished' ? score(m, state.events) : null;
    return `<a class="game" href="#/match/${h(m.id)}"><small>${t(label, lang)}</small>${crest(other)}<b>${h(other?.name[lang] ?? '?')}</b><strong>${s ? m.homeId === id ? `${s.home}:${s.away}` : `${s.away}:${s.home}` : h(formatKickoff(m.kickoff, lang).date)}</strong></a>`;
  };
  const [star] = best(state.players.filter(p => p.clubId === id), 450);
  const dots = form(id, state.matches, state.events).map(r => `<i class="f ${r}">${t({ W: 'won', D: 'drawn', L: 'lost' }[r], lang)}</i>`).join('');
  const news = clubNews(state, id).slice(0, 2).map(n => `<a class="item" href="#/news">${h(n.title)}</a>`).join('');
  return `<section class="my-club" style="${themeStyle(id)};--ink:${light(THEMES[id]?.main) ? '#10202f' : '#fff'}"><header><a href="#/club/${h(id)}">${crest(club, 'lg')}<span><small>${t('myClub', lang)}</small><b>${h(club.name[lang])}</b></span></a><button type="button" data-mine="">${t('changeClub', lang)}</button></header>`
    + (row.played ? `<p class="now-row"><b>${t('nthPlace', lang).replace('{n}', place + 1)}</b><span>${row.points} ${t('pts', lang)}</span><span class="form">${dots}</span></p>` : '')
    + `<div class="games">${game(last, 'lastMatch')}${game(next, 'nextMatch')}</div>`
    + (star ? `<a class="lead-man" href="#/player/${h(star.id)}">${face(star.id)}<span><small>${t('season26', lang)}</small><b>${h(star.name)}</b></span>${rate(season(star.id))}</a>` : '')
    + (news ? `<div class="about">${news}</div>` : '') + '</section>';
}
