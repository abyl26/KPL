// Составы на поле: хозяева и гости у своих ворот; на широком экране поле лежит горизонтально.
import { PLAYERS, COACHES } from './squads.js';
import { photo, head, chest, figure } from './photos.js';
import { rate, average, season, sofaNote } from './rating.js';
import { crest, escapeHtml as h } from './views.js';
import { plate } from './plate.js';
import { THEMES, themeStyle } from './themes.js';
import { coachFace } from './coach.js';
import { spotNames, face } from './report.js';
import { probable } from './probable.js';
import { deep } from './deep.js';
import { SOFA } from './sofa.js';
import { TURF, TURF_FULL, place, rowWidth, wideFit } from './stage.js';
import { SHOTS, FOCUS } from './shots.js';
import { t } from './i18n.js';

const hex = c => /^#[0-9a-f]{6}$/i.test(c ?? '') ? c : '#888888';
const dark = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114 > 150; };
const surname = p => p.name.split(' ').at(-1);
// «К. Зарипбеков», как в трансляциях.
const short = p => { const words = p.name.split(' '); return words.length > 1 ? `${words[0][0]}. ${words.at(-1)}` : p.name; };

// На телефоне буквы в ряду уменьшаются под самую длинную фамилию.
export const fit = (names, width = 343) => Math.max(.62, Math.min(1, Math.round((width / names.length - 6) / (Math.max(...names.map(x => x.length)) * 7.3) * 100) / 100));

// Линии от защиты к атаке: по выбранной расстановке, а без неё по позициям игроков.
export function arrange(list, formation, meta) {
  const pos = p => meta[p.id]?.[0];
  const keeper = list.find(p => pos(p) === 'GK') ?? list[0];
  // Игрок без позиции (добавлен вручную) считается полузащитником.
  const rank = p => ({ GK: 0, DF: 0, FW: 2 })[pos(p)] ?? 1;
  const field = list.filter(p => p !== keeper).sort((a, b) => rank(a) - rank(b) || (a.number || 999) - (b.number || 999));
  const sizes = formation ? formation.split('-').map(Number) : [0, 1, 2].map(r => field.filter(p => rank(p) === r).length).filter(Boolean);
  let from = 0;
  return { keeper, sizes, lines: sizes.map(n => field.slice(from, from += n)).filter(l => l.length) };
}

// Жетон игрока: форма клуба, из которой выходит портрет; без фото номер.
export const token = p => `<span class="token f-${THEMES[p.clubId]?.form ?? 'shield'}"><i></i>${chest(p.id) ? `<img src="${chest(p.id)}" alt="">` : figure('', p.number || h(surname(p)[0]))}</span>`;

// Значки у игрока: голы, карточки и минута замены.
function marks(events, id) {
  const mine = events.filter(e => e.playerId === id);
  const balls = mine.filter(e => e.type === 'goal' || e.type === 'penalty').length;
  const off = mine.find(e => e.type === 'sub');
  return (balls ? `<em class="ball">⚽${balls > 1 ? balls : ''}</em>` : '')
    + (mine.some(e => e.type === 'own_goal') ? '<em class="ball own">⚽</em>' : '')
    + (mine.some(e => e.type === 'red') ? '<em class="rc"></em>' : mine.some(e => e.type === 'yellow') ? '<em class="yc"></em>' : '')
    + (off ? `${head(off.playerInId) ? `<img class="joined" src="${head(off.playerInId)}" alt="">` : ''}<em class="out">${h(`${off.minute}'`)}</em>` : '');
}

// Оценка за матч; до игры вместо неё средняя за прошлый сезон.
const mark = (match, id) => match.ratings ? match.ratings[id] ?? 0 : match.status === 'scheduled' ? season(id) : 0;

// Что показать у игрока вместо оценки: возраст, рост или цену.
const LENSES = ['rating', 'age', 'height', 'value'];
const money = n => n >= 1e6 ? `€${(n / 1e6).toFixed(1).replace('.', ',')}м` : `€${Math.round(n / 1000)}к`;
const fact = { age: (p, meta) => meta[p.id]?.[1], height: p => SOFA[p.id]?.[2], value: p => deep(p.id)?.value };
const facts = (p, meta) => Object.entries(fact).map(([k, of]) => of(p, meta) ? `<em class="fact ${k}">${k === 'value' ? money(of(p, meta)) : of(p, meta)}</em>` : '').join('');
// У команды средний возраст и рост, а цена общая.
function teamFacts(list, meta) {
  return Object.entries(fact).map(([k, of]) => {
    const known = list.map(p => of(p, meta)).filter(Boolean), sum = known.reduce((a, b) => a + b, 0);
    return known.length ? `<em class="fact ${k}">${k === 'value' ? money(sum) : k === 'age' ? (sum / known.length).toFixed(1).replace('.', ',') : Math.round(sum / known.length)}</em>` : '';
  }).join('');
}
const lenses = lang => `<div class="lenses" role="group" aria-label="${t('lensTitle', lang)}">${LENSES.map(k => `<button type="button" data-lens="${k}" aria-pressed="${k === 'rating'}">${t(k === 'rating' ? 'lensRating' : k, lang)}</button>`).join('')}</div>`;

// Лучший по оценке и авторы голов подсвечены на газоне.
function bestOf(state, match) {
  if (match.status !== 'live' && match.status !== 'finished') return null;
  const field = state.lineups.filter(l => l.matchId === match.id).flatMap(l => l.players);
  return field.filter(id => match.ratings?.[id]).sort((a, b) => match.ratings[b] - match.ratings[a])[0] ?? null;
}

function team(state, match, clubId, lang, meta, away) {
  const lineup = state.lineups?.find(l => l.clubId === clubId && l.matchId === match.id);
  if (!lineup) return { html: '', head: '' };
  const list = lineup.players.map(id => state.players.find(p => p.id === id)).filter(Boolean);
  const { keeper, sizes, lines } = arrange(list, lineup.formation, meta);
  const events = state.events.filter(e => e.matchId === match.id && e.clubId === clubId);
  const club = state.clubs.find(c => c.id === clubId);
  const colour = hex(club?.color);
  // Инициал нужен только однофамильцам.
  const label = p => list.filter(x => surname(x) === surname(p)).length > 1 ? short(p) : surname(p);
  const best = bestOf(state, match);
  const hot = id => id === best ? ' data-hot="best"' : events.some(e => e.playerId === id && (e.type === 'goal' || e.type === 'penalty')) ? ' data-hot="goal"' : '';
  let n = 0;
  // С фото номер переезжает в подпись, без фото остаётся на жетоне.
  const dot = (p, where, inLine) => {
    const number = chest(p.id) && p.number ? `<i>${p.number}</i> ` : '';
    return `<a class="dot" href="#/player/${h(p.id)}" style="--n:${n++};${where};--fit:${Math.max(.84, fit(Array(inLine).fill(label(p)), 306))}"${hot(p.id)}>${token(p)}${marks(events, p.id)}${rate(mark(match, p.id))}${facts(p, meta)}<span>${number}${h(label(p))}</span></a>`;
  };
  const all = [[keeper], ...lines];
  const rows = all.map((line, row) => `<div class="line" style="--fit:${fit(line.map(label), rowWidth(row, all.length))};--fitw:${wideFit(line.map(label), all.length)}">${line.map((p, i) => dot(p, place(row, all.length, i, line.length, away), line.length)).join('')}</div>`);
  return {
    head: `<p class="pitch-team${away ? ' away' : ''}"${dark(colour) ? ' data-light' : ''} style="${themeStyle(clubId)}">${crest(club)}<span>${h(club?.name[lang])}</span><small>${sizes.join('-')}</small>${rate(average(list.map(p => mark(match, p.id))))}${teamFacts(list, meta)}`
      + (COACHES[clubId] ? `<em class="coach">${t('coach', lang)}: ${h(COACHES[clubId])}</em>` : '') + '</p>',
    html: `<div class="half ${away ? 'away' : 'home'}" data-cut="${THEMES[clubId]?.pattern ?? 'plain'}"${dark(colour) ? ' data-light' : ''} style="${themeStyle(clubId)};--kit:${colour};--kit-ink:${dark(colour) ? '#10202f' : '#ffffff'}">${(away ? rows.reverse() : rows).join('')}</div>`,
  };
}

// Вышедшие на замену: кто вместо кого и на какой минуте.
function substitutes(state, match, lang) {
  const list = state.events.filter(e => e.matchId === match.id && e.type === 'sub').sort((a, b) => a.minute - b.minute);
  if (!list.length) return '';
  const side = (id, way) => {
    const p = state.players.find(x => x.id === id);
    const src = photo(id);
    return `<a class="${way}" href="#/player/${h(id)}" title="${h(p?.name ?? "")}">${src ? `<img src="${src}" alt="" loading="lazy">` : `<i>${p?.number || '•'}</i>`}<span><small>${t(way === 'on' ? 'cameOn' : 'wentOff', lang)}</small><b>${h(p ? short(p) : '')}</b></span>${rate(match.ratings?.[id])}</a>`;
  };
  const row = e => {
    const club = state.clubs.find(c => c.id === e.clubId);
    return `<li style="${themeStyle(e.clubId)};--kit:${hex(club?.color)}"><p>${crest(club)}<b>${h(`${e.minute}'`)}</b></p>${side(e.playerInId, 'on')}${side(e.playerId, 'off')}</li>`;
  };
  return `${plate(t('subs', lang))}<ul class="subs">${list.map(row).join('')}</ul>`;
}

// Вся заявка, как во Flashscore: старт, вышедшие, запасные и тренер.
const BENCH = 9;
function sheet(state, match, clubId, lang, meta, away) {
  const lineup = state.lineups?.find(l => l.clubId === clubId && l.matchId === match.id);
  if (!lineup) return '';
  const find = id => state.players.find(p => p.id === id);
  const { keeper, lines } = arrange(lineup.players.map(find).filter(Boolean), lineup.formation, meta);
  const start = [keeper, ...lines.flat()], events = state.events.filter(e => e.matchId === match.id && e.clubId === clubId);
  const subs = events.filter(e => e.type === 'sub' && e.playerInId).sort((a, b) => a.minute - b.minute);
  const on = [...new Set(subs.map(e => e.playerInId))].map(find).filter(Boolean);
  // Настоящую скамейку знаем только в примерных составах; иначе это просто остальные игроки клуба.
  const sample = Boolean(match.ratings) || match.status === 'scheduled', order = { GK: 0, DF: 1, MF: 2, FW: 3 };
  const spare = state.players.filter(p => p.clubId === clubId && !start.includes(p) && !on.includes(p));
  const keepers = spare.filter(p => meta[p.id]?.[0] === 'GK').slice(0, 1);
  const bench = (sample ? [...keepers, ...spare.filter(p => meta[p.id]?.[0] !== 'GK').sort((a, b) => season(b.id) - season(a.id))].slice(0, Math.max(3, BENCH - on.length)) : spare)
    .sort((a, b) => (order[meta[a.id]?.[0]] ?? 4) - (order[meta[b.id]?.[0]] ?? 4) || (a.number || 999) - (b.number || 999));
  const signs = p => {
    const goals = events.filter(e => e.playerId === p.id && (e.type === 'goal' || e.type === 'penalty')).length, passes = events.filter(e => e.playerInId === p.id && (e.type === 'goal' || e.type === 'penalty')).length;
    const card = events.some(e => e.playerId === p.id && e.type === 'red') ? 'rc' : events.some(e => e.playerId === p.id && e.type === 'yellow') ? 'yc' : '';
    const off = subs.find(e => e.playerId === p.id), came = subs.find(e => e.playerInId === p.id);
    return (goals ? `<em class="g">⚽${goals > 1 ? goals : ''}</em>` : '') + (passes ? `<em class="a" title="${t('assists', lang)}">${t('aShort', lang)}${passes > 1 ? passes : ''}</em>` : '') + (card ? `<em class="${card}"></em>` : '')
      + (came ? `<em class="up">↑ ${h(`${came.minute}'`)}</em>` : '') + (off ? `<em class="down">↓ ${h(`${off.minute}'`)}</em>` : '');
  };
  const row = p => {
    const where = spotNames(p.id, lang).slice(0, 2).join(', ') || (meta[p.id]?.[0] ? t(`pos${meta[p.id][0]}`, lang) : '');
    return `<li><a href="#/player/${h(p.id)}"><b>${p.number || ''}</b>${face(p.id)}<span><strong>${h(short(p))}</strong><small>${where}</small></span><span class="signs">${signs(p)}</span>${rate(mark(match, p.id))}</a></li>`;
  };
  const block = (key, list) => list.length ? `<h4>${t(key, lang)}</h4><ul>${list.map(row).join('')}</ul>` : '';
  const club = state.clubs.find(c => c.id === clubId);
  return `<section class="sheet ${away ? 'away' : 'home'}" style="${themeStyle(clubId)}"><header>${crest(club)}<b>${h(club?.name[lang])}</b></header>${block('starting', start)}${block('cameOnList', on)}${block(sample ? 'benchList' : 'restSquad', bench)}`
    + (COACHES[clubId] ? `<h4>${t('coach', lang)}</h4><p class="boss">${coachFace(clubId)}<strong>${h(COACHES[clubId])}</strong></p>` : '') + '</section>';
}

// На телефоне списки заявок длинные: показываем одну команду и переключаем кнопками.
const switcher = (state, match, lang) => `<div class="switch">${[['home', match.homeId], ['away', match.awayId]].map(([side, id]) => {
  const club = state.clubs.find(c => c.id === id);
  return `<button type="button" data-side="${side}">${crest(club)}<span>${h(club?.name[lang])}</span></button>`;
}).join('')}</div>`;

// Трибуна за полем: болельщики двух клубов, свет и бегущая строка у бровки.
const stand = (state, ids, lang) => `<div class="stand" aria-hidden="true">${ids.map((id, i) => `<i class="${i ? 'away' : 'home'}" style="${themeStyle(id)}">${SHOTS[`${id}-hero`] ? `<img src="img/shots/${id}-hero.webp" alt="" loading="lazy" style="object-position:${FOCUS[id]}">` : ''}</i>`).join('')}`
  + `<p>${ids.map((id, i) => `<b class="${i ? 'away' : 'home'}" style="${themeStyle(id)}">${`<span>${h(state.clubs.find(c => c.id === id)?.name[lang] ?? '')}</span><span>${t('league27', lang)}</span>`.repeat(3)}</b>`).join('')}</p></div>`;

export function pitch(state, match, lang, meta = PLAYERS) {
  // До матча пустые места занимает вероятный состав.
  const guess = match.status === 'scheduled' ? [match.homeId, match.awayId].filter(id => !state.lineups?.some(l => l.matchId === match.id && l.clubId === id)).map(id => probable(state, match, id, meta)).filter(Boolean) : [];
  if (guess.length) state = { ...state, lineups: [...(state.lineups ?? []), ...guess] };
  const [home, away] = [match.homeId, match.awayId].map((club, i) => team(state, match, club, lang, meta, i === 1));
  if (!home.html && !away.html) return '';
  const absent = !home.html ? match.homeId : !away.html ? match.awayId : null;
  const name = state.clubs.find(c => c.id === absent)?.name[lang];
  const missing = name ? `<p class="missing">${t('noLineup', lang).replace('{club}', h(name))}</p>` : '';
  const both = home.html && away.html;
  return (guess.length ? `<p class="draft probable"><b>${t('probable', lang)}</b> ${t('probableHint', lang)}</p>` : match.status === 'scheduled' ? `<p class="draft">${t('draft', lang)}</p>` : '')
    + `<div class="teams${both ? ' both' : ''}" data-show="${home.html ? 'home' : 'away'}" data-view="rating">${lenses(lang)}`
    + `<div class="pitch-heads">${home.head}${away.head}</div><div class="pitch${both ? '' : ' solo'}">${stand(state, [match.homeId, match.awayId].filter(id => id !== absent), lang)}<div class="field">${TURF}${both ? TURF_FULL : ''}${home.html}${away.html}</div></div>${missing}${substitutes(state, match, lang)}`
    + `${both ? switcher(state, match, lang) : ''}<div class="squads">${sheet(state, match, match.homeId, lang, meta)}${sheet(state, match, match.awayId, lang, meta, true)}</div></div>`
    + (match.ratings ? `<p class="note">${t('ratingSample', lang)}</p>` : match.status === 'scheduled' ? sofaNote('ratingAvg', lang) : '')
    + `<p class="photo-credit note">${t('photoSource', lang)} ${t('coachSource', lang)}</p>`;
}

// Последняя сцена ТВ-показа: то же поле, но крупнее и без ссылок, касание листает дальше.
export function tvField(state, clubId, lineup, lang, meta = PLAYERS) {
  const { keeper, lines } = arrange(lineup.players.map(id => state.players.find(p => p.id === id)).filter(Boolean), lineup.formation, meta), rows = [[keeper], ...lines];
  let n = 0;
  // Ряды стоят через равный шаг: иначе у дальней бровки фото закрывают фамилии.
  const level = row => `;--ty:${Math.round((92 - 80 * row / Math.max(1, rows.length - 1)) * 100) / 100}`;
  // Четверо и пятеро в ряду расходятся шире: длинным фамилиям нужно место.
  const wider = (where, n) => n < 4 ? where : where.replace(/--tx:([\d.]+)/, (_, x) => `--tx:${Math.round((50 + (x - 50) * 1.12) * 100) / 100}`);
  const dot = (p, where, inLine) => `<span class="dot tv-dot" style="--n:${n++};--fit:${Math.max(.8, fit(Array(inLine).fill(surname(p)), 335))};${where}">${token(p)}<span>${p.number ? `<i>${p.number}</i> ` : ''}${h(surname(p))}</span></span>`;
  return `<div class="pitch solo tv-pitch" style="--rows:${rows.length}">${stand(state, [clubId], lang)}<div class="field">${TURF}<div class="half home" style="${themeStyle(clubId)}">${rows.map((l, row) => `<div class="line" style="--fit:${fit(l.map(surname), rowWidth(row, rows.length))}">${l.map((p, i) => dot(p, wider(place(row, rows.length, i, l.length), l.length) + level(row), l.length)).join('')}</div>`).join('')}</div></div></div>`;
}

// Сборная сезона или тура: у всех одна форма, о клубе говорит эмблема.
const star = p => `<span class="token f-star"><i></i>${chest(p.id) ? `<img src="${chest(p.id)}" alt="">` : figure('', p.number || h(surname(p)[0]))}</span>`;
export function dream(state, list, formation, lang, mark = season) {
  const { keeper, lines } = arrange(list, formation, PLAYERS);
  const rows = [[keeper], ...lines];
  const dot = (p, where, inLine) => {
    const club = state.clubs.find(c => c.id === p.clubId);
    return `<a class="dot" href="#/player/${h(p.id)}" style="--n:0;--fit:${Math.max(.88, fit(Array(inLine).fill(surname(p)), 320))};${where}">${star(p)}<i class="from">${crest(club)}</i>${rate(mark(p.id))}<span>${h(surname(p))}</span></a>`;
  };
  return `<div class="pitch solo dream"><div class="field">${TURF}<div class="half home" data-cut="stripes">${rows.map((l, row) => `<div class="line" style="--fit:${fit(l.map(surname), rowWidth(row, rows.length))}">${l.map((p, i) => dot(p, place(row, rows.length, i, l.length), l.length)).join('')}</div>`).join('')}</div></div></div>`;
}
