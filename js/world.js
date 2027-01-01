// Мир клуба: порядок разделов, живой рассказ и дорога на стадион.
import { SOUL } from './soul.js';
import { HISTORY } from './history.js';
import { CLUB_INFO } from './info.js';
import { distance } from './map.js';
import { crest, credit, pic, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

const w = (ru, kz) => ({ ru, kz });
const world = (order, ...see) => ({ order: order.split(' '), see });

// next: ближайший матч, people: лидеры, season: сезон по турам, faces: игроки,
// news, moves: переходы, results: последние матчи, record: цифры, guide: город и стадион.
export const WORLD = {
  aktobe: world('next people faces results season news moves record guide',
    w('Мечеть «Нурдаулет», её золотой купол видно издалека', '«Нұрдәулет» мешіті, алтын күмбезі алыстан көрінеді'), w('Музей Алии Молдагуловой, снайпера и Героя Советского Союза', 'Мерген, Кеңес Одағының Батыры Әлия Молдағұлованың музейі')),
  altai: world('next season results people faces guide news moves record',
    w('Левобережный парк с домами народов Алтая', 'Алтай халықтарының үйлері бар Сол жағалау саябағы'), w('Набережная там, где Ульба впадает в Иртыш', 'Үлбі Ертіске құятын жердегі жағалау')),
  astana: world('next record people results season faces news moves guide',
    w('Байтерек, главный символ столицы', 'Бәйтерек, елорданың басты белгісі'), w('Национальный музей Казахстана', 'Қазақстанның ұлттық музейі')),
  atyrau: world('next guide people season faces news results moves record',
    w('Мост через Урал: один берег в Европе, другой в Азии', 'Жайық көпірі: бір жағасы Еуропада, екіншісі Азияда'), w('Городище Сарайшык, древний город Золотой Орды', 'Алтын Орданың көне қаласы Сарайшық')),
  elimai: world('next news people results season moves faces guide record',
    w('Музей Абая', 'Абай музейі'), w('Подвесной мост через Иртыш', 'Ертіс үстіндегі аспалы көпір')),
  irtysh: world('next season moves people news results faces record guide',
    w('Набережная Иртыша', 'Ертіс жағалауы'), w('Мечеть имени Машхура Жусупа', 'Мәшһүр Жүсіп атындағы мешіт')),
  kairat: world('next people results faces record season news moves guide',
    w('Гора Кок-Тобе с видом на весь город', 'Бүкіл қала көрінетін Көктөбе тауы'), w('Высокогорный каток Медеу', 'Биік таудағы Медеу мұз айдыны')),
  kaspiy: world('next guide season people news moves faces results record',
    w('Набережная Каспийского моря', 'Каспий теңізінің жағалауы'), w('Маяк на крыше жилого дома', 'Тұрғын үйдің төбесіндегі маяк')),
  kyzylzhar: world('next people news season faces results guide moves record',
    w('Резиденция Абылай хана', 'Абылай хан резиденциясы'), w('Пешеходная улица Конституции Казахстана', 'Қазақстан Конституциясы жаяу жүргіншілер көшесі')),
  okzhetpes: world('next results season people faces guide moves news record',
    w('Бурабай: озёра, сосны и та самая скала Окжетпес', 'Бурабай: көлдер, қарағайлар және Оқжетпес жартасының өзі'), w('Озеро Копа прямо в городе', 'Қаланың ішіндегі Қопа көлі')),
  ordabasy: world('next record people season results faces moves news guide',
    w('Гора Ордабасы, где собирались три бия', 'Үш би бас қосқан Ордабасы тауы'), w('Старая цитадель Шымкента', 'Шымкенттің ескі цитаделі')),
  shakhter: world('next faces people season news guide results moves record',
    w('Музей памяти жертв репрессий в Долинке, бывший штаб Карлага', 'Долинкадағы қуғын-сүргін құрбандарын еске алу музейі, бұрынғы Қарлаг штабы'), w('Памятник «Шахтёрская слава»', '«Шахтёрлар даңқы» ескерткіші')),
  tobol: world('next season people faces moves results news guide record',
    w('Набережная реки Тобол', 'Тобыл өзенінің жағалауы'), w('Наурзумский заповедник, объект ЮНЕСКО в области', 'Облыстағы ЮНЕСКО нысаны, Наурызым қорығы')),
  turan: world('guide next people moves news faces season results record',
    w('Мавзолей Ходжи Ахмеда Ясави, объект ЮНЕСКО', 'ЮНЕСКО нысаны, Қожа Ахмет Ясауи кесенесі'), w('Древнее городище Отрар в Туркестанской области', 'Түркістан облысындағы көне Отырар қалашығы')),
  ulytau: world('next faces season results people guide news record moves',
    w('Мавзолей Жошы хана под Жезказганом', 'Жезқазған түбіндегі Жошы хан кесенесі'), w('Горы Улытау', 'Ұлытау таулары')),
  zhenis: world('next people record faces results news season guide moves',
    w('Дворец мира и согласия, стеклянная пирамида', 'Бейбітшілік және келісім сарайы, шыны пирамида'), w('Набережная Есиля', 'Есіл жағалауы')),
};

const first = s => s.charAt(0).toUpperCase() + s.slice(1);

// У «Кайрата» вместо годов вся полка: пять титулов и десять Кубков.
const marksOf = id => id === 'kairat'
  ? [...HISTORY.kairat.titles.map(y => [y, 'titles']), ...HISTORY.kairat.cups.map(y => [y, 'cups'])].sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? 1 : -1))
    .map(([big, kind]) => ({ big, kind, text: kind === 'titles' ? w('чемпионство', 'чемпиондық') : w('Кубок страны', 'ел Кубогы') }))
  : SOUL[id].marks;

const CUP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 2h12v2h4v3c0 3-2 5-5 5.300-1 2-2 2.700-4 3V19h4v3H7v-3h4v-3.700c-2-.3-3-1-4-3C4 12 2 10 2 7V4h4zm0 4H4v1c0 1.500.8 2.600 2.300 3zm12 0v4c1.500-.4 2-1.500 2-3V6z"/></svg>';
const PLATE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1l2.800 6.200 6.700.7-5 4.500 1.400 6.600L12 15.600 6.100 19l1.400-6.600-5-4.500 6.700-.7zM7 20h10v3H7z"/></svg>';

// Рассказ, который можно трогать: нажал на год и узнал, что тогда случилось.
export function living(id, lang) {
  const marks = marksOf(id), story = HISTORY[id], at = marks.length - 1;
  const about = m => {
    const note = ['titles', 'cups'].filter(k => (!m.kind || m.kind === k) && story[k].includes(Number(m.big)))
      .map(k => t(k === 'titles' ? 'titleNo' : 'cupNo', lang).replace('{k}', story[k].indexOf(Number(m.big)) + 1).replace('{n}', story[k].length)).join('. ');
    const then = story.moments.find(x => x.year === Number(m.big));
    return `${then?.photo ? `<img src="${pic(then.photo)}" alt="" loading="lazy">` : ''}<div><b>${h(m.big)}</b><p>${then ? h(then.text[lang]) : note || h(first(m.text[lang]))}</p>${then && note ? `<small>${note}</small>` : ''}${then?.photo ? credit(then.photo, lang) : ''}</div>`;
  };
  return `<ol class="marks"${id === 'kairat' ? ' data-wall' : ''} style="--n:${marks.length};--at:${at}">${marks.map((m, i) => `<li class="${i === at ? 'on ' : ''}${m.kind ?? ''}" style="--i:${i}">${m.kind ? (m.kind === 'titles' ? PLATE : CUP) : ''}<b>${h(m.big)}</b><span>${h(m.text[lang])}</span>`
    + `<button type="button" data-told="${i}" aria-pressed="${i === at}" aria-label="${h(`${m.big}: ${m.text[lang]}`)}"></button></li>`).join('')}</ol>`
    + `<div class="told" aria-live="polite">${marks.map((m, i) => `<div class="told-one"${i === at ? '' : ' hidden'}>${about(m)}</div>`).join('')}</div>`;
}

// Нажатие на отметку рассказа.
export function tellMark(button) {
  const box = button.closest('.soul'), at = Number(button.dataset.told);
  box.querySelector('.marks').style.setProperty('--at', at);
  box.style.setProperty('--at', at);
  box.querySelectorAll('.marks li').forEach((li, i) => { li.classList.toggle('on', i === at); li.querySelector('[data-told]').setAttribute('aria-pressed', i === at); });
  box.querySelectorAll('.told-one').forEach((one, i) => { one.hidden = i !== at; });
}

// Едешь на матч: стадион, соседи по лиге и что посмотреть.
export function guide(state, id, lang, title) {
  const info = CLUB_INFO[id];
  if (!info) return '';
  const near = state.clubs.filter(c => c.id !== id && distance(id, c.id) !== null).sort((a, b) => distance(id, a.id) - distance(id, b.id)).slice(0, 3);
  const map = `https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(`${info.stadium.replace(/[«»]/g, '')} ${info.city.ru}`)}`;
  return `${title}<section class="guide"><div class="guide-city"><strong style="--l:${Math.max(7, ...info.city[lang].split(/[ -]/).map(x => x.length + 1))}">${h(info.city[lang])}</strong><p>${h(info.stadium)}${info.capacity ? `, ${t('seatsN', lang).replace('{n}', String(info.capacity).replace(/\B(?=(\d{3})+$)/g, '\u00a0'))}` : ''}</p>`
    + `<a class="go" href="${map}" target="_blank" rel="noopener">${t('openMap', lang)}</a></div>`
    + `<div><h4>${t('guideSee', lang)}</h4><ul>${WORLD[id].see.map(x => `<li>${h(x[lang])}</li>`).join('')}</ul></div>`
    + `<div><h4>${t('guideNear', lang)}</h4><ul class="near">${near.map(c => { const km = distance(id, c.id); return `<li><a href="#/club/${h(c.id)}">${crest(c)}<span>${h(c.name[lang])}</span><b>${km ? `${String(km).replace(/\B(?=(\d{3})+$)/g, '\u00a0')} км` : t('sameCity', lang)}</b></a></li>`; }).join('')}</ul></div></section>`;
}
