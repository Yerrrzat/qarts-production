/* ============================================================
   «ПУТЬ К СЕБЕ» — сервер на Google Apps Script
   Перенос server/app.js: те же маршруты и правила приватности.
   Данные — листы «PKS · …» этой таблицы. Анализ и отчёты — server/analysis.js
   и server/report.js без изменений (файл pks_modules.gs), анкеты — pks_content.gs.
   ============================================================ */
var PKS_CONSENT_VERSION = '2026-12-v1';
var PKS_CONTENT_RAW_ = PKS_CONTENT_RAW_ || [], PKS_CONTENT_PARSED_ = null;
function pksContent_() { return PKS_CONTENT_PARSED_ || (PKS_CONTENT_PARSED_ = JSON.parse(PKS_CONTENT_RAW_.join(''))); }
var PKS_AGE_GROUPS = [['7-10', 7, 10], ['11-14', 11, 14], ['15-18', 15, 18]];
var PKS_PIN_FROM = { '11-14': 1, '15-18': 1 };
function pksAgeGroupOf_(age) { for (var i = 0; i < PKS_AGE_GROUPS.length; i++) { var g = PKS_AGE_GROUPS[i]; if (age >= g[1] && age <= g[2]) return g[0]; } return null; }

/* ---------- таблицы ---------- */
var PKS_TABLES = {
  families: ['id', 'email', 'pass_hash', 'parent_name', 'lang', 'consent_at', 'consent_version', 'created_at'],
  children: ['id', 'family_id', 'display_name', 'age', 'age_group', 'token', 'pin_hash', 'informed_at', 'share_message', 'created_at'],
  diagnostics: ['id', 'family_id', 'child_id', 'age_group', 'content_version', 'parent_started_at', 'parent_done_at', 'child_started_at', 'child_done_at', 'report_generated_at', 'report_error', 'review_status', 'admin_note', 'created_at'],
  safety_flags: ['id', 'diagnostic_id', 'qid', 'category', 'status', 'created_at'],
  events: ['ts', 'type', 'diagnostic_id', 'age_group', 'visitor'],
  access_log: ['ts', 'actor', 'action', 'target'],
  errors: ['ts', 'place', 'message'],
  blobs: ['key', 'updated_at', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']
};
var PKS_TITLES = { families: 'PKS · Семьи', children: 'PKS · Дети', diagnostics: 'PKS · Диагностики', safety_flags: 'PKS · Флаги безопасности', events: 'PKS · События', access_log: 'PKS · Журнал доступа', errors: 'PKS · Ошибки', blobs: 'PKS · Ответы и отчёты' };
var PKS_NUM = { id: 1, family_id: 1, child_id: 1, diagnostic_id: 1, age: 1, share_message: 1 };

function pksSheet_(name) {
  var ss = SpreadsheetApp.getActive(), title = PKS_TITLES[name];
  var sh = ss.getSheetByName(title);
  if (!sh) {
    sh = ss.insertSheet(title);
    sh.getRange(1, 1, 1, PKS_TABLES[name].length).setValues([PKS_TABLES[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A:Z').setNumberFormat('@');
  }
  return sh;
}
var pksCache_ = {};
function pksAll_(name) {
  if (pksCache_[name]) return pksCache_[name];
  var sh = pksSheet_(name), cols = PKS_TABLES[name], last = sh.getLastRow(), out = [];
  if (last >= 2) {
    var vals = sh.getRange(2, 1, last - 1, cols.length).getValues();
    for (var i = 0; i < vals.length; i++) {
      var o = { _row: i + 2 };
      for (var j = 0; j < cols.length; j++) { var v = vals[i][j]; o[cols[j]] = v === '' ? null : (PKS_NUM[cols[j]] ? Number(v) : String(v)); }
      out.push(o);
    }
  }
  return (pksCache_[name] = out);
}
// апостроф в начале — Google Таблица хранит значение как текст и не превращает «7-10» в дату
function pksRowOf_(name, o) { return PKS_TABLES[name].map(function (c) { var v = o[c]; return v == null || v === '' ? '' : "'" + String(v); }); }
function pksNextId_(name) { var p = PropertiesService.getScriptProperties(), k = 'pks_id_' + name, n = Number(p.getProperty(k) || 0); if (!n) pksAll_(name).forEach(function (r) { if (r.id > n) n = r.id; }); n++; p.setProperty(k, String(n)); return n; }
function pksInsert_(name, o) {
  if (PKS_TABLES[name][0] === 'id' && o.id == null) o.id = pksNextId_(name);
  var sh = pksSheet_(name); sh.appendRow(pksRowOf_(name, o));
  o._row = sh.getLastRow(); if (pksCache_[name]) pksCache_[name].push(o);
  return o;
}
function pksUpdate_(name, row, patch) {
  for (var k in patch) row[k] = patch[k];
  pksSheet_(name).getRange(row._row, 1, 1, PKS_TABLES[name].length).setValues([pksRowOf_(name, row)]);
}
function pksDeleteRows_(name, pred) {
  var rows = pksAll_(name).filter(pred).map(function (r) { return r._row; }).sort(function (a, b) { return b - a; });
  var sh = pksSheet_(name); rows.forEach(function (r) { sh.deleteRow(r); });
  delete pksCache_[name];
}
function pksFind_(name, pred) { var a = pksAll_(name); for (var i = 0; i < a.length; i++) if (pred(a[i])) return a[i]; return null; }

/* большие значения (ответы, находки) — JSON в нескольких ячейках по 45 000 символов */
function pksBlobGet_(key) { var r = pksFind_('blobs', function (b) { return b.key === key; }); if (!r) return null; var s = ''; for (var i = 1; i <= 8; i++) s += r['c' + i] || ''; return s ? JSON.parse(s) : null; }
function pksBlobSet_(key, val) {
  var s = val == null ? '' : JSON.stringify(val), o = { key: key, updated_at: pksNow_() };
  if (s.length > 45000 * 8) throw new Error('too_large');
  for (var i = 1; i <= 8; i++) o['c' + i] = s.slice((i - 1) * 45000, i * 45000) || null;
  var r = pksFind_('blobs', function (b) { return b.key === key; });
  if (r) pksUpdate_('blobs', r, o); else pksInsert_('blobs', o);
}
function pksBlobDel_(prefix) { pksDeleteRows_('blobs', function (b) { return String(b.key).indexOf(prefix) === 0; }); }

/* ---------- утилиты ---------- */
function pksNow_() { return new Date().toISOString(); }
function pksB64_(bytes) { return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, ''); }
function pksRnd_(n) { var s = ''; for (var i = 0; i < 3; i++) s += Utilities.getUuid(); return pksB64_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s + Math.random())).slice(0, n || 24); }
function pksHex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
var PKS_SECRET_ = null;
function pksSecret_() { if (PKS_SECRET_) return PKS_SECRET_; var p = PropertiesService.getScriptProperties(), s = p.getProperty('pks_secret'); if (!s) { s = pksRnd_(40) + pksRnd_(40); p.setProperty('pks_secret', s); } return (PKS_SECRET_ = s); }
function pksStretch_(pw, salt) { var h = salt + ':' + pw; for (var i = 0; i < 400; i++) h = pksHex_(Utilities.computeHmacSha256Signature(h, salt + pksSecret_())); return h; }
function pksHash_(pw) { var salt = pksRnd_(16); return salt + ':' + pksStretch_(pw, salt); }
function pksVerify_(pw, stored) { if (!stored) return false; var p = String(stored).split(':'); return pksStretch_(pw, p[0]) === p[1]; }
/* сессии — подписанные токены (вместо cookie: сайт и сервер на разных доменах) */
function pksSign_(obj) { var body = pksB64_(Utilities.newBlob(JSON.stringify(obj)).getBytes()); return body + '.' + pksB64_(Utilities.computeHmacSha256Signature(body, pksSecret_())); }
function pksToken_(kind, familyId, childId, days) { return pksSign_({ k: kind, f: familyId == null ? null : familyId, c: childId == null ? null : childId, e: Date.now() + days * 864e5 }); }
function pksSession_(tok) {
  if (!tok || typeof tok !== 'string') return null;
  var p = tok.split('.'); if (p.length !== 2) return null;
  if (pksB64_(Utilities.computeHmacSha256Signature(p[0], pksSecret_())) !== p[1]) return null;
  var s; try { s = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0] + '==='.slice((p[0].length + 3) % 4))).getDataAsString()); } catch (e) { return null; }
  if (!s || s.e < Date.now()) return null;
  return { kind: s.k, family_id: s.f, child_id: s.c };
}
function pksThrottled_(key) { var c = CacheService.getScriptCache(), k = 'pksT:' + key, n = Number(c.get(k) || 0) + 1; c.put(k, String(n), 900); return n > 10; }
function pksLogErr_(place, e) { try { pksInsert_('errors', { ts: pksNow_(), place: place, message: String(e && e.stack || e).slice(0, 2000) }); } catch (x) {} }
function pksAudit_(actor, action, target) { pksInsert_('access_log', { ts: pksNow_(), actor: actor, action: action, target: target == null ? null : String(target) }); }
function pksEvent_(type, diagId, ageGroup, visitor) { pksInsert_('events', { ts: pksNow_(), type: type, diagnostic_id: diagId, age_group: ageGroup, visitor: visitor }); }

/* ---------- анкеты и анализ ---------- */
function pksQn_(id, lang) { var qs = pksContent_().questionnaires; return (qs[lang] || qs.ru)[id]; }
function pksQList_(id, lang) { var q = pksQn_(id, lang); var out = []; q.sections.forEach(function (s) { s.questions.forEach(function (x) { out.push(x); }); }); return out; }
function pksQIndex_(id, lang) { var m = {}; pksQList_(id, lang).forEach(function (q) { m[q.id] = q; }); return m; }
function pksAnswers_(diagId, role) { return pksBlobGet_('ans:' + diagId + ':' + role) || {}; }

function pksValidate_(q, v) {
  if (v == null) return { ok: true, value: null };
  var optIds = {}; q.options.forEach(function (o) { optIds[o.id] = o; });
  var str = function (s, max) { return typeof s === 'string' && s.length <= (max || 4000); };
  var isInt = function (x) { return typeof x === 'number' && x % 1 === 0; };
  var out = {};
  switch (q.type) {
    case 'open': if (!str(v.v)) return { ok: false }; out.v = v.v; break;
    case 'short': if (!str(v.v, 1500)) return { ok: false }; out.v = v.v; break;
    case 'scale': if (!isInt(v.v) || v.v < 1 || v.v > 5) return { ok: false }; out.v = v.v; break;
    case 'scale+open': if (v.v != null && (!isInt(v.v) || v.v < 1 || v.v > 5)) return { ok: false }; out.v = v.v == null ? null : v.v; if (v.text) { if (!str(v.text)) return { ok: false }; out.text = v.text; } break;
    case 'single': case 'single+open': if (!optIds[v.v]) return { ok: false }; out.v = v.v; if (v.other) { if (!str(v.other, 500)) return { ok: false }; out.other = v.other; } if (v.text) { if (!str(v.text)) return { ok: false }; out.text = v.text; } break;
    case 'multi':
      if (!Array.isArray(v.v)) return { ok: false };
      var seen = {}; for (var i = 0; i < v.v.length; i++) { if (!optIds[v.v[i]] || seen[v.v[i]]) return { ok: false }; seen[v.v[i]] = 1; }
      if (q.max && v.v.length > q.max) return { ok: false, error: 'too_many' };
      if (v.v.length > 1 && v.v.some(function (id) { return optIds[id].neutral; })) return { ok: false, error: 'exclusive' };
      out.v = v.v; if (v.other) { if (!str(v.other, 500)) return { ok: false }; out.other = v.other; } if (v.text) { if (!str(v.text)) return { ok: false }; out.text = v.text; } break;
    case 'sentences': if (!Array.isArray(v.sentences) || v.sentences.length !== q.options.length || !v.sentences.every(function (s) { return s === '' || str(s, 1000); })) return { ok: false }; out.sentences = v.sentences; break;
    default: return { ok: false };
  }
  return { ok: true, value: out };
}
function pksSaveAnswer_(diag, role, qid, value) {
  var q = pksQIndex_(role + '-' + diag.age_group)[String(qid)];
  if (!q) return { status: 400, error: 'unknown_question' };
  var r = pksValidate_(q, value);
  if (!r.ok) return { status: 400, error: r.error || 'invalid_value' };
  var key = 'ans:' + diag.id + ':' + role, all = pksBlobGet_(key) || {};
  if (r.value == null) delete all[String(qid)]; else all[String(qid)] = r.value;
  pksBlobSet_(key, all);
  var startCol = role === 'parent' ? 'parent_started_at' : 'child_started_at';
  if (!diag[startCol]) { var p = {}; p[startCol] = pksNow_(); pksUpdate_('diagnostics', diag, p); pksEvent_(role + '_start', diag.id, diag.age_group); }
  if (role === 'child' && r.value) {
    var M = pksRequire_('analysis'), cat = M.safetyScan(M.textOf(r.value));
    if (cat && !pksFind_('safety_flags', function (f) { return f.diagnostic_id === diag.id && f.qid === String(qid); }))
      pksInsert_('safety_flags', { diagnostic_id: diag.id, qid: String(qid), category: cat, status: 'new', created_at: pksNow_() });
  }
  return { status: 200 };
}
function pksGenerate_(diagId) {
  var d = pksFind_('diagnostics', function (x) { return x.id === diagId; });
  if (!d || !d.parent_done_at || !d.child_done_at) return null;
  try {
    var qId = 'child-' + d.age_group, R = pksContent_().rules;
    var f = pksRequire_('analysis').analyze({ qId: qId, pId: 'parent-' + d.age_group, childAnswers: pksAnswers_(d.id, 'child'), parentAnswers: pksAnswers_(d.id, 'parent'), rules: R[qId] || {}, parentRules: R['parent-' + d.age_group] || {} });
    var flagged = f.safety.some(function (s) { return s.category === 'safety' || s.category === 'harm'; });
    pksBlobSet_('find:' + d.id, f);
    pksUpdate_('diagnostics', d, { report_generated_at: pksNow_(), report_error: null, review_status: flagged ? 'flagged' : (d.review_status || 'auto') });
    pksEvent_('report_generated', d.id, d.age_group);
    return f;
  } catch (e) { pksLogErr_('generate', e); pksUpdate_('diagnostics', d, { report_error: String(e.message) }); return null; }
}
function pksFindings_(d) { return (d.report_generated_at && pksBlobGet_('find:' + d.id)) || pksGenerate_(d.id); }

/* ---------- маршрутизатор ---------- */
function pksHandle_(req) {
  var res = { status: 200, data: null, set: {} };
  var lang = ['ru', 'kk', 'en'].indexOf(req.lang) >= 0 ? req.lang : 'ru';
  var body = req.body || {}, auth = req.auth || {};
  var bad = function (code, msg) { res.status = code; res.data = { error: msg }; return res; };
  var ok = function (d) { res.data = d; return res; };
  var m, method = req.method, path = String(req.path || '');
  var mutating = method !== 'GET';
  var lock = mutating ? LockService.getScriptLock() : null;
  if (lock) lock.waitLock(20000);
  try {
    var parent = function () { var s = pksSession_(auth.pks); return s && s.kind === 'parent' ? s : null; };
    var admin = function () { var s = pksSession_(auth.pka); return s && s.kind === 'admin' ? s : null; };
    var ownDiag = function (s, id) { return pksFind_('diagnostics', function (d) { return d.id === Number(id) && d.family_id === s.family_id; }); };
    var childCtx = function (token) {
      var c = pksFind_('children', function (x) { return x.token === token; });
      if (!c) return { err: bad(404, 'not_found') };
      var d = pksFind_('diagnostics', function (x) { return x.child_id === c.id; });
      if (PKS_PIN_FROM[c.age_group]) { var s = pksSession_(auth.pkc); if (!s || s.kind !== 'child' || s.child_id !== c.id) return { err: bad(401, 'pin') }; }
      return { child: c, diag: d };
    };

    /* клуб «Поколение созидателей» — club_server.gs */
    if (path.indexOf('/api/club/') === 0) return clubRoute_(method, path, body, auth, lang, res, bad, ok);
    if (method === 'GET' && path === '/api/health') return ok({ ok: true, content: pksContent_().version });
    if (method === 'POST' && path === '/api/events') {
      var allowed = ['page_view', 'start_click', 'club_click', 'payment_click', 'share_click', 'report_download'];
      if (allowed.indexOf(body.type) < 0) return bad(400, 'type');
      var ag = null, did = null;
      if (body.diagnosticId) { var dd = pksFind_('diagnostics', function (x) { return x.id === Number(body.diagnosticId); }); if (dd) { did = dd.id; ag = dd.age_group; } }
      pksEvent_(body.type, did, ag, typeof body.visitor === 'string' ? body.visitor.slice(0, 40) : null);
      return ok({ ok: true });
    }

    /* ---------- семья ---------- */
    if (method === 'POST' && path === '/api/register') {
      if (!body.consent) return bad(400, 'consent_required');
      var email = body.email, pw = body.password;
      if (typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return bad(400, 'email');
      if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) return bad(400, 'password');
      var em = email.trim().toLowerCase();
      if (pksFind_('families', function (f) { return f.email === em; })) return bad(409, 'exists');
      var fam = pksInsert_('families', { email: em, pass_hash: pksHash_(pw), parent_name: typeof body.parentName === 'string' ? body.parentName.slice(0, 80) : null, lang: ['ru', 'kk', 'en'].indexOf(body.lang) >= 0 ? body.lang : 'ru', consent_at: pksNow_(), consent_version: PKS_CONSENT_VERSION, created_at: pksNow_() });
      res.set.pks = pksToken_('parent', fam.id, null, 30);
      pksEvent_('register');
      return ok({ ok: true });
    }
    if (method === 'POST' && path === '/api/login') {
      var em2 = String(body.email || '').trim().toLowerCase();
      if (pksThrottled_('l:' + em2)) return bad(429, 'too_many');
      var f2 = pksFind_('families', function (f) { return f.email === em2; });
      if (!f2 || !pksVerify_(String(body.password || ''), f2.pass_hash)) return bad(401, 'wrong');
      res.set.pks = pksToken_('parent', f2.id, null, 30);
      return ok({ ok: true });
    }
    if (method === 'POST' && path === '/api/logout') { res.set.pks = null; return ok({ ok: true }); }

    if (path === '/api/me' || path === '/api/children' || path === '/api/family' || /^\/api\/diag\//.test(path)) {
      var s = parent(); if (!s) return bad(401, 'auth');
      if (method === 'GET' && path === '/api/me') {
        var fm = pksFind_('families', function (f) { return f.id === s.family_id; });
        if (!fm) return bad(401, 'auth');
        var kids = pksAll_('children').filter(function (c) { return c.family_id === s.family_id; }).sort(function (a, b) { return a.id - b.id; }).map(function (c) {
          var d = pksFind_('diagnostics', function (x) { return x.child_id === c.id; });
          return { id: c.id, display_name: c.display_name, age: c.age, age_group: c.age_group, token: c.token, diag_id: d.id, parent_started_at: d.parent_started_at, parent_done_at: d.parent_done_at, child_started_at: d.child_started_at, child_done_at: d.child_done_at, report_generated_at: d.report_generated_at, parent_answered: Object.keys(pksAnswers_(d.id, 'parent')).length, parentTotal: pksQList_('parent-' + c.age_group).length };
        });
        return ok({ family: { id: fm.id, email: fm.email, parent_name: fm.parent_name, lang: fm.lang, consent_at: fm.consent_at }, children: kids });
      }
      if (method === 'POST' && path === '/api/children') {
        var a = Number(body.age), name = body.name;
        if (typeof name !== 'string' || !name.trim() || name.length > 40) return bad(400, 'name');
        var group = pksAgeGroupOf_(a);
        if (a % 1 !== 0 || !group) return bad(400, 'age');
        var key = function (x) { return String(x).trim().toLocaleLowerCase('ru').replace(/ё/g, 'е'); };
        var ex = pksFind_('children', function (c) { return c.family_id === s.family_id && c.age_group === group && key(c.display_name) === key(name); });
        if (ex) { var exd = pksFind_('diagnostics', function (x) { return x.child_id === ex.id; }); return ok({ ok: true, existing: true, diagnosticId: exd.id, token: ex.token, ageGroup: group }); }
        if (pksAll_('children').filter(function (c) { return c.family_id === s.family_id; }).length >= 6) return bad(400, 'too_many_children');
        var token = pksRnd_(18);
        var c = pksInsert_('children', { family_id: s.family_id, display_name: name.trim(), age: a, age_group: group, token: token, share_message: 0, created_at: pksNow_() });
        var d = pksInsert_('diagnostics', { family_id: s.family_id, child_id: c.id, age_group: group, content_version: pksContent_().version, review_status: 'auto', created_at: pksNow_() });
        pksEvent_('age_selected', d.id, group);
        return ok({ ok: true, diagnosticId: d.id, token: token, ageGroup: group });
      }
      if ((m = path.match(/^\/api\/diag\/(\d+)\/parent$/)) && method === 'GET') {
        var d1 = ownDiag(s, m[1]); if (!d1) return bad(404, 'not_found');
        return ok({ ageGroup: d1.age_group, answers: pksAnswers_(d1.id, 'parent'), done: !!d1.parent_done_at });
      }
      if ((m = path.match(/^\/api\/diag\/(\d+)\/parent\/answer$/)) && method === 'PUT') {
        var d2 = ownDiag(s, m[1]); if (!d2) return bad(404, 'not_found');
        if (d2.parent_done_at) return bad(409, 'already_done');
        var r2 = pksSaveAnswer_(d2, 'parent', body.qid, body.value);
        return r2.status === 200 ? ok({ ok: true, savedAt: pksNow_() }) : bad(r2.status, r2.error);
      }
      if ((m = path.match(/^\/api\/diag\/(\d+)\/parent\/complete$/)) && method === 'POST') {
        var d3 = ownDiag(s, m[1]); if (!d3) return bad(404, 'not_found');
        if (!d3.parent_done_at) { pksUpdate_('diagnostics', d3, { parent_done_at: pksNow_() }); pksEvent_('parent_done', d3.id, d3.age_group); }
        pksGenerate_(d3.id);
        return ok({ ok: true });
      }
      if ((m = path.match(/^\/api\/diag\/(\d+)\/report$/)) && method === 'GET') {
        var d4 = ownDiag(s, m[1]); if (!d4) return bad(404, 'not_found');
        if (!d4.parent_done_at || !d4.child_done_at) return ok({ ready: false, parentDone: !!d4.parent_done_at, childDone: !!d4.child_done_at });
        var f4 = pksFindings_(d4);
        if (!f4) return ok({ ready: false, error: 'generation_failed' });
        var child = pksFind_('children', function (x) { return x.id === d4.child_id; });
        var A = pksRequire_('analysis'), msgQ = A.CHILD_MESSAGE_Q['child-' + d4.age_group], childMessage = null;
        if (Number(child.share_message) && msgQ) { var ca = pksAnswers_(d4.id, 'child')[msgQ]; childMessage = ca && typeof ca.v === 'string' ? ca.v : null; }
        var pa = pksAnswers_(d4.id, 'parent');
        var report = pksRequire_('report').familyReport(f4, { lang: lang, childMessage: childMessage, parentStep: pa.F3 && pa.F3.v, parentProud: pa['24'] && pa['24'].v, parentChange: pa.F2 && pa.F2.v });
        var pq = pksQIndex_('parent-' + d4.age_group), qloc = pksQIndex_('parent-' + d4.age_group, lang);
        var UI = pksRequire_('report-texts').UI, plab = pksQn_('parent-' + d4.age_group, lang).scaleLabels || {};
        var outOf = { ru: 'из 5', kk: '/ 5', en: 'out of 5' }[lang];
        var lab = function (id, v) { var own = qloc[id] && qloc[id].scaleLabels; if (own) return own[v] ? v + ' — ' + own[v] : v + ' ' + outOf; return pq[id] && pq[id].type === 'scale+open' ? (UI.yn[v][lang] || UI.yn[v].ru) : plab[v] || String(v); };
        report.sections.forEach(function (sec) { (sec.items || []).forEach(function (it) { if (it.statements) it.statementTexts = it.statements.map(function (id) { return ((qloc[id] && qloc[id].text) || (pq[id] && pq[id].text)) + ' — ' + UI.yourAnswer[lang] + ': «' + lab(id, pa[id] && pa[id].v) + '»'; }); }); });
        return ok({ ready: true, childName: child.display_name, ageGroup: d4.age_group, generatedAt: d4.report_generated_at, review: d4.review_status === 'reviewed' ? 'reviewed' : 'auto', report: report });
      }
      if (method === 'DELETE' && path === '/api/family') {
        // отзыв согласия = удаление всех данных семьи
        var diags = pksAll_('diagnostics').filter(function (d) { return d.family_id === s.family_id; }).map(function (d) { return d.id; });
        diags.forEach(function (id) { pksBlobDel_('ans:' + id + ':'); pksBlobDel_('find:' + id); });
        pksDeleteRows_('safety_flags', function (f) { return diags.indexOf(f.diagnostic_id) >= 0; });
        pksDeleteRows_('diagnostics', function (d) { return d.family_id === s.family_id; });
        if (typeof clubDeleteFamily_ === 'function') clubDeleteFamily_(s.family_id);
        pksDeleteRows_('children', function (c) { return c.family_id === s.family_id; });
        pksDeleteRows_('families', function (f) { return f.id === s.family_id; });
        pksAudit_('parent:' + s.family_id, 'delete_family', s.family_id);
        res.set.pks = null;
        return ok({ ok: true });
      }
      return bad(404, 'not_found');
    }

    /* ---------- ребёнок ---------- */
    if ((m = path.match(/^\/api\/child\/([\w-]+)(\/.*)?$/))) {
      var tok = m[1], sub = m[2] || '';
      if (sub === '' && method === 'GET') {
        var c0 = pksFind_('children', function (x) { return x.token === tok; }); if (!c0) return bad(404, 'not_found');
        var d0 = pksFind_('diagnostics', function (x) { return x.child_id === c0.id; });
        var s0 = pksSession_(auth.pkc);
        var authed = !PKS_PIN_FROM[c0.age_group] || (s0 && s0.child_id === c0.id);
        return ok({ name: c0.display_name, ageGroup: c0.age_group, needsPin: !!PKS_PIN_FROM[c0.age_group], pinSet: !!c0.pin_hash, authed: !!authed, done: !!d0.child_done_at, informed: !!c0.informed_at });
      }
      if (sub === '/pin' && method === 'POST') {
        var c1 = pksFind_('children', function (x) { return x.token === tok; }); if (!c1) return bad(404, 'not_found');
        var pin = String(body.pin || '');
        if (!/^\d{4}$/.test(pin)) return bad(400, 'pin_format');
        if (pksThrottled_('p:' + c1.id)) return bad(429, 'too_many');
        if (!c1.pin_hash) pksUpdate_('children', c1, { pin_hash: pksHash_(pin) });
        else if (!pksVerify_(pin, c1.pin_hash)) return bad(401, 'wrong_pin');
        res.set.pkc = pksToken_('child', c1.family_id, c1.id, 7);
        return ok({ ok: true });
      }
      var cx = childCtx(tok); if (cx.err) return cx.err;
      if (sub === '/informed' && method === 'POST') { pksUpdate_('children', cx.child, { informed_at: pksNow_() }); return ok({ ok: true }); }
      if (sub === '/answers' && method === 'GET') return ok({ ageGroup: cx.child.age_group, answers: pksAnswers_(cx.diag.id, 'child'), done: !!cx.diag.child_done_at });
      if (sub === '/answer' && method === 'PUT') {
        if (cx.diag.child_done_at) return bad(409, 'already_done');
        var r3 = pksSaveAnswer_(cx.diag, 'child', body.qid, body.value);
        if (r3.status !== 200) return bad(r3.status, r3.error);
        var fl = pksFind_('safety_flags', function (f) { return f.diagnostic_id === cx.diag.id && f.qid === String(body.qid) && (f.category === 'safety' || f.category === 'harm'); });
        return ok({ ok: true, savedAt: pksNow_(), support: !!fl });
      }
      if (sub === '/complete' && method === 'POST') {
        pksUpdate_('children', cx.child, { share_message: body.shareMessage ? 1 : 0 });
        if (!cx.diag.child_done_at) { pksUpdate_('diagnostics', cx.diag, { child_done_at: pksNow_() }); pksEvent_('child_done', cx.diag.id, cx.diag.age_group); }
        pksGenerate_(cx.diag.id);
        return ok({ ok: true });
      }
      if (sub === '/report' && method === 'GET') {
        if (!cx.diag.child_done_at) return ok({ ready: false });
        var qId = 'child-' + cx.diag.age_group, ca2 = pksAnswers_(cx.diag.id, 'child');
        var f5 = pksRequire_('analysis').analyze({ qId: qId, childAnswers: ca2, parentAnswers: {}, rules: pksContent_().rules[qId] || {} });
        return ok({ ready: true, name: cx.child.display_name, report: pksRequire_('report').childReport(f5, { lang: lang, childAnswers: ca2 }) });
      }
      return bad(404, 'not_found');
    }

    /* ---------- администратор ---------- */
    if (method === 'POST' && path === '/api/admin/login') {
      var ADMIN = PropertiesService.getScriptProperties().getProperty('pks_admin_password') || (typeof ADMIN_KEY !== 'undefined' ? ADMIN_KEY : '');
      if (!ADMIN) return bad(503, 'admin_not_configured');
      if (pksThrottled_('a')) return bad(429, 'too_many');
      if (String(body.password || '') !== ADMIN) { Utilities.sleep(600); return bad(401, 'wrong'); }
      res.set.pka = pksToken_('admin', null, null, 1);
      pksAudit_('admin', 'login');
      return ok({ ok: true });
    }
    if (method === 'POST' && path === '/api/admin/logout') { res.set.pka = null; return ok({ ok: true }); }
    if (/^\/api\/admin\//.test(path)) {
      if (!admin()) return bad(401, 'auth');
      var D = pksAll_('diagnostics');
      if (method === 'GET' && path === '/api/admin/stats') {
        var groups = {};
        D.forEach(function (d) { var g = groups[d.age_group] || (groups[d.age_group] = { age_group: d.age_group, started: 0, parent_done: 0, child_done: 0, both_done: 0 }); g.started++; if (d.parent_done_at) g.parent_done++; if (d.child_done_at) g.child_done++; if (d.parent_done_at && d.child_done_at) g.both_done++; });
        var ev = {}; pksAll_('events').forEach(function (e) { ev[e.type] = (ev[e.type] || 0) + 1; });
        var order = ['page_view', 'start_click', 'register', 'age_selected', 'parent_start', 'parent_done', 'child_start', 'child_done', 'report_generated', 'report_download', 'club_click', 'payment_click'];
        var day = Date.now() - 864e5;
        return ok({
          families: pksAll_('families').length, diagnostics: D.length,
          started: D.filter(function (d) { return d.parent_started_at || d.child_started_at; }).length,
          completed: D.filter(function (d) { return d.parent_done_at && d.child_done_at; }).length,
          flaggedOpen: pksAll_('safety_flags').filter(function (f) { return f.status === 'new'; }).length,
          errors24h: pksAll_('errors').filter(function (e) { return new Date(e.ts).getTime() > day; }).length,
          byAge: Object.keys(groups).sort().map(function (k) { return groups[k]; }),
          funnel: order.map(function (t, i) { return { step: t, count: ev[t] || 0, fromPrev: i && ev[order[i - 1]] ? Math.round(100 * (ev[t] || 0) / ev[order[i - 1]]) : null }; }),
          contentVersion: pksContent_().version
        });
      }
      if (method === 'GET' && path === '/api/admin/diagnostics') {
        // без имён и e-mail: администратор видит только статусы
        return ok(D.slice().sort(function (a, b) { return b.id - a.id; }).slice(0, 500).map(function (d) { return { id: d.id, age_group: d.age_group, content_version: d.content_version, created_at: d.created_at, parent_done: d.parent_done_at ? 1 : 0, child_done: d.child_done_at ? 1 : 0, report_generated_at: d.report_generated_at, report_error: d.report_error, review_status: d.review_status, admin_note: d.admin_note }; }));
      }
      if ((m = path.match(/^\/api\/admin\/diagnostics\/(\d+)\/report$/)) && method === 'GET') {
        var d6 = pksFind_('diagnostics', function (x) { return x.id === Number(m[1]); }); if (!d6) return bad(404, 'not_found');
        var f6 = pksFindings_(d6); if (!f6) return bad(409, 'not_ready');
        pksAudit_('admin', 'view_report', d6.id);
        return ok({ id: d6.id, ageGroup: d6.age_group, review: d6.review_status, note: d6.admin_note, report: pksRequire_('report').familyReport(f6, { lang: lang }), findings: f6 });
      }
      if ((m = path.match(/^\/api\/admin\/diagnostics\/(\d+)\/review$/)) && method === 'POST') {
        var st = body.status; if (['auto', 'reviewed', 'flagged'].indexOf(st) < 0) return bad(400, 'status');
        var d7 = pksFind_('diagnostics', function (x) { return x.id === Number(m[1]); }); if (!d7) return bad(404, 'not_found');
        pksUpdate_('diagnostics', d7, { review_status: st, admin_note: typeof body.note === 'string' ? body.note.slice(0, 2000) : null });
        pksAudit_('admin', 'review:' + st, m[1]); return ok({ ok: true });
      }
      if ((m = path.match(/^\/api\/admin\/diagnostics\/(\d+)\/age$/)) && method === 'POST') {
        var d8 = pksFind_('diagnostics', function (x) { return x.id === Number(m[1]); }), g8 = body.ageGroup;
        if (!d8 || !PKS_AGE_GROUPS.some(function (x) { return x[0] === g8; })) return bad(400, 'bad');
        if (d8.parent_started_at || d8.child_started_at) return bad(409, 'already_started');
        pksUpdate_('diagnostics', d8, { age_group: g8 });
        var c8 = pksFind_('children', function (x) { return x.id === d8.child_id; }); if (c8) pksUpdate_('children', c8, { age_group: g8 });
        pksAudit_('admin', 'age_override:' + g8, d8.id); return ok({ ok: true });
      }
      if ((m = path.match(/^\/api\/admin\/diagnostics\/(\d+)\/regenerate$/)) && method === 'POST') { var f9 = pksGenerate_(Number(m[1])); pksAudit_('admin', 'regenerate', m[1]); return ok({ ok: !!f9 }); }
      if (method === 'GET' && path === '/api/admin/flags') return ok(pksAll_('safety_flags').slice().sort(function (a, b) { return b.id - a.id; }).map(function (f) { return { id: f.id, diagnostic_id: f.diagnostic_id, qid: f.qid, category: f.category, status: f.status, created_at: f.created_at }; }));
      if ((m = path.match(/^\/api\/admin\/flags\/(\d+)$/))) {
        var flg = pksFind_('safety_flags', function (x) { return x.id === Number(m[1]); }); if (!flg) return bad(404, 'not_found');
        if (method === 'GET') {
          // текст отмеченного ответа виден только здесь; доступ журналируется
          var av = pksAnswers_(flg.diagnostic_id, 'child')[flg.qid];
          pksAudit_('admin', 'view_flag_text', flg.id);
          return ok({ id: flg.id, diagnostic_id: flg.diagnostic_id, qid: flg.qid, category: flg.category, status: flg.status, created_at: flg.created_at, text: av ? pksRequire_('analysis').textOf(av) : null });
        }
        var st2 = body.status; if (['new', 'in_progress', 'closed'].indexOf(st2) < 0) return bad(400, 'status');
        pksUpdate_('safety_flags', flg, { status: st2 }); pksAudit_('admin', 'flag:' + st2, flg.id); return ok({ ok: true });
      }
      if (method === 'GET' && path === '/api/admin/export.csv') {
        var lines = ['diagnostic,age_group,month,parent_done,child_done,top_directions,top_needs'];
        D.forEach(function (r) {
          var f = r.report_generated_at ? pksBlobGet_('find:' + r.id) : null;
          lines.push([r.id, r.age_group, String(r.created_at).slice(0, 7), r.parent_done_at ? 1 : 0, r.child_done_at ? 1 : 0, f ? f.directions.confirmed.slice(0, 3).map(function (d) { return d.tag.slice(4); }).join('|') : '', f ? f.needs.slice(0, 3).map(function (n) { return n.tag.slice(5); }).join('|') : ''].join(','));
        });
        pksAudit_('admin', 'export_csv');
        return ok({ csv: lines.join('\n') });
      }
      if (method === 'GET' && path === '/api/admin/errors') return ok(pksAll_('errors').slice(-100).reverse());
      if (method === 'GET' && path === '/api/admin/access-log') return ok(pksAll_('access_log').slice(-200).reverse());
      if (method === 'GET' && path === '/api/admin/content') {
        var summary = {}, Q = pksContent_().questionnaires;
        Object.keys(Q).forEach(function (lg) { Object.keys(Q[lg]).forEach(function (id) {
          var all = pksQList_(id, lg); summary[id] = summary[id] || {};
          summary[id][lg] = { questions: all.length, untranslated: all.filter(function (x) { return x.untranslated; }).length, translated: Q[lg][id].translated, flags: all.filter(function (x) { return x.flags.length; }).map(function (x) { return { id: x.id, flags: x.flags }; }) };
        }); });
        return ok({ version: pksContent_().version, builtAt: pksContent_().builtAt, summary: summary });
      }
      if (method === 'POST' && path === '/api/admin/content/reload') { pksAudit_('admin', 'content_reload', pksContent_().version); return ok({ ok: true, version: pksContent_().version }); }
      return bad(404, 'not_found');
    }
    return bad(404, 'not_found');
  } catch (e) {
    pksLogErr_(path, e);
    return bad(500, 'server_error');
  } finally {
    if (lock) lock.releaseLock();
    pksCache_ = {};
  }
}

/* вход из doPost: тело запроса — JSON {"pks": {...}} */
function pksEntry_(e) {
  var req = JSON.parse(e.postData.contents).pks;
  return ContentService.createTextOutput(JSON.stringify(pksHandle_(req))).setMimeType(ContentService.MimeType.JSON);
}
