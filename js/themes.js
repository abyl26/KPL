// Оформление каждого клуба: цвета и узор по мотивам эмблемы, плюс краткая история.
// main: цвет клуба, deep: тёмный фон, accent: цвет, читаемый на тёмном.
// shade: во что темнеет цвет клуба (жёлтый уходит в янтарь, а не в болотный).
// stage: сцена ТВ-показа и поле; у жёлтых клубов она чёрная, как их вторая форма.
// from: откуда игроки клуба выходят в ТВ-показе.
// form: форма жетона игрока в расстановке, по мотивам эмблемы.
// Годы основания: эмблемы и ru.wikipedia.org; трофеи: history.js.
const theme = (main, deep, accent, pattern, facts = {}) => ({ main, deep, accent, pattern, ...facts });

export const THEMES = {
  aktobe: theme('#c8102e', '#2a070d', '#ff5b6e', 'rays', { form: 'pennant', from: 'scale(.2) rotate(-24deg)', founded: 1967, site: 'https://fc-aktobe.kz' }),
  altai: theme('#14336b', '#071430', '#ff5a78', 'peaks', { form: 'hex', from: 'translateY(110px)', founded: 2017, site: 'https://altai-fc.kz/ru/' }),
  astana: theme('#0099b0', '#04303a', '#35d6ea', 'swoosh', { form: 'round', from: 'translate(-90px,60px) rotate(-8deg)', founded: 2009, site: 'https://fcastana.kz' }),
  atyrau: theme('#108a43', '#062b17', '#45d37c', 'stripes', { form: 'leaf', from: 'translateY(-90px)', founded: 1980 }),
  elimai: theme('#00684a', '#04271d', '#e3b96a', 'rings', { form: 'book', from: 'perspective(500px) rotateY(88deg)', site: 'https://fcelimai.kz' }),
  irtysh: theme('#1c46c8', '#07154a', '#8fb0ff', 'waves', { form: 'slant', from: 'translateX(-120px)', founded: 1965, site: 'https://ertis-fc.kz/ru/' }),
  kairat: theme('#f4c20d', '#241c02', '#ffd63d', 'diamond', { form: 'diamond', shade: '#8a4d00', from: 'scale(.3) rotate(45deg)', founded: 1954, site: 'https://fckairat.com' }),
  kaspiy: theme('#1fa7e0', '#06121c', '#5cc8f5', 'bands', { form: 'shield', from: 'scale(1.7)', site: 'https://caspiyfc.kz' }),
  kyzylzhar: theme('#c4151c', '#150405', '#ff5258', 'ember', { form: 'leaf', from: 'translateY(70px) scale(.7,1.5)', founded: 1968, site: 'https://qyzyljarfc.kz' }),
  okzhetpes: theme('#3f9fd0', '#0b2342', '#8ed3f2', 'arcs', { form: 'notch', from: 'translate(-120px,120px)', founded: 1957, site: 'https://www.instagram.com/fcokzhetpes/' }),
  ordabasy: theme('#1d5fb8', '#081d3c', '#ff6b72', 'sash', { form: 'shield', from: 'translate(120px,-70px)', founded: 1949, site: 'https://fcordabasy.kz' }),
  shakhter: theme('#f26a14', '#17100b', '#ff9440', 'picks', { form: 'notch', from: 'translateY(140px) scale(.9)', founded: 1958, site: 'https://shakhter.kz/ru' }),
  tobol: theme('#0f8a3c', '#052a14', '#ffe014', 'burst', { form: 'round', from: 'translateY(40px) scale(.4)', founded: 1967, site: 'https://fctobol.kz' }),
  turan: theme('#1a2fae', '#080f45', '#ffd76a', 'arch', { form: 'arch', from: 'scale(1,.1)', founded: 2003, site: 'https://www.instagram.com/fc.turan/' }),
  ulytau: theme('#1f6fd1', '#0b1b3d', '#4fd2ff', 'mountains', { form: 'hex', from: 'translateX(120px)', founded: 1967, site: 'https://fculytau.kz' }),
  zhenis: theme('#e8b800', '#14110a', '#ffd21f', 'pinstripe', { form: 'pennant', shade: '#7a4700', from: 'translateY(-60px) scale(1.3)', founded: 1964, site: 'https://jenisfk.kz' }),
};

// Цвета из базы заменяются на точные клубные; новые клубы остаются как есть.
export const themed = state => state && { ...state, clubs: state.clubs.map(c => THEMES[c.id] ? { ...c, color: THEMES[c.id].main } : c) };

// Сайт в цвете своего клуба: подсветка, кнопки, отметки. Текст на ней всегда тёмный.
export const fanStyle = id => THEMES[id] ? `--sky:${THEMES[id].accent};--gold:${THEMES[id].accent};--accent:${THEMES[id].accent}` : '';

export const themeStyle = id => THEMES[id] ? `--main:${THEMES[id].main};--deep:${THEMES[id].deep};--accent-club:${THEMES[id].accent};--shade:${THEMES[id].shade ?? THEMES[id].deep};--emblem:url(img/crests/${id}.png);--stage:${THEMES[id].shade ? '#1c150a' : THEMES[id].main};--enter:${THEMES[id].from}` : '';
