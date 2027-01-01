// ТВ-показ матча: афиша, составы, статистика и счёт в одной рамке.
import { score, standings, form } from './domain.js';
import { CLUB_INFO } from './info.js';
import { crest, escapeHtml as h } from './views.js';
import { arrange, tvField } from './pitch.js';
import { deep } from './deep.js';
import { SOFA } from './sofa.js';
import { bust, figure } from './photos.js';
import { THEMES, themeStyle } from './themes.js';
import { ART } from './clubart.js';
import { SHOTS, FOCUS } from './shots.js';
import { PLAYERS, COACHES } from './squads.js';
import { STATS } from './stats.js';
import { formatKickoff } from './time.js';
import { plate, light, duelColors } from './plate.js';
import { coachFace, COACH_PHOTOS } from './coach.js';
import { t } from './i18n.js';

// Общая рамка всех плашек. colour это цвет клуба, о котором речь.
// Сцена за плашкой: снимок клуба под его цветом и узором. Два клуба делят экран пополам.
export const scene = (...ids) => `<div class="tv-scene" aria-hidden="true">${ids.filter(id => THEMES[id]).map(id => `<i style="${themeStyle(id)}">`
  + (SHOTS[`${id}-hero`] ? `<img src="img/shots/${id}-hero.webp" alt="" style="object-position:${FOCUS[id]}">` : '') + '</i>').join('')}</div>`;

export function frame(kind, colour, title, meta, body, foot = '', back = '') {
  const club = /^#[0-9a-f]{6}$/i.test(colour ?? '') ? colour : '#2cc4e0';
  return `<div class="goal tv on-${kind}" style="--club:${club};--ink:${light(club) ? '#0a1420' : '#ffffff'}">${back}<div class="tv-card">${plate(title, meta, 'p')}${body}${foot}</div></div>`;
}

export function strip(state, match, goals, lang) {
  const side = id => { const c = state.clubs.find(x => x.id === id); return `<span>${crest(c)}<b>${h(c?.name[lang] ?? '?')}</b></span>`; };
  return `<div class="tv-strip">${side(match.homeId)}<strong>${goals}</strong>${side(match.awayId)}</div>`;
}

// Одна главная цифра прошлого сезона: у каждой линии своя.
export function fact(p, lang) {
  const pos = PLAYERS[p.id]?.[0], s = SOFA[p.id], d = deep(p.id)?.stats;
  const list = pos === 'GK' ? [['n_saves', d?.saves, 5], ['n_cleanSheets', d?.cleanSheets, 2], ['matches', s?.[6], 5]]
    : pos === 'DF' ? [['n_goals', s?.[8], 3], ['n_recoveries', d?.recoveries, 10], ['matches', s?.[6], 5]]
    : [['n_goals', s?.[8] >= (s?.[9] ?? 0) ? s?.[8] : 0, 2], ['n_assists', s?.[9], 2], ['n_shots', d?.shots, 10], ['matches', s?.[6], 5]];
  const hit = list.find(([, n, least]) => n >= least); // слабая цифра хуже, чем возраст
  if (hit) return `<em><strong>${hit[1]}</strong><small>${t(hit[0], lang)}, 2026</small></em>`;
  const age = PLAYERS[p.id]?.[1];
  return age ? `<em><strong>${age}</strong><small>${t('age', lang)}</small></em>` : '';
}

// Показ команды: заставка, четыре линии крупным планом и вся команда на поле.
function teamShow(state, club, lineup, lang) {
  const list = lineup.players.map(id => state.players.find(p => p.id === id)).filter(Boolean);
  if (!list.length) return [];
  const { keeper, sizes, lines } = arrange(list, lineup.formation, PLAYERS), art = ART[club.id];
  const groups = [['gk', [keeper]], ['df', lines[0] ?? []], ['mf', lines.slice(1, -1).flat()], ['fw', lines.length > 1 ? lines.at(-1) : []]].filter(([, men]) => men.length);
  const total = groups.length + 2, look = `data-look="${art?.look ?? 'left'}" style="${themeStyle(club.id)};--on:${light(club.color) ? '#0a1420' : '#ffffff'}"`;
  const bars = now => `<p class="tv-bars" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i${i < now ? ' class="was"' : i === now ? ' class="now"' : ''}></i>`).join('')}</p>`;
  const mark = art ? `<svg class="tv-emblem" viewBox="0 0 24 24" aria-hidden="true"><path d="${art.mark}"/></svg>` : '';
  const slide = (kind, body) => frame(kind, club.color, h(club.name[lang]), '', body, '', scene(club.id));
  const boss = COACHES[club.id] ? `<p class="tv-boss">${COACH_PHOTOS[club.id] ? coachFace(club.id) : ''}<span><small>${t('coach', lang)}</small>${h(COACHES[club.id])}</span></p>` : '';
  const open = `<div class="tv-open" ${look}>${bars(0)}${mark}${crest(club, 'xl')}<h2>${h(club.name[lang])}</h2>${art ? `<p class="tv-motto">${h(art.motto[lang])}</p>` : ''}<div class="tv-plan"><strong>${sizes.join('-')}</strong>${boss}</div></div>`;
  const man = (p, i) => {
    const words = p.name.split(' ');
    return `<figure style="--n:${i}"><i class="beam"></i>${bust(p.id) ? `<img src="${bust(p.id)}" alt="" width="640" height="653">` : figure('', p.number || '')}`
      + `<figcaption>${p.number ? `<u>${p.number}</u>` : ''}<b>${words.length > 1 ? `<small>${h(words.slice(0, -1).join(' '))}</small>` : ''}${h(words.at(-1))}</b>${fact(p, lang)}</figcaption></figure>`;
  };
  const line = ([key, men], i) => `<div class="tv-close" data-count="${men.length}" ${look}>${bars(i + 1)}${mark}<header>${crest(club)}<h2>${t(men.length > 1 || key === 'mf' ? key : `one_${key}`, lang)}</h2></header>`
    + `<div class="tv-men" style="--long:${Math.max(...men.map(p => p.name.split(' ').at(-1).length), 8)};--count:${men.length}">${men.map(man).join('')}</div></div>`;
  const ages = list.map(p => PLAYERS[p.id]?.[1]).filter(Boolean), marks = list.map(p => SOFA[p.id]?.[5]).filter(Boolean);
  const mean = own => (own.reduce((a, b) => a + Number(b), 0) / own.length).toFixed(1).replace('.', ',');
  const facts = [[ages.length && mean(ages), t('avgAge', lang)], [marks.length > 5 && mean(marks), t('teamMark', lang)]].filter(([n]) => n)
    .map(([n, label]) => `<div><dd>${n}</dd><dt>${label}</dt></div>`).join('');
  const all = `<div class="tv-final-eleven" ${look}>${bars(total - 1)}<header>${mark}${crest(club, 'xl')}<h2>${h(club.name[lang])}</h2><strong>${sizes.join('-')}</strong>${boss}<dl>${facts}</dl></header>${tvField(state, club.id, lineup, lang)}</div>`;
  return [slide('open', open), ...groups.map((g, i) => slide('line', line(g, i))), slide('eleven', all)];
}

export function tvShow(state, match, lang) {
  const [home, away] = [match.homeId, match.awayId].map(id => state.clubs.find(c => c.id === id));
  const [a, b] = duelColors(home?.color, away?.color);
  const duel = `style="--home:${a};--away:${b}"`;
  const round = `${t('round', lang)} ${match.round}`;
  const side = c => `<span>${crest(c, 'xl')}<b>${h(c?.name[lang] ?? '?')}</b></span>`;
  const pair = (mid, name) => `<div class="${name}" ${duel}>${side(home)}<strong>${mid}</strong>${side(away)}</div>`;
  const kick = formatKickoff(match.kickoff, lang);
  const both = scene(match.homeId, match.awayId);
  // Место и форма до этой игры: только когда команды уже играли.
  const before = state.matches.filter(m => m.status === 'finished' && m.id !== match.id && Date.parse(m.kickoff) <= Date.parse(match.kickoff));
  const order = before.length ? standings(state.clubs, before, state.events).map(r => r.clubId) : [];
  const shape = c => { const games = form(c?.id, before, state.events); return games.length ? `<small class="duel-place">${order.indexOf(c.id) + 1} ${t('place', lang).toLowerCase()}<i class="duel-form">${games.map(r => `<u class="${r}"></u>`).join('')}</i></small>` : ''; };
  const info = CLUB_INFO[match.homeId], big = c => `<span>${crest(c, 'xl')}<b>${h(c?.name[lang] ?? '?')}</b>${shape(c)}</span>`;
  const opener = `<div class="tv-duel" ${duel}>${big(home)}<strong><small>${h(round)}</small>${h(kick.date)}</strong>${big(away)}</div>`;
  const slides = [frame('duel', home?.color, t('tvMatch', lang), round, opener, info?.stadium ? `<p class="duel-ground">${h(info.stadium)}, ${h(info.city[lang])}</p>` : '', both)];
  for (const club of [home, away]) {
    const lineup = state.lineups?.find(l => l.matchId === match.id && l.clubId === club?.id);
    if (!lineup) continue;
    slides.push(...teamShow(state, club, lineup, lang));
  }
  const goals = score(match, state.events);
  const rows = ['possession', ...STATS].filter(k => match.stats?.[k]).slice(0, 6);
  if (rows.length) {
    slides.push(frame('stats', home?.color, t('stats', lang), round,
      `<ul class="tv-stats" ${duel}>${rows.map(k => {
        const [x, y] = match.stats[k], unit = k === 'possession' ? '%' : '', part = x + y ? Math.round(x / (x + y) * 100) : 50;
        return `<li><b>${x}${unit}</b><span>${t(k, lang)}</span><b>${y}${unit}</b><i style="--part:${part}%"></i></li>`;
      }).join('')}</ul>`, strip(state, match, `${goals.home} : ${goals.away}`, lang), both));
  }
  if (['live', 'finished'].includes(match.status)) {
    slides.push(frame('score', home?.color, t(match.status === 'finished' ? 'finished' : 'tvScore', lang), round, pair(`${goals.home} : ${goals.away}`, 'tv-final'), '', both));
  }
  return slides;
}
