// Сцена для составов: поле в перспективе. Одна формула и для разметки газона, и для мест игроков.
// tall: телефон и одна команда, камера за воротами. wide: компьютер, камера у боковой линии.
// full: телефон и обе команды на одном поле, хозяева сверху.
const DEPTH = { tall: .5, wide: .34, full: .2 };
const r = n => Math.round(n * 100) / 100;

// x поперёк экрана и z вглубь (0 дальний край, 1 ближний), оба 0..1. На выходе проценты поля и масштаб.
export function spot(x, z, kind) {
  const k = DEPTH[kind], s = 1 / (1 + k * (1 - z)), far = 1 / (1 + k);
  return { x: r((.5 + (x - .5) * s) * 100), y: r((s - far) / (1 - far) * 100), s: r(s) };
}

// Обратный ход для телефона: ряды стоят на экране ровно, иначе дальние слипнутся.
const depthAt = (y, kind) => { const k = DEPTH[kind], far = 1 / (1 + k), s = far + (1 - far) * y; return 1 - (1 / s - 1) / k; };

// Место игрока номер i из n в ряду row из rows; ряд 0 это вратарь.
export function place(row, rows, i, n, away) {
  const step = rows > 1 ? row / (rows - 1) : 0, across = (i + .5) / n;
  const tall = spot(.5 + (across - .5) * .9, depthAt(.93 - .79 * step, 'tall'), 'tall');
  const along = (.1 + .75 * step) / 2;
  // Вглубь ряды чуть выравниваем, иначе пятеро защитников у дальней бровки налезают друг на друга.
  const deep = .06 + across * .92, wide = spot(away ? 1 - along : along, (deep + depthAt(deep, 'wide')) / 2, 'wide');
  const level = .065 + .385 * step, both = spot(.5 + (across - .5) * .93, depthAt(away ? 1.02 - level : level, 'full'), 'full');
  return `--fx:${both.x};--fy:${both.y};--fs:${both.s};--tx:${tall.x};--ty:${tall.y};--ts:${tall.s};--wx:${wide.x};--wy:${wide.y};--ws:${wide.s}`;
}

// Ширина ряда на телефоне с учётом перспективы и шрифт подписи на широком экране: рядов больше, места меньше.
export const rowWidth = (row, rows) => 306 * spot(0, depthAt(.93 - .79 * (rows > 1 ? row / (rows - 1) : 0), 'tall'), 'tall').s;
// Подписи на телефоне: шрифт под свою ширину; если соседние фамилии всё равно сталкиваются, ряд встаёт лесенкой.
export function labels(names, row, rows, away) {
  const level = .065 + .385 * (rows > 1 ? row / (rows - 1) : 0);
  const slot = 354 * .93 * spot(0, depthAt(away ? 1.02 - level : level, 'full'), 'full').s / names.length;
  const fits = names.map(x => r(Math.max(.84, Math.min(1, (slot - 8) / (x.length * 8.3)))));
  const wide = names.map((x, i) => x.length * 8.9 * fits[i] + 7);
  return { fits, step: wide.some((w, i) => i > 0 && (w + wide[i - 1]) / 2 + 2 > slot) };
}
export const wideFit = (names, rows) => r(Math.max(.7, Math.min(1, (350 / Math.max(1, rows - 1) - 10) / (Math.max(...names.map(x => x.length + 3)) * 7.4))));

const SIZE = { tall: [680, 800], wide: [1200, 560], full: [680, 2100] };
export function turf(kind) {
  const [W, H] = SIZE[kind];
  // Метры на поле: у телефона своя половина (68 на 58), у компьютера всё поле (105 на 68).
  const [mx, mz] = kind === 'tall' ? [68, 58] : kind === 'full' ? [68, 105] : [105, 68];
  const at = (x, z) => { const p = spot(x / mx, z / mz, kind); return `${r(p.x * W / 100)} ${r(p.y * H / 100)}`; };
  const line = (...points) => `M${points.map(([x, z]) => at(x, z)).join('L')}`;
  const arc = (cx, cz, radius, from, to) => line(...Array.from({ length: 25 }, (_, i) => {
    const a = (from + (to - from) * i / 24) * Math.PI / 180;
    return [cx + radius * Math.cos(a), cz + radius * Math.sin(a)];
  }));
  const bands = kind === 'tall' ? 9 : 14, upright = kind !== 'wide';
  const grass = Array.from({ length: bands }, (_, i) => {
    if (i % 2) return '';
    const a = i / bands, b = (i + 1) / bands;
    const box = upright ? [[0, a * mz], [mx, a * mz], [mx, b * mz], [0, b * mz]] : [[a * mx, 0], [b * mx, 0], [b * mx, mz], [a * mx, mz]];
    return `<path d="${line(...box)}Z"/>`;
  }).join('');
  const e = 1.4;
  let marks, goals = '';
  if (kind === 'tall') {
    const end = mz - e;
    marks = line([e, 5.5], [e, end], [mx - e, end], [mx - e, 5.5], [e, 5.5]) + arc(34, 5.5, 9.15, 0, 180)
      + line([13.8, end], [13.8, end - 16.5], [54.2, end - 16.5], [54.2, end]) + line([24.8, end], [24.8, end - 5.5], [43.2, end - 5.5], [43.2, end])
      + arc(34, end - 11, 9.15, 217, 323);
  } else if (kind === 'full') {
    marks = line([e, e], [mx - e, e], [mx - e, mz - e], [e, mz - e], [e, e]) + line([e, mz / 2], [mx - e, mz / 2]) + arc(34, mz / 2, 9.15, 0, 360);
    for (const [g, d] of [[e, 1], [mz - e, -1]]) marks += line([13.8, g], [13.8, g + 16.5 * d], [54.2, g + 16.5 * d], [54.2, g]) + line([24.8, g], [24.8, g + 5.5 * d], [43.2, g + 5.5 * d], [43.2, g])
      + (d > 0 ? arc(34, g + 11, 9.15, 37, 143) : arc(34, g - 11, 9.15, 217, 323));
  } else {
    marks = line([e, e], [mx - e, e], [mx - e, mz - e], [e, mz - e], [e, e]) + line([52.5, e], [52.5, mz - e]) + arc(52.5, 34, 9.15, 0, 360);
    for (const [g, d] of [[e, 1], [mx - e, -1]]) {
      marks += line([g, 13.8], [g + 16.5 * d, 13.8], [g + 16.5 * d, 54.2], [g, 54.2]) + line([g, 24.8], [g + 5.5 * d, 24.8], [g + 5.5 * d, 43.2], [g, 43.2])
        + (d > 0 ? arc(g + 11, 34, 9.15, -53, 53) : arc(g - 11, 34, 9.15, 127, 233));
      // Ворота стоят на газоне: две штанги, перекладина и сетка за ними.
      const post = z => at(g, z).split(' ').map(Number), back = z => at(g - 4.2 * d, z).split(' ').map(Number);
      const [a, b, c, f] = [post(29.6), post(38.4), back(29.6), back(38.4)], up = 46;
      goals += `<path class="net" d="M${a[0]} ${a[1] - up}L${c[0]} ${c[1]}L${f[0]} ${f[1]}L${b[0]} ${b[1] - up}Z"/><path class="post" d="M${a[0]} ${a[1]}V${a[1] - up}L${b[0]} ${b[1] - up}V${b[1]}"/>`;
    }
  }
  return `<svg class="turf ${kind}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="side" d="M0 ${H - 1}H${W}V${H + 14}H0Z"/>`
    + `<path class="grass" d="${line([0, 0], [mx, 0], [mx, mz], [0, mz])}Z"/><g class="bands">${grass}</g><path class="marks" d="${marks}"/>${goals}</svg>`;
}
export const TURF = turf('tall') + turf('wide');
export const TURF_FULL = turf('full');
