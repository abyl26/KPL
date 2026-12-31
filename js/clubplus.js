// Дополнения к странице клуба: лидеры, переходы и новости.
import { ranking } from './domain.js';
import { SOFA } from './sofa.js';
import { PLAYERS } from './squads.js';
import { deep } from './deep.js';
import { best, rate, season } from './rating.js';
import { face } from './report.js';
import { cover, pictured } from './covers.js';
import { clubNews } from './home.js';
import { formatKickoff } from './time.js';
import { crest, escapeHtml as h } from './views.js';
import { t } from './i18n.js';

// Голы и передачи берём из идущего сезона, а до его начала из прошлого.
export function clubLeaders(state, id) {
  const own = state.players.filter(p => p.clubId === id), top = value => own.filter(value).sort((a, b) => value(b) - value(a))[0];
  const goal = e => (e.type === 'goal' || e.type === 'penalty'), now = pick => ranking(state.events, own, pick, 1)[0];
  const scorer = now(e => goal(e) && e.playerId), helper = now(e => goal(e) && e.playerInId);
  const past = i => { const p = top(x => SOFA[x.id]?.[i]); return p && { player: p, value: SOFA[p.id][i], last: true }; };
  const [star] = best(own, 450), rich = top(p => deep(p.id)?.value), young = top(p => PLAYERS[p.id]?.[1] && 100 - PLAYERS[p.id][1]), old = top(p => PLAYERS[p.id]?.[1]);
  return [['whoScores', scorer ? { player: scorer.player, value: scorer.n } : past(8)], ['whoAssists', helper ? { player: helper.player, value: helper.n } : past(9)],
    ['whoBest', star && { player: star, value: season(star.id), mark: true, last: true }], ['whoPrice', rich && { player: rich, value: deep(rich.id).value, money: true }],
    ['whoYoung', young && { player: young, value: PLAYERS[young.id][1], years: true }], ['whoOld', old && old !== young && { player: old, value: PLAYERS[old.id][1], years: true }]]
    .filter(([, x]) => x).map(([key, x]) => ({ key, ...x }));
}

export function leadersView(state, id, lang, title) {
  const list = clubLeaders(state, id);
  if (!list.length) return '';
  const show = x => x.mark ? rate(x.value) : `<b>${x.money ? x.value >= 1e6 ? `€${(x.value / 1e6).toFixed(1).replace('.', ',')} ${t('mln', lang)}` : `€${Math.round(x.value / 1000)} ${t('ths', lang)}` : x.value}${x.years ? ` ${t('years', lang)}` : ''}</b>`;
  return `${title}<ul class="who">${list.map(x => `<li><a href="#/player/${h(x.player.id)}">${face(x.player.id)}<span><small>${t(x.key, lang)}${x.last ? ', 2026' : ''}</small>${h(x.player.name)}</span>${show(x)}</a></li>`).join('')}</ul>`;
}

export function movesView(state, id, lang) {
  const club = state.clubs.find(c => c.id === id), is = name => name === club.name.ru || name === club.name.kz;
  const list = [...new Map(state.transfers.filter(x => x.clubIds.includes(id)).map(x => [`${x.playerName}|${x.to}`, x])).values()].sort((a, b) => b.date.localeCompare(a.date));
  const side = (key, rows, other) => rows.length ? `<section><h4>${t(key, lang)} <em>${rows.length}</em></h4><ul>${rows.slice(0, 5).map(x => {
    const p = state.players.find(q => q.name === x.playerName), name = x[other], c = state.clubs.find(k => k.name.ru === name || k.name.kz === name);
    return `<li>${c ? crest(c) : '<i class="spot"></i>'}<span>${p ? `<a href="#/player/${h(p.id)}">${h(x.playerName)}</a>` : h(x.playerName)}<small>${c ? h(c.name[lang]) : /^[\s—–-]*$/.test(name) ? t(other === 'from' ? 'arrived' : 'moved', lang) : h(name)}</small></span><time>${h(formatKickoff(`${x.date}T12:00:00Z`, lang).date)}</time></li>`;
  }).join('')}</ul></section>` : '';
  const html = side('incoming', list.filter(x => is(x.to)), 'from') + side('outgoing', list.filter(x => !is(x.to)), 'to');
  return html ? `<h3>${t('transfers', lang)}</h3><div class="ins-outs">${html}</div><a class="more" href="#/transfers/${h(id)}">${t('allMoves', lang)}</a>` : '';
}

export function clubNewsView(state, id, lang) {
  const list = clubNews(state, id).slice(0, 3);
  return list.length ? `<h3>${t('news', lang)}</h3><div class="club-news">${list.map(n => `<a href="#/news"${pictured(n, state) ? '' : ' class="bare"'}>${pictured(n, state) ? cover(n, state) : ''}<span><b>${h(n.title)}</b><small>${h(formatKickoff(n.publishedAt, lang).date)}</small></span></a>`).join('')}</div>` : '';
}
