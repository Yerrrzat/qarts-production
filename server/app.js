'use strict';
// HTTP-слой: POST /api/rpc («Путь к себе» и клуб), POST /api/leads (тест), POST /api/leads/admin (админка), GET /api/health
const store = require('./store');
const auth = require('./auth');
const { pksHandle_, pksLogErr_ } = require('./logic/pks');
const leads = require('./logic/leads');

const MAX_BODY = 512 * 1024;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function readBody(req) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0;
    req.on('data', d => { size += d.length; if (size > MAX_BODY) { reject(Object.assign(new Error('too_large'), { status: 413 })); req.resume(); } else parts.push(d); });
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
    req.on('error', reject);
    req.on('aborted', () => reject(Object.assign(new Error('aborted'), { status: 400 })));
  });
}
function send(res, status, data) {
  if (res.headersSent || res.destroyed) return;
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}
// адрес посетителя передаёт Caddy; снаружи к серверу напрямую не попасть
const clientIp = req => String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress || '';

async function rpc(raw, ip) {
  let p; try { p = JSON.parse(raw).pks; } catch { /* ниже */ }
  if (!p || typeof p !== 'object' || typeof p.path !== 'string' || !['GET', 'POST', 'PUT', 'DELETE'].includes(p.method)) return { status: 400, data: { error: 'bad_request' }, set: {} };
  const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const req = { method: p.method, path: p.path.slice(0, 300), lang: p.lang, body: obj(p.body), auth: obj(p.auth), ip };
  const out = auth.withPrepared(await auth.prepare(req), () => pksHandle_(req));
  if (req.path === '/api/admin/login' && out.status === 401) await sleep(600);
  return out;
}

async function handle(req, res) {
  const path = req.url.split('?')[0];
  try {
    if (req.method === 'GET' && path === '/api/health') { store.metaGet('secret'); return send(res, 200, { ok: true }); }
    if (req.method !== 'POST') return send(res, 405, { error: 'method' });
    const ip = clientIp(req);
    if (path === '/api/rpc') return send(res, 200, await rpc(await readBody(req), ip));   // код ответа лежит внутри, как раньше
    if (path === '/api/leads' || path === '/api/leads/admin') {
      const f = Object.fromEntries(new URLSearchParams(await readBody(req)));
      const out = store.transaction(() => (path === '/api/leads' ? leads.submit(f) : leads.admin(f, ip)));
      return send(res, out.status, out.data);
    }
    return send(res, 404, { error: 'not_found' });
  } catch (e) {
    if (!e.status) { console.error(e); pksLogErr_(path, e); }
    send(res, e.status || 500, { error: e.status ? e.message : 'server_error' });
  }
}
module.exports = { handle };
