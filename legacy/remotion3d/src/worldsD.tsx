// v3 adventure worlds D (owner 2026-12-07: maximum detail, atmosphere, aura, light, fog, particles; never empty or washed out).
// Same drawing language as worldsC / worlds2d: canvas-painted shapes, warm brown ink, painted light from the scene's key light,
// rim light, soft gradients, depth haze. Everything is deterministic from t (Remotion renders frames out of order).
// themes:
//  ship   - quarterdeck of an old wooden sailing ship on a stormy sea at dusk (treasure hunt). No weapons on board.
//           The cast stands on the raised quarterdeck; forward (-z) the main deck, masts, sails and rigging; beyond the rails a
//           rolling painted sea (vertex-shaded swells, whitecaps), storm clouds with a sunset break, lightning, rain and spray.
//           The sea + sky group rocks a few degrees so it feels like sailing.
//  island - treasure island beach at golden sunset: turquoise shallows with moving foam lines, wet sand with footprints, an X of
//           stones, palms, jungle edge with mist, a volcanic island on the horizon, the sun with glitter on the water, gulls, fireflies.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Glow, Motes } from "./inst";
import { INK, tex, blurred, vgrad, inked, mixc } from "./illus";

type G = CanvasRenderingContext2D; type V3 = [number, number, number];
const TAU = Math.PI * 2;
export const THEME_D: Record<string, string> = { pano_ship: "ship", pano_island: "island" };

// ------------------------------------------------------------------ shared painting helpers
// mulberry32: the shared LCG repeats after 233280 draws and lines dots up in rows on big textures
const rng = (seed: number) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sstep = (a: number, b: number, x: number) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const C2 = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const rgba = (h: string, a: number) => { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const glowR = (g: G, x: number, y: number, r: number, h: string, a = 1) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(h, a)); gr.addColorStop(0.35, rgba(h, a * 0.5)); gr.addColorStop(1, rgba(h, 0));
  g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
const ell = (g: G, x: number, y: number, rx: number, ry: number, rot = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); };
const poly = (g: G, pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const lin = (g: G, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
const ridge = (W: number, seed: number, base: number, amp: number, n = 7) => {
  const r = rng(seed); const ks = Array.from({ length: n }, (_, i) => [i + 1 + Math.floor(r() * 3) * (i + 1), r() * TAU, (r() * 0.8 + 0.2) / (i + 1)]);
  return (x: number) => base - amp * ks.reduce((s, [k, ph, a]) => s + a * Math.sin((TAU * k * x) / W + ph), 0);
};
// horizontally wrapping layer: draw once, blur with wrapped padding, so ring textures have no seam
const blurWrap = (g: G, W: number, H: number, px: number, draw: (q: G) => void) => {
  const src = C2(W, H); draw(src.getContext("2d")!);
  const pad = Math.ceil(px * 3) + 4, pc = C2(W + 2 * pad, H), p = pc.getContext("2d")!;
  p.drawImage(src, pad, 0); p.drawImage(src, pad - W, 0); p.drawImage(src, pad + W, 0);
  g.save(); g.filter = px > 0 ? `blur(${px}px)` : "none"; g.drawImage(pc, -pad, 0); g.restore();
};
const wrapX = (W: number, x: number, span: number, fn: (x: number) => void) => { fn(x); if (x - span < 0) fn(x + W); if (x + span > W) fn(x - W); };
// fully tileable (both axes) texture: the painter is called 9 times with the same seed
const tile2 = (W: number, H: number, bl: number, draw: (q: G) => void) => {
  const t = tex(W, H, (g) => {
    const pad = Math.ceil(bl * 3) + 4, c = C2(W + 2 * pad, H + 2 * pad), q = c.getContext("2d")!;
    for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { q.save(); q.translate(pad + ox, pad + oy); draw(q); q.restore(); }
    g.save(); g.filter = bl > 0 ? `blur(${bl}px)` : "none"; g.drawImage(c, -pad, -pad); g.restore();
  }, true);
  t.wrapT = THREE.RepeatWrapping; return t;
};
const TM = <T,>(_n: string, f: () => T): T => f();
const lcol = (h: string) => new THREE.Color(h);   // linear working-space colour for vertex colours

// ------------------------------------------------------------------ shared 3D pieces
const Card: React.FC<{ map: THREE.Texture; pos: V3; h: number; w?: number; yaw0?: number; face?: number }> = ({ map, pos, h, w, yaw0 = 0, face }) => {
  const { camera } = useThree(); const c = camera.position, cs = Math.cos(-yaw0), sn = Math.sin(-yaw0);
  const lx = c.x * cs + c.z * sn, lz = -c.x * sn + c.z * cs;
  const ry = face ?? Math.atan2(lx - pos[0], lz - pos[2]);
  return <mesh position={[pos[0], pos[1] + h / 2, pos[2]]} rotation={[0, ry, 0]}><planeGeometry args={[w ?? h / 2, h]} />
    <meshBasicMaterial map={map} transparent alphaTest={0.03} fog={false} toneMapped={false} side={THREE.DoubleSide} /></mesh>;
};
const Ring: React.FC<{ map: THREE.Texture; R: number; y0: number; H: number; rep?: number; ro?: number }> = ({ map, R, y0, H, rep = 1, ro = 0 }) => {
  const m = useMemo(() => { const t = map.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(-rep, 1); t.needsUpdate = true; return t; }, [map, rep]);
  return <mesh position={[0, y0 + H / 2, 0]} renderOrder={ro}><cylinderGeometry args={[R, R, H, 200, 1, true]} />
    <meshBasicMaterial map={m} side={THREE.BackSide} transparent alphaTest={0.004} fog={false} toneMapped={false} /></mesh>;
};
let _fog: THREE.Texture | null = null;
const fogTex = () => _fog ?? (_fog = tex(1024, 256, (g) => blurWrap(g, 1024, 256, 12, (q) => { const r = rng(3); for (let i = 0; i < 40; i++) { const x = r() * 1024, y = 128 + (r() - 0.5) * 80, rx = 80 + r() * 140, ry = 30 + r() * 30;
  wrapX(1024, x, rx, (xx) => { q.fillStyle = "rgba(255,255,255,0.35)"; ell(q, xx, y, rx, ry); q.fill(); }); } }), true));
const FogBand: React.FC<{ R: number; y: number; h: number; c: string; o: number; t: number; sp: number; normal?: boolean }> = ({ R, y, h, c, o, t, sp, normal }) => {
  const m = useMemo(() => { const x = fogTex().clone(); x.wrapS = THREE.RepeatWrapping; x.repeat.set(3, 1); x.needsUpdate = true; return x; }, []);
  m.offset.x = t * sp;
  return <mesh position={[0, y + h / 2, 0]} renderOrder={2}><cylinderGeometry args={[R, R, h, 96, 1, true]} /><meshBasicMaterial map={m} color={c} transparent opacity={o} side={THREE.BackSide} depthWrite={false} fog={false}
    blending={normal ? THREE.NormalBlending : THREE.AdditiveBlending} /></mesh>;
};
let _pool: THREE.Texture | null = null;
const poolTex = () => _pool ?? (_pool = tex(128, 128, (g) => glowR(g, 64, 64, 64, "#ffffff", 1)));
// warm light pool painted on the floor by a lantern (additive, flickers)
const Pool: React.FC<{ p: V3; s: number; c: string; o: number }> = ({ p, s, c, o }) => (
  <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}><planeGeometry args={[s, s]} />
    <meshBasicMaterial map={poolTex()} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh>);
// polar grid for water: dense near the cast, coarse at the horizon
const polarGrid = (r0: number, r1: number, rings: number, segs: number, uvs: number) => {
  const n = (rings + 1) * (segs + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), base = new Float32Array(n * 3);
  let k = 0;
  for (let i = 0; i <= rings; i++) { const r = r0 * Math.pow(r1 / r0, i / rings);
    for (let j = 0; j <= segs; j++, k++) { const a = (j / segs) * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r;
      pos[3 * k] = x; pos[3 * k + 2] = z; uv[2 * k] = x / uvs; uv[2 * k + 1] = z / uvs; base[3 * k] = x; base[3 * k + 1] = z; base[3 * k + 2] = r; } }
  const idx: number[] = [];
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + segs + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  return { geo, base, n };
};
// vertical wall following a polyline (rails, hull sides)
const stripGeo = (pts: [number, number][], y0: number, y1: number, tile: number) => {
  const n = pts.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4); let L = 0;
  pts.forEach(([x, z], i) => { if (i) L += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    pos.set([x, y0, z, x, y1, z], i * 6); uv.set([L / tile, 0, L / tile, 1], i * 4); });
  const idx: number[] = []; for (let i = 0; i < n - 1; i++) { const a = 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); return geo;
};
const quadGeo = (bl: V3, br: V3, tr: V3, tl: V3) => { const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([...bl, ...br, ...tr, ...tl]), 3)); geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]); return geo; };
const ropeGeo = (a: V3, b: V3, sag: number, r = 0.028) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), M = A.clone().lerp(B, 0.5); M.y -= sag;
  return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, M, B), 20, r, 5, false); };
const sparkTex = () => tex(64, 64, (g) => { glowR(g, 32, 32, 30, "#ffffff", 0.9); g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(32, 2); g.lineTo(32, 62); g.moveTo(2, 32); g.lineTo(62, 32); g.stroke(); glowR(g, 32, 32, 8, "#ffffff", 1); });

// ================================================================== SHIP  (stormy sea at dusk)
const SEA_Y = -5.2;                                    // sea level below the quarterdeck
const SHIP_SUN = new THREE.Vector3(-0.5, 0.07, -0.86).normalize();     // sunset break ahead-left
const BEAM = 8.2;
const mdHalf = (z: number) => (z >= -24 ? BEAM : BEAM * Math.sqrt(Math.max(0, 1 - Math.pow((z + 24) / 16, 2))));
const shipHaze = (theta: number) => { const w = Math.pow(Math.max(0, Math.cos(theta - THREE.MathUtils.degToRad(210))), 5); return mixc("#22303f", "#a8573e", w); };

const sSky = () => tex(16, 1024, (g) => { g.fillStyle = vgrad(g, 0, 1024, [[0, "#05080f"], [0.25, "#0b1220"], [0.38, "#162034"], [0.45, "#2a2c40"], [0.48, "#4a3440"], [0.497, "#7a4434"], [0.5, "#8a4a34"], [0.52, "#141a24"], [1, "#0a0e16"]]); g.fillRect(0, 0, 16, 1024); });
const sHaze = () => tex(2048, 256, (g) => { for (let x = 0; x < 2048; x++) { const th = (1 - x / 2048) * TAU, c = shipHaze(th);
  g.fillStyle = vgrad(g, 0, 256, [[0, rgba(c, 0)], [0.42, rgba(c, 0)], [0.72, rgba(c, 0.85)], [0.8, rgba(c, 1)], [1, rgba(c, 1)]]); g.fillRect(x, 0, 1, 256); } }, true);
// storm clouds ring (R 150, y -3..92). Painted in vertical-pixel units (setTransform keeps puffs round on the cylinder)
const sClouds = () => tex(6144, 1024, (g) => blurWrap(g, 6144, 1024, 1.4, (q) => {
  const s = 0.605, Lw = 6144 / s, r = rng(303), xs = 0.417 * Lw; q.setTransform(s, 0, 0, 1, 0, 0);
  const warm = (x: number) => { let d = Math.abs(x - xs); d = Math.min(d, Lw - d); return Math.exp(-Math.pow(d / (0.12 * Lw), 2)); };
  // heavy overcast deck at the top
  q.fillStyle = vgrad(q, 0, 780, [[0, "#0a0f19"], [0.65, "#121a28"], [1, "rgba(18,26,40,0)"]]) as any; q.fillRect(0, 0, Lw, 780);
  for (let i = 0; i < 360; i++) { const x = r() * Lw, y = 40 + r() * 650, rx = 120 + r() * 280, ry = 34 + r() * 70, k = r(), w0 = warm(x);
    const body = mixc(mixc("#121927", "#1f2839", k), "#3a2830", w0 * 0.45), under = rgba(mixc("#2a3348", "#d0683c", w0), (0.18 + 0.55 * w0) * Math.min(1, y / 600));
    const top = rgba(mixc("#2c3850", "#5a4a5a", w0), 0.14);
    wrapX(Lw, x, rx, (xx) => { ell(q, xx, y - ry * 0.25, rx * 0.8, ry * 0.6); q.fillStyle = top; q.fill(); ell(q, xx, y, rx, ry); q.fillStyle = body; q.fill();
      ell(q, xx + rx * 0.05, y + ry * 0.62, rx * 0.82, ry * 0.32); q.fillStyle = under; q.fill(); }); }
  // mammatus-like bulges on the deck base, glowing near the sun break
  for (let i = 0; i < 220; i++) { const x = r() * Lw, y = 650 + r() * 120, rr2 = 40 + r() * 70, w0 = warm(x);
    const c1 = mixc("#1a2232", "#4a2c2c", w0), c2 = rgba(mixc("#3a4660", "#ff9a58", w0), 0.25 + 0.6 * w0);
    wrapX(Lw, x, rr2, (xx) => { ell(q, xx, y, rr2, rr2 * 0.7); q.fillStyle = c1; q.fill(); ell(q, xx, y + rr2 * 0.35, rr2 * 0.75, rr2 * 0.3); q.fillStyle = c2; q.fill(); }); }
  // broken middle banks (gap around the sun) with rain curtains under the dark ones
  for (let i = 0; i < 90; i++) { const x = r() * Lw, w0 = warm(x); if (w0 > 0.5 && r() < 0.85) continue;
    const yb = 800 + r() * 150, wd = 260 + r() * 520, ht = 80 + r() * 160, nP = 10 + Math.floor(r() * 10);
    const puffs = Array.from({ length: nP }, () => [x + (r() - 0.5) * wd, yb - r() * ht * 0.8, 50 + r() * 90]);
    const body = mixc("#141b29", "#2a2230", w0), rim = rgba(mixc("#46526a", "#ffa060", w0), 0.45 + 0.5 * w0), rain = r() < 0.5 && w0 < 0.3;
    wrapX(Lw, x, wd, (xx) => { const dx = xx - x;
      if (rain) { q.fillStyle = vgrad(q, yb - 20, 1000, [[0, "rgba(40,52,70,0.55)"], [1, "rgba(40,52,70,0)"]]) as any; q.fillRect(xx - wd * 0.35, yb - 20, wd * 0.7, 1000 - yb);
        q.strokeStyle = "rgba(90,110,130,0.18)"; q.lineWidth = 2; for (let k = 0; k < 26; k++) { const lx = xx - wd * 0.35 + (k / 26) * wd * 0.7; q.beginPath(); q.moveTo(lx, yb); q.lineTo(lx - 30, 990); q.stroke(); } }
      puffs.forEach(([px, py, pr]) => { ell(q, px + dx, py + 6, pr, pr * 0.72); q.fillStyle = rim; q.fill(); });
      puffs.forEach(([px, py, pr]) => { ell(q, px + dx + (xx > xs ? 6 : -6) * 0, py + 14, pr * 0.96, pr * 0.66); q.fillStyle = body; q.fill(); }); }); }
  // glowing edges right around the break
  for (let i = 0; i < 26; i++) { const x = xs + (r() - 0.5) * 0.2 * Lw, y = 820 + r() * 120, w = 140 + r() * 300, th = 10 + r() * 14;
    wrapX(Lw, x, w, (xx) => { ell(q, xx, y, w, th); q.fillStyle = "rgba(255,170,100,0.55)"; q.fill(); ell(q, xx, y + th * 0.6, w * 0.95, th * 0.8); q.fillStyle = "rgba(60,30,36,0.9)"; q.fill(); }); }
  // low scud racing along the horizon
  for (let i = 0; i < 70; i++) { const x = r() * Lw, y = 930 + r() * 50, w = 200 + r() * 500, th = 8 + r() * 16, w0 = warm(x);
    const c = mixc("#0d121c", "#3a2224", w0 * 0.6), rim = rgba("#ff9a5a", 0.65 * w0);
    wrapX(Lw, x, w, (xx) => { ell(q, xx, y - 3, w, th); q.fillStyle = rim; q.fill(); ell(q, xx, y, w, th); q.fillStyle = c; q.fill(); }); }
}), true);
const boltTex = (seed: number) => tex(256, 1024, (g) => { const r = rng(seed); const main: number[][] = []; let x = 128, y = 0;
  while (y < 1024) { main.push([x, y]); y += 24 + r() * 46; x = Math.max(40, Math.min(216, x + (r() - 0.5) * 80)); } main.push([x, 1024]);
  const br: number[][][] = []; for (let k = 0; k < 4; k++) { const s = main[2 + Math.floor(r() * (main.length - 5))]; const b = [s]; let bx = s[0], by = s[1]; for (let j = 0; j < 5; j++) { bx += (r() - 0.5) * 60 + (k % 2 ? 18 : -18); by += 30 + r() * 40; b.push([bx, by]); } br.push(b); }
  const path = (p: number[][]) => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); };
  [[16, "rgba(140,170,255,0.35)", 10], [7, "rgba(190,210,255,0.8)", 3], [2.5, "#ffffff", 0]].forEach(([w, c, b]) => {
    g.filter = b ? `blur(${b}px)` : "none"; g.strokeStyle = c as string; g.lineJoin = "round"; g.lineWidth = w as number; path(main); g.stroke(); g.lineWidth = (w as number) * 0.55; br.forEach((p) => { path(p); g.stroke(); }); });
  g.filter = "none"; });
const seaDet = () => tile2(1024, 1024, 1.2, (q) => { const r = rng(404); q.fillStyle = "#dfe7ea"; q.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) { q.fillStyle = r() < 0.5 ? "rgba(60,90,110,0.10)" : "rgba(255,255,255,0.12)"; ell(q, r() * 1024, r() * 1024, 60 + r() * 120, 20 + r() * 40); q.fill(); }
  for (let i = 0; i < 380; i++) { const x = r() * 1024, y = r() * 1024, w = 30 + r() * 70; q.strokeStyle = r() < 0.75 ? "rgba(30,60,80,0.38)" : "rgba(255,255,255,0.35)"; q.lineWidth = 2 + r() * 3;
    q.beginPath(); q.moveTo(x - w, y); q.quadraticCurveTo(x, y - 10 - r() * 12, x + w, y); q.stroke(); } });
const seaFoam = () => tile2(1024, 1024, 1.0, (q) => { const r = rng(405); q.fillStyle = "#000"; q.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 90; i++) { const x = r() * 1024, y = r() * 1024, w = 50 + r() * 140;
    q.strokeStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; q.lineWidth = 3 + r() * 6; q.beginPath(); q.moveTo(x - w, y + 8); q.quadraticCurveTo(x, y - 18, x + w, y + 6); q.stroke();
    for (let k = 0; k < 14; k++) { q.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; ell(q, x + (r() - 0.5) * w * 1.6, y + 6 + r() * 30, 2 + r() * 7, 1.5 + r() * 4); q.fill(); } }
  for (let i = 0; i < 900; i++) { q.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.3})`; q.fillRect(r() * 1024, r() * 1024, 2 + r() * 3, 1 + r() * 2); } });

// ------------------------------------------------------------------ ship wood: planks, rails, hull, mast
const planks = (g: G, W: number, H: number, P: number, r: () => number, pw: number, cols: string[]) => {
  const w = pw * P, n = Math.ceil(W / w);
  const nail = (nx: number, ny: number) => { g.beginPath(); g.arc(nx, ny, Math.max(1.4, P / 60), 0, TAU); g.fillStyle = "#170f0b"; g.fill();
    g.beginPath(); g.arc(nx - P / 200, ny - P / 200, Math.max(0.7, P / 160), 0, TAU); g.fillStyle = "rgba(210,200,180,0.5)"; g.fill(); };
  for (let i = 0; i < n; i++) { const x0 = i * w; let y = -r() * 4 * P;
    while (y < H) { const L = (2.4 + r() * 3.6) * P, c = cols[Math.floor(r() * cols.length)];
      g.fillStyle = lin(g, x0, 0, x0 + w, 0, [[0, mixc(c, "#000", 0.3)], [0.22, c], [0.65, mixc(c, "#ffcf9a", 0.1)], [1, mixc(c, "#000", 0.35)]]); g.fillRect(x0, y, w, L);
      for (let k = 0; k < 6; k++) { const gx = x0 + w * (0.12 + 0.76 * r()); g.strokeStyle = r() < 0.6 ? "rgba(22,12,6,0.32)" : "rgba(255,214,170,0.09)"; g.lineWidth = Math.max(1, P / 100);
        g.beginPath(); g.moveTo(gx, y); for (let s = 1; s <= 10; s++) g.lineTo(gx + Math.sin(s * 1.1 + k * 2 + i) * w * 0.07, y + (L * s) / 10); g.stroke(); }
      if (r() < 0.3) { const ky = y + r() * L, kx = x0 + w * (0.3 + r() * 0.4); for (let k = 3; k >= 1; k--) { ell(g, kx, ky, w * 0.08 * k, w * 0.2 * k); g.strokeStyle = "rgba(22,12,6,0.35)"; g.lineWidth = 1; g.stroke(); }
        ell(g, kx, ky, w * 0.07, w * 0.12); g.fillStyle = "rgba(28,14,6,0.75)"; g.fill(); }
      for (let k = 0; k < 20; k++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,220,180,0.06)"; g.fillRect(x0 + r() * w, y + r() * L, 1 + r() * 2, 2 + r() * 8); }
      g.fillStyle = "#150c07"; g.fillRect(x0, y - P / 90, w, Math.max(2, P / 45));
      nail(x0 + w * 0.3, y + P * 0.07); nail(x0 + w * 0.7, y + P * 0.07); nail(x0 + w * 0.3, y + L - P * 0.07); nail(x0 + w * 0.7, y + L - P * 0.07);
      y += L; }
    g.fillStyle = "#120a06"; g.fillRect(x0 - P / 80, 0, P / 40, H); g.fillStyle = "rgba(255,196,140,0.10)"; g.fillRect(x0 + P / 40, 0, Math.max(1, P / 90), H); }
  // treenails over the deck beams (rows across every 0.6 m)
  for (let by = 0.3 * P; by < H; by += 0.6 * P) for (let i = 0; i < n; i++) { const nx = i * w + w * 0.5; g.beginPath(); g.arc(nx, by, Math.max(1.6, P / 48), 0, TAU); g.fillStyle = "rgba(30,18,10,0.75)"; g.fill(); }
};
const coil = (g: G, cx: number, cy: number, R: number, P: number) => {
  g.fillStyle = "rgba(10,5,2,0.55)"; ell(g, cx + R * 0.15, cy + R * 0.2, R * 1.1, R * 1.05); g.fill();
  for (let k = 7; k >= 0; k--) { const rr2 = R * (0.25 + 0.1 * k); g.lineWidth = P * 0.07; g.strokeStyle = INK; ell(g, cx, cy, rr2, rr2 * 0.96); g.stroke();
    g.lineWidth = P * 0.045; g.strokeStyle = k % 2 ? "#a07a4c" : "#8e6a40"; g.stroke();
    g.strokeStyle = "rgba(40,24,10,0.55)"; g.lineWidth = Math.max(1, P / 80); for (let a = 0; a < TAU; a += 0.22) { const x = cx + Math.cos(a) * rr2, y = cy + Math.sin(a) * rr2 * 0.96; g.beginPath(); g.moveTo(x - P * 0.015, y - P * 0.02); g.lineTo(x + P * 0.015, y + P * 0.02); g.stroke(); }
    g.strokeStyle = "rgba(255,210,150,0.35)"; g.lineWidth = Math.max(1, P / 70); g.beginPath(); g.ellipse(cx, cy, rr2, rr2 * 0.96, 0, 3.6, 5.0); g.stroke(); }
  g.lineWidth = P * 0.07; g.strokeStyle = INK; g.beginPath(); g.moveTo(cx + R * 0.95, cy); g.bezierCurveTo(cx + R * 1.5, cy + R * 0.2, cx + R * 1.3, cy + R * 0.9, cx + R * 2, cy + R * 1.1); g.stroke();
  g.lineWidth = P * 0.045; g.strokeStyle = "#a07a4c"; g.stroke();
};
const grating = (g: G, x: number, y: number, w: number, h: number, P: number) => {
  g.fillStyle = "rgba(8,4,2,0.6)"; g.fillRect(x - P * 0.15, y - P * 0.1, w + P * 0.35, h + P * 0.35);
  g.beginPath(); g.rect(x, y, w, h); inked(g, lin(g, x, y, x + w, y + h, [[0, "#7a5434"], [1, "#4a3020"]]), Math.max(2, P / 40));
  const ix = x + P * 0.14, iy = y + P * 0.14, iw = w - P * 0.28, ih = h - P * 0.28;
  g.fillStyle = "#0c0604"; g.fillRect(ix, iy, iw, ih); glowR(g, ix + iw / 2, iy + ih / 2, Math.max(iw, ih) * 0.6, "#ff9a40", 0.35);
  const cs = P * 0.12; g.fillStyle = "#5e4028";
  for (let gx = ix; gx < ix + iw; gx += cs) g.fillRect(gx, iy, cs * 0.35, ih); for (let gy = iy; gy < iy + ih; gy += cs) g.fillRect(ix, gy, iw, cs * 0.35);
  g.strokeStyle = INK; g.lineWidth = Math.max(2, P / 50); g.strokeRect(ix, iy, iw, ih);
};
const puddle = (g: G, x: number, y: number, rx: number, ry: number, r: () => number) => {
  g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU, k = 0.8 + r() * 0.35; const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath();
  g.fillStyle = vgrad(g, y - ry, y + ry, [[0, "rgba(150,90,70,0.22)"], [0.5, "rgba(40,56,84,0.28)"], [1, "rgba(20,28,44,0.32)"]]); g.fill();
  g.strokeStyle = "rgba(210,220,240,0.14)"; g.lineWidth = 1.5; g.stroke();
  for (let k = 0; k < 3; k++) { ell(g, x + (r() - 0.5) * rx, y + (r() - 0.5) * ry, 4 + r() * 10, 2 + r() * 5); g.strokeStyle = "rgba(220,230,255,0.3)"; g.lineWidth = 1.5; g.stroke(); }
};
// quarterdeck floor (x -8.2..8.2, z -5..12)
const QP = 120;
const sQD = () => tex(Math.round(16.4 * QP), Math.round(17 * QP), (g) => {
  const W = Math.round(16.4 * QP), H = Math.round(17 * QP), P = QP, r = rng(101); const X = (x: number) => (x + 8.2) * P, Z = (z: number) => (z + 5) * P;
  g.fillStyle = "#2a1a12"; g.fillRect(0, 0, W, H);
  planks(g, W, H, P, r, 0.2, ["#5a3c2a", "#4e3426", "#624432", "#46301f", "#563a28"]);
  g.fillStyle = "rgba(30,40,60,0.18)"; g.fillRect(0, 0, W, H);
  // waterways along the rails
  [[0, 0.32 * P], [W - 0.32 * P, 0.32 * P]].forEach(([x, w]) => { g.fillStyle = "rgba(20,10,4,0.55)"; g.fillRect(x, 0, w, H); });
  // rain sheen streaks + warm sunset reflection toward the bow
  for (let i = 0; i < 520; i++) { g.fillStyle = r() < 0.7 ? "rgba(140,170,210,0.06)" : "rgba(255,170,110,0.06)"; ell(g, r() * W, r() * H, 3 + r() * 10, 30 + r() * 120); g.fill(); }
  g.fillStyle = vgrad(g, 0, 6 * P, [[0, "rgba(255,140,80,0.20)"], [1, "rgba(255,140,80,0)"]]) as any; g.fillRect(0, 0, W, 6 * P);
  // contact shadows of the props standing on this deck
  ([[-4.6, -3.2, 0.8, 0.25], [-3.3, -3.9, 0.4, 0.3], [-6.6, -2.6, 0.95, 0.6], [6.4, -3.4, 1.0, 0.7], [4.6, -4.1, 0.75, 0.35], [6.9, 1.8, 0.5, 0.4], [6.6, 6.5, 0.95, 0.6], [-6.8, 5.5, 0.9, 0.5], [2.4, -4.9, 0.35, 0.2]] as number[][])
    .forEach(([x, z, a, b]) => { const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), a * P * 1.3); gr.addColorStop(0, "rgba(8,4,2,0.75)"); gr.addColorStop(1, "rgba(8,4,2,0)"); g.save(); g.translate(X(x), Z(z)); g.scale(1, b / a); g.translate(-X(x), -Z(z)); g.fillStyle = gr; g.fillRect(X(x) - a * P * 1.4, Z(z) - a * P * 1.4, a * P * 2.8, a * P * 2.8); g.restore(); });
  coil(g, X(-5.4), Z(2.6), 0.62 * P, P); coil(g, X(5.6), Z(9.2), 0.5 * P, P);
  grating(g, X(-1.3), Z(6.2), 2.6 * P, 1.9 * P, P);
  // a trapdoor with iron ring
  g.beginPath(); g.rect(X(3.2), Z(3.6), 1.3 * P, 1.1 * P); inked(g, "rgba(70,46,30,0.9)", 3); g.strokeStyle = "#2a2622"; g.lineWidth = 5; ell(g, X(3.85), Z(4.15), 0.14 * P, 0.1 * P); g.stroke();
  for (let i = 0; i < 9; i++) puddle(g, X(-7 + r() * 14), Z(-4 + r() * 15), (0.35 + r() * 0.8) * P, (0.2 + r() * 0.4) * P, r);
  // lantern light pools
  g.globalCompositeOperation = "lighter";
  ([[-7.6, -4.6], [7.6, -4.6], [-7.8, 2.5], [7.8, 2.5], [-7.8, 8], [7.8, 8], [0, 11.6]] as number[][]).forEach(([x, z]) => glowR(g, X(x), Z(z), 2.4 * P, "#ff8a3a", 0.26));
  g.globalCompositeOperation = "source-over";
  // ambient occlusion toward the bulwarks and the stern
  g.fillStyle = lin(g, 0, 0, 0.9 * P, 0, [[0, "rgba(8,4,2,0.7)"], [1, "rgba(8,4,2,0)"]]) as any; g.fillRect(0, 0, 0.9 * P, H);
  g.fillStyle = lin(g, W, 0, W - 0.9 * P, 0, [[0, "rgba(8,4,2,0.7)"], [1, "rgba(8,4,2,0)"]]) as any; g.fillRect(W - 0.9 * P, 0, 0.9 * P, H);
  g.fillStyle = vgrad(g, 0, 0.7 * P, [[0, "rgba(8,4,2,0.6)"], [1, "rgba(8,4,2,0)"]]) as any; g.fillRect(0, 0, W, 0.7 * P);
  g.fillStyle = vgrad(g, H - 1.2 * P, H, [[0, "rgba(8,4,2,0)"], [1, "rgba(8,4,2,0.7)"]]) as any; g.fillRect(0, H - 1.2 * P, W, 1.2 * P);
});
// main deck below (x -8.5..8.5, z -40..-5), clipped to the hull outline
const MP = 58.5;
const sMD = () => tex(1000, 2048, (g) => {
  const W = 1000, H = 2048, P = MP, r = rng(111); const X = (x: number) => (x + 8.5) * P, Z = (z: number) => (z + 40) * P;
  g.beginPath(); for (let z = -5; z >= -40; z -= 0.5) g.lineTo(X(-mdHalf(z)), Z(z)); for (let z = -40; z <= -5; z += 0.5) g.lineTo(X(mdHalf(z)), Z(z)); g.closePath(); g.save(); g.clip();
  g.fillStyle = "#24160e"; g.fillRect(0, 0, W, H);
  planks(g, W, H, P, r, 0.22, ["#5e402c", "#4e3424", "#664632", "#44301f"]);
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(140,170,210,0.06)"; ell(g, r() * W, r() * H, 3 + r() * 6, 20 + r() * 60); g.fill(); }
  grating(g, X(-1.4), Z(-10.2), 2.8 * P, 2.0 * P, P); grating(g, X(-1.2), Z(-21.5), 2.4 * P, 1.8 * P, P);
  coil(g, X(4.5), Z(-12), 0.55 * P, P); coil(g, X(-4.8), Z(-17), 0.5 * P, P); coil(g, X(2.6), Z(-31), 0.45 * P, P);
  ([[-5.5, -8, 0.9], [5.2, -9, 1.0], [0, -19.5, 2.4], [-4.5, -22, 0.9], [5, -23, 0.8], [0, -10.5, 0.7], [0, -14, 0.6], [0, -27, 0.55]] as number[][])
    .forEach(([x, z, a]) => { const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), a * P * 1.3); gr.addColorStop(0, "rgba(8,4,2,0.75)"); gr.addColorStop(1, "rgba(8,4,2,0)"); g.fillStyle = gr; g.fillRect(X(x) - a * P * 1.4, Z(z) - a * P * 1.4, a * P * 2.8, a * P * 2.8); });
  for (let i = 0; i < 6; i++) puddle(g, X(-6 + r() * 12), Z(-38 + r() * 32), (0.4 + r() * 0.8) * P, (0.2 + r() * 0.4) * P, r);
  g.globalCompositeOperation = "lighter"; glowR(g, X(0), Z(-13.4), 3 * P, "#ff8a3a", 0.3); glowR(g, X(0), Z(-26.4), 2.4 * P, "#ff8a3a", 0.22); g.globalCompositeOperation = "source-over";
  g.fillStyle = vgrad(g, H - 1.5 * P, H, [[0, "rgba(6,3,2,0)"], [1, "rgba(6,3,2,0.75)"]]) as any; g.fillRect(0, H - 1.5 * P, W, 1.5 * P);
  g.restore();
});
// balustrade tile: 2 m wide x 1.05 m high, see-through between turned balusters
const sRail = () => tex(512, 256, (g) => {
  const Y = (m: number) => 256 - m * 243.8;
  g.beginPath(); g.rect(0, Y(0.16), 512, Y(0) - Y(0.16)); inked(g, vgrad(g, Y(0.16), Y(0), [[0, "#5a3a26"], [1, "#22150c"]]), 2.5);
  g.strokeStyle = "rgba(20,10,4,0.35)"; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, Y(0.04 + k * 0.03)); g.lineTo(512, Y(0.04 + k * 0.03)); g.stroke(); }
  g.beginPath(); g.rect(0, Y(0.24), 512, Y(0.16) - Y(0.24)); inked(g, vgrad(g, Y(0.24), Y(0.16), [[0, "#9a6a42"], [1, "#4a2e1c"]]), 2.5);
  const prof: [number, number][] = [[0, 12], [0.07, 12], [0.1, 7], [0.16, 6], [0.36, 14], [0.5, 10], [0.62, 5.5], [0.68, 9], [0.74, 9], [0.8, 6], [0.88, 7], [0.92, 12], [1, 12]];
  for (let k = 0; k < 8; k++) { const cx = (k + 0.5) * 64, yb = Y(0.24), yt = Y(0.9);
    g.beginPath(); prof.forEach(([u, hw], i) => { const y = yb + (yt - yb) * u; i ? g.lineTo(cx - hw, y) : g.moveTo(cx - hw, y); }); [...prof].reverse().forEach(([u, hw]) => g.lineTo(cx + hw, yb + (yt - yb) * u)); g.closePath();
    inked(g, lin(g, cx - 14, 0, cx + 14, 0, [[0, "#6a7a8e"], [0.12, "#2e1c10"], [0.5, "#5e3c24"], [0.8, "#a46c3c"], [1, "#2a180c"]]), 2.2); }
  [0, 512].forEach((x) => { g.beginPath(); g.rect(x - 15, Y(0.92), 30, Y(0) - Y(0.92)); inked(g, lin(g, x - 15, 0, x + 15, 0, [[0, "#2a180c"], [0.5, "#6a4428"], [1, "#a06a3a"]]), 2.5); });
  g.beginPath(); g.roundRect(-12, Y(1.05), 536, Y(0.88) - Y(1.05), 9); inked(g, vgrad(g, Y(1.05), Y(0.88), [[0, "#c88e58"], [0.25, "#8a5a36"], [1, "#331f12"]]), 3);
  g.fillStyle = "rgba(255,206,150,0.55)"; g.fillRect(0, Y(1.05) + 4, 512, 2);
  g.strokeStyle = "rgba(30,14,6,0.35)"; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, Y(0.96 - k * 0.025)); g.bezierCurveTo(170, Y(0.97 - k * 0.025), 340, Y(0.95 - k * 0.025), 512, Y(0.96 - k * 0.025)); g.stroke(); }
}, true);
const sHull = () => tex(512, 512, (g) => {
  const r = rng(121); g.fillStyle = "#22160e"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 22) { g.fillStyle = mixc("#2e1e14", "#3e2a1c", r()); g.fillRect(0, y + 2, 512, 19); g.fillStyle = "rgba(255,200,150,0.08)"; g.fillRect(0, y + 3, 512, 2); g.fillStyle = "#0e0806"; g.fillRect(0, y, 512, 2.5); }
  g.fillStyle = "#6a4a1c"; g.fillRect(0, 18, 512, 12); g.fillStyle = "rgba(255,210,120,0.4)"; g.fillRect(0, 19, 512, 3);   // gilded wale
  [128, 384].forEach((x) => { ell(g, x, 150, 26, 26); inked(g, "#9a7a3a", 4); ell(g, x, 150, 18, 18); g.fillStyle = vgrad(g, 132, 168, [[0, "#ffe2a0"], [1, "#ff9a40"]]); g.fill(); glowR(g, x, 150, 70, "#ff9a40", 0.35); });
  g.fillStyle = vgrad(g, 340, 512, [[0, "rgba(40,60,40,0)"], [1, "rgba(40,70,50,0.7)"]]) as any; g.fillRect(0, 340, 512, 172);
  for (let i = 0; i < 160; i++) { g.fillStyle = "rgba(200,200,180,0.25)"; ell(g, r() * 512, 400 + r() * 112, 2 + r() * 3, 2 + r() * 3); g.fill(); }
}, true);
const sMast = () => tex(256, 512, (g) => {
  for (let x = 0; x < 256; x++) { const u = x / 256; let d = Math.abs(u - 0.583); d = Math.min(d, 1 - d); const lit = sstep(0.24, 0.05, d), sky = Math.exp(-Math.pow((u - 0.25) / 0.05, 2));
    g.fillStyle = mixc(mixc("#2a1a10", "#b8743e", lit), "#5a6a82", sky * 0.6); g.fillRect(x, 0, 1, 512); }
  const r = rng(131); for (let i = 0; i < 90; i++) { const x = r() * 256; g.strokeStyle = r() < 0.6 ? "rgba(20,10,4,0.3)" : "rgba(255,210,160,0.1)"; g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 6, 512); g.stroke(); }
  [60, 330].forEach((y) => { g.fillStyle = "#1a1612"; g.fillRect(0, y, 256, 26); g.fillStyle = "rgba(220,200,170,0.25)"; g.fillRect(0, y + 4, 256, 3); g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(0, y + 26, 256, 6); });
}, true);
const sSail = (seed: number, emblem: boolean) => tex(1024, 512, (g) => {
  const r = rng(seed), W = 1024, H = 512;
  g.fillStyle = vgrad(g, 0, H, [[0, "#5e584e"], [0.22, "#8c7c64"], [0.55, "#b09270"], [1, "#7a6652"]]); g.fillRect(0, 0, W, H);
  glowR(g, W * 0.3, H * 0.56, W * 0.5, "#ff9450", 0.38); glowR(g, W * 0.88, 0, W * 0.45, "#4a5a78", 0.4);
  for (let i = 0; i < 16; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,30,20,${0.03 + r() * 0.06})` : `rgba(255,230,190,${0.02 + r() * 0.05})`; g.fillRect(i * 64, 0, 64, H); }
  for (let i = 1; i < 16; i++) { const x = i * 64; g.fillStyle = "rgba(46,32,20,0.5)"; g.fillRect(x - 2, 0, 4, H); g.fillStyle = "rgba(255,225,180,0.16)"; g.fillRect(x + 2, 0, 2, H);
    g.fillStyle = "rgba(46,32,20,0.35)"; for (let y = 4; y < H; y += 10) g.fillRect(x - 6, y, 1.5, 5); }
  g.fillStyle = "rgba(56,40,26,0.35)"; g.fillRect(0, 50, W, 24); g.fillStyle = "rgba(56,40,26,0.25)"; g.fillRect(0, 120, W, 16);
  for (let x = 16; x < W; x += 32) { g.strokeStyle = "rgba(36,24,14,0.85)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 62); g.quadraticCurveTo(x + 4, 80, x - 2, 94); g.stroke(); }
  for (let k = 0; k < 7; k++) { const x = 70 + r() * (W - 200), y = 150 + r() * (H - 240), w = 46 + r() * 70, h = 36 + r() * 60;
    g.fillStyle = r() < 0.5 ? "rgba(110,86,62,0.5)" : "rgba(200,170,120,0.35)"; g.fillRect(x, y, w, h); g.setLineDash([5, 4]); g.strokeStyle = "rgba(46,32,20,0.7)"; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, w - 6, h - 6); g.setLineDash([]); }
  if (emblem) { const cx = W / 2, cy = H * 0.56; g.strokeStyle = "rgba(90,36,26,0.42)"; g.lineWidth = 12; ell(g, cx, cy, 120, 120); g.stroke(); g.lineWidth = 4; ell(g, cx, cy, 96, 96); g.stroke();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU - Math.PI / 2, L = k % 2 ? 90 : 165; poly(g, [[cx + Math.cos(a) * L, cy + Math.sin(a) * L], [cx + Math.cos(a + 0.35) * 24, cy + Math.sin(a + 0.35) * 24], [cx, cy], [cx + Math.cos(a - 0.35) * 24, cy + Math.sin(a - 0.35) * 24]]);
      g.fillStyle = k % 2 ? "rgba(90,36,26,0.30)" : "rgba(120,44,30,0.42)"; g.fill(); } }
  for (let k = 0; k < 18; k++) { const left = k % 2 === 0, sx = left ? 0 : W, sy = H, ex = W * (0.3 + r() * 0.4), ey = H * (0.1 + r() * 0.5);
    g.strokeStyle = r() < 0.5 ? "rgba(40,28,18,0.14)" : "rgba(255,226,180,0.12)"; g.lineWidth = 6 + r() * 10; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo((sx + ex) / 2, (sy + ey) / 2 + 40, ex, ey); g.stroke(); }
  g.fillStyle = vgrad(g, H * 0.72, H, [[0, "rgba(36,26,16,0)"], [1, "rgba(36,26,16,0.5)"]]) as any; g.fillRect(0, H * 0.72, W, H * 0.28);
  g.fillStyle = lin(g, 0, 0, W, 0, [[0, "rgba(16,10,6,0.5)"], [0.18, "rgba(16,10,6,0)"], [0.82, "rgba(16,10,6,0)"], [1, "rgba(16,10,6,0.55)"]]) as any; g.fillRect(0, 0, W, H);
  g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(6, 6, W - 12, H - 12); g.lineWidth = 3; g.strokeStyle = "rgba(170,130,90,0.55)"; g.strokeRect(12, 12, W - 24, H - 24);
  [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]].forEach(([x, y]) => { ell(g, x, y, 12, 12); g.lineWidth = 5; g.strokeStyle = "#3a3026"; g.stroke(); });
});
const sShroud = () => tex(256, 1024, (g) => {
  for (let y = 40; y < 1000; y += 30) { g.strokeStyle = "#1c130c"; g.lineWidth = 4; g.beginPath(); for (let k = 0; k < 6; k++) { const x0 = 18 + k * 44, x1 = x0 + 44; if (k === 0) g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + 4, x1, y); } g.stroke(); }
  for (let k = 0; k < 7; k++) { const x = 18 + k * 36.7; g.fillStyle = INK; g.fillRect(x - 4, 0, 8, 1024); g.fillStyle = "#4a3424"; g.fillRect(x - 1, 0, 2.5, 1024); }
  for (let k = 0; k < 7; k++) { const x = 18 + k * 36.7; ell(g, x, 996, 13, 16); inked(g, "#3a2818", 3); ell(g, x, 996, 5, 6); g.fillStyle = "#120a06"; g.fill(); }
});
// ------------------------------------------------------------------ ship props (painted cards, warm lantern light from the right, cool sky rim on the left)
const PB = 1010;
const barrel = (q: G, cx: number, base: number, w: number, h: number) => {
  const top = base - h, bul = w * 0.08;
  q.beginPath(); q.moveTo(cx - w / 2, base - h * 0.05); q.bezierCurveTo(cx - w / 2 - bul, base - h * 0.4, cx - w / 2 - bul, base - h * 0.6, cx - w / 2, top + h * 0.05);
  q.lineTo(cx + w / 2, top + h * 0.05); q.bezierCurveTo(cx + w / 2 + bul, base - h * 0.6, cx + w / 2 + bul, base - h * 0.4, cx + w / 2, base - h * 0.05); q.closePath();
  inked(q, lin(q, cx - w / 2 - bul, 0, cx + w / 2 + bul, 0, [[0, "#6a7c96"], [0.07, "#2c1a10"], [0.45, "#6a4024"], [0.78, "#c07a3e"], [0.93, "#8a5228"], [1, "#2a160a"]]), 5);
  q.save(); q.clip(); q.strokeStyle = "rgba(24,12,6,0.45)"; q.lineWidth = 3;
  for (let k = 1; k < 7; k++) { const u = k / 7 - 0.5, x = cx + u * w; q.beginPath(); q.moveTo(x, top); q.quadraticCurveTo(x + u * bul * 2.4, base - h / 2, x, base); q.stroke(); }
  [0.12, 0.3, 0.7, 0.88].forEach((v) => { const y = top + h * v; q.fillStyle = "#24201c"; q.beginPath(); q.ellipse(cx, y, w / 2 + bul, h * 0.05, 0, 0, Math.PI); q.lineTo(cx - w / 2 - bul, y - h * 0.045); q.ellipse(cx, y - h * 0.045, w / 2 + bul, h * 0.05, 0, Math.PI, 0, true); q.fill();
    q.strokeStyle = "rgba(230,200,160,0.4)"; q.lineWidth = 2; q.beginPath(); q.ellipse(cx, y - h * 0.035, w / 2 + bul, h * 0.05, 0, 0.3, 1.4); q.stroke(); });
  q.restore();
  ell(q, cx, top + h * 0.05, w / 2, h * 0.07); inked(q, lin(q, cx - w / 2, 0, cx + w / 2, 0, [[0, "#4a3020"], [1, "#9a6638"]]), 4);
  ell(q, cx, top + h * 0.055, w * 0.42, h * 0.055); q.strokeStyle = "rgba(20,10,4,0.5)"; q.lineWidth = 2; q.stroke();
};
const crate = (q: G, x: number, base: number, w: number, h: number) => {
  const d = w * 0.18; poly(q, [[x, base - h], [x + d, base - h - d * 0.6], [x + w + d, base - h - d * 0.6], [x + w, base - h]]); inked(q, "#a8784a", 4);
  poly(q, [[x + w, base - h], [x + w + d, base - h - d * 0.6], [x + w + d, base - d * 0.6], [x + w, base]]); inked(q, "#3e2818", 4);
  q.beginPath(); q.rect(x, base - h, w, h); inked(q, lin(q, x, 0, x + w, 0, [[0, "#5e7088"], [0.05, "#4a301c"], [0.6, "#8a5a32"], [1, "#b47a42"]]), 4);
  q.strokeStyle = "rgba(24,12,6,0.6)"; q.lineWidth = 2.5; for (let k = 1; k < 4; k++) { q.beginPath(); q.moveTo(x, base - (h * k) / 4); q.lineTo(x + w, base - (h * k) / 4); q.stroke(); }
  q.beginPath(); q.rect(x + 6, base - h + 6, w - 12, h * 0.1); inked(q, "#6a4428", 2.5); q.beginPath(); q.rect(x + 6, base - h * 0.1 - 6, w - 12, h * 0.1); inked(q, "#6a4428", 2.5);
  q.save(); q.beginPath(); q.rect(x, base - h, w, h); q.clip(); q.lineWidth = w * 0.09; q.strokeStyle = INK; q.beginPath(); q.moveTo(x + 8, base - 8); q.lineTo(x + w - 8, base - h + 8); q.stroke(); q.lineWidth = w * 0.065; q.strokeStyle = "#7a4e2c"; q.stroke(); q.restore();
  [[x + 12, base - h + 12], [x + w - 12, base - h + 12], [x + 12, base - 12], [x + w - 12, base - 12]].forEach(([nx, ny]) => { q.beginPath(); q.arc(nx, ny, 3.5, 0, TAU); q.fillStyle = "#1a1210"; q.fill(); });
};
const lanternDraw = (q: G, cx: number, y: number, s: number) => {
  glowR(q, cx, y + s * 0.6, s * 2.2, "#ffa040", 0.55);
  q.beginPath(); q.arc(cx, y - s * 0.25, s * 0.22, Math.PI, 0); q.lineWidth = s * 0.07; q.strokeStyle = INK; q.stroke();
  poly(q, [[cx - s * 0.42, y + s * 0.1], [cx, y - s * 0.22], [cx + s * 0.42, y + s * 0.1]]); inked(q, "#2a2420", s * 0.05);
  q.beginPath(); q.rect(cx - s * 0.34, y + s * 0.1, s * 0.68, s * 1.0); inked(q, vgrad(q, y + s * 0.1, y + s * 1.1, [[0, "#ffe6a0"], [0.6, "#ffb050"], [1, "#e07a2a"]]), s * 0.05);
  q.beginPath(); q.moveTo(cx, y + s * 0.38); q.quadraticCurveTo(cx + s * 0.13, y + s * 0.62, cx, y + s * 0.8); q.quadraticCurveTo(cx - s * 0.13, y + s * 0.62, cx, y + s * 0.38); q.fillStyle = "#fffbe6"; q.fill();
  q.fillStyle = "#2a2420"; [-0.34, -0.11, 0.11, 0.34].forEach((u) => q.fillRect(cx + u * s - s * 0.03, y + s * 0.1, s * 0.06, s * 1.0));
  q.beginPath(); q.rect(cx - s * 0.42, y + s * 1.08, s * 0.84, s * 0.14); inked(q, "#2a2420", s * 0.04);
};
const PDRAW_S: Record<string, (q: G, r: () => number) => void> = {
  barrels: (q) => { barrel(q, 150, PB, 240, 400); barrel(q, 360, PB, 240, 380); q.save(); q.translate(250, 610); q.rotate(-0.06); barrel(q, 0, 0, 230, 380); q.restore();
    q.save(); q.translate(330, 260); q.rotate(0.5); q.beginPath(); q.rect(-14, -150, 28, 300); inked(q, lin(q, -14, 0, 14, 0, [[0, "#6a4a1c"], [0.5, "#e8c060"], [1, "#6a4a1c"]]), 4); q.beginPath(); q.rect(-18, -170, 36, 40); inked(q, "#3a2a18", 4); q.restore(); },   // brass spyglass on top
  crates: (q) => { crate(q, 40, PB, 300, 300); crate(q, 150, PB - 300, 260, 250); crate(q, 300, PB, 170, 170);
    q.strokeStyle = INK; q.lineWidth = 9; q.beginPath(); q.moveTo(60, PB - 300); q.quadraticCurveTo(250, PB - 200, 340, PB - 300); q.moveTo(170, PB - 550); q.quadraticCurveTo(250, PB - 420, 330, PB - 300); q.stroke();
    q.strokeStyle = "#b08a58"; q.lineWidth = 5; q.stroke(); },
  chest: (q) => { const x = 90, w = 840, base = PB - 4, h = 300;   // wide card 1024x512
    q.beginPath(); q.rect(x, base - h, w, h); inked(q, lin(q, x, 0, x + w, 0, [[0, "#5a6c84"], [0.04, "#4a2a16"], [0.6, "#7a4422"], [1, "#b06a34"]]), 6);
    q.beginPath(); q.moveTo(x - 10, base - h); q.bezierCurveTo(x - 10, base - h - 190, x + w + 10, base - h - 190, x + w + 10, base - h); q.closePath(); inked(q, lin(q, x, 0, x + w, 0, [[0, "#4a2a16"], [0.55, "#8a5028"], [1, "#c27a40"]]), 6);
    [0.12, 0.5, 0.88].forEach((u) => { const bx = x + w * u; q.beginPath(); q.rect(bx - 22, base - h - 150, 44, h + 150); inked(q, lin(q, bx - 22, 0, bx + 22, 0, [[0, "#3a3430"], [0.5, "#8a8478"], [1, "#2a2420"]]), 4);
      for (let y = base - h - 120; y < base; y += 60) { q.beginPath(); q.arc(bx, y, 5, 0, TAU); q.fillStyle = "#d8d0b8"; q.fill(); } });
    q.beginPath(); q.rect(x + w / 2 - 50, base - h - 20, 100, 120); inked(q, vgrad(q, base - h - 20, base - h + 100, [[0, "#ffe08a"], [1, "#b8862a"]]), 4); ell(q, x + w / 2, base - h + 50, 14, 20); q.fillStyle = INK; q.fill();
    q.save(); q.translate(x + w * 0.3, base - h - 150); q.rotate(-0.08); q.beginPath(); q.roundRect(-160, -34, 320, 68, 30); inked(q, vgrad(q, -34, 34, [[0, "#f2dcaa"], [1, "#b89660"]]), 4);
      q.strokeStyle = "rgba(90,60,30,0.6)"; q.lineWidth = 2; for (let k = -2; k <= 2; k++) { q.beginPath(); q.moveTo(-150, k * 10); q.lineTo(150, k * 10); q.stroke(); } q.fillStyle = "#c0302a"; q.fillRect(-10, -36, 20, 72); q.restore();
    glowR(q, x + w * 0.85, base - h - 60, 140, "#ffcc66", 0.25); },
  wheel: (q) => { const cx = 512, cy = 430, R = 330;   // 1024x1024 card, faces +z
    q.beginPath(); q.rect(cx - 70, cy, 140, PB - cy); inked(q, lin(q, cx - 70, 0, cx + 70, 0, [[0, "#2a180c"], [0.5, "#6a4428"], [1, "#a46c3c"]]), 6);
    q.beginPath(); q.rect(cx - 120, PB - 70, 240, 70); inked(q, "#3a2414", 5);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.2, ex = cx + Math.cos(a) * (R + 110), ey = cy + Math.sin(a) * (R + 110);
      q.lineCap = "round"; q.strokeStyle = INK; q.lineWidth = 46; q.beginPath(); q.moveTo(cx, cy); q.lineTo(ex, ey); q.stroke(); q.strokeStyle = "#7a4e2c"; q.lineWidth = 34; q.stroke();
      q.strokeStyle = "rgba(255,200,140,0.35)"; q.lineWidth = 8; q.beginPath(); q.moveTo(cx + Math.cos(a) * (R + 30), cy + Math.sin(a) * (R + 30) - 8); q.lineTo(ex, ey - 8); q.stroke();
      ell(q, ex, ey, 30, 30); inked(q, "#8a5a32", 5); }
    q.lineWidth = 64; q.strokeStyle = INK; ell(q, cx, cy, R, R); q.stroke(); q.lineWidth = 50; q.strokeStyle = "#7a4a28"; q.stroke();
    q.lineWidth = 10; q.strokeStyle = "rgba(255,196,130,0.5)"; q.beginPath(); q.arc(cx, cy, R + 12, -0.6, 1.2); q.stroke(); q.strokeStyle = "rgba(110,130,160,0.5)"; q.beginPath(); q.arc(cx, cy, R + 12, 2.4, 3.8); q.stroke();
    q.lineWidth = 14; q.strokeStyle = "#c8a050"; ell(q, cx, cy, R - 36, R - 36); q.stroke();
    ell(q, cx, cy, 80, 80); inked(q, vgrad(q, cy - 80, cy + 80, [[0, "#ffe08a"], [1, "#9a6a20"]]), 6); ell(q, cx, cy, 30, 30); inked(q, "#5a3a14", 4); q.lineCap = "butt"; },
  binnacle: (q) => { q.beginPath(); q.moveTo(170, PB); q.lineTo(200, 560); q.lineTo(312, 560); q.lineTo(342, PB); q.closePath(); inked(q, lin(q, 170, 0, 342, 0, [[0, "#2a180c"], [0.6, "#6a4428"], [1, "#a46c3c"]]), 5);
    q.beginPath(); q.rect(160, 520, 192, 50); inked(q, "#4a2e1a", 4); q.beginPath(); q.arc(256, 520, 110, Math.PI, 0); inked(q, vgrad(q, 410, 520, [[0, "#ffe6a0"], [0.5, "#c89a40"], [1, "#7a5418"]]), 5);
    q.beginPath(); q.rect(226, 450, 60, 50); inked(q, "#ffd68a", 3); glowR(q, 256, 475, 110, "#ffb050", 0.45); glowR(q, 220, 440, 40, "#ffffff", 0.5); },
  lantern: (q) => { q.beginPath(); q.rect(240, 560, 32, PB - 560); inked(q, "#3a2a1e", 4); q.beginPath(); q.moveTo(256, 560); q.lineTo(256, 470); q.lineTo(330, 470); q.strokeStyle = INK; q.lineWidth = 12; q.stroke(); lanternDraw(q, 330, 500, 120); },
  bell: (q) => { q.beginPath(); q.rect(120, 380, 26, PB - 380); inked(q, "#4a2e1a", 4); q.beginPath(); q.rect(366, 380, 26, PB - 380); inked(q, "#4a2e1a", 4); q.beginPath(); q.rect(100, 360, 312, 34); inked(q, "#6a4428", 4);
    q.beginPath(); q.moveTo(256, 394); q.lineTo(256, 430); q.strokeStyle = INK; q.lineWidth = 8; q.stroke();
    q.beginPath(); q.moveTo(196, 640); q.bezierCurveTo(196, 520, 210, 430, 256, 430); q.bezierCurveTo(302, 430, 316, 520, 316, 640); q.quadraticCurveTo(256, 660, 196, 640); inked(q, lin(q, 190, 0, 320, 0, [[0, "#6a4a1c"], [0.35, "#ffe08a"], [0.7, "#c8902e"], [1, "#5a3a10"]]), 5);
    q.strokeStyle = "#e8d0a0"; q.lineWidth = 6; q.beginPath(); q.moveTo(256, 650); q.quadraticCurveTo(270, 760, 240, 860); q.stroke(); },
  bucket: (q) => { q.save(); q.translate(330, PB); q.rotate(0.22); q.beginPath(); q.rect(-10, -820, 20, 820); inked(q, "#a07a4c", 4); for (let k = 0; k < 16; k++) { q.strokeStyle = k % 2 ? "#c8b48a" : "#a8946a"; q.lineWidth = 9; q.beginPath(); q.moveTo(0, -30); q.quadraticCurveTo(-50 + k * 7, -10, -60 + k * 8, 10); q.stroke(); } q.restore();
    q.beginPath(); q.moveTo(90, PB - 300); q.lineTo(110, PB); q.lineTo(300, PB); q.lineTo(320, PB - 300); q.closePath(); inked(q, lin(q, 90, 0, 320, 0, [[0, "#5e7088"], [0.08, "#4a2e1a"], [0.6, "#8a5a32"], [1, "#b47a42"]]), 5);
    [PB - 260, PB - 60].forEach((y) => { q.fillStyle = "#24201c"; q.fillRect(96, y, 218, 20); }); ell(q, 205, PB - 300, 116, 22); inked(q, "#1a2a3a", 4); q.fillStyle = "rgba(160,180,210,0.5)"; ell(q, 190, PB - 304, 70, 10); q.fill(); },
  sacks: (q) => { [[220, 300, 230], [470, 330, 250], [720, 290, 220], [380, 520, 210], [620, 520, 200]].forEach(([x, w, h], i) => { const base = i > 2 ? PB - 210 : PB;
    q.beginPath(); q.moveTo(x - w / 2, base); q.bezierCurveTo(x - w / 2 - 20, base - h * 0.7, x - w * 0.2, base - h, x, base - h * 1.02); q.bezierCurveTo(x + w * 0.2, base - h, x + w / 2 + 20, base - h * 0.7, x + w / 2, base); q.closePath();
    inked(q, lin(q, x - w / 2, 0, x + w / 2, 0, [[0, "#5a6a7a"], [0.08, "#6a5236"], [0.6, "#a8865a"], [1, "#c89e66"]]), 5);
    q.strokeStyle = "rgba(60,40,20,0.4)"; q.lineWidth = 2; for (let k = 0; k < 8; k++) { q.beginPath(); q.moveTo(x - w * 0.4 + k * w * 0.1, base - 6); q.lineTo(x - w * 0.2 + k * w * 0.05, base - h * 0.9); q.stroke(); }
    q.strokeStyle = INK; q.lineWidth = 8; q.beginPath(); q.moveTo(x - 24, base - h * 0.85); q.lineTo(x + 24, base - h * 0.85); q.stroke(); }); },
  longboat: (q) => { const L = 90, R2 = 930, base = PB - 40;
    [[230, 0], [790, 0]].forEach(([x]) => { q.beginPath(); q.rect(x - 30, base - 30, 60, 70); inked(q, "#3a2414", 4); });
    q.beginPath(); q.moveTo(L, base - 250); q.quadraticCurveTo(L + 40, base - 20, 300, base); q.lineTo(760, base); q.quadraticCurveTo(R2 - 30, base - 30, R2, base - 260); q.lineTo(L, base - 250); q.closePath();
    inked(q, vgrad(q, base - 260, base, [[0, "#8a5a32"], [0.5, "#5a3a22"], [1, "#2a180c"]]), 6);
    q.strokeStyle = "rgba(20,10,4,0.55)"; q.lineWidth = 3; for (let k = 1; k < 5; k++) { q.beginPath(); q.moveTo(L + 20, base - 250 + k * 50); q.quadraticCurveTo(512, base - 250 + k * 56, R2 - 20, base - 255 + k * 50); q.stroke(); }
    q.beginPath(); q.rect(L - 10, base - 268, R2 - L + 20, 22); inked(q, "#a8784a", 4); q.fillStyle = "#e8e0c8"; q.fillRect(L + 10, base - 200, R2 - L - 20, 10);
    q.save(); q.translate(512, base - 300); q.rotate(-0.05); [[-30, 0], [30, 12]].forEach(([dy, dx]) => { q.beginPath(); q.rect(-380 + dx, dy - 9, 760, 18); inked(q, "#c09060", 3); }); q.restore(); },
  capstan: (q) => { q.beginPath(); q.moveTo(170, PB); q.lineTo(196, 560); q.lineTo(316, 560); q.lineTo(342, PB); q.closePath(); inked(q, lin(q, 170, 0, 342, 0, [[0, "#5a6c84"], [0.06, "#2a180c"], [0.6, "#7a4e2c"], [1, "#b47a42"]]), 5);
    for (let k = 0; k < 6; k++) { q.fillStyle = "rgba(20,10,4,0.45)"; q.fillRect(200 + k * 20, 600, 5, PB - 620); }
    q.beginPath(); q.rect(150, 500, 212, 70); inked(q, "#6a4428", 5); [[-1, 0.1], [1, -0.1]].forEach(([s, a]) => { q.save(); q.translate(256, 530); q.rotate(a); q.beginPath(); q.rect(s > 0 ? 0 : -250, -14, 250, 28); inked(q, "#9a6a3e", 4); q.restore(); }); },
};
const CARDS_S: Record<string, [number, number]> = { barrels: [512, 1024], crates: [512, 1024], chest: [1024, 512], wheel: [1024, 1024], binnacle: [512, 1024], lantern: [512, 1024], bell: [512, 1024], bucket: [512, 1024], sacks: [1024, 512], longboat: [1024, 512], capstan: [512, 1024] };
const cardTex = (draw: (q: G, r: () => number) => void, w: number, h: number, seed: number) => tex(w, h, (g) => blurred(g, w, h, 0.8, (q) => draw(q, rng(seed))));

// ------------------------------------------------------------------ ship components
const SHIP_WAVES = ([[44, 1.05, 8], [28, 0.62, -30], [16, 0.36, 38], [9, 0.2, -55], [5.5, 0.1, 16]] as number[][]).map(([l, a, d], i) => {
  const k = TAU / l, th = THREE.MathUtils.degToRad(d); return { k, a, dx: Math.sin(th), dz: -Math.cos(th), w: Math.sqrt(9.8 * k), ph: i * 1.7, small: l < 20 }; });
const ShipSea: React.FC<{ t: number; det: THREE.Texture; foam: THREE.Texture }> = ({ t, det, foam }) => {
  const { camera } = useThree();
  const S = useMemo(() => {
    const { geo, base, n } = polarGrid(7, 385, 104, 220, 22);
    const col = new Float32Array(n * 3); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute("position", geo.attributes.position); fgeo.setAttribute("uv", geo.attributes.uv); fgeo.setIndex(geo.index);
    const fcol = new Float32Array(n * 3); fgeo.setAttribute("color", new THREE.BufferAttribute(fcol, 3));
    const d = det.clone(); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.needsUpdate = true; const f = foam.clone(); f.wrapS = f.wrapT = THREE.RepeatWrapping; f.repeat.set(1.6, 1.6); f.needsUpdate = true;
    const C = { deep: lcol("#05161f"), body: lcol("#0e3442"), lit: lcol("#2c6a78"), sky: lcol("#26344c"), warm: lcol("#ff8a48"), crest: lcol("#3f8a94") };
    const haze = Array.from({ length: 73 }, (_, i) => lcol(shipHaze((i / 72) * TAU)));
    return { geo, fgeo, base, n, col, fcol, d, f, C, haze };
  }, [det, foam]);
  const P = S.geo.attributes.position.array as Float32Array, B = S.base, Cc = S.col, F = S.fcol, C = S.C;
  const cx = camera.position.x, cy = camera.position.y - SEA_Y, cz = camera.position.z, sx = SHIP_SUN.x, sy = SHIP_SUN.y, sz = SHIP_SUN.z;
  const L = new THREE.Vector3(-0.35, 0.8, -0.5).normalize();
  for (let i = 0; i < S.n; i++) {
    const x = B[3 * i], z = B[3 * i + 1], r = B[3 * i + 2], zz = z - 4.2 * t;
    let h = 0, hx = 0, hz = 0; const fade = 1 - sstep(70, 230, r);
    for (const W of SHIP_WAVES) { const a = W.small ? W.a * fade : W.a; if (a < 0.002) continue; const ph = W.k * (W.dx * x + W.dz * zz) - W.w * t + W.ph, s = Math.sin(ph), c = Math.cos(ph);
      h += a * s; hx += a * W.k * W.dx * c; hz += a * W.k * W.dz * c; }
    h += 0.25 * Math.pow(Math.max(0, Math.sin(0.11 * x + 0.16 * zz - 1.3 * t)), 3) * fade;   // sharper crests
    P[3 * i + 1] = h;
    let nx = -hx, ny = 1, nz = -hz; const nl = 1 / Math.hypot(nx, ny, nz); nx *= nl; ny *= nl; nz *= nl;
    let vx = x - cx, vy = h - cy, vz = z - cz; const vl = 1 / Math.hypot(vx, vy, vz); vx *= vl; vy *= vl; vz *= vl;
    const vn = vx * nx + vy * ny + vz * nz, rx = vx - 2 * vn * nx, ry = vy - 2 * vn * ny, rz = vz - 2 * vn * nz;
    const sp = Math.max(0, rx * sx + ry * sy + rz * sz), spec = Math.pow(sp, 70) * 1.5 + Math.pow(sp, 10) * 0.22;
    const fres = Math.pow(1 - Math.min(1, Math.abs(vn)), 4), lam = Math.max(0, nx * L.x + ny * L.y + nz * L.z) - 0.55, hk = sstep(-1.3, 1.5, h);
    const az = Math.atan2(x, z); const hi = (((az % TAU) + TAU) % TAU) / TAU * 72, h0 = S.haze[Math.floor(hi)], h1 = S.haze[Math.min(72, Math.floor(hi) + 1)], hf = hi - Math.floor(hi);
    const fz = Math.pow(sstep(25, 380, r), 0.7), crest = sstep(0.55, 1.35, h);
    for (let c3 = 0; c3 < 3; c3++) { const key = c3 === 0 ? "r" : c3 === 1 ? "g" : "b";
      let v = C.deep[key] + (C.body[key] - C.deep[key]) * hk; v += C.lit[key] * Math.max(0, lam) * 1.3 + C.crest[key] * crest * 0.35;
      v = v + (C.sky[key] - v) * fres * 0.6; v += C.warm[key] * spec;
      const hz2 = h0[key] + (h1[key] - h0[key]) * hf; v = v + (hz2 - v) * fz;
      Cc[3 * i + c3] = v; F[3 * i + c3] = crest * (1 - fz * 0.9) * (c3 === 2 ? 0.9 : 0.8); }
  }
  S.geo.attributes.position.needsUpdate = true; S.geo.attributes.color.needsUpdate = true; S.fgeo.attributes.color.needsUpdate = true;
  S.d.offset.set(0, -4.2 * t / 22); S.f.offset.set(0.01 * t, -4.2 * t / 22 * 1.6);
  return <group position={[0, SEA_Y, 0]}>
    <mesh geometry={S.geo} frustumCulled={false} renderOrder={-3}><meshBasicMaterial vertexColors map={S.d} side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh>
    <mesh geometry={S.fgeo} frustumCulled={false} renderOrder={-2}><meshBasicMaterial vertexColors map={S.f} transparent blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh>
  </group>;
};
const Sail: React.FC<{ map: THREE.Texture; pos: V3; wTop: number; wBot: number; h: number; belly: number; t: number; ph: number }> = ({ map, pos, wTop, wBot, h, belly, t, ph }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, 20, 12), []);
  const p = geo.attributes.position, b = belly * (1 + 0.05 * Math.sin(t * 1.3 + ph) + 0.025 * Math.sin(t * 3.4 + ph * 2));
  for (let i = 0; i < p.count; i++) { const u = (i % 21) / 20, v = Math.floor(i / 21) / 12, w = wTop + (wBot - wTop) * v;
    p.setXYZ(i, (u - 0.5) * w, -v * h + 0.5 * Math.sin(Math.PI * u) * v * v * v, -b * Math.pow(Math.sin(Math.PI * u), 0.8) * Math.sin(Math.PI * Math.min(1, v * 0.88 + 0.07))); }
  p.needsUpdate = true;
  return <mesh geometry={geo} position={pos} frustumCulled={false}><meshBasicMaterial map={map} side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh>;
};
const Rain: React.FC<{ t: number; n: number; box: [V3, V3]; c: string; o: number; len: number }> = ({ t, n, box, c, o, len }) => {
  const { camera } = useThree();
  const R = useMemo(() => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.007, len), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), n);
    m.frustumCulled = false; return { m, b: Array.from({ length: n }, (_, i) => [hash(i * 3.1), hash(i * 7.7 + 1), hash(i * 1.3 + 5), 0.8 + hash(i * 9.1) * 0.5]) }; }, [n, c, o, len]);
  const o3 = new THREE.Object3D(); o3.rotation.order = "YXZ"; const H = box[1][1] - box[0][1];
  R.b.forEach(([u, v, w, sp], i) => { const fall = (v * H + t * 13 * sp) % H, x = box[0][0] + u * (box[1][0] - box[0][0]) - fall * 0.12, z = box[0][2] + w * (box[1][2] - box[0][2]) - fall * 0.2;
    const yy = box[1][1] - fall, near = Math.hypot(x - camera.position.x, yy - camera.position.y, z - camera.position.z) < 2.2; o3.position.set(x, yy, z); o3.scale.setScalar(near ? 0.0001 : 1); o3.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z), 0.12); o3.updateMatrix(); R.m.setMatrixAt(i, o3.matrix); });
  R.m.instanceMatrix.needsUpdate = true; return <primitive object={R.m} />;
};
const Spray: React.FC<{ t: number; n: number }> = ({ t, n }) => {
  const m = useMemo(() => { const mm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: "#d8ecf4", transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), n); mm.frustumCulled = false; return mm; }, [n]);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const g = i % 10, P = 2.4 + hash(g * 1.9) * 1.8, tt = t + hash(g * 3.3) * P, b = Math.floor(tt / P), a = tt - b * P;
    const side = hash(b * 13.7 + g) < 0.5 ? -1 : 1, bow = hash(b * 5.1 + g * 2.3) < 0.3;
    const x0 = bow ? (hash(b * 2.2 + g) - 0.5) * 4 : side * (BEAM + 0.5), z0 = bow ? -40 : -3 + hash(b * 7.3 + g) * 14, y0 = bow ? -1.5 : -1.8;
    const vx = bow ? (hash(i * 4.4) - 0.5) * 3 : -side * (0.3 + hash(i * 5.3) * 1.2), vy = 3 + hash(i * 2.1) * 4, vz = 1.5 + hash(i * 8.7) * 2.5;
    const life = 1.5, k = a < life ? (0.035 + 0.04 * hash(i * 6.6)) * (1 - a / life) : 0;
    o.position.set(x0 + vx * a, y0 + vy * a - 4.9 * a * a, z0 + vz * a); o.scale.setScalar(Math.max(0.0001, k)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  m.instanceMatrix.needsUpdate = true; return <primitive object={m} />;
};
const flashAt = (t: number) => { let best = { e: 0, n: 0 };
  for (let n = Math.floor(t / 3.2) - 1; n <= Math.floor(t / 3.2); n++) { if (hash(n * 1.7 + 0.31) > 0.68) continue; const t0 = n * 3.2 + 0.3 + hash(n * 2.9 + 4) * 2.4, dt = t - t0;
    if (dt < 0 || dt > 1.0) continue; const e = Math.exp(-dt * 11) + (dt > 0.14 ? 0.85 * Math.exp(-(dt - 0.14) * 13) : 0) + (dt > 0.33 ? 0.4 * Math.exp(-(dt - 0.33) * 15) : 0);
    if (e > best.e) best = { e: Math.min(1.2, e), n }; }
  return best; };

const CACHE: Record<string, any> = {};
const buildShip = () => CACHE.ship ?? (CACHE.ship = {
  sky: TM('sSky()', () => sSky()), haze: TM('sHaze()', () => sHaze()), clouds: TM('sClouds()', () => sClouds()), det: TM('seaDet()', () => seaDet()), foam: TM('seaFoam()', () => seaFoam()), qd: TM('sQD()', () => sQD()), md: TM('sMD()', () => sMD()), rail: TM('sRail()', () => sRail()), hull: TM('sHull()', () => sHull()), mast: TM('sMast()', () => sMast()),
  sailA: sSail(501, true), sailB: sSail(502, false), shroud: TM('sShroud()', () => sShroud()), bolts: [boltTex(601), boltTex(602)],
  props: Object.fromEntries(Object.entries(CARDS_S).map(([k, [w, h]], i) => [k, TM(k, () => cardTex(PDRAW_S[k], w, h, 700 + i * 13))])),
});

const ShipWorld: React.FC<{ t: number }> = ({ t }) => {
  const T = buildShip(); const { camera } = useThree();
  const G = useMemo(() => {
    const rail = (pts: [number, number][], y0: number) => { const m = T.rail.clone(); m.wrapS = THREE.RepeatWrapping; m.needsUpdate = true; return { geo: stripGeo(pts, y0, y0 + 1.05, 2), m }; };
    const hullM = T.hull.clone(); hullM.wrapS = THREE.RepeatWrapping; hullM.needsUpdate = true;
    const mdL: [number, number][] = [], mdR: [number, number][] = []; for (let z = -5; z >= -40.01; z -= 0.5) mdL.push([-mdHalf(z), z]); for (let z = -40; z <= -4.99; z += 0.5) mdR.push([mdHalf(z), z]);
    const mdOut = [...mdL, ...mdR];
    const mastM = (len: number) => { const m = T.mast.clone(); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(1, len / 4); m.needsUpdate = true; return m; };
    const ropes: [V3, V3, number, number?][] = [];
    for (const s of [-1, 1]) {
      ropes.push([[s * 0.35, 19.5, -14], [s * 7.9, 1.05, 10.5], 0.3], [[s * 0.35, 19.5, -14], [s * 7.9, 1.05, 8.2], 0.3], [[s * 0.3, 16.5, -27], [s * 8.1, -0.75, -19], 0.25]);
      ropes.push([[s * 8.6, 11.1, -14.3], [s * 7.8, 1.05, -4.7], 0.7, 0.032], [[s * 7.6, 18.4, -14.3], [s * 7.9, 1.05, -1.2], 0.9], [[s * 8.0, 10.1, -27.3], [s * 8.1, -0.75, -16], 0.5]);
      ropes.push([[s * 8.1, 2.9, -14.8], [s * 8.1, -0.75, -9.4], 0.15, 0.035], [[s * 7.4, 2.5, -28.0], [s * 8.0, -0.75, -22], 0.15]);
      ropes.push([[0, 19.8, -14], [s * 8.6, 11.15, -14.3], 0.1, 0.02], [[s * 8.6, 10.75, -14.25], [0, 10.75, -14.25], 0.55, 0.022], [[0, 16.9, -27], [s * 8.0, 10.15, -27.3], 0.1, 0.02]);
      for (const bx of [2.6, 5.6]) ropes.push([[s * bx, 11, -14.1], [s * bx * 1.02, 2.9, -14.25], 0.0, 0.02]);
    }
    ropes.push([[0, 19, -14], [0, 0.2, -26.3], 0.6], [[0, 16.6, -27], [0, 3.6, -49], 0.5], [[0, 21, -14], [0, 16.8, -27], 0.4, 0.024], [[0, 13.5, -27], [0, -0.9, -40.5], 0.3]);
    const shrouds = [-1, 1].flatMap((s) => [quadGeo([s * 8.05, -0.75, -15.8], [s * 8.05, -0.75, -12.3], [s * 0.45, 10.4, -13.8], [s * 0.45, 10.4, -14.2]),
      quadGeo([s * 8.05, -0.75, -28.6], [s * 8.05, -0.75, -25.3], [s * 0.42, 9.6, -26.8], [s * 0.42, 9.6, -27.2]),
      quadGeo([s * 3.0, 11.4, -14.9], [s * 3.0, 11.4, -13.1], [s * 0.25, 18.2, -13.9], [s * 0.25, 18.2, -14.1])]);
    const jib = new THREE.BufferGeometry(); jib.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 15.6, -27.7, 0, 3.7, -48.6, 0.9, 2.2, -41, 0, -0.3, -38.6]), 3));
    jib.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0.5, 1, 1, 0.1, 0.5, 0.2, 0, 0]), 2)); jib.setIndex([0, 1, 2, 0, 2, 3]);
    return { qdL: rail([[-BEAM, -5], [-BEAM, 12]], 0), qdR: rail([[BEAM, -5], [BEAM, 12]], 0), qdF: rail([[-BEAM, -5], [BEAM, -5]], 0), qdB: rail([[-BEAM, 12], [BEAM, 12]], 0),
      mdRail: rail(mdOut, -1.8), hullM, mdOut, mastM, ropes: ropes.map(([a, b, s, r]) => ropeGeo(a, b, s, r ?? 0.026)), shrouds, jib,
      hullQD: stripGeo([[-BEAM, -5], [-BEAM, 12], [BEAM, 12], [BEAM, -5]], -9, 0, 4), hullMD: stripGeo(mdOut, -9, -1.8, 4), front: stripGeo([[-BEAM, -5], [BEAM, -5]], -1.8, 0, 4) };
  }, [T]);
  const flick = (s: number) => 0.82 + 0.18 * Math.sin(t * 17 + s) * Math.sin(t * 7.3 + s * 2.1);
  const F = flashAt(t), bolt = hash(F.n * 5.1), cdir = camera.getWorldDirection(new THREE.Vector3()), bth = Math.atan2(cdir.x, cdir.z) + (bolt - 0.5) * 0.7, bp: V3 = [Math.sin(bth) * 115, 36, Math.cos(bth) * 115];
  const rock: V3 = [0.028 * Math.sin(t * 0.83) + 0.01 * Math.sin(t * 1.9), 0, 0.045 * Math.sin(t * 0.61 + 0.7)];
  const sunP = (d: number, y: number): V3 => [SHIP_SUN.x * d, y, SHIP_SUN.z * d];
  const lanterns: V3[] = [[-7.75, 1.05, -4.75], [7.75, 1.05, -4.75], [-7.95, 1.05, 2.5], [7.95, 1.05, 2.5], [-7.95, 1.05, 8], [7.95, 1.05, 8]];
  const P = T.props;
  return (<group>
    {/* ---- the world beyond the ship rocks gently (sailing) */}
    <group rotation={rock}>
      <mesh renderOrder={-10}><sphereGeometry args={[392, 48, 24]} /><meshBasicMaterial map={T.sky} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} /></mesh>
      <Glow p={sunP(370, 12)} s={260} c="#ff6a30" o={0.45} /><Glow p={sunP(368, 8)} s={110} c="#ffb070" o={0.7} /><Glow p={sunP(366, 5)} s={34} c="#fff0c8" o={0.9} />
      <Ring map={T.haze} R={358} y0={-14} H={40} ro={-9} />
      <group rotation={[0, t * 0.006, 0]}><Ring map={T.clouds} R={150} y0={-3} H={95} ro={-8} /></group>
      {F.e > 0.08 ? (<>
        <mesh position={bp} rotation={[0, bth + Math.PI, 0]} renderOrder={-7}><planeGeometry args={[30, 96]} /><meshBasicMaterial map={T.bolts[F.n % 2 === 0 ? 0 : 1]} transparent opacity={Math.min(1, F.e * 1.4)} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh>
        <Glow p={[Math.sin(bth) * 140, 62, Math.cos(bth) * 140]} s={190} c="#9fb4ff" o={0.85 * Math.min(1, F.e)} /></>) : null}
      <ShipSea t={t} det={T.det} foam={T.foam} />
      <FogBand R={70} y={SEA_Y - 1} h={12} c="#4a6078" o={0.22} t={t} sp={0.004} />
      <FogBand R={140} y={SEA_Y - 1} h={22} c="#5a6a80" o={0.18} t={t} sp={-0.002} />
    </group>
    {/* ---- the ship itself (camera space is the deck) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 3.5]}><planeGeometry args={[16.4, 17]} /><meshBasicMaterial map={T.qd} fog={false} toneMapped={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.8, -22.5]}><planeGeometry args={[17, 35]} /><meshBasicMaterial map={T.md} transparent alphaTest={0.5} fog={false} toneMapped={false} /></mesh>
    {[G.qdL, G.qdR, G.qdF, G.qdB, G.mdRail].map((r, i) => <mesh key={i} geometry={r.geo}><meshBasicMaterial map={r.m} alphaTest={0.5} side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh>)}
    {[G.hullQD, G.hullMD, G.front].map((g, i) => <mesh key={i} geometry={g}><meshBasicMaterial map={G.hullM} side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh>)}
    {/* rail corner posts */}
    {([[-BEAM, -5], [BEAM, -5], [-BEAM, 12], [BEAM, 12]] as number[][]).map(([x, z], i) => <mesh key={i} position={[x, 0.6, z]}><boxGeometry args={[0.3, 1.2, 0.3]} /><meshBasicMaterial color="#3a2414" fog={false} /></mesh>)}
    {/* masts, tops, yards */}
    <mesh position={[0, 10, -14]}><cylinderGeometry args={[0.3, 0.44, 23.6, 24]} /><meshBasicMaterial map={G.mastM(23.6)} fog={false} toneMapped={false} /></mesh>
    <mesh position={[0, 8.6, -27]}><cylinderGeometry args={[0.27, 0.4, 20.8, 24]} /><meshBasicMaterial map={G.mastM(20.8)} fog={false} toneMapped={false} /></mesh>
    <mesh position={[0, 11.75, -14]}><cylinderGeometry args={[1.7, 1.5, 0.3, 24]} /><meshBasicMaterial color="#2e1c10" fog={false} /></mesh>
    <mesh position={[0, 10.7, -27]}><cylinderGeometry args={[1.5, 1.3, 0.28, 24]} /><meshBasicMaterial color="#2e1c10" fog={false} /></mesh>
    {([[11.1, -14.35, 17.8, 0.21], [18.45, -14.3, 12.2, 0.15], [10.15, -27.35, 16, 0.2], [16.75, -27.3, 11.2, 0.14]] as number[][]).map(([y, z, l, r], i) =>
      <mesh key={i} position={[0, y, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r * 0.6, r, l, 12]} /><meshBasicMaterial color="#3a2414" fog={false} /></mesh>)}
    <mesh position={[0, 0.9, -45]} rotation={[-1.22, 0, 0]}><cylinderGeometry args={[0.14, 0.3, 14, 14]} /><meshBasicMaterial map={G.mastM(14)} fog={false} toneMapped={false} /></mesh>
    {/* sails (canvas lit from behind by the sunset break, breathing in the wind) */}
    <Sail map={T.sailA} pos={[0, 10.85, -14.55]} wTop={16.8} wBot={17.4} h={7.95} belly={1.7} t={t} ph={0} />
    <Sail map={T.sailB} pos={[0, 18.2, -14.5]} wTop={11.4} wBot={16.2} h={6.85} belly={1.25} t={t} ph={1.3} />
    <Sail map={T.sailB} pos={[0, 9.9, -27.55]} wTop={15.2} wBot={15.8} h={7.4} belly={1.5} t={t} ph={2.1} />
    <Sail map={T.sailA} pos={[0, 16.5, -27.5]} wTop={10.2} wBot={14.4} h={6.2} belly={1.1} t={t} ph={3.0} />
    <mesh geometry={G.jib}><meshBasicMaterial map={T.sailB} side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh>
    {/* rigging */}
    {G.shrouds.map((g, i) => <mesh key={i} geometry={g}><meshBasicMaterial map={T.shroud} alphaTest={0.45} side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh>)}
    {G.ropes.map((g, i) => <mesh key={i} geometry={g}><meshBasicMaterial color="#1a110b" fog={false} /></mesh>)}
    {/* props on the quarterdeck */}
    <Card map={P.wheel} pos={[-4.6, 0, -3.2]} h={2.3} w={2.3} face={0.12} />
    <Card map={P.binnacle} pos={[-3.3, 0, -3.9]} h={1.45} />
    <Card map={P.barrels} pos={[-6.6, 0, -2.6]} h={2.0} />
    <Card map={P.crates} pos={[6.4, 0, -3.4]} h={2.2} />
    <Card map={P.chest} pos={[4.6, 0, -4.1]} h={0.95} w={1.9} />
    <Card map={P.bucket} pos={[6.9, 0, 1.8]} h={1.7} />
    <Card map={P.barrels} pos={[6.6, 0, 6.5]} h={2.0} />
    <Card map={P.sacks} pos={[-6.8, 0, 5.5]} h={1.05} w={2.1} />
    <Card map={P.bell} pos={[2.4, 0, -4.85]} h={1.5} />
    {/* props on the main deck below */}
    <Card map={P.longboat} pos={[0, -1.8, -19.5]} h={2.2} w={4.4} />
    <Card map={P.barrels} pos={[-5.5, -1.8, -8]} h={2.0} />
    <Card map={P.crates} pos={[5.2, -1.8, -9]} h={2.2} />
    <Card map={P.capstan} pos={[0, -1.8, -10.5]} h={1.5} />
    <Card map={P.sacks} pos={[-4.5, -1.8, -22]} h={1.05} w={2.1} />
    <Card map={P.barrels} pos={[5, -1.8, -23]} h={1.9} />
    {/* lanterns: cards + flickering glow + light pools */}
    {lanterns.map((p, i) => { const nk = sstep(1.5, 4.5, Math.hypot(p[0] - camera.position.x, p[1] - camera.position.y, p[2] - camera.position.z)); if (nk < 0.02) return null; return <React.Fragment key={i}><Card map={P.lantern} pos={[p[0], p[1] - 0.05, p[2]]} h={1.0} />
      <Glow p={[p[0] + 0.06, p[1] + 0.62, p[2]]} s={2.6 * flick(i)} c="#ff9a40" o={0.75 * nk} /><Glow p={[p[0] + 0.06, p[1] + 0.62, p[2]]} s={0.7 * flick(i)} c="#fff0c0" o={0.9 * nk} />
      <Pool p={[p[0] * 0.92, 0.015, p[2]]} s={4.5} c="#ff8a3a" o={0.16 * flick(i + 3) * nk} /></React.Fragment>; })}
    <Card map={P.lantern} pos={[0, 2.5, -13.5]} h={1.1} /><Glow p={[0.07, 3.2, -13.5]} s={3.4 * flick(9)} c="#ff9a40" o={0.75} /><Glow p={[0, 2.9, -26.5]} s={3.0 * flick(11)} c="#ff9a40" o={0.6} />
    <Card map={P.lantern} pos={[0, 1.0, 11.9]} h={1.4} /><Glow p={[0.08, 1.85, 11.9]} s={3.4 * flick(13)} c="#ff9a40" o={0.75} />
    {/* weather */}
    <Rain t={t} n={800} box={[[-14, -4, -26], [14, 14, 12]]} c="#9fb6cc" o={0.3} len={0.6} />
    <Rain t={t + 3.7} n={500} box={[[-30, -4, -70], [30, 22, -26]]} c="#8aa2b8" o={0.3} len={1.2} />
    <Spray t={t} n={260} />
    <Motes t={t} n={120} box={[[-9, 0.2, -8], [9, 4, 8]]} c="#cfe6ff" size={0.016} seed={21} />
    <Motes t={t} n={40} box={[[-8, 0.6, -6], [8, 3, 9]]} c="#ffb060" size={0.02} seed={23} />
    <FogBand R={12} y={-0.2} h={1.6} c="#7890a8" o={0.07} t={t} sp={0.012} />
    {F.e > 0.03 ? <mesh position={[camera.position.x, camera.position.y, camera.position.z]} renderOrder={999}><sphereGeometry args={[1.5, 16, 12]} />
      <meshBasicMaterial color="#b8c8ff" transparent opacity={0.13 * Math.min(1, F.e)} blending={THREE.AdditiveBlending} depthTest={false} depthWrite={false} side={THREE.BackSide} fog={false} /></mesh> : null}
  </group>);
};

// ================================================================== ISLAND  (treasure beach at golden sunset)
// Built in a "beach frame" rotated by ISL_YAW: the shore runs along local x at z = -S0, the sea is local -z.
// With the camera looking world -z, the frame shows the beach + jungle on the left and the sea + sun on the right.
const ISL_YAW = THREE.MathUtils.degToRad(-70), S0 = 4.8;
const SUN_TH = THREE.MathUtils.degToRad(230), F_SUN = 1 - 230 / 360;                 // local azimuth of the sun
const SUN_D: [number, number] = [Math.sin(SUN_TH), Math.cos(SUN_TH)];
const sandY = (x: number, z: number) => { const d = -z - S0, r = Math.hypot(x, z);
  let y = d < -1.2 ? 0 : Math.max(-1.3, -0.055 * (d + 1.2) - 0.02 * Math.max(0, d - 2));
  if (d < -1.2) y += 0.55 * sstep(13, 20, r) * sstep(-1.2, -5, d) + 0.07 * Math.sin(x * 0.7) * Math.sin(z * 0.5) * sstep(12, 16, r);
  return y; };
const iSky = () => tex(16, 1024, (g) => { g.fillStyle = vgrad(g, 0, 1024, [[0, "#121a44"], [0.18, "#262a66"], [0.31, "#4e3a7c"], [0.4, "#9a4c7c"], [0.45, "#d8664e"], [0.475, "#f88a48"], [0.492, "#ffb05c"], [0.5, "#ffc878"], [0.51, "#d87a50"], [1, "#2a1a30"]]); g.fillRect(0, 0, 16, 1024); });
const iHazeC = (th: number) => { const w = Math.pow(Math.max(0, Math.cos(th - SUN_TH)), 3); return mixc("#a86a8a", "#ffb070", w); };
const iHaze = () => tex(2048, 256, (g) => { for (let x = 0; x < 2048; x++) { const th = (1 - x / 2048) * TAU, c = iHazeC(th);
  g.fillStyle = vgrad(g, 0, 256, [[0, rgba(c, 0)], [0.5, rgba(c, 0)], [0.8, rgba(c, 0.75)], [0.9, rgba(c, 1)], [1, rgba(c, 1)]]); g.fillRect(x, 0, 1, 256); } }, true);
// sunset clouds ring (R 300, y 0..130)
const iClouds = () => tex(6144, 1024, (g) => blurWrap(g, 6144, 1024, 2.6, (q) => {
  const s = 0.414, Lw = 6144 / s, r = rng(811), xs = F_SUN * Lw; q.setTransform(s, 0, 0, 1, 0, 0);
  const dsun = (x: number) => { let d = x - xs; if (d > Lw / 2) d -= Lw; if (d < -Lw / 2) d += Lw; return d; };
  const near = (x: number) => Math.exp(-Math.pow(dsun(x) / (0.16 * Lw), 2));
  // high cirrus feathers
  for (let i = 0; i < 110; i++) { const x = r() * Lw, y = 120 + r() * 380, w = 300 + r() * 700, th = 4 + r() * 8, n0 = near(x), c = rgba(mixc("#c0709a", "#ffb888", n0), 0.25 + 0.35 * r());
    wrapX(Lw, x, w, (xx) => { q.strokeStyle = c; q.lineWidth = th; q.lineCap = "round"; q.beginPath(); q.moveTo(xx - w / 2, y + 20); q.quadraticCurveTo(xx, y - 30, xx + w / 2, y); q.stroke(); }); }
  // mid altocumulus field: soft little puff clusters
  for (let i = 0; i < 260; i++) { const x = r() * Lw, y = 560 + r() * 240, sz = 14 + r() * 26, n0 = near(x), lit = mixc("#e0849a", "#ffc890", n0), sh = mixc("#5e4278", "#9a5a72", n0);
    const pp = Array.from({ length: 5 }, () => [(r() - 0.5) * sz * 4, (r() - 0.5) * sz * 0.9, sz * (0.6 + r() * 0.6)]);
    wrapX(Lw, x, sz * 4, (xx) => { pp.forEach(([dx, dy, pr]) => { ell(q, xx + dx, y + dy + pr * 0.25, pr * 1.3, pr * 0.7); q.fillStyle = rgba(sh, 0.45); q.fill(); });
      pp.forEach(([dx, dy, pr]) => { ell(q, xx + dx + (dsun(xx) < 0 ? 1 : -1) * pr * 0.25, y + dy - pr * 0.1, pr * 0.9, pr * 0.45); q.fillStyle = rgba(lit, 0.5); q.fill(); }); }); }
  // towering cumulus banks (lit side faces the sun)
  for (let i = 0; i < 26; i++) { const x = r() * Lw, n0 = near(x); if (n0 > 0.6) continue; const yb = 900 + r() * 80, wd = 600 + r() * 900, ht = 200 + r() * 320;
    const puffs = Array.from({ length: 46 }, () => { const u = r(); return [x + (u - 0.5) * wd, yb - Math.sin(u * Math.PI) * ht * (0.3 + r() * 0.7), 40 + r() * 70 * Math.sin(u * Math.PI) + 20]; });
    const side = dsun(x) < 0 ? 1 : -1;
    wrapX(Lw, x, wd, (xx) => { const dx = xx - x;
      puffs.forEach(([px, py, pr]) => { ell(q, px + dx, py, pr, pr * 0.85); q.fillStyle = "#86587e"; q.fill(); });
      puffs.forEach(([px, py, pr]) => { ell(q, px + dx + side * pr * 0.28, py - pr * 0.2, pr * 0.72, pr * 0.62); q.fillStyle = "#c86a7a"; q.fill(); });
      puffs.forEach(([px, py, pr]) => { ell(q, px + dx + side * pr * 0.45, py - pr * 0.32, pr * 0.42, pr * 0.36); q.fillStyle = "#ffb488"; q.fill(); });
      q.fillStyle = vgrad(q, yb - 80, yb + 10, [[0, "rgba(90,50,90,0)"], [1, "rgba(90,50,90,0.9)"]]) as any; q.fillRect(xx - wd * 0.55, yb - 80, wd * 1.1, 90); }); }
  // long stratus streaks across the horizon, dark against the sun with gold rims
  for (let i = 0; i < 60; i++) { const x = r() * Lw, y = 905 + r() * 95, w = 400 + r() * 1200, th = 6 + r() * 14, n0 = near(x);
    const body = mixc("#7a4a72", "#5a2a48", n0), rim = rgba("#ffd080", 0.25 + 0.7 * n0);
    wrapX(Lw, x, w, (xx) => { ell(q, xx, y - 3, w / 2, th); q.fillStyle = rim; q.fill(); ell(q, xx, y + 2, w / 2 * 0.98, th * 0.85); q.fillStyle = body; q.fill(); }); }
}), true);
// distant land / islands ring (R 250, y -0.6..69.4)
const iFar = () => tex(6144, 1024, (g) => blurWrap(g, 6144, 1024, 2.2, (q) => {
  const s = 0.268, Lw = 6144 / s, Pm = 1024 / 70, r = rng(821); q.setTransform(s, 0, 0, 1, 0, 0); const Y = (m: number) => 1024 - (m + 0.6) * Pm;
  const fd = (x: number) => { const f = x / Lw; return Math.min(f, 1 - f); };
  // mountain ranges behind the jungle (land side, |f| < 0.31)
  const layers: [number, number, number, string][] = [[46, 16, 31, "#6a4c80"], [30, 12, 37, "#5a4a72"], [18, 8, 43, "#4a4864"]];
  layers.forEach(([b, a, sd, c]) => { const f = ridge(Lw, sd, Y(b), a * Pm);
    q.beginPath(); q.moveTo(0, 1024); for (let x = 0; x <= Lw; x += 20) { const m = sstep(0.33, 0.27, fd(x)); q.lineTo(x, 1024 - (1024 - f(x)) * m); } q.lineTo(Lw, 1024); q.closePath();
    q.fillStyle = vgrad(q, Y(b + a), 1024, [[0, c], [0.7, mixc(c, "#e8a088", 0.45)], [1, mixc(c, "#ffc090", 0.6)]]); q.fill(); });
  // a big volcano on the land side with a smoke plume
  const volcano = (cx: number, w: number, h: number, c: string, plume: boolean) => {
    const top = Y(h), bw = w * Pm;
    q.beginPath(); q.moveTo(cx - bw, Y(0)); q.quadraticCurveTo(cx - bw * 0.35, Y(h * 0.25), cx - bw * 0.1, top); q.lineTo(cx + bw * 0.08, top + 4); q.quadraticCurveTo(cx + bw * 0.35, Y(h * 0.25), cx + bw, Y(0)); q.closePath();
    q.fillStyle = vgrad(q, top, Y(0), [[0, c], [0.75, mixc(c, "#e8a088", 0.4)], [1, mixc(c, "#ffc090", 0.6)]]); q.fill();
    q.save(); q.clip(); q.fillStyle = lin(q, cx, 0, cx + bw, 0, [[0, "rgba(255,170,110,0)"], [0.15, "rgba(255,170,110,0.45)"], [1, "rgba(255,170,110,0)"]]) as any; q.fillRect(cx, top, bw, Y(0) - top); q.restore();
    glowR(q, cx, top + 6, bw * 0.12, "#ff7a3a", 0.6);
    if (plume) for (let k = 0; k < 26; k++) { const u = k / 26, px = cx + Math.sin(u * 3) * bw * 0.12 + u * bw * 0.5, py = top - u * h * 1.6 * Pm, pr = bw * (0.05 + u * 0.14);
      ell(q, px, py, pr, pr * 0.7); q.fillStyle = rgba(mixc("#8a6a8a", "#c8a0a8", u), 0.35 * (1 - u * 0.6)); q.fill(); } };
  volcano(0.205 * Lw, 70, 62, "#5e4676", true);
  volcano(0.86 * Lw, 60, 50, "#62487a", false);
  // islands on the sea horizon: a volcanic island behind the cast + islets
  volcano(0.335 * Lw, 64, 24, "#6e5280", true);
  ([[0.405, 16, 6], [0.455, 26, 3.2], [0.585, 5, 9], [0.6, 3.5, 6], [0.645, 22, 4.5], [0.53, 12, 2.4]] as number[][]).forEach(([f, w, h]) => {
    const cx = f * Lw, bw = w * Pm; q.beginPath(); q.moveTo(cx - bw, Y(0)); q.bezierCurveTo(cx - bw * 0.6, Y(h * 1.1), cx + bw * 0.4, Y(h * 1.15), cx + bw, Y(0)); q.closePath();
    q.fillStyle = vgrad(q, Y(h), Y(0), [[0, "#6a5078"], [1, "#d0907e"]]); q.fill();
    if (w > 10) for (let k = 0; k < 4; k++) { const px = cx + (r() - 0.5) * bw, py = Y(h * 0.9); q.strokeStyle = "#5a4268"; q.lineWidth = 6; q.beginPath(); q.moveTo(px, py); q.lineTo(px + 10, py - 90); q.stroke();
      for (let j = 0; j < 6; j++) { q.beginPath(); q.ellipse(px + 10 + Math.cos(j) * 30, py - 92 + Math.abs(Math.sin(j)) * 10, 36, 8, j, 0, TAU); q.fillStyle = "#5a4268"; q.fill(); } } });
  q.fillStyle = vgrad(q, Y(10), 1024, [[0, "rgba(255,190,140,0)"], [1, "rgba(255,190,140,0.55)"]]) as any; q.fillRect(0, Y(10), Lw, 1024 - Y(10));
}), true);
// jungle edge ring (R 20, y -0.6..13.4)
const leafBlob = (q: G, x: number, y: number, rad: number, lf: number, seed: number) => {
  const r = rng(seed), back = mixc("#0e231d", "#2e5226", lf), lit = mixc("#e8a048", "#c8c050", lf), mid = mixc("#163428", "#5a7a2e", lf);
  const leaf = (lx: number, ly: number, L: number, a: number, c: string, ink: boolean) => { q.save(); q.translate(lx, ly); q.rotate(a); q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(L * 0.5, -L * 0.28, L, 0); q.quadraticCurveTo(L * 0.5, L * 0.28, 0, 0);
    q.fillStyle = c; q.fill(); if (ink) { q.strokeStyle = rgba("#2e1f1a", 0.5); q.lineWidth = 1.5; q.stroke(); } q.restore(); };
  // silhouette: core + leaves sticking out of the edge
  q.fillStyle = back; ell(q, x, y, rad * 0.85, rad * 0.68); q.fill();
  for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU + r() * 0.2, L = rad * (0.35 + r() * 0.3); leaf(x + Math.cos(a) * rad * 0.62, y + Math.sin(a) * rad * 0.5, L, a + (r() - 0.5) * 0.6, back, true); }
  if (lf < 0.5) { for (let k = 0; k < 9; k++) { const a = -Math.PI * (0.15 + 0.7 * r()), L = rad * (0.3 + r() * 0.25); leaf(x + Math.cos(a) * rad * 0.66, y + Math.sin(a) * rad * 0.54, L, a, rgba(lit, 0.55 + 0.3 * r()), false); } }
  else { for (let k = 0; k < 14; k++) { const a = r() * TAU, d = r() * rad * 0.55, L = rad * (0.3 + r() * 0.25); leaf(x + Math.cos(a) * d - rad * 0.1, y + Math.sin(a) * d * 0.8 - rad * 0.15, L, a, k % 3 ? mid : rgba(lit, 0.8), true); } }
};
const palmSil = (q: G, x: number, base: number, h: number, lean: number, lf: number, r: () => number, Pm: number) => {
  const tx = x + lean, ty = base - h; const dark = mixc("#1a1a1a", "#3a2a1e", lf);
  q.lineCap = "round"; q.strokeStyle = INK; q.lineWidth = 0.32 * Pm; q.beginPath(); q.moveTo(x, base); q.quadraticCurveTo(x + lean * 0.2, base - h * 0.5, tx, ty); q.stroke();
  q.strokeStyle = dark; q.lineWidth = 0.24 * Pm; q.stroke(); q.strokeStyle = rgba("#ffb050", 0.6 * (1 - lf)); q.lineWidth = 0.05 * Pm; q.beginPath(); q.moveTo(x + 0.1 * Pm, base); q.quadraticCurveTo(x + lean * 0.2 + 0.1 * Pm, base - h * 0.5, tx + 0.1 * Pm, ty); q.stroke();
  for (let k = 0; k < 9; k++) { const a = -Math.PI + (k / 8) * Math.PI + (r() - 0.5) * 0.3, L = (2.2 + r() * 1.2) * Pm, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.4 + L * 0.35;
    q.strokeStyle = mixc("#12261a", "#3e6a2a", lf); q.lineWidth = 0.12 * Pm; q.beginPath(); q.moveTo(tx, ty); q.quadraticCurveTo(tx + Math.cos(a) * L * 0.5, ty - L * 0.25, ex, ey); q.stroke();
    for (let s = 1; s < 10; s++) { const u = s / 10, px = tx + (ex - tx) * u, py = ty + (ey - ty) * u - Math.sin(u * Math.PI) * L * 0.22, ll = (1 - u * 0.5) * 0.6 * Pm;
      q.lineWidth = 0.07 * Pm; q.beginPath(); q.moveTo(px, py); q.lineTo(px - ll * 0.3, py + ll); q.moveTo(px, py); q.lineTo(px + ll * 0.3, py + ll); q.stroke(); } }
};
const JVW = 9910;   // virtual full-circle width; only the land arc f 0.69..1.31 is kept (sharper jungle)
const iJungle = () => tex(6144, 1536, (g0) => { const vc = C2(JVW, 1536); blurWrap(vc.getContext("2d")!, JVW, 1536, 1.0, (q) => {
  const s = 0.446 * JVW / 6144, Lw = 6144 / 0.446, Pm = 1536 / 14, r = rng(831); q.setTransform(s, 0, 0, 1, 0, 0); const Y = (m: number) => 1536 - (m + 0.6) * Pm;
  const fOf = (x: number) => ((x / Lw) % 1 + 1) % 1, fd = (x: number) => { const f = fOf(x); return Math.min(f, 1 - f); };
  const lfOf = (x: number) => (1 - Math.cos(TAU * (fOf(x) - F_SUN))) / 2;
  const canopy = (x: number) => 3.2 + 6.2 * sstep(0.29, 0.1, fd(x)) + 1.0 * Math.sin(x / 300) + 0.6 * Math.sin(x / 97 + 1);
  const land = (x: number) => fd(x) <= 0.29;
  // back hazy layer
  for (let x = 0; x < Lw; x += 70 + r() * 60) { if (!land(x)) continue; const h = canopy(x) + 1.2, rad = (1.4 + r() * 1.2) * Pm, lf = lfOf(x), c = rgba(mixc(mixc("#2a4a46", "#7a8a5a", lf), "#e0a080", 0.35), 0.95);
    wrapX(Lw, x, rad, (xx) => { ell(q, xx, Y(h), rad, rad * 0.8); q.fillStyle = c; q.fill(); }); q.fillStyle = rgba(mixc("#2a4a46", "#6a7a50", lf), 0.95); wrapX(Lw, x, 60, (xx) => q.fillRect(xx - 60, Y(h), 120, Y(0) - Y(h) + 300)); }
  // tall palms poking out of the canopy
  for (let x = 0; x < Lw; x += 260 + r() * 400) { if (!land(x) || fd(x) > 0.27) continue; const h = canopy(x) + 2 + r() * 3.5, lean = (r() - 0.5) * 2.2 * Pm, lf = lfOf(x), sd = r() * 1000;
    wrapX(Lw, x, 4 * Pm, (xx) => palmSil(q, xx, Y(0.5), h * Pm, lean, lf, rng(sd), Pm)); }
  // canopy body
  for (let x = 0; x < Lw; x += 55 + r() * 50) { if (!land(x)) continue; const h = canopy(x) - r() * 1.2, rad = (0.9 + r() * 1.1) * Pm, lf = lfOf(x), sd = Math.floor(r() * 1e4);
    wrapX(Lw, x, rad, (xx) => leafBlob(q, xx, Y(h), rad, lf, sd)); }
  // understory: dark trunks, vines, then warm mist
  for (let x = 0; x < Lw; x += 90 + r() * 140) { if (!land(x)) continue; const h = canopy(x) - 1, w = (0.16 + r() * 0.2) * Pm, lf = lfOf(x), sw = (r() - 0.5) * 60;
    wrapX(Lw, x, 100, (xx) => { q.fillStyle = mixc("#140e10", "#3a2a22", lf); q.beginPath(); q.moveTo(xx - w, Y(0)); q.quadraticCurveTo(xx + sw, Y(h * 0.5), xx - w * 0.5, Y(h)); q.lineTo(xx + w * 0.5, Y(h)); q.quadraticCurveTo(xx + sw + w, Y(h * 0.5), xx + w, Y(0)); q.closePath(); q.fill(); }); }
  for (let i = 0; i < 160; i++) { const x = r() * Lw; if (!land(x)) continue; const y0 = Y(canopy(x) - 0.6), len = (1.5 + r() * 4) * Pm, sw = (r() - 0.5) * 50;
    wrapX(Lw, x, 60, (xx) => { q.strokeStyle = "#1a3020"; q.lineWidth = 4; q.beginPath(); q.moveTo(xx, y0); q.bezierCurveTo(xx + sw, y0 + len * 0.4, xx - sw, y0 + len * 0.7, xx + sw * 0.3, y0 + len); q.stroke();
      for (let k = 0; k < len / 28; k++) { q.fillStyle = k % 2 ? "#2e5a2a" : "#3e7030"; ell(q, xx + sw * 0.3 * Math.sin(k) + (k % 2 ? 9 : -9), y0 + k * 28, 10, 5, k % 2 ? 0.6 : -0.6); q.fill(); } }); }
  q.fillStyle = vgrad(q, Y(4.5), Y(0.2), [[0, "rgba(255,190,130,0)"], [0.6, "rgba(255,180,120,0.42)"], [1, "rgba(255,170,110,0.55)"]]) as any;
  for (let x = 0; x < Lw; x += 40) if (land(x)) q.fillRect(x, Y(4.5), 41, Y(0.2) - Y(4.5));
  // headland rocks at both ends (they run out into the sea)
  [0.29, 0.71].forEach((fc, j) => { const dir = j === 0 ? 1 : -1;
    for (let k = 0; k < 16; k++) { const u = k / 15, f = fc + dir * (u * 0.045 - 0.025), x = f * Lw, h = (3.0 * (1 - u) + 0.5) * (0.7 + r() * 0.5), w = (1.2 + r() * 1.6) * Pm, lf = lfOf(x);
      if (u > 0.75 && r() < 0.4) continue;
      const pk = Array.from({ length: 7 }, (_, j) => { const u2 = j / 6; return [x - w + 2 * w * u2, Y(h * Math.pow(Math.sin(Math.PI * (0.08 + u2 * 0.84)), 0.6) * (0.75 + r() * 0.35))]; });
      q.beginPath(); q.moveTo(x - w, Y(-0.4)); pk.forEach(([px, py]) => q.lineTo(px, py)); q.lineTo(x + w, Y(-0.4)); q.closePath();
      inked(q, vgrad(q, Y(h), Y(0), [[0, mixc("#5a4250", "#a8806a", lf)], [1, mixc("#24161e", "#4a3430", lf)]]), 3.5);
      q.save(); q.clip(); q.strokeStyle = "rgba(20,10,20,0.35)"; q.lineWidth = 3; for (let st = 0; st < 7; st++) { const yy = Y(h * (0.15 + st * 0.13)); q.beginPath(); q.moveTo(x - w, yy + 10); q.quadraticCurveTo(x, yy - 14 + st * 3, x + w, yy + 6); q.stroke(); }
      for (let st = 0; st < 5; st++) { const cx2 = x + (r() - 0.5) * w * 1.4; q.beginPath(); q.moveTo(cx2, Y(h)); q.lineTo(cx2 + (r() - 0.5) * 30, Y(h * 0.4)); q.strokeStyle = "rgba(20,10,20,0.3)"; q.lineWidth = 2.5; q.stroke(); }
      q.fillStyle = rgba(mixc("#7a6a8a", "#e0a070", lf), 0.35); q.beginPath(); q.ellipse(x - w * 0.35, Y(h * 0.8), w * 0.35, h * Pm * 0.18, -0.4, 0, TAU); q.fill(); q.restore();
      q.save(); q.clip(); q.fillStyle = rgba("#ffb060", 0.55 * (1 - lf)); q.fillRect(x + w * 0.5, Y(h + 1), w * 0.6, (h + 1.5) * Pm); q.fillStyle = "rgba(240,250,255,0.35)"; q.fillRect(x - w, Y(0.25), 2 * w, 0.25 * Pm); q.restore();
      if (u < 0.65) for (let b = 0; b < 3; b++) leafBlob(q, x + (b - 1) * w * 0.55, Y(h * (b === 1 ? 1.0 : 0.8)), (0.5 + 0.3 * r()) * Pm, Math.min(1, lf + 0.2), k * 7 + b + j * 100);
      if (k === 3 || k === 7) palmSil(q, x, Y(h - 0.2), (3 + r() * 2) * Pm, dir * 1.5 * Pm, lf, rng(k + j * 50), Pm); } });
  // bushes, ferns, flowers along the front edge
  for (let x = 0; x < Lw; x += 40 + r() * 50) { if (!land(x) || fd(x) > 0.27) continue; const rad = (0.4 + r() * 0.6) * Pm, lf = lfOf(x), sd = Math.floor(r() * 1e4), flower = r() < 0.18, fy = 0.3 + r() * 0.7;
    wrapX(Lw, x, rad, (xx) => { leafBlob(q, xx, Y(fy), rad, Math.min(1, lf + 0.15), sd); if (flower) for (let k = 0; k < 4; k++) { const a = k * 1.7 + sd; ell(q, xx + Math.cos(a) * rad * 0.5, Y(fy) + Math.sin(a) * rad * 0.35, 9, 8); inked(q, k % 2 ? "#ff4a4a" : "#ff7a3a", 2); } }); }
  // beach grass tufts at the bottom
  for (let x = 0; x < Lw; x += 10 + r() * 22) { if (!land(x)) continue; const h = (0.25 + r() * 0.4) * Pm, c = r() < 0.5 ? "#8a8a3a" : "#5a7a32";
    wrapX(Lw, x, 30, (xx) => { q.strokeStyle = c; q.lineWidth = 3; for (let k = -2; k <= 2; k++) { q.beginPath(); q.moveTo(xx, Y(0.35)); q.quadraticCurveTo(xx + k * 5, Y(0.35) - h * 0.6, xx + k * 14, Y(0.35) - h); q.stroke(); } }); }
  q.fillStyle = "#b8804a"; for (let x = 0; x < Lw; x += 40) if (land(x)) q.fillRect(x, Y(0.42), 41, 1536 - Y(0.42));
  }); g0.drawImage(vc, 0.69 * JVW, 0, 0.31 * JVW, 1536, 0, 0, 3072, 1536); g0.drawImage(vc, 0, 0, 0.31 * JVW, 1536, 3072, 0, 3072, 1536); });
const Arc: React.FC<{ map: THREE.Texture; R: number; y0: number; H: number; f0: number; f1: number; ro?: number }> = ({ map, R, y0, H, f0, f1, ro = 0 }) => {
  const m = useMemo(() => { const t = map.clone(); t.repeat.set(-1, 1); t.offset.set(1, 0); t.needsUpdate = true; return t; }, [map]);
  return <mesh position={[0, y0 + H / 2, 0]} renderOrder={ro}><cylinderGeometry args={[R, R, H, 160, 1, true, (1 - f1) * TAU, (f1 - f0) * TAU]} />
    <meshBasicMaterial map={m} side={THREE.BackSide} transparent alphaTest={0.004} fog={false} toneMapped={false} /></mesh>;
};
// beach sand (local frame, 56 x 56 m)
const SP = 4096 / 56;
const iSand = () => tex(4096, 4096, (g) => {
  const S = 4096, P = SP, r = rng(841); const X = (x: number) => (x + 28) * P, Z = (z: number) => (z + 28) * P, shore = Z(-S0);
  g.fillStyle = vgrad(g, 0, S, [[0, "#6a8a72"], [Z(-12) / S, "#b0a070"], [(shore - 0.3 * P) / S, "#d6b47c"], [shore / S, "#8a5a3c"], [(shore + 1.8 * P) / S, "#a8703e"], [(shore + 2.6 * P) / S, "#d09656"], [(shore + 12 * P) / S, "#c88850"], [1, "#9a6a40"]]); g.fillRect(0, 0, S, S);
  // underwater ripples / caustics
  g.strokeStyle = "rgba(255,240,200,0.25)"; g.lineWidth = 3; for (let i = 0; i < 700; i++) { const x = r() * S, y = r() * (shore - 10); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 10, x + 45, y + (r() - 0.5) * 8); g.stroke(); }
  // grain
  for (let i = 0; i < 90000; i++) { const y = r() * S; g.fillStyle = r() < 0.5 ? "rgba(90,50,24,0.22)" : "rgba(255,230,180,0.25)"; g.fillRect(r() * S, y, 2 + r() * 2, 2 + r() * 2); }
  // wind ripples on dry sand: lit (sun side) / shaded edges
  for (let i = 0; i < 1800; i++) { const x = r() * S, y = shore + 2 * P + r() * (S - shore); g.fillStyle = r() < 0.5 ? "rgba(120,60,40,0.05)" : "rgba(255,220,160,0.06)"; ell(g, x, y, 40 + r() * 120, 20 + r() * 60, r() * 3); g.fill(); }
  for (let i = 0; i < 900; i++) { const x = r() * S, y = shore + 2.4 * P + r() * (S - shore), w = 14 + r() * 30; if (Math.hypot(x - X(0), y - Z(0)) < 2.5 * P && r() < 0.6) continue;
    const cv = (r() - 0.5) * 30; g.lineWidth = 2; g.strokeStyle = "rgba(110,60,50,0.06)"; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + cv, x + w, y); g.stroke();
    g.strokeStyle = "rgba(255,214,150,0.08)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - w, y - 4); g.quadraticCurveTo(x, y + cv - 4, x + w, y - 4); g.stroke(); }
  // wet band: glossy, reflecting the sunset sky; lace of dried foam
  g.fillStyle = vgrad(g, shore, shore + 2 * P, [[0, "rgba(255,170,120,0.35)"], [0.5, "rgba(170,110,140,0.2)"], [1, "rgba(255,170,120,0)"]]) as any; g.fillRect(0, shore, S, 2 * P);
  for (let i = 0; i < 260; i++) { const x = r() * S, y = shore + r() * 1.7 * P; g.fillStyle = "rgba(255,200,160,0.18)"; ell(g, x, y, 30 + r() * 120, 3 + r() * 5); g.fill(); }
  for (let k = 0; k < 3; k++) { const yb = shore + (0.5 + k * 0.55) * P; g.strokeStyle = `rgba(255,245,230,${0.35 - k * 0.08})`; g.lineWidth = 3;
    g.beginPath(); for (let x = 0; x <= S; x += 12) { const y = yb + Math.sin(x / 70 + k * 2) * 9 + Math.sin(x / 23 + k) * 4; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  // seaweed along the tide line
  for (let i = 0; i < 45; i++) { const x = r() * S, y = shore + (1.7 + r() * 0.5) * P, c = r() < 0.5 ? "rgba(70,60,30,0.75)" : "rgba(90,60,30,0.7)";
    for (let k = 0; k < 5; k++) { const a = r() * TAU, l = 12 + r() * 22; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4 - 8, x + Math.cos(a + 0.8) * l * 1.3, y + Math.sin(a + 0.8) * l * 0.5); g.stroke(); } }
  // long palm shadows stretching away from the sun
  const shDir: [number, number] = [-SUN_D[0], -SUN_D[1]];
  ISL_PROPS.filter((p) => p.k.startsWith("palm")).forEach((p) => { const x0 = X(p.x), y0 = Z(p.z), L = p.h * 2.4 * P, ex = x0 + shDir[0] * L, ey = y0 + shDir[1] * L;
    g.strokeStyle = "rgba(70,30,60,0.32)"; g.lineWidth = 0.28 * P; g.lineCap = "round"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(ex, ey); g.stroke();
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; g.fillStyle = "rgba(70,30,60,0.22)"; ell(g, ex + Math.cos(a) * 1.4 * P, ey + Math.sin(a) * 0.9 * P, 1.3 * P, 0.28 * P, a); g.fill(); } });
  // contact shadows of the other props
  ISL_PROPS.forEach((p) => { const gr = g.createRadialGradient(X(p.x), Z(p.z), 0, X(p.x), Z(p.z), (p.w ?? p.h / 2) * 0.55 * P); gr.addColorStop(0, "rgba(60,26,30,0.55)"); gr.addColorStop(1, "rgba(60,26,30,0)");
    g.fillStyle = gr; g.fillRect(X(p.x) - 4 * P, Z(p.z) - 4 * P, 8 * P, 8 * P); });
  // footprints: from the water up to the X, then off to the jungle
  const steps: number[][] = []; const path = [[-6.5, -6.0], [-5.2, -4.4], [-3.6, -3.0], [-2.4, -2.5], [-1.2, -1.2], [0.5, 1.8], [2.6, 5.2], [3.4, 9.0]];
  for (let i = 0; i < path.length - 1; i++) { const [ax, az] = path[i], [bx, bz] = path[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 0.36);
    for (let k = 0; k < n; k++) { const u = k / n; steps.push([ax + (bx - ax) * u, az + (bz - az) * u, Math.atan2(bz - az, bx - ax)]); } }
  steps.forEach(([x, z, a], i) => { if (Math.hypot(x - ISL_X[0], z - ISL_X[1]) < 0.9) return; const s = i % 2 ? 1 : -1, px = X(x - Math.sin(a) * 0.11 * s), py = Z(z + Math.cos(a) * 0.11 * s), wet = -z - S0 > -0.4;
    g.save(); g.translate(px, py); g.rotate(a); ell(g, 0, 0, 0.14 * P, 0.06 * P); g.fillStyle = wet ? "rgba(150,110,140,0.6)" : "rgba(110,60,50,0.45)"; g.fill();
    ell(g, 0.02 * P, 0.015 * P, 0.12 * P, 0.045 * P); g.fillStyle = wet ? "rgba(255,190,150,0.45)" : "rgba(150,90,60,0.35)"; g.fill();
    g.strokeStyle = "rgba(255,220,170,0.45)"; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 0.14 * P, 0.06 * P, 0, 0.3, 2.6); g.stroke(); g.restore(); });
  // shells, starfish, pebbles, coconuts, a crab
  const shell = (x: number, y: number, s: number, a: number, kind: number) => { g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = "rgba(60,26,30,0.35)"; ell(g, s * 0.25, s * 0.2, s, s * 0.75); g.fill();
    if (kind === 0) { g.beginPath(); g.moveTo(0, s * 0.6); g.arc(0, s * 0.6, s * 1.1, -2.4, -0.74); g.closePath(); inked(g, lin(g, -s, 0, s, 0, [[0, "#f2c8b0"], [1, "#ff9a8a"]]), 2); g.strokeStyle = "rgba(160,80,70,0.6)"; g.lineWidth = 1.5; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0, s * 0.6); g.lineTo(Math.sin(k * 0.24) * s * 1.05, s * 0.6 - Math.cos(k * 0.24) * s * 1.05); g.stroke(); } }
    else if (kind === 1) { g.beginPath(); for (let k = 0; k < 10; k++) { const aa = (k / 10) * TAU, d = k % 2 ? s * 0.4 : s; g.lineTo(Math.cos(aa) * d, Math.sin(aa) * d); } g.closePath(); inked(g, lin(g, -s, -s, s, s, [[0, "#ffa060"], [1, "#e0502a"]]), 2); g.fillStyle = "#ffe0b0"; for (let k = 0; k < 5; k++) { const aa = (k / 5) * TAU; g.beginPath(); g.arc(Math.cos(aa) * s * 0.5, Math.sin(aa) * s * 0.5, 2.5, 0, TAU); g.fill(); } }
    else if (kind === 2) { ell(g, 0, 0, s * 0.9, s * 0.5); inked(g, lin(g, 0, -s, 0, s, [[0, "#fff4e0"], [1, "#d8b090"]]), 2); g.strokeStyle = "rgba(120,80,60,0.6)"; g.lineWidth = 1.5; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(-s * 0.2, 0, s * (0.2 + k * 0.15), -1.2, 1.2); g.stroke(); } }
    else if (kind === 3) { ell(g, 0, 0, s * 0.55, s * 0.5); inked(g, lin(g, -s, -s, s, s, [[0, "#9a9aa8"], [1, "#4a4a5a"]]), 2); g.fillStyle = "rgba(255,210,160,0.5)"; ell(g, s * 0.15, -s * 0.15, s * 0.2, s * 0.12); g.fill(); }
    else { ell(g, 0, 0, s * 0.8, s * 0.7); inked(g, lin(g, -s, -s, s, s, [[0, "#8a5a30"], [1, "#3a2414"]]), 2.5); g.strokeStyle = "rgba(30,16,8,0.6)"; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-s * 0.6, -s * 0.4 + k * s * 0.2); g.lineTo(s * 0.6, -s * 0.5 + k * s * 0.22); g.stroke(); } }
    g.restore(); };
  for (let i = 0; i < 140; i++) { const x = (r() - 0.5) * 40, zz = Math.min(12, -S0 + 0.35 + Math.pow(r(), 1.6) * 15); if (Math.hypot(x, zz) < 3.6 || Math.hypot(x, zz) > 19) continue;
    shell(X(x), Z(zz), (0.06 + r() * 0.06) * P, r() * TAU, i % 9 === 0 ? 1 : i % 4 === 0 ? 2 : i % 3 === 0 ? 0 : 3); }
  [[-9.6, 1.9], [-10.9, 1.2], [-12.0, 5.0], [2.6, 9.6], [6.4, 9.4]].forEach(([x, z]) => shell(X(x), Z(z), 0.13 * P, r() * 3, 4));
  ((cx: number, cy: number) => { g.save(); g.translate(cx, cy); const s = 0.12 * P; g.fillStyle = "rgba(60,26,30,0.4)"; ell(g, s * 0.3, s * 0.3, s * 1.3, s * 0.8); g.fill();
    g.strokeStyle = INK; g.lineWidth = 4; for (let k = -1; k <= 1; k += 2) for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(k * s * 0.5, j * s * 0.25 - s * 0.1); g.lineTo(k * s * 1.2, j * s * 0.35); g.stroke(); }
    ell(g, 0, 0, s, s * 0.7); inked(g, lin(g, 0, -s, 0, s, [[0, "#ff6a40"], [1, "#b8301e"]]), 3); [[-0.7, -0.9], [0.7, -0.9]].forEach(([a, b]) => { ell(g, a * s, b * s * 0.8, s * 0.35, s * 0.28); inked(g, "#e8452a", 2.5); });
    [-0.25, 0.25].forEach((a) => { g.beginPath(); g.arc(a * s, -s * 0.55, s * 0.12, 0, TAU); g.fillStyle = "#fff"; g.fill(); g.beginPath(); g.arc(a * s, -s * 0.55, s * 0.05, 0, TAU); g.fillStyle = INK; g.fill(); }); g.restore(); })(X(-2.8), Z(-S0 + 0.9));
  // THE X: two lines of stones on the sand, a little dug sand around
  const [xX, xZ] = ISL_X; glowR(g, X(xX), Z(xZ), 1.3 * P, "#8a5a3a", 0.35);
  for (const a of [Math.PI / 4 + 0.62, -Math.PI / 4 + 0.62]) for (let k = -4; k <= 4; k++) { const sx = X(xX + Math.cos(a) * k * 0.19 + (r() - 0.5) * 0.04), sy = Z(xZ + Math.sin(a) * k * 0.19 + (r() - 0.5) * 0.04), s = (0.08 + r() * 0.04) * P;
    g.fillStyle = "rgba(50,20,30,0.45)"; ell(g, sx + s * 0.4, sy + s * 0.35, s * 1.05, s * 0.8); g.fill();
    ell(g, sx, sy, s, s * 0.8, r()); inked(g, lin(g, sx - s, sy - s, sx + s, sy + s, [[0, "#d8d0c8"], [0.5, "#8a8494"], [1, "#4a4456"]]), 3);
    g.fillStyle = "rgba(255,200,150,0.55)"; ell(g, sx - s * 0.3, sy - s * 0.3, s * 0.35, s * 0.2); g.fill(); }
  // grass, beach vine and darker sand near the jungle
  for (let i = 0; i < 900; i++) { const a = r() * TAU, rr2 = 14 + r() * 8, x = Math.sin(a) * rr2, z = Math.cos(a) * rr2; if (-z - S0 > -2.5) continue; const px = X(x), py = Z(z), h = (0.15 + r() * 0.25) * P;
    g.strokeStyle = r() < 0.5 ? "#7a7a32" : "#4e6e2c"; g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + k * 4, py - h * 0.6, px + k * 10, py - h); g.stroke(); } }
  for (let i = 0; i < 40; i++) { let x = (r() - 0.5) * 34, z = 4 + r() * 16; if (Math.hypot(x, z) < 12) continue; let px = X(x), py = Z(z);
    g.strokeStyle = "#3e6a2a"; g.lineWidth = 4; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 12; k++) { px += (r() - 0.5) * 40; py += (r() - 0.6) * 30; g.lineTo(px, py);
      g.fillStyle = "#4e8a34"; ell(g, px, py, 10, 7, k); g.fill(); if (k % 4 === 0) { g.fillStyle = "#ff8ac0"; ell(g, px + 6, py, 6, 6); g.fill(); } } g.stroke(); }
  const ao = g.createRadialGradient(X(0), Z(0), 13 * P, X(0), Z(0), 24 * P); ao.addColorStop(0, "rgba(40,20,30,0)"); ao.addColorStop(1, "rgba(40,20,30,0.45)"); g.fillStyle = ao;
  g.fillRect(0, shore + 1.5 * P, S, S - shore);
  g.globalCompositeOperation = "lighter"; glowR(g, X(-6), Z(-S0 - 0.3), 10 * P, "#ff9a50", 0.12); g.globalCompositeOperation = "source-over";
});
const iWaterDet = () => tile2(1024, 1024, 1.0, (q) => { const r = rng(851); q.fillStyle = "#e6f0ee"; q.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 520; i++) { const x = r() * 1024, y = r() * 1024, w = 20 + r() * 60; q.strokeStyle = r() < 0.7 ? "rgba(20,80,90,0.28)" : "rgba(255,255,255,0.5)"; q.lineWidth = 2 + r() * 3;
    q.beginPath(); q.moveTo(x - w, y); q.quadraticCurveTo(x, y - 6 - r() * 6, x + w, y); q.stroke(); } });
const iFoam = (seed: number, line: boolean) => tex(1024, 256, (g) => blurred(g, 1024, 256, 1.2, (q) => { const r = rng(seed);
  const fade = (x: number) => Math.min(1, x / 140, (1024 - x) / 140);
  for (let x = 0; x < 1024; x += 3) { const a = fade(x); if (a <= 0) continue; const y = 190 + Math.sin(x / 40) * 8 + Math.sin(x / 13) * 4;
    q.fillStyle = `rgba(255,255,255,${0.85 * a})`; q.fillRect(x, y - (line ? 18 : 10), 3.5, line ? 26 : 16);
    for (let k = 0; k < 4; k++) if (r() < 0.6) { q.fillStyle = `rgba(255,255,255,${(0.3 + r() * 0.4) * a})`; ell(q, x, y - 20 - r() * 120 * (line ? 0.5 : 1), 2 + r() * 6, 1.5 + r() * 3); q.fill(); } }
  if (!line) for (let i = 0; i < 160; i++) { const x = 60 + r() * 900, y = 60 + r() * 120; q.strokeStyle = `rgba(255,255,255,${0.25 * fade(x)})`; q.lineWidth = 2; ell(q, x, y, 10 + r() * 24, 4 + r() * 8); q.stroke(); } }));
const iGull = (k: number) => tex(128, 64, (g) => { const f = [-0.5, 0.15, 0.6][k]; g.lineCap = "round"; g.lineJoin = "round";
  const path = () => { g.beginPath(); g.moveTo(10, 32 - f * 26); g.quadraticCurveTo(36, 30 - f * 30, 64, 34); g.quadraticCurveTo(92, 30 - f * 30, 118, 32 - f * 26); };
  g.strokeStyle = "#2a1e26"; g.lineWidth = 8; path(); g.stroke(); g.strokeStyle = "#f2e6e0"; g.lineWidth = 3.5; path(); g.stroke(); ell(g, 64, 35, 7, 5); g.fillStyle = "#2a1e26"; g.fill(); });
// island props (cards); the palms are back-lit by the low sun, gold rim on the right edges
const palmCard = (q: G, r: () => number, lean: number, twin: boolean, coco: boolean) => {
  const trunk = (bx: number, ln: number, h: number, w: number) => { const tx = bx + ln, ty = PB - h; const pts: number[][] = [];
    for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push([bx + ln * (u * u * 0.8 + u * 0.2) + Math.sin(u * 3) * 10, PB - h * u]); }
    for (let k = 0; k < 24; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], ww = w * (1 - k / 24 * 0.45);
      q.beginPath(); q.moveTo(x0 - ww, y0); q.lineTo(x1 - ww * 0.95, y1); q.lineTo(x1 + ww * 0.95, y1); q.lineTo(x0 + ww, y0); q.closePath();
      inked(q, lin(q, x0 - ww, 0, x0 + ww, 0, [[0, "#1e1418"], [0.55, "#3e2a26"], [0.8, "#8a5a3a"], [0.93, "#ffb060"], [1, "#5a3a2a"]]), 3);
      q.strokeStyle = "rgba(20,10,10,0.6)"; q.lineWidth = 2.5; q.beginPath(); q.moveTo(x1 - ww * 0.95, y1); q.quadraticCurveTo(x1, y1 + 8, x1 + ww * 0.95, y1); q.stroke(); }
    return [tx, ty]; };
  const crown = (tx: number, ty: number, s: number) => {
    for (let k = 0; k < 13; k++) { const a = -Math.PI - 0.25 + (k / 12) * (Math.PI + 0.5) + (r() - 0.5) * 0.15, L = s * (0.8 + r() * 0.35), ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.45 + L * 0.38;
      const mx = tx + Math.cos(a) * L * 0.5, my = ty - L * 0.22 + Math.sin(a) * L * 0.15, right = Math.cos(a) > 0.2;
      for (const pass of [0, 1]) for (let sI = 1; sI < 18; sI++) { const u = sI / 18, iu = 1 - u, px = iu * iu * tx + 2 * iu * u * mx + u * u * ex, py = iu * iu * ty + 2 * iu * u * my + u * u * ey, ll = s * 0.2 * (1 - u * 0.55);
        for (const sd of [-1, 1]) { const dx = (ex - tx) / L, dy = (ey - ty) / L, nx = -dy * sd, ny = dx * sd; const qx = px + nx * ll * 0.6 + dx * ll * 0.3, qy = py + Math.abs(ny) * ll * 0.4 + ll * 0.75;
          q.strokeStyle = pass === 0 ? INK : (right && sd > 0 ? "#c8c050" : mixc("#16361e", "#3e7a2e", u)); q.lineWidth = pass === 0 ? 8 : 4.5; q.beginPath(); q.moveTo(px, py); q.quadraticCurveTo(px + nx * ll * 0.4, py + ll * 0.2, qx, qy); q.stroke(); } }
      q.strokeStyle = INK; q.lineWidth = 7; q.beginPath(); q.moveTo(tx, ty); q.quadraticCurveTo(mx, my, ex, ey); q.stroke(); q.strokeStyle = right ? "#e0b050" : "#2e5a26"; q.lineWidth = 3.5; q.stroke(); }
    if (coco) for (let k = 0; k < 4; k++) { ell(q, tx - 22 + k * 14, ty + 18 + (k % 2) * 10, 15, 15); inked(q, lin(q, tx - 30, 0, tx + 30, 0, [[0, "#3a2414"], [1, "#9a6a30"]]), 3); }
    glowR(q, tx + s * 0.5, ty, s * 0.6, "#ffb050", 0.15); };
  const [tx, ty] = trunk(256 - lean * 0.3, lean, 760, 26); crown(tx, ty, 230);
  if (twin) { const [t2x, t2y] = trunk(286 - lean * 0.2, -lean * 0.8, 560, 20); crown(t2x, t2y, 190); }
  q.fillStyle = "rgba(60,30,30,0.5)"; ell(q, 256 - lean * 0.3, PB - 4, 60, 10); q.fill();
};
const PDRAW_I: Record<string, (q: G, r: () => number) => void> = {
  palmA: (q, r) => palmCard(q, r, 120, false, true), palmB: (q, r) => palmCard(q, r, -70, true, false), palmC: (q, r) => palmCard(q, r, 30, false, true),
  bush: (q, r) => { for (let k = 0; k < 9; k++) leafBlob(q, 256 + (r() - 0.5) * 260, PB - 120 - r() * 300, 90 + r() * 70, 0.2 + r() * 0.3, Math.floor(r() * 1e4)); },
  hibiscus: (q, r) => { for (let k = 0; k < 8; k++) leafBlob(q, 256 + (r() - 0.5) * 240, PB - 110 - r() * 330, 80 + r() * 60, 0.35, Math.floor(r() * 1e4));
    for (let k = 0; k < 9; k++) { const x = 140 + r() * 230, y = PB - 140 - r() * 360; for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU; ell(q, x + Math.cos(a) * 16, y + Math.sin(a) * 16, 17, 12, a); inked(q, p % 2 ? "#ff3a4a" : "#ff5a3a", 2); }
      ell(q, x, y, 6, 6); q.fillStyle = "#ffe080"; q.fill(); } },
  fern: (q, r) => { for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + (k - 5) * 0.25, l = 300 + r() * 160; const ex = 256 + Math.cos(a) * l, ey = PB + Math.sin(a) * l;
    q.strokeStyle = "#173a1e"; q.lineWidth = 7; q.beginPath(); q.moveTo(256, PB); q.quadraticCurveTo(256 + Math.cos(a) * l * 0.5, PB + Math.sin(a) * l * 0.7 - 40, ex, ey); q.stroke();
    for (let s = 1; s < 12; s++) { const u = s / 12, px = 256 + (ex - 256) * u, py = PB + (ey - PB) * u - Math.sin(u * Math.PI) * 40; q.fillStyle = s % 3 === 0 && k > 5 ? "#b8b048" : s % 2 ? "#2e6a32" : "#4a8a3a";
      ell(q, px, py, 32 * (1 - u * 0.6), 9, a + 1.2); q.fill(); ell(q, px, py, 32 * (1 - u * 0.6), 9, a - 1.2); q.fill(); } } },
  rocks: (q, r) => { [[300, 330, 300], [620, 260, 220], [130, 180, 150], [820, 200, 170], [480, 160, 120]].forEach(([x, w, h]) => { const base = PB - 6;
    q.beginPath(); q.moveTo(x - w / 2, base); q.quadraticCurveTo(x - w * 0.55, base - h * 0.8, x - w * 0.1, base - h); q.quadraticCurveTo(x + w * 0.45, base - h * 0.95, x + w / 2, base); q.closePath();
    inked(q, lin(q, x - w / 2, base - h, x + w / 2, base, [[0, "#4a3a4e"], [0.55, "#6a5260"], [0.8, "#c08a6a"], [1, "#3a2a34"]]), 5);
    q.save(); q.clip(); q.fillStyle = "rgba(30,20,30,0.5)"; q.fillRect(x - w / 2, base - h * 0.22, w, h * 0.22); q.fillStyle = "rgba(255,180,110,0.5)"; q.fillRect(x + w * 0.25, base - h, w * 0.2, h);
    for (let k = 0; k < 10; k++) { q.fillStyle = "rgba(230,220,200,0.6)"; ell(q, x + (r() - 0.5) * w * 0.8, base - r() * h * 0.25, 5, 4); q.fill(); } q.fillStyle = "rgba(70,110,50,0.7)"; ell(q, x - w * 0.15, base - h * 0.9, w * 0.25, h * 0.08); q.fill(); q.restore(); }); },
  boat: (q, r) => { const base = PB - 20; q.save(); q.translate(512, base); q.rotate(-0.06);
    q.beginPath(); q.moveTo(-420, -230); q.quadraticCurveTo(-380, -20, -200, 0); q.lineTo(260, 0); q.quadraticCurveTo(420, -40, 440, -250); q.closePath();
    inked(q, vgrad(q, -250, 0, [[0, "#b07a48"], [0.5, "#7a4e30"], [1, "#3a2416"]]), 6); q.strokeStyle = "rgba(30,14,6,0.5)"; q.lineWidth = 3;
    for (let k = 1; k < 5; k++) { q.beginPath(); q.moveTo(-410, -230 + k * 46); q.quadraticCurveTo(0, -230 + k * 54, 432, -245 + k * 47); q.stroke(); }
    q.beginPath(); q.rect(-430, -252, 880, 24); inked(q, "#e8e0c8", 4); q.fillStyle = "#2a8a9a"; q.fillRect(-405, -205, 830, 16);
    q.fillStyle = "rgba(255,180,110,0.45)"; q.fillRect(200, -240, 220, 240); q.restore();
    q.save(); q.translate(560, base - 290); q.rotate(0.18); q.beginPath(); q.rect(-330, -9, 660, 18); inked(q, "#c09060", 3); q.beginPath(); q.ellipse(330, 0, 60, 22, 0, 0, TAU); inked(q, "#c09060", 3); q.restore();
    q.strokeStyle = "#d8c098"; q.lineWidth = 7; q.beginPath(); q.moveTo(90, base - 200); q.bezierCurveTo(30, base - 120, 60, base - 20, 10, base); q.stroke(); q.fillStyle = "rgba(60,30,30,0.5)"; ell(q, 512, base + 8, 440, 18); q.fill(); },
  shovel: (q) => { q.save(); q.translate(256, PB - 120); q.rotate(0.28); q.beginPath(); q.rect(-12, -760, 24, 700); inked(q, lin(q, -12, 0, 12, 0, [[0, "#5a3a20"], [0.6, "#b08050"], [1, "#e0a868"]]), 4);
    q.beginPath(); q.rect(-50, -800, 100, 40); inked(q, "#8a5a30", 4); q.beginPath(); q.moveTo(-70, -60); q.lineTo(70, -60); q.lineTo(60, 60); q.quadraticCurveTo(0, 110, -60, 60); q.closePath(); inked(q, lin(q, -70, 0, 70, 0, [[0, "#5a5a66"], [0.6, "#b8b8c4"], [1, "#e8e8f0"]]), 4); q.restore();
    q.beginPath(); q.moveTo(120, PB); q.quadraticCurveTo(256, PB - 120, 400, PB); q.closePath(); inked(q, vgrad(q, PB - 120, PB, [[0, "#e0a868"], [1, "#a8703e"]]), 3); },
  driftwood: (q) => { const base = PB - 30; q.beginPath(); q.moveTo(80, base - 60); q.quadraticCurveTo(500, base - 130, 920, base - 80); q.lineTo(940, base - 10); q.quadraticCurveTo(500, base - 30, 70, base + 10); q.closePath();
    inked(q, vgrad(q, base - 130, base + 10, [[0, "#e8d8c0"], [0.5, "#b8a088"], [1, "#6a5a4a"]]), 5); q.strokeStyle = "rgba(80,60,40,0.5)"; q.lineWidth = 3; for (let k = 0; k < 6; k++) { q.beginPath(); q.moveTo(100, base - 40 + k * 8); q.quadraticCurveTo(500, base - 110 + k * 14, 910, base - 60 + k * 10); q.stroke(); }
    q.lineCap = "round"; q.strokeStyle = INK; q.lineWidth = 26; q.beginPath(); q.moveTo(300, base - 90); q.quadraticCurveTo(260, base - 220, 180, base - 300); q.stroke(); q.strokeStyle = "#d8c8b0"; q.lineWidth = 16; q.stroke();
    q.fillStyle = "rgba(60,30,30,0.5)"; ell(q, 500, base + 18, 440, 14); q.fill(); },
};
const CARDS_I: Record<string, [number, number]> = { palmA: [512, 1024], palmB: [512, 1024], palmC: [512, 1024], bush: [512, 1024], hibiscus: [512, 1024], fern: [512, 1024], rocks: [1024, 512], boat: [1024, 512], shovel: [512, 1024], driftwood: [1024, 512] };
const ISL_X: [number, number] = [-1.9, -2.3];
const ISL_PROPS: { k: string; x: number; z: number; h: number; w?: number }[] = [
  { k: "palmA", x: -10.5, z: 0.6, h: 9.5 }, { k: "palmB", x: -12.8, z: 4.6, h: 8.8 }, { k: "palmC", x: -8.4, z: 7.6, h: 7.2 }, { k: "palmA", x: -14.8, z: -2.6, h: 10.4 },
  { k: "palmC", x: 2.2, z: 10.6, h: 8.2 }, { k: "palmB", x: 7.4, z: 9.2, h: 9.2 }, { k: "palmA", x: 11.4, z: 4.4, h: 7.6 }, { k: "palmC", x: -3.4, z: 12.6, h: 9.8 }, { k: "palmB", x: 13.2, z: -1.6, h: 8.4 },
  { k: "bush", x: -9.4, z: 2.6, h: 2.3 }, { k: "fern", x: -11.6, z: -0.6, h: 1.9 }, { k: "hibiscus", x: -6.6, z: 9.2, h: 2.5 }, { k: "bush", x: 4.2, z: 11.6, h: 2.6 }, { k: "fern", x: 9.2, z: 7.2, h: 2.0 },
  { k: "hibiscus", x: -13.2, z: 6.8, h: 2.4 }, { k: "fern", x: -7.4, z: 4.6, h: 1.6 }, { k: "bush", x: 12.8, z: 1.8, h: 2.1 },
  { k: "rocks", x: -16.2, z: -4.6, h: 1.5, w: 3.0 }, { k: "rocks", x: 15.6, z: -4.4, h: 1.2, w: 2.4 }, { k: "boat", x: -12.2, z: -2.4, h: 1.5, w: 3.6 },
  { k: "shovel", x: -1.95, z: -3.45, h: 1.25 }, { k: "driftwood", x: -6.2, z: -4.3, h: 0.75, w: 2.6 }, { k: "driftwood", x: 7.5, z: -3.9, h: 0.7, w: 2.4 },
];
const buildIsland = () => CACHE.island ?? (CACHE.island = {
  sky: TM('iSky()', () => iSky()), haze: TM('iHaze()', () => iHaze()), clouds: TM('iClouds()', () => iClouds()), far: TM('iFar()', () => iFar()), jungle: TM('iJungle()', () => iJungle()), sand: TM('iSand()', () => iSand()), det: TM('iWaterDet()', () => iWaterDet()), foamA: iFoam(861, false), foamB: iFoam(862, true), spark: sparkTex(),
  gulls: [0, 1, 2].map(iGull), props: Object.fromEntries(Object.entries(CARDS_I).map(([k, [w, h]], i) => [k, TM(k, () => cardTex(PDRAW_I[k], w, h, 900 + i * 17))])),
});
const IslandWater: React.FC<{ t: number; det: THREE.Texture }> = ({ t, det }) => {
  const S = useMemo(() => {
    const { geo, base, n } = polarGrid(2.5, 362, 110, 220, 7); const col = new Float32Array(n * 4); geo.setAttribute("color", new THREE.BufferAttribute(col, 4));
    const d = det.clone(); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.needsUpdate = true;
    const C = { a: lcol("#c8fff0"), b: lcol("#38d4c8"), c: lcol("#0f9cac"), d: lcol("#0b5a7e"), e: lcol("#24306a"), skyW: lcol("#ffa868"), skyC: lcol("#7a5a94"), path: lcol("#ffc878"), crest: lcol("#a8fff0") };
    return { geo, base, n, col, d, C };
  }, [det]);
  const P = S.geo.attributes.position.array as Float32Array, B = S.base, Cc = S.col, C = S.C;
  for (let i = 0; i < S.n; i++) { const x = B[3 * i], z = B[3 * i + 1], r = B[3 * i + 2], d = -z - S0;
    const band = sstep(0.82, 1, Math.sin(0.95 * d + 1.7 * t)) * sstep(1.5, 5, d) * (1 - sstep(22, 34, d));
    P[3 * i + 1] = -0.06 + 0.035 * Math.sin(0.95 * d + 1.7 * t) * sstep(1, 4, d) * (1 - sstep(30, 50, d));
    let az = Math.atan2(x, z) - SUN_TH; az = Math.atan2(Math.sin(az), Math.cos(az)); const path = Math.exp(-Math.pow(az / (0.035 + 2.5 / Math.max(r, 3)), 2)) * sstep(3, 30, r), sun = Math.pow(Math.max(0, Math.cos(az)), 3);
    const far = sstep(25, 330, r), alpha = 0.22 + 0.78 * sstep(0, 5.5, d);
    for (let c3 = 0; c3 < 3; c3++) { const k = c3 === 0 ? "r" : c3 === 1 ? "g" : "b";
      let v = d < 1.5 ? C.a[k] + (C.b[k] - C.a[k]) * sstep(0, 1.5, d) : d < 7 ? C.b[k] + (C.c[k] - C.b[k]) * sstep(1.5, 7, d) : d < 30 ? C.c[k] + (C.d[k] - C.c[k]) * sstep(7, 30, d) : C.d[k] + (C.e[k] - C.d[k]) * sstep(30, 120, d);
      const sky = C.skyC[k] + (C.skyW[k] - C.skyC[k]) * sun; v = v + (sky - v) * far * 0.85; v += C.path[k] * path * 0.9 + C.crest[k] * band * 0.25;
      Cc[4 * i + c3] = v; }
    Cc[4 * i + 3] = alpha; }
  S.geo.attributes.position.needsUpdate = true; S.geo.attributes.color.needsUpdate = true; S.d.offset.set(0.004 * t, 0.03 * t);
  return <mesh geometry={S.geo} frustumCulled={false} renderOrder={0}><meshBasicMaterial vertexColors map={S.d} transparent depthWrite={false} side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh>;
};
const Glitter: React.FC<{ t: number; map: THREE.Texture }> = ({ t, map }) => {
  const { camera } = useThree(); const cs = Math.cos(-ISL_YAW), sn = Math.sin(-ISL_YAW), c = camera.position, lx = c.x * cs + c.z * sn, lz = -c.x * sn + c.z * cs;
  const bands = useMemo(() => [[0, 0.3, 0.16, 140], [0.3, 0.65, 0.7, 160], [0.65, 1, 2.4, 140]].map(([u0, u1, size, n], bi) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map, size, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false, toneMapped: false }));
    pts.frustumCulled = false; return { pts, u0, u1, n, seed: bi * 1000 }; }), [map]);
  const px = -SUN_D[1], pz = SUN_D[0];
  bands.forEach((b) => { const pa = b.pts.geometry.attributes.position.array as Float32Array, ca = b.pts.geometry.attributes.color.array as Float32Array;
    for (let i = 0; i < b.n; i++) { const h1 = hash(b.seed + i * 1.37), h2 = hash(b.seed + i * 2.71), h3 = hash(b.seed + i * 4.13), h4 = hash(b.seed + i * 5.9);
      const u = b.u0 + (b.u1 - b.u0) * h1, r = 4 + 330 * u * u, s = (h2 - 0.5) * 2 * (0.4 + r * 0.055), x = lx + SUN_D[0] * r + px * s, z = lz + SUN_D[1] * r + pz * s;
      const on = -z - S0 > 0.8 ? 1 : 0, tw = Math.pow(Math.max(0, Math.sin(t * (2.5 + h3 * 6) + h4 * TAU)), 6) * (0.4 + 0.6 * h3) * on * (1 - Math.abs(s) / (0.4 + r * 0.055) * 0.6);
      pa[3 * i] = x; pa[3 * i + 1] = -0.03; pa[3 * i + 2] = z; ca[3 * i] = tw * 1.0; ca[3 * i + 1] = tw * 0.78; ca[3 * i + 2] = tw * 0.45; }
    b.pts.geometry.attributes.position.needsUpdate = true; b.pts.geometry.attributes.color.needsUpdate = true; });
  return <>{bands.map((b, i) => <primitive key={i} object={b.pts} />)}</>;
};
const FoamStrip: React.FC<{ map: THREE.Texture; z: number; o: number; depth: number; y?: number }> = ({ map, z, o, depth, y = -0.03 }) => (
  <mesh position={[0, y, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}><planeGeometry args={[80, depth]} />
    <meshBasicMaterial map={map} transparent opacity={Math.max(0, o)} depthWrite={false} fog={false} toneMapped={false} /></mesh>);
const Gulls: React.FC<{ t: number; maps: THREE.Texture[] }> = ({ t, maps }) => {
  const mats = useMemo(() => maps.map((m) => new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, fog: false, toneMapped: false })), [maps]);
  const G = [[-30, 13, -20, 9, 0.22], [-18, 10, -30, 6, -0.3], [-40, 18, -10, 12, 0.18], [-10, 15, -45, 8, 0.26], [-26, 9, -8, 5, -0.35], [-50, 22, -30, 14, 0.15], [5, 12, -35, 7, -0.24]];
  return <>{G.map(([cx, cy, cz, R, w], i) => { const a = t * w + i * 1.9, fr = Math.floor((Math.sin(t * 7 + i * 2) + 1) * 1.49);
    return <sprite key={i} position={[cx + Math.cos(a) * R, cy + Math.sin(t * 0.7 + i) * 0.8, cz + Math.sin(a) * R]} scale={[1.6, 0.8, 1]} material={mats[Math.min(2, fr)]} />; })}</>;
};
let _ray: THREE.Texture | null = null;
const rayTex = () => _ray ?? (_ray = tex(128, 512, (g) => { g.fillStyle = lin(g, 0, 0, 128, 0, [[0, "rgba(255,255,255,0)"], [0.5, "rgba(255,255,255,1)"], [1, "rgba(255,255,255,0)"]]) as any; g.fillRect(0, 0, 128, 512);
  g.globalCompositeOperation = "destination-in"; g.fillStyle = vgrad(g, 0, 512, [[0, "rgba(0,0,0,0)"], [0.7, "rgba(0,0,0,0.6)"], [1, "rgba(0,0,0,1)"]]) as any; g.fillRect(0, 0, 128, 512); }));

const IslandWorld: React.FC<{ t: number }> = ({ t }) => {
  const T = buildIsland();
  const sand = useMemo(() => { const g = new THREE.PlaneGeometry(56, 56, 160, 160); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = -p.getY(i); p.setZ(i, sandY(x, z)); } g.computeBoundingSphere(); return g; }, []);
  const sunL = (d: number, y: number): V3 => [SUN_D[0] * d, y, SUN_D[1] * d];
  const swash = (ph: number) => Math.sin(t * 0.85 + ph);
  const breaker = (ph: number) => { const u = ((t / 6.5 + ph) % 1 + 1) % 1; return { z: -S0 - 15 + 12.5 * u, o: Math.sin(u * Math.PI) * 0.8 }; };
  const b1 = breaker(0), b2 = breaker(0.5);
  const fl = (s: number) => 0.7 + 0.3 * Math.sin(t * 3 + s);
  return (<group rotation={[0, ISL_YAW, 0]}>
    <mesh renderOrder={-10}><sphereGeometry args={[392, 48, 24]} /><meshBasicMaterial map={T.sky} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} /></mesh>
    <Ring map={T.haze} R={358} y0={-6} H={30} ro={-9} />
    {/* the setting sun */}
    <mesh position={sunL(376, 6.5)} rotation={[0, SUN_TH + Math.PI, 0]}><circleGeometry args={[11, 48]} /><meshBasicMaterial color="#fff2c8" fog={false} toneMapped={false} /></mesh>
    <Glow p={sunL(374, 8)} s={300} c="#ff7a3a" o={0.45} /><Glow p={sunL(373, 7)} s={120} c="#ffb060" o={0.75} /><Glow p={sunL(372, 6.5)} s={44} c="#fff4d0" o={0.95} />
    {[-0.5, -0.22, 0.12, 0.4].map((tl, i) => <mesh key={i} position={sunL(300, 6 + 60)} rotation={[0, SUN_TH + Math.PI, tl]} renderOrder={-8}><planeGeometry args={[26 + i * 6, 130]} />
      <meshBasicMaterial map={rayTex()} color="#ffb070" transparent opacity={0.07 + 0.02 * Math.sin(t * 0.5 + i)} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} side={THREE.DoubleSide} /></mesh>)}
    <group rotation={[0, t * 0.004, 0]}><Ring map={T.clouds} R={300} y0={0} H={130} ro={-8} /></group>
    <Ring map={T.far} R={250} y0={-0.6} H={70} ro={-7} />
    <IslandWater t={t} det={T.det} />
    <Glitter t={t} map={T.spark} />
    <mesh geometry={sand} rotation={[-Math.PI / 2, 0, 0]}><meshBasicMaterial map={T.sand} fog={false} toneMapped={false} /></mesh>
    <Arc map={T.jungle} R={20} y0={-0.6} H={14} f0={0.69} f1={1.31} ro={-6} />
    {/* moving foam: two swash lines on the sand edge + two breaker lines rolling in */}
    <FoamStrip map={T.foamA} z={-S0 - 0.55 + 0.55 * swash(0)} o={0.55 + 0.35 * swash(0.8)} depth={2.2} y={-0.035} />
    <FoamStrip map={T.foamA} z={-S0 - 1.4 + 0.7 * swash(2.4)} o={0.4 + 0.3 * swash(3.1)} depth={2.6} y={-0.04} />
    <FoamStrip map={T.foamB} z={b1.z} o={b1.o} depth={2.4} y={-0.02} /><FoamStrip map={T.foamB} z={b2.z} o={b2.o} depth={2.4} y={-0.02} />
    {ISL_PROPS.map((p, i) => <Card key={i} map={T.props[p.k]} pos={[p.x, sandY(p.x, p.z) - 0.02, p.z]} h={p.h} w={p.w} yaw0={ISL_YAW} />)}
    <Gulls t={t} maps={T.gulls} />
    <FogBand R={17.5} y={-0.2} h={3.6} c="#ffc890" o={0.16} t={t} sp={0.006} />
    <FogBand R={70} y={-0.6} h={7} c="#ff9a70" o={0.1} t={t} sp={-0.003} />
    <Motes t={t} n={140} box={[[-18, 0.3, 3], [16, 4.5, 17]]} c="#eaff9a" size={0.045} seed={31} />
    <Motes t={t} n={90} box={[[-12, 0.2, -6], [10, 3, 8]]} c="#fff0c0" size={0.02} seed={37} />
    {[[-9, 1.2, 6], [-12, 2, 9], [4, 1.5, 12], [-5, 1, 11]].map(([x, y, z], i) => <Glow key={i} p={[x, y + 0.3 * Math.sin(t * 0.8 + i), z]} s={0.8 * fl(i)} c="#eaff7a" o={0.6} />)}
  </group>);
};

export const WorldD: React.FC<{ theme: string; t: number }> = ({ theme, t }) => theme === "ship" ? <ShipWorld t={t} /> : <IslandWorld t={t} />;
