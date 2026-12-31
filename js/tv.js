// ТВ-показ матча: афиша, составы, статистика и счёт в одной рамке.
import { score } from './domain.js';
import { crest, escapeHtml as h } from './views.js';
import { arrange, fit } from './pitch.js';
import { bust, head } from './photos.js';
import { best, rate, season } from './rating.js';
import { THEMES, themeStyle } from './themes.js';
import { ART } from './clubart.js';
import { SHOTS, FOCUS } from './shots.js';
import { PLAYERS, COACHES } from './squads.js';
import { STATS } from './stats.js';
import { formatKickoff } from './time.js';
import { plate, light, duelColors } from './plate.js';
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

export function tvShow(state, match, lang) {
  const [home, away] = [match.homeId, match.awayId].map(id => state.clubs.find(c => c.id === id));
  const [a, b] = duelColors(home?.color, away?.color);
  const duel = `style="--home:${a};--away:${b}"`;
  const round = `${t('round', lang)} ${match.round}`;
  const side = c => `<span>${crest(c, 'xl')}<b>${h(c?.name[lang] ?? '?')}</b></span>`;
  const pair = (mid, name) => `<div class="${name}" ${duel}>${side(home)}<strong>${mid}</strong>${side(away)}</div>`;
  const kick = formatKickoff(match.kickoff, lang);
  const both = scene(match.homeId, match.awayId);
  const slides = [frame('duel', home?.color, t('tvMatch', lang), round, pair('—', 'tv-duel'), `<p class="tv-note">${h(kick.date)}</p>`, both)];
  for (const club of [home, away]) {
    const lineup = state.lineups?.find(l => l.matchId === match.id && l.clubId === club?.id);
    if (!lineup) continue;
    const list = lineup.players.map(id => state.players.find(p => p.id === id)).filter(Boolean);
    const { keeper, sizes, lines } = arrange(list, lineup.formation, PLAYERS);
    let n = 0;
    const man = p => { const src = head(p.id); return `<span class="tv-man" style="--n:${n++}">${src ? `<img src="${src}" alt="">` : `<i>${p.number || ''}</i>`}<b>${p.number ? `<u>${p.number}</u>` : ''}${h(p.name.split(' ').at(-1))}</b></span>`; };
    // Слева список, как в трансляциях АПЛ, в середине лидер команды на фоне знака клуба.
    const names = [keeper, ...lines.flat()].map((p, i) => `<li style="--n:${i}"><b>${p.number || ''}</b><span>${h(p.name.split(' ').at(-1))}</span></li>`).join('');
    const seen = list.filter(p => bust(p.id));
    const lead = best(seen)[0] ?? seen.at(-1);
    const star = lead ? `<div class="tv-star">${ART[club.id] ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ART[club.id].mark}"/></svg>` : ''}<img src="${bust(lead.id)}" alt="">`
      + `<p><b>${h(lead.name.split(' ').at(-1))}</b>${season(lead.id) ? `${rate(season(lead.id))}<small>${t('bestNow', lang)}, Sofascore</small>` : ''}</p></div>` : '';
    slides.push(frame('eleven', club.color, `${crest(club)}${h(club.name[lang])}`, sizes.join('-'),
      `<div class="tv-line" data-look="${ART[club.id]?.look ?? 'left'}" style="${themeStyle(club.id)};--on:${light(club.color) ? '#0a1420' : '#ffffff'}">`
      + `<div class="tv-side">${crest(club, 'xl')}<h2>${h(club.name[lang])}</h2>${ART[club.id] ? `<em>${h(ART[club.id].motto[lang])}</em>` : ''}<strong>${sizes.join('-')}</strong>${COACHES[club.id] ? `<p><small>${t('coach', lang)}</small>${h(COACHES[club.id])}</p>` : ''}<ol>${names}</ol></div>${star}`
      + `<div class="tv-eleven">${[...lines].reverse().concat([[keeper]]).map(l => `<div class="tv-row" style="--fit:${fit(l.map(p => p.name.split(' ').at(-1)))}">${l.map(man).join('')}</div>`).join('')}</div></div>`, '', scene(club.id)));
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
