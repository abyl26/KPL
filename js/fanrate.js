// Оценки болельщиков: после матча каждый ставит баллы один раз с устройства.
import { rate } from './rating.js';
import { themeStyle } from './themes.js';
import { face } from './report.js';
import { escapeHtml as h } from './views.js';
import { t } from './i18n.js';

export function onPitch(state, match) {
  const start = state.lineups.filter(l => l.matchId === match.id).flatMap(l => l.players);
  const came = state.events.filter(e => e.matchId === match.id && e.type === 'sub').map(e => e.playerInId);
  const order = id => id === match.homeId ? 0 : 1;
  return [...new Set([...start, ...came])].map(id => state.players.find(p => p.id === id)).filter(Boolean)
    .sort((a, b) => order(a.clubId) - order(b.clubId));
}

export function createFanRatings(url, key, { fetch: get = (...a) => fetch(...a), storage = localStorage, uuid = () => crypto.randomUUID() } = {}) {
  const headers = { apikey: key }, mark = id => `kpl-rated-${id}`;
  const saved = k => { try { return storage.getItem(k); } catch { return null; } };
  return {
    sent: id => saved(mark(id)) !== null,
    async totals(id) {
      const res = await get(`${url}/rest/v1/fan_rating_totals?select=*&match_id=eq.${encodeURIComponent(id)}`, { headers });
      if (!res.ok) throw new Error(`totals: ${res.status}`);
      return Object.fromEntries((await res.json()).map(r => [r.player_id, { mark: Number(r.mark), n: r.n, best: r.best }]));
    },
    async send(id, marks, best) {
      if (saved(mark(id)) !== null) return;
      const voter = saved('kpl-voter') ?? uuid();
      const body = Object.entries(marks).map(([player_id, n]) => ({ match_id: id, voter, player_id, mark: n, best: player_id === best }));
      const res = await get(`${url}/rest/v1/fan_ratings`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(body) });
      // 409: оценки с этого устройства уже записаны.
      if (!res.ok && res.status !== 409) throw new Error(`rate: ${res.status}`);
      storage.setItem('kpl-voter', voter);
      storage.setItem(mark(id), '1');
    },
  };
}

// Для тестового сезона: выдуманные итоги рядом с выдуманными оценками матча, в базу не пишутся.
export const sampleTotals = match => Object.fromEntries(Object.entries(match.ratings ?? {}).map(([id, n], i) =>
  [id, { mark: Math.min(10, Math.max(1, Math.round((n + ((i * 7) % 9 - 4) / 10) * 10) / 10)), n: 40 + i % 5, best: Math.max(0, Math.round((n - 6.8) * 14)) }]));

export function fanRateView(state, match, totals, sent, lang) {
  const list = onPitch(state, match);
  if (!list.length) return '';
  const known = list.filter(p => totals[p.id]?.n).sort((a, b) => totals[b.id].best - totals[a.id].best || totals[b.id].mark - totals[a.id].mark);
  const side = id => `<h4>${h(state.clubs.find(c => c.id === id)?.name[lang] ?? '')}</h4><ul style="${themeStyle(id)}">${list.filter(p => p.clubId === id).map(p => sent
    ? `<li>${face(p.id)}<span>${h(p.name)}</span>${totals[p.id]?.n ? rate(totals[p.id].mark) : '–'}</li>`
    : `<li>${face(p.id)}<span>${h(p.name)}</span><button type="button" class="top-man" data-best="${h(p.id)}" aria-pressed="false" aria-label="${t('fanBest', lang)}: ${h(p.name)}">★</button><output>–</output><input type="range" min="1" max="10" step="0.5" value="6" data-mark="${h(p.id)}" aria-label="${t('markShort', lang)}: ${h(p.name)}"></li>`).join('')}</ul>`;
  const [ace] = known, votes = Math.max(0, ...known.map(p => totals[p.id].n));
  const hero = ace && sent ? `<a class="fan-best" href="#/player/${h(ace.id)}" style="${themeStyle(ace.clubId)}">${face(ace.id)}<span><small>${t('fanBest', lang)}</small><b>${h(ace.name)}</b></span>${rate(totals[ace.id].mark)}</a>` : '';
  return `<section class="fan-rate" data-match="${h(match.id)}"><h3>${t('fanTitle', lang)}</h3><p class="note">${sent ? t('fanVotes', lang).replace('{n}', votes) : t('fanHint', lang)}</p>${hero}<div>${[match.homeId, match.awayId].map(id => `<section>${side(id)}</section>`).join('')}</div>`
    + `${sent ? '' : `<button type="button" class="go" data-send="${h(match.id)}" disabled>${t('fanSend', lang)}</button>`}</section>`;
}
