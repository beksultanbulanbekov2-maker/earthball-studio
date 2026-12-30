// EARTHBALL painted background plates (owner 2026-12-30: backgrounds must look like professional painted TV-animation
// backgrounds, not a children's Paint drawing). Plates are rich SVG paintings (multi-tone light/shadow, soft gradients,
// fractal silhouettes, coloured line instead of black ink, brush/grain texture) baked ONCE to PNG by bake_plates.js and
// reused every frame (sky = screen-space panorama, wall = plane mapped by the camera). Characters keep their bold black ink.
// Each plate: { w, h, svg() } in plate units; baked at `scale`.

// ---------------------------------------------------------------- helpers
const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const f1 = (v) => v.toFixed(1);
// fractal ridge: midpoint displacement between points, returns [[x,y],...]
function ridge(pts, rough, depth, R) {
  let a = pts;
  for (let d = 0; d < depth; d++) {
    const b = [];
    for (let i = 0; i < a.length - 1; i++) {
      const [x0, y0] = a[i], [x1, y1] = a[i + 1]; b.push(a[i]);
      const len = Math.hypot(x1 - x0, y1 - y0); b.push([(x0 + x1) / 2 + (R() - 0.5) * len * 0.12, (y0 + y1) / 2 + (R() - 0.5) * len * rough]);
    }
    b.push(a[a.length - 1]); a = b; rough *= 0.62;
  }
  return a;
}
const poly = (pts) => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L') + ' Z';
const smoothPath = (pts) => { let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`; for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += ` Q${f1(pts[i][0])} ${f1(pts[i][1])} ${f1(mx)} ${f1(my)}`; } return d; };
const lg = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rg = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
// painterly grain + brush texture over the whole plate (multiply), clipped to painted pixels by the caller's alpha
const GRAIN = (id, freq = 0.9, op = 0.10) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="7"/>
  <feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0 0.3  0 0 0 ${op * 9} -${op * 3.2}"/><feComposite in2="SourceGraphic" operator="in" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>`;
const BRUSH = (id) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.06" numOctaves="2" seed="3" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.42"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;

// cumulus cloud: flat base, clumped top; shadow base, mid tone, sunlit tops, warm rim, soft edges
function cumulus(cx, cy, w, R, sunX) {
  const n = 9 + Math.floor(R() * 6), circ = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), x = cx - w / 2 + t * w + (R() - 0.5) * w * 0.08, h = Math.sin(Math.PI * (0.12 + t * 0.76)); const r = w * (0.09 + 0.12 * h) * (0.8 + R() * 0.45); circ.push([x, cy - r * 0.55 - h * w * 0.07, r]); }
  for (let i = 0; i < n - 2; i++) { const t = 0.2 + R() * 0.6, x = cx - w / 2 + t * w, r = w * (0.1 + R() * 0.1); circ.push([x, cy - w * (0.16 + R() * 0.1), r]); }
  const id = `cl${Math.floor(cx)}_${Math.floor(cy)}`, side = sunX > cx ? 1 : -1;
  const shape = circ.map(([x, y, r]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}"/>`).join('') + `<rect x="${f1(cx - w / 2)}" y="${f1(cy - w * 0.05)}" width="${f1(w)}" height="${f1(w * 0.07)}" rx="${f1(w * 0.035)}"/>`;
  let s = `<clipPath id="${id}"><rect x="${f1(cx - w)}" y="${f1(cy - w)}" width="${f1(w * 2)}" height="${f1(w + w * 0.02)}"/></clipPath><g clip-path="url(#${id})">`;
  s += `<g fill="#8fa3cf" opacity="0.55" transform="translate(0 ${f1(w * 0.012)})">${shape}</g>`;                 // soft outline tone
  s += `<g fill="#b8c6e6">${shape}</g>`;                                                                       // shadow body
  s += `<g filter="url(#csoft)"><g fill="#dde5f5">${circ.map(([x, y, r]) => `<circle cx="${f1(x + side * r * 0.05)}" cy="${f1(y - r * 0.14)}" r="${f1(r * 0.92)}"/>`).join('')}</g>`;
  s += `<g fill="#ffffff">${circ.map(([x, y, r]) => `<circle cx="${f1(x + side * r * 0.14)}" cy="${f1(y - r * 0.26)}" r="${f1(r * 0.78)}"/>`).join('')}</g>`;
  s += `<g fill="#fffaf0" opacity="0.6">${circ.map(([x, y, r]) => `<circle cx="${f1(x + side * r * 0.3)}" cy="${f1(y - r * 0.4)}" r="${f1(r * 0.5)}"/>`).join('')}</g></g>`;
  return s + `</g>`;
}
// mountain range: fractal peaks, lit face / shadow face split, snow caps with blue shadow, coloured line
function range(R, { x0, x1, base, top, n, lit, mid, shade, line, snow = true, snowLine = 0.34, haze = '#cfe0f6' }) {
  let s = '';
  const step = (x1 - x0) / n, order = [...Array(n).keys()].sort(() => R() - 0.5);
  for (const i of order) {
    const px = x0 + step * (i + 0.5) + (R() - 0.5) * step * 0.7, py = top + Math.pow(R(), 1.6) * (base - top) * 0.55;
    const hl = step * (0.6 + R() * 0.9), hr = step * (0.6 + R() * 0.9);
    // shoulders make the silhouette read as a real massif, not a triangle
    const shL = [px - hl * (0.35 + R() * 0.2), py + (base - py) * (0.25 + R() * 0.2)], shR = [px + hr * (0.3 + R() * 0.25), py + (base - py) * (0.2 + R() * 0.25)];
    const L = ridge([[px - hl, base], shL, [px, py]], 0.3, 5, R), Rr = ridge([[px, py], shR, [px + hr, base]], 0.3, 5, R);
    s += `<path d="${poly([...L, ...Rr.slice(1)])}" fill="${mid}" stroke="${line}" stroke-width="2.4" stroke-linejoin="round"/>`;
    const valley = ridge([[px, py], [px + hr * 0.12, py + (base - py) * 0.45], [px + hr * (0.05 + R() * 0.3), base]], 0.35, 4, R);
    s += `<path d="${poly([...valley, ...Rr.slice(1).reverse().slice(0, -1)])}" fill="${shade}"/>`;
    s += `<path d="${poly([...L, ...valley.slice(1).reverse()])}" fill="${lit}" opacity="0.5"/>`;
    // secondary ridge facets and gullies (painted, no hard ink)
    for (let k = 0; k < 3; k++) { const t = 0.2 + R() * 0.5, gx = px - hl * t * 0.8, gy = py + (base - py) * t; const g = ridge([[gx, gy], [gx + (R() - 0.3) * hl * 0.25, gy + (base - py) * (0.2 + R() * 0.25)]], 0.4, 3, R);
      s += `<path d="M${g.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L')}" stroke="${shade}" stroke-width="${f1(4 + R() * 6)}" fill="none" opacity="0.45" stroke-linecap="round" stroke-linejoin="round"/>`; }
    if (snow && py < top + (base - top) * 0.32) {
      const sh = (base - py) * (snowLine * (0.7 + R() * 0.5)), yl = py + sh;
      const sl = L.filter(([, y]) => y < yl), sr = Rr.filter(([, y]) => y < yl * 1.0 + sh * 0.15);
      const a = sl[0], b = sr[sr.length - 1], m = 12 + Math.floor(R() * 6), lower = [];
      for (let j = 1; j < m; j++) { const t = j / m, x = b[0] + (a[0] - b[0]) * t, yy = b[1] + (a[1] - b[1]) * t; lower.push([x, yy + (R() < 0.45 ? sh * (0.12 + R() * 0.45) : -sh * R() * 0.08)]); }
      const cap = [...sl, ...sr.slice(1), ...lower];
      s += `<path d="${smoothPath([...cap, cap[0]])} Z" fill="#fbfdff" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>`;
      const vs = valley.filter(([, y]) => y < yl + sh * 0.3);
      s += `<path d="${smoothPath([...vs, ...sr.slice(1).filter(([, y]) => y < yl).reverse()])} Z" fill="#c2d1ef" opacity="0.95"/>`;
    }
  }
  // atmospheric base: each farther range sits in a light, coloured haze toward its foot (depth, not grey fog)
  s += `<rect x="${x0 - 400}" y="${f1(base - (base - top) * 0.55)}" width="${f1(x1 - x0 + 800)}" height="${f1((base - top) * 0.6)}" fill="url(#haze_${haze.slice(1)})"/>`;
  return `<defs>${lg('haze_' + haze.slice(1), [[0, haze, 0], [1, haze, 0.55]])}</defs>` + s;
}
// painted tree: stroke-under silhouette, 3 foliage tones, highlights, trunk with shade, ground shadow
function treeP(x, y, s, R, pal = ['#24643a', '#2f8346', '#46a457', '#7cc865', '#b5e389']) {
  const cl = []; const n = 5 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, d = R() * 34; cl.push([Math.cos(a) * d, -78 + Math.sin(a) * d * 0.8 - (i < 2 ? 10 : 0), 22 + R() * 20]); }
  const circles = (dx, dy, k, fill, extra = '') => `<g fill="${fill}" ${extra}>${cl.map(([cx, cy, r]) => `<circle cx="${f1(cx + dx * r)}" cy="${f1(cy + dy * r)}" r="${f1(r * k)}"/>`).join('')}</g>`;
  let o = `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(3)})">`;
  o += `<ellipse cx="10" cy="2" rx="46" ry="9" fill="#1f4d2c" opacity="0.35"/>`;
  o += `<path d="M-6 0 L-4 -48 L4 -48 L7 0 Z" fill="#6b4226" stroke="#3a2414" stroke-width="3"/><path d="M1 0 L2 -48 L4 -48 L7 0 Z" fill="#3a2414" opacity="0.5"/>`;
  o += circles(0, 0, 1.08, pal[0]);                                  // coloured outline (stroke-under)
  o += circles(0, 0, 1.0, pal[1]);
  o += circles(-0.18, -0.2, 0.78, pal[2]);
  o += circles(-0.3, -0.36, 0.48, pal[3]);
  o += circles(-0.42, -0.5, 0.2, pal[4], 'opacity="0.9"');
  return o + `</g>`;
}
const bushRow = (x0, x1, y, R, s = 0.5) => { let o = ''; for (let x = x0; x < x1; x += 40 + R() * 50) o += treeP(x, y + (R() - 0.5) * 6, s * (0.6 + R() * 0.5), R); return o; };

// ---------------------------------------------------------------- LAUNCH FIELD: sky panorama (screen space)
function launchSky() {
  const W = 4000, H = 1000, R = rng(11), sunX = 2550, sunY = 400; let s = `<defs>${lg('lsky', [[0, '#2d7fdc'], [0.45, '#5aa8ee'], [0.78, '#a9d7f7'], [1, '#fff0d6']])}
    ${rg('lsun', [[0, '#fffbe6', 1], [0.08, '#fff3b0', 0.95], [0.25, '#ffe9a0', 0.35], [1, '#ffe9a0', 0]])}${GRAIN('lg1', 0.7, 0.035)}${BRUSH('lb1')}<filter id="csoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter><filter id="cir"><feGaussianBlur stdDeviation="6"/></filter></defs>`;
  s += `<g filter="url(#lg1)"><rect width="${W}" height="${H}" fill="url(#lsky)"/>`;
  s += `<circle cx="${sunX}" cy="${sunY}" r="520" fill="url(#lsun)"/><circle cx="${sunX}" cy="${sunY}" r="58" fill="#fffbe8"/><circle cx="${sunX}" cy="${sunY}" r="70" fill="#fff6c8" opacity="0.5"/>`;
  // high thin cirrus strokes
  s += `<g filter="url(#cir)">`; for (let i = 0; i < 14; i++) { const x = R() * W, y = 150 + R() * 330, l = 200 + R() * 380; s += `<path d="M${f1(x)} ${f1(y)} q${f1(l / 2)} ${f1(-14 - R() * 20)} ${f1(l)} ${f1(-4)}" stroke="#ffffff" stroke-width="${f1(6 + R() * 10)}" opacity="${(0.25 + R() * 0.3).toFixed(2)}" fill="none" stroke-linecap="round"/>`; } s += `</g>`;
  for (const [x, y, w] of [[260, 470, 520], [960, 380, 380], [1500, 540, 300], [1980, 430, 460], [3150, 450, 520], [3650, 330, 340], [700, 590, 260], [2800, 600, 280], [1250, 220, 420], [2450, 200, 360]]) s += cumulus(x, y, w, R, sunX);
  // far range (very pale), main snowy range, foothills
  s += range(R, { x0: -100, x1: W + 100, base: 860, top: 520, n: 16, lit: '#d8e2f4', mid: '#b3c4e6', shade: '#9db0da', line: '#8b9fcf', snow: false, haze: '#e4eefa' });
  s += range(R, { x0: -150, x1: W + 150, base: 960, top: 430, n: 11, lit: '#a9bde6', mid: '#7f9ad2', shade: '#6680bf', line: '#4f67a3', haze: '#cfe3f7' });
  s += `<rect x="0" y="930" width="${W}" height="70" fill="#7894c9"/>`;
  return { w: W, h: H, svg: s + `</g>` };
}
// ---------------------------------------------------------------- LAUNCH FIELD: wall (camera-mapped plane), 4400 x 1300
function launchWall() {
  const AW = 4400, AH = 1300, R = rng(23); let s = `<defs>${lg('hill1', [[0, '#9ad77c'], [1, '#5fae57']])}${lg('hill2', [[0, '#7cc768'], [1, '#4c9c4c']])}
    ${lg('facade', [[0, '#fbf8f0'], [1, '#e2dccd']])}${lg('glass', [[0, '#bfe6fb'], [0.5, '#6fb4e2'], [1, '#3f7fb8']])}${lg('teal', [[0, '#3cbdb3'], [1, '#22847e']])}
    ${lg('gold', [[0, '#ffd45a'], [1, '#e3a52c']])}${lg('redl', [[0, '#ef5a48'], [1, '#c23a2e']], 1, 0)}${rg('domeg', [[0, '#ffffff'], [0.6, '#dfe7f1'], [1, '#a9b6c9']], 0.35, 0.3, 0.8)}
    ${GRAIN('wg1', 0.8, 0.09)}</defs><g filter="url(#wg1)">`;
  // far rolling hills (fractal edge) with field patches + hedgerows
  const h1 = ridge([[-50, AH - 470], [900, AH - 560], [1900, AH - 500], [3000, AH - 545], [AW + 50, AH - 480]], 0.08, 6, R);
  s += `<path d="${smoothPath(h1)} L${AW + 50} ${AH} L-50 ${AH} Z" fill="url(#hill1)" stroke="#3f8a45" stroke-width="3"/>`;
  const fc = ['#c9e07a', '#e8d27a', '#8fcf6c', '#b4d96e', '#e4c76a', '#7fc363'];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) {
    const x = -40 + i * 290 + row * 90 + (R() - 0.5) * 60, y = AH - 470 + row * 62 + (R() - 0.5) * 10, w = 250 + R() * 80, h = 52 + row * 6, sk = 30 + R() * 30, col = fc[Math.floor(R() * fc.length)];
    s += `<path d="M${f1(x)} ${f1(y)} L${f1(x + w)} ${f1(y - 6)} L${f1(x + w + sk)} ${f1(y + h)} L${f1(x + sk)} ${f1(y + h + 6)} Z" fill="${col}" stroke="#4f9447" stroke-width="2"/>`;
    for (let k = 1; k < 6; k++) s += `<path d="M${f1(x + k * w / 6)} ${f1(y - k)} L${f1(x + k * w / 6 + sk)} ${f1(y + h + 6 - k)}" stroke="#000" stroke-width="2" opacity="0.06"/>`;
    s += `<path d="M${f1(x + sk * 0.6)} ${f1(y + h * 0.7)} L${f1(x + w + sk * 0.6)} ${f1(y + h * 0.6)}" stroke="#fff" stroke-width="4" opacity="0.12"/>`;
  }
  for (let row = 0; row < 3; row++) s += bushRow(-40, AW + 40, AH - 470 + row * 62 + 60, R, 0.32);
  s += bushRow(-40, AW + 40, AH - 500, R, 0.42);
  // mid hill
  const h2 = ridge([[-50, AH - 270], [1100, AH - 335], [2200, AH - 285], [3300, AH - 320], [AW + 50, AH - 290]], 0.06, 6, R);
  s += `<path d="${smoothPath(h2)} L${AW + 50} ${AH} L-50 ${AH} Z" fill="url(#hill2)" stroke="#3a7f40" stroke-width="3"/>`;
  for (let i = 0; i < 34; i++) { const x = 40 + i * 132 + (R() - 0.5) * 50; if (x > 330 && x < 1250) continue; if (x > 2000 && x < 3060) continue; s += treeP(x, AH - 270 - R() * 30, 0.95 + R() * 0.4, R); }
  // ---- mission control: lit facade + shadowed side face, overhanging roof with AO, glass band with reflections
  const bx = 400, by = AH - 140, bw = 760, bh = 420, side = 90, line = '#3b332c';
  s += `<path d="M${bx + bw} ${by - bh} l${side} ${-40} v${bh - 10} l${-side} 50 Z" fill="#b9b09f" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<rect x="${bx}" y="${by - bh}" width="${bw}" height="${bh}" fill="url(#facade)" stroke="${line}" stroke-width="3.5"/>`;
  s += `<path d="M${bx - 24} ${by - bh - 26} H${bx + bw + 24} l${side} -40 H${bx + 66} Z" fill="#d9d2c4" stroke="${line}" stroke-width="3"/><rect x="${bx - 24}" y="${by - bh - 26}" width="${bw + 48}" height="30" fill="#efe9dc" stroke="${line}" stroke-width="3"/>`;
  s += `<rect x="${bx}" y="${by - bh + 4}" width="${bw}" height="22" fill="#000" opacity="0.13"/>`;
  for (let r = 0; r < 2; r++) { const y = by - bh + 50 + r * 135; s += `<rect x="${bx + 30}" y="${y}" width="${bw - 60}" height="100" rx="6" fill="url(#glass)" stroke="${line}" stroke-width="3"/>`;
    for (let c = 1; c < 8; c++) s += `<path d="M${bx + 30 + c * (bw - 60) / 8} ${y} v100" stroke="#e9eef4" stroke-width="7"/><path d="M${bx + 30 + c * (bw - 60) / 8} ${y} v100" stroke="${line}" stroke-width="1.6"/>`;
    for (let k = 0; k < 5; k++) { const rx = bx + 60 + k * 150 + r * 40; s += `<path d="M${rx} ${y + 100} L${rx + 46} ${y} L${rx + 70} ${y} L${rx + 24} ${y + 100} Z" fill="#fff" opacity="0.28"/>`; }
    s += `<rect x="${bx + 30}" y="${y}" width="${bw - 60}" height="12" fill="#000" opacity="0.12"/>`; }
  s += `<rect x="${bx}" y="${by - 110}" width="${bw}" height="110" fill="url(#teal)" stroke="${line}" stroke-width="3"/><rect x="${bx}" y="${by - 110}" width="${bw}" height="10" fill="#fff" opacity="0.25"/>`;
  s += `<rect x="${bx + 300}" y="${by - 90}" width="160" height="90" fill="#2c3a46" stroke="${line}" stroke-width="3"/><path d="M${bx + 380} ${by - 90} v90" stroke="#90a4b4" stroke-width="3"/><rect x="${bx + 300}" y="${by - 90}" width="160" height="12" fill="#000" opacity="0.25"/>`;
  s += `<rect x="${bx + 70}" y="${by - 84}" width="200" height="56" rx="6" fill="url(#gold)" stroke="${line}" stroke-width="3"/><rect x="${bx + 490}" y="${by - 84}" width="200" height="56" rx="6" fill="url(#gold)" stroke="${line}" stroke-width="3"/>`;
  s += `<text x="${bx + 170}" y="${by - 45}" font-family="Arial Black, Arial" font-weight="900" font-size="30" text-anchor="middle" fill="#fff" stroke="#7a4a10" stroke-width="4" paint-order="stroke">MISSION</text><text x="${bx + 590}" y="${by - 45}" font-family="Arial Black, Arial" font-weight="900" font-size="30" text-anchor="middle" fill="#fff" stroke="#7a4a10" stroke-width="4" paint-order="stroke">CONTROL</text>`;
  s += `<path d="M${bx + 230} ${by - bh - 26} A150 150 0 0 1 ${bx + 530} ${by - bh - 26} Z" fill="url(#domeg)" stroke="${line}" stroke-width="3.5"/>`;
  for (let k = 1; k < 5; k++) s += `<path d="M${bx + 380} ${by - bh - 176} Q${bx + 230 + k * 60 - (k - 2.5) * 20} ${by - bh - 120} ${bx + 230 + k * 60} ${by - bh - 26}" stroke="#8d9bb0" stroke-width="2" fill="none"/>`;
  s += `<path d="M${bx + 300} ${by - bh - 26} A80 120 0 0 1 ${bx + 330} ${by - bh - 120}" stroke="#fff" stroke-width="10" opacity="0.7" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M${bx + 380} ${by - bh - 176} V${by - bh - 270}" stroke="${line}" stroke-width="5"/><circle cx="${bx + 380}" cy="${by - bh - 272}" r="9" fill="#ff5a4a" stroke="${line}" stroke-width="3"/><circle cx="${bx + 380}" cy="${by - bh - 272}" r="26" fill="#ff5a4a" opacity="0.25"/>`;
  s += `<g transform="translate(${bx + 700} ${by - bh - 60})"><path d="M0 40 L20 -10" stroke="${line}" stroke-width="8"/><g transform="rotate(-28)"><ellipse cx="0" cy="-30" rx="80" ry="34" fill="#e9eef5" stroke="${line}" stroke-width="3"/><ellipse cx="6" cy="-26" rx="62" ry="22" fill="#c4cfdd"/><path d="M0 -30 L0 -78" stroke="${line}" stroke-width="4"/><circle cx="0" cy="-80" r="7" fill="#ffd45a" stroke="${line}" stroke-width="2"/></g></g>`;
  s += `<ellipse cx="${bx + bw / 2 + 40}" cy="${by + 6}" rx="${bw * 0.62}" ry="22" fill="#24502c" opacity="0.3"/>`;
  // ---- launch gantry: two rails with X-bracing, lit/shadow sides, service arms, beacon glow
  const gx = 3300, gt = AH - 1180, gb = AH - 140, gw = 150;
  s += `<ellipse cx="${gx + 120}" cy="${gb + 4}" rx="230" ry="20" fill="#24502c" opacity="0.3"/>`;
  for (const [x0, col] of [[gx, 'url(#redl)'], [gx + gw - 18, '#a8342b']]) s += `<rect x="${x0}" y="${gt}" width="18" height="${gb - gt}" fill="${col}" stroke="#5a1d17" stroke-width="2.5"/>`;
  const nseg = 12; for (let i = 0; i < nseg; i++) { const y0 = gt + i * (gb - gt) / nseg, y1 = y0 + (gb - gt) / nseg;
    s += `<path d="M${gx + 18} ${f1(y0)} L${gx + gw - 18} ${f1(y1)} M${gx + gw - 18} ${f1(y0)} L${gx + 18} ${f1(y1)}" stroke="#d9473f" stroke-width="8"/><path d="M${gx + 18} ${f1(y0)} L${gx + gw - 18} ${f1(y1)} M${gx + gw - 18} ${f1(y0)} L${gx + 18} ${f1(y1)}" stroke="#5a1d17" stroke-width="1.6" opacity="0.6"/><path d="M${gx} ${f1(y0)} H${gx + gw}" stroke="#c23a2e" stroke-width="9"/><path d="M${gx} ${f1(y0 + 4)} H${gx + gw}" stroke="#5a1d17" stroke-width="1.5" opacity="0.6"/>`; }
  for (const [y, l] of [[AH - 900, 280], [AH - 600, 230]]) s += `<path d="M${gx + gw} ${y} h${l} v26 h${-l} Z" fill="url(#redl)" stroke="#5a1d17" stroke-width="2.5"/><path d="M${gx + gw} ${y + 20} h${l} v6 h${-l} Z" fill="#5a1d17" opacity="0.4"/><path d="M${gx + gw + 20} ${y + 26} L${gx + gw + l * 0.6} ${y + 80}" stroke="#a8342b" stroke-width="6"/>`;
  s += `<rect x="${gx - 30}" y="${gt - 30}" width="${gw + 60}" height="36" rx="4" fill="url(#gold)" stroke="#6b4a12" stroke-width="3"/><circle cx="${gx + gw / 2}" cy="${gt - 46}" r="40" fill="#fff1a0" opacity="0.35"/><circle cx="${gx + gw / 2}" cy="${gt - 46}" r="13" fill="#fff3a6" stroke="#6b4a12" stroke-width="3"/>`;
  // ---- bleachers with a painted crowd + flags and the event banner
  const sx = 2050, line2 = '#22324f';
  for (let k = 0; k < 5; k++) { const x = sx + k * 36, y = AH - 200 - k * 52, w = 920 - k * 72;
    s += `<rect x="${x}" y="${y}" width="${w}" height="52" fill="${k % 2 ? '#3c66b4' : '#2f58a2'}" stroke="${line2}" stroke-width="2.5"/><rect x="${x}" y="${y}" width="${w}" height="9" fill="#fff" opacity="0.22"/><rect x="${x}" y="${y + 40}" width="${w}" height="12" fill="#000" opacity="0.18"/>`;
    for (let c = 0; c < w / 26 - 1; c++) { const hx = x + 16 + c * 26 + (R() - 0.5) * 6, skin = ['#f2c9a0', '#c98e5e', '#8a5a3a', '#f7dcc0'][Math.floor(R() * 4)], shirt = ['#e14b3b', '#f4f1e8', '#2a9b55', '#2d4fb0', '#f6c32c', '#9b59b6'][Math.floor(R() * 6)];
      s += `<path d="M${f1(hx - 10)} ${y + 2} q10 -26 20 0 Z" fill="${shirt}" stroke="${line2}" stroke-width="1.6"/><circle cx="${f1(hx)}" cy="${y - 22}" r="9" fill="${skin}" stroke="${line2}" stroke-width="1.6"/>`;
      if (R() < 0.18) s += `<path d="M${f1(hx + 8)} ${y - 18} l${f1(6 + R() * 6)} -30" stroke="${skin}" stroke-width="5" stroke-linecap="round"/>`; } }
  const fl = [['#b22234', '#ffffff'], ['#009246', '#ce2b37'], ['#002395', '#ed2939'], ['#012169', '#c8102e'], ['#ffffff', '#bc002d']];
  for (let i = 0; i < 18; i++) { const x = sx + 70 + i * 48, y = AH - 470 + (i % 2) * 14, [a, b] = fl[i % 5]; s += `<path d="M${x} ${y + 120} V${y}" stroke="${line2}" stroke-width="3"/><path d="M${x} ${y} q18 -8 36 0 v24 q-18 8 -36 0 Z" fill="${a}" stroke="${line2}" stroke-width="2"/><path d="M${x} ${y + 12} q18 -8 36 0 v12 q-18 8 -36 0 Z" fill="${b}"/>`; }
  s += `<path d="M${sx + 80} ${AH - 440} V${AH - 230} M${sx + 840} ${AH - 440} V${AH - 230}" stroke="#4b5563" stroke-width="12"/><path d="M${sx + 84} ${AH - 440} V${AH - 230} M${sx + 844} ${AH - 440} V${AH - 230}" stroke="#9aa3ad" stroke-width="3"/>`;
  s += `<path d="M${sx + 50} ${AH - 560} H${sx + 870} V${AH - 448} H${sx + 50} Z" fill="url(#gold)" stroke="#6b4a12" stroke-width="3.5"/><path d="M${sx + 50} ${AH - 560} H${sx + 870} V${AH - 545} H${sx + 50} Z" fill="#fff" opacity="0.3"/><path d="M${sx + 50} ${AH - 462} H${sx + 870} V${AH - 448} H${sx + 50} Z" fill="#000" opacity="0.15"/>`;
  s += `<text x="${sx + 460}" y="${AH - 482}" font-family="Arial Black, Arial" font-weight="900" font-size="72" text-anchor="middle" fill="#e0453a" stroke="#5a1d17" stroke-width="5" paint-order="stroke">GREAT SPACE RACE</text>`;
  s += `<ellipse cx="${sx + 480}" cy="${AH - 136}" rx="560" ry="20" fill="#24502c" opacity="0.3"/>`;
  // ---- white fence with posts, shading, shadow
  s += `<path d="M0 ${AH - 74} H${AW} M0 ${AH - 34} H${AW}" stroke="#f6f3ea" stroke-width="12"/><path d="M0 ${AH - 68} H${AW} M0 ${AH - 28} H${AW}" stroke="#b9b2a2" stroke-width="4"/>`;
  for (let x = 20; x < AW; x += 120) s += `<rect x="${x}" y="${AH - 104}" width="16" height="104" rx="2" fill="#f6f3ea" stroke="#6d665a" stroke-width="2"/><rect x="${x + 10}" y="${AH - 104}" width="6" height="104" fill="#b9b2a2"/>`;
  s += `<rect x="0" y="${AH - 8}" width="${AW}" height="8" fill="#2f6b33" opacity="0.35"/>`;
  return { w: AW, h: AH, svg: s + `</g>` };
}
// ---------------------------------------------------------------- MOON: sky panorama + wall (5000 x 1100)
function moonSky() {
  const W = 4000, H = 1000, R = rng(5); let s = `<defs>${lg('msky', [[0, '#04061a'], [0.6, '#0e1640'], [1, '#2a2f6e']])}
    ${rg('neb1', [[0, '#c46bff', 0.55], [0.5, '#6b3fd0', 0.25], [1, '#2a1a70', 0]])}${rg('neb2', [[0, '#4fd0ff', 0.45], [0.6, '#2a5fd0', 0.18], [1, '#10206a', 0]])}${rg('neb3', [[0, '#ff7ab6', 0.4], [1, '#5a1a70', 0]])}
    ${rg('ocean', [[0, '#5fc0ff'], [0.55, '#2a86de'], [1, '#123f8f']], 0.38, 0.35, 0.75)}${rg('atm', [[0.74, '#7fd8ff', 0.35], [0.8, '#8fdcff', 0.28], [1, '#8fdcff', 0]])}
    ${lg('term', [[0, '#000820', 0], [0.55, '#000820', 0.15], [1, '#000820', 0.85]], 1, 0.2)}<filter id="nbl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
    <filter id="cbl"><feGaussianBlur stdDeviation="4"/></filter>${GRAIN('mg1', 0.8, 0.06)}</defs><g filter="url(#mg1)">`;
  s += `<rect width="${W}" height="${H}" fill="url(#msky)"/>`;
  // nebula clouds (soft painted blobs) and a milky band
  s += `<g filter="url(#nbl)">`; for (let i = 0; i < 14; i++) { const x = 300 + R() * 1500, y = 380 + R() * 300 + (x - 300) * 0.08; s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(120 + R() * 220)}" ry="${f1(60 + R() * 120)}" fill="url(#${['neb1', 'neb2', 'neb3'][i % 3]})"/>`; }
  for (let i = 0; i < 6; i++) s += `<ellipse cx="${f1(2900 + R() * 900)}" cy="${f1(500 + R() * 250)}" rx="${f1(160 + R() * 200)}" ry="${f1(70 + R() * 90)}" fill="url(#neb2)"/>`;
  s += `</g>`;
  for (let i = 0; i < 1400; i++) { const t = R(), x = t * W, y = 420 + t * 260 + (R() - 0.5) * 260 * (0.5 + R()), k = R(); s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${(0.6 + k * 1.6).toFixed(2)}" fill="#ffffff" opacity="${(0.25 + k * 0.6).toFixed(2)}"/>`; }
  for (let i = 0; i < 420; i++) { const x = R() * W, y = R() * 900, k = R(); s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${(0.8 + k * 2.2).toFixed(2)}" fill="${['#ffffff', '#ffe9c4', '#cfe2ff'][i % 3]}" opacity="${(0.5 + k * 0.5).toFixed(2)}"/>`; }
  for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * 800, l = 10 + R() * 18; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(l * 0.7)}" fill="#fff" opacity="0.18"/><path d="M${f1(x)} ${f1(y - l)} L${f1(x + l * 0.16)} ${f1(y - l * 0.16)} L${f1(x + l)} ${f1(y)} L${f1(x + l * 0.16)} ${f1(y + l * 0.16)} L${f1(x)} ${f1(y + l)} L${f1(x - l * 0.16)} ${f1(y + l * 0.16)} L${f1(x - l)} ${f1(y)} L${f1(x - l * 0.16)} ${f1(y - l * 0.16)} Z" fill="#fffbe8"/>`; }
  // Earth: painted ocean, shaded continents, soft cloud swirls, atmosphere glow, soft terminator
  const ex = 2380, ey = 560, er = 150;
  s += `<circle cx="${ex}" cy="${ey}" r="${er * 1.28}" fill="url(#atm)"/><clipPath id="ec"><circle cx="${ex}" cy="${ey}" r="${er}"/></clipPath><g clip-path="url(#ec)"><circle cx="${ex}" cy="${ey}" r="${er}" fill="url(#ocean)"/>`;
  const land = `M${ex - 120} ${ey - 70} q30 -50 85 -38 q40 6 30 40 q-12 26 -44 34 q-18 34 -48 22 q-30 -20 -23 -58 Z M${ex + 10} ${ey - 10} q46 -36 96 -6 q24 30 0 62 q-24 40 -58 60 q-34 6 -40 -34 q-16 -40 2 -82 Z M${ex - 70} ${ey + 70} q28 -14 46 10 q-6 34 -36 30 q-20 -14 -10 -40 Z`;
  s += `<path d="${land}" fill="#5cb85a" stroke="#2f6e3a" stroke-width="2.5"/><path d="${land}" fill="#c9b36a" opacity="0.35" transform="translate(6 6)" clip-path="url(#ec)"/><path d="${land}" fill="#3e8f46" opacity="0.5" transform="translate(4 -2) scale(1)"/>`;
  s += `<g filter="url(#cbl)" opacity="0.9">`; for (let i = 0; i < 12; i++) { const a = R() * Math.PI * 2, d = R() * er, x = ex + Math.cos(a) * d, y = ey + Math.sin(a) * d * 0.9; s += `<path d="M${f1(x - 50)} ${f1(y)} q30 -22 70 -6 q20 10 40 -4" stroke="#ffffff" stroke-width="${f1(8 + R() * 10)}" fill="none" stroke-linecap="round"/>`; }
  s += `</g><circle cx="${ex}" cy="${ey}" r="${er}" fill="url(#term)"/><path d="M${ex - er * 0.62} ${ey - er * 0.55} A${er * 0.9} ${er * 0.9} 0 0 1 ${ex - er * 0.05} ${ey - er * 0.86}" stroke="#fff" stroke-width="10" opacity="0.45" fill="none" stroke-linecap="round"/></g>`;
  s += `<circle cx="${ex}" cy="${ey}" r="${er}" fill="none" stroke="#0a1a4a" stroke-width="3"/>`;
  return { w: W, h: H, svg: s + `</g>` };
}
function crater(x, y, w, R, base = '#9b94b8') {
  const h = w * 0.32;
  return `<ellipse cx="${f1(x)}" cy="${f1(y + h * 0.12)}" rx="${f1(w * 1.12)}" ry="${f1(h * 1.25)}" fill="#cfc9e2" opacity="0.85"/>` +
    `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(w)}" ry="${f1(h)}" fill="${base}" stroke="#6f6890" stroke-width="2.4"/>` +
    `<path d="M${f1(x - w)} ${f1(y)} A${f1(w)} ${f1(h)} 0 0 1 ${f1(x + w)} ${f1(y)} A${f1(w * 0.95)} ${f1(h * 0.62)} 0 0 0 ${f1(x - w)} ${f1(y)} Z" fill="#5f587f" opacity="0.7"/>` +
    `<path d="M${f1(x - w * 0.7)} ${f1(y + h * 0.72)} A${f1(w)} ${f1(h)} 0 0 0 ${f1(x + w * 0.8)} ${f1(y + h * 0.6)}" stroke="#ece8f7" stroke-width="${f1(Math.max(2, w * 0.05))}" fill="none" opacity="0.85" stroke-linecap="round"/>`;
}
function moonWall() {
  const AW = 5000, AH = 1100, R = rng(31); let s = `<defs>${lg('mr1', [[0, '#b9b2d3'], [1, '#8e87ad']])}${lg('mr2', [[0, '#cbc5e0'], [1, '#a59ec2']])}${GRAIN('mwg', 0.9, 0.12)}</defs><g filter="url(#mwg)">`;
  s += range(R, { x0: -100, x1: AW + 100, base: AH - 300, top: AH - 640, n: 14, lit: '#c9c3df', mid: '#a49dc2', shade: '#7f78a3', line: '#615a86', snow: false, haze: '#3a3f80' });
  const h = ridge([[-50, AH - 330], [1200, AH - 380], [2500, AH - 320], [3800, AH - 370], [AW + 50, AH - 330]], 0.1, 6, R);
  s += `<path d="${smoothPath(h)} L${AW + 50} ${AH} L-50 ${AH} Z" fill="url(#mr1)" stroke="#615a86" stroke-width="3"/>`;
  for (let i = 0; i < 26; i++) s += crater(80 + i * 190 + (R() - 0.5) * 60, AH - 300 + R() * 90, 30 + R() * 70, R);
  const h2 = ridge([[-50, AH - 190], [1400, AH - 250], [2700, AH - 200], [4000, AH - 235], [AW + 50, AH - 205]], 0.08, 6, R);
  s += `<path d="${smoothPath(h2)} L${AW + 50} ${AH} L-50 ${AH} Z" fill="url(#mr2)" stroke="#6f6890" stroke-width="3"/>`;
  for (let i = 0; i < 20; i++) s += crater(100 + i * 250 + (R() - 0.5) * 80, AH - 140 + R() * 80, 40 + R() * 90, R, '#b0a9cb');
  for (let i = 0; i < 70; i++) { const x = R() * AW, y = AH - 170 + R() * 160, r = 6 + R() * 16; s += `<ellipse cx="${f1(x + 4)}" cy="${f1(y + r * 0.5)}" rx="${f1(r * 1.1)}" ry="${f1(r * 0.35)}" fill="#5f587f" opacity="0.35"/><path d="M${f1(x - r)} ${f1(y)} q${f1(r * 0.3)} ${f1(-r * 1.2)} ${f1(r)} ${f1(-r * 0.9)} q${f1(r * 0.9)} ${f1(r * 0.1)} ${f1(r)} ${f1(r * 0.9)} Z" fill="#b8b1d2" stroke="#6f6890" stroke-width="1.6"/>`; }
  return { w: AW, h: AH, svg: s + `</g>` };
}

// screen-space grain tile used on floors (baked as a small PNG)
function grainTile() {
  return { w: 512, h: 512, svg: `<defs><filter id="gt" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="4" stitchTiles="stitch"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.15  0 0 0 1.6 -0.55"/></filter></defs><rect width="512" height="512" filter="url(#gt)"/>` };
}

import { ITALY_PLATES } from './plates_italy.js';
export const PLATES = {
  ...ITALY_PLATES,
  launch_sky: { scale: 1, ...launchSky() }, launch_wall: { scale: 1.5, ...launchWall() },
  moon_sky: { scale: 1, ...moonSky() }, moon_wall: { scale: 1.4, ...moonWall() }, grain: { scale: 1, ...grainTile() },
};
