'use strict';
// Хранилище: один файл SQLite. Небольшие таблицы держим ещё и в памяти, чтобы правила из logic/ работали с ними
// как с обычными массивами; каждая запись сразу попадает в файл. Журналы и большие значения (blobs) в памяти не держим.
// Важно: с файлом базы работает только один процесс сервера.
const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const TABLES = {
  families: ['id', 'email', 'pass_hash', 'parent_name', 'lang', 'consent_at', 'consent_version', 'created_at'],
  children: ['id', 'family_id', 'display_name', 'age', 'age_group', 'token', 'pin_hash', 'informed_at', 'share_message', 'created_at'],
  diagnostics: ['id', 'family_id', 'child_id', 'age_group', 'content_version', 'parent_started_at', 'parent_done_at', 'child_started_at', 'child_done_at', 'report_generated_at', 'report_error', 'review_status', 'admin_note', 'created_at'],
  safety_flags: ['id', 'diagnostic_id', 'qid', 'category', 'status', 'created_at'],
  events: ['ts', 'type', 'diagnostic_id', 'age_group', 'visitor'],
  access_log: ['ts', 'actor', 'action', 'target'],
  errors: ['ts', 'place', 'message'],
  club_subs: ['id', 'family_id', 'plan', 'status', 'starts_at', 'ends_at', 'amount', 'requested_at', 'cancelled_at', 'notified_at', 'created_at'],
  club_pay: ['id', 'family_id', 'kind', 'amount', 'fee', 'status', 'method', 'ref', 'event_id', 'reg_id', 'service_from', 'service_to', 'refund_of', 'created_at', 'by'],
  club_events: ['id', 'title', 'descr', 'age', 'format', 'date', 'time', 'place', 'price', 'member_price', 'seats', 'status', 'image', 'cancel_rules', 'created_at'],
  club_regs: ['id', 'event_id', 'family_id', 'child_id', 'status', 'amount', 'paid', 'consent_at', 'created_at'],
  club_team: ['id', 'age_group', 'day', 'child_id', 'hero', 'text', 'status', 'created_at'],
  club_reminders: ['family_id', 'freq', 'weekday', 'hour', 'last_sent', 'updated_at'],
  club_expenses: ['id', 'month', 'category', 'amount', 'note', 'created_at'],
  leads: ['id', 'session_id', 'started', 'finished', 'role', 'student', 'parent', 'phone', 'grade', 'grp', 'lang', 'profile', 'type_code', 'direction', 'scales', 'notes', 'answers', 'status', 'owner', 'comment'],
};
const NUM = new Set(['id', 'family_id', 'child_id', 'diagnostic_id', 'share_message', 'amount', 'fee', 'event_id', 'reg_id', 'refund_of', 'price', 'member_price', 'seats', 'paid', 'day', 'weekday', 'hour']);
const isNum = (table, col) => NUM.has(col) || (col === 'age' && table === 'children');   // у мероприятий age — текст («все», «7-10»)
const LOGS = new Set(['events', 'access_log', 'errors']);
const UNIQUE = { families: ['email'], children: ['token'], leads: ['session_id'] };

let db, cache = {}, stmts = {};

function open(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('busy_timeout = 5000');
  db.transaction(() => {
    for (const [name, cols] of Object.entries(TABLES)) {
      const defs = cols.map(c => (c === 'id' ? 'id INTEGER PRIMARY KEY AUTOINCREMENT' : `"${c}" ${isNum(name, c) ? 'NUMERIC' : 'TEXT'}`));
      db.exec(`CREATE TABLE IF NOT EXISTS ${name} (${defs.join(', ')})`);
      for (const c of UNIQUE[name] || []) db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS ${name}_${c} ON ${name}("${c}")`);
    }
    db.exec('CREATE TABLE IF NOT EXISTS blobs (key TEXT PRIMARY KEY, updated_at TEXT, value TEXT) WITHOUT ROWID');
    db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT) WITHOUT ROWID');
  })();
  cache = {}; stmts = {};
}
function close() { if (db) db.close(); db = null; cache = {}; stmts = {}; }
const q = sql => stmts[sql] || (stmts[sql] = db.prepare(sql));

const norm = (table, col, v) => (v == null || v === '' ? null : isNum(table, col) ? Number(v) : String(v));
function row(name, raw) {
  const o = {};
  for (const c of TABLES[name]) o[c] = norm(name, c, raw[c]);
  Object.defineProperty(o, '_row', { value: raw._row, writable: true });   // служебный номер строки, в ответы не попадает
  return o;
}
const select = name => `SELECT rowid AS _row, * FROM ${name}`;

function all(name) {
  if (cache[name]) return cache[name];
  const rows = q(`${select(name)} ORDER BY rowid`).all().map(r => row(name, r));
  if (!LOGS.has(name)) cache[name] = rows;
  return rows;
}
function find(name, pred) { const a = all(name); for (let i = 0; i < a.length; i++) if (pred(a[i])) return a[i]; return null; }
function last(name, n) { return q(`${select(name)} ORDER BY rowid DESC LIMIT ?`).all(n).map(r => row(name, r)); }
function insert(name, values) {
  const o = row(name, values), cols = TABLES[name].filter(c => !(c === 'id' && o.id == null));
  const r = q(`INSERT INTO ${name} (${cols.map(c => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`).run(cols.map(c => o[c]));
  o._row = Number(r.lastInsertRowid);
  if (TABLES[name][0] === 'id') o.id = o._row;
  if (cache[name]) cache[name].push(o);
  return o;
}
function update(name, o, patch) {
  const cols = Object.keys(patch);
  if (!cols.length) return;
  for (const c of cols) if (!TABLES[name].includes(c) || c === 'id') throw new Error(`нет поля ${name}.${c}`);
  const vals = cols.map(c => norm(name, c, patch[c]));
  q(`UPDATE ${name} SET ${cols.map(c => `"${c}" = ?`).join(', ')} WHERE rowid = ?`).run(...vals, o._row);
  cols.forEach((c, i) => { o[c] = vals[i]; });
}
function remove(name, pred) {
  const gone = new Set(all(name).filter(pred));
  for (const o of gone) q(`DELETE FROM ${name} WHERE rowid = ?`).run(o._row);
  if (gone.size && cache[name]) cache[name] = cache[name].filter(o => !gone.has(o));
}

function blobGet(key) { const r = q('SELECT value FROM blobs WHERE key = ?').get(key); return r && r.value ? JSON.parse(r.value) : null; }
function blobSet(key, val) {
  const s = val == null ? null : JSON.stringify(val);
  if (s && s.length > 360000) throw new Error('too_large');
  q('INSERT INTO blobs (key, updated_at, value) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET updated_at = excluded.updated_at, value = excluded.value').run(key, new Date().toISOString(), s);
}
function blobDel(key) { q('DELETE FROM blobs WHERE key = ?').run(key); }

function metaGet(key) { const r = q('SELECT value FROM meta WHERE key = ?').get(key); return r ? r.value : null; }
function metaSet(key, value) { q('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value); }

const eventCounts = () => Object.fromEntries(q('SELECT type, COUNT(*) AS n FROM events GROUP BY type').all().map(r => [r.type, r.n]));
const clubEvents = () => q("SELECT type, age_group, diagnostic_id AS day, COUNT(*) AS n FROM events WHERE type IN ('club_day_start', 'club_day_done') GROUP BY type, age_group, diagnostic_id").all();
const errorsSince = iso => q('SELECT COUNT(*) AS n FROM errors WHERE ts > ?').get(iso).n;

// Всё или ничего: при ошибке откатываем файл и перечитываем память
function transaction(fn) {
  try { return db.transaction(fn)(); } catch (e) { cache = {}; throw e; }
}
const backup = file => db.backup(file);
function reserveIds(name, max) {   // следующий номер будет больше max
  if (q('SELECT 1 FROM sqlite_sequence WHERE name = ?').get(name)) q('UPDATE sqlite_sequence SET seq = MAX(seq, ?) WHERE name = ?').run(max, name);
  else if (max) q('INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)').run(name, max);
}

module.exports = { TABLES, open, close, all, find, last, insert, update, remove, blobGet, blobSet, blobDel, metaGet, metaSet, eventCounts, clubEvents, errorsSince, transaction, backup, reserveIds };
