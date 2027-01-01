// Раздел «Игры» и две ежедневные игры: «Угадай рейтинг» и «Карьерный путь».
import { PLAYERS } from './squads.js';
import { SOFA } from './sofa.js';
import { bust } from './photos.js';
import { career } from './career.js';
import { teamByName } from './seasons.js';
import { land } from './profile.js';
import { season, rate, sofaNote } from './rating.js';
import { dayNumber, manOfDay, suggestions } from './games.js';
import { TURF } from './stage.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const MEN = 5, TRIES = 6, DAY = 86400000;
const hash = s => { let n = 11; for (const c of s) n = (n * 33 + c.charCodeAt(0)) % 1000033; return n; };
const shuffled = list => list.sort((a, b) => hash(a.id) - hash(b.id) || (a.id < b.id ? -1 : 1));
const round1 = n => Math.round(n * 10) / 10;
const clubOf = (state, id) => state.clubs.find(c => c.id === id);

export function untilNew(now) {
  const left = Math.ceil((DAY - (Number(now) + 5 * 3600000) % DAY) / 60000);
  return { h: Math.floor(left / 60), m: left % 60 };
}

// Угадай рейтинг: пять игроков, чем ближе ответ, тем больше очков.
const ratingPool = state => shuffled(state.players.filter(p => PLAYERS[p.id] && SOFA[p.id]?.[7] >= 900 && season(p.id) && bust(p.id)));
export const ratingMen = (state, day) => { const list = ratingPool(state); return Array.from({ length: Math.min(MEN, list.length) }, (_, i) => list[(day * MEN + i) % list.length]); };
export const points = (said, real) => Math.max(0, 10 - 2 * Math.round(Math.abs(said - round1(real)) * 10));
const total = (men, picks) => picks.reduce((n, x, i) => n + points(x, season(men[i].id)), 0);

export function ratingView(state, men, picks, shown, lang) {
  const title = `<h1 class="page-title">${t('rTitle', lang)}</h1>`, sum = total(men, picks);
  if (picks.length >= men.length && !shown) {
    return `${title}<section class="r-end"><p class="r-sum"><b>${sum}</b> ${t('rOf', lang)}</p><ol>${men.map((p, i) => `<li><a href="#/player/${h(p.id)}"><img src="${bust(p.id)}" alt="" loading="lazy"><b>${h(p.name)}</b></a><span>${t('rYou', lang)} ${picks[i].toFixed(1)}</span>${rate(season(p.id))}<em>+${points(picks[i], season(p.id))}</em></li>`).join('')}</ol>`
      + `<div class="g-acts"><button type="button" class="go" data-daily="share-rating">${t('gShare', lang)}</button><a class="go plain" href="#/games">${t('otherGames', lang)}</a></div></section>${sofaNote('ratingAvg', lang)}`;
  }
  const at = shown ? picks.length - 1 : picks.length, p = men[at], s = SOFA[p.id], club = clubOf(state, p.clubId), said = picks[at] ?? 7;
  const facts = [[t('matches', lang), s[6]], [t('minutes', lang), s[7]], ...(PLAYERS[p.id][0] === 'GK' ? [[t('n_cleanSheets', lang), null]] : [[t('goals', lang), s[8]], [t('assists', lang), s[9]]])].filter(([, v]) => v !== null);
  return `${title}<section class="r-game"><div class="r-man"><img src="${bust(p.id)}" alt="" width="640" height="653">${crest(club, 'xl')}</div><div class="r-side"><p class="r-step">${t('rStep', lang).replace('{n}', at + 1).replace('{of}', men.length)}<b>${sum} ${t('rPts', lang)}</b></p>`
    + `<h2>${h(p.name)}</h2><p class="r-who">${t(`one_${PLAYERS[p.id][0].toLowerCase()}`, lang)}, ${h(club?.name[lang] ?? '')}</p><dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
    + (shown ? `<div class="r-answer"><p>${t('rYou', lang)} <b>${said.toFixed(1)}</b></p><p class="real">${t('rReal', lang)} ${rate(season(p.id))}</p><p class="won">+${points(said, season(p.id))}</p></div><button type="button" class="go" data-daily="next">${t(picks.length < men.length ? 'rNext' : 'rDone', lang)}</button>`
      : `<label class="r-ask" for="rg">${t('rAsk', lang)}</label><output id="rg-out" for="rg">${said.toFixed(1)}</output><input id="rg" type="range" min="6" max="8" step="0.1" value="${said}"><p class="r-ends"><span>6.0</span><span>8.0</span></p><button type="button" class="go" data-daily="rate">${t('rGo', lang)}</button>`)
    + `</div></section>`;
}

// Карьерный путь: клубы от первого к нынешнему, нынешний закрыт.
const NOBODY = new Set(['No team', 'Career break', 'Unknown', 'Retired']);
export function way(state, p) {
  const list = career(p.id).reverse().filter(x => x.kind !== 2 && !NOBODY.has(x.team)).filter((x, i, all) => x.team !== all[i - 1]?.team);
  if (list.length && list.at(-1).clubId !== p.clubId) list.push({ from: null, team: '', clubId: p.clubId });
  return list;
}
export const wayPool = state => shuffled(state.players.filter(p => PLAYERS[p.id] && SOFA[p.id]?.[6] >= 10 && bust(p.id)).filter(p => { const n = way(state, p).length; return n >= 4 && n <= 10; }));
// Эмблемы нет: вместо пустого круга первая буква клуба.
const letter = x => `<i class="spot letter">${h((x.team || '?')[0])}</i>`;
const wayMan = (state, day) => { const list = wayPool(state); return list[day % list.length]; };

export function wayView(state, man, save, lang, free = false) {
  const list = way(state, man), done = save.done, misses = done ? TRIES : save.tries.length, s = SOFA[man.id];
  const stop = (x, i) => {
    const last = i === list.length - 1, own = clubOf(state, x.clubId), open = !last || misses >= 4, logo = teamByName(x.team);
    return `<li class="${open ? '' : 'shut'}">${!open ? '<i class="spot">?</i>' : own ? crest(own) : logo ? `<img class="crest" src="img/teams/${logo}.webp" alt="" loading="lazy">` : letter(x)}<b>${open ? h(own ? own.name[lang] : x.team) : t('wNow', lang)}</b><small>${x.from ? x.from.slice(0, 4) : ''}</small></li>`;
  };
  const hints = [[t('gSpot', lang), t(`one_${PLAYERS[man.id][0].toLowerCase()}`, lang)], [t('gLand', lang), land(s[3], lang)], [t('age', lang), PLAYERS[man.id][1]], [t('wNow', lang), h(clubOf(state, man.clubId)?.name[lang] ?? '?')], [t('gLetter', lang), h(man.name.split(' ').at(-1)[0])]];
  const end = done ? `<div class="g-end"><p>${t(done === 'win' ? 'gWin' : 'gLose', lang).replace('{n}', save.tries.length)}</p><div class="w-man"><img src="${bust(man.id)}" alt=""><h2><a href="#/player/${h(man.id)}">${h(man.name)}</a></h2></div><div class="g-acts">${free ? '' : `<button type="button" class="go" data-daily="share-path">${t('gShare', lang)}</button>`}<button type="button" class="go plain" data-daily="free">${t('gMore', lang)}</button></div></div>` : '';
  const ask = done ? '' : `<div class="g-ask"><label for="pq">${t('wAsk', lang)}</label><input id="pq" type="search" class="search" autocomplete="off" placeholder="${t('gType', lang)}"><ul id="p-found"></ul><p>${t('gLeft', lang).replace('{n}', TRIES - save.tries.length)}</p></div>`;
  return `<h1 class="page-title">${t('wTitle', lang)}</h1><section class="w-game"><ol class="way">${list.map(stop).join('')}</ol><div>${end}<ul class="hints">${hints.map(([k, v], i) => `<li class="hint${i < misses ? ' open' : ''}"><small>${k}</small><b>${i < misses ? v : '?'}</b></li>`).join('')}</ul>${ask}`
    + `${save.tries.length && done !== 'win' ? `<p class="w-no">${t('wNo', lang)} ${save.tries.map(id => h(state.players.find(p => p.id === id)?.name ?? '?')).join(', ')}</p>` : ''}</div></section>${sofaNote('sofaData', lang)}`;
}

// Вход во все игры: что сегодня решено и когда будет новое.
export function hubView(state, solved, now, lang) {
  const { h: hours, m } = untilNew(now), day = dayNumber(now), man = manOfDay(state, day), walker = wayMan(state, day), [first] = ratingMen(state, day);
  const sign = x => { const own = clubOf(state, x.clubId), logo = teamByName(x.team); return own ? crest(own) : logo ? `<img class="crest" src="img/teams/${logo}.webp" alt="">` : letter(x); };
  const art = {
    guess: man ? `<img class="shade" src="${bust(man.id)}" alt=""><b class="q">?</b>` : '',
    rating: first ? `<img class="guy" src="${bust(first.id)}" alt=""><b class="plate-mark">?,?</b><i class="bar"></i>` : '',
    path: walker ? `<span class="road">${way(state, walker).slice(0, 3).map(sign).join('')}<i class="spot">?</i></span>` : '',
    eleven: `<span class="mini">${TURF}${[[50, 82], [20, 60], [40, 62], [60, 62], [80, 60], [30, 38], [50, 42], [70, 38], [24, 16], [50, 12], [76, 16]].map(([x, y]) => `<i style="left:${x}%;top:${y}%"></i>`).join('')}</span>`,
  };
  const tile = (key, title, hint) => `<a class="g-tile t-${key}${solved[key] === 'lose' ? ' lost' : solved[key] ? ' done' : ''}" href="#/${key}"><span class="art">${art[key]}</span><b>${t(title, lang)}</b><small>${solved[key] ? t(solved[key] === 'lose' ? 'hubLost' : 'hubDone', lang) : t(hint, lang)}</small></a>`;
  return `<h1 class="page-title">${t('games', lang)}</h1><p class="g-timer">${t('hubNew', lang).replace('{h}', hours).replace('{m}', m)}</p>`
    + `<div class="g-tiles">${tile('guess', 'gTitle', 'fGuessHint')}${tile('rating', 'rTitle', 'rHint')}${tile('path', 'wTitle', 'wHint')}${tile('eleven', 'eTitle', 'fElevenHint')}</div>`;
}

export function createDaily({ data, lang, render, storage = localStorage, now = () => new Date() }) {
  const read = key => { try { return JSON.parse(storage.getItem(key)); } catch { return null; } };
  const keep = (key, value) => { try { storage.setItem(key, JSON.stringify(value)); } catch { /* память закрыта: играем без сохранения */ } };
  const today = () => dayNumber(now()), find = id => data().players.find(p => p.id === id);
  let shown = false, free = null;
  function rating() {
    const old = read('kpl-rating'), men = old?.day === today() && Array.isArray(old.men) ? old.men.map(find) : [];
    return men.length && men.every(Boolean) && Array.isArray(old.picks) ? { men, picks: old.picks } : { men: ratingMen(data(), today()), picks: [] };
  }
  function path() {
    const old = read('kpl-path'), same = old?.day === today() && Array.isArray(old.tries) && find(old.man);
    return same ? { save: old, man: same } : { save: { tries: [], done: null }, man: wayMan(data(), today()) };
  }
  const round = () => free ? { save: free, man: find(free.man) } : path();
  async function send(button, text, page) {
    const url = `${location.origin}${location.pathname}#/${page}`;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); button.textContent = t('copied', lang()); } } catch { /* человек передумал */ }
  }
  return {
    games() {
      const g = read('kpl-guess'), r = rating(), p = path().save;
      return hubView(data(), { guess: g?.day === today() ? g.done : null, rating: r.picks.length >= r.men.length ? 'win' : null, path: p.done }, now(), lang());
    },
    rating() { const { men, picks } = rating(); return men.length ? ratingView(data(), men, picks, shown, lang()) : `<p class="empty">${t('eNone', lang())}</p>`; },
    path() { const { save, man } = round(); return man ? wayView(data(), man, save, lang(), Boolean(free)) : `<p class="empty">${t('eNone', lang())}</p>`; },
    input(el) {
      if (el.id === 'rg') document.getElementById('rg-out').textContent = Number(el.value).toFixed(1);
      else if (el.id === 'pq') document.getElementById('p-found').innerHTML = suggestions(data(), el.value, round().save.tries).replaceAll('data-guess=', 'data-way=');
      else return false;
      return true;
    },
    click(target) {
      const el = target.closest('[data-daily],[data-way]');
      if (!el) return false;
      const act = el.dataset.daily, name = `КПЛ Live`;
      if (el.dataset.way) {
        const { save, man } = round(), id = el.dataset.way;
        if (save.done || save.tries.includes(id)) return true;
        const tries = [...save.tries, id], next = { day: today(), man: man.id, tries, done: id === man.id ? 'win' : tries.length >= TRIES ? 'lose' : null };
        if (free) free = next; else keep('kpl-path', next);
        render();
        if (next.done) scrollTo({ top: 0 });
      } else if (act === 'rate') {
        const { men, picks } = rating();
        keep('kpl-rating', { day: today(), men: men.map(p => p.id), picks: [...picks, Number(document.getElementById('rg').value)] }); shown = true; render();
      } else if (act === 'next') { shown = false; render(); scrollTo({ top: 0 }); }
      else if (act === 'free') { const list = wayPool(data()).filter(p => p.id !== path().man.id && p.id !== free?.man); free = { tries: [], done: null, man: list[Math.floor(Math.random() * list.length)].id }; render(); scrollTo({ top: 0 }); }
      else if (act === 'share-rating') { const { men, picks } = rating(); send(el, `${t('rTitle', lang())}, ${name}\n${total(men, picks)} ${t('rOf', lang())}`, 'rating'); }
      else if (act === 'share-path') { const { save } = path(); send(el, `${t('wTitle', lang())}, ${name}\n${save.done === 'win' ? save.tries.length : 'X'}/${TRIES}`, 'path'); }
      return true;
    },
    leave() { shown = false; free = null; },
  };
}
