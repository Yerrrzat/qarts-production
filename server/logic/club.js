'use strict';
/* ============================================================
   Игра «Мир ÖRLE» и кабинет семьи: подписка, афиша, правила и маршруты.
   Маршруты /day, /hero, /team, /project остались от прежнего клуба, сайт ими не пользуется.
   Перенесено из gas/pks_server_club.gs без изменения правил.
   ============================================================ */
const store = require('../store');
const { pksSession_ } = require('../auth');
const { pksNow_, pksAudit_, pksEvent_, pksLogErr_, PKS_PIN_FROM } = require('./pks');

const pksAll_ = store.all, pksFind_ = store.find, pksInsert_ = store.insert, pksUpdate_ = store.update, pksDeleteRows_ = store.remove;
const pksBlobGet_ = store.blobGet, pksBlobSet_ = store.blobSet, pksBlobDel_ = store.blobDel;

/* Цены утверждены основателем — не менять. */
var CLUB_PRICES = { month: 5900, year: 59000 };
var CLUB_PLAN_DAYS = { month: 30, year: 365 };
/* Правила дней первой главы: тип, артефакт, необязательный день. Тексты — в club/content/*.json */
var CLUB_DAYS = [null,
  ['personal'], ['personal'], ['personal'], ['personal'], ['rest', null, 1], ['personal'], ['family', 'compass'],
  ['personal'], ['personal'], ['personal'], ['family'], ['personal'], ['personal'], ['personal', 'seed'],
  ['team'], ['family'], ['team'], ['team'], ['team'], ['team'], ['team', 'crystal'],
  ['family'], ['family'], ['family'], ['family'], ['family'], ['family'], ['family'], ['family'], ['family', 'tree']];
var CLUB_XP = { personal: 20, team: 25, family: 30, rest: 10 };
var CLUB_LEVELS = [0, 60, 150, 270, 420, 600, 820];
var CLUB_TERR = [['island', 1], ['garden', 8], ['city', 15], ['familylab', 22]];   // территория открывается с дня

function clubSettings_() {
  var s = pksBlobGet_('club:settings') || {};
  return { freeDays: s.freeDays == null ? 3 : Number(s.freeDays), extraChildPrice: s.extraChildPrice == null ? null : Number(s.extraChildPrice), supportWhatsapp: s.supportWhatsapp || '+77773446050', kaspiNote: s.kaspiNote || '' };
}
function clubLevel_(xp) { var l = 1; for (var i = 0; i < CLUB_LEVELS.length; i++) if (xp >= CLUB_LEVELS[i]) l = i + 1; return { level: l, xp: xp, next: CLUB_LEVELS[l] == null ? null : CLUB_LEVELS[l] }; }
function clubProg_(cid) { return pksBlobGet_('prog:' + cid) || { days: {}, art: {} }; }
function clubSummary_(p) {
  var done = 0, xp = 0;
  for (var d in p.days) if (p.days[d].d) { done++; xp += CLUB_XP[CLUB_DAYS[d][0]] || 0; }
  var last = 0; for (var i = 1; i <= 30; i++) if (p.days[i] && p.days[i].d) last = i;
  var lv = clubLevel_(xp + Object.keys(p.art || {}).length * 30);
  var terr = CLUB_TERR.filter(function (t) { return t[1] === 1 || clubUnlocked_(p, t[1]); }).map(function (t) { return t[0]; });
  return { done: done, xp: lv.xp, level: lv.level, next: lv.next, artifacts: p.art || {}, territories: terr, lastDay: last };
}
// день открыт, если предыдущий пройден или он необязательный (и открыт сам)
function clubUnlocked_(p, n) {
  if (n <= 1) return true;
  var prev = n - 1;
  if (p.days[prev] && p.days[prev].d) return true;
  return CLUB_DAYS[prev] && CLUB_DAYS[prev][2] ? clubUnlocked_(p, prev) : false;
}
function clubActiveSub_(fid) {
  var now = pksNow_(), best = null;
  pksAll_('club_subs').forEach(function (s) { if (s.family_id === fid && s.status !== 'requested' && s.ends_at && s.ends_at > now && s.starts_at <= now && (!best || s.ends_at > best.ends_at)) best = s; });
  return best;
}
function clubSubView_(fid) {
  var a = clubActiveSub_(fid), req = pksFind_('club_subs', function (s) { return s.family_id === fid && s.status === 'requested'; });
  var last = null; pksAll_('club_subs').forEach(function (s) { if (s.family_id === fid && s.ends_at && (!last || s.ends_at > last.ends_at)) last = s; });
  return { active: !!a, plan: a ? a.plan : null, endsAt: a ? a.ends_at : (last ? last.ends_at : null), cancelled: !!(a && a.cancelled_at), requested: req ? { plan: req.plan, at: req.requested_at, amount: req.amount } : null };
}
// защита детей: в командных текстах нельзя публиковать контакты и ссылки
function clubHasContacts_(t) {
  var s = String(t || '');
  return /(\+?\d[\d\s\-()]{7,}\d)|(@\w{2,})|(https?:\/\/|www\.)|(\b[\w.-]+@[\w-]+\.\w{2,})|(\b[\w-]+\.(kz|ru|com|net|org|me|io)\b)|(t\.me|wa\.me|instagram|whatsapp|телеграм|инстаграм|ватсап|tiktok|тикток)/i.test(s);
}
/* ---------- игра «Мир ÖRLE» (site/orle) ----------
   Состояние игры ребёнка лежит в orle:<id>, краткая сводка для кабинета и админки — в orlesum:<id>. */
var ORLE_MAX = 300000, ORLE_AGES = ['7-10', '11-14', '15-18'];
function orleSum_(cid) { var s = pksBlobGet_('orlesum:' + cid) || {}; return { done: s.done || 0, maker: !!s.maker, at: s.at || null }; }
function orleGift_(fid) {   // подарок: подписка действует и семья с нами не меньше 90 дней
  if (!clubActiveSub_(fid)) return false;
  var first = pksAll_('club_subs').reduce(function (a, s) { return s.family_id === fid && s.status !== 'requested' && s.starts_at && (!a || s.starts_at < a) ? s.starts_at : a; }, null);
  return !!first && clubDayAddDays_(first, 90) <= pksNow_();
}
function orlePrizes_(sum, fid) { var o = []; if (sum.done >= 20) o.push('Скидка 10%'); if (sum.maker) o.push('Мастер-класс'); if (orleGift_(fid)) o.push('Подарок за 3 месяца'); return o; }
function orleAccess_(c) { return { free: clubSettings_().freeDays, active: !!clubActiveSub_(c.family_id), gift: orleGift_(c.family_id) }; }
function orleView_(c) {
  var b = pksBlobGet_('orle:' + c.id) || {};
  return { name: c.display_name, age: Math.max(0, ORLE_AGES.indexOf(c.age_group)), rev: b.rev || 0, s: b.s || null, access: orleAccess_(c) };
}
function orleSave_(c, body, bad, ok) {
  var s = body.s, S, prev = pksBlobGet_('orle:' + c.id) || {}, sum = orleSum_(c.id), acc = orleAccess_(c);
  if (typeof s !== 'string') return bad(400, 'state');
  if (s.length > ORLE_MAX) return bad(400, 'too_long');
  try { S = JSON.parse(s); } catch (e) { return bad(400, 'state'); }
  var k = S && S.v === 1 && Array.isArray(S.kids) && S.kids.length === 1 && S.kids[0], days = k && k.done && typeof k.done === 'object' && !Array.isArray(k.done) ? Object.keys(k.done).map(Number) : null;
  if (!days || days.length > 30 || days.some(function (d) { return !(d >= 1 && d <= 30 && d % 1 === 0); })) return bad(400, 'state');
  if ((prev.rev || 0) !== (Number(body.base) || 0)) return ok(Object.assign({ conflict: true }, orleView_(c)));   // играли на другом устройстве
  var done = days.length;
  if (done > acc.free && done > sum.done && !acc.active) return bad(402, 'subscription');   // уже пройденное после конца подписки не пропадает
  var rev = (prev.rev || 0) + 1;
  pksBlobSet_('orle:' + c.id, { rev: rev, s: s });
  for (var d = sum.done + 1; d <= done; d++) pksEvent_('club_day_done', d, c.age_group);
  pksBlobSet_('orlesum:' + c.id, { done: done, maker: !!(k.badges && k.badges.maker), at: pksNow_() });
  return ok({ rev: rev, access: acc });
}
// отчёт для родителя: без дневника, настроения и черновиков; у 11–18 лет — ещё и без собственных текстов и решений
function orleReport_(c) {
  var v = orleView_(c), out = { v: 1, on: true, kids: [] };
  if (!v.s) { v.s = null; return v; }
  var S = JSON.parse(v.s), k = S.kids[0], done = {}, log = {}, young = c.age_group === '7-10';
  Object.keys(k.done).forEach(function (d) { done[d] = { at: k.done[d].at }; });
  Object.keys(k.log || {}).forEach(function (d) { var l = Object.assign({}, k.log[d], { fl: -1 }); if (!young) { l.made = []; l.ev = -1; l.fam = ''; } log[d] = l; });
  out.lang = S.lang; out.kids.push({ name: k.name, age: v.age, done: done, log: log, badges: k.badges, ls: { 'orle-shot': (k.ls || {})['orle-shot'], 'orle-avatar': (k.ls || {})['orle-avatar'] } });
  v.s = JSON.stringify(out); return v;
}
function clubDayAddDays_(iso, days) { return new Date(new Date(iso).getTime() + days * 864e5).toISOString(); }

/* ---------- маршруты ---------- */
function clubRoute_(method, path, body, auth, lang, res, bad, ok) {
  var m;
  var parent = function () { var s = pksSession_(auth.pks); return s && s.kind === 'parent' ? s : null; };
  var admin = function () { var s = pksSession_(auth.pka); return s && s.kind === 'admin' ? s : null; };

  /* ===== ребёнок: /api/club/c/<token>/… ===== */
  if ((m = path.match(/^\/api\/club\/c\/([\w-]+)(\/.*)?$/))) {
    var tok = m[1], sub = m[2] || '';
    var c = pksFind_('children', function (x) { return x.token === tok; });
    if (!c) return bad(404, 'not_found');
    var needPin = !!PKS_PIN_FROM[c.age_group], sess = pksSession_(auth.pkc);
    var authed = !needPin || (sess && sess.kind === 'child' && sess.child_id === c.id);
    var st = clubSettings_(), subv = clubSubView_(c.family_id);
    if (sub === '' && method === 'GET') {
      var p0 = authed ? clubProg_(c.id) : null;
      return ok({ name: c.display_name, ageGroup: c.age_group, needsPin: needPin, pinSet: !!c.pin_hash, authed: !!authed,
        hero: authed ? pksBlobGet_('hero:' + c.id) : null, progress: p0 ? clubSummary_(p0) : null,
        days: p0 ? clubDaysState_(p0, st, subv) : null, access: { freeDays: st.freeDays, active: subv.active } });
    }
    if (!authed) return bad(401, 'pin');
    if (sub === '/orle' && method === 'GET') return ok(orleView_(c));
    if (sub === '/orle' && method === 'PUT') return orleSave_(c, body, bad, ok);
    if (sub === '/hero' && method === 'PUT') {
      var h = body.hero || {}, nick = String(h.nick || '').trim().slice(0, 24);
      if (!nick) return bad(400, 'nick');
      if (clubHasContacts_(nick)) return bad(400, 'contacts');
      var hero = { nick: nick, skin: Number(h.skin) || 0, hair: Number(h.hair) || 0, hairColor: Number(h.hairColor) || 0, outfit: Number(h.outfit) || 0, color: Number(h.color) || 0, acc: Number(h.acc) || 0, bg: Number(h.bg) || 0, updated: pksNow_() };
      pksBlobSet_('hero:' + c.id, hero);
      return ok({ ok: true, hero: hero });
    }
    if ((m = sub.match(/^\/day\/(\d+)(\/start|\/complete)?$/))) {
      var n = Number(m[1]), act = m[2] || '';
      if (!CLUB_DAYS[n]) return bad(404, 'not_found');
      var p = clubProg_(c.id);
      if (!clubUnlocked_(p, n)) return bad(403, 'locked');
      if (n > st.freeDays && !subv.active) return bad(402, 'subscription');
      var rec = p.days[n] || (p.days[n] = { s: pksNow_() });
      if (method === 'GET' && act === '') return ok({ day: n, rec: rec });
      if (method === 'POST' && act === '/start') { pksBlobSet_('prog:' + c.id, p); pksEvent_('club_day_start', n, c.age_group); return ok({ ok: true }); }
      if ((method === 'PUT' && act === '') || (method === 'POST' && act === '/complete')) {
        var ans = body.answers && typeof body.answers === 'object' ? body.answers : {};
        var txt = JSON.stringify(ans); if (txt.length > 8000) return bad(400, 'too_long');
        // командные карточки: проверка на контакты до сохранения
        var team = body.team && typeof body.team === 'object' ? body.team : {};
        for (var tk in team) { if (String(team[tk]).length > 400) return bad(400, 'too_long'); if (clubHasContacts_(team[tk])) return bad(400, 'contacts'); }
        rec.a = ans;
        rec.share = body.share == null ? (c.age_group === '7-10') : !!body.share;
        var award = null, first = false;
        if (act === '/complete') {
          if (!rec.d) {
            first = true; rec.d = pksNow_();
            var heroB = pksBlobGet_('hero:' + c.id) || {};
            for (var k2 in team) if (String(team[k2]).trim()) pksInsert_('club_team', { age_group: c.age_group, day: n, child_id: c.id, hero: heroB.nick || 'Созидатель', text: String(team[k2]).trim(), status: 'pending', created_at: pksNow_() });
            var art = CLUB_DAYS[n][1];
            if (art && !(p.art || {})[art]) { (p.art = p.art || {})[art] = pksNow_(); award = art; }
            pksEvent_('club_day_done', n, c.age_group);
          }
        }
        pksBlobSet_('prog:' + c.id, p);
        return ok({ ok: true, first: first, xp: first ? CLUB_XP[CLUB_DAYS[n][0]] : 0, artifact: award, progress: clubSummary_(p) });
      }
      return bad(405, 'method');
    }
    if (sub === '/project' && method === 'GET') return ok(pksBlobGet_('proj:' + c.family_id));
    if (sub === '/project' && method === 'PUT') {
      // семейный проект общий для семьи: ребёнок заполняет его вместе с родителем в днях 24–29
      var pj = body.project || {}, cur = pksBlobGet_('proj:' + c.family_id) || { created_at: pksNow_() };
      ['title', 'kind', 'descr', 'presentation', 'result'].forEach(function (k) { if (pj[k] != null) cur[k] = String(pj[k]).slice(0, 3000); });
      if (Array.isArray(pj.plan)) cur.plan = pj.plan.slice(0, 20).map(function (x) { return { step: String(x.step || '').slice(0, 200), who: String(x.who || '').slice(0, 60), done: !!x.done }; });
      if (Array.isArray(pj.members)) cur.members = pj.members.slice(0, 10).map(function (x) { return String(x).slice(0, 60); });
      cur.updated_at = pksNow_(); pksBlobSet_('proj:' + c.family_id, cur);
      return ok({ ok: true, project: cur });
    }
    if ((m = sub.match(/^\/day\/(\d+)\/share$/)) && method === 'POST') {
      var p1 = clubProg_(c.id), r1 = p1.days[Number(m[1])]; if (!r1) return bad(404, 'not_found');
      r1.share = !!body.share; pksBlobSet_('prog:' + c.id, p1); return ok({ ok: true });
    }
    if ((m = sub.match(/^\/team\/(\d+)$/)) && method === 'GET') {
      var dn = Number(m[1]);
      var rows = pksAll_('club_team').filter(function (t) { return t.age_group === c.age_group && (t.status === 'approved' || t.child_id === c.id); });
      if (dn) rows = rows.filter(function (t) { return t.day === dn; });
      return ok(rows.slice(-120).map(function (t) { return { id: t.id, day: t.day, hero: t.hero, text: t.text, mine: t.child_id === c.id, status: t.child_id === c.id ? t.status : 'approved' }; }));
    }
    if ((m = sub.match(/^\/team\/report\/(\d+)$/)) && method === 'POST') {
      var tr = pksFind_('club_team', function (t) { return t.id === Number(m[1]) && t.age_group === c.age_group; }); if (!tr) return bad(404, 'not_found');
      if (tr.status === 'approved') pksUpdate_('club_team', tr, { status: 'reported' });
      pksAudit_('child:' + c.id, 'team_report', tr.id);
      return ok({ ok: true });
    }
    return bad(404, 'not_found');
  }

  /* ===== администратор: /api/club/admin/… ===== */
  if (/^\/api\/club\/admin\//.test(path)) {
    if (!admin()) return bad(401, 'auth');
    return clubAdmin_(method, path, body, ok, bad);
  }

  /* ===== родитель: /api/club/… ===== */
  var s = parent(); if (!s) return bad(401, 'auth');
  var fid = s.family_id;
  var fam = pksFind_('families', function (f) { return f.id === fid; }); if (!fam) return bad(401, 'auth');
  var kids = pksAll_('children').filter(function (x) { return x.family_id === fid; }).sort(function (a, b) { return a.id - b.id; });
  if (method === 'GET' && path === '/api/club/family') {
    var stf = clubSettings_(), rem = pksFind_('club_reminders', function (r) { return r.family_id === fid; });
    return ok({ family: { parent_name: fam.parent_name, email: fam.email },
      children: kids.map(function (x) { var p = clubProg_(x.id), hero = pksBlobGet_('hero:' + x.id); return { id: x.id, name: x.display_name, age: x.age, ageGroup: x.age_group, token: x.token, hero: hero, progress: clubSummary_(p) }; }),
      sub: clubSubView_(fid), prices: CLUB_PRICES, settings: { freeDays: stf.freeDays, supportWhatsapp: stf.supportWhatsapp, kaspiNote: stf.kaspiNote },
      project: pksBlobGet_('proj:' + fid), reminders: rem ? { freq: rem.freq, weekday: rem.weekday, hour: rem.hour } : { freq: 'off', weekday: 6, hour: 18 } });
  }
  if ((m = path.match(/^\/api\/club\/child\/(\d+)$/)) && method === 'GET') {
    var kc = kids.filter(function (x) { return x.id === Number(m[1]); })[0]; if (!kc) return bad(404, 'not_found');
    var pp = clubProg_(kc.id), out = {};
    for (var dd in pp.days) { var r = pp.days[dd]; out[dd] = { started: r.s, done: r.d || null, shared: !!r.share, answers: r.share ? r.a : null }; }
    return ok({ name: kc.display_name, ageGroup: kc.age_group, progress: clubSummary_(pp), days: out });
  }
  if (method === 'GET' && path === '/api/club/orle') return ok({ gift: orleGift_(fid), children: kids.map(function (x) { return Object.assign({ id: x.id }, orleSum_(x.id)); }) });
  if ((m = path.match(/^\/api\/club\/child\/(\d+)\/orle$/)) && method === 'GET') {
    var ko = kids.filter(function (x) { return x.id === Number(m[1]); })[0]; if (!ko) return bad(404, 'not_found');
    return ok(orleReport_(ko));
  }
  if (method === 'PUT' && path === '/api/club/project') {
    var pj = body.project || {}, cur = pksBlobGet_('proj:' + fid) || { created_at: pksNow_() };
    ['title', 'kind', 'descr', 'result', 'presentation'].forEach(function (k) { if (pj[k] != null) cur[k] = String(pj[k]).slice(0, 3000); });
    if (Array.isArray(pj.plan)) cur.plan = pj.plan.slice(0, 20).map(function (x) { return { step: String(x.step || '').slice(0, 200), who: String(x.who || '').slice(0, 60), done: !!x.done }; });
    if (Array.isArray(pj.members)) cur.members = pj.members.slice(0, 10).map(function (x) { return String(x).slice(0, 40); });
    if (pj.portfolio != null) cur.portfolio = !!pj.portfolio;
    if (pj.galleryConsent != null) { cur.galleryConsent = !!pj.galleryConsent; cur.galleryConsentAt = pj.galleryConsent ? pksNow_() : null; pksAudit_('parent:' + fid, 'gallery_consent', String(!!pj.galleryConsent)); }
    cur.updated_at = pksNow_();
    pksBlobSet_('proj:' + fid, cur);
    return ok({ ok: true, project: cur });
  }
  if (method === 'POST' && path === '/api/club/sub/request') {
    var plan = body.plan === 'year' ? 'year' : body.plan === 'month' ? 'month' : null; if (!plan) return bad(400, 'plan');
    var ex = pksFind_('club_subs', function (x) { return x.family_id === fid && x.status === 'requested'; });
    if (ex) pksUpdate_('club_subs', ex, { plan: plan, amount: CLUB_PRICES[plan], requested_at: pksNow_() });
    else pksInsert_('club_subs', { family_id: fid, plan: plan, status: 'requested', amount: CLUB_PRICES[plan], requested_at: pksNow_(), created_at: pksNow_() });
    pksAudit_('parent:' + fid, 'sub_request', plan);
    return ok({ ok: true, sub: clubSubView_(fid) });
  }
  if (method === 'POST' && path === '/api/club/sub/cancel') {
    var rq = pksFind_('club_subs', function (x) { return x.family_id === fid && x.status === 'requested'; });
    if (rq) pksDeleteRows_('club_subs', function (x) { return x.id === rq.id; });
    var ac = clubActiveSub_(fid); if (ac && !ac.cancelled_at) pksUpdate_('club_subs', ac, { cancelled_at: pksNow_() });   // доступ сохраняется до конца оплаченного периода
    pksAudit_('parent:' + fid, 'sub_cancel', ac ? ac.id : null);
    return ok({ ok: true, sub: clubSubView_(fid) });
  }
  if (method === 'GET' && path === '/api/club/payments') {
    return ok(pksAll_('club_pay').filter(function (x) { return x.family_id === fid; }).sort(function (a, b) { return b.id - a.id; }).map(function (x) { return { id: x.id, kind: x.kind, amount: x.amount, status: x.status, method: x.method, from: x.service_from, to: x.service_to, at: x.created_at }; }));
  }
  if (method === 'PUT' && path === '/api/club/reminders') {
    var fq = ['off', 'weekly', 'twice'].indexOf(body.freq) >= 0 ? body.freq : 'off', wd = Math.max(0, Math.min(6, Number(body.weekday) || 0)), hr = Math.max(8, Math.min(20, Number(body.hour) || 18));
    var rr = pksFind_('club_reminders', function (r) { return r.family_id === fid; });
    if (rr) pksUpdate_('club_reminders', rr, { freq: fq, weekday: wd, hour: hr, updated_at: pksNow_() });
    else pksInsert_('club_reminders', { family_id: fid, freq: fq, weekday: wd, hour: hr, updated_at: pksNow_() });
    return ok({ ok: true });
  }
  if (method === 'GET' && path === '/api/club/events') {
    var regs = pksAll_('club_regs');
    var mine = regs.filter(function (r) { return r.family_id === fid; });
    var member = clubSubView_(fid).active;
    return ok({ member: member, events: pksAll_('club_events').filter(function (e) { return e.status === 'published' || mine.some(function (r) { return r.event_id === e.id; }); }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).map(function (e) {
      var taken = regs.filter(function (r) { return r.event_id === e.id && r.status !== 'cancelled'; }).length;
      return clubEventView_(e, { left: e.seats ? Math.max(0, e.seats - taken) : null, mine: mine.filter(function (r) { return r.event_id === e.id && r.status !== 'cancelled'; }).map(function (r) { return { id: r.id, child_id: r.child_id, status: r.status, amount: r.amount }; }) });
    }) });
  }
  if ((m = path.match(/^\/api\/club\/events\/(\d+)\/register$/)) && method === 'POST') {
    var ev = pksFind_('club_events', function (e) { return e.id === Number(m[1]) && e.status === 'published'; }); if (!ev) return bad(404, 'not_found');
    var ch = kids.filter(function (x) { return x.id === Number(body.childId); })[0]; if (!ch) return bad(400, 'child');
    if (ev.format === 'offline' && !body.consent) return bad(400, 'consent');
    var taken2 = pksAll_('club_regs').filter(function (r) { return r.event_id === ev.id && r.status !== 'cancelled'; });
    if (taken2.some(function (r) { return r.child_id === ch.id; })) return bad(409, 'already');
    if (ev.seats && taken2.length >= ev.seats) return bad(409, 'full');
    var price = clubSubView_(fid).active && ev.member_price != null ? ev.member_price : (ev.price || 0);
    var reg = pksInsert_('club_regs', { event_id: ev.id, family_id: fid, child_id: ch.id, status: price > 0 ? 'pending' : 'confirmed', amount: price, paid: 0, consent_at: body.consent ? pksNow_() : null, created_at: pksNow_() });
    pksAudit_('parent:' + fid, 'event_register', reg.id);
    return ok({ ok: true, reg: { id: reg.id, status: reg.status, amount: price } });
  }
  if ((m = path.match(/^\/api\/club\/regs\/(\d+)\/cancel$/)) && method === 'POST') {
    var rg = pksFind_('club_regs', function (r) { return r.id === Number(m[1]) && r.family_id === fid; }); if (!rg) return bad(404, 'not_found');
    if (rg.status === 'attended') return bad(409, 'attended');
    pksUpdate_('club_regs', rg, { status: 'cancelled' });   // возврат оплаты — по правилам события, через администратора
    return ok({ ok: true, refundByAdmin: Number(rg.paid) > 0 });
  }
  return bad(404, 'not_found');
}

function clubEventView_(e, extra) {
  var o = { id: e.id, title: e.title, descr: e.descr, age: e.age, format: e.format, date: e.date, time: e.time, place: e.place, price: e.price || 0, member_price: e.member_price, seats: e.seats, status: e.status, image: e.image, cancel_rules: e.cancel_rules };
  for (var k in extra || {}) o[k] = extra[k];
  return o;
}
function clubDaysState_(p, st, subv) {
  var out = [];
  for (var n = 1; n <= 30; n++) { var r = p.days[n]; out.push({ n: n, done: !!(r && r.d), started: !!(r && r.s), unlocked: clubUnlocked_(p, n), paid: n > st.freeDays, open: n <= st.freeDays || subv.active, share: r ? !!r.share : null }); }
  return out;
}

/* ---------- администратор ---------- */
function clubAdmin_(method, path, body, ok, bad) {
  var m, now = pksNow_();
  if (method === 'GET' && path === '/api/club/admin/finance') return ok(clubFinance_());
  if (method === 'GET' && path === '/api/club/admin/report') { pksAudit_('admin', 'club_report'); return ok(clubReport_()); }
  if (method === 'GET' && path === '/api/club/admin/families') {
    var fams = pksAll_('families'), kids = pksAll_('children');
    return ok(fams.map(function (f) {
      var sv = clubSubView_(f.id), ks = kids.filter(function (c) { return c.family_id === f.id; });
      return { id: f.id, email: f.email, parent_name: f.parent_name, created_at: f.created_at, children: ks.map(function (c) { var su = clubSummary_(clubProg_(c.id)); return { id: c.id, name: c.display_name, ageGroup: c.age_group, done: su.done, level: su.level }; }), sub: sv };
    }).sort(function (a, b) { return b.id - a.id; }));
  }
  if (method === 'GET' && path === '/api/club/admin/orle') return ok(pksAll_('children').map(function (c) { var sm = orleSum_(c.id); return { id: c.id, done: sm.done, at: sm.at, prizes: orlePrizes_(sm, c.family_id) }; }));
  if (method === 'GET' && path === '/api/club/admin/subs') return ok(pksAll_('club_subs').slice().sort(function (a, b) { return b.id - a.id; }));
  if (method === 'GET' && path === '/api/club/admin/payments') return ok(pksAll_('club_pay').slice().sort(function (a, b) { return b.id - a.id; }));
  if (method === 'POST' && path === '/api/club/admin/pay') {
    // подтверждение оплаты подписки, полученной вне сайта (например, Kaspi). Повтор с тем же номером операции не создаёт второй платёж.
    var fid = Number(body.family_id), kind = body.kind, amount = Number(body.amount), ref = String(body.ref || '').trim();
    if (!pksFind_('families', function (f) { return f.id === fid; })) return bad(400, 'family');
    if (['sub_month', 'sub_year'].indexOf(kind) < 0) return bad(400, 'kind');
    if (!(amount > 0)) return bad(400, 'amount');
    if (!ref) return bad(400, 'ref');
    var dup = pksFind_('club_pay', function (x) { return x.ref === ref && x.kind !== 'refund'; });
    if (dup) return ok({ ok: true, duplicate: true, payment: dup });
    var plan = kind === 'sub_year' ? 'year' : 'month';
    var act = clubActiveSub_(fid), from = act ? act.ends_at : now, to = clubDayAddDays_(from, CLUB_PLAN_DAYS[plan]);
    var req = pksFind_('club_subs', function (x) { return x.family_id === fid && x.status === 'requested'; });
    var sub = req ? (pksUpdate_('club_subs', req, { plan: plan, status: 'active', starts_at: from, ends_at: to, amount: amount }), req) : pksInsert_('club_subs', { family_id: fid, plan: plan, status: 'active', starts_at: from, ends_at: to, amount: amount, created_at: now });
    var pay = pksInsert_('club_pay', { family_id: fid, kind: kind, amount: amount, fee: Number(body.fee) || 0, status: 'paid', method: String(body.method || 'kaspi').slice(0, 30), ref: ref, service_from: from, service_to: to, created_at: now, by: 'admin' });
    pksAudit_('admin', 'pay_' + kind, fid + ':' + pay.id);
    return ok({ ok: true, payment: pay, sub: sub, renewal: !!act });
  }
  if (method === 'POST' && path === '/api/club/admin/pay-failed') {
    var pf = pksInsert_('club_pay', { family_id: Number(body.family_id), kind: body.kind || 'sub_month', amount: Number(body.amount) || 0, fee: 0, status: 'failed', method: String(body.method || 'kaspi'), ref: String(body.ref || ''), created_at: now, by: 'admin' });
    return ok({ ok: true, payment: pf });
  }
  if ((m = path.match(/^\/api\/club\/admin\/refund\/(\d+)$/)) && method === 'POST') {
    var orig = pksFind_('club_pay', function (x) { return x.id === Number(m[1]) && x.status === 'paid'; }); if (!orig) return bad(404, 'not_found');
    var amt = Number(body.amount) || orig.amount; if (amt > orig.amount) return bad(400, 'amount');
    if (pksFind_('club_pay', function (x) { return x.refund_of === orig.id; })) return bad(409, 'already_refunded');
    var rf = pksInsert_('club_pay', { family_id: orig.family_id, kind: 'refund', amount: amt, fee: 0, status: 'refunded', method: orig.method, ref: 'refund:' + orig.id, event_id: orig.event_id, reg_id: orig.reg_id, refund_of: orig.id, created_at: now, by: 'admin' });
    if (body.endAccess && orig.kind.indexOf('sub_') === 0) { var sb = pksFind_('club_subs', function (x) { return x.family_id === orig.family_id && x.ends_at === orig.service_to; }); if (sb) pksUpdate_('club_subs', sb, { ends_at: now, status: 'ended' }); }
    pksAudit_('admin', 'refund', orig.id);
    return ok({ ok: true, refund: rf });
  }
  if ((m = path.match(/^\/api\/club\/admin\/sub\/(\d+)$/)) && method === 'POST') {
    var s2 = pksFind_('club_subs', function (x) { return x.id === Number(m[1]); }); if (!s2) return bad(404, 'not_found');
    if (!String(body.reason || '').trim()) return bad(400, 'reason');
    var patch = {}; if (body.ends_at) patch.ends_at = new Date(body.ends_at).toISOString(); if (body.status) patch.status = String(body.status);
    pksUpdate_('club_subs', s2, patch); pksAudit_('admin', 'sub_change:' + String(body.reason).slice(0, 80), s2.id);
    return ok({ ok: true });
  }
  /* мероприятия */
  if (method === 'GET' && path === '/api/club/admin/events') {
    var regs = pksAll_('club_regs');
    return ok(pksAll_('club_events').slice().sort(function (a, b) { return b.id - a.id; }).map(function (e) { var rs = regs.filter(function (r) { return r.event_id === e.id; }); return clubEventView_(e, { regs: rs.filter(function (r) { return r.status !== 'cancelled'; }).length, paid: rs.reduce(function (a, r) { return a + (Number(r.paid) || 0); }, 0) }); }));
  }
  if ((method === 'POST' && path === '/api/club/admin/events') || ((m = path.match(/^\/api\/club\/admin\/events\/(\d+)$/)) && method === 'PUT')) {
    var e = body.event || {};
    if (!String(e.title || '').trim()) return bad(400, 'title');
    if (['online', 'offline'].indexOf(e.format) < 0) return bad(400, 'format');
    var row = { title: String(e.title).slice(0, 120), descr: String(e.descr || '').slice(0, 2000), age: String(e.age || 'все'), format: e.format, date: String(e.date || ''), time: String(e.time || ''), place: String(e.place || ''), price: Math.max(0, Number(e.price) || 0), member_price: e.member_price === '' || e.member_price == null ? null : Math.max(0, Number(e.member_price)), seats: Number(e.seats) > 0 ? Number(e.seats) : null, status: ['draft', 'published', 'cancelled', 'done'].indexOf(e.status) >= 0 ? e.status : 'draft', image: String(e.image || '').slice(0, 500), cancel_rules: String(e.cancel_rules || '').slice(0, 500) };
    if (m) { var ex = pksFind_('club_events', function (x) { return x.id === Number(m[1]); }); if (!ex) return bad(404, 'not_found'); pksUpdate_('club_events', ex, row); pksAudit_('admin', 'event_edit', ex.id); return ok({ ok: true, event: ex }); }
    row.created_at = now; var ne = pksInsert_('club_events', row); pksAudit_('admin', 'event_create', ne.id); return ok({ ok: true, event: ne });
  }
  if ((m = path.match(/^\/api\/club\/admin\/events\/(\d+)\/regs$/)) && method === 'GET') {
    var kids2 = pksAll_('children'), fams2 = pksAll_('families');
    return ok(pksAll_('club_regs').filter(function (r) { return r.event_id === Number(m[1]); }).map(function (r) { var c = kids2.filter(function (k) { return k.id === r.child_id; })[0] || {}, f = fams2.filter(function (k) { return k.id === r.family_id; })[0] || {}; return { id: r.id, status: r.status, amount: r.amount, paid: r.paid, consent_at: r.consent_at, child: c.display_name, ageGroup: c.age_group, parent: f.parent_name, email: f.email, created_at: r.created_at }; }));
  }
  if ((m = path.match(/^\/api\/club\/admin\/regs\/(\d+)$/)) && method === 'POST') {
    var rg = pksFind_('club_regs', function (r) { return r.id === Number(m[1]); }); if (!rg) return bad(404, 'not_found');
    var stt = body.status;
    if (stt === 'paid') {
      var ref2 = String(body.ref || '').trim(); if (!ref2) return bad(400, 'ref');
      if (pksFind_('club_pay', function (x) { return x.ref === ref2 && x.kind !== 'refund'; })) return ok({ ok: true, duplicate: true });
      var ev = pksFind_('club_events', function (x) { return x.id === rg.event_id; }) || {};
      pksInsert_('club_pay', { family_id: rg.family_id, kind: 'event', amount: Number(body.amount) || rg.amount, fee: Number(body.fee) || 0, status: 'paid', method: String(body.method || 'kaspi'), ref: ref2, event_id: rg.event_id, reg_id: rg.id, service_from: ev.date ? new Date(ev.date).toISOString() : now, service_to: ev.date ? new Date(ev.date).toISOString() : now, created_at: now, by: 'admin' });
      pksUpdate_('club_regs', rg, { status: 'confirmed', paid: Number(body.amount) || rg.amount });
    } else if (['confirmed', 'attended', 'cancelled', 'pending'].indexOf(stt) >= 0) pksUpdate_('club_regs', rg, { status: stt });
    else return bad(400, 'status');
    pksAudit_('admin', 'reg_' + stt, rg.id);
    return ok({ ok: true });
  }
  /* модерация командной доски */
  if (method === 'GET' && path === '/api/club/admin/team') return ok(pksAll_('club_team').filter(function (t) { return t.status === 'pending' || t.status === 'reported'; }).concat(pksAll_('club_team').filter(function (t) { return t.status === 'approved'; }).slice(-30)));
  if ((m = path.match(/^\/api\/club\/admin\/team\/(\d+)$/)) && method === 'POST') {
    var t = pksFind_('club_team', function (x) { return x.id === Number(m[1]); }); if (!t) return bad(404, 'not_found');
    if (['approved', 'rejected'].indexOf(body.status) < 0) return bad(400, 'status');
    pksUpdate_('club_team', t, { status: body.status }); pksAudit_('admin', 'team_' + body.status, t.id);
    return ok({ ok: true });
  }
  /* расходы и настройки */
  if (method === 'GET' && path === '/api/club/admin/expenses') return ok(pksAll_('club_expenses').slice().sort(function (a, b) { return b.id - a.id; }));
  if (method === 'POST' && path === '/api/club/admin/expenses') {
    if (!/^\d{4}-\d{2}$/.test(String(body.month))) return bad(400, 'month');
    if (!(Number(body.amount) > 0)) return bad(400, 'amount');
    var xp = pksInsert_('club_expenses', { month: String(body.month), category: String(body.category || 'Прочее').slice(0, 60), amount: Number(body.amount), note: String(body.note || '').slice(0, 200), created_at: now });
    pksAudit_('admin', 'expense_add', xp.id); return ok({ ok: true });
  }
  if ((m = path.match(/^\/api\/club\/admin\/expenses\/(\d+)$/)) && method === 'DELETE') { pksDeleteRows_('club_expenses', function (x) { return x.id === Number(m[1]); }); pksAudit_('admin', 'expense_del', m[1]); return ok({ ok: true }); }
  if (method === 'GET' && path === '/api/club/admin/settings') return ok(clubSettings_());
  if (method === 'PUT' && path === '/api/club/admin/settings') {
    var cur = pksBlobGet_('club:settings') || {};
    if (body.freeDays != null) cur.freeDays = Math.max(0, Math.min(30, Number(body.freeDays) || 0));
    if (body.extraChildPrice !== undefined) cur.extraChildPrice = body.extraChildPrice === '' || body.extraChildPrice == null ? null : Number(body.extraChildPrice);
    if (body.kaspiNote != null) cur.kaspiNote = String(body.kaspiNote).slice(0, 500);
    pksBlobSet_('club:settings', cur); pksAudit_('admin', 'club_settings'); return ok({ ok: true, settings: clubSettings_() });
  }
  if (method === 'GET' && path === '/api/club/admin/activity') {
    var by = {};
    store.clubEvents().forEach(function (x) { var k = x.age_group || '?'; by[k] = by[k] || { starts: 0, done: 0, days: {} }; if (x.type === 'club_day_start') by[k].starts += x.n; else { by[k].done += x.n; by[k].days[x.day] = (by[k].days[x.day] || 0) + x.n; } });
    var projects = pksAll_('families').filter(function (f) { var p = pksBlobGet_('proj:' + f.id); return p && p.title; }).length;
    return ok({ byAge: by, projects: projects });
  }
  return bad(404, 'not_found');
}

/* Финансы: продажи, поступления, возвраты, комиссии, обязательства по будущему доступу и выручка по периодам обслуживания. */
/* отчёт для таблиц: без имён, почты, номеров семей и личных ответов. Разделитель «;» понимает русский Excel, время — Казахстан (UTC+5) */
function clubCsv_(rows) {
  return rows.map(function (r) { return r.map(function (v) { var s = String(v == null ? '' : v); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';'); }).join('\r\n');
}
function clubReport_() {
  var day = function (iso) { return iso ? new Date(new Date(iso).getTime() + 5 * 36e5).toISOString().slice(0, 10).split('-').reverse().join('.') : ''; };
  var game = pksAll_('children').map(function (c) { var s = orleSum_(c.id); return [c.age_group, s.done, day(s.at), clubActiveSub_(c.family_id) ? 'да' : 'нет']; })
    .sort(function (a, b) { return ORLE_AGES.indexOf(a[0]) - ORLE_AGES.indexOf(b[0]) || b[1] - a[1]; });
  var KIND = { sub_month: 'месяц', sub_year: 'год', event: 'мероприятие', refund: 'возврат' }, STATUS = { paid: 'оплачено', failed: 'не прошла', refunded: 'возврат' };
  var pay = pksAll_('club_pay').slice().sort(function (a, b) { return a.id - b.id; }).map(function (p) { return [p.id, day(p.created_at), KIND[p.kind] || p.kind, (p.kind === 'refund' ? -1 : 1) * (Number(p.amount) || 0), Number(p.fee) || 0, STATUS[p.status] || p.status, p.method, p.refund_of || '']; });
  return { game: clubCsv_([['Возраст', 'Пройдено дней', 'Последняя игра', 'Подписка действует']].concat(game)), pay: clubCsv_([['№ оплаты', 'Дата', 'Тариф', 'Сумма, ₸', 'Комиссия, ₸', 'Статус', 'Способ', 'Возврат по оплате №']].concat(pay)) };
}
function clubFinance_() {
  var pays = pksAll_('club_pay'), subs = pksAll_('club_subs'), now = new Date(), nowIso = now.toISOString();
  var sum = function (arr) { return arr.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0); };
  var paid = pays.filter(function (p) { return p.status === 'paid'; }), refunds = pays.filter(function (p) { return p.kind === 'refund'; });
  var active = {}; subs.forEach(function (s) { if (s.status !== 'requested' && s.ends_at > nowIso && s.starts_at <= nowIso) active[s.family_id] = s; });
  var act = Object.keys(active).map(function (k) { return active[k]; });
  var byMonth = {}, deferred = 0;
  var add = function (ym, k, v) { byMonth[ym] = byMonth[ym] || { cash: 0, refunds: 0, fees: 0, recognized: 0, events: 0, expenses: 0 }; byMonth[ym][k] += v; };
  paid.forEach(function (p) {
    add(p.created_at.slice(0, 7), 'cash', Number(p.amount) || 0); add(p.created_at.slice(0, 7), 'fees', Number(p.fee) || 0);
    if (p.kind === 'event') { add((p.service_from || p.created_at).slice(0, 7), 'events', Number(p.amount) || 0); return; }
    var refunded = refunds.filter(function (r) { return r.refund_of === p.id; }); var net = (Number(p.amount) || 0) - sum(refunded);
    var a = new Date(p.service_from).getTime(), b = new Date(p.service_to).getTime(), total = (b - a) / 864e5; if (!(total > 0)) return;
    // равномерно по дням периода обслуживания
    for (var t = a; t < b; t += 864e5) add(new Date(t).toISOString().slice(0, 7), 'recognized', net / total);
    if (b > now.getTime()) deferred += net * Math.min(1, (b - Math.max(a, now.getTime())) / (b - a));
  });
  refunds.forEach(function (r) { add(r.created_at.slice(0, 7), 'refunds', Number(r.amount) || 0); });
  pksAll_('club_expenses').forEach(function (x) { add(x.month, 'expenses', Number(x.amount) || 0); });
  Object.keys(byMonth).forEach(function (k) { var v = byMonth[k]; v.recognized = Math.round(v.recognized); v.result = Math.round(v.recognized + v.events - v.fees - v.expenses); });
  var renewals = paid.filter(function (p) { return p.kind.indexOf('sub_') === 0 && paid.some(function (q) { return q.family_id === p.family_id && q.kind.indexOf('sub_') === 0 && q.id < p.id; }); }).length;
  return {
    families: pksAll_('families').length,
    activeSubs: act.length, activeMonth: act.filter(function (s) { return s.plan === 'month'; }).length, activeYear: act.filter(function (s) { return s.plan === 'year'; }).length,
    requested: subs.filter(function (s) { return s.status === 'requested'; }).length,
    newPayments: paid.filter(function (p) { return p.kind.indexOf('sub_') === 0; }).length - renewals, renewals: renewals,
    cancellations: subs.filter(function (s) { return s.cancelled_at; }).length, failed: pays.filter(function (p) { return p.status === 'failed'; }).length,
    salesMonth: sum(paid.filter(function (p) { return p.kind === 'sub_month'; })), salesYear: sum(paid.filter(function (p) { return p.kind === 'sub_year'; })), salesEvents: sum(paid.filter(function (p) { return p.kind === 'event'; })),
    refunds: sum(refunds), fees: paid.reduce(function (a, p) { return a + (Number(p.fee) || 0); }, 0),
    cashIn: sum(paid) - sum(refunds) - paid.reduce(function (a, p) { return a + (Number(p.fee) || 0); }, 0),
    expenses: sum(pksAll_('club_expenses')), deferred: Math.round(deferred),
    recurringMonthly: Math.round(act.reduce(function (a, s) { return a + (s.plan === 'year' ? CLUB_PRICES.year / 12 : CLUB_PRICES.month); }, 0)),
    byMonth: byMonth, prices: CLUB_PRICES
  };
}

/* ---------- напоминания (сервер запускает раз в 10 минут; повторно за день письмо не уйдёт) ---------- */
async function clubReminders(sendEmail, site, now) {
  now = now || new Date();
  var part = function (opt) { return new Intl.DateTimeFormat('en-CA', Object.assign({ timeZone: 'Asia/Almaty' }, opt)).format(now); };
  var today = part({ year: 'numeric', month: '2-digit', day: '2-digit' }), hr = Number(part({ hour: '2-digit', hourCycle: 'h23' }));
  var wd = new Date(today + 'T00:00:00Z').getUTCDay();   // 0 — воскресенье, как в кабинете родителя
  var name = 'Мир ÖRLE', sent = 0;
  for (var r of pksAll_('club_reminders').slice()) {
    try {
      if (r.freq === 'off' || r.last_sent === today || r.hour !== hr) continue;
      var due = r.weekday === wd || (r.freq === 'twice' && (r.weekday + 3) % 7 === wd);
      if (!due) continue;
      var f = pksFind_('families', function (x) { return x.id === r.family_id; }); if (!f || !f.email) continue;
      var lines = pksAll_('children').filter(function (k) { return k.family_id === f.id; }).map(function (k) { var su = orleSum_(k.id); return '• ' + k.display_name + ': пройдено дней — ' + su.done + ' из 30' + (su.done < 30 ? ', следующий — день ' + (su.done + 1) : ''); });
      await sendEmail({ to: f.email, name: name, subject: 'Загляните в игру, когда будет удобно',
        body: 'Здравствуйте' + (f.parent_name ? ', ' + f.parent_name : '') + '!\n\nНапоминаем об игре «Мир ÖRLE». Пропуски — это нормально: прогресс сохраняется, и продолжить можно в любой день.\n\n' + lines.join('\n') + '\n\nОткрыть игру: ' + site + '/club/\n\nНапоминания можно выключить или сделать реже в кабинете родителя → «Напоминания».' });
      pksUpdate_('club_reminders', r, { last_sent: today }); sent++;
    } catch (e) { pksLogErr_('clubReminders', e); }
  }
  // за 3 дня до конца подписки — одно письмо; продление всегда вручную
  var soon = new Date(now.getTime() + 3 * 864e5).toISOString(), nowIso = now.toISOString();
  for (var s of pksAll_('club_subs').slice()) {
    try {
      if (s.status !== 'active' || s.notified_at || !s.ends_at || s.ends_at > soon || s.ends_at < nowIso) continue;
      if (pksAll_('club_subs').some(function (o) { return o.family_id === s.family_id && o.ends_at > s.ends_at && o.status === 'active'; })) continue;
      var f2 = pksFind_('families', function (x) { return x.id === s.family_id; }); if (!f2 || !f2.email) continue;
      await sendEmail({ to: f2.email, name: name, subject: 'Подписка «Мир ÖRLE» заканчивается ' + s.ends_at.slice(0, 10),
        body: 'Здравствуйте! Оплаченный период подписки «Мир ÖRLE» заканчивается ' + s.ends_at.slice(0, 10) + '. Автоматического списания нет. Если захотите продолжить, продлите подписку в кабинете родителя: ' + site + '/club/\n\nПрогресс детей сохранится в любом случае.' });
      pksUpdate_('club_subs', s, { notified_at: pksNow_() }); sent++;
    } catch (e) { pksLogErr_('clubSubNotice', e); }
  }
  return sent;
}

/* Удаление семьи (отзыв согласия): игровые данные детей, проект, командные записи, напоминания.
   Платёжные записи остаются для бухгалтерии — без имён и ответов. */
function clubDeleteFamily_(fid) {
  var ids = pksAll_('children').filter(function (c) { return c.family_id === fid; }).map(function (c) { return c.id; });
  var keys = ['proj:' + fid]; ids.forEach(function (id) { keys.push('hero:' + id, 'prog:' + id, 'orle:' + id, 'orlesum:' + id); });
  keys.forEach(pksBlobDel_);
  pksDeleteRows_('club_team', function (t) { return ids.indexOf(t.child_id) >= 0; });
  pksDeleteRows_('club_reminders', function (r) { return r.family_id === fid; });
  pksDeleteRows_('club_regs', function (r) { return r.family_id === fid && r.status !== 'attended' && !(Number(r.paid) > 0); });
}

module.exports = { clubRoute_, clubDeleteFamily_, clubReminders };
