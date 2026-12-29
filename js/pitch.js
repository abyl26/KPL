// Составы на поле: хозяева сверху, гости снизу, вратари у своих ворот.
import { PLAYERS } from './squads.js';
import { crest, escapeHtml as h } from './views.js';

const hex = c => /^#[0-9a-f]{6}$/i.test(c ?? '') ? c : '#888888';
const dark = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114 > 150; };

function team(state, clubId, lang, meta, away) {
  const lineup = state.lineups?.find(l => l.clubId === clubId.club && l.matchId === clubId.match);
  if (!lineup) return { html: '', head: '' };
  const list = lineup.players.map(id => state.players.find(p => p.id === id)).filter(Boolean);
  const pos = p => meta[p.id]?.[0];
  const keeper = list.find(p => pos(p) === 'GK') ?? list[0];
  const field = list.filter(p => p !== keeper);
  // Игрок без позиции (добавлен вручную) стоит в полузащите.
  const lines = [field.filter(p => pos(p) === 'DF' || pos(p) === 'GK'),
    field.filter(p => !['DF', 'FW', 'GK'].includes(pos(p))), field.filter(p => pos(p) === 'FW')].filter(l => l.length);
  const club = state.clubs.find(c => c.id === clubId.club);
  const colour = hex(club?.color);
  let n = 0;
  const dot = p => `<div class="dot" style="--n:${n++}"><b>${p.number || ''}</b><span>${h(p.name.split(' ').at(-1))}</span></div>`;
  const rows = [[keeper], ...lines].map(line => `<div class="line">${line.map(dot).join('')}</div>`);
  return {
    head: `<p class="pitch-team">${crest(club)}<span>${h(club?.name[lang])}</span><small>${lines.map(l => l.length).join('-')}</small></p>`,
    html: `<div class="half" style="--kit:${colour};--kit-ink:${dark(colour) ? '#10202f' : '#ffffff'}">${(away ? rows.reverse() : rows).join('')}</div>`,
  };
}

export function pitch(state, match, lang, meta = PLAYERS) {
  const [home, away] = [match.homeId, match.awayId].map((club, i) => team(state, { club, match: match.id }, lang, meta, i === 1));
  if (!home.html && !away.html) return '';
  return home.head + `<div class="pitch">${home.html}${away.html}</div>` + away.head;
}
