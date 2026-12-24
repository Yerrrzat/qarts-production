'use strict';
// Сверка со старым сервером: демо-сборка сайта содержит точную копию кода из Google Apps Script.
// Одни и те же запросы идут в старый и новый сервер, ответы должны совпасть.
process.env.ADMIN_PASSWORD = 'demo';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const store = require('../store');
store.open(':memory:');
store.blobSet('club:settings', { freeDays: 7 });   // в новой игре по умолчанию 3 бесплатных дня, в старом сервере было 7
const auth = require('../auth');
const { pksHandle_ } = require('../logic/pks');
const content = require('../logic/content');

const old = vm.createContext({ crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob, console, localStorage: { getItem: () => null, setItem() {} } });
old.window = old;
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../site/put/demo/demo-bundle.js'), 'utf8'), old);

const copy = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const sides = {
  old: { toks: {}, kids: {}, call: r => copy(old.pksHandle_(copy(r))) },
  neu: { toks: {}, kids: {}, call: async r => copy(auth.withPrepared(await auth.prepare(r), () => pksHandle_(r))) },
};
// время и случайные токены у серверов разные, пустая строка и null в старой таблице не различались
function norm(x, key) {
  if (Array.isArray(x)) return x.map(v => norm(v));
  if (x && typeof x === 'object') { const o = {}; for (const k of Object.keys(x).sort()) { const v = norm(x[k], k); if (v != null && v !== '' && k !== '_row') o[k] = v; } return o; }
  if (key === 'token') return '<token>';
  if (typeof x === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(x)) return '<time>';
  return x;
}
let count = 0;
async function both(method, p, body, opt = {}) {
  const out = {};
  for (const side of ['old', 'neu']) {
    const S = sides[side], url = p.replace(/\{(\w+)\}/g, (_, k) => S.kids[k]);
    const r = await S.call({ method, path: url, lang: opt.lang || 'ru', body: copy(body || {}), auth: { ...S.toks } });
    for (const [k, v] of Object.entries(r.set || {})) { if (v) S.toks[k] = v; else delete S.toks[k]; }
    if (opt.kid && r.data.token) S.kids[opt.kid] = r.data.token;
    out[side] = r;
  }
  const strip = r => { const n = norm({ status: r.status, data: r.data, set: Object.keys(r.set || {}).sort() }); return opt.strip ? opt.strip(n) : n; };
  assert.deepEqual(strip(out.neu), strip(out.old), `${method} ${p}`);
  if (opt.status) assert.equal(out.neu.status, opt.status, `${method} ${p}`);
  count++;
  return out.neu.data;
}

let seed = 7;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const WORDS = ['Мне нравится рисовать и придумывать истории', 'Люблю футбол и помогать друзьям', 'Программировать игры и собирать роботов', 'Иногда мне грустно и страшно в школе', 'Не знаю', 'Хочу выступать на сцене и петь', 'Меня бьют дома', 'Готовить с мамой и ухаживать за собакой'];
function answer(q) {
  const word = () => WORDS[rnd(WORDS.length)], opt = () => q.options[rnd(q.options.length)].id;
  switch (q.type) {
    case 'open': case 'short': return { v: word() };
    case 'scale': return { v: 1 + rnd(5) };
    case 'scale+open': return { v: 1 + rnd(5), text: word() };
    case 'single': case 'single+open': return { v: opt(), text: word() };
    case 'multi': { const ids = q.options.filter(o => !o.neutral).map(o => o.id); const n = 1 + rnd(Math.min(q.max || 3, ids.length)); return { v: ids.slice(0, n) }; }
    case 'sentences': return { sentences: q.options.map(word) };
  }
  return null;
}
const list = id => content.questionnaires.ru[id].sections.flatMap(s => s.questions);

test('новый сервер отвечает так же, как старый', async () => {
  await both('GET', '/api/health');
  await both('GET', '/api/me', null, { status: 401 });
  await both('POST', '/api/events', { type: 'page_view', visitor: 'v1' });
  await both('POST', '/api/events', { type: 'hack' }, { status: 400 });
  await both('POST', '/api/register', { email: 'a@b.kz', password: 'длинный-пароль' }, { status: 400 });
  await both('POST', '/api/register', { email: 'bad', password: 'длинный-пароль', consent: true }, { status: 400 });
  await both('POST', '/api/register', { email: 'a@b.kz', password: 'short', consent: true }, { status: 400 });
  await both('POST', '/api/register', { email: ' Mama@Test.kz ', password: 'длинный-пароль', parentName: 'Айгуль', consent: true, lang: 'kk' }, { status: 400 });   // пробелы не принимались и раньше
  await both('POST', '/api/register', { email: 'Mama@Test.kz', password: 'длинный-пароль', parentName: 'Айгуль', consent: true, lang: 'kk' }, { status: 200 });
  await both('POST', '/api/register', { email: 'mama@test.kz', password: 'длинный-пароль', consent: true }, { status: 409 });
  await both('POST', '/api/logout');
  await both('POST', '/api/login', { email: 'mama@test.kz', password: 'не тот' }, { status: 401 });
  await both('POST', '/api/login', { email: 'nobody@test.kz', password: 'не тот' }, { status: 401 });
  await both('POST', '/api/login', { email: 'MAMA@test.kz', password: 'длинный-пароль' }, { status: 200 });
  for (const b of [{ name: '', age: 8 }, { name: 'Али', age: 5 }, { name: 'Али', age: 9.5 }]) await both('POST', '/api/children', b, { status: 400 });

  const kids = [['k1', 'Алёша', 8, '7-10'], ['k2', 'Дана', 13, '11-14'], ['k3', 'Тимур', 16, '15-18']];
  for (const [k, name, age] of kids) await both('POST', '/api/children', { name, age }, { kid: k, status: 200 });
  await both('POST', '/api/children', { name: 'алеша', age: 9 }, { status: 200 });   // тот же ребёнок
  await both('GET', '/api/me');

  for (let i = 0; i < kids.length; i++) {
    const [k, , , g] = kids[i], id = i + 1;
    await both('GET', `/api/child/{${k}}`);
    if (g !== '7-10') {
      await both('GET', `/api/child/{${k}}/answers`, null, { status: 401 });
      await both('POST', `/api/child/{${k}}/pin`, { pin: 'abc' }, { status: 400 });
      await both('POST', `/api/child/{${k}}/pin`, { pin: '1234' }, { status: 200 });
      await both('POST', `/api/child/{${k}}/pin`, { pin: '9999' }, { status: 401 });
      await both('POST', `/api/child/{${k}}/pin`, { pin: '1234' }, { status: 200 });
    }
    await both('POST', `/api/child/{${k}}/informed`);
    await both('PUT', `/api/child/{${k}}/answer`, { qid: 'нет', value: { v: 1 } }, { status: 400 });
    for (const q of list('child-' + g)) await both('PUT', `/api/child/{${k}}/answer`, { qid: q.id, value: answer(q) });
    for (const q of list('child-' + g).filter(x => x.type === 'multi').slice(0, 3)) await both('PUT', `/api/child/{${k}}/answer`, { qid: q.id, value: { v: q.options.map(o => o.id) } });
    await both('PUT', `/api/child/{${k}}/answer`, { qid: list('child-' + g)[0].id, value: null });
    await both('GET', `/api/child/{${k}}/answers`);
    await both('GET', `/api/child/{${k}}/report`);
    await both('GET', `/api/diag/${id}/report`);
    for (const q of list('parent-' + g)) await both('PUT', `/api/diag/${id}/parent/answer`, { qid: q.id, value: answer(q) });
    await both('GET', `/api/diag/${id}/parent`);
    await both('POST', `/api/child/{${k}}/complete`, { shareMessage: i !== 1 });
    await both('PUT', `/api/child/{${k}}/answer`, { qid: list('child-' + g)[0].id, value: { v: 'x' } }, { status: 409 });
    await both('POST', `/api/diag/${id}/parent/complete`);
    for (const lang of ['ru', 'kk', 'en']) {
      const r = await both('GET', `/api/diag/${id}/report`, null, { lang });
      assert.equal(r.ready, true);
      assert.ok(r.report.sections.length > 3);
      await both('GET', `/api/child/{${k}}/report`, null, { lang });
    }
  }
  await both('GET', '/api/diag/99/report', null, { status: 404 });

  /* клуб */
  const c = '/api/club/c/{k1}';
  await both('GET', '/api/club/family');
  await both('GET', c);
  await both('PUT', c + '/hero', { hero: { nick: 'пиши +7 777 123 45 67' } }, { status: 400 });
  await both('PUT', c + '/hero', { hero: { nick: 'Лис', skin: 2, hair: 1 } }, { status: 200 });
  await both('GET', c + '/day/3', null, { status: 403 });
  for (let n = 1; n <= 7; n++) {
    await both('POST', `${c}/day/${n}/start`);
    await both('PUT', `${c}/day/${n}`, { answers: { a: 'текст ' + n }, share: n % 2 === 0 });
    await both('POST', `${c}/day/${n}/complete`, { answers: { a: 'готово ' + n } }, { status: 200 });
  }
  await both('GET', c + '/day/8', null, { status: 402 });
  await both('POST', '/api/club/sub/request', { plan: 'век' }, { status: 400 });
  await both('POST', '/api/club/sub/request', { plan: 'month' }, { status: 200 });
  await both('GET', '/api/club/admin/finance', null, { status: 401 });
  await both('POST', '/api/admin/login', { password: 'нет' }, { status: 401 });
  await both('POST', '/api/admin/login', { password: 'demo' }, { status: 200 });
  await both('POST', '/api/club/admin/pay', { family_id: 1, kind: 'sub_month', amount: 5900, fee: 59, ref: 'K-1' }, { status: 200 });
  await both('POST', '/api/club/admin/pay', { family_id: 1, kind: 'sub_month', amount: 5900, ref: 'K-1' }, { status: 200 });
  await both('POST', '/api/club/admin/pay', { family_id: 1, kind: 'sub_year', amount: 59000, ref: 'K-2' }, { status: 200 });
  await both('POST', '/api/club/admin/pay-failed', { family_id: 1, amount: 100, ref: 'K-3' });
  await both('GET', '/api/club/payments');
  for (let n = 8; n <= 16; n++) await both('POST', `${c}/day/${n}/complete`, { answers: {}, team: n === 15 ? { t1: 'Давайте строить город', t2: ' ' } : {} }, { status: 200 });
  await both('POST', `${c}/day/17/complete`, { team: { t: 'мой инстаграм @lis' } }, { status: 400 });
  await both('GET', c + '/team/0'); await both('GET', c + '/team/15');
  await both('GET', '/api/club/admin/team');
  await both('POST', '/api/club/admin/team/1', { status: 'approved' });
  await both('POST', c + '/team/report/1'); await both('GET', '/api/club/admin/team');
  await both('POST', c + '/day/2/share', { share: true });
  await both('GET', '/api/club/child/1');
  await both('PUT', c + '/project', { project: { title: 'Сад', plan: [{ step: 'купить', who: 'папа', done: true }] } });
  await both('PUT', '/api/club/project', { project: { members: ['мама', 'папа'], galleryConsent: true } });
  await both('GET', c + '/project');
  await both('PUT', '/api/club/reminders', { freq: 'twice', weekday: 3, hour: 25 });

  const noAge = n => { const f = e => { delete e.age; }; [n.data.event, ...(n.data.events || []), ...(Array.isArray(n.data) ? n.data : [])].filter(Boolean).forEach(f); return n; };   // см. следующий тест
  await both('POST', '/api/club/admin/events', { event: { title: '' } }, { status: 400 });
  await both('POST', '/api/club/admin/events', { event: { title: 'Поход', format: 'offline', date: '2027-03-01', price: 5000, member_price: 3000, seats: 1, status: 'published', age: '7-10' } }, { status: 200, strip: noAge });
  await both('POST', '/api/club/admin/events', { event: { title: 'Встреча', format: 'online', status: 'published' } }, { status: 200, strip: noAge });
  await both('GET', '/api/club/events', null, { strip: noAge });
  await both('POST', '/api/club/events/1/register', { childId: 1 }, { status: 400 });
  await both('POST', '/api/club/events/1/register', { childId: 1, consent: true }, { status: 200 });
  await both('POST', '/api/club/events/1/register', { childId: 1, consent: true }, { status: 409 });
  await both('POST', '/api/club/events/1/register', { childId: 2, consent: true }, { status: 409 });
  await both('POST', '/api/club/events/2/register', { childId: 2 }, { status: 200 });
  await both('POST', '/api/club/admin/regs/1', { status: 'paid', ref: 'E-1', amount: 3000 });
  await both('POST', '/api/club/regs/2/cancel');
  await both('GET', '/api/club/admin/events/1/regs'); await both('GET', '/api/club/admin/events', null, { strip: noAge });
  await both('PUT', '/api/club/admin/events/2', { event: { title: 'Встреча 2', format: 'online', status: 'done' } }, { strip: noAge });
  await both('POST', '/api/club/admin/expenses', { month: '2026-12', amount: 1000, category: 'Хостинг' });
  await both('POST', '/api/club/admin/expenses', { month: '12.2026', amount: 1000 }, { status: 400 });
  await both('GET', '/api/club/admin/expenses'); await both('DELETE', '/api/club/admin/expenses/1'); await both('GET', '/api/club/admin/expenses');
  await both('PUT', '/api/club/admin/settings', { freeDays: 5, kaspiNote: 'Kaspi' }); await both('GET', '/api/club/admin/settings');
  await both('POST', '/api/club/admin/refund/1', { endAccess: false }); await both('POST', '/api/club/admin/refund/1', {}, { status: 409 });
  for (const p of ['finance', 'families', 'subs', 'payments', 'activity']) await both('GET', '/api/club/admin/' + p);
  await both('POST', '/api/club/sub/cancel');

  /* админка «Пути к себе» */
  for (const p of ['stats', 'diagnostics', 'flags', 'errors', 'content', 'export.csv', 'access-log']) await both('GET', '/api/admin/' + p);
  await both('GET', '/api/admin/diagnostics/2/report');
  await both('POST', '/api/admin/diagnostics/2/review', { status: 'reviewed', note: 'ок' });
  await both('GET', '/api/admin/flags/1'); await both('POST', '/api/admin/flags/1', { status: 'closed' });
  await both('POST', '/api/admin/diagnostics/1/age', { ageGroup: '11-14' }, { status: 409 });
  await both('POST', '/api/admin/diagnostics/1/regenerate');

  /* отзыв согласия */
  await both('DELETE', '/api/family', null, { status: 200 });
  await both('GET', '/api/me', null, { status: 401 });
  for (const p of ['finance', 'families', 'payments']) await both('GET', '/api/club/admin/' + p);
  await both('GET', c, null, { status: 404 });
  for (const t of ['families', 'children', 'diagnostics', 'safety_flags', 'club_team', 'club_reminders']) assert.equal(store.all(t).length, 0, t);
  assert.equal(store.last('errors', 10).length, 0);
  console.log(`сверено запросов: ${count}`);
});

test('возраст мероприятия больше не теряется', async () => {
  // в Google Таблице «7-10» читалось как число и пропадало
  assert.equal(store.find('club_events', e => e.id === 1).age, '7-10');
});
