// Живые обновления: канал к базе, который сам замечает обрыв и подключается заново.
const RETRY = [1000, 2000, 4000, 8000, 15000];
const JOIN_WAIT = 10000, BEAT = 20000, BEAT_WAIT = 8000;
const GAME = ['matches', 'events', 'lineups'];

export function createLive({ url, key, onTables, Socket = WebSocket, random = Math.random }) {
  const address = `${url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(key)}&vsn=1.0.0`;
  let socket = null, ready = false, tries = 0, ref = 1, beat = null, timer = null, retry = null;
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

  function drop() {
    const old = socket;
    socket = null; ready = false; beat = null;
    clearTimeout(timer); clearTimeout(retry);
    try { old?.close(); } catch { /* уже закрыт */ }
    // Разброс, чтобы после сбоя все посетители не пришли в одну секунду.
    retry = setTimeout(connect, RETRY[Math.min(tries++, RETRY.length - 1)] * (.75 + random() / 2));
  }

  function ping() {
    beat = String(++ref);
    socket.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: beat }));
    later(drop, BEAT_WAIT);
  }

  function connect() {
    clearTimeout(retry);
    let own;
    try { own = socket = new Socket(address); } catch { return drop(); }
    later(drop, JOIN_WAIT);
    own.onopen = () => own.send(JSON.stringify({ topic: 'realtime:kpl', event: 'phx_join', ref: '1',
      payload: { config: { postgres_changes: [{ event: '*', schema: 'public' }] } } }));
    // Закрытие старого канала не должно трогать новый.
    own.onclose = () => { if (own === socket) drop(); };
    own.onmessage = ({ data }) => {
      if (own !== socket) return;
      const { event, ref: answer, payload } = JSON.parse(data);
      if (event === 'postgres_changes') return onTables([payload.data.table]);
      if (event === 'phx_error' || event === 'phx_close' || payload?.status === 'error') return drop();
      if (event === 'system' && payload.extension === 'postgres_changes' && !ready) {
        ready = true; tries = 0;
        later(ping, BEAT);
        // Пока связи не было, гол мог пройти мимо.
        onTables(GAME);
      }
      if (event === 'phx_reply' && beat && answer === beat) { beat = null; later(ping, BEAT); }
    };
  }

  connect();
  return {
    up: () => ready,
    stop() { const old = socket; socket = null; ready = false; clearTimeout(timer); clearTimeout(retry); old?.close(); },
    // Телефон проснулся или вернулся интернет: не ждём, а сразу проверяем связь.
    wake() {
      if (!socket) { tries = 0; connect(); } else if (ready && !beat) ping();
    },
  };
}

// Как часто перечитывать счёт обычным запросом: без живой связи в день матча каждые 10 секунд.
export function pollEvery(state, up, now) {
  if (!state) return 10000;
  const day = x => Math.floor((new Date(x).getTime() + 5 * 3600000) / 86400000);
  const live = state.matches.some(m => m.status === 'live');
  const today = live || state.matches.some(m => m.status === 'scheduled' && day(m.kickoff) === day(now));
  return up ? live ? 60000 : 300000 : today ? 10000 : 60000;
}

// Обновления строго по одному: иначе старый ответ затирает новый, а гол показывается дважды.
// Без списка таблиц обновляется всё.
export function oneAtATime(load) {
  let busy = null, waiting = null, all = false;
  return function run(names) {
    if (busy) {
      if (names) { waiting ??= new Set(); names.forEach(n => waiting.add(n)); } else all = true;
      return busy;
    }
    busy = Promise.resolve(load(names)).catch(() => {}).then(() => {
      busy = null;
      if (!waiting && !all) return;
      const next = all ? undefined : [...waiting];
      waiting = null; all = false;
      run(next);
    });
    return busy;
  };
}
