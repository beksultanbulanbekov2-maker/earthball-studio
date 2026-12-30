// Bakes the painted background plates (plates.js) to PNG once; cached by content hash.
// node bake_plates.js [outdir]   (render_frames.js calls this automatically)
const path = require('path'), fs = require('fs'), crypto = require('crypto');
async function bake(outDir) {
  const { PLATES } = await import(path.join(__dirname, 'plates.js'));
  fs.mkdirSync(outDir, { recursive: true });
  let browser = null;
  for (const [name, p] of Object.entries(PLATES)) {
    const hash = crypto.createHash('md5').update(p.svg + p.scale + p.w + p.h).digest('hex').slice(0, 10);
    const png = path.join(outDir, `${name}.png`), tag = path.join(outDir, `${name}.hash`);
    if (fs.existsSync(png) && fs.existsSync(tag) && fs.readFileSync(tag, 'utf8') === hash) continue;
    if (!browser) browser = await require('playwright').chromium.launch();
    const W = Math.round(p.w * p.scale), H = Math.round(p.h * p.scale);
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    await page.setContent(`<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${p.w} ${p.h}">${p.svg}</svg></body></html>`);
    await page.screenshot({ path: png, omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
    await page.close(); fs.writeFileSync(tag, hash); console.log(`plate ${name} ${W}x${H} baked`);
  }
  if (browser) await browser.close();
}
module.exports = { bake };
if (require.main === module) bake(process.argv[2] || path.join(__dirname, '..', '..', '..', 'out', 'cartoon2d', 'plates')).catch(e => { console.error(e); process.exit(1); });
