// Картинка 1080×1920 для сторис: матч, состав, игрок или таблица в стиле нашей ТВ-графики.
import { drawMark, BRAND } from './brand.js';
import { score, standings } from './domain.js';
import { THEMES } from './themes.js';
import { SHOTS } from './shots.js';
import { CRESTS } from './crests.js';
import { bust, chest } from './photos.js';
import { arrange } from './pitch.js';
import { PLAYERS, COACHES } from './squads.js';
import { formatKickoff, liveMinute } from './time.js';
import { season } from './rating.js';
import { SOFA } from './sofa.js';
import { deep } from './deep.js';
import { t } from './i18n.js';

const W = 1080, H = 1920, WHITE = '#f4f7f9', NAVY = '#0a1420';
const DISPLAY = "Geologica, 'Golos Text', sans-serif", TEXT = "'Golos Text', sans-serif";
export const theme = id => THEMES[id] ?? { main: '#24506e', deep: '#0b1b2a', accent: '#fec50c' };
const last = name => name.split(' ').at(-1);

// Подбирает размер букв, чтобы строка влезла в ширину.
export function fitSize(ctx, text, size, width, font = DISPLAY, weight = 700) {
  let n = size;
  do { ctx.font = `${weight} ${n}px ${font}`; } while (ctx.measureText(text).width > width && (n -= 2) > 16);
  return n;
}

// Что будет на картинке матча: отделено от рисования, чтобы проверять тестами.
export function matchFacts(state, match, lang, now = new Date()) {
  const goals = match.status === 'scheduled' || match.status === 'postponed' ? null : score(match, state.events);
  const kickoff = formatKickoff(match.kickoff, lang), minute = match.status === 'live' ? liveMinute(match, now) : null;
  const scored = home => state.events.filter(e => e.matchId === match.id && ['goal', 'penalty', 'own_goal'].includes(e.type) && ((e.clubId === match.homeId) !== (e.type === 'own_goal')) === home)
    .sort((a, b) => a.minute - b.minute).map(e => `${last(state.players.find(p => p.id === e.playerId)?.name ?? '')} ${e.minute}'`.trim());
  return { score: goals ? `${goals.home}:${goals.away}` : null, home: goals ? scored(true) : [], away: goals ? scored(false) : [],
    note: match.status === 'finished' ? t('finished', lang) : minute ? minute.kind === 'half' ? t('half', lang) : minute.text : match.status === 'postponed' ? t('postponed', lang)
      : kickoff.time === '00:00' ? kickoff.date : `${kickoff.date}, ${kickoff.time}`,
    round: `${t('round', lang)} ${match.round}` };
}

export const picture = src => src ? new Promise(done => { const img = new Image(); img.onload = () => done(img); img.onerror = () => done(null); img.src = src; }) : Promise.resolve(null);
export const emblem = id => picture(CRESTS.has(id) ? `img/crests/${id}.png` : null);
export const place = id => picture(SHOTS[`${id}-hero`] ? `img/shots/${id}-hero.webp` : null);

export function write(ctx, text, x, y, size, { width = W - 120, color = WHITE, align = 'center', font = DISPLAY, weight = 700 } = {}) {
  fitSize(ctx, text, size, width, font, weight);
  Object.assign(ctx, { fillStyle: color, textAlign: align, textBaseline: 'middle' });
  ctx.fillText(text, x, y);
}
export function contain(ctx, img, x, y, size) {
  if (!img) return;
  const k = size / Math.max(img.width, img.height);
  ctx.drawImage(img, x - img.width * k / 2, y - img.height * k / 2, img.width * k, img.height * k);
}
export function cover(ctx, img, x, y, w, h) {
  const k = Math.max(w / img.width, h / img.height);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k); ctx.restore();
}
export function box(ctx, x, y, w, h, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function shade(ctx, y, h, from, to) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, from); g.addColorStop(1, to); ctx.fillStyle = g; ctx.fillRect(0, y, W, h); }

function base(ctx, color) { ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); }
// Подпись сайта на каждой картинке: знак и имя.
export function signature(ctx, x, y, size, lang) {
  drawMark(ctx, x, y, size); const name = lang === 'kz' ? 'ҚПЛ' : 'КПЛ', px = Math.round(size * .5), mid = y + size * .52;
  write(ctx, name, x + size * 1.16, mid, px, { align: 'left' }); ctx.font = `700 ${px}px ${DISPLAY}`;
  write(ctx, 'Live', x + size * 1.16 + ctx.measureText(`${name} `).width, mid, px, { align: 'left', color: BRAND.gold });
}
function finish(ctx, lang, sample, credit) {
  signature(ctx, W / 2 - 138, 1702, 84, lang);
  write(ctx, 'abyl26.github.io/KPL', W / 2, 1816, 30, { font: TEXT, weight: 500, color: 'rgba(255,255,255,.8)' });
  if (credit) write(ctx, credit, W / 2, 1862, 22, { font: TEXT, weight: 400, color: 'rgba(255,255,255,.6)' });
  if (sample) { box(ctx, 190, 74, W - 380, 58, 10, 'rgba(0,0,0,.6)'); write(ctx, t('sampleMark', lang), W / 2, 104, 28, { font: TEXT, weight: 600, width: W - 420 }); }
}

async function drawMatch(ctx, state, match, lang, sample) {
  const ids = [match.homeId, match.awayId], facts = matchFacts(state, match, lang);
  const [a, b, ca, cb] = await Promise.all([place(ids[0]), place(ids[1]), emblem(ids[0]), emblem(ids[1])]);
  base(ctx, NAVY);
  // Снимок хозяев сверху, гостей снизу, посередине счёт на полосе.
  [a, b].forEach((img, i) => {
    const y = i ? 1110 : 0, h = i ? 810 : 810, { main, deep } = theme(ids[i]);
    ctx.fillStyle = main; ctx.fillRect(0, y, W, h);
    if (img) cover(ctx, img, 0, y, W, h);
    shade(ctx, y, h, i ? `${deep}66` : `${deep}aa`, `${deep}f5`);
  });
  const name = id => state.clubs.find(c => c.id === id)?.name[lang] ?? '?';
  write(ctx, facts.round, W / 2, 196, 40, { font: TEXT, weight: 600 });
  contain(ctx, ca, W / 2, 430, 300); write(ctx, name(ids[0]), W / 2, 665, 92);
  if (facts.home.length) write(ctx, facts.home.join('  '), W / 2, 745, 32, { font: TEXT, weight: 500 });
  ctx.fillStyle = WHITE; ctx.fillRect(0, 810, W, 300);
  ctx.fillStyle = theme(ids[0]).main; ctx.fillRect(0, 810, 36, 300); ctx.fillStyle = theme(ids[1]).main; ctx.fillRect(W - 36, 810, 36, 300);
  if (facts.score) { write(ctx, facts.score.replace(':', ' : '), W / 2, 935, 200, { color: NAVY }); write(ctx, facts.note, W / 2, 1060, 38, { color: NAVY, font: TEXT, weight: 600 }); }
  else write(ctx, facts.note, W / 2, 964, 96, { color: NAVY, width: W - 180 });
  contain(ctx, cb, W / 2, 1310, 260); write(ctx, name(ids[1]), W / 2, 1520, 92);
  if (facts.away.length) write(ctx, facts.away.join('  '), W / 2, 1600, 32, { font: TEXT, weight: 500 });
  const credit = [...new Set(ids.filter((_, i) => [a, b][i]).map(id => SHOTS[`${id}-hero`][0]))].join(', ');
  finish(ctx, lang, sample, credit && `${t('photoBy', lang)}: ${credit}`);
}

async function drawLineup(ctx, state, match, clubId, lang, sample) {
  const line = state.lineups.find(l => l.matchId === match.id && l.clubId === clubId);
  const list = (line?.players ?? []).map(id => state.players.find(p => p.id === id)).filter(Boolean);
  if (!list.length) throw new Error('no lineup');
  const { keeper, lines, sizes } = arrange(list, line.formation, PLAYERS), look = theme(clubId), club = state.clubs.find(c => c.id === clubId);
  const rival = state.clubs.find(c => c.id === (match.homeId === clubId ? match.awayId : match.homeId));
  const faces = new Map(await Promise.all(list.map(async p => [p.id, await picture(chest(p.id))]))), logo = await emblem(clubId);
  base(ctx, look.deep); shade(ctx, 0, 900, `${look.main}cc`, `${look.main}00`);
  contain(ctx, logo, 150, 260, 170);
  write(ctx, club?.name[lang] ?? '', 270, 228, 84, { align: 'left', width: W - 330 });
  write(ctx, `${t('lineupOf', lang)} ${sizes.join('-')}`, 270, 306, 40, { align: 'left', font: TEXT, weight: 500 });
  // Разметка поля: одна половина и ворота внизу.
  Object.assign(ctx, { strokeStyle: 'rgba(255,255,255,.22)', lineWidth: 4 });
  ctx.strokeRect(60, 410, W - 120, 1180); ctx.strokeRect(290, 1380, 500, 210); ctx.beginPath(); ctx.arc(W / 2, 410, 150, 0, Math.PI); ctx.stroke();
  const rows = [[keeper], ...lines], step = 1080 / rows.length;
  rows.forEach((row, r) => row.forEach((p, i) => {
    const x = 60 + (W - 120) * (i + .5) / row.length, y = 1500 - r * step - 40, size = row.length > 4 ? 142 : 160, img = faces.get(p.id);
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); ctx.fillStyle = look.main; ctx.fill(); ctx.clip();
    if (img) ctx.drawImage(img, x - size / 2, y - size / 2, size, size); else write(ctx, String(p.number || last(p.name)[0]), x, y, 70);
    ctx.restore(); ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); ctx.strokeStyle = WHITE; ctx.lineWidth = 5; ctx.stroke();
    const label = `${p.number ? `${p.number} ` : ''}${last(p.name)}`, wide = (W - 120) / row.length - 12;
    fitSize(ctx, label, 30, wide - 20); const w = ctx.measureText(label).width + 20;
    box(ctx, x - w / 2, y + size / 2 - 8, w, 46, 8, WHITE); write(ctx, label, x, y + size / 2 + 16, 30, { color: NAVY, width: wide - 20 });
  }));
  write(ctx, `${t('round', lang)} ${match.round}, ${t('against', lang)} ${rival?.name[lang] ?? ''}${COACHES[clubId] ? `. ${t('coach', lang)}: ${COACHES[clubId]}` : ''}`, W / 2, 1645, 32, { font: TEXT, weight: 500 });
  finish(ctx, lang, sample, t('photoSource', lang));
}

// Шесть цифр сезона 2026 для карточки игрока; у вратаря свои.
export function cardFacts(id, lang) {
  const s = SOFA[id], more = deep(id)?.stats, spot = PLAYERS[id]?.[0];
  if (!s?.[6]) return { numbers: [], mark: '', spot: spot ? t(`pos${spot}`, lang) : '' };
  const common = [[s[6], t('matches', lang)], [s[7], t('minutes', lang)]];
  const own = spot === 'GK' ? [[more?.cleanSheets ?? 0, t('clean', lang)], [more?.saves ?? 0, t('savesFull', lang)]] : [[s[8], t('goals', lang)], [s[9], t('assists', lang)]];
  return { numbers: [...common, ...own, [more?.duels ? `${more.duels}%` : '–', t('duelsWon', lang)], [more?.passAcc ? `${more.passAcc}%` : '–', t('passAccurate', lang)]],
    mark: s[5] ? s[5].toFixed(1) : '', spot: spot ? t(`pos${spot}`, lang) : '' };
}

// Коллекционная карточка: портрет в цветах клуба, оценка, фамилия на белой плашке и цифры.
async function drawPlayer(ctx, state, p, stats, lang, sample) {
  const look = theme(p.clubId), club = state.clubs.find(c => c.id === p.clubId), facts = cardFacts(p.id, lang);
  const numbers = facts.numbers.length ? facts.numbers : stats, [img, logo, back] = await Promise.all([picture(bust(p.id)), emblem(p.clubId), place(p.clubId)]);
  base(ctx, look.deep); if (back) cover(ctx, back, 0, 0, W, H);
  ctx.fillStyle = `${look.deep}d9`; ctx.fillRect(0, 0, W, H);
  const x = 110, y = 190, w = W - 220, tall = 1440, paper = ctx.createLinearGradient(0, y, 0, y + tall);
  paper.addColorStop(0, look.main); paper.addColorStop(.62, look.deep); paper.addColorStop(1, look.deep);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 70; ctx.shadowOffsetY = 30; box(ctx, x, y, w, tall, 44, look.deep); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, tall, 44); ctx.clip(); ctx.fillStyle = paper; ctx.fillRect(x, y, w, tall);
  if (p.number) { ctx.globalAlpha = .16; write(ctx, String(p.number), x + w * .56, y + 430, 720, { width: w }); ctx.globalAlpha = 1; }
  if (img) { const size = 830; ctx.drawImage(img, x + (w - size) / 2 + 30, y + 950 - size * img.height / img.width, size, size * img.height / img.width); } else contain(ctx, logo, W / 2, y + 520, 480);
  ctx.fillStyle = WHITE; ctx.fillRect(x, y + 930, w, 150);
  write(ctx, p.name, W / 2, y + 1008, 78, { color: NAVY, width: w - 90 });
  ctx.fillStyle = look.deep; ctx.fillRect(x, y + 1080, w, tall - 1080);
  ctx.restore();
  if (facts.mark) { box(ctx, x + 40, y + 40, 178, 128, 20, WHITE); write(ctx, facts.mark, x + 129, y + 107, 92, { color: NAVY, width: 160 }); }
  if (facts.spot) write(ctx, facts.spot, x + 40, y + 206, 32, { align: 'left', font: TEXT, weight: 600, width: 300 });
  contain(ctx, logo, x + w - 118, y + 118, 150);
  numbers.forEach(([n, label], i) => { const cx = x + w * (i % 3 + .5) / 3, cy = y + 1152 + Math.floor(i / 3) * 142;
    write(ctx, String(n), cx, cy, 66, { width: w / 3 - 30 }); write(ctx, label, cx, cy + 52, 26, { font: TEXT, weight: 500, width: w / 3 - 26, color: 'rgba(255,255,255,.78)' }); });
  Object.assign(ctx, { strokeStyle: look.accent, lineWidth: 8 }); ctx.beginPath(); ctx.roundRect(x, y, w, tall, 44); ctx.stroke();
  write(ctx, `${club?.name[lang] ?? ''}, ${facts.numbers.length ? t('season26', lang).toLowerCase() : ''}`.replace(/, $/, ''), W / 2, 140, 40, { font: TEXT, weight: 600 });
  finish(ctx, lang, sample, `${t('photoSource', lang)}${facts.numbers.length ? ` ${t('sofaData', lang)} Sofascore` : ''}`);
}

// Все матчи тура: до игры афиша со временем, после неё итоги со счётом.
export function roundFacts(state, round, lang) {
  const list = state.matches.filter(m => m.round === Number(round)).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
  const dates = [...new Set(list.map(m => formatKickoff(m.kickoff, lang).date))], played = m => m.status === 'live' || m.status === 'finished';
  return { done: list.length > 0 && list.every(m => m.status === 'finished'), dates: dates.length > 1 ? `${dates[0]} – ${dates.at(-1)}` : dates[0] ?? '',
    games: list.map(m => { const s = played(m) ? score(m, state.events) : null, k = formatKickoff(m.kickoff, lang);
      return { home: m.homeId, away: m.awayId, live: m.status === 'live', text: s ? `${s.home}:${s.away}` : k.time === '00:00' ? '–' : k.time }; }) };
}

async function drawRound(ctx, state, round, lang, sample) {
  const facts = roundFacts(state, round, lang), games = facts.games.slice(0, 8);
  if (!games.length) throw new Error('no games');
  const names = id => state.clubs.find(c => c.id === id)?.name[lang] ?? '?', logos = await Promise.all(games.map(g => Promise.all([emblem(g.home), emblem(g.away)])));
  const back = await place(games[0].home);
  base(ctx, NAVY); if (back) { cover(ctx, back, 0, 0, W, 760); shade(ctx, 0, 760, `${NAVY}80`, NAVY); }
  write(ctx, `${t('round', lang)} ${round}`, 60, 236, 150, { align: 'left' });
  write(ctx, `${facts.done ? `${t('roundResults', lang)}, ` : ''}${facts.dates}`, 64, 348, 44, { align: 'left', font: TEXT, weight: 500, width: 760 });
  const top = 420, step = Math.min(156, 1250 / games.length), tall = step - 12, mid = 176;
  games.forEach((g, i) => {
    const y = top + i * step, half = (W - 120) / 2;
    ctx.save(); ctx.beginPath(); ctx.roundRect(60, y, W - 120, tall, 16); ctx.clip();
    [[g.home, 60, 1], [g.away, 60 + half, -1]].forEach(([id, x, dir]) => {
      const { main, deep } = theme(id), fill = ctx.createLinearGradient(dir > 0 ? x : x + half, 0, dir > 0 ? x + half : x, 0);
      fill.addColorStop(0, main); fill.addColorStop(1, deep); ctx.fillStyle = fill; ctx.fillRect(x, y, half, tall);
    });
    ctx.restore();
    const cy = y + tall / 2, room = half - mid / 2 - 142;
    [[g.home, 122], [g.away, W - 122]].forEach(([id, x], n) => {
      // Светлая эмблема «Астаны» на бирюзе не видна: кладём её на белый круг.
      if (id === 'astana') { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(x, cy, 50, 0, Math.PI * 2); ctx.fill(); }
      contain(ctx, logos[i][n], x, cy, id === 'astana' ? 78 : 92);
    });
    ctx.save(); Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.55)', shadowBlur: 10 });
    write(ctx, names(g.home), 184, cy + 2, 44, { align: 'left', width: room }); write(ctx, names(g.away), W - 184, cy + 2, 44, { align: 'right', width: room }); ctx.restore();
    box(ctx, W / 2 - mid / 2, y + 18, mid, tall - 36, 12, g.live ? '#ff4655' : WHITE); write(ctx, g.text.replace(':', facts.games.some(x => x.text.length > 3) ? ':' : ' : '), W / 2, cy + 3, 58, { color: g.live ? WHITE : NAVY, width: mid - 20 });
  });
  finish(ctx, lang, sample, SHOTS[`${games[0].home}-hero`] && back ? `${t('photoBy', lang)}: ${SHOTS[`${games[0].home}-hero`][0]}` : '');
}

async function drawTable(ctx, state, own, mine, lang, sample) {
  const rows = standings(state.clubs, state.matches, state.events), look = theme(mine ?? rows[0]?.clubId), logos = await Promise.all(rows.map(r => emblem(r.clubId)));
  base(ctx, look.deep); shade(ctx, 0, 700, look.main, `${look.main}00`);
  write(ctx, t(own ? 'myTable' : 'tableNow', lang), W / 2, 222, 72);
  const step = Math.min(84, 1370 / rows.length);
  rows.forEach((r, i) => {
    const y = 330 + i * step, first = r.clubId === mine || (!mine && !i);
    box(ctx, 60, y, W - 120, step - 6, 8, first ? WHITE : i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.1)');
    const color = first ? NAVY : WHITE, mid = y + (step - 6) / 2 + 2;
    write(ctx, String(i + 1), 118, mid, 34, { color, width: 60 }); contain(ctx, logos[i], 200, mid - 2, step - 22);
    write(ctx, state.clubs.find(c => c.id === r.clubId)?.name[lang] ?? '', 260, mid, 36, { color, align: 'left', width: 480 });
    write(ctx, String(r.played), 830, mid, 30, { color, font: TEXT, weight: 500 }); write(ctx, String(r.points), 950, mid, 40, { color });
  });
  finish(ctx, lang, sample);
}

// kind: match, lineup, player, round, table. Возвращает PNG.
// Свой состав болельщика: места уже расставлены, кружок в цвет клуба игрока.
async function drawEleven(ctx, state, { formation, slots }, lang) {
  const men = slots.map(id => state.players.find(p => p.id === id));
  if (!men.every(Boolean)) throw new Error('eleven');
  const faces = new Map(await Promise.all(men.map(async p => [p.id, await picture(chest(p.id))]))), logos = new Map(await Promise.all([...new Set(men.map(p => p.clubId))].map(async id => [id, await emblem(id)])));
  base(ctx, '#0a3d2b'); shade(ctx, 0, 700, '#e5b325cc', '#e5b32500');
  write(ctx, t('eMine', lang), W / 2, 210, 104, { width: W - 120 });
  write(ctx, formation, W / 2, 312, 50, { font: TEXT, weight: 500 });
  Object.assign(ctx, { strokeStyle: 'rgba(255,255,255,.26)', lineWidth: 4 });
  ctx.strokeRect(60, 400, W - 120, 1230); ctx.strokeRect(290, 1420, 500, 210); ctx.beginPath(); ctx.arc(W / 2, 400, 150, 0, Math.PI); ctx.stroke();
  const sizes = [1, ...formation.split('-').map(Number)], step = 1100 / sizes.length;
  let at = 0;
  sizes.forEach((n, r) => { for (let i = 0; i < n; i++) {
    const p = men[at++], x = 60 + (W - 120) * (i + .5) / n, y = 1530 - r * step - 40, size = n > 4 ? 142 : 164, img = faces.get(p.id), logo = logos.get(p.clubId);
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); ctx.fillStyle = theme(p.clubId).main; ctx.fill(); ctx.clip();
    if (img) ctx.drawImage(img, x - size / 2, y - size / 2, size, size); else write(ctx, last(p.name)[0], x, y, 70);
    ctx.restore(); ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); ctx.strokeStyle = WHITE; ctx.lineWidth = 5; ctx.stroke();
    if (logo) { ctx.beginPath(); ctx.arc(x + size * .4, y - size * .34, 35, 0, Math.PI * 2); ctx.fillStyle = WHITE; ctx.fill(); contain(ctx, logo, x + size * .4, y - size * .34, 50); }
    const label = last(p.name), wide = (W - 120) / n - 12;
    fitSize(ctx, label, 31, wide - 20); const w = ctx.measureText(label).width + 22;
    box(ctx, x - w / 2, y + size / 2 - 8, w, 48, 8, WHITE); write(ctx, label, x, y + size / 2 + 17, 31, { color: NAVY, width: wide - 20 });
  } });
  finish(ctx, lang, false, t('photoSource', lang));
}

export async function makeStory(kind, state, { team, match, clubId, player, round, stats, own, mine, lang, sample }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = canvas.getContext('2d');
  await Promise.all([`700 40px ${DISPLAY}`, `500 40px ${TEXT}`].map(f => document.fonts.load(f, 'АқҚ1'))).catch(() => {});
  if (kind === 'match') await drawMatch(ctx, state, match, lang, sample);
  else if (kind === 'lineup') await drawLineup(ctx, state, match, clubId, lang, sample);
  else if (kind === 'player') await drawPlayer(ctx, state, player, stats, lang, sample);
  else if (kind === 'eleven') await drawEleven(ctx, state, team, lang);
  else if (kind === 'round') await drawRound(ctx, state, round, lang, sample);
  else await drawTable(ctx, state, own, mine, lang, sample);
  return new Promise((done, fail) => canvas.toBlob(b => b ? done(b) : fail(new Error('canvas')), 'image/png'));
}

// Цифры для карточки игрока: текущий сезон, а пока он не сыграл, итоги 2026 года.
export function playerNumbers(id, s, last26, lang) {
  if (s.played) return [[s.played, t('matches', lang)], [s.goals, t('goals', lang)], [s.assists, t('assists', lang)]];
  if (!last26) return [];
  const mark = season(id);
  return [[last26.games, `${t('matches', lang)} 2026`], [last26.goals, t('goals', lang)], ...(mark ? [[mark.toFixed(1), 'Sofascore']] : [])];
}
