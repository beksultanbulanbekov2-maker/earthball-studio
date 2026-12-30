// node shoot.js <outdir> <frames "0,60"|all> [shot]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2], which = process.argv[3] || '0', shot = process.argv[4] || ''; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(__dirname, 'index.html') + (shot ? '?shot=' + shot : '')); await p.waitForFunction('window.READY');
  const nf = await p.evaluate('window.NF'); const fr = which === 'all' ? [...Array(nf).keys()] : which.split(',').map(Number);
  for (const f of fr) { await p.evaluate(f => window.setFrame(f), f); await p.screenshot({ path: path.join(out, 'f_' + String(f).padStart(4, '0') + '.png') }); }
  console.log('done', fr.length); await b.close();
})();
