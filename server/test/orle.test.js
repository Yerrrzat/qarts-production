'use strict';
// Игра «Мир ÖRLE»: сохранение на сервере, бесплатные дни, чужие ссылки, PIN, отчёт родителю, удаление семьи.
process.env.ADMIN_PASSWORD = 'demo';
const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../store');
store.open(':memory:');
const auth = require('../auth');
const { pksHandle_ } = require('../logic/pks');

const user = () => { const t = {}; return async (method, path, body) => {
  const r = { method, path, lang: 'ru', body: body || {}, auth: { ...t } }, out = auth.withPrepared(await auth.prepare(r), () => pksHandle_(r));
  for (const [k, v] of Object.entries(out.set || {})) { if (v) t[k] = v; else delete t[k]; }
  return { status: out.status || 200, data: out.data };
}; };
const state = (n, extra) => JSON.stringify({ v: 1, upd: 1, lang: 'ru', on: true, kids: [Object.assign({ name: 'Искра', done: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { at: 1, a: { t: 'секрет' } }])), log: { 1: { g: [], ev: 1, fl: 2, made: [{ t: 'моё' }] } }, badges: {}, diary: [{ t: 'дневник' }], feel: [1], ls: {} }, extra)] });

test('игра ÖRLE', async () => {
  const p = user(), stranger = user(), kid = user(), teen = user(), admin = user();
  await p('POST', '/api/register', { email: 'a@t.kz', password: 'password-1', consent: true });
  await stranger('POST', '/api/register', { email: 'b@t.kz', password: 'password-1', consent: true });
  const add = async age => (await p('POST', '/api/children', { name: 'Алия', age, informed: true })).data;
  const a = await add(8), b = await add(13); assert.ok(a.token && b.token);
  const A = `/api/club/c/${a.token}/orle`, B = `/api/club/c/${b.token}/orle`;

  let r = await kid('GET', A); assert.deepEqual([r.status, r.data.rev, r.data.s, r.data.age, r.data.access.free, r.data.access.active], [200, 0, null, 0, 3, false]);
  assert.equal((await kid('GET', '/api/club/c/nope/orle')).status, 404);
  assert.equal((await kid('PUT', A, { s: state(3), base: 0 })).data.rev, 1);
  assert.equal((await kid('PUT', A, { s: state(4), base: 1 })).status, 402);                 // 4-й день без подписки
  r = await kid('PUT', A, { s: state(1), base: 0 }); assert.ok(r.data.conflict); assert.equal(r.data.rev, 1);   // второе устройство не затирает
  for (const s of ['x', '{}', state(1, { done: { 31: {} } }), state(1, { done: [] }), 'x'.repeat(300001), 5]) assert.equal((await kid('PUT', A, { s, base: 1 })).status, 400);

  assert.equal((await teen('GET', B)).status, 401); assert.equal((await teen('PUT', B, { s: state(1) })).status, 401);
  await teen('POST', `/api/child/${b.token}/pin`, { pin: '1234' }); assert.equal((await teen('PUT', B, { s: state(1), base: 0 })).data.rev, 1);

  const kids = (await p('GET', '/api/club/orle')).data.children; assert.deepEqual(kids.map(k => k.done), [3, 1]);
  const ra = JSON.stringify((await p('GET', `/api/club/child/${kids[0].id}/orle`)).data), rb = JSON.stringify((await p('GET', `/api/club/child/${kids[1].id}/orle`)).data);
  assert.ok(ra.includes('моё')); assert.ok(!rb.includes('моё')); for (const x of [ra, rb]) assert.ok(!x.includes('дневник') && !x.includes('секрет') && !x.includes('feel'));
  assert.equal((await stranger('GET', `/api/club/child/${kids[0].id}/orle`)).status, 404);
  assert.equal((await kid('GET', '/api/club/admin/orle')).status, 401);

  await admin('POST', '/api/admin/login', { password: 'demo' });
  assert.equal((await admin('POST', '/api/club/admin/pay', { family_id: 1, kind: 'sub_month', amount: 5900, ref: 'K-1' })).status, 200);
  r = await kid('PUT', A, { s: state(20, { badges: { maker: 1 } }), base: 1 }); assert.equal(r.data.rev, 2); assert.equal(r.data.access.active, true);
  assert.deepEqual((await admin('GET', '/api/club/admin/orle')).data[0].prizes, ['Скидка 10%', 'Мастер-класс']);

  assert.equal((await p('GET', '/api/club/admin/report')).status, 401);   // отчёт — только администратору и без личных данных
  await admin('POST', '/api/club/admin/pay', { family_id: 2, kind: 'sub_year', amount: 59000, fee: 100, ref: 'K-2', method: '=1;"x' }); await admin('POST', '/api/club/admin/refund/2', { amount: 9000 });
  const rep = (await admin('GET', '/api/club/admin/report')).data, game = rep.game.split('\r\n'), pay = rep.pay.split('\r\n');
  assert.match(game[1], /^7-10;20;\d\d\.\d\d\.\d{4};да$/); assert.match(game[2], /^11-14;1;.+;да$/); assert.equal(game.length, 3);
  assert.match(pay[1], /^1;[\d.]+;месяц;5900;0;оплачено;kaspi;$/); assert.ok(pay[2].endsWith(`;год;59000;100;оплачено;"'=1;""x";`)); assert.match(pay[3], /;возврат;-9000;0;возврат;.*;2$/);
  for (const x of ['Алия', 'Искра', 'a@t.kz', 'K-1', a.token, 'секрет']) assert.ok(!(rep.game + rep.pay).includes(x));

  store.all('club_subs').forEach(s => store.update('club_subs', s, { ends_at: '2020-01-01T00:00:00.000Z' }));   // подписка кончилась
  assert.equal((await kid('PUT', A, { s: state(20), base: 2 })).status, 200); assert.equal((await kid('PUT', A, { s: state(21), base: 3 })).status, 402);

  require('../logic/club').clubDeleteFamily_(1);
  for (const k of ['orle:1', 'orlesum:1', 'orle:2', 'orlesum:2']) assert.equal(store.blobGet(k), null);
});
