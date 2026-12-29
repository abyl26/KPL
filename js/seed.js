// Демо-данные: игроки, счёт, новости и трансферы выдуманы.
const club = (id, ru, kz, short, color) => ({ id, name: { ru, kz }, short, color });
const clubs = [
  club('kairat', 'Кайрат', 'Қайрат', 'КАЙ', '#f4c20d'),
  club('aktobe', 'Актобе', 'Ақтөбе', 'АКТ', '#e53935'),
  club('astana', 'Астана', 'Астана', 'АСТ', '#29b6f6'),
  club('ordabasy', 'Ордабасы', 'Ордабасы', 'ОРД', '#1e63d6'),
];
const names = ['Демо-Ахметов', 'Демо-Серик', 'Демо-Омаров', 'Демо-Нурлан', 'Демо-Касым'];
const players = clubs.flatMap(c => names.map((name, i) =>
  ({ id: `${c.id}-${i}`, clubId: c.id, number: [1, 4, 8, 9, 11][i], name })));
const match = (id, round, kickoff, homeId, awayId, status) =>
  ({ id, round, kickoff, homeId, awayId, status, period: null, periodStartedAt: null });
const goal = (id, matchId, clubId, playerId, minute) =>
  ({ id, matchId, type: 'goal', clubId, playerId, playerInId: null, minute, createdAt: '2027-03-06T13:00:00.000Z' });

export const seed = {
  clubs,
  players,
  matches: [
    match('m1', 1, '2027-03-06T13:00:00Z', 'kairat', 'aktobe', 'finished'),
    match('m2', 1, '2027-03-07T11:00:00Z', 'astana', 'ordabasy', 'finished'),
    match('m3', 2, '2027-03-13T13:00:00Z', 'aktobe', 'astana', 'scheduled'),
    match('m4', 2, '2027-03-14T11:00:00Z', 'ordabasy', 'kairat', 'scheduled'),
  ],
  lineups: [],
  events: [
    goal('e1', 'm1', 'kairat', 'kairat-3', 14),
    goal('e2', 'm1', 'aktobe', 'aktobe-4', 40),
    goal('e3', 'm1', 'kairat', 'kairat-4', 77),
  ],
  news: [{ id: 'n1', lang: 'ru', title: 'Демо: пример новости', body: 'Здесь будет короткая заметка своими словами.', sourceUrl: 'https://example.com', publishedAt: '2027-03-01T09:00:00Z' }],
  transfers: [{ id: 't1', playerName: 'Демо-Касым', from: 'Актобе', to: 'Кайрат', clubIds: ['aktobe', 'kairat'], date: '2027-02-20', sourceUrl: 'https://example.com' }],
};
