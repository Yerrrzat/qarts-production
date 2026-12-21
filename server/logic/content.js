'use strict';
// Анкеты лежат в site/put/content/<язык>/<анкета>.json: их же показывает сайт. Правила анализа — в rules.json.
// После правки анкет перезапустите сервер, чтобы он увидел новые вопросы.
const fs = require('node:fs');
const path = require('node:path');

const dir = process.env.CONTENT_DIR || path.join(__dirname, '../../site/put/content');
const questionnaires = {};
for (const lang of ['ru', 'kk', 'en']) {
  questionnaires[lang] = {};
  for (const f of fs.readdirSync(path.join(dir, lang))) if (f.endsWith('.json')) questionnaires[lang][f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, lang, f), 'utf8'));
}
module.exports = { ...require('./rules.json'), questionnaires };
