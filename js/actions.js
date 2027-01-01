const DOUBLE_TAP_MS = 10000;

const upsert = (list, item) => list.some(x => x.id === item.id)
  ? list.map(x => x.id === item.id ? { ...x, ...item } : x)
  : [...list, item];
const remove = (list, id) => list.filter(x => x.id !== id);
const patchMatch = (state, id, patch) =>
  ({ ...state, matches: state.matches.map(m => m.id === id ? { ...m, ...patch } : m) });

const isRepeat = (a, b) => ['matchId', 'type', 'clubId', 'playerId', 'minute'].every(k => a[k] === b[k])
  && Math.abs(Date.parse(a.createdAt) - Date.parse(b.createdAt)) < DOUBLE_TAP_MS;

const findMatch = (state, id) => {
  const match = state.matches.find(m => m.id === id);
  if (!match) throw new Error('Матч не найден');
  return match;
};
// Из какого состояния можно перейти в каждый отрезок матча.
const ALLOWED = {
  first: m => m.status === 'scheduled' || m.status === 'postponed',
  half: m => m.status === 'live' && m.period === 'first',
  // из «окончен» сюда возвращаются, если матч завершили по ошибке
  second: m => (m.status === 'live' && m.period === 'half') || m.status === 'finished',
};
const needLive = match => { if (match.status !== 'live') throw new Error('Матч сейчас не идёт'); };

const handlers = {
  saveMatch(state, match) {
    if (match.homeId === match.awayId) throw new Error('Клуб не может играть сам с собой');
    const old = state.matches.find(m => m.id === match.id);
    if (old && (old.homeId !== match.homeId || old.awayId !== match.awayId)
      && state.events.some(e => e.matchId === match.id)) {
      throw new Error('Нельзя менять клубы: в матче уже есть события');
    }
    const clubs = [match.homeId, match.awayId];
    const lineups = (state.lineups ?? []).filter(l => l.matchId !== match.id || clubs.includes(l.clubId));
    return { ...state, matches: upsert(state.matches, match), lineups };
  },
  removeMatch: (state, { id }) =>
    ({ ...state, matches: remove(state.matches, id), events: state.events.filter(e => e.matchId !== id),
      lineups: (state.lineups ?? []).filter(l => l.matchId !== id) }),
  saveStats(state, { matchId, stats }) {
    findMatch(state, matchId);
    return patchMatch(state, matchId, { stats });
  },
  saveLineup(state, lineup) {
    const match = findMatch(state, lineup.matchId);
    if (![match.homeId, match.awayId].includes(lineup.clubId)) throw new Error('Этот клуб не играет в матче');
    if (lineup.players.some(id => state.players.find(p => p.id === id)?.clubId !== lineup.clubId)) throw new Error('Игрок из другого клуба');
    return { ...state, lineups: upsert(state.lineups ?? [], lineup) };
  },
  removeLineup: (state, { id }) => ({ ...state, lineups: remove(state.lineups ?? [], id) }),
  setAuto(state, { matchId, auto }) {
    findMatch(state, matchId);
    return patchMatch(state, matchId, { auto });
  },
  setPeriod(state, { matchId, period, at }) {
    if (!ALLOWED[period]?.(findMatch(state, matchId))) throw new Error('Сейчас так переключить матч нельзя');
    return patchMatch(state, matchId, { status: 'live', period, periodStartedAt: at });
  },
  setMinute(state, { matchId, minute, at }) {
    const match = findMatch(state, matchId);
    needLive(match);
    if (match.period === 'half') throw new Error('В перерыве минуты нет');
    const passed = Math.max(0, minute - (match.period === 'second' ? 45 : 0) - 1);
    return patchMatch(state, matchId, { periodStartedAt: new Date(Date.parse(at) - passed * 60000).toISOString() });
  },
  finishMatch(state, { matchId }) {
    needLive(findMatch(state, matchId));
    return patchMatch(state, matchId, { status: 'finished', period: null, periodStartedAt: null });
  },
  resetMatch(state, { matchId }) {
    needLive(findMatch(state, matchId));
    return patchMatch(state, matchId, { status: 'scheduled', period: null, periodStartedAt: null });
  },
  addEvent(state, event) {
    const player = state.players.find(p => p.id === event.playerId);
    if (state.events.some(e => e.id === event.id || isRepeat(e, event))) return state;
    if (player && player.clubId !== event.clubId) throw new Error('Игрок из другого клуба');
    return { ...state, events: [...state.events, event] };
  },
  removeEvent: (state, { id }) => ({ ...state, events: remove(state.events, id) }),
  removePlayer: (state, { id }) => ({ ...state, players: remove(state.players, id),
    lineups: (state.lineups ?? []).map(l => l.players.includes(id) ? { ...l, players: l.players.filter(x => x !== id) } : l)
      .filter(l => l.players.length), events: state.events.map(e =>
    e.playerId !== id && e.playerInId !== id ? e
      : { ...e, playerId: e.playerId === id ? null : e.playerId, playerInId: e.playerInId === id ? null : e.playerInId }) }),
  savePlayer: (state, p) => ({ ...state, players: upsert(state.players, p) }),
  saveNews: (state, n) => ({ ...state, news: upsert(state.news, n) }),
  removeNews: (state, { id }) => ({ ...state, news: remove(state.news, id) }),
  saveTransfer: (state, t) => ({ ...state, transfers: upsert(state.transfers, t) }),
  removeTransfer: (state, { id }) => ({ ...state, transfers: remove(state.transfers, id) }),
};

export function applyAction(state, { type, payload }) {
  if (!Object.hasOwn(handlers, type)) throw new Error(`Неизвестное действие: ${type}`);
  return handlers[type](state, payload);
}
