// Оформление каждого клуба: цвета и узор по мотивам эмблемы, плюс краткая история.
// main: цвет клуба, deep: тёмный фон, accent: цвет, читаемый на тёмном.
// shade: во что темнеет цвет клуба (жёлтый уходит в янтарь, а не в болотный).
// from: откуда игроки клуба выходят в ТВ-показе; tag: форма плашки с фамилией.
// Годы основания: эмблемы и ru.wikipedia.org; трофеи: history.js.
const theme = (main, deep, accent, pattern, facts = {}) => ({ main, deep, accent, pattern, ...facts });

export const THEMES = {
  aktobe: theme('#c8102e', '#2a070d', '#ff5b6e', 'rays', { from: 'scale(.2) rotate(-24deg)', tag: 'polygon(0 0,100% 0,calc(100% - 9px) 50%,100% 100%,0 100%,9px 50%)', founded: 1967, site: 'https://fc-aktobe.kz' }),
  altai: theme('#14336b', '#071430', '#ff5a78', 'peaks', { from: 'translateY(110px)', tag: 'polygon(0 5px,50% 0,100% 5px,100% 100%,0 100%)', founded: 2017, site: 'https://altai-fc.kz/ru/' }),
  astana: theme('#0099b0', '#04303a', '#35d6ea', 'swoosh', { from: 'translate(-90px,60px) rotate(-8deg)', tag: 'polygon(12px 0,100% 0,calc(100% - 12px) 100%,0 100%)', founded: 2009, site: 'https://fcastana.kz' }),
  atyrau: theme('#108a43', '#062b17', '#45d37c', 'stripes', { from: 'translateY(-90px)', tag: 'inset(0 round 0 0 14px 14px)', founded: 1980 }),
  elimai: theme('#00684a', '#04271d', '#e3b96a', 'rings', { from: 'perspective(500px) rotateY(88deg)', tag: 'inset(0 round 3px 14px 14px 3px)', site: 'https://fcelimai.kz' }),
  irtysh: theme('#1c46c8', '#07154a', '#8fb0ff', 'waves', { from: 'translateX(-120px)', tag: 'inset(0 round 14px 0 14px 0)', founded: 1965, site: 'https://ertis-fc.kz/ru/' }),
  kairat: theme('#f4c20d', '#241c02', '#ffd63d', 'diamond', { shade: '#8a4d00', from: 'scale(.3) rotate(45deg)', tag: 'polygon(10px 0,calc(100% - 10px) 0,100% 50%,calc(100% - 10px) 100%,10px 100%,0 50%)', founded: 1954, site: 'https://fckairat.com' }),
  kaspiy: theme('#1fa7e0', '#06121c', '#5cc8f5', 'bands', { from: 'scale(1.7)', tag: 'polygon(0 0,100% 0,calc(100% - 8px) 100%,8px 100%)', site: 'https://caspiyfc.kz' }),
  kyzylzhar: theme('#c4151c', '#150405', '#ff5258', 'ember', { from: 'translateY(70px) scale(.7,1.5)', tag: 'polygon(0 0,calc(100% - 14px) 0,100% 100%,0 100%)', founded: 1968, site: 'https://qyzyljarfc.kz' }),
  okzhetpes: theme('#3f9fd0', '#0b2342', '#8ed3f2', 'arcs', { from: 'translate(-120px,120px)', tag: 'polygon(0 0,calc(100% - 11px) 0,100% 50%,calc(100% - 11px) 100%,0 100%)', founded: 1957, site: 'https://www.instagram.com/fcokzhetpes/' }),
  ordabasy: theme('#1d5fb8', '#081d3c', '#ff6b72', 'sash', { from: 'translate(120px,-70px)', tag: 'polygon(0 0,calc(100% - 12px) 0,100% 100%,12px 100%)', founded: 1949, site: 'https://fcordabasy.kz' }),
  shakhter: theme('#f26a14', '#17100b', '#ff9440', 'picks', { from: 'translateY(140px) scale(.9)', tag: 'polygon(7px 0,calc(100% - 7px) 0,100% 7px,100% calc(100% - 7px),calc(100% - 7px) 100%,7px 100%,0 calc(100% - 7px),0 7px)', founded: 1958, site: 'https://shakhter.kz/ru' }),
  tobol: theme('#0f8a3c', '#052a14', '#ffe014', 'burst', { from: 'translateY(40px) scale(.4)', tag: 'inset(0 round 0 14px 0 14px)', founded: 1967, site: 'https://fctobol.kz' }),
  turan: theme('#1a2fae', '#080f45', '#ffd76a', 'arch', { from: 'scale(1,.1)', tag: 'inset(0 round 14px 14px 0 0)', founded: 2003, site: 'https://www.instagram.com/fc.turan/' }),
  ulytau: theme('#1f6fd1', '#0b1b3d', '#4fd2ff', 'mountains', { from: 'translateX(120px)', tag: 'polygon(8px 0,calc(100% - 8px) 0,100% 100%,0 100%)', founded: 1967, site: 'https://fculytau.kz' }),
  zhenis: theme('#e8b800', '#14110a', '#ffd21f', 'pinstripe', { shade: '#7a4700', from: 'translateY(-60px) scale(1.3)', tag: 'polygon(0 0,100% 0,100% calc(100% - 5px),50% 100%,0 calc(100% - 5px))', founded: 1964, site: 'https://jenisfk.kz' }),
};

// Цвета из базы заменяются на точные клубные; новые клубы остаются как есть.
export const themed = state => state && { ...state, clubs: state.clubs.map(c => THEMES[c.id] ? { ...c, color: THEMES[c.id].main } : c) };

export const themeStyle = id => THEMES[id] ? `--main:${THEMES[id].main};--deep:${THEMES[id].deep};--accent-club:${THEMES[id].accent};--shade:${THEMES[id].shade ?? THEMES[id].deep};--turf:url(img/turf/${THEMES[id].pattern}.svg);--enter:${THEMES[id].from};--tag:${THEMES[id].tag}` : '';
