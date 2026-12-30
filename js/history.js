// История клубов: трофеи по годам, памятные моменты, фото стадионов.
// Трофеи: en.wikipedia.org (раздел Honours каждого клуба); итоги 2026 года: info.js.
const m = (year, ru, kz, photo) => ({ year, text: { ru, kz }, photo });

// Свободные фото с Wikimedia Commons: автор, лицензия, страница файла. Снимки уменьшены и кадрируются.
export const PLACES = {
  "aktobe": ["Yakov Fyodorov", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Aktobe_Central_Stadium_(02).jpg"],
  "altai": ["SGWRF7", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:%D0%92%D0%BE%D1%81%D1%82%D0%BE%D0%BA_(%D0%A1%D1%82%D0%B0%D0%B4%D0%B8%D0%BE%D0%BD).jpg"],
  "astana": ["ChelseaFunNumberOne", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Astana_Arena_(inside_interior).JPG"],
  "astana-2014": ["Anders Henrikson", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Guy_Essame,_Celso_Borges_and_Bauyrzhan_Dzholchiev_(2014).jpg"],
  "astana-2017": ["ChelseaFunNumberOne", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Panorama_of_the_Astana_Arena.jpg"],
  "astana-2018": ["Olga Shcherbytska", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:%D0%9C%D0%B0%D1%82%D1%87_%C2%AB%D0%94%D0%B8%D0%BD%D0%B0%D0%BC%D0%BE%C2%BB_-_%C2%AB%D0%90%D1%81%D1%82%D0%B0%D0%BD%D0%B0%C2%BB_2-2._20_%D1%81%D0%B5%D0%BD%D1%82%D1%8F%D0%B1%D1%80%D1%8F_2018_%D0%B3%D0%BE%D0%B4%D0%B0_%E2%80%94_908057.jpg"],
  "irtysh": ["Zac allan", "общественное достояние", "https://commons.wikimedia.org/wiki/File:Pavlodar_Tsentralny_stadium_2009_May_20_001.JPG"],
  "irtysh-2009": ["Zac allan", "общественное достояние", "https://commons.wikimedia.org/wiki/File:FC_Irtysh_beats_Ordabasi,_2009_at_Tsentralny_stadium.JPG"],
  "kairat": ["t_y_l", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Kazakhstan_P9240988_08_(39408856325).jpg"],
  "kairat-2": ["Дмитрий Никишин", "общественное достояние", "https://commons.wikimedia.org/wiki/File:Central_stadium_Almaty-1.jpg"],
  "okzhetpes-2005": ["StasiQ", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:%D0%9A%D0%BE%D0%BA%D1%88%D0%B5%D1%82%D0%B0%D1%83,_%D1%81%D1%82%D0%B0%D0%B4%D0%B8%D0%BE%D0%BD_%22%D0%9E%D0%BA%D0%B6%D0%B5%D1%82%D0%BF%D0%B5%D1%81%22._%D0%9D%D0%B0%D1%87%D0%B0%D0%BB%D0%BE_%D0%BC%D0%B0%D1%82%D1%87%D0%B0_%22%D0%9E%D0%BA%D0%B6%D0%B5%D1%82%D0%BF%D0%B5%D1%81%22_-_%22%D0%A2%D0%BE%D0%B1%D0%BE%D0%BB%22_(25.06.2005).jpg"],
  "ordabasy": ["TheGreatSteppe", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Kazhymukan-Munaitpasov-_Stadium-Shymkent-Kazakhstan.jpg"],
  "shakhter": ["Satkangulov", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Shakhtyor_Stadium_(Karagandy)_2013-05-22_18.11.25.jpg"],
  "shakhter-2012": ["Grin1372Go", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:%D0%9A%D0%B0%D0%BF%D0%B8%D1%82%D0%B0%D0%BD_%D0%BA%D0%B0%D1%80%D0%B0%D0%B3%D0%B0%D0%BD%D0%B4%D0%B8%D0%BD%D1%81%D0%BA%D0%BE%D0%B9_%D1%84%D1%83%D1%82%D0%B1%D0%BE%D0%BB%D1%8C%D0%BD%D0%BE%D0%B9_%D0%BA%D0%BE%D0%BC%D0%B0%D0%BD%D0%B4%D1%8B_%22_%D0%A8%D0%B0%D1%85%D1%82%D1%91%D1%80%22_%D0%90%D0%BD%D0%B4%D1%80%D0%B5%D0%B9_%D0%A4%D0%B8%D0%BD%D0%BE%D0%BD%D1%87%D0%B5%D0%BD%D0%BA%D0%BE..jpg"],
  "tobol": ["Oceanman8723", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:%D0%A6%D0%B5%D0%BD%D1%82%D1%80%D0%B0%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9_%D1%81%D1%82%D0%B0%D0%B4%D0%B8%D0%BE%D0%BD_%D0%B3._%D0%9A%D0%BE%D1%81%D1%82%D0%B0%D0%BD%D0%B0%D0%B9.jpg"],
  "tobol-2021": ["Jake1976", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Tobol_supercup-2021.jpg"],
};

export const HISTORY = {
  aktobe: { ground: 'aktobe', titles: [2005, 2007, 2008, 2009, 2013], cups: [2008, 2024], moments: [
    m(2007, 'Начало золотой серии: три чемпионства подряд, 2007, 2008 и 2009.', 'Алтын серияның басы: 2007, 2008 және 2009 жылдары қатарынан үш рет чемпион.'),
    m(2024, 'Клуб снова берёт Кубок Казахстана, спустя 16 лет после первого.', 'Клуб алғашқы жеңістен 16 жыл өткен соң Қазақстан Кубогын қайта алды.')] },
  altai: { ground: 'altai', titles: [], cups: [], moments: [
    m(2026, '14-е место и сохранённая прописка в Премьер-лиге.', '14-орын және Премьер-лигада қалу.')] },
  astana: { ground: 'astana-2017', titles: [2014, 2015, 2016, 2017, 2018, 2019, 2022], cups: [2010, 2012, 2016], moments: [
    m(2015, 'Первый клуб из Казахстана в групповом этапе Лиги чемпионов.', 'Чемпиондар лигасының топтық кезеңіне шыққан Қазақстанның алғашқы клубы.'),
    m(2014, 'Матч с АИКом в Стокгольме и первое чемпионство в том же году.', 'Стокгольмдегі АИК-пен матч және сол жылғы алғашқы чемпиондық.', 'astana-2014'),
    m(2018, 'Киев, Лига Европы: ничья 2:2 с «Динамо».', 'Киев, Еуропа лигасы: «Динамомен» 2:2.', 'astana-2018')] },
  atyrau: { titles: [], cups: [2009], moments: [
    m(2009, 'Главный трофей клуба: Кубок Казахстана.', 'Клубтың басты жүлдесі: Қазақстан Кубогы.')] },
  elimai: { titles: [1994, 1995, 1998], cups: [1995], moments: [
    m(1995, 'Золотой дубль Семея: чемпионство и Кубок в один год.', 'Семейдің алтын дублі: бір жылда чемпиондық пен Кубок.'),
    m(2023, 'Победа в Первой лиге и возвращение в элиту.', 'Бірінші лигадағы жеңіс және элитаға оралу.')] },
  irtysh: { ground: 'irtysh', titles: [1993, 1997, 1999, 2002, 2003], cups: [1998], moments: [
    m(2003, 'Пятое чемпионство, второе подряд.', 'Бесінші чемпиондық, қатарынан екіншісі.'),
    m(2009, 'Кубок страны в Павлодаре: 3:0 в матче с «Ордабасы».', 'Павлодардағы ел Кубогы: «Ордабасымен» матчта 3:0.', 'irtysh-2009')] },
  kairat: { ground: 'kairat', titles: [1992, 2004, 2020, 2024, 2025], cups: [1992, 1997, 2000, 2001, 2003, 2014, 2015, 2017, 2018, 2021], moments: [
    m(2025, '«Селтик» обыгран по пенальти: «Кайрат» впервые в основном этапе Лиги чемпионов.', '«Селтик» пенальтимен ұтылды: «Қайрат» алғаш рет Чемпиондар лигасының негізгі кезеңінде.'),
    m(1992, 'Первый чемпион независимого Казахстана, и сразу с Кубком.', 'Тәуелсіз Қазақстанның алғашқы чемпионы, Кубокпен қоса.', 'kairat-2')] },
  kaspiy: { titles: [], cups: [], moments: [
    m(1996, 'Лучший сезон: четвёртое место и полуфинал Кубка.', 'Үздік маусым: төртінші орын және Кубоктың жартылай финалы.'),
    m(2025, 'Победа в Первой лиге и путёвка в элиту.', 'Бірінші лигадағы жеңіс және элитаға жолдама.')] },
  kyzylzhar: { titles: [], cups: [], moments: [
    m(1999, 'Серебро чемпионата. Через год команда повторит этот успех.', 'Чемпионат күмісі. Бір жылдан кейін команда бұл жетістікті қайталайды.')] },
  okzhetpes: { titles: [], cups: [], moments: [
    m(2026, 'Четвёртое место, столько же очков, сколько у бронзовой «Астаны».', 'Төртінші орын, ұпайы қола алған «Астанамен» тең.'),
    m(2005, 'Кокшетау встречает «Тобол».', 'Көкшетау «Тобылды» қарсы алады.', 'okzhetpes-2005')] },
  ordabasy: { ground: 'ordabasy', titles: [2023, 2026], cups: [2011, 2022, 2026], moments: [
    m(2026, 'Первый в истории клуба дубль: чемпионство и Кубок.', 'Клуб тарихындағы алғашқы дубль: чемпиондық пен Кубок.'),
    m(2023, 'Первое чемпионство в истории клуба.', 'Клуб тарихындағы алғашқы чемпиондық.')] },
  shakhter: { ground: 'shakhter', titles: [2011, 2012], cups: [2013], moments: [
    m(2013, 'Победа над «Селтиком» 2:0 и первый для Казахстана групповой этап Лиги Европы.', '«Селтикті» 2:0 есебімен жеңу және Қазақстан үшін алғашқы Еуропа лигасының топтық кезеңі.'),
    m(2012, 'Второе золото подряд. На фото капитан Андрей Финонченко.', 'Қатарынан екінші алтын. Суретте капитан Андрей Финонченко.', 'shakhter-2012')] },
  tobol: { ground: 'tobol', titles: [2010, 2021], cups: [2007, 2023, 2025], moments: [
    m(2007, 'Кубок Интертото: еврокубковый трофей для Костаная.', 'Интертото кубогы: Қостанайға келген еурокубок жүлдесі.'),
    m(2021, 'Суперкубок в марте, а осенью и чемпионство.', 'Наурызда Суперкубок, күзде чемпиондық.', 'tobol-2021')] },
  turan: { titles: [], cups: [], moments: [
    m(2027, 'Туркестан снова в Премьер-лиге.', 'Түркістан қайтадан Премьер-лигада.')] },
  ulytau: { titles: [], cups: [], moments: [
    m(2024, 'Выход в Премьер-лигу из Первой лиги.', 'Бірінші лигадан Премьер-лигаға шығу.'),
    m(2026, 'Девятое место, а в декабре команду принял Самат Смаков.', 'Тоғызыншы орын, ал желтоқсанда команданы Самат Смақов қабылдады.')] },
  zhenis: { ground: 'astana', titles: [2000, 2001, 2006], cups: [2001, 2002, 2005], moments: [
    m(2001, 'Дубль: чемпионство и Кубок в один год.', 'Дубль: бір жылда чемпиондық пен Кубок.'),
    m(2006, 'Третье золото страны.', 'Елдің үшінші алтыны.')] },
};
