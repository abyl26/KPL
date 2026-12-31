// Тестовый сезон: выдуманные счёт, голы, составы и статистика. В базу не пишется.
import { PLAYERS, roster } from './squads.js';
import { season } from './rating.js';

// До первого настоящего матча сайт показывает тестовый сезон; ?real его выключает, ?demo включает всегда.
export function useSample(search, state) {
  const params = new URLSearchParams(search);
  if (!state || params.has('real')) return false;
  return params.has('demo') || !state.matches.some(m => m.status === 'live' || m.status === 'finished');
}

const PLAYED = 8;
const LIVE_MINUTE = 63;
const SHAPES = ['4-3-3', '4-4-2', '4-2-3-1'];

// Одинаковый матч всегда даёт одинаковые «случайные» числа.
function random(seed) {
  let n = [...seed].reduce((s, c) => Math.imul(s ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return (min, max) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return min + Math.floor(n / 4294967296 * (max - min + 1));
  };
}

function eleven(players, shape, meta) {
  const [df, ...rest] = shape.split('-').map(Number);
  const want = { GK: 1, DF: df, FW: rest.at(-1), MF: 10 - df - rest.at(-1) };
  const picked = Object.entries(want).flatMap(([pos, n]) => players.filter(p => meta[p.id]?.[0] === pos).slice(0, n));
  return [...picked, ...players.filter(p => !picked.includes(p))].slice(0, 11);
}

function play(match, state, meta, until) {
  const roll = random(match.id);
  const events = [], lineups = [], goals = [];
  const add = (type, clubId, playerId, minute, playerInId = null) => events.push({
    id: `demo-${match.id}-${events.length}`, matchId: match.id, type, clubId, playerId, playerInId, minute, createdAt: match.kickoff });
  for (const clubId of [match.homeId, match.awayId]) {
    const squad = state.players.filter(p => p.clubId === clubId);
    const formation = SHAPES[roll(0, 2)];
    const start = squad.length >= 11 ? eleven(squad, formation, meta) : [];
    if (start.length) lineups.push({ id: `${match.id}:${clubId}`, matchId: match.id, clubId, formation, players: start.map(p => p.id) });
    const field = start.slice(1);
    const bench = squad.filter(p => !start.includes(p));
    const total = [0, 0, 1, 1, 1, 2, 2, 3][roll(0, 7)];
    const minutes = Array.from({ length: total }, () => roll(3, until)).sort((a, b) => a - b);
    let scored = 0;
    for (const minute of minutes) {
      // Чаще забивают нападающие и полузащитники: они в конце списка.
      const i = field.length ? Math.max(roll(0, field.length - 1), roll(0, field.length - 1)) : -1;
      const helper = field.length > 1 && roll(0, 2) ? field[(i + roll(1, field.length - 1)) % field.length] : null;
      add('goal', clubId, field[i]?.id ?? null, minute, helper?.id ?? null);
      scored++;
    }
    goals.push(scored);
    for (let k = 0; k < roll(1, 3) && field.length; k++) add('yellow', clubId, field[roll(0, field.length - 1)].id, roll(10, until));
    bench.slice(0, 3).forEach((on, k) => {
      const minute = 58 + k * 9 + roll(0, 4);
      if (minute <= until && field.length) add('sub', clubId, field[field.length - 1 - k].id, minute, on.id);
    });
  }
  const pair = (a, b) => [roll(a, b), roll(a, b)];
  const onTarget = goals.map(g => g + roll(1, 4));
  const possession = roll(38, 62);
  // Оценка: средняя прошлого сезона плюс то, что игрок сделал в этом матче.
  const ratings = {};
  const played = [...lineups.flatMap(l => l.players), ...events.filter(e => e.type === 'sub').map(e => e.playerInId)];
  for (const id of played) {
    const mine = events.filter(e => e.playerId === id), side = events.concat(lineups).find(x => x.clubId && (x.players?.includes(id) || x.playerInId === id && x.type === 'sub'))?.clubId;
    const lead = (goals[0] - goals[1]) * (side === match.homeId ? 1 : -1);
    const value = (season(id) || 6.7) + roll(-6, 6) / 10 + Math.sign(lead) * .2 + mine.filter(e => e.type === 'goal').length * .9
      + events.filter(e => e.type === 'goal' && e.playerInId === id).length * .5 - mine.filter(e => e.type === 'yellow').length * .3;
    ratings[id] = Math.round(Math.max(5, Math.min(10, value)) * 10) / 10;
  }
  return { events, lineups, ratings, stats: {
    possession: [possession, 100 - possession], shots: onTarget.map(n => n + roll(3, 9)), onTarget,
    corners: pair(1, 8), fouls: pair(7, 17), offsides: pair(0, 4) } };
}

export function demoState(source, now = new Date(), meta = PLAYERS) {
  // Ушедшие из клуба в тестовых матчах не играют.
  const state = { ...source, players: roster(source.players) };
  const events = [], lineups = [];
  let live = false;
  const matches = state.matches.map(m => {
    const isLive = !live && Number(m.round) === PLAYED + 1;
    if (!isLive && Number(m.round) > PLAYED) return m;
    live ||= isLive;
    const game = play(m, state, meta, isLive ? LIVE_MINUTE : 90);
    events.push(...game.events);
    lineups.push(...game.lineups);
    return isLive
      ? { ...m, stats: game.stats, ratings: game.ratings, status: 'live', period: 'second', periodStartedAt: new Date(now - (LIVE_MINUTE - 46) * 60000).toISOString() }
      : { ...m, stats: game.stats, ratings: game.ratings, status: 'finished', period: null, periodStartedAt: null };
  });
  const filled = new Set(lineups.map(l => l.id));
  return { ...source, matches, events, lineups: [...lineups, ...(state.lineups ?? []).filter(l => !filled.has(l.id))] };
}
