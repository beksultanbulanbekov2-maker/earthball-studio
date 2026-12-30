// Render an eb4 timeline with the 2D engine: parallel headless pages -> PNG frames -> ffmpeg (silent H.264).
// node render_frames.js <timeline.json> <out.mp4> [--from a --to b] [--stills 0,120,...  (write PNGs instead)] [--pages N]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'); const A = process.argv.slice(2);
const opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const tl = path.resolve(A[0]), out = path.resolve(A[1]);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); } else { s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'max-age=3600' }); s.end(d); } }); });
(async () => {
  await require('./bake_plates.js').bake(path.join(ROOT, 'out', 'cartoon2d', 'plates'));   // painted plates (cached)
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const url = `http://127.0.0.1:${port}/tools/cartoon2d/engine/index.html?tl=/${path.relative(ROOT, tl)}`;
  const T = JSON.parse(fs.readFileSync(tl, 'utf8')); const W = T.w, H = T.h;
  const b = await chromium.launch({ args: ['--disable-gpu'] }); const NP = +opt('--pages', Math.max(2, Math.min(8, require('os').cpus().length)));
  const pages = []; for (let i = 0; i < NP; i++) { const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(3); }); await p.goto(url); await p.waitForFunction('window.READY', null, { timeout: 120000 }); pages.push(p); }
  const shot = async (p, f) => { await p.evaluate(f => window.setFrame(f), f); return p.screenshot({ type: 'png' }); };
  if (opt('--stills')) { fs.mkdirSync(out, { recursive: true }); for (const f of opt('--stills').split(',').map(Number)) fs.writeFileSync(path.join(out, `f_${String(f).padStart(5, '0')}.png`), await shot(pages[0], f)); await b.close(); srv.close(); console.log('stills ok'); return; }
  const f0 = +opt('--from', 0), f1 = Math.min(T.n, +opt('--to', T.n)), n = f1 - f0;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(T.fps), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(T.fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const buf = new Map(); let next = f0, done = 0; const t0 = Date.now();
  const flush = async () => { while (buf.has(next)) { const d = buf.get(next); buf.delete(next); next++; if (!ff.stdin.write(d)) await new Promise(r => ff.stdin.once('drain', r)); } };
  let cursor = f0;
  await Promise.all(pages.map(async (p) => { while (true) { const f = cursor++; if (f >= f1) break; while (buf.size > NP * 6) await new Promise(r => setTimeout(r, 5));
    buf.set(f, await shot(p, f)); await flush(); done++; if (done % 300 === 0) console.log(`${done}/${n} frames, ${(done / ((Date.now() - t0) / 1000)).toFixed(1)} fps`); } }));
  await flush(); ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); srv.close();
  console.log(`rendered ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}`);
})();
