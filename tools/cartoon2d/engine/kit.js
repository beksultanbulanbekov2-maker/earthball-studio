// EARTHBALL 2D kit (approved style v3): ink helpers, ornament patterns, flags, hall art, painted countryball. Extracted from scene.js (2026-12-30).
const W = 1920, H = 1080, FPS = 60, NF = 240;
const NS = 'http://www.w3.org/2000/svg';
const INK = '#23180f';

// ---------------------------------------------------------------- helpers
const hex = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const shade = (c, k) => toHex(hex(c).map(v => v * k));
const mixc = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
let uid = 0; const id = (p) => p + (uid++);
// shape with coloured line art (line = darker version of its own fill)
// v3 (owner 2026-12-30: "more patterns, more black lines"): bold black ink on every shape, 1.6x weight
const INKBG = '#17100c', LW = (lw) => Math.max(2.2, lw * 1.6);
const P = (d, fill, lw = 2.5, extra = '') => `<path ${extra} d="${d}" fill="${fill}" stroke="${INKBG}" stroke-width="${LW(lw)}" stroke-linejoin="round" stroke-linecap="round"/>`;
const R = (x, y, w, h, fill, r = 6, lw = 2.5, extra = '') => `<rect ${extra} x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INKBG}" stroke-width="${LW(lw)}"/>`;
const C = (x, y, r, fill, lw = 2.5, extra = '') => `<circle ${extra} cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INKBG}" stroke-width="${LW(lw)}"/>`;
const E = (x, y, rx, ry, fill, lw = 2.5, extra = '') => `<ellipse ${extra} cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INKBG}" stroke-width="${LW(lw)}"/>`;
const SH = (d, a = 0.25) => `<path d="${d}" fill="#3a2c6a" opacity="${a}"/><path d="${d}" fill="url(#hatch)" opacity="${Math.min(0.55, a * 2)}"/>`;   // cel shadow + ink hatching
const HL = (d, a = 0.45) => `<path d="${d}" fill="#ffffff" opacity="${a}"/>`;            // highlight shape
const L = (x1, y1, x2, y2, col, lw = 2.5) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${lw}" stroke-linecap="round"/>`;
const rnd = (() => { let s = 12345; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const star = (cx, cy, r, fill, rot = 0) => { let d = ''; for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.42 : r, a = -Math.PI / 2 + rot + i * Math.PI / 5; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); } return P(d + 'Z', fill, 2); };

// curved back wall geometry (concave wall seen from inside: edges are closer, so wider and taller)
const wallTop = (x) => 128 - 90 * ((x - 960) / 960) ** 2, wallBase = (x) => 590 + 80 * ((x - 960) / 960) ** 2;
const colX = (t) => 960 + 1010 * Math.tan(t) / Math.tan(1.02);                   // t in [-1.02, 1.02]

// ---------------------------------------------------------------- ornament patterns (ink line art)
const PATTERNS = `<defs>
 <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="9" stroke="#17100c" stroke-width="2"/></pattern>
 <pattern id="damask" width="64" height="88" patternUnits="userSpaceOnUse">
  <g fill="none" stroke="#8a4f12" stroke-width="2" stroke-linecap="round">
   <path d="M32 10 C22 22 22 34 32 44 C42 34 42 22 32 10 Z"/><path d="M32 44 C20 44 12 36 14 26 M32 44 C44 44 52 36 50 26"/><path d="M32 44 L32 58 M24 58 L40 58"/>
   <path d="M14 26 c-6 -2 -8 6 -2 8 M50 26 c6 -2 8 6 2 8"/><circle cx="32" cy="28" r="3"/>
   <path d="M0 66 C8 74 8 82 0 88 M64 66 C56 74 56 82 64 88"/><circle cx="0" cy="0" r="4"/><circle cx="64" cy="0" r="4"/><circle cx="0" cy="88" r="4"/><circle cx="64" cy="88" r="4"/></g></pattern>
 <pattern id="floorp" width="120" height="120" patternUnits="userSpaceOnUse">
  <rect width="120" height="120" fill="#2e8f78"/><path d="M60 0 L120 60 L60 120 L0 60 Z" fill="#329a81" stroke="#17100c" stroke-width="2.5"/>
  <path d="M60 30 L90 60 L60 90 L30 60 Z" fill="#2a8470" stroke="#17100c" stroke-width="2"/><circle cx="60" cy="60" r="9" fill="#f0b23a" stroke="#17100c" stroke-width="2"/>
  <g stroke="#17100c" stroke-width="2" fill="#f6d06a"><path d="M60 46 l3 8 l-3 3 l-3 -3 Z"/><path d="M60 74 l3 -8 l-3 -3 l-3 3 Z"/><path d="M46 60 l8 3 l3 -3 l-3 -3 Z"/><path d="M74 60 l-8 3 l-3 -3 l3 -3 Z"/></g>
  <circle cx="0" cy="0" r="6" fill="#f0b23a" stroke="#17100c" stroke-width="2"/><circle cx="120" cy="0" r="6" fill="#f0b23a" stroke="#17100c" stroke-width="2"/><circle cx="0" cy="120" r="6" fill="#f0b23a" stroke="#17100c" stroke-width="2"/><circle cx="120" cy="120" r="6" fill="#f0b23a" stroke="#17100c" stroke-width="2"/></pattern>
 <pattern id="carpetp" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M20 4 L36 20 L20 36 L4 20 Z" fill="none" stroke="#f5c344" stroke-width="2.5"/><circle cx="20" cy="20" r="4" fill="#f5c344" stroke="#17100c" stroke-width="1.5"/><circle cx="0" cy="0" r="2.5" fill="#17100c"/><circle cx="40" cy="40" r="2.5" fill="#17100c"/><circle cx="40" cy="0" r="2.5" fill="#17100c"/><circle cx="0" cy="40" r="2.5" fill="#17100c"/></pattern>
 <pattern id="coffer" width="90" height="70" patternUnits="userSpaceOnUse"><rect x="6" y="6" width="78" height="58" rx="6" fill="#55479a" stroke="#17100c" stroke-width="2.5"/><rect x="16" y="14" width="58" height="42" rx="4" fill="#4b3f7a" stroke="#17100c" stroke-width="2"/>
  <g transform="translate(45 35)" stroke="#17100c" stroke-width="1.8" fill="#f0b23a"><circle r="6"/><path d="M0 -15 q5 7 0 9 q-5 -2 0 -9 M0 15 q5 -7 0 -9 q-5 2 0 9 M-15 0 q7 5 9 0 q-2 -5 -9 0 M15 0 q-7 5 -9 0 q2 -5 9 0"/></g></pattern>
 <pattern id="filig" width="56" height="40" patternUnits="userSpaceOnUse"><g fill="none" stroke="#f0b23a" stroke-width="2.2" stroke-linecap="round"><path d="M0 20 C10 4 20 4 28 20 C36 36 46 36 56 20"/><path d="M14 12 c-6 0 -6 -8 0 -8 M42 28 c6 0 6 8 0 8"/><circle cx="28" cy="20" r="3" fill="#f0b23a"/></g></pattern>
 <pattern id="scales" width="30" height="20" patternUnits="userSpaceOnUse"><path d="M0 20 A15 15 0 0 1 30 20 M-15 10 A15 15 0 0 1 15 10 M15 10 A15 15 0 0 1 45 10" fill="none" stroke="#17100c" stroke-width="1.6" opacity="0.6"/></pattern>
</defs>`;
const PAT = (d, id, a = 1) => `<path d="${d}" fill="url(#${id})" opacity="${a}"/>`;
// ---------------------------------------------------------------- flags (drawn, for balls + poles)
function flagArt(code, x, y, w, h) {
  const r = (xx, yy, ww, hh, c) => `<rect x="${x + xx * w}" y="${y + yy * h}" width="${ww * w + 0.6}" height="${hh * h + 0.6}" fill="${c}"/>`;
  if (code === 'it') return r(0, 0, 1 / 3, 1, '#159a4e') + r(1 / 3, 0, 1 / 3, 1, '#f7f5ef') + r(2 / 3, 0, 1 / 3, 1, '#d4303a');
  if (code === 'fr') return r(0, 0, 1 / 3, 1, '#23409a') + r(1 / 3, 0, 1 / 3, 1, '#f7f5ef') + r(2 / 3, 0, 1 / 3, 1, '#d4303a');
  if (code === 'es') return r(0, 0, 1, 1, '#c8202e') + r(0, 0.25, 1, 0.5, '#f6c32c');
  if (code === 'gr') { let s = ''; for (let i = 0; i < 9; i++) s += r(0, i / 9, 1, 1 / 9, i % 2 ? '#f7f5ef' : '#2a63b8'); return s + r(0, 0, 0.37, 5 / 9, '#2a63b8') + r(0.15, 0, 0.07, 5 / 9, '#f7f5ef') + r(0, 2 / 9, 0.37, 1 / 9, '#f7f5ef'); }
  if (code === 'us') { let s = ''; for (let i = 0; i < 13; i++) s += r(0, i / 13, 1, 1 / 13, i % 2 ? '#f7f5ef' : '#c8202e'); s += r(0, 0, 0.4, 7 / 13, '#283f8f');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) s += `<circle cx="${x + (0.05 + i * 0.075) * w}" cy="${y + (0.08 + j * 0.13) * h}" r="${w * 0.012}" fill="#fff"/>`; return s; }
  if (code === 'gb') { const cx = x + w / 2, cy = y + h / 2;
    return r(0, 0, 1, 1, '#23409a') + `<path d="M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}" stroke="#f7f5ef" stroke-width="${h * 0.2}"/><path d="M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}" stroke="#d4303a" stroke-width="${h * 0.07}"/>` +
      r(0, 0.4, 1, 0.2, '#f7f5ef') + r(0.43, 0, 0.14, 1, '#f7f5ef') + r(0, 0.44, 1, 0.12, '#d4303a') + r(0.46, 0, 0.08, 1, '#d4303a'); }
  if (code === 'jp') return r(0, 0, 1, 1, '#f7f5ef') + `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${h * 0.3}" fill="#c8202e"/>`;
  if (code === 'de') return r(0, 0, 1, 1 / 3, '#1d1d1d') + r(0, 1 / 3, 1, 1 / 3, '#d4303a') + r(0, 2 / 3, 1, 1 / 3, '#f6c32c');
  return r(0, 0, 1, 1, '#888');
}

// ---------------------------------------------------------------- background layers (static art)
function layerFar() {
  let s = '';
  // ceiling: violet coffers with beams converging to a vanishing point above the frame
  s += `<rect x="-200" y="-200" width="${W + 400}" height="${430}" fill="#4b3f7a"/><rect x="-200" y="-200" width="${W + 400}" height="${430}" fill="url(#coffer)"/>`;
  for (let i = -9; i <= 9; i++) { const xb = 960 + i * 150, xt = 960 + i * 60; s += P(`M${xb - 14} ${wallTop(xb) - 4} L${xt - 6} -120 L${xt + 6} -120 L${xb + 14} ${wallTop(xb) - 4} Z`, '#6a58a8', 2); }
  for (let k = 0; k < 3; k++) { const y0 = 20 + k * 34; let d = 'M-50 ' + (y0 + 30); for (let x = -50; x <= W + 50; x += 40) d += ` L${x} ${y0 + 30 - 26 * (1 - ((x - 960) / 1100) ** 2) + 0}`; s += `<path d="${d}" fill="none" stroke="#f0b23a" stroke-width="${3 - k * 0.6}" opacity="0.8"/>`; }
  // gold wall body
  let wd = `M-60 ${wallTop(-60)}`; for (let x = -60; x <= W + 60; x += 20) wd += ` L${x} ${wallTop(x)}`; for (let x = W + 60; x >= -60; x -= 20) wd += ` L${x} ${wallBase(x)}`;
  s += P(wd + 'Z', '#f2b84b', 2) + PAT(wd + 'Z', 'damask', 0.55);
  // columns + arched windows between them
  const N = 14; const xs = []; for (let i = 0; i <= N; i++) xs.push(colX(-1.02 + i * 2.04 / N));
  for (let i = 0; i < N; i++) {
    const a = xs[i], b = xs[i + 1], cw = (b - a), mx = (a + b) / 2, top = wallTop(mx) + 70 + cw * 0.05, bot = wallBase(mx) - 150, ww = cw * 0.52;
    const x0 = mx - ww / 2, x1 = mx + ww / 2, ar = ww / 2;
    const win = `M${x0} ${bot} L${x0} ${top + ar} A${ar} ${ar} 0 0 1 ${x1} ${top + ar} L${x1} ${bot} Z`;
    const gid = id('sky');
    s += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8f0"/><stop offset="1" stop-color="#d4f1ff"/></linearGradient><clipPath id="c${gid}"><path d="${win}"/></clipPath></defs>`;
    s += P(`M${x0 - 10} ${bot + 10} L${x0 - 10} ${top + ar} A${ar + 10} ${ar + 10} 0 0 1 ${x1 + 10} ${top + ar} L${x1 + 10} ${bot + 10} Z`, '#f8d58a', 2);   // window surround
    s += `<path d="${win}" fill="url(#${gid})"/>`;
    // clouds seen through the window (one continuous sky: positions in screen space)
    s += `<g clip-path="url(#c${gid})">`;
    for (const [cx, cy, sc] of [[300, 260, 1.2], [760, 210, 0.9], [1180, 290, 1.1], [1620, 230, 1.0], [980, 360, 0.7], [520, 400, 0.8], [1450, 420, 0.75]]) {
      s += `<g transform="translate(${cx} ${cy}) scale(${sc})"><path d="M-70 18 Q-74 -14 -40 -14 Q-30 -44 4 -34 Q22 -56 50 -30 Q82 -30 76 2 Q90 18 70 24 Z" fill="#ffffff" stroke="#b9d9ef" stroke-width="2"/><path d="M-62 18 Q-20 30 70 22 L70 26 Q0 34 -66 22 Z" fill="#cfe4f4"/></g>`;
    }
    s += `</g>`;
    s += `<path d="${win}" fill="none" stroke="#c98a2e" stroke-width="2.5"/>`;
    s += L(mx, top + 4, mx, bot, '#f7e3b0', Math.max(2, cw * 0.025)); for (let k = 1; k < 4; k++) { const yy = top + ar + (bot - top - ar) * k / 4; s += L(x0, yy, x1, yy, '#f7e3b0', Math.max(2, cw * 0.02)); }
    s += P(`M${x0 - 14} ${bot + 10} L${x1 + 14} ${bot + 10} L${x1 + 8} ${bot + 22} L${x0 - 8} ${bot + 22} Z`, '#f8d58a', 2);   // sill
    // wainscot panel with diamond under the window
    const py = bot + 34, ph = wallBase(mx) - 40 - py;
    if (ph > 20) { s += R(x0 - 4, py, ww + 8, ph, '#eaa83e', 6, 2); s += P(`M${mx} ${py + 8} L${x1 - 8} ${py + ph / 2} L${mx} ${py + ph - 8} L${x0 + 8} ${py + ph / 2} Z`, '#f6c463', 2); s += C(mx, py + ph / 2, Math.min(6, ph / 8), '#7c5cc4', 1.5); }
  }
  for (let i = 0; i <= N; i++) {   // pilasters with cel shade on the right, fluting, capital and base
    const x = xs[i], t = -1.02 + i * 2.04 / N, w = 22 + 16 * t * t, top = wallTop(x) + 18, bot = wallBase(x);
    s += R(x - w / 2, top, w, bot - top, '#f8cf72', 4, 2);
    s += `<rect x="${x + w * 0.12}" y="${top}" width="${w * 0.38}" height="${bot - top}" fill="#d9952f" opacity="0.55"/>`;
    s += L(x - w * 0.18, top + 30, x - w * 0.18, bot - 30, '#e9ad4a', 1.6);
    s += R(x - w * 0.8, top - 6, w * 1.6, 22, '#f0b23a', 4, 2); s += R(x - w * 0.75, bot - 26, w * 1.5, 26, '#f0b23a', 4, 2);
  }
  // cornice with meander band
  let cd = `M-60 ${wallTop(-60) - 6}`; for (let x = -60; x <= W + 60; x += 20) cd += ` L${x} ${wallTop(x) - 6}`; for (let x = W + 60; x >= -60; x -= 20) cd += ` L${x} ${wallTop(x) + 22}`;
  s += P(cd + 'Z', '#e09a2c', 2);
  for (let x = -40; x < W + 40; x += 34) { const y = wallTop(x) + 2; s += `<path d="M${x} ${y + 14} L${x} ${y} L${x + 22} ${y} L${x + 22} ${y + 10} L${x + 8} ${y + 10} L${x + 8} ${y + 5}" fill="none" stroke="#8a4f12" stroke-width="2"/>`; }
  // wall base skirting
  let bd = `M-60 ${wallBase(-60) - 16}`; for (let x = -60; x <= W + 60; x += 20) bd += ` L${x} ${wallBase(x) - 16}`; for (let x = W + 60; x >= -60; x -= 20) bd += ` L${x} ${wallBase(x) + 4}`;
  s += P(bd + 'Z', '#b8743f', 2);
  return s;
}
// swaying chandeliers (animated)
function chandelier(x, y, sway) {
  let s = `<g transform="rotate(${sway} ${x} -10)">`;
  s += L(x, -10, x, y - 30, '#5a4630', 2.5);
  s += P(`M${x - 46} ${y} Q${x} ${y + 36} ${x + 46} ${y} L${x + 30} ${y - 14} L${x - 30} ${y - 14} Z`, '#f0b23a', 2.5);
  s += SH(`M${x} ${y - 14} L${x + 30} ${y - 14} L${x + 46} ${y} Q${x + 20} ${y + 24} ${x} ${y + 27} Z`, 0.22);
  for (const dx of [-38, -13, 13, 38]) { s += `<circle cx="${x + dx}" cy="${y + 8}" r="20" fill="#fff4c8" opacity="0.35"/>` + C(x + dx, y + 8, 8, '#fff2c0', 2); }
  s += C(x, y - 22, 9, '#f0b23a', 2) + `</g>`; return s;
}
function layerMid() {
  let s = '';
  // hanging banners (blue pennants with a gold star)
  for (const x of [560, 1360]) { s += P(`M${x - 58} 150 L${x + 58} 150 L${x + 58} 300 L${x} 340 L${x - 58} 300 Z`, '#2f6fbf', 2.5); s += P(`M${x - 46} 160 L${x + 46} 160 L${x + 46} 292 L${x} 324 L${x - 46} 292 Z`, 'none', 0, `stroke="#f2c24a" stroke-width="4" fill="none"`);
    s += C(x, 225, 30, 'none', 0, `stroke="#f2c24a" stroke-width="4" fill="none"`) + star(x, 225, 22, '#f6cf55'); s += R(x - 70, 140, 140, 14, '#b8743f', 6, 2); s += SH(`M${x + 10} 150 L${x + 58} 150 L${x + 58} 300 L${x + 10} 318 Z`, 0.18); }
  // presidium: green marble wall with veins + gold cap, wood bench, three chairs behind
  s += R(650, 330, 620, 270, '#3fa37f', 10, 2.5);
  for (let k = 0; k < 18; k++) { let x = 660 + rnd() * 600, y = 340 + rnd() * 250, d = `M${x} ${y}`; for (let j = 0; j < 6; j++) { x += 14 + rnd() * 20; y += (rnd() - 0.5) * 22; d += ` L${x.toFixed(0)} ${y.toFixed(0)}`; } s += `<path d="${d}" fill="none" stroke="#a6e6cb" stroke-width="1.6" opacity="0.8"/>`; }
  for (let i = 1; i < 4; i++) s += L(650 + i * 155, 334, 650 + i * 155, 598, '#2b7f62', 1.5); s += L(654, 465, 1266, 465, '#2b7f62', 1.5);
  s += SH('M1150 330 L1270 330 L1270 600 L1150 600 Z', 0.15);
  for (const x of [790, 960, 1130]) { s += R(x - 34, 226, 68, 92, '#2f4e8c', 14, 2.5) + R(x - 26, 234, 52, 70, '#3d63aa', 10, 2) + R(x - 38, 222, 76, 12, '#f0b23a', 6, 2); }
  s += R(624, 312, 672, 24, '#b8743f', 8, 2.5) + `<rect x="630" y="330" width="660" height="6" fill="#8a5229"/>`; s += R(640, 300, 640, 12, '#f0b23a', 5, 2);
  for (const x of [760, 960, 1160]) s += L(x, 300, x + 10, 278, '#2a2420', 3) + C(x + 11, 276, 5, '#2a2420', 2);
  s += `<rect x="660" y="340" width="600" height="5" fill="#7df0e0" opacity="0.8"/>`;   // cyan light strip under the bench
  // navy stone side blocks with gold trim and glowing caps
  for (const [x0, x1] of [[380, 650], [1270, 1540]]) {
    s += R(x0, 430, x1 - x0, 170, '#2f4e8c', 10, 2.5) + R(x0 + 18, 452, x1 - x0 - 36, 126, '#3fa37f', 8, 2);
    for (let k = 0; k < 6; k++) { let x = x0 + 26 + rnd() * (x1 - x0 - 60), y = 462 + rnd() * 100, d = `M${x} ${y}`; for (let j = 0; j < 4; j++) { x += 12 + rnd() * 16; y += (rnd() - 0.5) * 16; d += ` L${x.toFixed(0)} ${y.toFixed(0)}`; } s += `<path d="${d}" fill="none" stroke="#a6e6cb" stroke-width="1.4"/>`; }
    s += R(x0 - 8, 420, x1 - x0 + 16, 16, '#f0b23a', 6, 2) + R(x0 - 8, 592, x1 - x0 + 16, 12, '#f0b23a', 5, 2);
    s += SH(`M${x1 - 50} 436 L${x1} 436 L${x1} 600 L${x1 - 50} 600 Z`, 0.2);
  }
  for (const x of [650, 1270]) s += R(x - 18, 392, 36, 40, '#f0b23a', 6, 2) + `<circle cx="${x}" cy="384" r="26" fill="#fff4c8" opacity="0.35"/>` + C(x, 384, 13, '#fff2c0', 2);
  return s;
}
function flagPole(x, code, t, ph) {   // pole + waving flag (animated wave)
  let s = R(x - 4, 200, 8, 236, '#e0a032', 4, 2) + C(x, 196, 8, '#f0b23a', 2);
  const fw = 96, fh = 62, gid = id('fl'); let d = '', d2 = '';
  const wave = (u) => Math.sin(u * 5 - t * 4 + ph) * 6 * u;
  for (let i = 0; i <= 12; i++) { const u = i / 12; d += (i ? 'L' : 'M') + (x + 4 + u * fw) + ' ' + (206 + wave(u)); }
  for (let i = 12; i >= 0; i--) { const u = i / 12; d += 'L' + (x + 4 + u * fw) + ' ' + (206 + fh + wave(u)); }
  s += `<defs><clipPath id="${gid}"><path d="${d}Z"/></clipPath></defs><g clip-path="url(#${gid})">${flagArt(code, x + 4, 196, fw, fh + 20)}</g>`;
  for (let i = 0; i < 4; i++) { const u0 = i / 4 + 0.05; d2 += `M${x + 4 + u0 * fw} ${206 + wave(u0)} L${x + 4 + (u0 + 0.12) * fw} ${206 + fh + wave(u0 + 0.12)}`; }
  s += `<path d="${d2}" stroke="#000" stroke-width="10" opacity="0.07"/>`;
  s += `<path d="${d}Z" fill="none" stroke="#3a2a20" stroke-width="2"/>`;
  return s;
}
function plants() {
  let s = '';
  // left: clipped topiary (two stacked spheres) in a terracotta pot
  s += P('M300 600 L360 600 L352 540 L308 540 Z', '#d9643a', 2.5) + R(298, 530, 64, 14, '#e8794c', 5, 2) + L(330, 530, 330, 470, '#6e4526', 6);
  s += C(330, 470, 52, '#45b35a', 2.5) + SH('M330 418 A52 52 0 0 1 330 522 A40 52 0 0 0 330 418 Z', 0.25) + HL('M300 452 A22 14 -30 0 1 322 440 A18 10 -30 0 1 300 452 Z', 0.4);
  s += C(330, 398, 36, '#5cc46a', 2.5) + HL('M310 388 A14 9 -30 0 1 326 380 A12 7 -30 0 1 310 388 Z', 0.45);
  // right: fan palm, individual blades
  s += P('M1260 600 L1330 600 L1320 540 L1270 540 Z', '#c75a37', 2.5) + R(1258, 530, 74, 14, '#d86b44', 5, 2) + L(1295, 530, 1295, 470, '#6e4526', 7);
  for (let k = 0; k < 9; k++) { const a = -Math.PI * 0.95 + k * Math.PI * 0.9 / 8, r = 92 - Math.abs(k - 4) * 6, ex = 1295 + Math.cos(a) * r, ey = 470 + Math.sin(a) * r * 0.8;
    const nx = -Math.sin(a) * 12, ny = Math.cos(a) * 12; s += P(`M1295 470 Q${(1295 + ex) / 2 + nx} ${(470 + ey) / 2 + ny} ${ex} ${ey} Q${(1295 + ex) / 2 - nx} ${(470 + ey) / 2 - ny} 1295 470 Z`, k % 2 ? '#3aa857' : '#4cbd66', 2); }
  return s;
}
function layerStage() {
  let s = '';
  // floor + inlay
  s += `<g transform="translate(960 590) scale(1 0.42) rotate(0)"><rect x="-3000" y="0" width="6000" height="1400" fill="url(#floorp)" transform="translate(-60 0)"/></g>`;
  s += L(-200, 592, W + 200, 592, INKBG, 4);
  // stage tiers (largest first), each: side band + top ellipse + gold rim
  for (const [cy, rx, ry, h, top, side] of [[700, 760, 120, 26, '#35ad71', '#2a8a58'], [664, 560, 92, 26, '#3dbb7c', '#2e9562'], [632, 360, 62, 24, '#47c887', '#349f69']]) {
    s += P(`M${960 - rx} ${cy} A${rx} ${ry} 0 0 0 ${960 + rx} ${cy} L${960 + rx} ${cy + h} A${rx} ${ry} 0 0 1 ${960 - rx} ${cy + h} Z`, side, 2.5);
    s += E(960, cy, rx, ry, top, 2.5); s += E(960, cy, rx - 8, ry - 4, 'none', 0, `stroke="#f5c344" stroke-width="5" fill="none"`);
    s += SH(`M${960 + rx * 0.35} ${cy + ry * 0.93} A${rx} ${ry} 0 0 0 ${960 + rx} ${cy} L${960 + rx} ${cy + h} A${rx} ${ry} 0 0 1 ${960 + rx * 0.35} ${cy + ry * 0.93 + h} Z`, 0.18);
  }
  // red carpet runner with gold border, stepping down the tiers
  s += P('M912 640 L1008 640 L1036 1090 L884 1090 Z', '#d9473f', 2.5) + PAT('M920 640 L1000 640 L1026 1090 L894 1090 Z', 'carpetp') + `<path d="M920 640 L896 1090 M1000 640 L1024 1090" stroke="#f5c344" stroke-width="5"/>`;
  for (const y of [694, 754, 822]) s += L(890, y, 1030, y, '#9e2a25', 3);
  // podium: navy body, gold frame, medallion star, wood top, mics
  s += SH('M1060 640 L1120 650 L1080 470 L1060 470 Z', 0.0);
  s += `<ellipse cx="960" cy="644" rx="120" ry="14" fill="#1d3b2c" opacity="0.35"/>`;
  s += R(862, 470, 196, 172, '#2f4e8c', 10, 3) + `<rect x="870" y="478" width="180" height="156" fill="url(#filig)" opacity="0.8"/>` + R(878, 490, 164, 136, 'none', 8, 0, `stroke="#f0b23a" stroke-width="5" fill="none"`);
  s += SH('M1010 470 L1058 470 L1058 642 L1010 642 Z', 0.25);
  s += C(960, 558, 44, '#f0b23a', 3) + C(960, 558, 34, '#f6cd59', 2) + star(960, 558, 24, '#fff0b0');
  s += R(846, 458, 228, 20, '#b8743f', 8, 3) + HL('M856 462 L1040 462 L1036 467 L860 467 Z', 0.4);
  s += R(856, 632, 208, 14, '#f0b23a', 5, 2.5);
  return s;
}
function podiumMics() { return L(920, 458, 908, 418, '#2a2420', 3.5) + C(906, 414, 6, '#2a2420', 2) + L(1000, 458, 1012, 418, '#2a2420', 3.5) + C(1014, 414, 6, '#2a2420', 2); }
function layerNear() {
  let s = '';
  // side staircases with gold rails and ball finials
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 5; k++) { const x0 = sd < 0 ? 380 - k * 56 : 1540 + k * 56, y = 600 - 0 - k * 0; const top = 600 - (5 - k) * 30;
      const xa = sd < 0 ? x0 - 56 : x0, xb = sd < 0 ? x0 : x0 + 56;
      s += P(`M${xa} ${top} L${xb} ${top} L${xb} 640 L${xa} 640 Z`, k % 2 ? '#3dbb7c' : '#35ad71', 2.5) + `<rect x="${xa}" y="${top}" width="56" height="8" fill="#5fd496"/>`; }
    const xA = sd < 0 ? 380 : 1540, xB = sd < 0 ? 100 : 1820, yA = 430, yB = 560;
    for (let k = 0; k <= 5; k++) { const u = k / 5, x = xA + (xB - xA) * u, y = yA + (yB - yA) * u, base = 600 - (5 - Math.min(4, Math.floor(u * 5))) * 30 + 30; s += L(x, y, x, Math.max(y + 20, base), '#e0a032', 4); }
    s += L(xA, yA, xB, yB, '#c98a2e', 9) + L(xA, yA - 2, xB, yB - 2, '#f2c24a', 5);
    s += C(xA, 436, 9, '#f2c24a', 2);
  }
  s += `<g transform="translate(170 40)">${plants()}</g>`;
  // delegate desks on the right (three designs: chair colour, flag, plate, screen)
  const desks = [[1400, 760, '#f06b5b', 'us'], [1600, 800, '#2fa8a0', 'gb'], [1800, 840, '#e8b23a', 'gr']];
  for (const [x, y, chair, fl] of desks) {
    s += R(x - 40, y - 120, 80, 96, chair, 16, 2.5) + R(x - 30, y - 110, 60, 70, shade(chair, 1.12), 12, 2) + SH(`M${x + 10} ${y - 118} L${x + 40} ${y - 118} L${x + 40} ${y - 26} L${x + 10} ${y - 26} Z`, 0.2);
    s += `<ellipse cx="${x}" cy="${y + 96}" rx="110" ry="12" fill="#14382c" opacity="0.35"/>`;
    s += R(x - 100, y - 20, 200, 110, '#b8743f', 10, 2.5) + R(x - 84, y - 4, 168, 70, '#a5652f', 8, 2) + `<rect x="${x - 86}" y="${y + 70}" width="172" height="5" fill="#f0b23a"/>`;
    s += SH(`M${x + 50} ${y - 20} L${x + 100} ${y - 20} L${x + 100} ${y + 90} L${x + 50} ${y + 90} Z`, 0.2);
    s += R(x - 112, y - 36, 224, 22, '#4fcca0', 8, 2.5) + HL(`M${x - 104} ${y - 32} L${x + 100} ${y - 32} L${x + 98} ${y - 28} L${x - 102} ${y - 28} Z`, 0.35);
    s += R(x - 70, y - 86, 64, 44, '#222b36', 6, 2.5) + `<rect x="${x - 64}" y="${y - 80}" width="52" height="32" rx="3" fill="#3f8fd0"/>` + C(x - 38, y - 64, 9, 'none', 0, `fill="none" stroke="#bfe6ff" stroke-width="2"`) + L(x - 38, y - 42, x - 38, y - 36, '#222b36', 4);
    s += R(x + 22, y - 58, 58, 22, '#3a2a1e', 4, 2) + `<rect x="${x + 28}" y="${y - 52}" width="46" height="4" fill="#f0d9a0"/>`;
    s += L(x + 92, y - 36, x + 92, y - 96, '#d9a03a', 3) + `<g>${flagArt(fl, x + 92, y - 96, 36, 24)}</g><rect x="${x + 92}" y="${y - 96}" width="36" height="24" fill="none" stroke="#3a2a20" stroke-width="1.5"/>`;
    s += `<path d="M${x - 10} ${y - 36} l14 -6 l22 4 l-14 6 Z" fill="#fbf8ef" stroke="#c9c2ae" stroke-width="1.5"/>`;
  }
  return s;
}
function frontDesk() {
  let s = '';
  s += `<ellipse cx="420" cy="1012" rx="360" ry="22" fill="#14382c" opacity="0.4"/>`;
  s += P('M90 800 L760 790 L760 1010 L90 1010 Z', '#b8743f', 3) + P('M120 830 L730 822 L730 980 L120 980 Z', '#a5652f', 2.5);
  s += `<path d="M130 900 L720 894" stroke="#f0b23a" stroke-width="6"/>`; s += SH('M620 790 L760 790 L760 1010 L620 1010 Z', 0.22);
  s += P('M60 772 L790 762 L796 800 L66 810 Z', '#4fcca0', 3) + HL('M76 776 L770 766 L772 772 L78 782 Z', 0.4);
  s += `<path d="M150 784 l70 -14 l90 8 l-70 14 Z" fill="#fbf8ef" stroke="#c9c2ae" stroke-width="2"/>` + `<path d="M170 782 l60 -10 M180 787 l64 -10 M188 792 l50 -8" stroke="#7d8bb0" stroke-width="2"/>`;
  s += R(560, 720, 150, 44, '#3a2a1e', 6, 2.5) + `<rect x="574" y="732" width="122" height="7" fill="#f0d9a0"/>` + `<rect x="574" y="746" width="80" height="5" fill="#f0d9a0" opacity="0.7"/>`;
  s += L(700, 770, 690, 700, '#2a2420', 4) + C(688, 694, 8, '#2a2420', 2);
  return s;
}
function rails() {
  let s = '';
  for (const [x0, x1] of [[-20, 760], [1160, 1940]]) { s += L(x0, 940, x1, 930, '#22252b', 12) + L(x0, 990, x1, 982, '#22252b', 8); for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4; s += L(x, 936, x, 1090, '#22252b', 11); } s += L(x0, 936, x1, 926, '#5a6270', 3); }
  return s;
}

// ---------------------------------------------------------------- countryball (animated)
function ball({ cx, cy, r, flag, sx = 1, sy = 1, tilt = 0, eye = {}, mouth = 'none', hands = [0, 0], blink = 0 }) {
  const gid = id('b'); const by = cy + r;   // squash anchored at the bottom
  let s = `<g transform="translate(${cx} ${by}) rotate(${tilt}) scale(${sx} ${sy}) translate(${-cx} ${-by})">`;
  s += `<defs><clipPath id="${gid}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>`;
  for (const k of [-1, 1]) { const hx = cx + k * r * 0.84, hy = cy + r * 0.58 + hands[k < 0 ? 0 : 1]; s += `<circle cx="${hx}" cy="${hy}" r="${r * 0.18}" fill="${eye.hand || '#fff'}" stroke="${INK}" stroke-width="5"/>`; }
  s += `<g clip-path="url(#${gid})">${flagArt(flag, cx - r, cy - r, r * 2, r * 2)}`;
  s += `<path d="M${cx + r * 0.2} ${cy + r} A${r} ${r} 0 0 0 ${cx + r} ${cy - r * 0.1} A${r * 1.15} ${r * 1.15} 0 0 1 ${cx + r * 0.2} ${cy + r} Z" fill="#3a2c6a" opacity="0.28"/>`;   // cel shadow crescent
  s += `<ellipse cx="${cx - r * 0.42}" cy="${cy - r * 0.5}" rx="${r * 0.24}" ry="${r * 0.13}" transform="rotate(-35 ${cx - r * 0.42} ${cy - r * 0.5})" fill="#fff" opacity="0.55"/></g>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="6"/>`;
  // eyes: white ovals, ink outline, dot pupils; lids cut by the flag colour line; brows for anger
  const ex = r * 0.3, ey = cy - r * 0.08, erx = r * 0.2, ery = r * 0.26;
  for (const k of [-1, 1]) {
    const x = cx + k * ex + (eye.dx || 0), lid = Math.max(eye.lid || 0, blink), eid = id('e');
    s += `<defs><clipPath id="${eid}"><rect x="${x - erx - 6}" y="${ey - ery + ery * 2 * lid}" width="${erx * 2 + 12}" height="${ery * 2 + 6}"/></clipPath></defs>`;
    s += `<g clip-path="url(#${eid})"><ellipse cx="${x}" cy="${ey}" rx="${erx}" ry="${ery}" fill="#fff" stroke="${INK}" stroke-width="4.5"/>`;
    s += `<circle cx="${x + (eye.px || 0) * erx * 0.5}" cy="${ey + (eye.py || 0) * ery * 0.5}" r="${r * 0.07}" fill="${INK}"/></g>`;
    if (lid > 0.02) s += L(x - erx - 2, ey - ery + ery * 2 * lid, x + erx + 2, ey - ery + ery * 2 * lid, INK, 4.5);
    if (eye.brow) s += L(x - erx * 1.1, ey - ery - 6 - k * eye.brow * 8 * -1, x + erx * 1.1, ey - ery - 6 + k * eye.brow * 8 * -1, INK, 5.5);
  }
  const my = cy + r * 0.42;
  if (mouth === 'smile') s += `<path d="M${cx - r * 0.2} ${my} Q${cx} ${my + r * 0.16} ${cx + r * 0.22} ${my - r * 0.04}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  if (mouth === 'smug') s += `<path d="M${cx - r * 0.12} ${my + 2} Q${cx + r * 0.05} ${my + r * 0.1} ${cx + r * 0.24} ${my - r * 0.08}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  if (typeof mouth === 'number') { const o = mouth; s += `<ellipse cx="${cx}" cy="${my}" rx="${r * (0.14 + o * 0.06)}" ry="${r * (0.05 + o * 0.16)}" fill="#5a1418" stroke="${INK}" stroke-width="4"/><ellipse cx="${cx}" cy="${my + r * (0.02 + o * 0.08)}" rx="${r * 0.08 * (0.5 + o)}" ry="${r * 0.04 * (0.4 + o)}" fill="#e25a5f"/>`; }
  return s + `</g>`;
}

// ---------------------------------------------------------------- animation curves
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function track(keys, t) {   // keys: [[time, value], ...] eased between keys
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, v0] = keys[i], [t1, v1] = keys[i + 1]; if (t <= t1) { const u = ease((t - t0) / (t1 - t0)); return v0 + (v1 - v0) * u; } }
  return keys[keys.length - 1][1];
}
// ================================================================ PRO countryball (thumbnail-grade painted look)
// parametric speaking mouth (phoneme lip-sync): mp = {o open, w width, u round, tt/tb upper/lower teeth, tg tongue,
// tu tongue up (L), to tongue out (TH), bite (F: upper teeth on lower lip)}; the emotion bends the corners
function speakMouth(mx, my, mw, r, lw, mp, expr, look) {
  let { o, w, u, tt, tb, tg, tu, to, bite } = mp;
  if (expr === 'angry' || expr === 'grit') { tt = Math.max(tt, 0.85 * Math.min(1, o * 3)); tb = Math.max(tb, 0.6 * Math.min(1, o * 3)); w = Math.min(1.15, w * 1.12); }
  if (expr === 'happy' || expr === 'love') tt = Math.max(tt, 0.6 * Math.min(1, o * 3));
  const cDown = { angry: 0.045, sad: 0.04, scared: 0.03, crying: 0.04, worried: 0.025 }[expr] || 0, cUp = { happy: 0.05, smug: 0.03, love: 0.04 }[expr] || 0;
  const cL = r * (cDown - cUp * (expr === 'smug' ? 0.2 : 1)), cR = r * (cDown - cUp);
  const W = mw * (0.5 + 0.55 * w) * (1 - 0.36 * u), H = r * (0.02 + 0.3 * o), yy = my + r * 0.05, dx = look * mw * 0.06;
  const L0 = [mx + dx - W, yy + cL], R0 = [mx + dx + W, yy + cR];
  if (o < 0.045) {   // closed / pressed lips (M B P), slight lip roll and corner tucks
    let s = `<path d="M${L0[0]} ${L0[1]} Q${mx + dx} ${yy + r * 0.018 - (cUp - cDown) * r * 0.6} ${R0[0]} ${R0[1]}" fill="none" stroke="#1b0f0f" stroke-width="${lw * 1.05}" stroke-linecap="round"/>`;
    s += `<path d="M${mx + dx - W * 0.45} ${yy + r * 0.06} Q${mx + dx} ${yy + r * 0.085} ${mx + dx + W * 0.45} ${yy + r * 0.06}" fill="none" stroke="#1b0f0f" stroke-width="${lw * 0.45}" stroke-linecap="round" opacity="0.45"/>`;
    for (const [x, y, k] of [[L0[0], L0[1], -1], [R0[0], R0[1], 1]]) s += `<path d="M${x - k * r * 0.012} ${y - r * 0.02} q${k * r * 0.02} ${r * 0.02} 0 ${r * 0.04}" fill="none" stroke="#1b0f0f" stroke-width="${lw * 0.5}" stroke-linecap="round"/>`;
    return s;
  }
  const up = H * (0.5 + 0.35 * u), dn = H * (1.1 + 0.3 * u), mid = 'sm' + (uid++);
  const d = `M${L0[0]} ${L0[1]} C${mx + dx - W * 0.6} ${yy - up} ${mx + dx + W * 0.6} ${yy - up} ${R0[0]} ${R0[1]} C${mx + dx + W * 0.65} ${yy + dn} ${mx + dx - W * 0.65} ${yy + dn} ${L0[0]} ${L0[1]} Z`;
  const yt = yy - up * 0.75, yb = yy + dn * 0.75;
  let s = `<defs><clipPath id="${mid}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="#3a0c12"/><g clip-path="url(#${mid})">`;
  s += `<ellipse cx="${mx + dx}" cy="${yy + H * 0.1}" rx="${W * 0.7}" ry="${H * 0.5}" fill="#5a1620" opacity="0.8"/>`;                      // throat depth
  if (tg > 0.02) s += `<ellipse cx="${mx + dx + look * W * 0.12}" cy="${yb}" rx="${W * 0.62}" ry="${H * 0.42 * (0.4 + tg)}" fill="#e2545c"/><path d="M${mx + dx} ${yb - H * 0.25 * tg} v${H * 0.3}" stroke="#b83a44" stroke-width="${lw * 0.4}"/>`;
  if (tb > 0.02) s += `<path d="M${mx + dx - W} ${yb + H * 0.4} L${mx + dx - W} ${yb - H * 0.42 * tb} Q${mx + dx} ${yb - H * 0.6 * tb} ${mx + dx + W} ${yb - H * 0.42 * tb} L${mx + dx + W} ${yb + H * 0.4} Z" fill="#f4efe6"/>`;
  if (tt > 0.02) { const tbot = yt + H * (0.25 + 0.5 * tt); s += `<path d="M${mx + dx - W} ${yt - H} L${mx + dx - W} ${tbot - H * 0.08} Q${mx + dx} ${tbot + H * 0.1} ${mx + dx + W} ${tbot - H * 0.08} L${mx + dx + W} ${yt - H} Z" fill="#fbf8f2"/>`;
    for (let i = 1; i < 4; i++) s += `<path d="M${mx + dx - W + i * W / 2} ${tbot - H * 0.05} v${-H * 0.3}" stroke="#c9bfb4" stroke-width="${lw * 0.3}"/>`; }
  if (tu > 0.02) s += `<ellipse cx="${mx + dx}" cy="${yt + H * 0.55}" rx="${W * 0.32}" ry="${H * 0.36 * tu}" fill="#e2545c" stroke="#b83a44" stroke-width="${lw * 0.3}"/>`;
  if (to > 0.02) s += `<ellipse cx="${mx + dx}" cy="${yy + H * 0.35}" rx="${W * 0.46}" ry="${H * 0.5 * to}" fill="#ef6670" stroke="#b83a44" stroke-width="${lw * 0.35}"/>`;
  s += `</g><path d="${d}" fill="none" stroke="#1b0f0f" stroke-width="${lw}" stroke-linejoin="round"/>`;
  if (bite > 0.02) s += `<path d="M${mx + dx - W * 0.55} ${yt} L${mx + dx - W * 0.5} ${yy + H * 0.55} Q${mx + dx} ${yy + H * 0.75} ${mx + dx + W * 0.5} ${yy + H * 0.55} L${mx + dx + W * 0.55} ${yt} Z" fill="#fbf8f2" stroke="#1b0f0f" stroke-width="${lw * 0.55}" opacity="${bite}"/>`;
  s += `<path d="M${mx + dx - W * 0.35} ${yy + dn * 0.95 + r * 0.03} Q${mx + dx} ${yy + dn * 1.05 + r * 0.04} ${mx + dx + W * 0.35} ${yy + dn * 0.95 + r * 0.03}" fill="none" stroke="#1b0f0f" stroke-width="${lw * 0.42}" stroke-linecap="round" opacity="0.4"/>`;   // lower-lip crease
  if (cUp > 0.03) for (const [x, y, k] of [[L0[0], L0[1], -1], [R0[0], R0[1], 1]]) s += `<path d="M${x + k * r * 0.005} ${y + r * 0.03} q${k * r * 0.03} ${-r * 0.02} ${k * r * 0.012} ${-r * 0.06}" fill="none" stroke="#1b0f0f" stroke-width="${lw * 0.5}" stroke-linecap="round"/>`;
  return s;
}

// painted volume: flag + core shadow gradient + coloured rim light + bounce + glossy specular; thick ink; expressive eye/mouth shapes
const INK2 = '#1b0f0f';
function eyeShape(cx, cy, w, h, dir, anger, open = 1) {   // dir = +1 if the nose is to the right
  const hh = h * open, oT = [cx - dir * w, cy - hh], iT = [cx + dir * w, cy - hh + anger * hh * 1.1];
  return `M${oT[0]} ${oT[1]} L${iT[0]} ${iT[1]} Q${cx + dir * w * 1.15} ${cy + hh * 0.95} ${cx} ${cy + hh} Q${cx - dir * w * 1.15} ${cy + hh * 0.95} ${oT[0]} ${oT[1]} Z`;
}
function ballPro({ mp = null, vis = 'rest', lid = 0, hands = null, handCol = '#ffffff', cx, cy, r, flag, look = 1, expr = 'angry', rim = '#ffb040', rimDir = -1, sx = 1, sy = 1, tilt = 0, mouthOpen = 1, blink = 0, vein = 0, tears = 0, sweat = 0, t = 0 }) {
  const g = id('bp'), by = cy + r;
  let s = `<g transform="translate(${cx} ${by}) rotate(${tilt}) scale(${sx} ${sy}) translate(${-cx} ${-by})"><defs>
    <clipPath id="c${g}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
    <radialGradient id="s${g}" cx="${cx - r * 0.3 * rimDir * -1}" cy="${cy - r * 0.42}" r="${r * 1.45}" gradientUnits="userSpaceOnUse"><stop offset="0.35" stop-color="#20103a" stop-opacity="0"/><stop offset="0.78" stop-color="#20103a" stop-opacity="0.38"/><stop offset="1" stop-color="#12081f" stop-opacity="0.7"/></radialGradient>
    <mask id="m${g}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/><circle cx="${cx - rimDir * r * 0.2}" cy="${cy + r * 0.06}" r="${r * 1.0}" fill="#000"/></mask>
    <filter id="f${g}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${r * 0.045}"/></filter>
    <filter id="h${g}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${r * 0.05}"/></filter></defs>`;
  s += `<circle cx="${cx + r * 0.05}" cy="${cy + r * 0.08}" r="${r * 1.02}" fill="#000" opacity="0.25" filter="url(#h${g})"/>`;   // soft drop shadow
  if (hands) for (const k of [-1, 1]) { const hx = cx + k * r * 0.86, hy = cy + r * 0.6 + hands[k < 0 ? 0 : 1];
    s += `<circle cx="${hx}" cy="${hy}" r="${r * 0.2}" fill="${handCol}" stroke="${INK2}" stroke-width="${r * 0.05}"/><ellipse cx="${hx - r * 0.05}" cy="${hy - r * 0.07}" rx="${r * 0.07}" ry="${r * 0.04}" fill="#fff" opacity="0.45"/>`; }
  s += `<g clip-path="url(#c${g})">${flagArt(flag, cx - r, cy - r, r * 2, r * 2)}`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#s${g})"/>`;
  for (const u of (flag === 'it' || flag === 'fr' ? [1 / 3, 2 / 3] : flag === 'es' ? [] : [])) s += L(cx - r + u * 2 * r, cy - r, cx - r + u * 2 * r, cy + r, INK2, r * 0.012);   // inked stripe seams
  { const hid = id('hm'); s += `<defs><mask id="${hid}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/><circle cx="${cx - rimDir * -1 * 0 - r * 0.22 * (rimDir < 0 ? -1 : 1)}" cy="${cy - r * 0.16}" r="${r * 0.98}" fill="#000"/></mask></defs>`;
    for (let i = -14; i <= 14; i++) { const x0 = cx + i * r * 0.075; s += `<line x1="${x0 - r * 0.5}" y1="${cy + r}" x2="${x0 + r * 0.5}" y2="${cy - r}" stroke="${INK2}" stroke-width="${r * 0.011}" mask="url(#${hid})" opacity="0.55"/>`; } }   // ink hatching on the shadow side
  s += `<ellipse cx="${cx}" cy="${cy + r * 0.95}" rx="${r * 0.7}" ry="${r * 0.25}" fill="${rim}" opacity="0.18" filter="url(#h${g})"/>`;   // bounce
  s += `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" fill="${rim}" mask="url(#m${g})" filter="url(#f${g})" opacity="0.6"/>`;   // rim light
  s += `<ellipse cx="${cx - r * 0.38}" cy="${cy - r * 0.52}" rx="${r * 0.3}" ry="${r * 0.16}" transform="rotate(-32 ${cx - r * 0.38} ${cy - r * 0.52})" fill="#fff" opacity="0.5" filter="url(#h${g})"/>`;
  s += `<ellipse cx="${cx - r * 0.46}" cy="${cy - r * 0.56}" rx="${r * 0.1}" ry="${r * 0.05}" transform="rotate(-32 ${cx - r * 0.46} ${cy - r * 0.56})" fill="#fff" opacity="0.9"/></g>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK2}" stroke-width="${r * 0.064}"/>`;
  // face, turned toward `look` (3/4 view: features shift and the far eye narrows)
  const fx = cx + look * r * 0.22, ey = cy - r * 0.12, w = r * 0.2, h = r * 0.2, lw = r * 0.036;
  const anger = { angry: 0.85, grit: 0.85, determined: 0.5, scared: -0.35, surprised: -0.2, sad: -0.6 }[expr] || 0;
  const talking = mp ? mp.e > 0.02 : (vis && vis !== 'rest');
  for (const k of [-1, 1]) {
    const far = (k === -look), ex = fx + k * r * 0.27 * (far ? 0.85 : 1), ww = w * (far ? 0.8 : 1), dir = -k, eid = id('e');
    const open = Math.max(0.06, (expr === 'scared' || expr === 'surprised' ? 1.25 : expr === 'smug' ? 0.55 : expr === 'sleepy' ? 0.4 : 1) * (1 - Math.max(blink, lid)));
    const big = expr === 'scared' || expr === 'surprised' ? 1.25 : 1; const d = eyeShape(ex, ey, ww, h * big, dir, Math.max(0, anger), open / big);
    s += `<defs><clipPath id="${eid}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="#fff"/>`;
    s += `<g clip-path="url(#${eid})"><circle cx="${ex + look * ww * 0.35}" cy="${ey + h * 0.15}" r="${ww * (expr === 'scared' ? 0.22 : 0.32)}" fill="${INK2}"/><circle cx="${ex + look * ww * 0.25}" cy="${ey}" r="${ww * 0.09}" fill="#fff"/>`;
    if (tears) s += `<path d="M${ex - ww * 1.2} ${ey + h * 0.35} Q${ex} ${ey + h * 0.15 + Math.sin(t * 9) * 2} ${ex + ww * 1.2} ${ey + h * 0.35} L${ex + ww * 1.2} ${ey + h * 1.3} L${ex - ww * 1.2} ${ey + h * 1.3} Z" fill="#7fd0ff" opacity="0.85"/>`;
    s += `</g><path d="${d}" fill="none" stroke="${INK2}" stroke-width="${lw}" stroke-linejoin="round"/>`;
    if (anger > 0) {   // heavy brow wedge following the slanted lid, thicker at the inner end
      const oT = [ex - dir * ww * 1.1, ey - h * open - h * 0.18], iT = [ex + dir * ww * 1.2, ey - h * open + anger * h * open * 1.1 - h * 0.05];
      s += `<path d="M${oT[0]} ${oT[1]} L${iT[0]} ${iT[1]} L${iT[0]} ${iT[1] - h * 0.5} L${oT[0]} ${oT[1] - h * 0.22} Z" fill="${INK2}" stroke="${INK2}" stroke-width="${lw * 0.6}" stroke-linejoin="round"/>`;
    }
    s += `<path d="M${ex - ww * 0.7} ${ey + h * 1.25} Q${ex} ${ey + h * 1.45} ${ex + ww * 0.7} ${ey + h * 1.25}" fill="none" stroke="${INK2}" stroke-width="${lw * 0.55}" stroke-linecap="round" opacity="0.8"/>`;   // eye-bag line
    if (anger < -0.4) s += `<path d="M${ex - dir * ww * 1.1} ${ey - h * 1.35} L${ex + dir * ww * 1.0} ${ey - h * 1.75}" fill="none" stroke="${INK2}" stroke-width="${lw * 1.4}" stroke-linecap="round"/>`;   // sad brow (inner end up)
    if (expr === 'scared' || expr === 'surprised') s += `<path d="M${ex - ww} ${ey - h * 1.55} Q${ex} ${ey - h * 1.75 + k * 4} ${ex + ww} ${ey - h * 1.45 - k * h * 0.25}" fill="none" stroke="${INK2}" stroke-width="${lw * 1.3}" stroke-linecap="round"/>`;
    if (tears) { const tx = ex + ww * 0.6 * -look, y0 = ey + h * 0.9, len = r * 0.55 * tears; s += `<path d="M${tx - ww * 0.18} ${y0} Q${tx - ww * 0.3} ${y0 + len * 0.5} ${tx - ww * 0.1 + Math.sin(t * 6 + k) * 3} ${y0 + len} L${tx + ww * 0.25} ${y0 + len} Q${tx + ww * 0.3} ${y0 + len * 0.5} ${tx + ww * 0.18} ${y0} Z" fill="#8fd8ff" stroke="#2f7fb8" stroke-width="${lw * 0.5}"/>`; }
  }
  if (anger > 0) for (const k of [-1, 1]) s += `<path d="M${fx + k * r * 0.03} ${ey - h * 0.55} q${k * r * 0.015} ${-r * 0.03} 0 ${-r * 0.07}" fill="none" stroke="${INK2}" stroke-width="${lw * 0.6}" stroke-linecap="round"/>`;   // frown wrinkles
  // mouth
  const mx = fx, my = cy + r * 0.38, mw = r * 0.3, mo = (vis && vis !== 'rest') ? ({ A: 1, O: 0.85, E: 0.55, M: 0.08, F: 0.25 }[vis] ?? 0.5) : mouthOpen;
  const OPEN = { A: 1, O: 0.85, E: 0.55, M: 0.04, F: 0.25 }, WID = { A: 1, O: 0.6, E: 1.15, M: 0.9, F: 0.9 };
  if (talking && mp) {
    s += speakMouth(mx, my, mw, r, lw, mp, expr, look);
  } else if (talking && !(expr === 'angry' || expr === 'happy')) {   // generic speaking mouth, flavoured by the emotion
    const o = OPEN[vis] ?? 0.5, ww2 = mw * 0.62 * (WID[vis] ?? 1), hh2 = r * (0.03 + 0.17 * o), yy = my + r * 0.04 + (anger < -0.3 ? r * 0.02 : 0), mid = id('mt');
    const d = `M${mx - ww2} ${yy} Q${mx} ${yy - hh2 * 0.7 - (expr === 'sad' ? -r * 0.03 : r * 0.02)} ${mx + ww2} ${yy} Q${mx + ww2 * 0.9} ${yy + hh2 * 1.3} ${mx} ${yy + hh2 * 1.3} Q${mx - ww2 * 0.9} ${yy + hh2 * 1.3} ${mx - ww2} ${yy} Z`;
    s += `<defs><clipPath id="${mid}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="#3a0c12"/><g clip-path="url(#${mid})"><rect x="${mx - ww2}" y="${yy - hh2}" width="${ww2 * 2}" height="${hh2 * 0.75}" fill="#fff"/><ellipse cx="${mx}" cy="${yy + hh2 * 1.25}" rx="${ww2 * 0.55}" ry="${hh2 * 0.5}" fill="#e2545c"/></g><path d="${d}" fill="none" stroke="${INK2}" stroke-width="${lw}" stroke-linejoin="round"/>`;
  } else if (expr === 'angry' && !mp) {   // shouting: corners pulled down, top + bottom teeth, tongue
    const top = my - r * 0.06, cyc = top + r * 0.07, bot = my + r * (0.1 + 0.2 * mo), mid = id('mo');
    const bw = mw * 0.72, d = `M${mx - mw} ${cyc} Q${mx} ${top - r * 0.07} ${mx + mw} ${cyc} L${mx + bw} ${bot} Q${mx} ${bot - r * 0.06} ${mx - bw} ${bot} Z`;
    s += `<defs><clipPath id="${mid}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="#3a0c12"/><g clip-path="url(#${mid})">`;
    s += `<path d="M${mx - mw} ${cyc + r * 0.03} Q${mx} ${top + r * 0.02} ${mx + mw} ${cyc + r * 0.03} L${mx + mw} ${top - r * 0.1} L${mx - mw} ${top - r * 0.1} Z" fill="#fff"/>`;
    for (let i = 1; i < 6; i++) s += L(mx - mw + i * mw / 3, top - r * 0.08, mx - mw + i * mw / 3, top + r * 0.04, '#bdb3aa', lw * 0.35);
    s += `<path d="M${mx - bw - 4} ${bot + 2} Q${mx} ${bot - r * 0.06} ${mx + bw + 4} ${bot + 2} L${mx + bw} ${bot - r * 0.07} Q${mx} ${bot - r * 0.13} ${mx - bw} ${bot - r * 0.07} Z" fill="#fff"/>`; for (let i = 1; i < 5; i++) s += L(mx - bw + i * bw / 2.5, bot - r * 0.12, mx - bw + i * bw / 2.5, bot, "#bdb3aa", lw * 0.35);
    s += `<ellipse cx="${mx + look * mw * 0.12}" cy="${bot - r * 0.1}" rx="${mw * 0.4}" ry="${r * 0.045}" fill="#e2545c"/></g><path d="${d}" fill="none" stroke="${INK2}" stroke-width="${lw}" stroke-linejoin="round"/>`;
  }
  if (!talking && expr === 'normal') s += `<path d="M${mx - mw * 0.55} ${my + r * 0.04} Q${mx} ${my + r * 0.13} ${mx + mw * 0.55} ${my + r * 0.02}" fill="none" stroke="${INK2}" stroke-width="${lw}" stroke-linecap="round"/>`;
  if (!talking && (expr === 'sad' || expr === 'determined' || expr === 'sleepy')) s += `<path d="M${mx - mw * 0.5} ${my + r * (expr === 'sad' ? 0.12 : 0.07)} Q${mx} ${my + (expr === 'sad' ? 0 : r * 0.07)} ${mx + mw * 0.5} ${my + r * (expr === 'sad' ? 0.12 : 0.07)}" fill="none" stroke="${INK2}" stroke-width="${lw}" stroke-linecap="round"/>`;
  if (!talking && expr === 'surprised') s += `<ellipse cx="${mx}" cy="${my + r * 0.07}" rx="${mw * 0.32}" ry="${r * 0.11}" fill="#3a0c12" stroke="${INK2}" stroke-width="${lw}"/>`;
  if (!talking && expr === 'grit') {    // clenched teeth, corners pulled down
    const d = `M${mx - mw} ${my + r * 0.05} Q${mx} ${my - r * 0.08} ${mx + mw} ${my + r * 0.05} Q${mx + mw * 0.85} ${my + r * 0.16} ${mx} ${my + r * 0.14} Q${mx - mw * 0.85} ${my + r * 0.16} ${mx - mw} ${my + r * 0.05} Z`;
    s += `<path d="${d}" fill="#fff" stroke="${INK2}" stroke-width="${lw}" stroke-linejoin="round"/>` + L(mx - mw * 0.92, my + r * 0.055, mx + mw * 0.92, my + r * 0.055, INK2, lw * 0.6);
    for (let i = 1; i < 6; i++) { const x = mx - mw + i * mw / 3; s += L(x, my - r * 0.02, x, my + r * 0.13, INK2, lw * 0.45); }
  }
  if (expr === 'happy' && !(talking && mp)) { const d = `M${mx - mw} ${my - r * 0.02} Q${mx} ${my + r * 0.02} ${mx + mw} ${my - r * 0.02} Q${mx + mw * 0.8} ${my + r * 0.26 * (0.5 + mo * 0.5)} ${mx} ${my + r * 0.26 * (0.5 + mo * 0.5)} Q${mx - mw * 0.8} ${my + r * 0.26 * (0.5 + mo * 0.5)} ${mx - mw} ${my - r * 0.02} Z`, mid = id('mh');
    s += `<defs><clipPath id="${mid}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="#3a0c12"/><g clip-path="url(#${mid})"><rect x="${mx - mw}" y="${my - r * 0.06}" width="${mw * 2}" height="${r * 0.09}" fill="#fff"/><ellipse cx="${mx}" cy="${my + r * 0.24 * (0.5 + mo * 0.5)}" rx="${mw * 0.5}" ry="${r * 0.07}" fill="#e2545c"/></g><path d="${d}" fill="none" stroke="${INK2}" stroke-width="${lw}" stroke-linejoin="round"/>`; }
  if (!talking && expr === 'smug') s += `<path d="M${mx - mw * 0.8} ${my + r * 0.02} Q${mx} ${my + r * 0.16} ${mx + mw} ${my - r * 0.06}" fill="none" stroke="${INK2}" stroke-width="${lw}" stroke-linecap="round"/>`;
  if (!talking && expr === 'scared') s += `<path d="M${mx - mw * 0.6} ${my + r * 0.1} q${mw * 0.2} ${-r * 0.06} ${mw * 0.4} 0 t${mw * 0.4} 0 t${mw * 0.4} 0" fill="none" stroke="${INK2}" stroke-width="${lw}" stroke-linecap="round"/>`;
  if (vein) { const vx = cx - look * r * 0.48, vy = cy - r * 0.62, k = r * 0.09 * (1 + vein * 0.25);
    s += `<g transform="translate(${vx} ${vy}) scale(${k / 10})" fill="none" stroke="#e8202c" stroke-width="3.2" stroke-linecap="round"><path d="M-9 -3 Q-4 -3 -3 -9 M3 -9 Q4 -3 9 -3 M9 3 Q4 3 3 9 M-3 9 Q-4 3 -9 3"/></g>`; }
  if (sweat) { const sx2 = cx + look * r * 0.62, sy2 = cy - r * 0.55 + sweat * r * 0.15; s += `<path d="M${sx2} ${sy2 - r * 0.1} Q${sx2 + r * 0.07} ${sy2 + r * 0.02} ${sx2} ${sy2 + r * 0.05} Q${sx2 - r * 0.07} ${sy2 + r * 0.02} ${sx2} ${sy2 - r * 0.1} Z" fill="#a8e2ff" stroke="#2f7fb8" stroke-width="${lw * 0.5}"/>`; }
  return s + `</g>`;
}

