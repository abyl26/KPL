import { escapeHtml as h, safeUrl } from './views.js';
import { liveMinute, formatKickoff } from './time.js';
import { score } from './domain.js';
import { STATS, FORMATIONS } from './stats.js';

function need(value, label) {
  const text = String(value ?? '').trim();
  if (!text) throw new Error(`${label}: заполни поле`);
  return text;
}
function number(value, label, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${label}: число от ${min} до ${max}`);
  return n;
}
function link(value) {
  const url = safeUrl(value);
  if (!url) throw new Error('Ссылка: нужен адрес, начинающийся с https://');
  return url;
}
const id = () => crypto.randomUUID();

// Защита от второго нажатия после того, как форма уже перерисовалась.
export function createTapGuard(ms) {
  const last = new Map();
  return {
    blocked: (type, now) => now - (last.get(type) ?? -Infinity) < ms,
    saved: (type, now) => { last.set(type, now); },
  };
}

const readers = {
  clock(v) {
    return { type: 'setMinute', payload: { matchId: need(v.matchId, 'Матч'), minute: number(v.minute, 'Минута', 1, 130), at: new Date().toISOString() } };
  },
  event(v) {
    const sub = v.type === 'sub';
    // У гола второе поле хранит автора передачи.
    const assist = v.type === 'goal' ? v.playerInId || null : null;
    if (assist && assist === v.playerId) throw new Error('Ассист: это тот же игрок, что забил');
    return { type: 'addEvent', payload: {
      id: v.id || id(), createdAt: new Date().toISOString(), matchId: need(v.matchId, 'Матч'), type: need(v.type, 'Событие'),
      clubId: need(v.clubId, 'Клуб'), playerId: v.playerId || null,
      playerInId: sub ? need(v.playerInId, 'Кто выходит') : assist, minute: number(v.minute, 'Минута', 1, 130) } };
  },
  match(v) {
    const date = new Date(`${need(v.kickoff, 'Дата и время')}:00+05:00`);
    return { type: 'saveMatch', payload: {
      id: v.id || id(), round: number(v.round, 'Тур', 1, 60), kickoff: date.toISOString(),
      homeId: need(v.homeId, 'Хозяева'), awayId: need(v.awayId, 'Гости'), status: v.status || 'scheduled' } };
  },
  lineup(v) {
    const matchId = need(v.matchId, 'Матч'), clubId = need(v.clubId, 'Клуб');
    const players = [...(v.players ?? [])];
    // Пустой выбор убирает состав с сайта.
    if (!players.length) return { type: 'removeLineup', payload: { id: `${matchId}:${clubId}` } };
    if (players.length !== 11 || new Set(players).size !== 11) throw new Error(`Состав: отметь ровно 11 игроков (сейчас ${players.length})`);
    if (v.formation && !(/^\d(-\d){2,4}$/.test(v.formation) && v.formation.split('-').reduce((a, n) => a + Number(n), 0) === 10)) throw new Error('Расстановка: выбери из списка');
    return { type: 'saveLineup', payload: { id: `${matchId}:${clubId}`, matchId, clubId, players, formation: v.formation || null } };
  },
  stats(v) {
    const matchId = need(v.matchId, 'Матч');
    const stats = {};
    if (v.possession) { const home = number(v.possession, 'Владение', 0, 100); stats.possession = [home, 100 - home]; }
    for (const key of STATS) {
      const pair = [v[`${key}_h`], v[`${key}_a`]];
      if (pair.some(x => x !== undefined && x !== '')) stats[key] = pair.map(x => number(x || 0, 'Статистика', 0, 999));
    }
    return { type: 'saveStats', payload: { matchId, stats } };
  },
  player(v) {
    return { type: 'savePlayer', payload: {
      id: v.id || id(), clubId: need(v.clubId, 'Клуб'), number: number(v.number, 'Номер', 1, 99), name: need(v.name, 'Фамилия') } };
  },
  news(v) {
    return { type: 'saveNews', payload: {
      id: v.id || id(), lang: v.lang === 'kz' ? 'kz' : 'ru', title: need(v.title, 'Заголовок'), body: need(v.body, 'Текст'),
      sourceUrl: link(v.sourceUrl), publishedAt: new Date().toISOString() } };
  },
  transfer(v) {
    return { type: 'saveTransfer', payload: {
      id: v.id || id(), playerName: need(v.playerName, 'Фамилия'), from: need(v.from, 'Откуда'), to: need(v.to, 'Куда'),
      clubIds: [...(v.clubIds ?? [])], date: need(v.date, 'Дата'), sourceUrl: link(v.sourceUrl) } };
  },
};
export const readForm = (kind, values) => readers[kind](values);

const option = (value, label, selected) => `<option value="${h(value)}"${value === selected ? ' selected' : ''}>${h(label)}</option>`;
const field = (label, html) => `<label>${label}${html}</label>`;
const input = (name, type = 'text', value = '') => `<input name="${name}" type="${type}" value="${h(value)}">`;
const EVENTS = [['goal', '⚽ Гол'], ['penalty', 'Пенальти'], ['missed', 'Незабитый пенальти'], ['own_goal', 'Автогол'], ['yellow', '🟨 Жёлтая'], ['red', '🟥 Красная'], ['sub', '🔁 Замена']];

const PERIODS = { first: '1-й тайм', half: 'перерыв', second: '2-й тайм' };
const STATUSES = { scheduled: 'не начат', finished: 'окончен', postponed: 'перенесён' };
const stateName = m => (m.status === 'live' ? PERIODS[m.period] : STATUSES[m.status]) ?? '';

function lineupForm(state, match, clubId, name) {
  const chosen = state.lineups?.find(l => l.id === `${match.id}:${clubId}`)?.players ?? [];
  const formation = state.lineups?.find(l => l.id === `${match.id}:${clubId}`)?.formation ?? '';
  const squad = state.players.filter(p => p.clubId === clubId).sort((a, b) => (a.number || 999) - (b.number || 999));
  const ticks = squad.map(p => `<label class="tick"><input type="checkbox" name="players" value="${h(p.id)}"${chosen.includes(p.id) ? ' checked' : ''}>`
    + `<span>${p.number || ''}</span>${h(p.name)}</label>`).join('');
  const key = `${match.id}:${clubId}`;
  return `<details data-section="lineup-${h(clubId)}"><summary><h2>Состав: ${h(name)}</h2></summary><form data-kind="lineup" data-key="${h(key)}">`
    + `<input type="hidden" name="matchId" value="${h(match.id)}"><input type="hidden" name="clubId" value="${h(clubId)}">`
    + field('Расстановка', `<select name="formation">${option('', 'По позициям игроков', formation)}${[...new Set([...FORMATIONS, formation].filter(Boolean))].map(f => option(f, f, formation)).join('')}</select>`)
    + `<p class="count">Отмечено: <b>${chosen.length}</b> из 11</p>${ticks}<button class="primary">Сохранить состав</button></form></details>`;
}

const STAT_NAMES = { shots: 'Удары', onTarget: 'Удары в створ', corners: 'Угловые', fouls: 'Фолы', offsides: 'Офсайды' };
function statsForm(match) {
  const value = (key, i) => match.stats?.[key]?.[i] ?? '';
  return `<details data-section="stats"><summary><h2>Статистика матча</h2></summary><form data-kind="stats" data-key="${h(match.id)}">`
    + `<input type="hidden" name="matchId" value="${h(match.id)}">`
    + field('Владение мячом у хозяев, %', input('possession', 'number', value('possession', 0)))
    + STATS.map(k => `<div class="pair"><span>${STAT_NAMES[k]}</span>${input(`${k}_h`, 'number', value(k, 0))}${input(`${k}_a`, 'number', value(k, 1))}</div>`).join('')
    + '<button class="primary">Сохранить статистику</button></form></details>';
}

const ago = (iso, now) => Math.max(0, Math.round((now - new Date(iso)) / 60000));
function autoPanel(match, sync, now) {
  if (match.auto === undefined) return '';
  if (!match.auto) return '<div class="auto"><p>Этот матч ведёшь ты. Данные лиги сюда не приходят.</p><button type="button" data-auto="on">Включить автосчёт</button></div>';
  const late = sync && (ago(sync.ranAt, now) > 15 || sync.note);
  return `<div class="auto"><p>Счёт, события, составы и статистика приходят с сайта лиги.</p>`
    + (late ? `<p class="warn">${sync.note ? h(sync.note) : 'Автосчёт молчит'}. Без ошибок работал ${sync.okAt ? `${ago(sync.okAt, now)} мин назад` : 'ещё ни разу'}.</p>` : '')
    + '<button type="button" data-auto="off">Вести вручную</button></div>';
}

export function adminView(state, ui, now) {
  const clubName = cid => state.clubs.find(c => c.id === cid)?.name.ru ?? '?';
  const clubOptions = sel => state.clubs.map(c => option(c.id, c.name.ru, sel)).join('');
  const title = m => `${clubName(m.homeId)} — ${clubName(m.awayId)} (тур ${m.round}, ${formatKickoff(m.kickoff, 'ru').date})`;
  const ordered = [...state.matches].sort((a, b) => new Date(a.kickoff) - new Date(b.kickoff));
  const editMatch = state.matches.find(m => m.id === ui.editMatchId);
  const editPlayer = state.players.find(p => p.id === ui.editPlayerId);
  const localTime = iso => iso ? new Date(Date.parse(iso) + 5 * 3600000).toISOString().slice(0, 16) : '';
  const picker = (pid, label, items, sel) => field(label, `<select id="${pid}">${option('', '— новый —')}${items.map(([v, l]) => option(v, l, sel)).join('')}</select>`);
  const match = state.matches.find(m => m.id === ui.matchId) ?? state.matches.find(m => m.status === 'live') ?? state.matches[0];

  let live = '';
  if (match) {
    const clubId = [match.homeId, match.awayId].includes(ui.clubId) ? ui.clubId : match.homeId;
    const squad = state.players.filter(p => p.clubId === clubId).sort((a, b) => a.number - b.number);
    const players = `<option value="">—</option>` + squad.map(p => option(p.id, `${p.number} ${p.name}`)).join('');
    const { home, away } = score(match, state.events);
    const minute = parseInt(liveMinute(match, now).text, 10) || '';
    const events = state.events.filter(e => e.matchId === match.id).sort((a, b) => a.minute - b.minute).map(e =>
      `<div class="row"><span>${e.minute}' ${EVENTS.find(x => x[0] === e.type)?.[1] ?? h(e.type)} · ${h(clubName(e.clubId))} ${h(state.players.find(p => p.id === e.playerId)?.name ?? '')}</span>`
      + (match.auto ? '</div>' : `<button type="button" data-remove="removeEvent" data-id="${h(e.id)}">Удалить</button></div>`)).join('');
    const step = (attr, label) => `<button type="button" ${attr}>${label}</button>`;
    const period = match.status === 'live' ? match.period : match.status;
    const steps = ({
      scheduled: step('data-period="first"', 'Начать матч'),
      postponed: step('data-period="first"', 'Начать матч'),
      first: step('data-period="half"', 'Перерыв') + step('data-finish', 'Конец матча') + step('data-reset', 'Вернуть в «не начат»'),
      half: step('data-period="second"', '2-й тайм') + step('data-finish', 'Конец матча') + step('data-reset', 'Вернуть в «не начат»'),
      second: step('data-finish', 'Конец матча') + step('data-reset', 'Вернуть в «не начат»'),
      finished: step('data-period="second"', 'Вернуть во 2-й тайм'),
    })[period] ?? '';
    const clock = period === 'first' || period === 'second'
      ? `<form data-kind="clock"><input type="hidden" name="matchId" value="${h(match.id)}">`
        + field('Поправить минуту на табло', input('minute', 'number')) + '<button>Поправить</button></form>' : '';
    const head = field('Матч', `<select id="pick-match">${ordered.map(m => option(m.id, title(m), match.id)).join('')}</select>`)
      + `<h2>${home} : ${away} · ${stateName(match)}</h2>` + autoPanel(match, ui.sync, now);
    live = match.auto ? head + events : head + `<div class="buttons">${steps}</div>` + clock
      + `<form data-kind="event"><input type="hidden" name="matchId" value="${h(match.id)}">`
      + field('Клуб игрока', `<select name="clubId" id="pick-club">${[match.homeId, match.awayId].map(c => option(c, clubName(c), clubId)).join('')}</select>`)
      + field('Игрок (при замене: кто уходит)', `<select name="playerId">${players}</select>`)
      + field('Замена: кто выходит. Гол: ассист', `<select name="playerInId">${players}</select>`)
      + field('Минута', input('minute', 'number', minute))
      + `<div class="buttons">${EVENTS.map(([k, label]) => `<button name="type" value="${k}" class="${k === 'goal' ? 'primary' : ''}">${label}</button>`).join('')}</div></form>`
      + events
      + [match.homeId, match.awayId].map(cid => lineupForm(state, match, cid, clubName(cid))).join('')
      + statsForm(match);
  }

  const list = (items, type, label) => items.map(x =>
    `<div class="row"><span>${h(label(x))}</span><button type="button" data-remove="${type}" data-id="${h(x.id)}">Удалить</button></div>`).join('');
  const form = (kind, heading, fields, open) => `<details data-section="${kind}"${open ? ' open' : ''}><summary><h2>${heading}</h2></summary><form data-kind="${kind}">${fields}<button class="primary">Сохранить</button></form>`;

  return live
    + form('match', editMatch ? 'Изменить матч' : 'Новый матч',
      (editMatch ? `<input type="hidden" name="id" value="${h(editMatch.id)}">` : '')
      + field('Тур', input('round', 'number', editMatch?.round ?? 1)) + field('Дата и время (Казахстан)', input('kickoff', 'datetime-local', localTime(editMatch?.kickoff)))
      + field('Хозяева', `<select name="homeId">${clubOptions(editMatch?.homeId)}</select>`) + field('Гости', `<select name="awayId">${clubOptions(editMatch?.awayId)}</select>`)
      + (['live', 'finished'].includes(editMatch?.status) ? `<input type="hidden" name="status" value="${editMatch.status}">`
        : field('Статус', `<select name="status">${option('scheduled', 'Запланирован', editMatch?.status)}${option('postponed', 'Перенесён', editMatch?.status)}</select>`)), ui.open === 'match' || editMatch)
    + picker('edit-match', 'Исправить матч', ordered.map(m => [m.id, title(m)]), editMatch?.id)
    + (editMatch ? `<div class="row"><span>${h(title(editMatch))}</span><button type="button" data-remove="removeMatch" data-id="${h(editMatch.id)}">Удалить матч</button></div>` : '') + '</details>'
    + form('player', editPlayer ? 'Изменить игрока' : 'Новый игрок',
      (editPlayer ? `<input type="hidden" name="id" value="${h(editPlayer.id)}">` : '')
      + field('Клуб', `<select name="clubId">${clubOptions(editPlayer?.clubId)}</select>`) + field('Номер', input('number', 'number', editPlayer?.number)) + field('Фамилия', input('name', 'text', editPlayer?.name)), ui.open === 'player' || editPlayer)
    + picker('edit-player', 'Исправить игрока', state.players.map(p => [p.id, `${clubName(p.clubId)}: ${p.number} ${p.name}`]), editPlayer?.id)
    + (editPlayer ? `<div class="row"><span>${h(editPlayer.name)}</span><button type="button" data-remove="removePlayer" data-id="${h(editPlayer.id)}">Удалить игрока</button></div>` : '') + '</details>'
    + form('news', 'Новость', field('Язык', `<select name="lang">${option('ru', 'Русский')}${option('kz', 'Қазақша')}</select>`) + field('Заголовок', input('title'))
      + field('Текст (своими словами)', '<textarea name="body" rows="4"></textarea>') + field('Ссылка на источник', input('sourceUrl', 'url')), ui.open === 'news')
    + list(state.news, 'removeNews', n => n.title) + '</details>'
    + form('transfer', 'Трансфер', field('Фамилия', input('playerName')) + field('Откуда', input('from')) + field('Куда', input('to'))
      + field('Клубы КПЛ (для фильтра)', `<select name="clubIds" multiple>${clubOptions()}</select>`) + field('Дата', input('date', 'date')) + field('Ссылка на источник', input('sourceUrl', 'url')), ui.open === 'transfer')
    + list(state.transfers, 'removeTransfer', x => `${x.playerName}: ${x.from} → ${x.to}`) + '</details>';
}
