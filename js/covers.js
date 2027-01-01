// Обложки новостей: снимок источника, а без него эмблема на цветах клуба.
import { photo } from './photos.js';
import { THEMES, themeStyle } from './themes.js';
import { NEWS_PHOTOS } from './newsphotos.js';
import { crest, escapeHtml as h } from './views.js';

const plain = s => String(s ?? '').toLowerCase().replaceAll('ё', 'е');
// Основа слова: «Адилетом» и «Адилет», «Астаной» и «Астана» совпадут.
const stem = word => { const w = plain(word); return w.length > 4 ? w.slice(0, -1) : w; };

export function newsSubject(story, state) {
  const title = plain(story.title), text = `${title} ${plain(story.body)}`;
  const words = text.split(/[^\p{L}-]+/u);
  const has = name => name.split(' ').every(part => words.some(w => w.startsWith(stem(part))));
  // Нужны и имя, и фамилия: однофамильца на обложку не ставим.
  const players = state.players.filter(p => p.name.includes(' ') && has(p.name));
  const player = players.find(p => photo(p.id)) ?? players[0] ?? null;
  // Клуб ищем в кавычках: «Астана» это команда, а Астана без кавычек может быть городом.
  const named = source => state.clubs.map(c => [c, Math.min(...[c.name.ru, c.name.kz].map(n => source.indexOf(`«${stem(n)}`)).map(i => i < 0 ? Infinity : i))])
    .filter(([, i]) => i < Infinity).sort((a, b) => a[1] - b[1])[0]?.[0];
  const club = named(title) ?? named(text) ?? state.clubs.find(c => c.id === player?.clubId) ?? null;
  return { player, club };
}

// Все клубы, о которых идёт речь: и прежний, и новый.
export function newsClubs(story, state) {
  const text = `${plain(story.title)} ${plain(story.body)}`, own = newsSubject(story, state).club?.id;
  return state.clubs.filter(c => c.id === own || [c.name.ru, c.name.kz].some(n => text.includes(`«${stem(n)}`))).map(c => c.id);
}

// Фото только от источника: прямая ссылка из ленты или сохранённый снимок. Чужой портрет к новости не ставим.
const remote = story => { try { const u = new URL(story.image); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };
// Крупный снимок годится наверх страницы: у этих источников фото от 750 точек.
const LARGE = new Set(['astana', 'krasniqi', 'marochkin', 'twente']), WIDE = /^https:\/\/(kpl\.kz|kffleague\.kz|fctobol\.kz)\//;
export const largeShot = story => LARGE.has(NEWS_PHOTOS[story.id]?.[0]) || WIDE.test(remote(story) ?? '');
export const pictured = story => Boolean(remote(story) || NEWS_PHOTOS[story.id]);

export function cover(story, state) {
  const shot = NEWS_PHOTOS[story.id], link = remote(story);
  if (shot && !link) return `<span class="cover shot" aria-hidden="true"><img class="view" src="img/news/${shot[0]}.webp" alt="" loading="lazy" style="object-position:${shot[3]}"></span>`;
  const { club } = newsSubject(story, state);
  return `<span class="cover p-${club ? THEMES[club.id]?.pattern ?? 'plain' : 'nation'}" style="${h(club ? themeStyle(club.id) : '')}" aria-hidden="true">${club ? crest(club, 'xl solo') : ''}`
    + `${link ? `<img class="view far" src="${h(link)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</span>`;
}
