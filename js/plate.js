// Единая графика лиги: знак КПЛ, заголовок и данные справа. Меняются только цвета клубов.
import { escapeHtml as h } from './views.js';

export const plate = (title, meta = '', tag = 'h3') => `<${tag} class="plate"><b class="tv-mark">КПЛ</b><span>${title}</span>${meta ? `<em>${h(meta)}</em>` : ''}</${tag}>`;

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const hex = c => /^#[0-9a-f]{6}$/i.test(c ?? '') ? c : '#2cc4e0';
export const light = c => { const [r, g, b] = rgb(hex(c)); return r * .299 + g * .587 + b * .114 > 150; };

// У двух жёлтых или двух синих команд гости получают белый.
export function duelColors(home, away) {
  const [a, b] = [hex(home), hex(away)];
  const [x, y] = [rgb(a), rgb(b)];
  const gap = Math.hypot(...x.map((v, i) => v - y[i]));
  return [a, gap < 90 ? '#ffffff' : b];
}
