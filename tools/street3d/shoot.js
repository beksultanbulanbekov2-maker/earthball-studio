// node tools/street3d/shoot.js <outdir> view1 view2 ...   (serves the repo root on :8765, renders each view headless)
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '../..'); const out = path.resolve(process.argv[2] || 'out/street3d'); fs.mkdirSync(out, { recursive: true });
const views = process.argv.slice(3).length ? process.argv.slice(3) : ['pickup_back', 'pickup_side', 'pickup_front', 'street_drive'];
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(8765);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); }); p.on('pageerror', e => console.log('pageerror:', e.message));
  for (const v of views) {
    const t = Date.now(); await p.goto(`http://localhost:8765/tools/street3d/index.html?view=${v}`);
    await p.waitForFunction('window.READY === true', null, { timeout: 240000 });
    await p.screenshot({ path: path.join(out, v + '.png') }); console.log(v, JSON.stringify(await p.evaluate('window.INFO')), ((Date.now() - t) / 1000).toFixed(1) + 's');
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
