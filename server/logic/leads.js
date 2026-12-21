'use strict';
// Заявки с теста (/test) и их разбор в админке на главной (#admin).
const store = require('../store');
const { same, pksThrottled_ } = require('../auth');
const { pksNow_, pksAudit_ } = require('./pks');

const STATUSES = ['Новый', 'Разбор готов', 'Отправлен', 'Записан на пробное', 'Не отвечает', 'Не интересно'];
const cut = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

function submit(f) {
  const form = f['form-name'], sid = cut(f.session_id, 40);
  if (form !== 'test-start' && form !== 'test-results') return { status: 400, data: { ok: false, error: 'form' } };
  if (f['bot-field']) return { status: 200, data: { ok: true } };   // ловушка для ботов
  if (!/^[a-z0-9]{8,40}$/.test(sid) || !cut(f.phone, 40) || f.consent !== 'да') return { status: 400, data: { ok: false, error: 'fields' } };
  const lead = { role: cut(f.role, 40), student: cut(f.student_name, 120), parent: cut(f.parent_name, 120), phone: cut(f.phone, 40), grade: cut(f.grade, 10), lang: cut(f.language, 40) };
  if (form === 'test-results') Object.assign(lead, { finished: pksNow_(), grp: cut(f.group, 80), profile: cut(f.type, 120), type_code: cut(f.type_code, 40), direction: cut(f.direction, 200), scales: cut(f.scales, 2000), notes: cut(f.staff_notes, 4000), answers: cut(f.answers, 20000) });
  const old = store.find('leads', x => x.session_id === sid);
  if (!old) store.insert('leads', { session_id: sid, started: pksNow_(), ...lead });
  else if (!old.finished) store.update('leads', old, lead);   // законченный тест не перезаписываем
  return { status: 200, data: { ok: true } };
}

function waLink(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  return d.length >= 11 ? 'https://wa.me/' + d : '';
}
function admin(f, ip) {
  const ADMIN = process.env.ADMIN_PASSWORD || '';
  if (!ADMIN) return { status: 200, data: { ok: false, error: 'пароль администратора не задан на сервере' } };
  if (!same(f.key, ADMIN)) return { status: 200, data: { ok: false, error: pksThrottled_('leads:' + ip) ? 'слишком много попыток, подождите 15 минут' : 'bad_key' } };
  if (f.action === 'list') {
    pksAudit_('admin', 'leads_list');
    return { status: 200, data: { ok: true, rows: store.all('leads').map(x => ({ id: x.id, started: x.started, finished: x.finished, testStatus: x.finished ? 'Прошёл тест' : 'Начал тест', role: x.role, student: x.student, parent: x.parent, phone: x.phone, grade: x.grade, group: x.grp, lang: x.lang, profile: x.profile, direction: x.direction, scales: x.scales, notes: x.notes, answers: x.answers, wa: waLink(x.phone), status: x.status, owner: x.owner, comment: x.comment })) } };
  }
  if (f.action === 'update') {
    const lead = store.find('leads', x => x.id === Number(f.id));
    if (!lead) return { status: 200, data: { ok: false, error: 'заявка не найдена' } };
    if (!STATUSES.includes(f.status)) return { status: 200, data: { ok: false, error: 'статус' } };
    store.update('leads', lead, { status: f.status, owner: cut(f.owner, 120), comment: cut(f.comment, 4000) });
    pksAudit_('admin', 'lead_update', lead.id);
    return { status: 200, data: { ok: true } };
  }
  return { status: 200, data: { ok: false, error: 'action' } };
}
module.exports = { submit, admin };
