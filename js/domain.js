const SCORING = ['goal', 'penalty', 'own_goal'];

export function score(match, events) {
  const result = { home: 0, away: 0 };
  for (const e of events) {
    if (e.matchId !== match.id || !SCORING.includes(e.type)) continue;
    const byHome = e.clubId === match.homeId;
    // Автогол засчитывается сопернику.
    const forHome = e.type === 'own_goal' ? !byHome : byHome;
    result[forHome ? 'home' : 'away'] += 1;
  }
  return result;
}

// Порядок при равенстве очков временный: проверить по регламенту КПЛ перед запуском.
function compareRows(a, b, names) {
  return b.points - a.points || b.gd - a.gd || b.gf - a.gf
    || names.get(a.clubId).localeCompare(names.get(b.clubId), 'ru');
}

export function standings(clubs, matches, events) {
  const rows = new Map(clubs.map(c => [c.id,
    { clubId: c.id, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 }]));
  for (const match of matches) {
    if (match.status !== 'finished') continue;
    const { home, away } = score(match, events);
    for (const [clubId, gf, ga] of [[match.homeId, home, away], [match.awayId, away, home]]) {
      const row = rows.get(clubId);
      if (!row) continue;
      row.played += 1;
      row.gf += gf;
      row.ga += ga;
      row.gd = row.gf - row.ga;
      if (gf > ga) { row.won += 1; row.points += 3; }
      else if (gf === ga) { row.drawn += 1; row.points += 1; }
      else row.lost += 1;
    }
  }
  const names = new Map(clubs.map(c => [c.id, c.name.ru]));
  return [...rows.values()].sort((a, b) => compareRows(a, b, names));
}

const byKickoff = (a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff);
const plays = (m, id) => m.homeId === id || m.awayId === id;

// Последние пять результатов клуба, от старого к новому.
export function form(clubId, matches, events) {
  return matches.filter(m => m.status === 'finished' && plays(m, clubId)).sort(byKickoff).slice(-5).map(m => {
    const { home, away } = score(m, events);
    const diff = m.homeId === clubId ? home - away : away - home;
    return diff > 0 ? 'W' : diff < 0 ? 'L' : 'D';
  });
}

export function scorers(events, players) {
  const rows = new Map();
  for (const e of events) {
    if (e.type !== 'goal' && e.type !== 'penalty') continue;
    const player = players.find(p => p.id === e.playerId);
    if (!player) continue;
    const row = rows.get(player.id) ?? { player, goals: 0, penalties: 0 };
    row.goals += 1;
    if (e.type === 'penalty') row.penalties += 1;
    rows.set(player.id, row);
  }
  return [...rows.values()].sort((a, b) => b.goals - a.goals || a.penalties - b.penalties
    || a.player.name.localeCompare(b.player.name, 'ru'));
}

// Сыгранные встречи тех же двух клубов, сначала новые.
export function headToHead(matches, match) {
  return matches.filter(m => m.id !== match.id && m.status === 'finished'
    && plays(m, match.homeId) && plays(m, match.awayId)).sort((a, b) => byKickoff(b, a));
}
