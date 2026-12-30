// EP54 Italy worlds for the 2D engine. Layouts mirror the 3D sets (remotion3d/src/v4/Italy.tsx) so eb4's character
// placements and camera moves line up: Rome (Colosseum), Venice (canal + gondola + splash), Pisa (leaning tower, Galileo
// drop, extra lean), Tuscany (cypress road, vineyards, sunflowers, hay crash), Naples pizzeria street.
// world API (render2d): sky(cam), walls[], floor(cam, ctx), scenery[], dyn(cam, ctx) -> [{z, svg}], light, water.
import { ITALY_PLATES } from './plates_italy.js';
const INK = '#17100c';
const PL = (n) => `/out/cartoon2d/plates/${n}.png`;
export const ITALY_PLATE_URLS = Object.keys(ITALY_PLATES).map(PL);
const f1 = (v) => v.toFixed(1);
const sstep = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// far panorama anchored on the horizon (same rule as worlds.js skyPlate)
const skyP = (name, top, bottom, under) => (cam) => {
  const k = cam.fpx / 1158, base = cam.hz + 6, ox = cam.W / 2 - 2000 * k - cam.yaw * cam.fpx * 0.6, oy = base - 930 * k;
  return `<defs><linearGradient id="iskyfb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>` +
    `<rect width="${cam.W}" height="${cam.H}" fill="${top}"/><image href="${PL(name)}" x="${f1(ox)}" y="${f1(oy)}" width="${f1(4000 * k)}" height="${f1(1000 * k)}" preserveAspectRatio="none"/>` +
    `<rect x="-50" y="${f1(oy + 990 * k)}" width="${cam.W + 100}" height="${cam.H * 3}" fill="${under}"/>`;
};
// upright plate on a plane z = const (bottom at y0)
const wallP = (name, z, x0, w, h, y0 = 0) => { const p = ITALY_PLATES[name]; return { z, x0, w, h, y0, AW: p.w, AH: p.h, art: `<image href="${PL(name)}" width="${p.w}" height="${p.h}" preserveAspectRatio="none"/>` }; };
// camera-facing sprite, bottom centre at (x, y, z), s = scale of its natural size (art cm)
function spr(cam, name, x, y, z, s = 1, rot = 0, extra = '') {
  const p = ITALY_PLATES[name], q = cam.p([x, y, z]); if (q[2] < 1.8) return null;   // props right at the lens never block a close-up
  const fade = q[2] < 2.6 ? `opacity="${((q[2] - 1.8) / 0.8).toFixed(2)}"` : '';
  const k = q[3] / 100 * s, w = p.w * k, h = p.h * k; if (q[0] + w < -200 || q[0] - w > cam.W + 200 || h < 1.5) return null;
  return { z: q[2], svg: `<g ${fade} transform="translate(${f1(q[0])} ${f1(q[1])}) rotate(${(rot * 57.2958).toFixed(2)})">${extra}<image href="${PL(name)}" x="${f1(-w / 2)}" y="${f1(-h)}" width="${f1(w)}" height="${f1(h)}" preserveAspectRatio="none"/></g>` };
}
const quad = (cam, pts, fill, lw = 3, extra = '') => cam.quad(pts, fill, lw).replace('/>', ` ${extra}/>`);
const depth = (cam, X) => cam.p(X)[2];
// ground grid of paving lines (projected), clipped to a box
function paving(cam, x0, x1, z0, z1, step, y = 0.004, op = 0.22, col = INK) {
  let s = '';
  const line = (a, b) => { const A = cam.p(a), B = cam.p(b); if (A[2] < 0.4 && B[2] < 0.4) return ''; return `<line x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(B[0])}" y2="${f1(B[1])}" stroke="${col}" stroke-width="${Math.max(0.6, Math.min(3, 30 / Math.max(1, (A[2] + B[2]) / 2))).toFixed(2)}" opacity="${op}"/>`; };
  const zN = Math.min(z1, cam.P[2] - 0.8);
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) s += line([x, y, zN], [x, y, z0]);
  for (let z = Math.ceil(z0 / step) * step; z <= zN; z += step) s += line([x0, y, z], [x1, y, z]);
  return s;
}
// scattered tufts / pebbles (fixed pseudo-random field)
function specks(cam, x0, x1, z0, z1, n, col, seed, tuft = false) {
  let s = '';
  for (let i = 0; i < n; i++) { const x = x0 + hash(seed + i) * (x1 - x0), z = z0 + hash(seed + i * 3.1) * (z1 - z0); const q = cam.p([x, 0, z]); if (q[2] < 0.6 || q[0] < -20 || q[0] > cam.W + 20) continue;
    const k = Math.min(1.4, q[3] / 100);
    s += tuft ? `<path d="M${f1(q[0] - 6 * k)} ${f1(q[1])} l${f1(2 * k)} ${f1(-14 * k)} l${f1(3 * k)} ${f1(12 * k)} l${f1(3 * k)} ${f1(-16 * k)} l${f1(2 * k)} ${f1(16 * k)}" fill="none" stroke="${col}" stroke-width="${f1(Math.max(0.8, 2.2 * k))}" stroke-linecap="round"/>`
      : `<ellipse cx="${f1(q[0])}" cy="${f1(q[1])}" rx="${f1(Math.max(0.8, 5 * k))}" ry="${f1(Math.max(0.5, 2.2 * k))}" fill="${col}"/>`; }
  return s;
}
// particle burst (ballistic), deterministic per index
function burst(cam, t, at, X, col, n, spd, size, life = 1.4, seed = 1) {
  const k = t - at; if (k < 0 || k > life) return ''; let s = '';
  for (let i = 0; i < n; i++) { const a = hash(seed + i) * Math.PI * 2, up = 0.5 + hash(seed + i * 7) * 1.0, v = spd * (0.4 + hash(seed + i * 3) * 0.8);
    const x = X[0] + Math.cos(a) * v * k * 0.6, z = X[2] + Math.sin(a) * v * k * 0.6, y = Math.max(X[1] - 0.05, X[1] + up * v * k - 4.9 * k * k);
    const q = cam.p([x, y, z]); if (q[2] < 0.4) continue; const r = Math.max(1.2, size * q[3] * (1 - k / life * 0.6));
    s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(r)}" fill="${col}" stroke="${INK}" stroke-width="${f1(Math.max(0.6, r * 0.25))}" opacity="${(1 - k / life).toFixed(2)}"/>`; }
  return s;
}
// box building: street face at x = xf (facing +x for 'L', -x for 'R'), z0..z1, height h; windows, shutters, cornice, door, base band
function building(cam, side, xf, z0, z1, h, col, opt = {}) {
  const d = 6, xb = side === 'L' ? xf - d : xf + d, y0 = opt.y0 || 0, P = cam.P; let s = '';
  const faceVis = side === 'L' ? P[0] > xf : P[0] < xf;
  const endVis = P[2] > z1;
  if (endVis) s += quad(cam, [[xf, y0, z1], [xb, y0, z1], [xb, h, z1], [xf, h, z1]], shade(col, -0.18), 3);
  if (faceVis) {
    s += quad(cam, [[xf, y0, z0], [xf, y0, z1], [xf, h, z1], [xf, h, z0]], col, 3.5);
    if (opt.band) s += quad(cam, [[xf, y0, z0], [xf, y0, z1], [xf, y0 + 0.7, z1], [xf, y0 + 0.7, z0]], opt.band, 0, 'opacity="0.55"');
    const fl = opt.floors || 3, nc = opt.cols || 4, fh = (h - y0 - 0.6) / fl, cw = (z1 - z0) / nc;
    for (let r = 0; r < fl; r++) for (let c = 0; c < nc; c++) {
      if (opt.shopFloor0 && r === 0) continue;
      const zc = z0 + (c + 0.5) * cw, yb = y0 + 0.9 + r * fh, ww = Math.min(0.55, cw * 0.18), wh = Math.min(1.3, fh * 0.55);
      const off = side === 'L' ? 0.01 : -0.01;
      s += quad(cam, [[xf + off, yb, zc - ww], [xf + off, yb, zc + ww], [xf + off, yb + wh, zc + ww], [xf + off, yb + wh, zc - ww]], r === 0 && opt.doorRow ? '#3a2a1c' : '#2e2a2a', 2);
      s += quad(cam, [[xf + off, yb, zc - ww * 1.75], [xf + off, yb, zc - ww * 1.05], [xf + off, yb + wh, zc - ww * 1.05], [xf + off, yb + wh, zc - ww * 1.75]], opt.shutter || '#3f7a4a', 1.5);
      s += quad(cam, [[xf + off, yb, zc + ww * 1.05], [xf + off, yb, zc + ww * 1.75], [xf + off, yb + wh, zc + ww * 1.75], [xf + off, yb + wh, zc + ww * 1.05]], opt.shutter || '#3f7a4a', 1.5);
      s += quad(cam, [[xf + off * 2, yb - 0.08, zc - ww * 1.2], [xf + off * 2, yb - 0.08, zc + ww * 1.2], [xf + off * 2, yb, zc + ww * 1.2], [xf + off * 2, yb, zc - ww * 1.2]], '#efe4cc', 1);
    }
    if (opt.shopFloor0) { const zc = (z0 + z1) / 2;
      s += quad(cam, [[xf, y0, zc - 2.6], [xf, y0, zc + 2.6], [xf, y0 + 2.4, zc + 2.6], [xf, y0 + 2.4, zc - 2.6]], '#4a3020', 3);
      s += quad(cam, [[xf, y0 + 0.2, zc - 2.3], [xf, y0 + 0.2, zc - 0.3], [xf, y0 + 2.1, zc - 0.3], [xf, y0 + 2.1, zc - 2.3]], '#ffcf7a', 2, 'opacity="0.85"');
      s += quad(cam, [[xf, y0 + 0.2, zc + 0.3], [xf, y0 + 0.2, zc + 2.3], [xf, y0 + 2.1, zc + 2.3], [xf, y0 + 2.1, zc + 0.3]], '#ffb45a', 2, 'opacity="0.85"'); }
    s += quad(cam, [[xf + (side === 'L' ? 0.25 : -0.25), h - 0.3, z0 - 0.1], [xf + (side === 'L' ? 0.25 : -0.25), h - 0.3, z1 + 0.1], [xf, h, z1 + 0.1], [xf, h, z0 - 0.1]], shade(col, -0.3), 2.5);   // cornice
  }
  // roof (terracotta), seen from above only
  if (P[1] > h) s += quad(cam, [[xf, h, z0], [xf, h, z1], [xb, h, z1], [xb, h, z0]], '#b8553a', 3);
  // street buildings stand behind everything on the street (balls, lamps, boats are always on the camera side of a facade)
  return { z: 1000 + depth(cam, [xf, h * 0.4, Math.min(z1, P[2] - 1)]), svg: s };
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = (c) => Math.round(Math.max(0, Math.min(255, k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }
// gondola hull drawn in perspective: lofted rim + keel, prow ferro, shine
function gondola(cam, X, rot = 0, roll = 0) {
  const L = 4.2, B = 0.55, rim = [], keel = []; const ca = Math.cos(rot), sa = Math.sin(rot);
  const W = (lx, ly, lz) => { const yy = ly + lx * Math.sin(roll), xx = lx * Math.cos(roll); return [X[0] + xx * ca + lz * sa, X[1] + yy, X[2] - xx * sa + lz * ca]; };
  for (let i = 0; i <= 16; i++) { const u = -1 + i / 8, z = u * L, w = B * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.15 * u), lift = 0.25 * u * u * u * u; rim.push([w, 0.18 + lift, z]); keel.push([w * 0.5, -0.2 + lift * 0.6, z]); }
  const R = rim.map(p => W(...p)), Lft = rim.map(p => W(-p[0], p[1], p[2])), K = keel.map(p => W(...p)), KL = keel.map(p => W(-p[0], p[1], p[2]));
  const right = cam.P[0] > X[0];
  const side = right ? [...R, ...K.slice().reverse()] : [...Lft, ...KL.slice().reverse()];
  let s = quad(cam, [...R, ...Lft.slice().reverse()], '#2a1a14', 3);                          // deck / inside
  s += quad(cam, R.slice(5, 12).concat(Lft.slice(5, 12).reverse()), '#8a1f24', 2);             // red cushion seats
  s += quad(cam, side, '#141418', 3.5);
  const sh = (right ? R : Lft).slice(3, 14), shK = (right ? K : KL).slice(3, 14);
  s += quad(cam, sh.concat(shK.map(p => [p[0], p[1] + 0.25, p[2]]).reverse()), '#4a4a58', 0, 'opacity="0.45"');
  const fe = W(0, 0.5, L * 1.02), fe2 = W(0, 1.05, L * 0.98), A = cam.p(fe), Bq = cam.p(fe2);   // ferro
  s += `<line x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(Bq[0])}" y2="${f1(Bq[1])}" stroke="#d8d8d0" stroke-width="${f1(Math.max(2, 0.12 * A[3]))}" stroke-linecap="round"/>`;
  for (let i = 0; i < 4; i++) { const p = cam.p(W(0, 0.62 + i * 0.1, L * 1.02)); s += `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(p[0] + 0.14 * p[3])}" y2="${f1(p[1])}" stroke="#d8d8d0" stroke-width="${f1(Math.max(1.5, 0.05 * p[3]))}"/>`; }
  return { z: depth(cam, X), svg: s };
}
// projected flat ellipse at height y (for tower ledges, ripples)
function ell(cam, cx, y, cz, rx, rz, fill, lw = 3, extra = '') { const pts = []; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; pts.push([cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz]); } return quad(cam, pts, fill, lw, extra); }
const ballBody = (cam, X, r, col, hl = '#ffffff') => { const q = cam.p(X); if (q[2] < 0.4) return ''; const R = r * q[3];
  return `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(R)}" fill="${col}" stroke="${INK}" stroke-width="${f1(Math.max(1.5, R * 0.1))}"/><circle cx="${f1(q[0] - R * 0.35)}" cy="${f1(q[1] - R * 0.35)}" r="${f1(R * 0.3)}" fill="${hl}" opacity="0.55"/>`; };

// ---------------------------------------------------------------- ROME
const rome = {
  sky: skyP('sky_italy', '#3f8fe0', '#fbecd2', '#86a07f'), light: { rim: '#ffd98a', dir: -1 },
  walls: [wallP('rome_town', -60, 0, 140, 35), wallP('colosseum', -15.5, 0, 42, 17)],
  floor(cam) {
    let s = cam.ground('#d2b98d') + quad(cam, [[-3, 0.003, 8], [3, 0.003, 8], [3, 0.003, -15.4], [-3, 0.003, -15.4]], '#e6d3ad', 0);
    s += paving(cam, -26, 26, -15.4, 10, 1.4, 0.004, 0.16) + paving(cam, -3, 3, -15.4, 8, 0.7, 0.005, 0.12);
    s += specks(cam, -22, 22, -15, 8, 140, '#a88f66', 11);
    return s;
  },
  scenery: [],
  dyn(cam, c) {
    const it = [], add = (x) => x && it.push(x);
    add(spr(cam, 'sp_arch', 17, 0, -14, 2.0)); add(spr(cam, 'sp_fountain', -9, 0, -6, 0.95));
    for (const [x, z, s, n] of [[-15, -10, 1.5, 'sp_cypress'], [-17.5, -12, 1.25, 'sp_cypress2'], [14, -24, 1.5, 'sp_cypress'], [-24, -20, 1.3, 'sp_cypress2']]) add(spr(cam, n, x, 0, z, s * 0.75));
    for (const [x, z, s] of [[-22, -8, 1.3], [27, -22, 1.4], [-28, -28, 1.2]]) add(spr(cam, 'sp_pine', x, 0, z, s * 1.0));
    for (const [x, z] of [[-4.5, -2], [4.5, -2], [-4.5, -10], [4.5, -10]]) add(spr(cam, 'sp_lamp', x, 0, z, 1.0));
    for (const [x, z, n] of [[-7.2, -1.5, 'sp_pot_r'], [7.6, -1.5, 'sp_pot_p'], [-3.6, -6, 'sp_pot_o'], [3.6, -6, 'sp_pot_r']]) add(spr(cam, n, x, 0, z, 0.9));
    for (const [x, z] of [[-6.5, -3], [7.5, -4.5], [6.2, -3.2], [9.5, -8]]) add(spr(cam, 'sp_drum', x, 0, z, 1.0));
    // fountain jets (animated drops)
    let w = ''; for (let i = 0; i < 12; i++) { const k = ((c.t * 1.6 + i / 12) % 1), a = i / 12 * Math.PI * 2; const q = cam.p([-9 + Math.cos(a) * (0.9 + k * 0.6), 2.3 + k * 0.4 - k * k * 1.6, -6 + Math.sin(a) * (0.9 + k * 0.6)]); if (q[2] > 0.5) w += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(Math.max(1, 0.07 * q[3]))}" fill="#d8f0ff" stroke="#3f8fb8" stroke-width="1"/>`; }
    it.push({ z: depth(cam, [-9, 1, -6]) - 0.5, svg: w });
    // pigeons hopping on the square
    let pg = ''; for (let i = 0; i < 6; i++) { const x = -7 + hash(i) * 14, z = -1 - hash(i + 9) * 6, hop = Math.max(0, Math.sin(c.t * 5 + i * 2)) * 0.08; const q = cam.p([x, hop, z]); if (q[2] < 0.6) continue; const k = q[3] / 100;
      pg += `<g transform="translate(${f1(q[0])} ${f1(q[1])}) scale(${k.toFixed(3)})"><ellipse cx="0" cy="-12" rx="14" ry="9" fill="#9aa0ad" stroke="${INK}" stroke-width="3"/><circle cx="${i % 2 ? 11 : -11}" cy="-20" r="6" fill="#7d8494" stroke="${INK}" stroke-width="3"/><path d="M-4 -4 v4 M4 -4 v4" stroke="#d9773a" stroke-width="3"/></g>`; }
    it.push({ z: depth(cam, [0, 0, -3]), svg: pg });
    return it;
  },
};
// ---------------------------------------------------------------- VENICE (canal along -z; water x -7..4 at y -0.6; walkway x 4..11)
const WY = -0.6;
const venice = {
  sky: skyP('sky_italy', '#4a95e2', '#fbe6c8', '#7d9a86'), light: { rim: '#ffcf80', dir: 1 },
  walls: [wallP('venice_town', -95, -1, 90, 22, WY), wallP('venice_bridge', -28, -1.5, 15, 4.9, WY)],
  water: { y: WY, x0: -7.5, x1: 4.0 },
  floor(cam, c) {
    const t = c.t; let s = cam.ground('#bfb29a');
    s += quad(cam, [[-7.5, WY, 14], [4, WY, 14], [4, WY, -120], [-7.5, WY, -120]], '#2f6e70', 0);
    // ripples + sparkles drifting down the canal
    for (let i = 0; i < 70; i++) { const z = 12 - ((i * 1.9 + t * 0.9) % 130), x = -7 + hash(i) * 10.6, l = 0.6 + hash(i + 3) * 1.4; const A = cam.p([x, WY, z]), B = cam.p([x + l, WY, z]); if (A[2] < 0.5) continue;
      s += `<path d="M${f1(A[0])} ${f1(A[1])} Q${f1((A[0] + B[0]) / 2)} ${f1(A[1] - 2)} ${f1(B[0])} ${f1(B[1])}" stroke="${i % 3 ? '#7fc2bd' : '#e8fbf6'}" stroke-width="${f1(Math.max(1, Math.min(4, 40 / A[2])))}" fill="none" stroke-linecap="round" opacity="0.75"/>`; }
    // walkway (fondamenta) top + its canal-side face
    s += quad(cam, [[4, 0, 14], [11, 0, 14], [11, 0, -120], [4, 0, -120]], '#cbbd9f', 0) + paving(cam, 4, 10.5, -60, 14, 0.9, 0.003, 0.18);
    if (cam.P[0] < 4) s += quad(cam, [[4, WY, 14], [4, 0, 14], [4, 0, -120], [4, WY, -120]], '#9c8f75', 2);
    s += quad(cam, [[4, 0.002, 14], [4.25, 0.002, 14], [4.25, 0.002, -120], [4, 0.002, -120]], '#efe6d0', 0);
    return s;
  },
  scenery: [],
  dyn(cam, c) {
    const it = [], add = (x) => x && it.push(x), o = c.o, ts = c.ts, t = c.t;
    const cols = ['#d9744a', '#e7b96a', '#c9534a', '#e8d2a4', '#d98f5c', '#b86a8a', '#e3a35a', '#cfb48c'];
    for (let i = 0; i < 9; i++) { const zc = 8 - i * 8.2; add(building(cam, 'R', 10.5, zc - 3.8, zc + 3.8, 9 + ((i * 5) % 4) * 1.6, cols[i % 8], { floors: 3 + (i % 2), cols: 4, shutter: i % 3 ? '#3f7a4a' : '#6a4a2a' })); }
    for (let i = 0; i < 9; i++) { const zc = 6 - i * 8.2; add(building(cam, 'L', -7.5, zc - 3.8, zc + 3.8, 10 + ((i * 3) % 4) * 1.5 + WY, cols[(i + 3) % 8], { floors: 3 + ((i + 1) % 2), cols: 4, y0: WY, band: '#4f6f5a', shutter: i % 2 ? '#3f7a4a' : '#2f5a8a' })); }
    for (const [x, z, n] of [[-6.4, -2, 'sp_pole_b'], [-6.4, -4, 'sp_pole_b'], [-6.4, -18, 'sp_pole_r'], [-6.4, -20, 'sp_pole_r'], [3.4, -12, 'sp_pole_g'], [3.4, -26, 'sp_pole_b']]) add(spr(cam, n, x, WY, z, 1));
    for (const z of [-6, -16, -26]) add(spr(cam, 'sp_lamp', 5.0, 0, z, 1));
    for (const [z, n] of [[2.2, 'sp_pot_r'], [-3.5, 'sp_pot_p'], [-9, 'sp_pot_o'], [-14.5, 'sp_pot_r']]) add(spr(cam, n, 9.4, 0, z, 0.9));
    add(gondola(cam, [-0.5, WY + 0.05, 10 - ((t * 2.2) % 60)], 0, Math.sin(t * 1.3) * 0.02));
    add(gondola(cam, [-5.2, WY + 0.05, -9], 0.04, 0)); add(gondola(cam, [-5.3, WY + 0.05, -14], -0.03, 0));
    if (o.boat) { const rk = ts > (o.rockAt ?? 999) ? Math.sin((ts - o.rockAt) * 7) * 0.32 * Math.exp(-(ts - o.rockAt) * 0.6) : 0;
      add(gondola(cam, [2.5, WY + 0.05, o.sz ?? 0], 0, rk)); }
    if (o.splashAt != null && ts > o.splashAt && ts < o.splashAt + 2.6) {
      const k = ts - o.splashAt, sx = o.sx ?? 2.2, sz = o.sz ?? 0;
      const ring = ell(cam, sx, WY + 0.01, sz, 0.4 + k * 2.2, (0.4 + k * 2.2) * 0.9, 'none', 0, `stroke="#f4fbfa" stroke-width="${f1(Math.max(2, 6 - k * 2))}" opacity="${Math.max(0, 0.85 - k * 0.32).toFixed(2)}"`);
      it.push({ z: depth(cam, [sx, WY, sz]) + 0.6, svg: ring });
      it.push({ z: depth(cam, [sx, WY, sz]) - 0.8, svg: burst(cam, ts, o.splashAt, [sx, WY + 0.05, sz], '#e8f4f2', 55, 3.2, 0.11, 1.6, 5) }); }
    return it;
  },
};
// ---------------------------------------------------------------- PISA (tower base [-3,0,-20], leaning toward +x)
const pisa = {
  sky: skyP('sky_italy', '#3f8fe0', '#f4ecd8', '#86a07f'), light: { rim: '#ffe08a', dir: -1 },
  walls: [wallP('pisa_cathedral', -40, 21, 34, 20)],
  floor(cam) {
    let s = cam.ground('#6fae55');
    for (let i = 0; i < 8; i++) s += quad(cam, [[-60, 0.002, 6 - i * 7], [60, 0.002, 6 - i * 7], [60, 0.002, 2.5 - i * 7], [-60, 0.002, 2.5 - i * 7]], '#7fbd60', 0, 'opacity="0.6"');   // mowing stripes
    s += quad(cam, [[-30, 0.004, 0.5], [30, 0.004, 0.5], [30, 0.004, -4.5], [-30, 0.004, -4.5]], '#ece4d2', 2) + quad(cam, [[-5, 0.005, -3], [-1, 0.005, -3], [-1, 0.005, -21], [-5, 0.005, -21]], '#ece4d2', 2);
    s += paving(cam, -30, 30, -4.5, 0.5, 1.0, 0.006, 0.15) + paving(cam, -5, -1, -21, -3, 1.0, 0.006, 0.15);
    s += quad(cam, [[-80, 0, -46], [80, 0, -46], [80, 0.8, -46], [-80, 0.8, -46]], '#d8c39a', 3);   // low boundary wall
    s += specks(cam, -25, 25, -40, 6, 220, '#3f7f3a', 21, true);
    return s;
  },
  scenery: [],
  dyn(cam, c) {
    const it = [], add = (x) => x && it.push(x), o = c.o, ts = c.ts, t = c.t;
    for (const [x, z, n] of [[-30, -42, 'sp_cypress'], [-22, -42, 'sp_cypress2'], [30, -42, 'sp_cypress'], [38, -42, 'sp_cypress2']]) add(spr(cam, n, x, 0, z, 1.25));
    add(spr(cam, 'sp_pine', -24, 0, -20, 1.4)); add(spr(cam, 'sp_pine', -34, 0, -30, 1.3));
    for (const [x, z] of [[-8, -1], [6, -1], [14, -1]]) add(spr(cam, 'sp_lamp', x, 0, z, 1));
    // tower: base + 6 arcaded storeys + bell chamber + cap, every piece placed along the leaning axis
    const leanAt = o.leanAt ?? 999, backAt = o.backAt ?? 999;
    const lean = 0.035 * (sstep((ts - leanAt) / 1.4) - sstep((ts - backAt) / 1.6)) * (1 + 0.15 * Math.sin(t * 6) * (ts > leanAt && ts < backAt + 1.6 ? 1 : 0));
    const a = 0.075 + lean, ax = (h) => [-3 + Math.sin(a) * h, Math.cos(a) * h, -20];
    let tw = '';
    const piece = (name, h, s = 1) => { const X = ax(h), q = cam.p(X); if (q[2] < 0.5) return; const P = ITALY_PLATES[name], k = q[3] / 100 * s, w = P.w * k, hh = P.h * k;
      tw += `<g transform="translate(${f1(q[0])} ${f1(q[1])}) rotate(${(a * 57.2958).toFixed(2)})"><image href="${PL(name)}" x="${f1(-w / 2)}" y="${f1(-hh)}" width="${f1(w)}" height="${f1(hh)}" preserveAspectRatio="none"/></g>`; };
    piece('sp_tbase', 0); for (let i = 0; i < 6; i++) piece('sp_tband', 4.4 + i * 2.6);
    const top = ax(20.1); tw += ell(cam, top[0], top[1] + 0.12, -20, 2.62, 2.62, '#efe8d8', 3) + ell(cam, top[0], top[1] + 0.13, -20, 2.2, 2.2, '#d9d0bc', 1.5);   // walkable top ledge
    piece('sp_tbell', 20.1); piece('sp_tcap', 22.3);
    it.push({ z: depth(cam, [-3, 10, -20]) + (cam.P[1] > 15 ? 4 : 0), svg: tw });
    // Galileo's drop: heavy + light balls fall together from 19.6 m
    if (o.dropAt != null && ts > o.dropAt - 0.01) { const dx = o.dropX || [-0.3, -2.7], dz = o.dropZ ?? -16.6;
      const fall = (r) => { const k = ts - o.dropAt; return k < 0 ? 19.6 : Math.max(r, 19.6 - 4.9 * k * k); }, tl = o.dropAt + Math.sqrt((19.6 - 0.4) / 4.9);
      it.push({ z: depth(cam, [dx[0], fall(0.55), dz]), svg: ballBody(cam, [dx[0], fall(0.55), dz], 0.55, '#5b5f66') + burst(cam, ts, tl, [dx[0], 0.05, dz], '#cdbf9e', 26, 2.2, 0.12, 1.0, 31) });
      it.push({ z: depth(cam, [dx[1], fall(0.22), dz]), svg: ballBody(cam, [dx[1], fall(0.22), dz], 0.22, '#b5763a') + burst(cam, ts, tl, [dx[1], 0.05, dz], '#cdbf9e', 16, 1.6, 0.08, 0.9, 37) }); }
    return it;
  },
};
// ---------------------------------------------------------------- TUSCANY (cypress road toward the farmhouse at z -60)
const tuscany = {
  sky: skyP('sky_tuscany', '#3f8fe0', '#fbe6c4', '#8aa65a'), light: { rim: '#ffd27a', dir: 1 },
  walls: [wallP('tuscany_farm', -62, 0, 36, 16.8, -2)],
  floor(cam) {
    let s = cam.ground('#8fb05a');
    for (let i = 0; i < 12; i++) s += quad(cam, [[12, 0.002, -20 - i * 3], [40, 0.002, -20 - i * 3], [40, 0.002, -21.5 - i * 3], [12, 0.002, -21.5 - i * 3]], i % 2 ? '#d9b55a' : '#c9a24a', 0, 'opacity="0.7"');   // wheat strips
    s += quad(cam, [[-2.1, 0.004, 10], [2.1, 0.004, 10], [2.1, 0.004, -56], [-2.1, 0.004, -56]], '#d8c49c', 2);
    s += quad(cam, [[-1.3, 0.005, 10], [-0.9, 0.005, 10], [-0.9, 0.005, -56], [-1.3, 0.005, -56]], '#b8a27a', 0) + quad(cam, [[0.9, 0.005, 10], [1.3, 0.005, 10], [1.3, 0.005, -56], [0.9, 0.005, -56]], '#b8a27a', 0);
    s += specks(cam, -2, 2, -50, 9, 90, '#a88f66', 41);
    s += specks(cam, -12, 12, -40, 9, 260, '#4f7a34', 43, true);
    return s;
  },
  scenery: [],
  dyn(cam, c) {
    const it = [], add = (x) => x && it.push(x), o = c.o, ts = c.ts, t = c.t;
    for (let i = 0; i < 9; i++) for (const x of [-3.2, 3.2]) add(spr(cam, (i + (x > 0)) % 2 ? 'sp_cypress' : 'sp_cypress2', x, 0, -6 - i * 5.6, (1.35 - i * 0.02) * 0.85));
    // vineyard rows (projected hedges) on the left
    for (let r = 0; r < 10; r++) { const x = -14 - r * 1.6, z0 = -42, z1 = -6; let v = '';
      if (cam.P[0] > x + 0.25) v += quad(cam, [[x + 0.25, 0, z1], [x + 0.25, 0.9, z1], [x + 0.25, 0.9, z0], [x + 0.25, 0, z0]], '#3f6a2c', 2);
      v += quad(cam, [[x - 0.25, 0.9, z1], [x + 0.25, 0.9, z1], [x + 0.25, 0.9, z0], [x - 0.25, 0.9, z0]], '#5d8a3a', 2);
      if (cam.P[2] > z1) v += quad(cam, [[x - 0.25, 0, z1], [x + 0.25, 0, z1], [x + 0.25, 0.9, z1], [x - 0.25, 0.9, z1]], '#4f7a34', 2);
      for (let k = 0; k < 12; k++) { const q = cam.p([x + 0.27, 0.55, -8 - k * 3]); if (q[2] > 0.6) v += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(Math.max(1, 0.09 * q[3]))}" fill="#6a2a6a" stroke="${INK}" stroke-width="1"/>`; }
      it.push({ z: depth(cam, [x, 0.5, Math.min(z1, cam.P[2] - 1)]), svg: v }); }
    for (let i = 0; i < 70; i++) { const x = 9 + (i % 10) * 1.0 + (Math.floor(i / 10) % 2) * 0.5, z = -6 - Math.floor(i / 10) * 1.2; add(spr(cam, 'sp_sunflower', x, 0, z, 0.95, Math.sin(t * 1.5 + i) * 0.04)); }
    const crash = o.crashAt ?? 999;
    for (const [x, z, k] of [[7, -18, 0], [9.5, -20, 1], [-8, -14, 2]]) { const hit = k === 0 && ts > crash, sq = hit ? 1 - 0.25 * Math.exp(-(ts - crash) * 3) * Math.abs(Math.cos((ts - crash) * 14)) : 1;
      add(spr(cam, 'sp_hay', x, 0, z, 1.0 * (hit ? 1.08 : 1), 0, '')); }
    if (ts > crash) it.push({ z: depth(cam, [7, 0.6, -18]) - 1, svg: burst(cam, ts, crash, [7, 0.6, -18], '#e2c062', 70, 3.6, 0.1, 1.8, 51) });
    for (const [x, z, s] of [[-6, -4, 1.2], [7, -30, 1.1], [-9, -34, 1.0]]) add(spr(cam, 'sp_olive', x, 0, z, s));
    let bd = ''; for (let i = 0; i < 3; i++) { const q = cam.p([[-10, -7, 12][i] + Math.sin(t * 0.5 + i) * 2, [14, 15, 13][i] + Math.sin(t * 2 + i) * 0.3, [-40, -44, -50][i]]); if (q[2] < 1) continue; const k = q[3] / 100, fl = Math.sin(t * 8 + i) * 18;
      bd += `<path d="M${f1(q[0] - 40 * k)} ${f1(q[1] - fl * k)} Q${f1(q[0] - 15 * k)} ${f1(q[1] - 14 * k)} ${f1(q[0])} ${f1(q[1])} Q${f1(q[0] + 15 * k)} ${f1(q[1] - 14 * k)} ${f1(q[0] + 40 * k)} ${f1(q[1] - fl * k)}" stroke="#2a2a2a" stroke-width="${f1(Math.max(1.5, 6 * k))}" fill="none" stroke-linecap="round"/>`; }
    it.push({ z: 500, svg: bd });
    return it;
  },
};
// ---------------------------------------------------------------- NAPLES pizzeria street (street along -z, x -8..8)
const pizzeria = {
  sky: skyP('sky_italy', '#4a95e2', '#fde2b8', '#cfc4ad'), light: { rim: '#ffc870', dir: 1 },
  walls: [wallP('naples_town', -70, 0, 60, 15)],
  floor(cam) {
    let s = cam.ground('#b9a98c') + paving(cam, -4.8, 4.8, -70, 12, 0.55, 0.003, 0.2);
    for (const x0 of [-8, 4.8]) { s += quad(cam, [[x0, 0.16, 12], [x0 + 3.2, 0.16, 12], [x0 + 3.2, 0.16, -70], [x0, 0.16, -70]], '#d6ccb6', 0) + paving(cam, x0, x0 + 3.2, -70, 12, 1.0, 0.165, 0.16);
      const xe = x0 < 0 ? x0 + 3.2 : x0; s += quad(cam, [[xe, 0, 12], [xe, 0.16, 12], [xe, 0.16, -70], [xe, 0, -70]], '#a99c82', 2); }
    s += specks(cam, -4.5, 4.5, -40, 10, 120, '#8f826a', 61);
    return s;
  },
  scenery: [],
  dyn(cam, c) {
    const it = [], add = (x) => x && it.push(x), t = c.t;
    const cols = ['#e2a45e', '#d9744a', '#efd3a0', '#c9634a', '#e7c27a', '#d4a07a'];
    add(building(cam, 'L', -7.5, -3, 5, 8.6, '#e8c690', { floors: 3, cols: 4, shutter: '#2f6a3a', shopFloor0: true }));
    for (let i = 0; i < 5; i++) { const zc = -7.4 - i * 8; add(building(cam, 'L', -7.5, zc - 4, zc + 4, 8 + (i % 3) * 1.6, cols[i % 6], { floors: 3 + (i % 2), cols: 4 })); }
    for (let i = 0; i < 6; i++) { const zc = 3 - i * 8; add(building(cam, 'R', 7.5, zc - 4, zc + 4, 8.6 + (i % 2) * 2, cols[(i + 2) % 6], { floors: 3 + ((i + 1) % 2), cols: 4, shopFloor0: i === 2 })); }
    // tricolour awning over the pizzeria
    let aw = ''; const n = 12; for (let i = 0; i < n; i++) { const z0 = -2.7 + i * 7.4 / n, z1 = z0 + 7.4 / n; aw += quad(cam, [[-7.5, 3.4, z0], [-7.5, 3.4, z1], [-6.2, 2.9, z1], [-6.2, 2.9, z0]], ['#2f8a4a', '#f6f2e8', '#c93a34'][i % 3], 1.5); }
    aw += quad(cam, [[-6.2, 2.9, -2.7], [-6.2, 2.9, 4.7], [-6.2, 2.62, 4.7], [-6.2, 2.62, -2.7]], '#c93a34', 2);
    // blade sign "PIZZERIA" sticking out from the wall
    const sq = cam.p([-7.0, 4.4, 4.9]); if (sq[2] > 0.5) { const k = sq[3] / 100;
      aw += `<g transform="translate(${f1(sq[0])} ${f1(sq[1])}) scale(${k.toFixed(3)})"><path d="M-40 -30 H-6" stroke="#2b2d31" stroke-width="8"/><rect x="-6" y="-80" width="190" height="96" rx="12" fill="#f6f2e8" stroke="${INK}" stroke-width="8"/><rect x="-6" y="-80" width="63" height="14" fill="#2f8a4a"/><rect x="121" y="-80" width="63" height="14" fill="#c93a34"/><text x="89" y="-14" font-family="Arial Black, Arial" font-size="36" text-anchor="middle" fill="#c93a34" stroke="${INK}" stroke-width="2">PIZZERIA</text></g>`; }
    it.push({ z: depth(cam, [-6.8, 3, Math.min(4.7, cam.P[2] - 1)]) - 0.3, svg: aw });
    add(spr(cam, 'sp_table_p', -5.6, 0.16, -1.2, 1)); add(spr(cam, 'sp_table_p', -5.6, 0.16, 3.4, 1)); add(spr(cam, 'sp_table', -5.6, 0.16, -5.8, 1));
    add(spr(cam, 'sp_scooter', 6.0, 0.16, -3.5, 1));
    for (const [x, z, nm] of [[-7.2, 5.4, 'sp_pot_r'], [-7.2, -3.4, 'sp_pot_p'], [7.2, 1.0, 'sp_pot_o'], [7.2, -8, 'sp_pot_r']]) add(spr(cam, nm, x, 0.16, z, 0.9));
    for (const [x, z] of [[6.0, -12], [-6.0, -14]]) add(spr(cam, 'sp_lamp', x, 0.16, z, 1));
    // string lights across the street (catenaries with twinkling bulbs)
    for (const [y0, z] of [[6.6, 0], [6.4, -8], [6.2, -16]]) { let sl = '', prev = null;
      for (let i = 0; i <= 20; i++) { const u = i / 20, x = -7.4 + u * 14.8, y = y0 - Math.sin(Math.PI * u) * 0.9, q = cam.p([x, y, z]); if (q[2] < 0.5) { prev = null; continue; }
        if (prev) sl += `<line x1="${f1(prev[0])}" y1="${f1(prev[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="#222" stroke-width="${f1(Math.max(1, 0.03 * q[3]))}"/>`;
        if (i % 2) { const tw = 0.7 + 0.3 * Math.sin(t * 4 + i * 1.7 + z); sl += `<circle cx="${f1(q[0])}" cy="${f1(q[1] + 0.08 * q[3])}" r="${f1(Math.max(1.5, 0.08 * q[3]))}" fill="${['#ffe7a0', '#ffd27a', '#fff3c8'][i % 3]}" stroke="${INK}" stroke-width="1" opacity="${tw.toFixed(2)}"/>`; }
        prev = q; }
      it.push({ z: depth(cam, [0, y0, z]), svg: sl }); }
    return it;
  },
};
export const ITALY_WORLDS = { rome, venice, pisa, tuscany, pizzeria };
