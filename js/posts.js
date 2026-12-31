// Готовые посты для Instagram: картинка 1080×1350 или 1080×1920 и подпись на двух языках.
// Только настоящие данные: сезон 2026, календарь 2027, трансферы. Выдуманные матчи сюда не попадают.
import { THEMES } from './themes.js';
import { SHOTS } from './shots.js';
import { ART } from './clubart.js';
import { HISTORY } from './history.js';
import { SCORERS_2026, ASSISTS_2026, TABLE_2026 } from './info.js';
import { PLAYERS } from './squads.js';
import { SOFA } from './sofa.js';
import { bust, chest } from './photos.js';
import { bestEleven, season } from './rating.js';
import { seasonRoad } from './map.js';
import { formatKickoff } from './time.js';
import { escapeHtml as h } from './views.js';
import { t } from './i18n.js';
import { write, contain, cover, box, picture, emblem, place, theme } from './story.js';

const W = 1080, WHITE = '#f4f7f9', NAVY = '#0a1420', GOLD = '#fec50c', RED = '#ff4655';
const TEXT = { font: "'Golos Text', sans-serif", weight: 500 };
const say = (ru, kz) => ({ ru, kz });
const last = name => name.split(' ').at(-1);
const nameOf = (state, id, lang) => state.clubs.find(c => c.id === id)?.name[lang] ?? '';
const day = value => Math.floor((new Date(value).getTime() + 5 * 3600000) / 86400000);
const spaced = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

export function daysWord(n, lang) {
  if (lang === 'kz') return 'күн';
  const tail = n % 100;
  return tail > 10 && tail < 20 ? 'дней' : n % 10 === 1 ? 'день' : n % 10 >= 2 && n % 10 <= 4 ? 'дня' : 'дней';
}

// Имена в таблице бомбардиров и в базе иногда пишутся чуть по-разному, поэтому ищем по фамилии и клубу.
export function topFive(state, kind) {
  return (kind === 'goals' ? SCORERS_2026 : ASSISTS_2026).slice(0, 5).map(([name, clubId, value]) => {
    const p = state.players.find(x => x.id.startsWith(`p26-${clubId}-`) && last(x.name) === last(name));
    return { id: p?.id ?? null, name, clubId, value };
  });
}

export function quizFacts(id, lang, now = new Date()) {
  const s = SOFA[id], two = say(['возраст', 'матчи 2026', 'голы', 'позиция'], ['жасы', '2026 ойындары', 'голдары', 'позициясы'])[lang];
  return [[t(`pos${PLAYERS[id][0]}`, lang), two[3]], [String(now.getFullYear() - s[1]), two[0]], [String(s[6]), two[1]], [String(s[8]), two[2]]];
}

export const barWidth = (km, most, room) => room * km / most;
export const roadTop = state => state.clubs.map(c => ({ id: c.id, km: seasonRoad(state.matches, c.id).total })).filter(r => r.km).sort((a, b) => b.km - a.km);

// Что можно выложить сейчас. Порядок примерно такой, в каком стоит выкладывать.
export function postList(state, now) {
  const list = [], first = state.matches.filter(m => m.status === 'scheduled').sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))[0];
  const tags = { ru: '\n\n#КПЛ #футболКазахстан #казфутбол', kz: '\n\n#ҚПЛ #қазақфутболы #футбол' };
  const add = (kind, id, title, ru, kz) => list.push({ kind, id, title, caption: { ru: ru + tags.ru, kz: kz + tags.kz } });
  const left = first ? day(first.kickoff) - day(now) : -1;
  if (left > 0) add('start', '', say('Отсчёт до старта', 'Маусымға дейін'), `До старта КПЛ осталось ${left} ${daysWord(left, 'ru')}. За кого болеешь? Напиши клуб в комментариях.`, `ҚПЛ басталуына ${left} күн қалды. Қай клубқа жанкүйерсің? Пікірге жаз.`);
  const goals = topFive(state, 'goals'), helps = topFive(state, 'assists');
  add('goals', '', say('Бомбардиры 2026', '2026 сұрмергендері'), `Лучшие бомбардиры КПЛ 2026. Первый ${goals[0].name}: ${goals[0].value} голов. Кто станет лучшим в 2027?`, `ҚПЛ 2026 үздік сұрмергендері. Бірінші ${goals[0].name}: ${goals[0].value} гол. 2027 жылы кім озады?`);
  const eleven = bestEleven(state.players);
  if (eleven.length === 11) add('eleven', '', say('Сборная сезона', 'Маусым құрамасы'), 'Сборная КПЛ 2026 по оценкам Sofascore. Кого здесь не хватает? Отправь другу, с которым будешь спорить.', 'Sofascore бағалары бойынша ҚПЛ 2026 құрамасы. Мұнда кім жетіспейді? Таласатын досыңа жібер.');
  const known = goals.filter(g => g.id && bust(g.id));
  if (known.length > 1) add('duel', `${known[0].id},${known[1].id}`, say('Кто сильнее?', 'Кім мықты?'), `${known[0].name} или ${known[1].name}? Выбери одного и напиши почему.`, `${known[0].name} ме, әлде ${known[1].name} ме? Біреуін таңдап, себебін жаз.`);
  // Загадываем известного игрока с фото; каждый день другой.
  const riddles = Object.keys(SOFA).filter(id => SOFA[id][6] >= 20 && season(id) >= 7.1 && PLAYERS[id] && bust(id) && state.players.some(p => p.id === id)).sort();
  if (riddles.length) {
    const id = riddles[(day(now) * 7) % riddles.length], who = state.players.find(p => p.id === id).name;
    add('quiz', id, say('Угадай игрока', 'Ойыншыны тап'), 'Угадаешь игрока КПЛ по силуэту? Пиши фамилию в комментариях, ответ в сторис вечером.', 'ҚПЛ ойыншысын көлеңкесінен таныисың ба? Тегін пікірге жаз, жауабы кешке сториста.');
    add('answer', id, say('Ответ на загадку', 'Жұмбақ жауабы'), `Это ${who}. Кто угадал с первого раза?`, `Бұл ${who}. Кім бірінші реттен тапты? Пікірге жаз.`);
  }
  const road = roadTop(state);
  if (road.length > 4) add('road', '', say('Самая длинная дорога', 'Ең ұзақ жол'), `${nameOf(state, road[0].id, 'ru')} проедет за сезон ${spaced(road[0].km)} км, если считать по прямой туда и обратно. А ты ездишь на выезды?`, `${nameOf(state, road[0].id, 'kz')} маусымда ${spaced(road[0].km)} км жол жүреді (түзу сызықпен, барып-қайту). Сен сырт ойындарға барасың ба?`);
  add('assists', '', say('Ассистенты 2026', '2026 ассистенттері'), `Лучшие ассистенты КПЛ 2026. Первый ${helps[0].name}: ${helps[0].value} передач.`, `ҚПЛ 2026 үздік ассистенттері. Бірінші ${helps[0].name}: ${helps[0].value} пас.`);
  const move = [...state.transfers].sort((a, b) => b.date.localeCompare(a.date)).find(x => moveOf(state, x));
  if (move) add('move', move.id, say('Трансфер', 'Трансфер'), `${move.playerName}: ${move.from} → ${move.to}. Усиление или нет?`, `${move.playerName}: ${move.from} → ${move.to}. Клуб күшейді ме, қалай ойлайсың?`);
  if (left > 0) add('round', String(first.round), say('Матчи тура', 'Тур ойындары'), `Все матчи ${first.round}-го тура КПЛ. Какой смотришь первым?`, `ҚПЛ ${first.round}-турының барлық ойыны. Алдымен қайсысын көресің?`);
  for (const c of [...state.clubs].sort((a, b) => place26(a.id) - place26(b.id))) add('club', c.id, c.name, `${c.name.ru}: коротко о клубе. Твоя команда? Отметь друга, с которым ходишь на матчи.`, `${c.name.kz}: клуб туралы қысқаша. Сенің командаң ба? Ойынға бірге баратын досыңды белгіле.`);
  return list;
}

const place26 = id => { const i = TABLE_2026.findIndex(r => r[0] === id); return i < 0 ? 99 : i + 1; };
const moveOf = (state, x) => {
  const to = state.clubs.find(c => c.name.ru === x.to), from = state.clubs.find(c => c.name.ru === x.from), p = to && from && state.players.find(q => q.name === x.playerName && bust(q.id));
  return p ? { p, to, from } : null;
};

export function postsView(state, lang, now) {
  const words = say(['Посты для Instagram', 'Выбери картинку, сохрани её и скопируй подпись. Данные настоящие: сезон 2026 и календарь 2027.', 'Пост', 'Сторис', 'Скопировать подпись', 'Клубы'], ['Instagram жазбалары', 'Суретті таңда, сақта, жазбасын көшір. Деректер шынайы: 2026 маусымы мен 2027 күнтізбесі.', 'Жазба', 'Сторис', 'Жазбаны көшіру', 'Клубтар'])[lang];
  const card = p => `<li><h3>${h(p.title[lang])}</h3><p>${h(p.caption[lang]).replace(/\n+/g, '<br>')}</p><div>`
    + ['post', 'tall'].map((size, i) => `<button type="button" class="go" data-post="${p.kind}" data-id="${h(p.id)}" data-size="${size}">${words[2 + i]}</button>`).join('')
    + `<button type="button" data-copy="${h(p.caption[lang])}">${words[4]}</button></div></li>`;
  const list = postList(state, now), clubs = list.filter(p => p.kind === 'club');
  return `<h1 class="page-title">${words[0]}</h1><p class="posts-lead">${words[1]}</p><ul class="posts">${list.filter(p => p.kind !== 'club').map(card).join('')}</ul><h2>${words[5]}</h2><ul class="posts">${clubs.map(card).join('')}</ul>`;
}

/* Рисование. Содержимое живёт в поле между top и foot: у сторис сверху и снизу место занимают кнопки Instagram. */
function frame(ctx, H, lang, credit) {
  const tall = H > 1500, top = tall ? 230 : 64, foot = tall ? H - 330 : H - 56;
  box(ctx, 64, top, 112, 58, 10, RED); write(ctx, lang === 'kz' ? 'ҚПЛ' : 'КПЛ', 120, top + 31, 34, { width: 100 }); write(ctx, 'Live', 192, top + 31, 36, { align: 'left' });
  write(ctx, 'abyl26.github.io/KPL', W - 64, top + 31, 27, { ...TEXT, align: 'right', color: 'rgba(255,255,255,.85)' });
  if (credit) write(ctx, credit, 64, foot, 20, { ...TEXT, align: 'left', color: 'rgba(255,255,255,.62)', width: W - 128 });
  return { top: top + 92, foot: foot - 34 };
}
const veil = (ctx, H, stops) => { const g = ctx.createLinearGradient(0, 0, 0, H); stops.forEach(([at, c]) => g.addColorStop(at, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
const fill = (ctx, H, c) => { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); };
const shotBy = (id, lang) => SHOTS[`${id}-hero`] ? `${t('photoBy', lang)}: ${SHOTS[`${id}-hero`][0]}` : '';
const FACES = say('Фото игроков: kffleague.kz, сайты клубов', 'Ойыншылар суреті: kffleague.kz, клуб сайттары');
// Портрет стоит на нижней линии, ничего не вытягивается.
// Края растворяются: на исходных фото рукава обрезаны ровной линией.
function stand(ctx, img, x, floor, width) {
  if (!img) return;
  const tall = width * img.height / img.width, soft = Object.assign(document.createElement('canvas'), { width: Math.round(width), height: Math.round(tall) }), s = soft.getContext('2d');
  s.drawImage(img, 0, 0, width, tall); s.globalCompositeOperation = 'destination-in';
  const g = s.createLinearGradient(0, 0, width, 0); [[0, 0], [.13, 1], [.87, 1], [1, 0]].forEach(([at, a]) => g.addColorStop(at, `rgba(0,0,0,${a})`)); s.fillStyle = g; s.fillRect(0, 0, width, tall);
  ctx.drawImage(soft, x - width / 2, floor - tall);
}
function clip(ctx, x, y, w, tall, r, draw) { ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, tall, r); ctx.clip(); draw(); ctx.restore(); }
function badge(ctx, img, x, y, size) { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); ctx.fill(); contain(ctx, img, x, y, size * .72); }
function face(ctx, img, x, y, size, color) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); ctx.clip();
  if (img) ctx.drawImage(img, x - size / 2, y - size / 2, size, size); ctx.restore();
}

const DRAW = {
  async start(ctx, H, state, _, lang, now) {
    const first = state.matches.filter(m => m.status === 'scheduled').sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))[0], n = day(first.kickoff) - day(now);
    const [back, ...logos] = await Promise.all([place('kairat'), ...state.clubs.map(c => emblem(c.id))]);
    fill(ctx, H, NAVY); if (back) cover(ctx, back, 0, 0, W, H * .74); veil(ctx, H, [[0, `${NAVY}b0`], [.3, `${NAVY}40`], [.72, NAVY], [1, NAVY]]);
    const { foot } = frame(ctx, H, lang, shotBy('kairat', lang)), y = foot - 300;
    write(ctx, String(n), 52, y - 400, 480, { align: 'left', width: 760, color: GOLD });
    write(ctx, `${daysWord(n, lang)} ${say('до старта', 'қалды')[lang]}`, 64, y - 146, 96, { align: 'left' });
    write(ctx, `${say('КПЛ 2027 начнётся', 'ҚПЛ 2027 басталады:')[lang]} ${formatKickoff(first.kickoff, lang).date}`, 66, y - 62, 42, { ...TEXT, align: 'left' });
    box(ctx, 64, y, W - 128, 270, 24, WHITE);
    logos.forEach((img, i) => contain(ctx, img, 64 + (W - 128) * (i % 8 + .5) / 8, y + 72 + Math.floor(i / 8) * 126, 92));
  },
  goals: (...a) => board('goals', ...a), assists: (...a) => board('assists', ...a),
  async eleven(ctx, H, state, _, lang) {
    const list = bestEleven(state.players), [faces, logos] = await Promise.all([Promise.all(list.map(p => picture(chest(p.id)))), Promise.all(list.map(p => emblem(p.id.split('-')[1])))]);
    fill(ctx, H, '#0d5a3c'); veil(ctx, H, [[0, NAVY], [.2, `${NAVY}66`], [.6, `${NAVY}00`], [1, `${NAVY}cc`]]);
    const { top, foot } = frame(ctx, H, lang, `${FACES[lang]}. ${t('sofaData', lang)} Sofascore`);
    write(ctx, say('Сборная сезона 2026', '2026 маусым құрамасы')[lang], 64, top + 36, 74, { align: 'left', width: W - 128 });
    const y0 = top + 110, tall = foot - y0;
    Object.assign(ctx, { strokeStyle: 'rgba(255,255,255,.28)', lineWidth: 4 }); ctx.strokeRect(64, y0, W - 128, tall); ctx.strokeRect(300, foot - 150, 480, 150); ctx.beginPath(); ctx.arc(W / 2, y0, 130, 0, Math.PI); ctx.stroke();
    let i = 0; const rows = [1, 4, 3, 3].map(n => Array.from({ length: n }, () => i++)), step = tall / 4;
    rows.forEach((row, r) => row.forEach((k, j) => {
      const p = list[k], club = p.id.split('-')[1], x = 64 + (W - 128) * (j + .5) / row.length, y = foot - step * (r + .5) - 26, size = Math.min(150, step - 86);
      face(ctx, faces[k], x, y, size, theme(club).main); ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); Object.assign(ctx, { strokeStyle: WHITE, lineWidth: 5 }); ctx.stroke();
      badge(ctx, logos[k], x - size / 2 + 6, y - size / 2 + 26, 54);
      box(ctx, x + size / 2 - 34, y - size / 2, 72, 42, 9, GOLD); write(ctx, season(p.id).toFixed(1), x + size / 2 + 2, y - size / 2 + 22, 29, { color: NAVY, width: 66 });
      box(ctx, x - 108, y + size / 2 - 6, 216, 46, 9, WHITE); write(ctx, last(p.name), x, y + size / 2 + 18, 30, { color: NAVY, width: 196 });
    }));
  },
  async duel(ctx, H, state, id, lang) {
    const pair = id.split(',').map(x => state.players.find(p => p.id === x)), clubs = pair.map(p => p.id.split('-')[1]);
    const [imgs, logos] = await Promise.all([Promise.all(pair.map(p => picture(bust(p.id)))), Promise.all(clubs.map(emblem))]);
    fill(ctx, H, NAVY);
    clubs.forEach((c, i) => { const g = ctx.createLinearGradient(0, 0, 0, H * .7); g.addColorStop(0, theme(c).main); g.addColorStop(1, theme(c).deep); ctx.fillStyle = g; ctx.fillRect(i * W / 2, 0, W / 2, H * .7); });
    const { top, foot } = frame(ctx, H, lang, `${FACES[lang]}. ${t('sofaData', lang)} Sofascore`), rows = foot - 400, floor = rows - 96;
    write(ctx, say('Кто сильнее?', 'Кім мықты?')[lang], W / 2, top + 44, 104);
    pair.forEach((_, i) => { clip(ctx, i * W / 2, 0, W / 2, floor, 0, () => stand(ctx, imgs[i], W / 4 + i * W / 2, floor, Math.min(620, (floor - top - 116) * .98))); badge(ctx, logos[i], i ? W - 92 : 92, floor - 84, 120); });
    fill2(ctx, 0, floor, W, 96, WHITE); pair.forEach((p, i) => write(ctx, last(p.name), W / 4 + i * W / 2, floor + 50, 58, { color: NAVY, width: W / 2 - 60 }));
    fill2(ctx, 0, rows, W, H - rows, NAVY);
    [[6, t('matches', lang)], [8, t('goals', lang)], [9, t('assists', lang)], [5, 'Sofascore']].forEach(([k, label], r) => {
      const y = rows + 56 + r * 92, v = pair.map(p => SOFA[p.id]?.[k] ?? 0);
      v.forEach((n, i) => { const win = n > v[1 - i], x = i ? W - 190 : 190; if (win) box(ctx, x - 90, y - 38, 180, 76, 14, GOLD); write(ctx, k === 5 ? n.toFixed(2) : String(n), x, y + 3, 56, { color: win ? NAVY : WHITE, width: 170 }); });
      write(ctx, label, W / 2, y + 2, 34, { ...TEXT, width: 400 });
    });
    frame(ctx, H, lang, `${FACES[lang]}. ${t('sofaData', lang)} Sofascore`);
  },
  quiz: (...a) => riddle(false, ...a), answer: (...a) => riddle(true, ...a),
  async road(ctx, H, state, _, lang) {
    const list = roadTop(state), most = list[0].km, show = [...list.slice(0, 5), list.at(-1)], logos = await Promise.all(show.map(r => emblem(r.id)));
    fill(ctx, H, '#12324a'); veil(ctx, H, [[0, `${NAVY}00`], [1, NAVY]]);
    const { top, foot } = frame(ctx, H, lang, say('По прямой между городами, все выезды туда и обратно. Календарь 2027.', 'Қалалар арасы түзу сызықпен, барлық сапар барып-қайту. 2027 күнтізбесі.')[lang]);
    write(ctx, say('Кто проедет', 'Маусымда кім')[lang], 64, top + 46, 92, { align: 'left' }); write(ctx, say('больше всех?', 'көп жол жүреді?')[lang], 64, top + 146, 92, { align: 'left' });
    const y0 = top + 236, step = (foot - y0) / 6;
    show.forEach((r, i) => { const y = y0 + i * step, tall = step - 18, low = i === 5, long = barWidth(r.km, most, W - 128);
      const g = ctx.createLinearGradient(64, 0, 64 + long, 0); g.addColorStop(0, theme(r.id).deep); g.addColorStop(1, theme(r.id).main); box(ctx, 64, y, long, tall, 16, g);
      badge(ctx, logos[i], 64 + tall / 2 + 8, y + tall / 2, Math.min(100, tall - 16));
      write(ctx, `${low ? `${list.length}. ` : `${i + 1}. `}${nameOf(state, r.id, lang)}`, 210, y + tall / 2 - 22, 40, { align: 'left', width: long - 190 }); write(ctx, `${spaced(r.km)} км`, 210, y + tall / 2 + 26, 36, { ...TEXT, align: 'left', weight: 600, width: long - 190 }); });
  },
  async move(ctx, H, state, id, lang) {
    const { p, to, from } = moveOf(state, state.transfers.find(x => x.id === id)), look = theme(to.id);
    const [img, a, b, back] = await Promise.all([picture(bust(p.id)), emblem(from.id), emblem(to.id), place(to.id)]);
    fill(ctx, H, look.deep); if (back) { ctx.globalAlpha = .5; cover(ctx, back, 0, 0, W, H); ctx.globalAlpha = 1; } veil(ctx, H, [[0, `${look.main}cc`], [.7, `${look.deep}e6`], [1, look.deep]]);
    const { top, foot } = frame(ctx, H, lang, `${FACES[lang]}${back ? `. ${shotBy(to.id, lang)}` : ''}`), floor = foot - 270;
    stand(ctx, img, W / 2, floor, Math.min(860, (floor - top) * .98));
    fill2(ctx, 0, floor, W, 140, WHITE); write(ctx, p.name, W / 2, floor + 72, 82, { color: NAVY, width: W - 128 });
    badge(ctx, a, 150, foot - 62, 112); badge(ctx, b, W - 150, foot - 62, 112);
    Object.assign(ctx, { strokeStyle: WHITE, lineWidth: 7, lineCap: 'round' }); ctx.beginPath(); ctx.moveTo(480, foot - 62); ctx.lineTo(600, foot - 62); ctx.moveTo(572, foot - 88); ctx.lineTo(600, foot - 62); ctx.lineTo(572, foot - 36); ctx.stroke();
    write(ctx, from.name[lang], 226, foot - 60, 44, { align: 'left', width: 236 }); write(ctx, to.name[lang], W - 226, foot - 60, 44, { align: 'right', width: 236 });
  },
  async round(ctx, H, state, id, lang) {
    const games = state.matches.filter(m => m.round === Number(id)).slice(0, 8), logos = await Promise.all(games.map(g => Promise.all([emblem(g.homeId), emblem(g.awayId)]))), back = await place('aktobe');
    fill(ctx, H, NAVY); if (back) cover(ctx, back, 0, 0, W, 620); veil(ctx, H, [[0, `${NAVY}99`], [620 / H, NAVY], [1, NAVY]]);
    const { top, foot } = frame(ctx, H, lang, shotBy('aktobe', lang));
    write(ctx, `${t('round', lang)} ${id}`, 64, top + 56, 130, { align: 'left' }); write(ctx, `${say('начинается', 'басталады:')[lang]} ${formatKickoff(games[0].kickoff, lang).date}`, 66, top + 156, 42, { ...TEXT, align: 'left' });
    const y0 = top + 214, step = (foot - y0) / games.length, half = (W - 128) / 2;
    games.forEach((g, i) => { const y = y0 + i * step, tall = step - 12, mid = y + tall / 2;
      clip(ctx, 64, y, W - 128, tall, 14, () => [g.homeId, g.awayId].forEach((c, n) => { const x = 64 + n * half, k = ctx.createLinearGradient(n ? x + half : x, 0, n ? x : x + half, 0); k.addColorStop(0, theme(c).main); k.addColorStop(1, theme(c).deep); ctx.fillStyle = k; ctx.fillRect(x, y, half, tall); }));
      [g.homeId, g.awayId].forEach((c, n) => { badge(ctx, logos[i][n], n ? W - 122 : 122, mid, Math.min(88, tall - 14)); ctx.save(); Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.6)', shadowBlur: 10 }); write(ctx, nameOf(state, c, lang), n ? W - 182 : 182, mid + 2, 42, { align: n ? 'right' : 'left', width: half - 170 }); ctx.restore(); });
      fill2(ctx, W / 2 - 14, mid - 4, 28, 8, WHITE); });
  },
  async club(ctx, H, state, id, lang) {
    const look = theme(id), row = TABLE_2026.find(r => r[0] === id), own = HISTORY[id] ?? { titles: [], cups: [] }, year = THEMES[id]?.founded;
    const [back, logo] = await Promise.all([place(id), emblem(id)]);
    fill(ctx, H, look.deep); if (back) cover(ctx, back, 0, 0, W, H * .68); veil(ctx, H, [[0, `${look.deep}99`], [.25, `${look.deep}22`], [.66, look.deep], [1, look.deep]]);
    const { foot } = frame(ctx, H, lang, shotBy(id, lang)), y = foot - 210;
    badge(ctx, logo, 174, y - 330, 220); write(ctx, nameOf(state, id, lang), 64, y - 142, 132, { align: 'left', width: W - 128 });
    if (ART[id]) write(ctx, ART[id].motto[lang], 66, y - 46, 40, { ...TEXT, align: 'left', width: W - 132 });
    const facts = [year && [year, say('год основания', 'құрылған жылы')[lang]], row ? [place26(id), say('место в 2026', '2026 жылғы орны')[lang]] : [say('снова', 'қайта')[lang], say('в КПЛ 2027', 'ҚПЛ 2027-де')[lang]], own.titles.length && [own.titles.length, say('чемпионства', 'чемпион атағы')[lang]], own.cups.length && [own.cups.length, say('кубки страны', 'ел кубогы')[lang]]].filter(Boolean);
    box(ctx, 64, y, W - 128, 190, 22, WHITE);
    facts.forEach(([n, label], i) => { const w = (W - 128) / facts.length, x = 64 + w * (i + .5); write(ctx, String(n), x, y + 78, 84, { color: NAVY, width: w - 30 }); write(ctx, label, x, y + 146, 28, { ...TEXT, color: NAVY, width: w - 22 }); });
  },
};
function fill2(ctx, x, y, w, tall, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, tall); }

// Пятёрка лучших: первый крупно, остальные строками. step открывает места снизу вверх (для ролика).
async function board(kind, ctx, H, state, _, lang, now, step = 5) {
  const five = topFive(state, kind), lead = five[0], look = theme(lead.clubId);
  const [img, back, logos, faces] = await Promise.all([picture(lead.id && bust(lead.id)), place(lead.clubId), Promise.all(five.map(p => emblem(p.clubId))), Promise.all(five.map(p => picture(p.id && chest(p.id))))]);
  fill(ctx, H, look.deep); veil(ctx, H, [[0, look.main], [.62, look.deep], [1, NAVY]]);
  const { top, foot } = frame(ctx, H, lang, FACES[lang]), room = 4 * 112, floor = foot - room - 20;
  const open = step >= 5;
  if (open) { ctx.globalAlpha = .18; write(ctx, String(lead.value), W - 60, top + (floor - top) * .5, 620, { align: 'right', width: 760 }); ctx.globalAlpha = 1; stand(ctx, img, W - 290, floor, Math.min(700, (floor - top) * .82)); if (!img) badge(ctx, logos[0], W - 300, floor - 260, 340); }
  write(ctx, say('Лучшие', 'Үздік')[lang], 64, top + 50, 92, { align: 'left' });
  write(ctx, kind === 'goals' ? say('бомбардиры', 'сұрмергендер')[lang] : say('ассистенты', 'ассистенттер')[lang], 64, top + 148, 92, { align: 'left', width: 620 });
  write(ctx, say('КПЛ 2026', 'ҚПЛ 2026')[lang], 66, top + 228, 42, { ...TEXT, align: 'left' });
  if (open) {
    if (img) badge(ctx, logos[0], 126, floor - 250, 124); write(ctx, String(lead.value), 64, floor - 118, 150, { align: 'left', color: GOLD, width: 250 });
    write(ctx, kind === 'goals' ? say('голов', 'гол')[lang] : say('передач', 'пас')[lang], 64 + ctx.measureText(String(lead.value)).width + 22, floor - 100, 40, { ...TEXT, align: 'left', width: 200 });
    fill2(ctx, 0, floor - 40, W, 92, WHITE); write(ctx, `1  ${lead.name}`, 64, floor + 8, 60, { align: 'left', color: NAVY, width: W - 128 });
  } else write(ctx, '?', W - 290, floor - 220, 460, { color: GOLD });
  five.slice(1).forEach((p, i) => { const y = floor + 66 + i * 100, shown = step >= 4 - i;
    box(ctx, 64, y, W - 128, 88, 14, 'rgba(255,255,255,.1)'); write(ctx, String(i + 2), 110, y + 46, 42, { width: 60 });
    if (!shown) return write(ctx, '?', 190, y + 46, 48, { color: GOLD });
    face(ctx, faces[i + 1], 190, y + 44, 76, theme(p.clubId).main); if (!faces[i + 1]) write(ctx, last(p.name)[0], 190, y + 46, 40); contain(ctx, logos[i + 1], 268, y + 44, 52);
    write(ctx, p.name, 318, y + 46, 42, { align: 'left', width: 540 }); write(ctx, String(p.value), W - 124, y + 46, 54, { color: GOLD, width: 100 }); });
}

// Загадка: чёрный силуэт и подсказки. step говорит, сколько подсказок уже открыто.
async function riddle(open, ctx, H, state, id, lang, now, step = 4) {
  const p = state.players.find(x => x.id === id), club = id.split('-')[1], look = open ? theme(club) : { main: '#2a5d86', deep: '#0b2136' }, [img, logo] = await Promise.all([picture(bust(id)), emblem(club)]);
  fill(ctx, H, look.deep); veil(ctx, H, [[0, look.main], [.75, look.deep], [1, NAVY]]);
  const { top, foot } = frame(ctx, H, lang, `${FACES[lang]}. ${t('sofaData', lang)} Sofascore`), floor = foot - 250, width = Math.min(820, (floor - top - 130) * .98);
  write(ctx, open ? say('Это он!', 'Міне, осы!')[lang] : say('Угадай игрока', 'Ойыншыны тап')[lang], W / 2, top + 54, 112);
  if (open || !img) stand(ctx, img, W / 2, floor, width);
  else {
    const dark = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), d = dark.getContext('2d');
    d.drawImage(img, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#050b12'; d.fillRect(0, 0, dark.width, dark.height);
    stand(ctx, dark, W / 2, floor, width); write(ctx, '?', W / 2, floor - width * .34, 300, { color: GOLD });
  }
  if (open) { badge(ctx, logo, 150, floor - 120, 160); fill2(ctx, 0, floor - 20, W, 130, WHITE); write(ctx, p.name, W / 2, floor + 48, 80, { color: NAVY, width: W - 128 }); }
  const facts = quizFacts(id, lang, now), y = foot - (open ? 124 : 210), tall = open ? 124 : 190;
  facts.forEach(([n, label], i) => { const w = (W - 128 - 36) / 4, x = 64 + i * (w + 12), on = open || i < step; box(ctx, x, y, w, tall, 16, on ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.06)');
    write(ctx, on ? n : '?', x + w / 2, y + tall * .4, open ? 48 : 66, { width: w - 24, color: on ? WHITE : GOLD }); if (on) write(ctx, label, x + w / 2, y + tall * .76, 26, { ...TEXT, width: w - 16 }); });
}

export async function makePost(kind, state, { id = '', size = 'post', lang = 'ru', now = new Date(), step } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: size === 'tall' ? 1920 : 1350 }), ctx = canvas.getContext('2d');
  await Promise.all(["700 40px Geologica", "500 40px 'Golos Text'"].map(f => document.fonts.load(f, 'АқҚ1'))).catch(() => {});
  await DRAW[kind](ctx, canvas.height, state, id, lang, now, step);
  return new Promise((done, fail) => canvas.toBlob(b => b ? done(b) : fail(new Error('canvas')), 'image/png'));
}
