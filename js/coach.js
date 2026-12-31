// Фото тренеров: Sofascore, а «Жениса» и «Турана» с offside.kz.
import { COACHES } from './squads.js';
import { escapeHtml as h } from './views.js';

export const COACH_PHOTOS = Object.fromEntries(['aktobe', 'altai', 'astana', 'atyrau', 'kairat', 'kyzylzhar', 'okzhetpes', 'ordabasy', 'tobol', 'turan', 'ulytau', 'zhenis'].map(id => [id, 1]));

// Без фото остаются инициалы.
export const coachFace = id => COACH_PHOTOS[id] ? `<img class="coach-face" src="img/coach/${id}.webp" alt="" loading="lazy" width="200" height="200">`
  : `<i class="coach-face">${h((COACHES[id] ?? '').split(' ').map(w => w[0]).join(''))}</i>`;
