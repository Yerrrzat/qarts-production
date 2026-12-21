'use strict';
// Перенос данных из Google и письма-напоминания.
process.env.ADMIN_PASSWORD = 'admin-password-1';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qarts-')), file = path.join(dir, 'qarts.db');
const store = require('../store');
store.open(file);
const { handle } = require('../app');
const { importAll } = require('../import');
const { clubReminders } = require('../logic/club');

const srv = http.createServer(handle);
let base;
test.before(async () => { await new Promise(r => srv.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${srv.address().port}`; });
test.after(() => { srv.close(); srv.closeAllConnections(); store.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const rpc = async (method, p, body, auth = {}) => (await fetch(base + '/api/rpc', { method: 'POST', body: JSON.stringify({ pks: { method, path: p, lang: 'ru', body, auth } }) })).json();

test('перенос из Google: пароли, PIN, ответы и заявки на месте', async () => {
  // старый сервер из демо-сборки + код выгрузки gas/export.gs
  let saved;
  const old = vm.createContext({ crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob, console, localStorage: { getItem: () => null, setItem() {} }, Logger: { log() {} },
    DriveApp: { createFile: (n, s) => { saved = s; return { getUrl: () => n }; } },
    doPost: e => ({ getContent: () => JSON.stringify(e.parameter.key === 'demo' ? { ok: true, rows: [{ id: 'r1', student: 'Мадина', phone: "'+7 701 000 00 00", testStatus: 'Прошёл тест', started: '2026-12-01T10:00:00Z', status: 'Отправлен' }] } : { ok: false }) }) });
  old.window = old;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../../site/put/demo/demo-bundle.js'), 'utf8'), old);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../../gas/export.gs'), 'utf8'), old);
  const call = (method, p, body, auth) => JSON.parse(JSON.stringify(old.pksHandle_({ method, path: p, lang: 'ru', body: body || {}, auth: auth || {} })));
  const gone = call('POST', '/api/register', { email: 'gone@g.kz', password: 'password-0', consent: true });
  const fam = call('POST', '/api/register', { email: 'old@g.kz', password: 'пароль-из-google', consent: true });
  const kid = call('POST', '/api/children', { name: 'Санжар', age: 13 }, fam.set);
  const pin = call('POST', `/api/child/${kid.data.token}/pin`, { pin: '4321' });
  call('PUT', `/api/child/${kid.data.token}/answer`, { qid: '1', value: { v: 'длинный ответ '.repeat(200) } }, pin.set);
  const last = call('POST', '/api/register', { email: 'last@g.kz', password: 'password-9', consent: true });
  call('DELETE', '/api/family', {}, last.set); call('DELETE', '/api/family', {}, gone.set);
  const wasAnswers = call('GET', `/api/child/${kid.data.token}/answers`, {}, pin.set).data;
  old.qartsExport();
  const data = JSON.parse(saved);
  assert.equal(data.leads_error, null);

  const counts = importAll(data);
  assert.equal(counts.families, 1); assert.equal(counts.leads, 1);
  assert.equal((await rpc('POST', '/api/login', { email: 'old@g.kz', password: 'неверный' })).status, 401);
  const s = await rpc('POST', '/api/login', { email: 'old@g.kz', password: 'пароль-из-google' });
  assert.equal(s.status, 200);
  assert.equal((await rpc('GET', '/api/me', {}, s.set)).data.children[0].token, kid.data.token);   // ссылки детей не меняются
  const p = await rpc('POST', `/api/child/${kid.data.token}/pin`, { pin: '4321' });
  assert.equal(p.status, 200);
  assert.deepEqual((await rpc('GET', `/api/child/${kid.data.token}/answers`, {}, p.set)).data, wasAnswers);
  assert.throws(() => importAll(data), /уже есть данные/);   // в занятую базу не переносим
  await rpc('POST', '/api/register', { email: 'new@g.kz', password: 'password-n', consent: true });
  assert.equal(store.find('families', f => f.email === 'new@g.kz').id, 4);   // номер удалённой семьи (3) не выдан повторно
  assert.equal(store.all('leads')[0].phone, '+7 701 000 00 00');
});

test('напоминания: в нужный час, один раз в день; сбой почты не теряет письмо', async () => {
  const f = store.find('families', x => x.email === 'old@g.kz');
  store.insert('club_reminders', { family_id: f.id, freq: 'twice', weekday: 6, hour: 18 });
  store.insert('club_subs', { family_id: f.id, plan: 'month', status: 'active', starts_at: '2026-12-01T00:00:00.000Z', ends_at: '2026-12-28T00:00:00.000Z' });
  const box = [], ok = async m => { box.push(m); }, fail = async () => { throw new Error('smtp'); };
  const sat18 = new Date('2026-12-26T13:05:00Z');   // суббота, 18:05 в Алматы (UTC+5)
  assert.equal(await clubReminders(ok, 'https://q.kz', new Date('2026-12-24T13:05:00Z')), 0);   // четверг
  assert.equal(await clubReminders(ok, 'https://q.kz', new Date('2026-12-26T05:00:00Z')), 1);   // не тот час: только письмо о подписке
  assert.equal(await clubReminders(fail, 'https://q.kz', sat18), 0);
  assert.equal(await clubReminders(ok, 'https://q.kz', sat18), 1);
  assert.equal(await clubReminders(ok, 'https://q.kz', sat18), 0);
  assert.equal(await clubReminders(ok, 'https://q.kz', new Date('2026-12-29T13:30:00Z')), 1);   // вторник: второй раз за неделю
  assert.match(box[1].body, /https:\/\/q\.kz\/club\//); assert.match(box[1].body, /Санжар: пройдено дней — 0 из 30/);
});
