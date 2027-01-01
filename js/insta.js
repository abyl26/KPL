// Посты из официальных Instagram: показываем вставку самого Instagram, ничего не копируя.
import { escapeHtml as h } from './views.js';
import { formatKickoff } from './time.js';
import { t } from './i18n.js';

const CLUBS = {
  fcaktobe_official: 'aktobe', 'f.c.altai': 'altai', 'fca.astana': 'astana', fc_atyrau: 'atyrau', fc_elimai: 'elimai', ertis_fk: 'irtysh',
  'f.c.kairat': 'kairat', caspiy_fc: 'kaspiy', fcqyzyljar: 'kyzylzhar', fcokzhetpes: 'okzhetpes', fc__ordabasy: 'ordabasy', shakhterfc: 'shakhter',
  fctobol: 'tobol', 'fc.turan': 'turan', fc_ulytau: 'ulytau', 'jenisfk.kz': 'zhenis',
};

export function postOf(link) {
  const m = /^https:\/\/(?:www\.)?instagram\.com\/(?:([\w.]{1,30})\/)?(?:p|reel)\/([\w-]{5,40})\/?(?:\?[^#]*)?$/.exec(String(link ?? ''));
  return m && { code: m[2], name: m[1] ?? '' };
}
export const clubOfPost = story => CLUBS[postOf(story.sourceUrl)?.name] ?? null;

// Instagram сам сообщает, какой высоты получился пост.
export function heightOf(data) {
  try {
    const { type, details } = JSON.parse(data), n = details?.height;
    return type === 'MEASURE' && typeof n === 'number' && n > 100 && n < 5000 ? Math.ceil(n) : null;
  } catch { return null; }
}

export function postView(story, lang) {
  const { code, name } = postOf(story.sourceUrl);
  const author = name ? `<a href="https://www.instagram.com/${h(name)}/" target="_blank" rel="noopener">@${h(name)}</a>` : `<a href="https://www.instagram.com/p/${h(code)}/" target="_blank" rel="noopener">${t('openPost', lang)}</a>`;
  return `<article class="gram"><h3>${h(story.title)}</h3>`
    + `<iframe src="https://www.instagram.com/p/${h(code)}/embed/captioned/" title="Instagram: ${h(story.title)}" loading="lazy" scrolling="no" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>`
    + `<footer><span>Instagram: ${author}</span><time>${h(formatKickoff(story.publishedAt, lang).date)}</time></footer></article>`;
}
