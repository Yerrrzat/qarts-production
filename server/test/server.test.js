'use strict';
// Сервер по HTTP: права доступа, заявки теста, сохранность данных.
process.env.ADMIN_PASSWORD = 'admin-password-1';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qarts-')), file = path.join(dir, 'qarts.db');
const store = require('../store');
store.open(file);
const { handle } = require('../app');

const srv = http.createServer(handle);
let base;
test.before(async () => { await new Promise(r => srv.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${srv.address().port}`; });
test.after(() => { srv.close(); srv.closeAllConnections(); store.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const rpc = async (method, p, body, auth = {}) => (await fetch(base + '/api/rpc', { method: 'POST', body: JSON.stringify({ pks: { method, path: p, lang: 'ru', body, auth } }) })).json();
const form = async (p, data) => { const r = await fetch(base + p, { method: 'POST', body: new URLSearchParams(data) }); return { status: r.status, data: await r.json() }; };

test('неверные запросы не роняют сервер', async () => {
  assert.equal((await fetch(base + '/api/health')).status, 200);
  assert.equal((await fetch(base + '/api/rpc')).status, 405);
  assert.equal((await fetch(base + '/api/нет', { method: 'POST' })).status, 404);
  for (const body of ['', '{', '[]', 'null', '{"pks":1}', '{"pks":{"method":"GET"}}', '{"pks":{"method":"PATCH","path":"/api/me"}}']) {
    const r = await (await fetch(base + '/api/rpc', { method: 'POST', body })).json();
    assert.equal(r.status, 400, body);
  }
  assert.equal((await rpc('POST', '/api/login', { email: { a: 1 }, password: [] })).status, 401);
  assert.equal((await fetch(base + '/api/rpc', { method: 'POST', body: 'x'.repeat(600 * 1024) }).catch(() => ({ status: 413 }))).status, 413);
  assert.equal((await rpc('GET', '/api/me', {}, { pks: 'подделка.подпись' })).status, 401);
  assert.equal((await fetch(base + '/api/health')).status, 200);
});

test('чужие данные недоступны', async () => {
  const a = await rpc('POST', '/api/register', { email: 'a@a.kz', password: 'password-a', consent: true });
  const b = await rpc('POST', '/api/register', { email: 'b@b.kz', password: 'password-b', consent: true });
  const kid = await rpc('POST', '/api/children', { name: 'Аня', age: 12 }, a.set);
  const id = kid.data.diagnosticId;
  assert.equal((await rpc('GET', `/api/diag/${id}/parent`, {}, a.set)).status, 200);
  assert.equal((await rpc('GET', `/api/diag/${id}/parent`, {}, b.set)).status, 404);
  assert.equal((await rpc('GET', `/api/admin/stats`, {}, { pka: a.set.pks })).status, 401);
  const token = kid.data.token;
  assert.equal((await rpc('POST', `/api/child/${token}/pin`, { pin: '1111' })).status, 200);
  assert.equal((await rpc('GET', `/api/child/${token}/answers`, {}, a.set)).status, 401);   // родитель не видит ответы ребёнка без PIN
  for (let i = 0; i < 9; i++) await rpc('POST', `/api/child/${token}/pin`, { pin: '0000' });
  assert.equal((await rpc('POST', `/api/child/${token}/pin`, { pin: '1111' })).status, 429);   // подбор PIN остановлен
});

test('одновременная регистрация с одним email создаёт одну семью', async () => {
  const r = await Promise.all(Array.from({ length: 10 }, () => rpc('POST', '/api/register', { email: 'race@a.kz', password: 'password-r', consent: true })));
  assert.deepEqual(r.map(x => x.status).sort(), [200, ...Array(9).fill(409)]);
});

test('заявки теста и админка', async () => {
  const start = { 'form-name': 'test-start', session_id: 'abc123def456', role: 'ученик', student_name: 'Ержан <b>', phone: '8 777 123 45 67', grade: '7', language: 'русский', consent: 'да' };
  assert.equal((await form('/api/leads', { ...start, phone: '' })).status, 400);
  assert.equal((await form('/api/leads', { ...start, consent: '' })).status, 400);
  assert.equal((await form('/api/leads', start)).status, 200);
  assert.equal((await form('/api/leads', { ...start, 'form-name': 'test-results', type: 'Творец', group: '5–8 класс', staff_notes: 'ВНИМАНИЕ', answers: '1. да' })).status, 200);
  await form('/api/leads', { ...start, 'form-name': 'test-results', type: 'Подмена' });
  assert.equal((await form('/api/leads/admin', { key: 'нет', action: 'list' })).data.error, 'bad_key');
  const { rows } = (await form('/api/leads/admin', { key: 'admin-password-1', action: 'list' })).data;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].profile, 'Творец'); assert.equal(rows[0].testStatus, 'Прошёл тест'); assert.equal(rows[0].wa, 'https://wa.me/77771234567');
  assert.equal((await form('/api/leads/admin', { key: 'admin-password-1', action: 'update', id: rows[0].id, status: 'Отправлен', owner: 'Дана', comment: '' })).data.ok, true);
  assert.equal(store.find('leads', x => x.id === rows[0].id).status, 'Отправлен');
});

test('данные переживают перезапуск', async () => {
  const before = ['families', 'children', 'leads'].map(t => JSON.stringify(store.all(t)));
  store.close(); store.open(file);
  assert.deepEqual(['families', 'children', 'leads'].map(t => JSON.stringify(store.all(t))), before);
  assert.equal((await rpc('POST', '/api/login', { email: 'a@a.kz', password: 'password-a' })).status, 200);
});

test('ошибка посреди запроса откатывает всё', () => {
  const n = store.all('families').length;
  assert.throws(() => store.transaction(() => { store.insert('families', { email: 'x@x.kz' }); throw new Error('сбой'); }));
  assert.equal(store.all('families').length, n);
  assert.equal(store.find('families', f => f.email === 'x@x.kz'), null);
});
