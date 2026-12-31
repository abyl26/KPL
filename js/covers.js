// Обложки новостей: снимок из источника, а без него портрет игрока или стадион на цветах клуба.
import { photo, bust } from './photos.js';
import { HISTORY, PLACES } from './history.js';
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

// Есть ли у новости картинка: снимок, портрет или стадион. Крупный снимок годится наверх страницы.
const LARGE = new Set(['astana', 'krasniqi', 'marochkin', 'twente']);
export const largeShot = story => LARGE.has(NEWS_PHOTOS[story.id]?.[0]);
export function pictured(story, state) {
  if (NEWS_PHOTOS[story.id]) return true;
  const { player, club } = newsSubject(story, state);
  return Boolean(player && bust(player.id) || club && HISTORY[club.id]?.ground);
}

export function cover(story, state) {
  const shot = NEWS_PHOTOS[story.id];
  if (shot) return `<span class="cover shot" aria-hidden="true"><img class="view" src="img/news/${shot[0]}.webp" alt="" loading="lazy" style="object-position:${shot[3]}"></span>`;
  const { player, club } = newsSubject(story, state);
  const face = player && bust(player.id);
  const ground = !face && club && HISTORY[club.id]?.ground;
  const art = face ? `<img class="cut" src="${face}" alt="">` : ground ? `<img class="view" src="img/${PLACES[ground] ? 'places' : 'shots'}/${ground}.webp" alt="" loading="lazy">` : '';
  return `<span class="cover p-${club ? THEMES[club.id]?.pattern ?? 'plain' : 'nation'}" style="${h(club ? themeStyle(club.id) : '')}" aria-hidden="true">`
    + `${art}${club ? crest(club, face || ground ? 'lg' : 'xl solo') : ''}</span>`;
}
