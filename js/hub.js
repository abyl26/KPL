// Экран «Моё»: всё нужное болельщику в одном месте.
import { chooseClub, myClub } from './home.js';
import { escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const ICONS = {
  guess: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-7 8-7s8 2 8 7"/>', eleven: '<path d="M4 3h16v18H4zM4 12h16"/><circle cx="12" cy="12" r="3"/>',
  whatif: '<path d="M4 18l5-6 4 3 7-9M15 6h5v5"/>', compare: '<path d="M8 4v16M16 4v16M4 8h8M12 16h8"/>', rates: '<path d="M12 4l2.5 5 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z"/>',
  transfers: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>', scorers: '<circle cx="12" cy="12" r="8"/><path d="M12 8l4 3-1.5 4.5h-5L8 11z"/>', round: '<path d="M5 4h14v16H5zM5 12h14"/><circle cx="12" cy="12" r="2.5"/>',
  map: '<path d="M12 21c-4-5-6-8-6-11a6 6 0 0112 0c0 3-2 6-6 11z"/><circle cx="12" cy="10" r="2"/>', poster: '<path d="M5 3h14v18H5zM8 15l3-4 2 2 3-4"/>', table: '<path d="M4 6h16M4 12h16M4 18h10"/>', calendar: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>',
};
const inside = (icon, key, lang) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg><span><b>${t(key, lang)}</b><small>${t(`${key}Hint`, lang)}</small></span>`;

export function fanView(state, lang, now, { mine = null, install = null } = {}) {
  const club = state.clubs.find(c => c.id === mine);
  const link = (href, icon, key) => `<li><a href="${href}">${inside(icon, key, lang)}</a></li>`;
  const button = (attrs, icon, key) => `<li><button type="button" ${attrs}>${inside(icon, key, lang)}</button></li>`;
  const group = (key, items) => `<section class="fan-group"><h2>${t(key, lang)}</h2><ul>${items.filter(Boolean).join('')}</ul></section>`;
  const byDate = [...state.matches].sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
  const last = byDate.filter(m => m.status === 'finished').at(-1), next = byDate.find(m => m.status === 'scheduled');
  const coming = club && byDate.some(m => m.status === 'scheduled' && (m.homeId === mine || m.awayId === mine));
  return `<h1 class="page-title">${t('hubTitle', lang)}</h1>`
    + (install ? `<section class="install"><img src="img/icon-192.png" alt="" width="64" height="64"><div><h2>${t('installTitle', lang)}</h2><p>${t(install === 'ios' ? 'installIos' : 'installHint', lang)}</p></div>${install === 'button' ? `<button type="button" data-install>${t('installGo', lang)}</button>` : ''}</section>` : '')
    + `<div class="fan-top">${club ? myClub(state, mine, lang) : chooseClub(state, lang)}</div>`
    + group('fanPlay', [link('#/guess', 'guess', 'fGuess'), link('#/eleven', 'eleven', 'fEleven'), link('#/table/whatif', 'whatif', 'fWhatif'), last && link(`#/match/${h(last.id)}/rates`, 'rates', 'fRates'), link('#/compare', 'compare', 'fCompare')])
    + group('fanFollow', [link('#/transfers', 'transfers', 'fTransfers'), link('#/table/scorers', 'scorers', 'fScorers'), last && link('#/table/round', 'round', 'fRound'), link('#/clubs', 'map', 'fMap')])
    + group('fanSave', [coming && button(`data-calall="${h(mine)}"`, 'calendar', 'fCalendar'), next && button(`data-story="round" data-id="${h(next.round)}"`, 'poster', 'fPoster'), button('data-story="table"', 'table', 'fTable')]);
}
