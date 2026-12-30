// Оформление каждого клуба: цвета и узор по мотивам эмблемы, плюс краткая история.
// main: цвет клуба, deep: тёмный фон, accent: цвет, читаемый на тёмном.
// Годы основания: эмблемы и ru.wikipedia.org; трофеи: вступления статей ru.wikipedia.org.
const theme = (main, deep, accent, pattern, facts = {}) => ({ main, deep, accent, pattern, ...facts });

export const THEMES = {
  aktobe: theme('#c8102e', '#2a070d', '#ff5b6e', 'rays', { titles: 5, cups: 2, site: 'https://fc-aktobe.kz' }),
  altai: theme('#14336b', '#071430', '#ff5a78', 'peaks', { site: 'https://fcaltai.kz' }),
  astana: theme('#0099b0', '#04303a', '#35d6ea', 'swoosh', { founded: 2009, titles: 7, cups: 3, site: 'https://fcastana.kz' }),
  atyrau: theme('#108a43', '#062b17', '#45d37c', 'stripes', { founded: 1980, cups: 1 }),
  elimai: theme('#00684a', '#04271d', '#e3b96a', 'rings', { founded: 2022, site: 'https://fcelimai.kz' }),
  irtysh: theme('#d4232c', '#2b080a', '#ff6a70', 'waves', { titles: 5, cups: 1 }),
  kairat: theme('#f4c20d', '#241c02', '#ffd63d', 'diamond', { titles: 5, cups: 10 }),
  kaspiy: theme('#1fa7e0', '#06121c', '#5cc8f5', 'bands'),
  kyzylzhar: theme('#c4151c', '#150405', '#ff5258', 'ember', { founded: 1968 }),
  okzhetpes: theme('#41549c', '#101737', '#93a8f0', 'arcs', { founded: 1957 }),
  ordabasy: theme('#1d5fb8', '#081d3c', '#ff6b72', 'sash', { founded: 1949, site: 'https://fcordabasy.kz' }),
  shakhter: theme('#e2571c', '#2a1004', '#ffa14d', 'picks', { founded: 1958 }),
  tobol: theme('#0f8a3c', '#052a14', '#ffe014', 'burst', { founded: 1967, site: 'https://fctobol.kz' }),
  turan: theme('#0c97a8', '#05303a', '#ffc52e', 'arch', { founded: 2021 }),
  ulytau: theme('#1f6fd1', '#0b1b3d', '#4fd2ff', 'mountains', { founded: 1967, site: 'https://fculytau.kz' }),
  zhenis: theme('#e8b800', '#14110a', '#ffd21f', 'pinstripe', { founded: 1964 }),
};

// Цвета из базы заменяются на точные клубные; новые клубы остаются как есть.
export const themed = state => state && { ...state, clubs: state.clubs.map(c => THEMES[c.id] ? { ...c, color: THEMES[c.id].main } : c) };

export const themeStyle = id => THEMES[id] ? `--main:${THEMES[id].main};--deep:${THEMES[id].deep};--accent-club:${THEMES[id].accent}` : '';
