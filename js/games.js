// Две игры: «Угадай игрока» и «Собери свой состав».
import { PLAYERS } from './squads.js';
import { SOFA } from './sofa.js';
import { bust, head, chest, figure } from './photos.js';
import { land } from './profile.js';
import { season, rate, average, best } from './rating.js';
import { FORMATIONS } from './stats.js';
import { fit } from './pitch.js';
import { TURF, place, rowWidth } from './stage.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const TRIES = 6;
const small = (id, name) => head(id) ? `<img class="mug" src="${head(id)}" alt="" width="44" height="44">` : `<i class="mug">${h(name[0] ?? '')}</i>`;

// День меняется в полночь по Казахстану (UTC+5).
export const dayNumber = now => Math.floor((Number(now) + 5 * 3600000) / 86400000);
const hash = s => { let n = 7; for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 1000003; return n; };
// Загадываем тех, кого видели: от двенадцати матчей в 2026 году и с портретом.
export const pool = state => state.players.filter(p => SOFA[p.id]?.[6] >= 12 && PLAYERS[p.id] && bust(p.id)).sort((a, b) => hash(a.id) - hash(b.id) || (a.id < b.id ? -1 : 1));
export const manOfDay = (state, day) => { const list = pool(state); return list[day % list.length]; };

export function compare(state, id, manId) {
  const club = x => state.players.find(p => p.id === x)?.clubId;
  return { club: club(id) === club(manId), spot: PLAYERS[id]?.[0] === PLAYERS[manId]?.[0], land: SOFA[id]?.[3] === SOFA[manId]?.[3],
    age: Math.sign((PLAYERS[manId]?.[1] ?? 0) - (PLAYERS[id]?.[1] ?? 0)) };
}

export function tryMan(save, id, manId) {
  if (save.done || save.tries.includes(id)) return save;
  const tries = [...save.tries, id];
  return { ...save, tries, done: id === manId ? 'win' : tries.length >= TRIES ? 'lose' : null };
}

const has = (name, q) => name.toLowerCase().split(' ').some(word => word.startsWith(q)) || name.toLowerCase().startsWith(q);
export const suggest = (state, q, tries) => q.trim() ? state.players.filter(p => PLAYERS[p.id] && !tries.includes(p.id) && has(p.name, q.trim().toLowerCase())).slice(0, 8) : [];
export const suggestions = (state, q, tries) => suggest(state, q, tries).map(p => `<li><button type="button" data-guess="${h(p.id)}">${small(p.id, p.name)}<span>${h(p.name)}</span>${crest(state.clubs.find(c => c.id === p.clubId))}</button></li>`).join('');

export function guessView(state, man, save, stats, lang, free = false) {
  const club = state.clubs.find(c => c.id === man.clubId), s = SOFA[man.id], misses = save.done ? TRIES : save.tries.length, keeper = PLAYERS[man.id][0] === 'GK';
  const hints = [[t('gSpot', lang), t(`one_${PLAYERS[man.id][0].toLowerCase()}`, lang)], [t('gLand', lang), land(s[3], lang)], [t('gBody', lang), [`${PLAYERS[man.id][1]} ${t('years', lang)}`, s[2] ? `${s[2]} см` : ''].filter(Boolean).join(', ')],
    [t('gYear', lang), `${t('matches', lang)}: ${s[6]}${keeper ? '' : `, ${t('goals', lang).toLowerCase()}: ${s[8]}, ${t('assists', lang).toLowerCase()}: ${s[9]}`}`], [t('gClub', lang), h(club?.name[lang] ?? '?')], [t('gLetter', lang), h(man.name.split(' ').at(-1)[0])]];
  const cards = hints.map(([k, v], i) => `<li class="hint${i <= misses ? ' open' : ''}"><small>${k}</small><b>${i <= misses ? v : '?'}</b></li>`).join('');
  const row = id => {
    const p = state.players.find(x => x.id === id), c = compare(state, id, man.id);
    const chip = (ok, text) => `<em class="${ok ? 'yes' : 'no'}">${text}</em>`;
    return `<li class="${id === man.id ? 'hit-row' : ''}">${small(id, p?.name ?? '?')}<b>${h(p?.name ?? '?')}</b><span>${chip(c.club, h(state.clubs.find(x => x.id === p?.clubId)?.name[lang] ?? '?'))}${chip(c.spot, t(`one_${PLAYERS[id]?.[0].toLowerCase()}`, lang))}${chip(c.land, land(SOFA[id]?.[3], lang) || '?')}${chip(c.age === 0, c.age === 0 ? `${PLAYERS[id]?.[1]}` : `${PLAYERS[id]?.[1]}, ${t(c.age > 0 ? 'gOlder' : 'gYounger', lang)}`)}</span></li>`;
  };
  const end = save.done ? `<div class="g-end"><p>${t(save.done === 'win' ? 'gWin' : 'gLose', lang).replace('{n}', save.tries.length)}</p><h2><a href="#/player/${h(man.id)}">${h(man.name)}</a></h2><p>${h(club?.name[lang] ?? '')}</p>`
    + `<div class="g-acts">${free ? '' : `<button type="button" class="go" data-gshare>${t('gShare', lang)}</button>`}<button type="button" class="go plain" data-gfree>${t('gMore', lang)}</button></div>${free ? '' : `<small>${t('gTomorrow', lang)}</small>`}</div>` : '';
  const ask = save.done ? '' : `<div class="g-ask"><label for="gq">${t('gAsk', lang)}</label><input id="gq" type="search" class="search" autocomplete="off" placeholder="${t('gType', lang)}"><ul id="g-found"></ul><p>${t('gLeft', lang).replace('{n}', TRIES - save.tries.length)}</p></div>`;
  return `<h1 class="page-title">${t('gTitle', lang)}</h1><section class="guess" data-clear="${save.done ? 6 : save.tries.length}">`
    + `<div class="g-man"><img src="${bust(man.id)}" alt="${save.done ? h(man.name) : t('gHidden', lang)}" width="640" height="653">${save.done ? crest(club, 'xl') : ''}</div>`
    + `<div class="g-side">${end}<ul class="hints">${cards}</ul>${ask}${save.tries.length ? `<ol class="g-tries">${[...save.tries].reverse().map(row).join('')}</ol>` : ''}</div></section>`
    + (free || !stats.played ? '' : `<dl class="g-stats">${[['gPlayed', stats.played], ['gWins', stats.wins], ['gStreak', stats.streak], ['gBest', stats.best]].map(([k, n]) => `<div><dt>${t(k, lang)}</dt><dd>${n}</dd></div>`).join('')}</dl>`)
    + (free ? `<p class="note">${t('gFreeNote', lang)}</p>` : '');
}

// Свой состав: одиннадцать мест, роль места задаёт расстановка.
export const EMPTY_TEAM = { formation: '4-3-3', slots: Array(11).fill(null) };
export const rowsOf = formation => [1, ...formation.split('-').map(Number)];
export const slotRoles = formation => { const rows = rowsOf(formation); return rows.flatMap((n, i) => Array(n).fill(i === 0 ? 'GK' : i === 1 ? 'DF' : i === rows.length - 1 ? 'FW' : 'MF')); };
export const putMan = (team, slot, id) => ({ ...team, slots: team.slots.map((x, i) => i === slot ? id : x === id ? null : x) });
export function changeFormation(team, formation) {
  const rest = team.slots.filter(Boolean), roles = slotRoles(formation);
  const slots = roles.map(role => { const i = rest.findIndex(id => PLAYERS[id]?.[0] === role); return i < 0 ? null : rest.splice(i, 1)[0]; });
  return { formation, slots: slots.map(x => x ?? rest.shift() ?? null) };
}
export function autoEleven(state, formation) {
  const list = best(state.players), used = new Set();
  return { formation, slots: slotRoles(formation).map(role => { const p = list.find(x => PLAYERS[x.id]?.[0] === role && !used.has(x.id)); used.add(p?.id); return p?.id ?? null; }) };
}
// Сохранённое в телефоне могло устареть: чужая расстановка или ушедший игрок.
export function cleanTeam(state, team) {
  if (!FORMATIONS.includes(team?.formation) || !Array.isArray(team.slots) || team.slots.length !== 11) return EMPTY_TEAM;
  return { ...team, slots: team.slots.map(id => state.players.some(p => p.id === id) ? id : null) };
}

const last = p => p.name.split(' ').at(-1);
export function elevenView(state, team, slot, lang, filter = { club: '', q: '' }) {
  const men = team.slots.map(id => state.players.find(p => p.id === id)), full = men.every(Boolean), roles = slotRoles(team.formation), rows = rowsOf(team.formation);
  let at = 0;
  const lines = rows.map((n, row) => {
    const from = at; at += n;
    const own = men.slice(from, at), names = own.map((p, i) => p ? last(p) : t(roles[from + i].toLowerCase() === 'gk' ? 'one_gk' : `one_${roles[from + i].toLowerCase()}`, lang));
    return `<div class="line" style="--fit:${fit(names, rowWidth(row, rows.length))}">${own.map((p, i) => `<button type="button" class="dot${p ? '' : ' empty'}" data-slot="${from + i}" aria-pressed="${slot === from + i}" style="--n:0;--fit:${Math.max(.88, fit(Array(n).fill(names[i]), 320))};${place(row, rows.length, i, n)}">`
      + `<span class="token f-star"><i></i>${p ? (chest(p.id) ? `<img src="${chest(p.id)}" alt="">` : figure('', p.number || h(last(p)[0]))) : '<b class="plus">+</b>'}</span>${p ? `<i class="from">${crest(state.clubs.find(c => c.id === p.clubId))}</i>${rate(season(p.id))}` : ''}<span>${h(names[i])}</span></button>`).join('')}</div>`;
  }).join('');
  const mark = average(men.filter(Boolean).map(p => season(p.id)));
  return `<h1 class="page-title">${t('eTitle', lang)}</h1><div class="chips sub scroll">${FORMATIONS.map(f => `<button type="button" data-shape="${f}" aria-pressed="${f === team.formation}">${f}</button>`).join('')}</div>`
    + `<div class="own-eleven"><div><div class="pitch solo dream"><div class="field">${TURF}<div class="half home" data-cut="stripes">${lines}</div></div></div>`
    + `<p class="e-count"><span>${t('eCount', lang).replace('{n}', men.filter(Boolean).length)}</span>${mark ? `<span>${t('eMark', lang)} ${rate(mark)}</span>` : ''}</p>`
    + `<div class="g-acts"><button type="button" class="go" data-eleven="picture"${full ? '' : ' disabled'}>${t('ePicture', lang)}</button><button type="button" class="go plain" data-eleven="auto">${t('eAuto', lang)}</button><button type="button" class="go plain" data-eleven="clear">${t('eClear', lang)}</button></div></div>`
    + `<aside class="picker">${slot === null ? `<p>${t('ePick', lang)}</p>` : `<h2>${t(`one_${roles[slot].toLowerCase()}`, lang)}</h2><input id="eq" type="search" class="search" autocomplete="off" placeholder="${t('gType', lang)}" aria-label="${t('gType', lang)}">`
      + `<div class="p-clubs">${state.clubs.map(c => `<button type="button" data-from="${h(c.id)}" aria-pressed="${filter.club === c.id}" aria-label="${h(c.name[lang])}">${crest(c)}</button>`).join('')}</div>`
      + `<ul id="e-found">${pickerList(state, team, slot, filter, lang)}</ul>${team.slots[slot] ? `<button type="button" class="go plain" data-put="">${t('eRemove', lang)}</button>` : ''}`}</aside></div><p class="note">${t('ratingAvg', lang)} Sofascore. ${t('photoSource', lang)}</p>`;
}
export function pickerList(state, team, slot, { club, q }, lang) {
  const role = slotRoles(team.formation)[slot], word = q.trim().toLowerCase();
  const list = state.players.filter(p => PLAYERS[p.id] && !team.slots.includes(p.id) && (!club || p.clubId === club) && (word ? has(p.name, word) : PLAYERS[p.id][0] === role))
    .sort((a, b) => season(b.id) - season(a.id)).slice(0, 40);
  return list.map(p => `<li><button type="button" data-put="${h(p.id)}">${small(p.id, p.name)}<span>${h(p.name)}</span>${crest(state.clubs.find(c => c.id === p.clubId))}${rate(season(p.id)) || '<em></em>'}</button></li>`).join('') || `<li class="none">${t('eNone', lang)}</li>`;
}

// Управление: данные и перерисовку даёт приложение, память у игр своя.
export function createGames({ data, lang, render, draw, storage = localStorage, now = () => new Date() }) {
  const read = (key, empty) => { try { return JSON.parse(storage.getItem(key)) ?? empty; } catch { return empty; } };
  const keep = (key, value) => { try { storage.setItem(key, JSON.stringify(value)); } catch { /* память закрыта: играем без сохранения */ } };
  let free = null, slot = null, filter = { club: '', q: '' };
  const stats = () => ({ played: 0, wins: 0, streak: 0, best: 0, lastWin: 0, ...read('kpl-guess-stats', {}) });
  function today() {
    const day = dayNumber(now()), old = read('kpl-guess', null), s = data();
    if (old?.day === day && Array.isArray(old.tries)) return { save: old, man: s.players.find(p => p.id === old.man) ?? manOfDay(s, day) };
    return { save: { day, tries: [], done: null }, man: manOfDay(s, day) };
  }
  const round = () => free ? { save: free, man: data().players.find(p => p.id === free.man) } : today();
  const team = () => cleanTeam(data(), read('kpl-eleven', EMPTY_TEAM));
  const setTeam = next => { keep('kpl-eleven', next); render(); };
  const guess = id => {
    const { save, man } = round(), next = { ...tryMan(save, id, man.id), man: man.id };
    if (free) free = next;
    else {
      keep('kpl-guess', next);
      if (next.done && !save.done) {
        const s = stats(), win = next.done === 'win', streak = win ? (s.lastWin === next.day - 1 ? s.streak + 1 : 1) : 0;
        keep('kpl-guess-stats', { played: s.played + 1, wins: s.wins + win, streak, best: Math.max(s.best, streak), lastWin: win ? next.day : s.lastWin });
      }
    }
    render();
  };
  async function send(button) {
    const { save } = today(), text = `${t('gTitle', lang())}, КПЛ Live\n${save.done === 'win' ? save.tries.length : 'X'}/${TRIES} ${save.tries.map((_, i) => save.done === 'win' && i === save.tries.length - 1 ? '🟩' : '⬛').join('')}`, url = `${location.origin}${location.pathname}#/guess`;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); button.textContent = t('copied', lang()); } } catch { /* человек передумал */ }
  }
  return {
    guess: () => { const { save, man } = round(); return man ? guessView(data(), man, save, stats(), lang(), Boolean(free)) : `<p class="empty">${t('eNone', lang())}</p>`; },
    eleven: () => elevenView(data(), team(), slot, lang(), { ...filter, q: '' }),
    input(el) {
      if (el.id === 'gq') document.getElementById('g-found').innerHTML = suggestions(data(), el.value, round().save.tries);
      else if (el.id === 'eq') { filter = { ...filter, q: el.value }; document.getElementById('e-found').innerHTML = pickerList(data(), team(), slot, filter, lang()); }
      else return false;
      return true;
    },
    click(target) {
      const el = target.closest('[data-guess],[data-gfree],[data-gshare],[data-slot],[data-put],[data-from],[data-shape],[data-eleven]');
      if (!el) return false;
      const d = el.dataset;
      if ('guess' in d) guess(d.guess);
      else if ('gfree' in d) { const list = pool(data()).filter(p => p.id !== today().man.id && p.id !== free?.man); free = { tries: [], done: null, man: list[Math.floor(Math.random() * list.length)].id }; render(); scrollTo(0, 0); }
      else if ('gshare' in d) send(el);
      else if ('slot' in d) { slot = slot === Number(d.slot) ? null : Number(d.slot); filter = { ...filter, q: '' }; render(); if (slot !== null && innerWidth < 900) document.querySelector('.picker')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
      else if ('put' in d) { const at = slot, next = putMan(team(), at, d.put || null), gap = next.slots.findIndex((x, i) => !x && i > at); slot = d.put ? (gap >= 0 ? gap : next.slots.indexOf(null) >= 0 ? next.slots.indexOf(null) : null) : at; filter = { ...filter, q: '' }; setTeam(next); }
      else if ('from' in d) { filter = { ...filter, club: filter.club === d.from ? '' : d.from }; render(); }
      else if ('shape' in d) { slot = null; setTeam(changeFormation(team(), d.shape)); }
      else if (d.eleven === 'auto') { slot = null; setTeam(autoEleven(data(), team().formation)); }
      else if (d.eleven === 'clear') { slot = null; setTeam({ ...EMPTY_TEAM, slots: [...EMPTY_TEAM.slots], formation: team().formation }); }
      else if (d.eleven === 'picture') draw(team());
      return true;
    },
    leave() { free = null; slot = null; },
  };
}
