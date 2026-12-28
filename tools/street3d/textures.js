// Procedural PBR textures drawn with code at load time: colour (sRGB), normal (from a height field) and roughness,
// 1024 px, mipmaps + anisotropy 16. Every generator returns { map, normalMap, roughnessMap }.
import * as THREE from 'three';
const S = 1024;

// ---------- noise helpers (tileable value noise + fbm)
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function makeNoise(seed, period) {
  const R = rng(seed), g = new Float32Array(period * period); for (let i = 0; i < g.length; i++) g[i] = R();
  const at = (x, y) => g[((y % period + period) % period) * period + ((x % period + period) % period)];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
}
function fbm(seed, base, oct) {   // tileable over S px: frequency base cells per tile
  const ns = []; for (let o = 0; o < oct; o++) ns.push(makeNoise(seed + o * 31, base << o));
  return (x, y) => { let v = 0, a = 0.5, t = 0; for (let o = 0; o < oct; o++) { const f = (base << o) / S; v += a * ns[o](x * f, y * f); t += a; a *= 0.5; } return v / t; };
}
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ---------- canvas -> textures
function tex(data, srgb, rep = 1) {
  const c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d'); const im = x.createImageData(S, S); im.data.set(data); x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.repeat.set(rep, rep); return t;
}
// build {map, normalMap, roughnessMap} from per-pixel callback returning [r,g,b, height, rough]
function bake(fn, strength = 2.0) {
  const col = new Uint8ClampedArray(S * S * 4), H = new Float32Array(S * S), rgh = new Uint8ClampedArray(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const [r, g, b, h, ro] = fn(x, y), i = y * S + x;
    col[i * 4] = r; col[i * 4 + 1] = g; col[i * 4 + 2] = b; col[i * 4 + 3] = 255; H[i] = h;
    const q = clamp(ro) * 255; rgh[i * 4] = q; rgh[i * 4 + 1] = q; rgh[i * 4 + 2] = q; rgh[i * 4 + 3] = 255;
  }
  const nor = new Uint8ClampedArray(S * S * 4), hh = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (hh(x + 1, y - 1) + 2 * hh(x + 1, y) + hh(x + 1, y + 1) - hh(x - 1, y - 1) - 2 * hh(x - 1, y) - hh(x - 1, y + 1)) * strength;
    const dy = (hh(x - 1, y + 1) + 2 * hh(x, y + 1) + hh(x + 1, y + 1) - hh(x - 1, y - 1) - 2 * hh(x, y - 1) - hh(x + 1, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    nor[i] = (-dx / l * 0.5 + 0.5) * 255; nor[i + 1] = (dy / l * 0.5 + 0.5) * 255; nor[i + 2] = (1 / l * 0.5 + 0.5) * 255; nor[i + 3] = 255;
  }
  return { map: tex(col, true), normalMap: tex(nor, false), roughnessMap: tex(rgh, false) };
}
// random-walk crack mask (tileable wrap)
function cracks(seed, n, len, w = 1) {
  const m = new Float32Array(S * S), R = rng(seed);
  for (let c = 0; c < n; c++) {
    let x = R() * S, y = R() * S, a = R() * Math.PI * 2; const L = len * (0.5 + R());
    for (let i = 0; i < L; i++) {
      a += (R() - 0.5) * 0.7; x += Math.cos(a); y += Math.sin(a);
      for (let oy = -w; oy <= w; oy++) for (let ox = -w; ox <= w; ox++) { const xx = ((Math.round(x) + ox) % S + S) % S, yy = ((Math.round(y) + oy) % S + S) % S; m[yy * S + xx] = Math.max(m[yy * S + xx], 1 - (Math.abs(ox) + Math.abs(oy)) / (w * 2 + 1)); }
      if (R() < 0.004) { const bx = x, by = y, ba = a + (R() < 0.5 ? 1 : -1) * 0.9; let x2 = bx, y2 = by, a2 = ba; for (let j = 0; j < L * 0.3; j++) { a2 += (R() - 0.5) * 0.7; x2 += Math.cos(a2); y2 += Math.sin(a2); const xx = ((Math.round(x2)) % S + S) % S, yy = ((Math.round(y2)) % S + S) % S; m[yy * S + xx] = 1; } }
    }
  }
  return (x, y) => m[y * S + x];
}

// ---------- generators (texel sizes: brick tile = 2 m, plaster 3 m, stone 3 m, asphalt road tile 10 x 10 m, snow 2 m, wood 1 m)
export function brick() {
  const n = fbm(11, 8, 5), sp = fbm(12, 64, 2), R = rng(5); const rows = 32, bh = S / rows, bw = S / 8;
  const tint = []; for (let i = 0; i < 400; i++) tint.push([0.75 + R() * 0.35, 0.8 + R() * 0.25, R()]);
  return bake((x, y) => {
    const row = Math.floor(y / bh), off = (row % 2) * bw / 2, col = Math.floor(((x + off) % S) / bw), lx = ((x + off) % S) % bw, ly = y % bh;
    const mortar = 3, edge = Math.min(lx, bw - lx, ly, bh - ly); const t = tint[(row * 8 + col) % 400];
    if (edge < mortar) { const m = 160 + n(x, y) * 40; return [m, m * 0.96, m * 0.9, 0.05 + n(x, y) * 0.05, 0.95]; }
    const bev = clamp((edge - mortar) / 3), v = (0.85 + n(x, y) * 0.3) * (0.92 + sp(x, y) * 0.16);
    const r = 150 * t[0] * v, g = 70 * t[1] * v, b = 52 * t[1] * v; const soot = t[2] < 0.15 ? 0.7 : 1;
    return [r * soot, g * soot, b * soot, 0.6 + 0.4 * bev + sp(x, y) * 0.08, 0.78 + sp(x, y) * 0.15];
  }, 2.5);
}
export function plaster() {   // light base (tinted per building), darkened blotches, drip streaks, cracks
  const n = fbm(21, 4, 6), d = fbm(22, 6, 4), cr = cracks(23, 22, 260), st = fbm(24, 32, 3);
  return bake((x, y) => {
    const dirt = clamp((d(x, y) - 0.45) * 2.2) * 0.35 + clamp(st(x * 0.15, y * 2) - 0.55) * 0.3;
    const c = cr(x, y), v = (0.9 + n(x, y) * 0.16) * (1 - dirt) * (1 - c * 0.55);
    return [236 * v, 230 * v, 218 * v, n(x, y) * 0.5 - c * 0.6, 0.88 + dirt * 0.1];
  }, 3.0);
}
export function stone() {    // big rusticated blocks for the ground floor
  const n = fbm(31, 8, 6), R = rng(9); const rows = 6, bh = S / rows, bw = S / 3; const tn = []; for (let i = 0; i < 64; i++) tn.push(0.85 + R() * 0.25);
  return bake((x, y) => {
    const row = Math.floor(y / bh), off = (row % 2) * bw / 2, col = Math.floor(((x + off) % S) / bw), lx = ((x + off) % S) % bw, ly = y % bh;
    const edge = Math.min(lx, bw - lx, ly, bh - ly), j = 7; const t = tn[(row * 3 + col) % 64];
    if (edge < j) return [96, 92, 86, 0, 0.95];
    const bev = clamp((edge - j) / 14), v = t * (0.85 + n(x, y) * 0.3);
    return [176 * v, 168 * v, 152 * v, 0.4 + 0.6 * bev + n(x, y) * 0.25, 0.85];
  }, 3.0);
}
export function asphalt() {  // u (x) = across the 10 m road, v (y) = along it; ruts, slush at curbs and between wheels, worn markings
  const g = fbm(41, 128, 2), n = fbm(42, 8, 5), cr = cracks(43, 14, 420), sl = fbm(44, 16, 4);
  return bake((x, y) => {
    const u = x / S;
    const wheel = [0.24, 0.36, 0.64, 0.76].reduce((a, c) => Math.max(a, 1 - clamp(Math.abs(u - c) / 0.05)), 0);   // ruts
    const between = [0.3, 0.7].reduce((a, c) => Math.max(a, 1 - clamp(Math.abs(u - c) / 0.04)), 0) * clamp((sl(x, y) - 0.4) * 3);
    const curb = clamp((Math.max(0.12 - u, u - 0.88)) / 0.1) + clamp((Math.min(u, 1 - u) < 0.16 ? (sl(x, y) - 0.45) * 3 : 0));
    const slush = clamp(curb + between * 0.9); const c = cr(x, y);
    const mark = (Math.abs(u - 0.5) < 0.008 && (y % 256) < 150) ? clamp((n(x * 3, y) - 0.45) * 3) * 0.55 : 0;
    let v = (0.36 + g(x, y) * 0.22 + n(x, y) * 0.08) * (1 - c * 0.5) * (1 - wheel * 0.25);
    let r = 255 * v, gg = 255 * v * 1.01, b = 255 * v * 1.05;
    r = r + (235 - r) * mark; gg = gg + (232 - gg) * mark; b = b + (220 - b) * mark;
    const sv = 190 + sl(x, y) * 50; r = r + (sv * 0.95 - r) * slush; gg = gg + (sv * 0.97 - gg) * slush; b = b + (sv - b) * slush;
    const h = g(x, y) * 0.3 - c * 0.8 - wheel * 0.5 + slush * (0.6 + sl(x, y) * 0.8);
    const ro = 0.92 - wheel * 0.45 - between * 0.2 + slush * 0.0 - c * 0.1;   // ruts wet and glossy
    return [r, gg, b, h, ro];
  }, 2.2);
}
export function snow() {
  const n = fbm(51, 16, 6), f = fbm(52, 128, 2);
  return bake((x, y) => { const v = 0.93 + n(x, y) * 0.07; return [242 * v, 246 * v, 252 * v, n(x, y) * 0.8 + f(x, y) * 0.35, 0.78 + f(x, y) * 0.15]; }, 3.5);
}
export function wood() {
  const n = fbm(61, 4, 5), f = fbm(62, 64, 2);
  return bake((x, y) => {
    const w = Math.sin((x / S) * 60 + n(x, y) * 14) * 0.5 + 0.5, ring = Math.pow(w, 3); const v = 0.75 + ring * 0.25 + f(x, y) * 0.1;
    return [150 * v, 98 * v, 58 * v, ring * 0.6 + f(x, y) * 0.2, 0.62 + ring * 0.15];
  }, 1.8);
}
