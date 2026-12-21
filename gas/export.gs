/* ============================================================
   ВЫГРУЗКА ДАННЫХ ИЗ GOOGLE ДЛЯ ПЕРЕНОСА НА VPS
   1. Откройте Google Таблицу → Расширения → Apps Script.
   2. Создайте файл export.gs, вставьте этот код, сохраните.
   3. Вверху выберите функцию qartsExport и нажмите «Выполнить».
   4. На вашем Google Диске появится qarts-export.json. Скачайте его.
   Функция только читает таблицу. В файле личные данные семей и ключ паролей:
   никому не пересылайте, после переноса удалите с Диска и компьютера.
   ============================================================ */
function qartsExport() {
  if (typeof clubInit_ === 'function') clubInit_();
  var out = { version: 1, exported_at: new Date().toISOString(), secret: pksSecret_(), ids: {}, tables: {}, blobs: {}, leads: [], leads_error: null };
  var props = PropertiesService.getScriptProperties();
  Object.keys(PKS_TABLES).forEach(function (name) {
    var cols = PKS_TABLES[name], sh = pksSheet_(name), last = sh.getLastRow();
    var rows = last < 2 ? [] : sh.getRange(2, 1, last - 1, cols.length).getValues().map(function (v) {
      var o = {}; cols.forEach(function (c, i) { o[c] = v[i] instanceof Date ? v[i].toISOString() : (v[i] === '' || v[i] == null ? null : v[i]); }); return o;
    });
    if (name === 'blobs') rows.forEach(function (r) { var s = ''; for (var i = 1; i <= 8; i++) s += r['c' + i] == null ? '' : String(r['c' + i]); if (s) out.blobs[r.key] = s; });
    else { out.tables[name] = rows; out.ids[name] = Number(props.getProperty('pks_id_' + name) || 0); }
  });
  try {   // заявки теста: берём их так же, как это делает админка сайта
    var res = JSON.parse(doPost({ parameter: { action: 'list', key: ADMIN_KEY }, postData: { contents: '' } }).getContent());
    if (!res.ok) throw new Error(res.error); out.leads = res.rows;
  } catch (e) { out.leads_error = String(e && e.message || e); }
  var f = DriveApp.createFile('qarts-export.json', JSON.stringify(out), 'application/json');
  Logger.log('Готово: ' + f.getUrl() + '\nсемей: ' + out.tables.families.length + ', детей: ' + out.tables.children.length + ', заявок теста: ' + out.leads.length + (out.leads_error ? '\nЗаявки теста не выгрузились: ' + out.leads_error : ''));
}
