'use strict';
// Пароли, сессии и ограничение попыток.
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const store = require('./store');
const scryptNow = promisify(crypto.scrypt);
// Хеширование паролей нагружает процессор. Считаем по очереди и оставляем ядро остальным запросам.
const SLOTS = Math.max(1, require('node:os').availableParallelism() - 1), queue = [];
let running = 0;
async function scrypt(...args) {
  if (running >= SLOTS) await new Promise(r => queue.push(r)); else running++;
  try { return await scryptNow(...args); } finally { if (queue.length) queue.shift()(); else running--; }
}

const hmac = (msg, key) => crypto.createHmac('sha256', key).update(msg);
const pksRnd_ = n => crypto.randomBytes(48).toString('base64url').slice(0, n || 24);
function secret() { let s = store.metaGet('secret'); if (!s) { s = pksRnd_(40) + pksRnd_(40); store.metaSet('secret', s); } return s; }
function same(a, b) {
  const h = x => crypto.createHash('sha256').update(String(x == null ? '' : x)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
}

/* Хеш пароля считается долго, поэтому делаем это заранее в фоне (prepare), а правила из logic/ берут готовый результат. */
const pepper = pw => hmac(String(pw), secret()).digest();
async function hash(pw) { const salt = pksRnd_(16); return `scrypt:${salt}:${(await scrypt(pepper(pw), salt, 32)).toString('hex')}`; }
function legacy(pw, salt) {   // пароли, перенесённые из Google
  const key = salt + (store.metaGet('legacy_secret') || '');
  let h = salt + ':' + pw;
  for (let i = 0; i < 400; i++) h = hmac(h, key).digest('hex');
  return h;
}
async function verify(pw, stored) {
  const p = String(stored || '').split(':');
  if (p.length === 3 && p[0] === 'scrypt') return same((await scrypt(pepper(pw), p[1], 32)).toString('hex'), p[2]);
  if (p.length === 2) return same(legacy(pw, p[0]), p[1]);
  await scrypt(pepper(pw), 'none', 32);   // семьи нет: отвечаем за то же время
  return false;
}
let ready = null;
async function prepare(req) {
  const b = req.body || {}, m = /^\/api\/child\/([\w-]+)\/pin$/.exec(req.path);
  if (req.method !== 'POST') return null;
  if (req.path === '/api/register' && typeof b.password === 'string' && b.password.length <= 200) return { hash: await hash(b.password) };
  if (req.path === '/api/login') {
    const email = String(b.email || '').trim().toLowerCase(), f = store.find('families', x => x.email === email), stored = f && f.pass_hash;
    return { stored, ok: await verify(String(b.password || '').slice(0, 200), stored) };
  }
  if (m) {
    const pin = String(b.pin || ''), c = store.find('children', x => x.token === m[1]);
    if (!c || !/^\d{4}$/.test(pin)) return null;
    return c.pin_hash ? { stored: c.pin_hash, ok: await verify(pin, c.pin_hash) } : { hash: await hash(pin) };
  }
  return null;
}
function withPrepared(p, fn) { ready = p; try { return fn(); } finally { ready = null; } }
function pksHash_() { if (!ready || !ready.hash) throw new Error('hash_not_ready'); return ready.hash; }
// если хеш успел смениться, пока мы считали (два запроса сразу), вход не засчитываем
function pksVerify_(pw, stored) { return !!(ready && ready.stored && ready.stored === stored && ready.ok); }

/* сессии — подписанные токены, хранятся в браузере */
function sign(obj) { const body = Buffer.from(JSON.stringify(obj)).toString('base64url'); return body + '.' + hmac(body, secret()).digest('base64url'); }
function pksToken_(kind, familyId, childId, days) { return sign({ k: kind, f: familyId == null ? null : familyId, c: childId == null ? null : childId, e: Date.now() + days * 864e5 }); }
function pksSession_(tok) {
  if (!tok || typeof tok !== 'string') return null;
  const p = tok.split('.');
  if (p.length !== 2 || !same(hmac(p[0], secret()).digest('base64url'), p[1])) return null;
  let s; try { s = JSON.parse(Buffer.from(p[0], 'base64url').toString()); } catch { return null; }
  if (!s || s.e < Date.now()) return null;
  return { kind: s.k, family_id: s.f, child_id: s.c };
}

/* не больше 10 попыток входа за 15 минут */
const tries = new Map();
function pksThrottled_(key) {
  const now = Date.now(), t = tries.get(key), n = t && t.until > now ? t.n + 1 : 1;
  tries.set(key, { n, until: now + 900e3 });
  return n > 10;
}
setInterval(() => { const now = Date.now(); for (const [k, t] of tries) if (t.until <= now) tries.delete(k); }, 300e3).unref();

module.exports = { pksRnd_, pksHash_, pksVerify_, pksToken_, pksSession_, pksThrottled_, prepare, withPrepared, same };
