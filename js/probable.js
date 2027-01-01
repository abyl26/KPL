// Вероятный состав: кто чаще начинал последние матчи, а до старта сезона кто больше играл в 2026 году.
import { PLAYERS } from './squads.js';
import { SOFA } from './sofa.js';

const ROLES = ['GK', 'DF', 'MF', 'FW'];

export function probable(state, match, clubId, meta = PLAYERS) {
  const past = state.matches.filter(m => m.status === 'finished' && m.id !== match.id && (m.homeId === clubId || m.awayId === clubId)).sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff));
  const starts = past.slice(0, 5).map(m => state.lineups?.find(l => l.matchId === m.id && l.clubId === clubId)).filter(Boolean);
  // Удалённый в прошлом матче следующий пропускает.
  const banned = new Set(state.events.filter(e => e.type === 'red' && e.matchId === past[0]?.id).map(e => e.playerId));
  const weight = p => starts.filter(l => l.players.includes(p.id)).length * 10000 + (SOFA[p.id]?.[7] ?? 0);
  const squad = state.players.filter(p => p.clubId === clubId && meta[p.id] && !banned.has(p.id)).sort((a, b) => weight(b) - weight(a) || (a.number || 999) - (b.number || 999));
  const formation = starts.find(l => l.formation)?.formation ?? '4-2-3-1';
  const sizes = formation.split('-').map(Number), want = { GK: 1, DF: sizes[0], MF: 10 - sizes[0] - sizes.at(-1), FW: sizes.at(-1) };
  const of = role => squad.filter(p => meta[p.id][0] === role);
  const men = ROLES.flatMap(role => of(role).slice(0, want[role]));
  if (!of('GK').length) return null;
  men.push(...squad.filter(p => !men.includes(p) && meta[p.id][0] !== 'GK').slice(0, 11 - men.length));
  return men.length === 11 ? { id: `probable:${match.id}:${clubId}`, matchId: match.id, clubId, formation, players: men.map(p => p.id), probable: true } : null;
}
