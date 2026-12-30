// Прогнозы болельщиков: кто победит. Один голос с устройства.
import { t } from './i18n.js';

const PICKS = [['home', 'pickHome'], ['draw', 'pickDraw'], ['away', 'pickAway']];

export function createVotes(url, key, { fetch: get = (...a) => fetch(...a), storage = localStorage, uuid = () => crypto.randomUUID() } = {}) {
  const headers = { apikey: key };
  const saved = k => { try { return storage.getItem(k); } catch { return null; } };
  return {
    mine: matchId => saved(`kpl-vote-${matchId}`),
    async counts(matchId) {
      const res = await get(`${url}/rest/v1/prediction_counts?select=*&match_id=eq.${encodeURIComponent(matchId)}`, { headers });
      if (!res.ok) throw new Error(`counts: ${res.status}`);
      return Object.fromEntries((await res.json()).map(r => [r.pick, r.n]));
    },
    async cast(matchId, pick) {
      if (saved(`kpl-vote-${matchId}`)) return;
      const voter = saved('kpl-voter') ?? uuid();
      const res = await get(`${url}/rest/v1/predictions`, { method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ match_id: matchId, voter, pick }) });
      // 409: этот голос уже записан раньше.
      if (!res.ok && res.status !== 409) throw new Error(`vote: ${res.status}`);
      storage.setItem('kpl-voter', voter);
      storage.setItem(`kpl-vote-${matchId}`, pick);
    },
  };
}

export function voteView(matchId, counts, mine, lang) {
  const total = PICKS.reduce((s, [k]) => s + (counts[k] ?? 0), 0);
  const items = PICKS.map(([k, label]) => {
    if (!mine) return `<button type="button" data-pick="${k}">${t(label, lang)}</button>`;
    const share = total ? Math.round((counts[k] ?? 0) / total * 100) : 0;
    return `<span class="${k === mine ? 'mine' : ''}"><b>${share}%</b>${t(label, lang)}</span>`;
  }).join('');
  return `<section class="vote" data-match="${matchId}"><h3>${t('whoWins', lang)}</h3><div>${items}</div></section>`;
}
