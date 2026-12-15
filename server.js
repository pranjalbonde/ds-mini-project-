// Zero-dependency Node.js backend: JSON API + static frontend.  Run: node server.js
const http = require('http'), fs = require('fs'), path = require('path'), C = require('./core');
const PUB = path.join(__dirname, 'public'), PORT = process.env.PORT || 3000;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const routes = {
  'GET /api/state': () => C.state(),
  'POST /api/packets': b => { C.addPacket(b.mode, b.size); return C.state(); },
  'POST /api/budget': b => C.budget(b.expr, b.vars),
  'POST /api/pass': b => C.runPass({ rate: +b.rate || 300, quality: +b.quality || 70, window: +b.window || 120, energy: +b.energy || 45 }),
  'POST /api/subsystem': b => C.toggle(b.node),
  'POST /api/command': b => C.command(b.code),
  'GET /api/archive': q => C.archive(q),
};
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost'), h = routes[req.method + ' ' + url.pathname];
  if (h) {
    let body = ''; req.on('data', d => { body += d; if (body.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try { const out = h(req.method === 'GET' ? Object.fromEntries(url.searchParams) : JSON.parse(body || '{}')); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(out)); }
      catch (e) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: e.message })); }
    });
    return;
  }
  const f = path.join(PUB, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname));
  if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log(`SomaiyaSat Radio Traffic Control: http://localhost:${PORT}`));
