'use strict';
// Перенос данных из Google: node import.js qarts-export.json   (файл делает gas/export.gs)
// Работает только с пустой базой, при любой ошибке ничего не записывает. Сервер на это время должен быть остановлен.
const fs = require('node:fs');
const path = require('node:path');
const store = require('./store');

function importAll(data) {
  if (!data || data.version !== 1 || !data.tables) throw new Error('это не файл выгрузки qarts-export.json');
  return store.transaction(() => {
    for (const t of ['families', 'children', 'club_pay', 'leads']) if (store.all(t).length) throw new Error(`в базе уже есть данные (${t}), перенос делается только в пустую базу`);
    const counts = {};
    for (const [name, rows] of Object.entries(data.tables)) {
      if (!store.TABLES[name]) { if (rows.length) throw new Error('неизвестная таблица ' + name); continue; }
      for (const r of rows) store.insert(name, r);
      if (store.TABLES[name][0] === 'id') store.reserveIds(name, Number(data.ids && data.ids[name]) || 0);   // номера удалённых семей не выдаём повторно
      counts[name] = rows.length;
    }
    for (const [key, json] of Object.entries(data.blobs || {})) store.blobSet(key, JSON.parse(json));
    counts.blobs = Object.keys(data.blobs || {}).length;
    for (const r of data.leads || []) store.insert('leads', { session_id: 'google-' + (r.id == null ? store.all('leads').length + 1 : r.id), started: r.started, finished: r.testStatus === 'Прошёл тест' ? r.finished || r.started : r.finished, role: r.role, student: r.student, parent: r.parent, phone: String(r.phone == null ? '' : r.phone).replace(/^'/, ''), grade: r.grade, grp: r.group, lang: r.lang, profile: r.profile, direction: r.direction, scales: r.scales, notes: r.notes, answers: r.answers, status: r.status, owner: r.owner, comment: r.comment });
    counts.leads = (data.leads || []).length;
    if (data.secret) store.metaSet('legacy_secret', data.secret);   // без него не подойдут старые пароли
    return counts;
  });
}
module.exports = { importAll };

if (require.main === module) {
  const file = process.argv[2];
  if (!file) { console.error('Укажите файл: node import.js qarts-export.json'); process.exit(1); }
  store.open(path.join(process.env.DATA_DIR || path.join(__dirname, '../data'), 'qarts.db'));
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    console.table(importAll(data));
    if (data.leads_error) console.log('Внимание: заявки теста не выгрузились из Google:', data.leads_error);
    console.log('Перенос завершён.');
  } catch (e) { console.error('Перенос не выполнен:', e.message); process.exitCode = 1; }
  store.close();
}
