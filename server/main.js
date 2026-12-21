'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const store = require('./store');

const DATA = process.env.DATA_DIR || path.join(__dirname, '../data');
const PORT = Number(process.env.PORT) || 3000, HOST = process.env.HOST || '127.0.0.1';
const KEEP = 14;   // сколько ежедневных копий базы хранить

if ((process.env.ADMIN_PASSWORD || '').length < 10) { console.error('Задайте ADMIN_PASSWORD: не короче 10 символов.'); process.exit(1); }
store.open(path.join(DATA, 'qarts.db'));
const { handle } = require('./app');
const { clubReminders } = require('./logic/club');
const { pksLogErr_ } = require('./logic/pks');

/* ---------- копия базы раз в сутки ---------- */
async function backup() {
  const dir = path.join(DATA, 'backups'), name = `qarts-${new Date().toISOString().slice(0, 10)}.db`;
  fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(path.join(dir, name))) return;
  await store.backup(path.join(dir, name + '.tmp'));
  fs.renameSync(path.join(dir, name + '.tmp'), path.join(dir, name));
  fs.readdirSync(dir).filter(f => /^qarts-\d{4}-\d\d-\d\d\.db$/.test(f)).sort().slice(0, -KEEP).forEach(f => fs.unlinkSync(path.join(dir, f)));
}

/* ---------- письма: без SMTP_URL напоминания просто не отправляются ---------- */
const site = (process.env.SITE_URL || '').replace(/\/$/, '');
const mailer = process.env.SMTP_URL ? require('nodemailer').createTransport(process.env.SMTP_URL) : null;
const sendEmail = m => mailer.sendMail({ from: { name: m.name, address: process.env.MAIL_FROM }, to: m.to, subject: m.subject, text: m.body });
if (mailer && !(process.env.MAIL_FROM && site)) { console.error('Для писем нужны ещё MAIL_FROM и SITE_URL.'); process.exit(1); }

let busy = false;
async function tick() {
  if (busy) return; busy = true;
  try { await backup(); } catch (e) { console.error('backup', e); pksLogErr_('backup', e); }
  try { if (mailer) await clubReminders(sendEmail, site); } catch (e) { console.error('reminders', e); }
  busy = false;
}

const server = http.createServer(handle);
server.keepAliveTimeout = 65e3;   // дольше, чем keepalive в deploy/Caddyfile
server.listen({ port: PORT, host: HOST, backlog: 4096 }, () => { console.log(`Сервер запущен: ${HOST}:${PORT}, письма ${mailer ? 'включены' : 'выключены'}`); tick(); setInterval(tick, 600e3).unref(); });
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => { store.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref(); });
