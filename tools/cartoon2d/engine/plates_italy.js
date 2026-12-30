// EP54 Italy: painted plates + sprites (baked once to PNG by bake_plates.js, approved style v3: bold ink, painted gradients,
// hatching, warm Mediterranean light). Sizes: plates are art pixels; sprites are drawn in centimetres (100 = 1 m), bottom centre.
const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const f1 = (v) => v.toFixed(1);
const INK = '#1a1208';
const lg = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rg = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const GRAIN = (id, freq = 0.8, op = 0.08) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="5"/>
  <feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.18  0 0 0 0 0.1  0 0 0 ${op * 9} -${op * 3.2}"/><feComposite in2="SourceGraphic" operator="in" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>`;
const hatch = (x0, y0, x1, y1, gap = 14, op = 0.35, w = 2) => { let s = ''; for (let x = x0 - (y1 - y0); x < x1; x += gap) s += `<line x1="${f1(x)}" y1="${f1(y1)}" x2="${f1(x + (y1 - y0))}" y2="${f1(y0)}" stroke="${INK}" stroke-width="${w}" opacity="${op}"/>`; return s; };

// soft painted cumulus (same family as the launch sky)
function cumulus(cx, cy, w, R, warm = '#fff6e6') {
  const n = 9 + Math.floor(R() * 5), c = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), h = Math.sin(Math.PI * (0.12 + t * 0.76)), r = w * (0.09 + 0.12 * h) * (0.8 + R() * 0.4); c.push([cx - w / 2 + t * w, cy - r * 0.55 - h * w * 0.07, r]); }
  const id = `ic${Math.floor(cx)}_${Math.floor(cy)}`;
  const sh = (dx, dy, k) => c.map(([x, y, r]) => `<circle cx="${f1(x + dx * r)}" cy="${f1(y + dy * r)}" r="${f1(r * k)}"/>`).join('');
  return `<clipPath id="${id}"><rect x="${f1(cx - w)}" y="${f1(cy - w)}" width="${f1(w * 2)}" height="${f1(w)}"/></clipPath><g clip-path="url(#${id})">
    <g fill="#c4cfe6">${sh(0, 0, 1)}</g><g fill="#e4e9f5" filter="url(#isoft)">${sh(0.05, -0.15, 0.92)}</g><g fill="#ffffff">${sh(0.12, -0.27, 0.76)}</g><g fill="${warm}" opacity="0.6">${sh(0.28, -0.4, 0.48)}</g></g>`;
}
// rolling hill band: soft top curve, field stripes, tree dots, haze
function hills(R, y, amp, cols, rows = 0, trees = 0, W = 4000) {
  let pts = [], x = -50; while (x < W + 100) { pts.push([x, y - amp * (0.4 + 0.6 * Math.abs(Math.sin(x / (380 + R() * 300) + R())))]); x += 140 + R() * 120; }
  let d = `M-50 ${y + 400}`; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[i + 1] || p; d += i ? ` Q${f1(p[0])} ${f1(p[1])} ${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)}` : ` L${f1(p[0])} ${f1(p[1])}`; }
  d += ` L${W + 100} ${y + 400} Z`; const id = 'hl' + Math.floor(y) + cols[0].slice(1, 4);
  let s = `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${cols[0]}"/><g clip-path="url(#${id})">`;
  for (let i = 0; i < rows; i++) { const x0 = R() * W, w = 200 + R() * 420; s += `<path d="M${f1(x0)} ${f1(y - amp)} l${f1(w)} ${f1(-20 + R() * 40)} l${f1(30)} ${f1(amp * 1.6)} l${f1(-w - 60)} ${f1(10)} Z" fill="${cols[1 + (i % (cols.length - 1))]}" opacity="0.75"/>`; }
  for (let i = 0; i < trees; i++) { const tx = R() * W, ty = y - amp * 0.3 + R() * amp * 0.9; s += R() > 0.5 ? `<path d="M${f1(tx)} ${f1(ty)} q-9 -30 0 -62 q9 32 0 62 Z" fill="#3f5f34" opacity="0.8"/>` : `<ellipse cx="${f1(tx)}" cy="${f1(ty - 10)}" rx="16" ry="11" fill="#4f6f3c" opacity="0.75"/>`; }
  return s + `</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="2.5" opacity="0.45"/>`;
}
// ---------------------------------------------------------------- skies (4000 x 1000, foot at y 930 = horizon)
function italySky(seed, tus = false) {
  const W = 4000, H = 1000, R = rng(seed);
  let s = `<defs>${lg('isk', [[0, '#3f8fe0'], [0.5, '#79b6ee'], [0.82, '#cfe6f6'], [1, '#fbecd2']])}${rg('isun', [[0, '#fffbe6', 1], [0.1, '#fff1b0', 0.9], [0.3, '#ffe2a0', 0.3], [1, '#ffe2a0', 0]])}${GRAIN('igr', 0.7, 0.03)}
    <filter id="isoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter><filter id="ihz"><feGaussianBlur stdDeviation="2.5"/></filter></defs>`;
  s += `<g filter="url(#igr)"><rect width="${W}" height="${H}" fill="url(#isk)"/><circle cx="2900" cy="330" r="520" fill="url(#isun)"/><circle cx="2900" cy="330" r="56" fill="#fffbe8"/>`;
  for (const [x, y, w] of [[300, 430, 480], [1000, 330, 360], [1650, 500, 300], [2250, 400, 440], [3400, 440, 500], [3800, 300, 300], [700, 580, 240], [2700, 590, 260], [1350, 200, 380]]) s += cumulus(x, y, w, R);
  if (tus) {   // Tuscan layers: pale blue far hills, olive-green ridges, golden fields, cypress lines
    s += `<g filter="url(#ihz)">` + hills(R, 800, 120, ['#b9c7d8', '#aebdd2']) + `</g>`;
    s += hills(R, 860, 110, ['#a3b47a', '#c9b86a', '#8fa864', '#d8c07a'], 18, 50);
    s += hills(R, 930, 90, ['#93ad5c', '#d9b55a', '#b8c46a', '#c9a24a', '#7f9c5a'], 26, 90);
  } else {
    s += `<g filter="url(#ihz)">` + hills(R, 860, 110, ['#aebfd6', '#a2b4ce']) + `</g>`;
    s += hills(R, 925, 70, ['#8ea98a', '#9cb48f', '#86a07f'], 10, 70);
  }
  s += `<rect x="0" y="928" width="${W}" height="72" fill="${tus ? '#8aa65a' : '#86a07f'}"/>`;
  return { w: W, h: H, svg: s + `</g>` };
}
// ---------------------------------------------------------------- ROME: Colosseum facade (wall plane), 4200 x 1700 (1 px = 1 cm)
function colosseum() {
  const W = 4200, H = 1700, R = rng(31); let s = `<defs>${lg('ctrav', [[0, '#ecd8ad'], [0.5, '#dcc192'], [1, '#c4a36f']])}${lg('cside', [[0, '#c7a874'], [1, '#9c7f52']], 1, 0)}
    ${lg('carch', [[0, '#5a4630'], [1, '#8b7254']])}${lg('csky', [[0, '#cfe6f6', 0], [1, '#cfe6f6', 0.0]])}${GRAIN('cgr', 0.9, 0.09)}</defs><g filter="url(#cgr)">`;
  // profile: full 4 storeys on the left, broken down to 2 storeys on the right (the famous ruined side)
  const top = (x) => { const u = x / W; if (u < 0.58) return 160; if (u < 0.62) return 160 + (u - 0.58) / 0.04 * 260 + (R() - 0.5) * 40; if (u < 0.7) return 420 + (R() - 0.5) * 70; return 700 + (R() - 0.5) * 50; };
  const prof = []; for (let x = 0; x <= W; x += 60) prof.push([x, top(x)]);
  const outline = `M0 ${H} L${prof.map(([x, y]) => `${x} ${f1(y)}`).join(' L')} L${W} ${H} Z`;
  s += `<clipPath id="ccl"><path d="${outline}"/></clipPath><path d="${outline}" fill="url(#ctrav)" stroke="${INK}" stroke-width="9"/><g clip-path="url(#ccl)">`;
  // curvature shading: darker toward both ends (the wall bends away)
  s += `<rect width="${W}" height="${H}" fill="url(#cside)" opacity="0.0"/><rect width="700" height="${H}" fill="#6a5030" opacity="0.22"/><rect x="${W - 600}" width="600" height="${H}" fill="#6a5030" opacity="0.25"/>`;
  const levels = [[1700, 1300, 'tuscan'], [1300, 920, 'ionic'], [920, 560, 'corinth'], [560, 160, 'attic']];
  for (const [yb, yt, k] of levels) {
    s += `<rect x="0" y="${yt - 40}" width="${W}" height="44" fill="#e6cf9f" stroke="${INK}" stroke-width="5"/><rect x="0" y="${yt + 4}" width="${W}" height="10" fill="#8c714a" opacity="0.5"/>`;   // cornice
    const n = 26, cw = W / n;
    for (let i = 0; i < n; i++) { const x = i * cw, cx = x + cw / 2;
      if (k === 'attic') { if (i % 2 === 0) s += `<rect x="${f1(cx - 26)}" y="${yt + 150}" width="52" height="80" fill="url(#carch)" stroke="${INK}" stroke-width="4"/>`;
        s += `<rect x="${f1(x - 10)}" y="${yt + 20}" width="20" height="${yb - yt - 30}" fill="#d9be8e" stroke="${INK}" stroke-width="3"/>`; continue; }
      const aw = cw * 0.62, ah = (yb - yt) * 0.7, ay = yb - 30 - ah;
      s += `<path d="M${f1(cx - aw / 2)} ${yb - 30} V${f1(ay + aw / 2)} A${f1(aw / 2)} ${f1(aw / 2)} 0 0 1 ${f1(cx + aw / 2)} ${f1(ay + aw / 2)} V${yb - 30} Z" fill="url(#carch)" stroke="${INK}" stroke-width="5"/>`;
      s += `<path d="M${f1(cx - aw / 2 + 10)} ${f1(ay + aw / 2 + 8)} A${f1(aw / 2 - 10)} ${f1(aw / 2 - 10)} 0 0 1 ${f1(cx + aw / 2 - 10)} ${f1(ay + aw / 2 + 8)}" fill="none" stroke="#f6e7c4" stroke-width="5" opacity="0.6"/>`;
      if (R() > 0.45) s += `<path d="M${f1(cx - aw / 2 + 8)} ${yb - 30} V${f1(ay + aw / 2 + 30)} A${f1(aw / 2 - 8)} ${f1(aw / 2 - 8)} 0 0 1 ${f1(cx + aw / 2 - 8)} ${f1(ay + aw / 2 + 30)} V${yb - 30} Z" fill="#a8d0ea" opacity="0.55"/>`;   // sky through the far wall
      const colW = k === 'tuscan' ? 46 : 38;
      s += `<rect x="${f1(x - colW / 2)}" y="${yt + 14}" width="${colW}" height="${yb - yt - 44}" fill="#e8d3a6" stroke="${INK}" stroke-width="4"/><rect x="${f1(x - colW / 2 + 6)}" y="${yt + 20}" width="9" height="${yb - yt - 60}" fill="#fff4da" opacity="0.6"/>`;
      s += `<rect x="${f1(x - colW / 2 - 8)}" y="${yt + 10}" width="${colW + 16}" height="18" fill="#dcc495" stroke="${INK}" stroke-width="3"/>`;
      s += `<text x="${f1(cx)}" y="${yb - 44}" font-family="Georgia, serif" font-size="22" text-anchor="middle" fill="#6a5030" opacity="0.7">${['XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX', 'XXXI'][i % 12]}</text>`;
    }
  }
  // weathering: stains, cracks, holes, weeds
  for (let i = 0; i < 70; i++) { const x = R() * W, y = 200 + R() * 1400; s += `<path d="M${f1(x)} ${f1(y)} q${f1(R() * 20 - 10)} ${f1(40 + R() * 80)} ${f1(R() * 16 - 8)} ${f1(120 + R() * 160)}" stroke="#7a6040" stroke-width="${f1(3 + R() * 8)}" opacity="${(0.08 + R() * 0.1).toFixed(2)}" fill="none"/>`; }
  for (let i = 0; i < 40; i++) { const x = R() * W, y = 200 + R() * 1400; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(4 + R() * 6)}" fill="#5a4630" opacity="0.5"/>`; }
  for (let i = 0; i < 30; i++) { const x = R() * W, y = top(x) + 10; s += `<path d="M${f1(x)} ${f1(y)} q-8 -18 -2 -34 M${f1(x)} ${f1(y)} q10 -16 14 -30" stroke="#5f7d3c" stroke-width="5" fill="none" stroke-linecap="round"/>`; }
  s += hatch(0, 0, 500, H, 22, 0.2) + hatch(W - 420, 0, W, H, 22, 0.2);
  s += `</g><path d="${outline}" fill="none" stroke="${INK}" stroke-width="10"/>`;
  // broken edge blocks at the step-down
  for (let i = 0; i < 10; i++) { const x = W * (0.57 + R() * 0.15), y = top(x) - 10; s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(30 + R() * 40)}" height="${f1(20 + R() * 30)}" fill="#dcc192" stroke="${INK}" stroke-width="4"/>`; }
  return { w: W, h: H, svg: s + `</g>` };
}
// ---------------------------------------------------------------- generic Italian town backdrop (far wall): roofs, bell towers, domes, pines
function townWall(seed, W = 6000, H = 1500, palette = ['#e2a45e', '#d9744a', '#efd3a0', '#c9634a', '#e7c27a', '#d4a07a', '#b86a8a', '#e8d2a4']) {
  const R = rng(seed); let s = `<defs>${GRAIN('tgr' + seed, 0.8, 0.07)}${lg('tsh' + seed, [[0, '#000', 0], [1, '#000', 0.25]])}</defs><g filter="url(#tgr${seed})">`;
  // dome + campanile landmarks
  const dome = (x, y, r) => `<rect x="${x - r * 0.9}" y="${y - r * 0.5}" width="${r * 1.8}" height="${r * 0.6}" fill="#e8dcc0" stroke="${INK}" stroke-width="6"/><path d="M${x - r * 0.85} ${y - r * 0.5} A${r * 0.85} ${r} 0 0 1 ${x + r * 0.85} ${y - r * 0.5} Z" fill="#c9653f" stroke="${INK}" stroke-width="7"/>` +
    [...Array(7).keys()].map(i => `<path d="M${x - r * 0.85 + i * r * 0.283} ${y - r * 0.5} Q${x} ${y - r * 1.4} ${x} ${y - r * 1.5}" stroke="#8a3a22" stroke-width="4" fill="none" opacity="0.6"/>`).join('') +
    `<rect x="${x - r * 0.12}" y="${y - r * 1.75}" width="${r * 0.24}" height="${r * 0.3}" fill="#e8dcc0" stroke="${INK}" stroke-width="5"/><path d="M${x - r * 0.15} ${y - r * 1.75} L${x} ${y - r * 1.95} L${x + r * 0.15} ${y - r * 1.75} Z" fill="#c9653f" stroke="${INK}" stroke-width="4"/>`;
  const tower = (x, y, w, h) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="#d8a06a" stroke="${INK}" stroke-width="6"/><rect x="${x - w * 0.3}" y="${y - h + 30}" width="${w * 0.6}" height="${w * 0.7}" fill="#3a2a1c" stroke="${INK}" stroke-width="4"/><path d="M${x - w * 0.6} ${y - h} L${x} ${y - h - w * 1.1} L${x + w * 0.6} ${y - h} Z" fill="#b8553a" stroke="${INK}" stroke-width="6"/>` + hatch(x + w * 0.1, y - h, x + w / 2, y, 14, 0.25);
  for (let i = 0; i < 4; i++) { const x = 600 + R() * (W - 1200); s += R() > 0.5 ? dome(x, H - 380 - R() * 100, 170 + R() * 70) : tower(x, H - 330, 110, 520 + R() * 200); }
  // two rows of houses
  for (const [row, yb, hs] of [[0, H - 220, 1.0], [1, H - 60, 1.25]]) {
    let x = -40; while (x < W) { const w = (180 + R() * 220) * hs, h = (260 + R() * 260) * hs, c = palette[Math.floor(R() * palette.length)];
      s += `<rect x="${f1(x)}" y="${f1(yb - h)}" width="${f1(w)}" height="${f1(h)}" fill="${c}" stroke="${INK}" stroke-width="5"/>`;
      s += `<path d="M${f1(x - 14)} ${f1(yb - h)} L${f1(x + w / 2)} ${f1(yb - h - 60 * hs)} L${f1(x + w + 14)} ${f1(yb - h)} Z" fill="#b8553a" stroke="${INK}" stroke-width="5"/>`;
      for (let k = 0; k < 6; k++) s += `<path d="M${f1(x + k * w / 6)} ${f1(yb - h - 8)} l${f1(w / 12)} -4" stroke="#7a3020" stroke-width="3" opacity="0.6"/>`;
      const nc = Math.max(1, Math.floor(w / (70 * hs))), nr = Math.max(1, Math.floor(h / (110 * hs)));
      for (let r = 0; r < nr; r++) for (let k = 0; k < nc; k++) { const wx = x + (k + 0.5) * w / nc - 16 * hs, wy = yb - h + 40 * hs + r * h / nr;
        s += `<rect x="${f1(wx)}" y="${f1(wy)}" width="${f1(32 * hs)}" height="${f1(46 * hs)}" fill="#3c2c22" stroke="${INK}" stroke-width="3"/><rect x="${f1(wx - 10 * hs)}" y="${f1(wy)}" width="${f1(9 * hs)}" height="${f1(46 * hs)}" fill="#3f7a4a"/><rect x="${f1(wx + 33 * hs)}" y="${f1(wy)}" width="${f1(9 * hs)}" height="${f1(46 * hs)}" fill="#3f7a4a"/>`; }
      s += `<rect x="${f1(x + w * 0.62)}" y="${f1(yb - h)}" width="${f1(w * 0.38)}" height="${f1(h)}" fill="url(#tsh${seed})"/>`;
      x += w + R() * 10; }
  }
  // umbrella pines + cypresses in front
  for (let i = 0; i < 16; i++) { const x = R() * W, y = H - 20;
    s += R() > 0.5 ? `<path d="M${f1(x)} ${y} q-26 -120 0 -330 q26 210 0 330 Z" fill="#2f5a34" stroke="${INK}" stroke-width="4"/><path d="M${f1(x + 4)} ${y - 40} q12 -110 -2 -270" stroke="#4f7f45" stroke-width="5" fill="none"/>` :
      `<path d="M${f1(x)} ${y} l-6 -200 l12 0 Z" fill="#6a4a2a" stroke="${INK}" stroke-width="4"/><ellipse cx="${f1(x)}" cy="${y - 230}" rx="140" ry="55" fill="#3f6a38" stroke="${INK}" stroke-width="5"/><ellipse cx="${f1(x - 20)}" cy="${y - 245}" rx="90" ry="28" fill="#5f8f4c"/>`; }
  return { w: W, h: H, svg: s + `</g>` };
}
// ---------------------------------------------------------------- VENICE: stone bridge across the canal (wall), 1700 x 560
function veniceBridge() {
  const W = 1700, H = 560, R = rng(41); let s = `<defs>${lg('vbs', [[0, '#f2e8d2'], [1, '#d4c5a6']])}${lg('vbu', [[0, '#3a4a48'], [1, '#6f8a86']])}${GRAIN('vbg', 0.9, 0.08)}</defs><g filter="url(#vbg)">`;
  s += `<path d="M0 ${H} V230 Q${W / 2} 150 ${W} 230 V${H} H${W - 260} Q${W / 2} 120 260 ${H} Z" fill="url(#vbs)" stroke="${INK}" stroke-width="8"/>`;
  s += `<path d="M260 ${H} Q${W / 2} 150 ${W - 260} ${H} Z" fill="url(#vbu)" opacity="0.9"/>`;            // shadow under the arch
  for (let i = 0; i < 13; i++) { const a = Math.PI * (i / 12), x = W / 2 - Math.cos(a) * (W / 2 - 260), y = H - Math.sin(a) * (H - 150) * 1.0; s += `<path d="M${f1(x)} ${f1(y)} L${f1(W / 2 - Math.cos(a) * (W / 2 - 200))} ${f1(y - 50)}" stroke="${INK}" stroke-width="4"/>`; }   // voussoirs
  s += `<path d="M0 200 Q${W / 2} 120 ${W} 200 V236 Q${W / 2} 156 0 236 Z" fill="#e8dcc0" stroke="${INK}" stroke-width="6"/>`;
  for (let i = 0; i < 26; i++) { const x = 40 + i * 63, y = 200 - Math.sin(Math.PI * x / W) * 80 - 6; s += `<path d="M${f1(x - 10)} ${f1(y)} q-6 -36 4 -60 h12 q10 24 4 60 Z" fill="#f6efdc" stroke="${INK}" stroke-width="3.5"/>`; }
  s += `<path d="M0 132 Q${W / 2} 52 ${W} 132 V148 Q${W / 2} 68 0 148 Z" fill="#efe4c9" stroke="${INK}" stroke-width="5"/>`;
  for (let i = 0; i < 30; i++) { const x = R() * W, y = 260 + R() * 260; s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(40 + R() * 40)}" height="20" fill="none" stroke="#a8977a" stroke-width="2" opacity="0.6"/>`; }
  s += `<rect x="0" y="${H - 60}" width="${W}" height="60" fill="#5d7a5a" opacity="0.35"/>`;   // algae line
  return { w: W, h: H, svg: s + `</g>` };
}
// ---------------------------------------------------------------- PISA: cathedral (back right wall), 3400 x 2000
function pisaCathedral() {
  const W = 3400, H = 2000, R = rng(51); let s = `<defs>${lg('pm', [[0, '#fbf7ee'], [1, '#e2d9c5']])}${lg('pdome', [[0, '#e9e2d0'], [1, '#bdb29c']], 1, 0)}${GRAIN('pcg', 0.9, 0.07)}</defs><g filter="url(#pcg)">`;
  const band = (x, y, w, h) => { let o = ''; for (let k = 0; k < h; k += 24) o += `<rect x="${x}" y="${y + k}" width="${w}" height="10" fill="#9aa3a6" opacity="0.35"/>`; return o; };
  // dome on a drum
  s += `<rect x="1350" y="520" width="700" height="300" fill="url(#pm)" stroke="${INK}" stroke-width="7"/>` + [...Array(10).keys()].map(i => `<path d="M${1380 + i * 68} 800 V600 a24 24 0 0 1 48 0 V800" fill="#5a5048" stroke="${INK}" stroke-width="4"/>`).join('');
  s += `<path d="M1360 520 A340 360 0 0 1 2040 520 Z" fill="url(#pdome)" stroke="${INK}" stroke-width="8"/>` + [...Array(8).keys()].map(i => `<path d="M${1400 + i * 86} 520 Q1700 260 1700 170" stroke="#8c826c" stroke-width="4" fill="none" opacity="0.7"/>`).join('');
  s += `<rect x="1670" y="110" width="60" height="70" fill="url(#pm)" stroke="${INK}" stroke-width="5"/><path d="M1660 110 L1700 60 L1740 110 Z" fill="#8c7f70" stroke="${INK}" stroke-width="5"/>`;
  // nave: long marble hall with 4 tiers of arcades + striped bands
  s += `<path d="M200 ${H} V900 L1700 640 L3200 900 V${H} Z" fill="url(#pm)" stroke="${INK}" stroke-width="8"/>`;
  s += `<path d="M150 900 L1700 600 L3250 900" fill="none" stroke="#8c7f70" stroke-width="40"/><path d="M150 900 L1700 600 L3250 900" fill="none" stroke="${INK}" stroke-width="5"/>`;
  s += band(200, 1150, 3000, 850);
  for (const [y, n, h] of [[1000, 22, 120], [1260, 18, 200], [1560, 14, 360]]) for (let i = 0; i < n; i++) { const x = 260 + i * (2880 / n), w = 2880 / n * 0.55;
    s += `<path d="M${f1(x)} ${y + h} V${f1(y + w / 2)} A${f1(w / 2)} ${f1(w / 2)} 0 0 1 ${f1(x + w)} ${f1(y + w / 2)} V${y + h} Z" fill="${y > 1500 ? '#e9e2d0' : '#6f665c'}" stroke="${INK}" stroke-width="4"/>` +
      `<rect x="${f1(x - 8)}" y="${y}" width="10" height="${h}" fill="#fbf8f0" stroke="${INK}" stroke-width="2"/>`; }
  s += `<rect x="1520" y="1680" width="360" height="320" rx="20" fill="#3f2e20" stroke="${INK}" stroke-width="7"/><path d="M1540 1700 h320 v280 h-320 Z" fill="none" stroke="#c9a24a" stroke-width="6"/>`;   // bronze door
  s += `<path d="M2400 ${H} V900 L3200 900 V${H} Z" fill="#000" opacity="0.12"/>` + hatch(2500, 900, 3200, H, 26, 0.18);
  return { w: W, h: H, svg: s + `</g>` };
}
// ---------------------------------------------------------------- TUSCANY: farmhouse on the hill (far wall), 3000 x 1400
function farmhouse() {
  const W = 3000, H = 1400, R = rng(61); let s = `<defs>${lg('fh', [[0, '#e6c79a'], [1, '#c9a476']])}${GRAIN('fhg', 0.9, 0.09)}</defs><g filter="url(#fhg)">`;
  s += `<path d="M0 ${H} Q700 900 1500 950 T3000 1000 V${H} Z" fill="#a9b866" stroke="${INK}" stroke-width="6"/>`;
  for (let i = 0; i < 10; i++) s += `<path d="M${200 + i * 260} ${H} Q${500 + i * 250} 1050 ${900 + i * 200} 980" stroke="#8fa04e" stroke-width="16" fill="none" opacity="0.6"/>`;
  const house = (x, y, w, h, rf) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="url(#fh)" stroke="${INK}" stroke-width="7"/>` +
    `<path d="M${x - 30} ${y - h} L${x + w / 2} ${y - h - rf} L${x + w + 30} ${y - h} Z" fill="#b5553a" stroke="${INK}" stroke-width="7"/>` +
    [...Array(Math.floor(w / 90)).keys()].map(i => `<rect x="${x + 30 + i * 90}" y="${y - h + 50}" width="40" height="60" fill="#3c2c22" stroke="${INK}" stroke-width="3"/><rect x="${x + 18 + i * 90}" y="${y - h + 50}" width="10" height="60" fill="#6a4a2a"/><rect x="${x + 72 + i * 90}" y="${y - h + 50}" width="10" height="60" fill="#6a4a2a"/>`).join('') +
    hatch(x + w * 0.65, y - h, x + w, y, 16, 0.22);
  s += house(900, 1000, 700, 300, 120) + house(1580, 1010, 260, 460, 90);
  s += `<rect x="1180" y="900" width="120" height="100" fill="#5a3a22" stroke="${INK}" stroke-width="5"/>`;
  for (let i = 0; i < 9; i++) { const x = 700 + i * 180 + (R() - 0.5) * 30; s += `<path d="M${f1(x)} 1010 q-18 -90 0 -250 q18 160 0 250 Z" fill="#2f5a34" stroke="${INK}" stroke-width="4"/>`; }
  return { w: W, h: H, svg: s + `</g>` };
}
// ---------------------------------------------------------------- sprites (centimetres, bottom centre at (w/2, h))
const spr = (w, h, body) => ({ w, h, svg: `<g transform="translate(${w / 2} ${h})">${body}</g>` });
function cypress(seed) { const R = rng(seed); let s = `<path d="M-14 0 V-60 H14 V0 Z" fill="#6a4a2a" stroke="${INK}" stroke-width="5"/>`;
  s += `<path d="M0 -700 Q-80 -520 -78 -260 Q-74 -80 0 -40 Q74 -80 78 -260 Q80 -520 0 -700 Z" fill="#2f5a34" stroke="${INK}" stroke-width="7"/>`;
  for (let i = 0; i < 18; i++) { const y = -90 - i * 33, w = 60 * Math.sin(Math.PI * (0.1 + i / 22)); s += `<path d="M${f1(-w * 0.2 - R() * 20)} ${y} q${f1(w * 0.5)} -26 ${f1(w * 0.9)} -6" stroke="#4f8045" stroke-width="7" fill="none" stroke-linecap="round"/>`; }
  s += `<path d="M10 -660 Q66 -480 62 -260 Q58 -90 6 -48 Q40 -260 10 -660 Z" fill="#1d3a22" opacity="0.5"/>`; return spr(200, 720, s); }
function pine(seed) { const R = rng(seed); let s = `<path d="M-22 0 Q-6 -260 -40 -520 L-14 -520 Q20 -260 16 0 Z" fill="#7a5232" stroke="${INK}" stroke-width="6"/>`;
  for (let i = 0; i < 7; i++) { const x = (R() - 0.5) * 360, y = -560 - R() * 90, r = 90 + R() * 60; s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r * 1.5)}" ry="${f1(r * 0.55)}" fill="#3f6a38" stroke="${INK}" stroke-width="6"/>`; }
  for (let i = 0; i < 6; i++) { const x = (R() - 0.5) * 300, y = -590 - R() * 80; s += `<ellipse cx="${f1(x - 20)}" cy="${f1(y - 14)}" rx="${f1(70 + R() * 40)}" ry="22" fill="#6a9a52" opacity="0.8"/>`; }
  s += `<path d="M-300 -520 Q0 -470 300 -520 Q0 -500 -300 -520 Z" fill="#1d3a22" opacity="0.4"/>`; return spr(800, 720, s); }
function olive(seed) { const R = rng(seed); let s = `<path d="M-18 0 Q-30 -60 -6 -120 Q10 -150 -10 -170 L12 -172 Q30 -140 14 -110 Q-2 -60 18 0 Z" fill="#6a5a48" stroke="${INK}" stroke-width="5"/>`;
  for (let i = 0; i < 9; i++) { const x = (R() - 0.5) * 220, y = -170 - R() * 90, r = 40 + R() * 30; s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r * 1.2)}" ry="${f1(r * 0.85)}" fill="${R() > 0.5 ? '#7c8f5e' : '#8fa06e'}" stroke="${INK}" stroke-width="5"/><ellipse cx="${f1(x - 10)}" cy="${f1(y - 12)}" rx="${f1(r * 0.6)}" ry="${f1(r * 0.3)}" fill="#b8c494" opacity="0.6"/>`; }
  return spr(320, 300, s); }
function lamp() { let s = `<path d="M-22 0 h44 l-8 -30 h-28 Z" fill="#2b2d31" stroke="${INK}" stroke-width="4"/><rect x="-6" y="-330" width="12" height="300" fill="#2b2d31" stroke="${INK}" stroke-width="3"/>`;
  s += `<path d="M-30 -330 h60 l-10 -60 h-40 Z" fill="#ffe7a0" stroke="${INK}" stroke-width="5"/><path d="M-36 -390 h72 l-36 -30 Z" fill="#2b2d31" stroke="${INK}" stroke-width="4"/><path d="M-2 -385 v50" stroke="${INK}" stroke-width="3"/><path d="M0 -300 q-30 10 -40 0" stroke="#2b2d31" stroke-width="6" fill="none"/>`;
  return spr(100, 430, s); }
function flowerpot(col) { let s = `<path d="M-40 0 L-50 -70 H50 L40 0 Z" fill="#c8643c" stroke="${INK}" stroke-width="5"/><rect x="-56" y="-84" width="112" height="16" rx="4" fill="#d57247" stroke="${INK}" stroke-width="4"/>`;
  s += `<ellipse cx="0" cy="-100" rx="58" ry="34" fill="#3f7a3a" stroke="${INK}" stroke-width="5"/>`; for (let i = 0; i < 9; i++) { const a = i * 0.7, x = Math.cos(a) * 38, y = -104 + Math.sin(a * 1.7) * 18; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="11" fill="${col}" stroke="${INK}" stroke-width="3"/><circle cx="${f1(x)}" cy="${f1(y)}" r="4" fill="#ffe36a"/>`; }
  return spr(140, 150, s); }
function arch() { const W = 1100, H = 900; let s = `<defs>${lg('art', [[0, '#e3cfa3'], [1, '#c8ad7c']])}</defs><path d="M-550 0 V-800 H550 V0 H230 V-380 A230 230 0 0 0 -230 -380 V0 Z" fill="url(#art)" stroke="${INK}" stroke-width="9"/>`;
  s += `<path d="M-500 0 V-250 A90 90 0 0 1 -320 -250 V0 Z M320 0 V-250 A90 90 0 0 1 500 -250 V0 Z" fill="#5a4630" stroke="${INK}" stroke-width="6"/>`;
  for (const x of [-420, -270, 270, 420]) s += `<rect x="${x - 22}" y="-760" width="44" height="760" fill="#eddcb4" stroke="${INK}" stroke-width="5"/>`;
  s += `<rect x="-580" y="-860" width="1160" height="70" fill="#d6bd8c" stroke="${INK}" stroke-width="7"/><rect x="-480" y="-760" width="960" height="120" fill="#cfb588" stroke="${INK}" stroke-width="5"/><text x="0" y="-685" font-family="Georgia, serif" font-size="58" text-anchor="middle" fill="#5a4630">SPQR</text>`;
  s += hatch(250, -800, 550, 0, 18, 0.2); return spr(W + 120, H, s); }
function fountain() { let s = `<defs>${lg('fw', [[0, '#8fd0ea'], [1, '#3f8fb8']])}</defs><path d="M-230 0 V-60 Q0 -90 230 -60 V0 Q0 30 -230 0 Z" fill="#d8c8a8" stroke="${INK}" stroke-width="7"/>`;
  s += `<ellipse cx="0" cy="-64" rx="226" ry="34" fill="url(#fw)" stroke="${INK}" stroke-width="5"/><rect x="-26" y="-210" width="52" height="150" fill="#d8c8a8" stroke="${INK}" stroke-width="5"/><path d="M-100 -210 Q0 -180 100 -210 L80 -236 Q0 -222 -80 -236 Z" fill="#e2d4b6" stroke="${INK}" stroke-width="5"/>`;
  s += `<ellipse cx="0" cy="-232" rx="80" ry="12" fill="#8fd0ea" stroke="${INK}" stroke-width="3"/><path d="M-200 -40 Q0 -16 200 -40" stroke="#fff" stroke-width="4" opacity="0.6" fill="none"/>`; return spr(500, 260, s); }
function drum() { return spr(230, 100, `<rect x="-100" y="-84" width="200" height="84" rx="8" fill="#ddc9a2" stroke="${INK}" stroke-width="5"/>${[-60, -20, 20, 60].map(x => `<path d="M${x} -84 V0" stroke="#b39a70" stroke-width="4"/>`).join('')}<ellipse cx="100" cy="-42" rx="16" ry="42" fill="#cdb58a" stroke="${INK}" stroke-width="5"/>`); }
// Leaning Tower pieces (cylindrical, so a camera-facing sprite reads right from any side)
function towerBand(kind) {
  const r = kind === 'bell' ? 160 : kind === 'base' ? 230 : 245, h = kind === 'bell' ? 220 : kind === 'base' ? 420 : 260, n = kind === 'bell' ? 6 : kind === 'base' ? 7 : 9;
  let s = `<defs>${lg('tm' + kind, [[0, '#b8ad98'], [0.2, '#fbf8f0'], [0.55, '#efe8d8'], [0.85, '#cfc4ae'], [1, '#a59a85']], 1, 0)}</defs>`;
  const open = kind !== 'base';
  s += `<rect x="${-r}" y="${-h}" width="${2 * r}" height="${h}" fill="url(#tm${kind})" stroke="${INK}" stroke-width="7"/>`;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = -Math.cos(Math.PI * u) * r * 0.92, w = (2 * r / n) * Math.sin(Math.PI * u) * 0.62, top = -h + 34;
    if (w < 6) continue;
    s += `<path d="M${f1(x - w / 2)} -12 V${f1(top + w / 2)} A${f1(w / 2)} ${f1(w / 2)} 0 0 1 ${f1(x + w / 2)} ${f1(top + w / 2)} V-12 Z" fill="${open ? '#5c544a' : '#ddd3bd'}" stroke="${INK}" stroke-width="3.5"/>`;
    s += `<rect x="${f1(x + w / 2 + 1)}" y="${top}" width="${f1(Math.max(4, w * 0.18))}" height="${-12 - top}" fill="#fffaf0" stroke="${INK}" stroke-width="2"/>`; }
  s += `<rect x="${-r - 14}" y="${-h - 18}" width="${2 * r + 28}" height="22" rx="4" fill="#efe8d8" stroke="${INK}" stroke-width="5"/>`;      // ledge on top
  s += `<path d="M${r * 0.45} ${-h} H${r} V0 H${r * 0.45} Z" fill="#000" opacity="0.12"/>`;
  return spr(2 * r + 40, h + 24, s);
}
function towerCap() { return spr(240, 70, `<path d="M-100 0 L0 -50 L100 0 Z" fill="#a9a59c" stroke="${INK}" stroke-width="6"/><rect x="-110" y="-6" width="220" height="12" fill="#efe8d8" stroke="${INK}" stroke-width="4"/>`); }
function hay() { const R = rng(7); let s = `<defs>${rg('hy', [[0, '#f0d27a'], [1, '#c9a24a']], 0.4, 0.4, 0.6)}</defs><circle cx="0" cy="-60" r="58" fill="url(#hy)" stroke="${INK}" stroke-width="6"/>`;
  for (let i = 0; i < 5; i++) s += `<circle cx="0" cy="-60" r="${12 + i * 10}" fill="none" stroke="#a8823a" stroke-width="3" opacity="0.7"/>`; for (let i = 0; i < 16; i++) { const a = R() * 6.28; s += `<path d="M${f1(Math.cos(a) * 50)} ${f1(-60 + Math.sin(a) * 50)} l${f1(Math.cos(a) * 14)} ${f1(Math.sin(a) * 14)}" stroke="#e8c868" stroke-width="3"/>`; }
  return spr(140, 130, s); }
function sunflower() { let s = `<path d="M0 0 Q6 -70 0 -140" stroke="#4f7a34" stroke-width="7" fill="none"/><path d="M0 -60 q-30 -14 -40 6 q24 4 40 -6 Z M0 -90 q30 -14 40 6 q-24 4 -40 -6 Z" fill="#5d8a3a" stroke="${INK}" stroke-width="3"/>`;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += `<ellipse cx="${f1(Math.cos(a) * 22)}" cy="${f1(-150 + Math.sin(a) * 22)}" rx="14" ry="7" transform="rotate(${f1(a * 57.3)} ${f1(Math.cos(a) * 22)} ${f1(-150 + Math.sin(a) * 22)})" fill="#f2c22e" stroke="${INK}" stroke-width="2.5"/>`; }
  s += `<circle cx="0" cy="-150" r="15" fill="#5a3a1a" stroke="${INK}" stroke-width="3"/>`; return spr(90, 180, s); }
function table(pizza) { let s = `<path d="M-14 0 V-70 M14 0 V-70" stroke="#2b2d31" stroke-width="7"/><ellipse cx="0" cy="-72" rx="70" ry="16" fill="#f6f2e8" stroke="${INK}" stroke-width="5"/>`;
  for (let i = 0; i < 8; i++) s += `<path d="M${-64 + i * 16} -64 l8 0 l0 14 l-8 0 Z" fill="${i % 2 ? '#c93a34' : '#f6f2e8'}"/>`;
  s += `<path d="M-68 -70 Q-70 -50 -60 -48 H60 Q70 -50 68 -70" fill="#c93a34" stroke="${INK}" stroke-width="4"/>`;
  if (pizza) s += `<ellipse cx="0" cy="-80" rx="34" ry="9" fill="#e9b25a" stroke="${INK}" stroke-width="3"/><ellipse cx="0" cy="-81" rx="26" ry="6" fill="#d9473f"/><circle cx="-8" cy="-82" r="3" fill="#ffe9a0"/><circle cx="8" cy="-80" r="3" fill="#ffe9a0"/>`;
  for (const k of [-1, 1]) s += `<path d="M${k * 96} 0 V-50 M${k * 76} 0 V-46 M${k * 100} -50 H${k * 72} M${k * 98} -50 V-100" stroke="#2d5a3a" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  return spr(240, 110, s); }
function scooter() { let s = `<circle cx="-50" cy="-20" r="20" fill="#1a1a1c" stroke="${INK}" stroke-width="4"/><circle cx="50" cy="-20" r="20" fill="#1a1a1c" stroke="${INK}" stroke-width="4"/><circle cx="-50" cy="-20" r="7" fill="#c9ccd6"/><circle cx="50" cy="-20" r="7" fill="#c9ccd6"/>`;
  s += `<path d="M-74 -30 Q-80 -80 -30 -84 L20 -84 Q30 -40 70 -40 L74 -30 Z" fill="#8fc8c0" stroke="${INK}" stroke-width="5"/><path d="M-60 -84 Q-40 -100 -10 -96 L-6 -84 Z" fill="#5a3a22" stroke="${INK}" stroke-width="4"/>`;
  s += `<path d="M50 -40 L40 -110 M28 -114 H54" stroke="#2b2d31" stroke-width="6" stroke-linecap="round"/><circle cx="52" cy="-104" r="8" fill="#fff0c0" stroke="${INK}" stroke-width="3"/><path d="M-66 -70 q20 -6 40 -4" stroke="#fff" stroke-width="5" opacity="0.6" fill="none"/>`;
  return spr(180, 130, s); }
function pole(col) { let s = `<rect x="-11" y="-330" width="22" height="330" fill="#f6f2e8" stroke="${INK}" stroke-width="4"/>`; for (let i = 0; i < 6; i++) s += `<path d="M-11 ${-310 + i * 50} l22 -14 v22 l-22 14 Z" fill="${col}"/>`;
  return spr(40, 360, s + `<circle cx="0" cy="-334" r="14" fill="#d9b44a" stroke="${INK}" stroke-width="4"/>`); }

// building facade for the street sets (a front, camera-facing face is never needed: side faces are drawn in perspective in italy.js)
export const ITALY_PLATES = {
  sky_italy: { scale: 1, ...italySky(71) }, sky_tuscany: { scale: 1, ...italySky(73, true) },
  colosseum: { scale: 0.5, ...colosseum() }, rome_town: { scale: 0.4, ...townWall(81) }, venice_town: { scale: 0.4, ...townWall(83, 6000, 1500, ['#d9744a', '#e7b96a', '#c9534a', '#e8d2a4', '#d98f5c', '#b86a8a', '#e3a35a', '#cfb48c']) },
  venice_bridge: { scale: 0.8, ...veniceBridge() }, pisa_cathedral: { scale: 0.5, ...pisaCathedral() }, tuscany_farm: { scale: 0.6, ...farmhouse() }, naples_town: { scale: 0.4, ...townWall(87) },
  sp_cypress: { scale: 0.6, ...cypress(3) }, sp_cypress2: { scale: 0.6, ...cypress(9) }, sp_pine: { scale: 0.5, ...pine(5) }, sp_olive: { scale: 0.8, ...olive(4) }, sp_lamp: { scale: 0.8, ...lamp() },
  sp_pot_r: { scale: 1, ...flowerpot('#d8343a') }, sp_pot_p: { scale: 1, ...flowerpot('#f06a8a') }, sp_pot_o: { scale: 1, ...flowerpot('#e8a020') },
  sp_arch: { scale: 0.5, ...arch() }, sp_fountain: { scale: 0.8, ...fountain() }, sp_drum: { scale: 1, ...drum() },
  sp_tbase: { scale: 0.8, ...towerBand('base') }, sp_tband: { scale: 0.8, ...towerBand('band') }, sp_tbell: { scale: 0.8, ...towerBand('bell') }, sp_tcap: { scale: 1, ...towerCap() },
  sp_hay: { scale: 1, ...hay() }, sp_sunflower: { scale: 1, ...sunflower() }, sp_table_p: { scale: 1, ...table(true) }, sp_table: { scale: 1, ...table(false) }, sp_scooter: { scale: 1, ...scooter() },
  sp_pole_b: { scale: 1, ...pole('#2f5aa8') }, sp_pole_r: { scale: 1, ...pole('#b8342f') }, sp_pole_g: { scale: 1, ...pole('#2f7a3a') },
};
