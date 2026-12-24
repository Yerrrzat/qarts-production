// Сайт на своём компьютере: node dev.mjs → http://localhost:8080
// Всё работает по-настоящему, как на сервере, но с отдельной базой data/local/qarts.db: можно пробовать и удалять что угодно.
// Перед первым запуском: npm --prefix server ci --ignore-scripts
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, 'site');
const PORT = Number(process.env.PORT) || 8080;
process.env.ADMIN_PASSWORD ||= 'local-admin';   // пароль админок на этом компьютере
const require = createRequire(import.meta.url);
let handle;
try {
  require('./server/store').open(path.join(HERE, 'data/local/qarts.db'));
  ({ handle } = require('./server/app'));
} catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') throw e;
  console.error('Сначала установите зависимости: npm --prefix server ci --ignore-scripts');
  process.exit(1);
}
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.mp4': 'video/mp4', '.woff2': 'font/woff2',
};
const statFile = f => { try { const s = fs.statSync(f); return s.isFile() ? s : null; } catch { return null; } };

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) { handle(req, res); return; }
  let p;
  try { p = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400).end(); return; }
  if (p === '/put' || p === '/club' || p === '/orle') { res.writeHead(302, { Location: p + '/' }).end(); return; }
  if (p === '/test') p = '/test.html';
  if (p.endsWith('/')) p += 'index.html';

  let file = path.join(ROOT, p), stat = file.startsWith(ROOT + path.sep) ? statFile(file) : null;
  const sub = /^\/(put|club)\//.exec(p);
  if (!stat && sub && !TYPES[path.extname(p)]) { file = path.join(ROOT, sub[1], 'index.html'); stat = statFile(file); }
  if (!stat) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404: ' + p); return; }

  const head = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
  let start = 0, end = stat.size - 1, code = 200;
  const r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');   // перемотка видео
  if (r && Number(r[1]) < stat.size) {
    start = Number(r[1]); end = r[2] ? Math.min(Number(r[2]), end) : end; code = 206;
    head['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
  }
  head['Content-Length'] = end - start + 1;
  res.writeHead(code, head);
  if (req.method === 'HEAD') { res.end(); return; }
  const stream = fs.createReadStream(file, { start, end });
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
});
server.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Порт ${PORT} занят. Закройте другую программу на нём или задайте свой порт в переменной PORT.` : e.message);
  process.exit(1);
});
server.listen(PORT, 'localhost', () => console.log(`Сайт: http://localhost:${PORT}`));
