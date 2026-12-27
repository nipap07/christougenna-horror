// Κοινή βάση για όλους τους ελέγχους: ανοίγει το παιχνίδι σαν κινητό στο πλάι.
const { chromium } = require('/home/claude/tools/node_modules/playwright');
const path = require('path'), fs = require('fs'), http = require('http');
const T = '/home/claude/tools/node_modules/three';
const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
module.exports = async function open(dir, o = {}) {
  dir = path.resolve(dir);
  const reqs = [];
  const srv = http.createServer((q, s) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const f = path.join(dir, p);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { s.writeHead(404); reqs.push([p, 404, 0]); return s.end(); }
    const b = fs.readFileSync(f);
    reqs.push([p, 200, b.length]);
    s.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' });
    s.end(b);
  });
  await new Promise(r => srv.listen(0, r));
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ hasTouch: true, isMobile: true, viewport: o.viewport || (o.portrait ? { width: 393, height: 852 } : { width: 852, height: 393 }), deviceScaleFactor: o.dpr || 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1' });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type().toUpperCase() + ' ' + m.text().slice(0, 300)); });
  await pg.route('**/*', r => {
    const u = r.request().url();
    if (u.includes('three.js/r128/three.min.js')) { reqs.push(['CDN three.min.js', 200, 0]); return r.fulfill({ path: path.join(T, 'build/three.min.js'), contentType: 'text/javascript' }); }
    const m = u.match(/three@0\.128\.0\/(.*)$/);
    if (m) { reqs.push(['CDN ' + m[1], 200, 0]); return r.fulfill({ path: path.join(T, m[1]), contentType: 'text/javascript' }); }
    if (u.startsWith('http://localhost')) return r.continue();
    reqs.push(['EXT ' + u, 0, 0]);
    return r.abort();
  });
  await pg.addInitScript((seed) => { let s = seed; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }, o.seed || 12345);
  if (o.init) await pg.addInitScript(o.init);
  await pg.goto('http://localhost:' + port + '/' + (o.query || ''), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await pg.waitForTimeout(o.wait || 3000);
  const close = async () => { await b.close(); srv.close(); };
  return { pg, errs, reqs, close, ctx, port };
};
