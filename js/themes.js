// Оформление каждого клуба: цвета и узор по мотивам эмблемы, плюс краткая история.
// main: цвет клуба, deep: тёмный фон, accent: цвет, читаемый на тёмном.
// Годы основания: эмблемы и ru.wikipedia.org; трофеи: history.js.
const theme = (main, deep, accent, pattern, facts = {}) => ({ main, deep, accent, pattern, ...facts });

export const THEMES = {
  aktobe: theme('#c8102e', '#2a070d', '#ff5b6e', 'rays', { founded: 1967, site: 'https://fc-aktobe.kz' }),
  altai: theme('#14336b', '#071430', '#ff5a78', 'peaks', { founded: 2017, site: 'https://altai-fc.kz/ru/' }),
  astana: theme('#0099b0', '#04303a', '#35d6ea', 'swoosh', { founded: 2009, site: 'https://fcastana.kz' }),
  atyrau: theme('#108a43', '#062b17', '#45d37c', 'stripes', { founded: 1980 }),
  elimai: theme('#00684a', '#04271d', '#e3b96a', 'rings', { site: 'https://fcelimai.kz' }),
  irtysh: theme('#1c46c8', '#07154a', '#8fb0ff', 'waves', { founded: 1965, site: 'https://ertis-fc.kz/ru/' }),
  kairat: theme('#f4c20d', '#241c02', '#ffd63d', 'diamond', { founded: 1954, site: 'https://fckairat.com' }),
  kaspiy: theme('#1fa7e0', '#06121c', '#5cc8f5', 'bands', { site: 'https://caspiyfc.kz' }),
  kyzylzhar: theme('#c4151c', '#150405', '#ff5258', 'ember', { founded: 1968, site: 'https://qyzyljarfc.kz' }),
  okzhetpes: theme('#3f9fd0', '#0b2342', '#8ed3f2', 'arcs', { founded: 1957, site: 'https://www.instagram.com/fcokzhetpes/' }),
  ordabasy: theme('#1d5fb8', '#081d3c', '#ff6b72', 'sash', { founded: 1949, site: 'https://fcordabasy.kz' }),
  shakhter: theme('#f26a14', '#17100b', '#ff9440', 'picks', { founded: 1958, site: 'https://shakhter.kz/ru' }),
  tobol: theme('#0f8a3c', '#052a14', '#ffe014', 'burst', { founded: 1967, site: 'https://fctobol.kz' }),
  turan: theme('#1a2fae', '#080f45', '#ffd76a', 'arch', { founded: 2003, site: 'https://www.instagram.com/fc.turan/' }),
  ulytau: theme('#1f6fd1', '#0b1b3d', '#4fd2ff', 'mountains', { founded: 1967, site: 'https://fculytau.kz' }),
  zhenis: theme('#e8b800', '#14110a', '#ffd21f', 'pinstripe', { founded: 1964, site: 'https://jenisfk.kz' }),
};

// Цвета из базы заменяются на точные клубные; новые клубы остаются как есть.
export const themed = state => state && { ...state, clubs: state.clubs.map(c => THEMES[c.id] ? { ...c, color: THEMES[c.id].main } : c) };

export const themeStyle = id => THEMES[id] ? `--main:${THEMES[id].main};--deep:${THEMES[id].deep};--accent-club:${THEMES[id].accent}` : '';
