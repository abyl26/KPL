const ZONE = 'Asia/Almaty';
// Не все браузеры знают казахские месяцы и пишут «М03», поэтому названия свои.
const KZ_MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым',
  'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];

function kazakhDate(value) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, day: 'numeric', month: 'numeric' }).formatToParts(value);
  const part = type => Number(parts.find(x => x.type === type).value);
  return `${part('day')} ${KZ_MONTHS[part('month') - 1]}`;
}

export function formatKickoff(iso, lang) {
  const value = new Date(iso);
  return {
    date: lang === 'kz' ? kazakhDate(value)
      : new Intl.DateTimeFormat('ru-RU', { timeZone: ZONE, day: 'numeric', month: 'long' }).format(value),
    day: new Intl.DateTimeFormat('ru-RU', { timeZone: ZONE, day: '2-digit', month: '2-digit' }).format(value),
    time: new Intl.DateTimeFormat('ru-RU', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(value),
  };
}

export function liveMinute(match, now) {
  if (match.status !== 'live') return { kind: 'none', text: '' };
  if (match.period === 'half') return { kind: 'half', text: '' };
  const passed = Math.max(0, Math.floor((now - new Date(match.periodStartedAt)) / 60000));
  const [from, to] = match.period === 'second' ? [45, 90] : [0, 45];
  const minute = from + passed + 1;
  return { kind: 'minute', text: minute > to ? `${to}+'` : `${minute}'` };
}

export function sortForList(matches) {
  return [...matches].sort((a, b) =>
    (b.status === 'live') - (a.status === 'live') || new Date(a.kickoff) - new Date(b.kickoff));
}
