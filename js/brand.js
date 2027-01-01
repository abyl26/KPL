// Знак «КПЛ Live»: буква К, ветви которой закручены как бараний рог в казахском орнаменте.
// Одна и та же фигура на сайте, картинках для сторис и в Instagram.
export const BRAND = { gold: '#fec50c', navy: '#0a1420', white: '#f4f7f9', live: '#ff4655' };
// Наклон плашки: 10 градусов, как у плашек в ТВ-показе.
const SLANT = Math.tan(10 * Math.PI / 180);
const PLATE = 'M19 7H95.500Q98 7 97.600 9.500L83.200 90.500Q82.700 93 80.200 93H4.500Q2 93 2.400 90.500L16.800 9.500Q17.300 7 19 7Z'.replace(/(\.\d)00/g, '$1');
const STEM = 'M31 22V78';
const HORNS = 'M31 50C50 50 46 22 65 22C81 22 81 45 66 45C61 45 58 42 58 38M31 50C50 50 46 78 65 78C81 78 81 55 66 55C61 55 58 58 58 62';

export const markSvg = (cls = 'mark') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${PLATE}" fill="${BRAND.gold}"/><g transform="translate(${(50 * SLANT).toFixed(2)} 0) skewX(-10)" fill="none" stroke="${BRAND.navy}" stroke-linecap="round" stroke-linejoin="round"><path d="${STEM}" stroke-width="11"/><path d="${HORNS}" stroke-width="9"/></g></svg>`;

// Пустая плашка: для обложек и значков.
export function drawPlate(ctx, x, y, size, color = BRAND.gold) { ctx.save(); ctx.translate(x, y); ctx.scale(size / 100, size / 100); ctx.fillStyle = color; ctx.fill(new Path2D(PLATE)); ctx.restore(); }

// x и y: левый верхний угол.
export function drawMark(ctx, x, y, size) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 100, size / 100);
  ctx.fillStyle = BRAND.gold; ctx.fill(new Path2D(PLATE));
  ctx.transform(1, 0, -SLANT, 1, 50 * SLANT, 0);
  Object.assign(ctx, { strokeStyle: BRAND.navy, lineCap: 'round', lineJoin: 'round', lineWidth: 11 }); ctx.stroke(new Path2D(STEM));
  ctx.lineWidth = 9; ctx.stroke(new Path2D(HORNS)); ctx.restore();
}

// Строка для тех, кто зашёл впервые: что это за сайт и что он не официальный.
export const helloView = lang => `<p>${lang === 'kz' ? '<b>ҚПЛ есебі, құрамдары мен жаңалықтары.</b> Бұл жанкүйерлер сайты, лиганың ресми сайты емес.' : '<b>Счёт, составы и новости КПЛ.</b> Это сайт болельщиков, не официальный сайт лиги.'}</p><button type="button" data-hello aria-label="${lang === 'kz' ? 'Жабу' : 'Закрыть'}">×</button>`;
// Показываем первые три захода. Без доступа к памяти браузера молчим, чтобы не повторяться вечно.
export function seeHello(store) {
  try { const n = Number(store.getItem('kpl-hello')) || 0; if (n >= 3) return false; store.setItem('kpl-hello', String(n + 1)); return true; } catch { return false; }
}
