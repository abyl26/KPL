import { openStore } from './store.js';
import { adminView, readForm, createTapGuard } from './admin-views.js';
import { liveMinute } from './time.js';

// Без базы пароля нет: демо-данные меняются только в этом браузере.
const { store, client } = await openStore();
const app = document.getElementById('app');
const message = document.getElementById('message');
const ui = { matchId: null, clubId: null, open: null, editMatchId: null, editPlayerId: null };
const guard = createTapGuard(2000);
const loginForm = '<form id="login"><label>Почта<input name="email" type="email" autocomplete="username"></label>'
  + '<label>Пароль<input name="password" type="password" autocomplete="current-password"></label><button class="primary">Войти</button></form>';
let state = null;
let busy = false;
// Один номер записи на форму до успешного сохранения: повтор после обрыва связи не создаст дубль.
let draftId = crypto.randomUUID();

const fields = () => [...app.querySelectorAll('form[data-kind] [name]:not([type=hidden]):not(button)')];
const keyOf = el => [el.form.dataset.kind, el.form.dataset.key, el.name, el.type === 'checkbox' ? el.value : ''].join('.');

// Перерисовка из уже загруженных данных; набранное в формах сохраняется, кроме отправленной и reset.
function draw(reset = []) {
  const typed = new Map(fields().filter(el => el.dataset.touched && !reset.includes(el.form.dataset.kind))
    .map(el => [keyOf(el), el.type === 'checkbox' ? el.checked : el.multiple ? [...el.selectedOptions].map(o => o.value) : el.value]));
  // Открытые разделы остаются открытыми.
  const open = [...app.querySelectorAll('details[open]')].map(d => d.dataset.section);
  app.innerHTML = adminView(state, ui, new Date());
  for (const section of open) app.querySelector(`details[data-section="${section}"]`)?.setAttribute('open', '');
  for (const el of fields()) {
    if (!typed.has(keyOf(el))) continue;
    const value = typed.get(keyOf(el));
    if (el.type === 'checkbox') el.checked = value;
    else if (el.multiple) [...el.options].forEach(o => { o.selected = value.includes(o.value); });
    else el.value = value;
    el.dataset.touched = '1';
  }
  app.querySelectorAll('form[data-kind=lineup]').forEach(count);
}

const count = form => { form.querySelector('.count b').textContent = form.querySelectorAll('[name=players]:checked').length; };

async function load() {
  if (client && !(await client.auth.getSession()).data.session) { app.innerHTML = loginForm; return; }
  state = await store.load();
  // Состояние автосчёта: без него страница тоже работает.
  const sync = client && (await client.from('sync_state').select('ran_at,ok_at,note').eq('id', 'kff').maybeSingle()).data;
  ui.sync = sync ? { ranAt: sync.ran_at, okAt: sync.ok_at, note: sync.note } : null;
}

async function refresh(reset) {
  await load();
  if (state) draw(reset);
}

const setDisabled = value => app.querySelectorAll('button').forEach(b => { b.disabled = value; });

// Пока идёт отправка, повторные нажатия игнорируются. При ошибке форма не перерисовывается.
async function send(makeAction, reset = []) {
  if (busy) return false;
  busy = true;
  message.textContent = '';
  setDisabled(true);
  let saved = false;
  try {
    await store.apply(makeAction());
    saved = true;
    draftId = crypto.randomUUID();
    await refresh(reset);
  } catch (error) {
    message.textContent = saved ? `Сохранено, но страница не обновилась. ${error.message}` : `Не сохранено. ${error.message}`;
    scrollTo(0, 0);
  } finally {
    busy = false;
    setDisabled(false);
  }
  return saved;
}

app.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  if (form.id === 'login') {
    const { error } = await client.auth.signInWithPassword(Object.fromEntries(new FormData(form)));
    message.textContent = error ? `Не удалось войти. ${error.message}` : '';
    if (!error) refresh().catch(showLoadError);
    return;
  }
  const kind = form.dataset.kind;
  const data = new FormData(form, e.submitter);
  const values = { id: draftId, ...Object.fromEntries(data), clubIds: data.getAll('clubIds'), players: data.getAll('players') };
  if (kind === 'event' && guard.blocked(values.type, Date.now())) {
    message.textContent = 'Повторное нажатие пропущено. Если это второе событие, нажми ещё раз через пару секунд.';
    return;
  }
  ui.open = kind;
  const edited = { match: 'editMatchId', player: 'editPlayerId' }[kind];
  // Отметки состава не сбрасываем: у второй команды они могут быть ещё не сохранены.
  const saved = await send(() => readForm(kind, values), kind === 'lineup' ? [] : [kind]);
  if (!saved) return;
  if (kind === 'event') guard.saved(values.type, Date.now());
  if (edited && ui[edited]) { ui[edited] = null; draw([kind]); }
});

const ASK = { half: 'Перерыв?', second: 'Включить 2-й тайм?', first: 'Начать матч?' };

app.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const matchId = document.getElementById('pick-match')?.value;
  const run = (question, type, payload) => { if (confirm(question)) send(() => ({ type, payload })); };
  if (b.dataset.period) run(ASK[b.dataset.period], 'setPeriod', { matchId, period: b.dataset.period, at: new Date().toISOString() });
  if ('finish' in b.dataset) run('Завершить матч?', 'finishMatch', { matchId });
  if ('reset' in b.dataset) run('Вернуть матч в «не начат»?', 'resetMatch', { matchId });
  if (b.dataset.auto) run(b.dataset.auto === 'on' ? 'Включить автосчёт? События и составы, внесённые вручную, заменятся данными лиги.' : 'Вести этот матч вручную?', 'setAuto', { matchId, auto: b.dataset.auto === 'on' });
  if (b.dataset.remove) run('Удалить?', b.dataset.remove, { id: b.dataset.id });
});

app.addEventListener('input', e => {
  e.target.dataset.touched = '1';
  if (e.target.name === 'players') count(e.target.form);
});

const PICKERS = { 'pick-match': 'matchId', 'pick-club': 'clubId', 'edit-match': 'editMatchId', 'edit-player': 'editPlayerId' };
app.addEventListener('change', e => {
  const key = PICKERS[e.target.id];
  if (!key) { e.target.dataset.touched = '1'; return; }
  ui[key] = e.target.value || null;
  const reset = { 'pick-match': ['event', 'clock'], 'pick-club': [], 'edit-match': ['match'], 'edit-player': ['player'] }[e.target.id];
  if (e.target.id === 'pick-club') app.querySelectorAll('form[data-kind=event] select:not(#pick-club)').forEach(s => delete s.dataset.touched);
  draw(reset);
});

// Минута в форме события идёт вместе с матчем, пока её не поправили руками.
setInterval(() => {
  const field = app.querySelector('form[data-kind=event] [name=minute]');
  const match = state?.matches.find(m => m.id === document.getElementById('pick-match')?.value);
  if (field && match && !field.dataset.touched) field.value = parseInt(liveMinute(match, new Date()).text, 10) || '';
}, 5000);

const showLoadError = error => { message.textContent = `Не загрузилось. ${error.message}`; };
refresh().catch(showLoadError);
