// Illustrated harbor (owner reference 2026-12-27): big white/red ferry "LAST BOAT" moored at a warm wooden pier,
// teal sea, painted stormy-but-sunny sky with god rays, posts + rope, iron bollards, seagulls, a far green headland.
// Everything is toon-shaded with ink-lined canvas textures; the Ink post effect adds the silhouette lines.
import React, { useMemo } from "react";
import * as THREE from "three";
import { TOON_GRAD } from "./Ball";

const TC = new Map<string, THREE.Texture>();
const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]) => {
  const k = key + (rep ? rep.join("x") : ""); const hit = TC.get(k); if (hit) return hit;
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  TC.set(k, t); return t;
};
const MC = new Map<string, THREE.Material>();
// paint mode (owner 2026-12-27: "yours looks cartoony"): smooth airbrushed shading instead of flat toon bands
export const HSTYLE = { paint: false, flat: false };
// flat mode (owner 2026-12-27, classic countryball reference): two flat tones (lit + one shadow), no gradients
const FLAT_GRAD = (() => { const d = new Uint8Array([170, 255]); const t = new THREE.DataTexture(d, 2, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const T = (key: string, p: any) => { const k = key + (HSTYLE.paint ? "|p" : HSTYLE.flat ? "|f" : ""); let m = MC.get(k);
  if (!m) { m = HSTYLE.flat ? new THREE.MeshToonMaterial({ gradientMap: FLAT_GRAD, ...p }) : HSTYLE.paint ? new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.0, ...p }) : new THREE.MeshToonMaterial({ gradientMap: TOON_GRAD, ...p }); MC.set(k, m); } return m; };
const B = (key: string, p: any) => { let m = MC.get(key); if (!m) { m = new THREE.MeshBasicMaterial(p); MC.set(key, m); } return m; };
const INK = "#1c1410";
const rnd = (s: number) => { let x = s; return () => (x = (x * 16807) % 2147483647) / 2147483647; };

// ---------- painted textures ----------
const planks = () => tex("planks" + (HSTYLE.flat ? "f" : ""), 1024, 1024, (g, w, h) => {
  const R = rnd(7); const n = 8, pw = w / n; const FL = HSTYLE.flat;
  for (let i = 0; i < n; i++) {
    const base = [[168, 138, 108], [154, 124, 96], [178, 148, 116], [146, 116, 90]][i % 4];
    g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; g.fillRect(i * pw, 0, pw, h);
    // grain strokes
    for (let k = 0; k < (FL ? 3 : 26); k++) {
      g.strokeStyle = `rgba(${80 + R() * 20},${62 + R() * 16},${48},${0.3 + R() * 0.3})`; g.lineWidth = 1 + R() * 2.2;
      const x0 = i * pw + R() * pw; g.beginPath(); g.moveTo(x0, 0);
      for (let y = 0; y <= h; y += 64) g.lineTo(x0 + Math.sin(y * 0.01 + k) * (3 + R() * 5), y); g.stroke();
    }
    // light top edge + ink gap
    g.fillStyle = "rgba(235,225,205,0.3)"; g.fillRect(i * pw + 4, 0, 8, h);
    g.fillStyle = INK; g.fillRect(i * pw - 3, 0, 6, h);
    // plank ends + nails
    const cut = R() * h; g.fillRect(i * pw, cut - 3, pw, 6);
    g.fillStyle = "#2a1c14"; for (const y of [cut + 16, cut - 18]) { g.beginPath(); g.arc(i * pw + 14, y, 4, 0, 7); g.arc(i * pw + pw - 14, y, 4, 0, 7); g.fill(); }
    // knots
    if (!FL && R() > 0.5) { const kx = i * pw + pw * (0.3 + R() * 0.4), ky = R() * h; g.strokeStyle = "rgba(70,40,20,0.7)"; g.lineWidth = 3;
      g.beginPath(); g.ellipse(kx, ky, 8, 16, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(kx, ky, 3, 7, 0, 0, 7); g.stroke(); }
  }
}, [3, 3]);
const woodSide = () => tex("woodside", 512, 128, (g, w, h) => {
  g.fillStyle = "#6b5440"; g.fillRect(0, 0, w, h); g.fillStyle = "#54412f"; g.fillRect(0, h * 0.55, w, h * 0.45);
  g.fillStyle = INK; g.fillRect(0, 0, w, 6); for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 5, h);
}, [6, 1]);
const seaTex = () => tex("sea", 1024, 1024, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2f6378"); gr.addColorStop(1, "#1f4a5e"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const R = rnd(3);
  for (let i = 0; i < 520; i++) {                   // painted wave strokes: dark troughs + light crests
    const x = R() * w, y = R() * h, l = 20 + R() * 70;
    g.strokeStyle = R() > 0.45 ? `rgba(12,36,52,${0.4 + R() * 0.3})` : `rgba(215,238,240,${0.45 + R() * 0.45})`;
    g.lineWidth = 2 + R() * 4; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6 - R() * 6, x + l, y); g.stroke();
  }
}, [26, 26]);
const skyTex = () => tex("sky" + (HSTYLE.flat ? "f" : ""), 2048, 1024, (g, w, h) => {
  if (HSTYLE.flat) {                       // flat cartoon sky: clean gradient + simple white puffy clouds with an ink edge
    const q = g.createLinearGradient(0, 0, 0, h * 0.5); q.addColorStop(0, "#5aa6e0"); q.addColorStop(1, "#bfe2f5"); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const R = rnd(4);
    for (let i = 0; i < 14; i++) { const cx = R() * w, cy = h * (0.12 + R() * 0.25), s = 40 + R() * 50;
      const pts = Array.from({ length: 6 }, (_, k) => [cx + (k - 2.5) * s * 0.55, cy - Math.sin(k / 5 * Math.PI) * s * 0.45, s * (0.45 + R() * 0.2)]);
      g.fillStyle = "#2a3a48"; for (const [x, y, r] of pts) { g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.fill(); } g.fillRect(cx - s * 1.6, cy, s * 3.2, s * 0.45 + 5);
      g.fillStyle = "#ffffff"; for (const [x, y, r] of pts) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillRect(cx - s * 1.6 + 5, cy, s * 3.2 - 10, s * 0.45);
    }
    g.fillStyle = "#bfe2f5"; g.fillRect(0, h * 0.5, w, h * 0.5); return;
  }
  const gr = g.createLinearGradient(0, 0, 0, h * 0.5);
  gr.addColorStop(0, "#3a5568"); gr.addColorStop(0.55, "#7d97a5"); gr.addColorStop(1, "#c3d0d0");
  g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#c3d0d0"; g.fillRect(0, h * 0.5, w, h * 0.5);
  const R = rnd(11);
  const cloud = (cx: number, cy: number, s: number, dark: number) => {   // painted cumulus: shadow base, mid body, lit tops
    const pts = Array.from({ length: 11 }, () => [cx + (R() - 0.5) * s * 3.2, cy + (R() - 0.7) * s * 0.5, s * (0.3 + R() * 0.35)]);
    const sh = (v: number) => Math.round(v);
    const base = [sh(118 - dark * 40), sh(132 - dark * 40), sh(142 - dark * 38)], mid = [sh(178 - dark * 55), sh(184 - dark * 52), sh(184 - dark * 48)], top = [sh(240 - dark * 60), sh(236 - dark * 60), sh(222 - dark * 58)];
    
    const blob = (x: number, y: number, r: number, c: number[], al: number) => { const q = g.createRadialGradient(x, y, r * 0.6, x, y, r);
      q.addColorStop(0, `rgba(${c},${al})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (const [x, y, r] of pts) blob(x, y, r, base, 1);
    for (const [x, y, r] of pts) blob(x - r * 0.05, y - r * 0.2, r * 0.82, mid, 0.95);
    for (const [x, y, r] of pts) blob(x - r * 0.12, y - r * 0.42, r * 0.52, top, 0.85);
    g.filter = "none";
  };
  for (let i = 0; i < 16; i++) cloud(R() * w, h * (0.12 + R() * 0.22), 60 + R() * 70, R() * 0.9);
  for (let i = 0; i < 14; i++) cloud(R() * w, h * (0.4 + R() * 0.07), 26 + R() * 30, 0.1 + R() * 0.3);
});
const raysTex = () => tex("rays", 1024, 1024, (g, w, h) => {
  g.translate(w / 2, h / 2); const R = rnd(5);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + R() * 0.1, sw = 0.03 + R() * 0.05;
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); gr.addColorStop(0, "rgba(255,248,220,0.5)"); gr.addColorStop(1, "rgba(255,248,220,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, w / 2, a, a + sw); g.closePath(); g.fill();
  }
  const c = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.3); c.addColorStop(0, "rgba(255,250,225,1)"); c.addColorStop(0.25, "rgba(255,235,170,0.8)"); c.addColorStop(1, "rgba(255,220,150,0)");
  g.fillStyle = c; g.beginPath(); g.arc(0, 0, w * 0.3, 0, 7); g.fill();
});
// window rows for the superstructure sides
const winTex = (key: string, cols: number, rows: number, bg: string, big = false) => tex("win" + key, 1024, 256, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, h * 0.8, w, h * 0.2);
  const cw = w / cols, rh = h / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * cw + cw * 0.18, y = r * rh + rh * 0.22, ww = cw * (big ? 0.7 : 0.6), hh = rh * 0.5;
    const gg = g.createLinearGradient(0, y, 0, y + hh); gg.addColorStop(0, "#2c4a63"); gg.addColorStop(1, "#5d86a0");
    g.fillStyle = gg; g.fillRect(x, y, ww, hh); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x + 4, y + 4, ww * 0.25, hh - 8);
    g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(x, y, ww, hh);
  }
  g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(0, 0, w, h);
});
const hullTex = () => tex("hull", 2048, 512, (g, w, h) => {
  g.fillStyle = "#f1efe8"; g.fillRect(0, 0, w, h * 0.5);
  g.fillStyle = "#b5322f"; g.fillRect(0, h * 0.5, w, h * 0.5);
  g.fillStyle = "#8f2522"; g.fillRect(0, h * 0.85, w, h * 0.15);
  g.fillStyle = INK; g.fillRect(0, h * 0.49, w, 8); g.fillRect(0, 0, w, 10);
  for (let x = 160; x < w - 120; x += 120) {         // portholes
    g.beginPath(); g.arc(x, h * 0.28, 22, 0, 7); g.fillStyle = "#33536b"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(x - 6, h * 0.26, 6, 0, 7); g.fillStyle = "rgba(255,255,255,0.5)"; g.fill();
  }
  g.strokeStyle = "rgba(60,20,20,0.35)"; g.lineWidth = 3; for (let x = 0; x < w; x += 256) { g.beginPath(); g.moveTo(x, h * 0.5); g.lineTo(x, h); g.stroke(); }
});
const signTex = () => tex("lastboat", 1024, 256, (g, w, h) => {
  g.fillStyle = "#f3f1ea"; g.fillRect(0, 0, w, h);
  g.font = "900 150px Inter, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 16; g.strokeStyle = "#5a1010"; g.strokeText("LAST BOAT", w / 2, h / 2 + 6); g.fillStyle = "#d8382f"; g.fillText("LAST BOAT", w / 2, h / 2 + 6);
});
const gullTex = () => tex("gull", 128, 64, (g) => {
  g.strokeStyle = "#f6f6f2"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(8, 34); g.quadraticCurveTo(36, 8, 64, 34); g.quadraticCurveTo(92, 8, 120, 34); g.stroke();
  g.strokeStyle = "#555"; g.lineWidth = 3; g.stroke();
});

// ---------- pieces ----------
const Box: React.FC<{ p: [number, number, number]; s: [number, number, number]; m: THREE.Material | THREE.Material[]; r?: [number, number, number]; ink?: boolean }> = ({ p, s, m, r = [0, 0, 0], ink = true }) => (
  <group position={p} rotation={r}>
    <mesh material={m as any}><boxGeometry args={s} /></mesh>
    {ink ? <mesh material={B("inkb", { color: INK, side: THREE.BackSide })} scale={[1 + 0.06 / s[0], 1 + 0.06 / s[1], 1 + 0.06 / s[2]]}><boxGeometry args={s} /></mesh> : null}
  </group>
);
const Cyl: React.FC<{ p: [number, number, number]; r: number; h: number; m: THREE.Material; rt?: number }> = ({ p, r, h, m, rt }) => (
  <group position={p}>
    <mesh material={m}><cylinderGeometry args={[rt ?? r, r, h, 28]} /></mesh>
    <mesh material={B("inkb", { color: INK, side: THREE.BackSide })} scale={[1 + 0.05 / r, 1 + 0.02 / h, 1 + 0.05 / r]}><cylinderGeometry args={[rt ?? r, r, h, 28]} /></mesh>
  </group>
);

const HULL_GEO = (() => {                       // top-down hull outline with a pointed bow (+x) and round stern
  const s = new THREE.Shape(); const L = 7, Bm = 1.7;
  s.moveTo(-L, -Bm * 0.9); s.lineTo(L * 0.55, -Bm); s.quadraticCurveTo(L * 0.95, -Bm * 0.7, L * 1.12, 0);
  s.quadraticCurveTo(L * 0.95, Bm * 0.7, L * 0.55, Bm); s.lineTo(-L, Bm * 0.9); s.quadraticCurveTo(-L * 1.08, 0, -L, -Bm * 0.9);
  const g = new THREE.ExtrudeGeometry(s, { depth: 2.8, bevelEnabled: false, curveSegments: 24 });
  g.rotateX(-Math.PI / 2);                      // extrude goes up (+y)
  // side UVs: u along the outline length, v up
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + L * 1.12) / (L * 2.2), p.getY(i) / 2.8);
  uv.needsUpdate = true; return g;
})();

// detailed ferry (owner 2026-12-27: "make the boat maximally detailed like the picture")
const hullTex2 = () => tex("hull2", 4096, 1024, (g, w, h) => {
  const R = rnd(21);
  // upper white topsides with soft grime gradient
  const gw = g.createLinearGradient(0, 0, 0, h * 0.52); gw.addColorStop(0, "#f4f2ec"); gw.addColorStop(1, "#d9d8d2"); g.fillStyle = gw; g.fillRect(0, 0, w, h * 0.52);
  // red lower hull, darker anti-fouling, black boot-top line
  const gr = g.createLinearGradient(0, h * 0.52, 0, h); gr.addColorStop(0, "#c03a33"); gr.addColorStop(1, "#8e2520"); g.fillStyle = gr; g.fillRect(0, h * 0.52, w, h * 0.48);
  g.fillStyle = "#1e1e22"; g.fillRect(0, h * 0.5, w, h * 0.035);
  // plate seams
  g.strokeStyle = "rgba(60,50,45,0.28)"; g.lineWidth = 3;
  for (let x = 0; x < w; x += 170) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (const y of [h * 0.18, h * 0.36, h * 0.7, h * 0.86]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  // two rows of portholes with rust streaks
  for (const [yy, step, rr] of [[h * 0.2, 150, 26], [h * 0.36, 110, 18]] as const) for (let x = 220; x < w - 300; x += step) {
    const rg = g.createLinearGradient(0, yy, 0, yy + h * 0.22); rg.addColorStop(0, "rgba(140,70,30,0.45)"); rg.addColorStop(1, "rgba(140,70,30,0)");
    g.fillStyle = rg; g.fillRect(x - 6 + R() * 4, yy, 8 + R() * 6, h * (0.08 + R() * 0.14));
    g.beginPath(); g.arc(x, yy, rr + 6, 0, 7); g.fillStyle = "#9aa1a6"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#1c1410"; g.stroke();
    const pg = g.createRadialGradient(x - rr * 0.3, yy - rr * 0.3, 2, x, yy, rr); pg.addColorStop(0, "#9cc4dc"); pg.addColorStop(1, "#24405a");
    g.beginPath(); g.arc(x, yy, rr, 0, 7); g.fillStyle = pg; g.fill(); g.stroke();
  }
  // grime + rust drips on the red too
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${90 + R() * 40},${40 + R() * 20},20,${0.08 + R() * 0.15})`; g.fillRect(R() * w, h * (0.52 + R() * 0.4), 3 + R() * 6, 20 + R() * 90); }
  // waterline wear
  g.fillStyle = "rgba(40,60,60,0.35)"; g.fillRect(0, h * 0.94, w, h * 0.06);
  g.fillStyle = "#1c1410"; g.fillRect(0, 0, w, 12);
});
const winTex2 = (key: string, cols: number, big: number, bg = "#f1efe9") => tex("w2" + key, 2048, 512, (g, w, h) => {
  const gb = g.createLinearGradient(0, 0, 0, h); gb.addColorStop(0, bg); gb.addColorStop(1, "#d6d5cf"); g.fillStyle = gb; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 3; for (let x = 0; x < w; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  const cw = w / cols;
  for (let c = 0; c < cols; c++) {
    const x = c * cw + cw * 0.14, ww = cw * 0.72, y = h * (0.5 - big / 2), hh = h * big;
    const gg = g.createLinearGradient(0, y, 0, y + hh); gg.addColorStop(0, "#1d3448"); gg.addColorStop(0.6, "#3f6683"); gg.addColorStop(1, "#7fa6bd");
    g.fillStyle = "#3a3f46"; g.fillRect(x - 6, y - 6, ww + 12, hh + 12);
    g.fillStyle = gg; g.fillRect(x, y, ww, hh);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.moveTo(x + ww * 0.1, y + hh); g.lineTo(x + ww * 0.45, y); g.lineTo(x + ww * 0.6, y); g.lineTo(x + ww * 0.25, y + hh); g.fill();
    g.strokeStyle = "#1c1410"; g.lineWidth = 6; g.strokeRect(x - 6, y - 6, ww + 12, hh + 12);
    const rg = g.createLinearGradient(0, y + hh, 0, h); rg.addColorStop(0, "rgba(120,80,50,0.25)"); rg.addColorStop(1, "rgba(120,80,50,0)"); g.fillStyle = rg; g.fillRect(x + ww * 0.4, y + hh + 6, 6, h * 0.2);
  }
  g.fillStyle = "#1c1410"; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
});
const bridgeTex = () => tex("bridge", 1024, 256, (g, w, h) => {
  g.fillStyle = "#efede7"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) { const x = 20 + i * 142, y = 40, ww = 126, hh = 130;
    const gg = g.createLinearGradient(0, y, 0, y + hh); gg.addColorStop(0, "#14283a"); gg.addColorStop(1, "#5d86a0"); g.fillStyle = gg;
    g.beginPath(); g.moveTo(x + 10, y); g.lineTo(x + ww, y); g.lineTo(x + ww - 10, y + hh); g.lineTo(x, y + hh); g.closePath(); g.fill();
    g.strokeStyle = "#1c1410"; g.lineWidth = 8; g.stroke(); g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(x + 22, y + 8, 14, hh - 16); }
});
const Rail: React.FC<{ a: [number, number]; b: [number, number]; y: number; h?: number; n?: number }> = ({ a, b, y, h = 0.42, n }) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const cnt = n ?? Math.max(2, Math.round(L / 0.45)); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const m = T("railw", { color: "#f4f4f0" });
  return (<group>
    <mesh position={[(a[0] + b[0]) / 2, y + h, (a[1] + b[1]) / 2]} rotation={[0, -ang, 0]} material={m}><boxGeometry args={[L, 0.05, 0.05]} /></mesh>
    <mesh position={[(a[0] + b[0]) / 2, y + h * 0.5, (a[1] + b[1]) / 2]} rotation={[0, -ang, 0]} material={m}><boxGeometry args={[L, 0.025, 0.025]} /></mesh>
    {Array.from({ length: cnt + 1 }).map((_, i) => { const k = i / cnt; return <mesh key={i} position={[a[0] + (b[0] - a[0]) * k, y + h / 2, a[1] + (b[1] - a[1]) * k]} material={m}><boxGeometry args={[0.035, h, 0.035]} /></mesh>; })}
  </group>);
};
const Lifeboat: React.FC<{ p: [number, number, number]; side: number }> = ({ p, side }) => {
  const w = T("fw", { color: "#f2f0ea" }), o = T("lb", { color: "#ee6f22" }), steel = T("steel", { color: "#9aa0a6" });
  return (<group position={p}>
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh material={o} scale={[0.34, 0.85, 0.36]}><sphereGeometry args={[1, 20, 14]} /></mesh>
      <mesh material={B("inkb", { color: INK, side: THREE.BackSide })} scale={[0.37, 0.89, 0.39]}><sphereGeometry args={[1, 20, 14]} /></mesh>
      <mesh position={[0.13, 0, 0]} material={w} scale={[0.24, 0.8, 0.33]}><sphereGeometry args={[1, 20, 14]} /></mesh>
      {[-0.4, 0, 0.4].map((y) => <mesh key={y} position={[0.2, y, side * 0.2]} rotation={[Math.PI / 2, 0, 0]} material={B("lbw", { color: "#24405a" })}><circleGeometry args={[0.06, 12]} /></mesh>)}
    </group>
    {[-0.7, 0.7].map((x) => <group key={x}>
      <mesh position={[x, 0.45, -side * 0.15]} rotation={[side * 0.5, 0, 0]} material={steel}><boxGeometry args={[0.07, 0.9, 0.07]} /></mesh>
      <mesh position={[x, 0.85, side * 0.05]} material={steel}><boxGeometry args={[0.06, 0.06, 0.5]} /></mesh>
      <mesh position={[x, 0.55, side * 0.25]} material={B("cable", { color: "#333" })}><boxGeometry args={[0.012, 0.6, 0.012]} /></mesh></group>)}
  </group>);
};
const Ferry: React.FC<{ t: number }> = ({ t }) => {
  const white = T("fw", { color: "#f2f0ea" });
  const red = T("fr", { color: "#b8342f" });
  const black = T("fk", { color: "#1e1e22" });
  const steel = T("steel", { color: "#9aa0a6" });
  const side = (k: string, cols: number, big: number) => { const m = T("w2" + k, { map: winTex2(k, cols, big) }); return [white, white, white, white, m, m]; };
  const front = (k: string, cols: number, big: number) => { const m = T("w2" + k, { map: winTex2(k, cols, big) }); return [m, m, white, white, white, white]; };
  const bob = Math.sin(t * 1.1) * 0.04;
  return (
    <group position={[-8.8, -1.25 + bob, -5.2]} rotation={[0, -0.5, Math.sin(t * 0.8) * 0.006]}>
      <mesh geometry={HULL_GEO} material={T("hull2", { map: hullTex2() })} castShadow receiveShadow />
      <mesh geometry={HULL_GEO} material={B("inkb", { color: INK, side: THREE.BackSide })} scale={[1.006, 1.004, 1.02]} />
      {/* deck + bulwark rail along the whole hull */}
      <Box p={[-1.0, 2.84, 0]} s={[11.6, 0.08, 3.1]} m={T("deck", { color: "#cfc7b6" })} />
      <Rail a={[-7.0, 1.55]} b={[3.6, 1.62]} y={2.86} /><Rail a={[-7.0, -1.55]} b={[3.6, -1.62]} y={2.86} />
      <Rail a={[3.6, 1.62]} b={[6.6, 0.9]} y={2.86} /><Rail a={[3.6, -1.62]} b={[6.6, -0.9]} y={2.86} /><Rail a={[6.6, 0.9]} b={[7.6, 0]} y={2.86} /><Rail a={[6.6, -0.9]} b={[7.6, 0]} y={2.86} />
      {/* deck A: long passenger deck with big windows */}
      <Box p={[-1.3, 3.55, 0]} s={[9.6, 1.35, 2.9]} m={side("A", 16, 0.62)} />
      <Box p={[-1.3, 4.26, 0]} s={[10.0, 0.08, 3.2]} m={white} />
      <Rail a={[-6.3, 1.58]} b={[3.7, 1.58]} y={4.3} /><Rail a={[-6.3, -1.58]} b={[3.7, -1.58]} y={4.3} />
      {/* deck B with the LAST BOAT sign on its front face */}
      <Box p={[-0.6, 4.85, 0]} s={[7.4, 1.1, 2.6]} m={side("B", 12, 0.55)} />
      <Box p={[-0.6, 5.44, 0]} s={[7.8, 0.08, 2.9]} m={white} />
      <mesh position={[3.12, 4.85, 0]} rotation={[0, Math.PI / 2, 0]} material={B("sign", { map: signTex() })}><planeGeometry args={[2.5, 0.62]} /></mesh>
      <mesh position={[-0.6, 4.85, 1.31]} material={B("sign", { map: signTex() })}><planeGeometry args={[3.6, 0.86]} /></mesh>
      <Rail a={[-4.4, 1.44]} b={[3.2, 1.44]} y={5.48} /><Rail a={[-4.4, -1.44]} b={[3.2, -1.44]} y={5.48} /><Rail a={[3.2, 1.44]} b={[3.2, -1.44]} y={5.48} />
      {/* bridge with slanted wrap-around windows + bridge wings */}
      <Box p={[1.3, 6.0, 0]} s={[2.6, 1.0, 2.4]} m={[T("brf", { map: bridgeTex() }), white, white, white, T("brs", { map: winTex2("C", 4, 0.6) }), T("brs", { map: winTex2("C", 4, 0.6) })]} />
      <Box p={[1.3, 6.55, 0]} s={[3.0, 0.1, 3.6]} m={T("roof", { color: "#b8342f" })} />
      {[-1.6, 1.6].map((z) => <Box key={z} p={[2.0, 6.05, z]} s={[0.9, 0.08, 0.7]} m={white} />)}
      {/* funnels: red, white band, black top */}
      {[-3.6, -2.0].map((x) => <group key={x}>
        <Cyl p={[x, 6.6, 0]} r={0.6} rt={0.52} h={2.4} m={red} />
        <Cyl p={[x, 7.25, 0]} r={0.545} h={0.22} m={white} />
        <Cyl p={[x, 7.95, 0]} r={0.53} h={0.5} m={black} />
      </group>)}
      {/* mast, radar (turning), lamps, signal lines */}
      <Cyl p={[2.4, 7.6, 0]} r={0.07} rt={0.05} h={2.2} m={white} />
      <Box p={[2.4, 8.2, 0]} s={[0.08, 0.08, 1.4]} m={white} />
      <group position={[2.4, 8.75, 0]} rotation={[0, t * 2.2, 0]}><Box p={[0, 0, 0]} s={[0.12, 0.12, 1.0]} m={steel} /></group>
      <mesh position={[2.4, 8.95, 0]} material={B("lamp", { color: "#fff1b0" })}><sphereGeometry args={[0.07, 10, 8]} /></mesh>
      <mesh position={[0.2, 7.0, 0]} rotation={[0, 0, -0.62]} material={B("cable", { color: "#333" })}><boxGeometry args={[0.015, 4.4, 0.015]} /></mesh>
      {/* lifeboats on davits both sides */}
      {[-5.2, -3.4, -1.6].map((x) => [1, -1].map((sd) => <Lifeboat key={x + "_" + sd} p={[x, 4.65, sd * 1.75]} side={sd} />))}
      {/* vents + deck bollards + anchor */}
      {[[-5.8, 4.4, 0.6], [-5.8, 4.4, -0.6], [-0.2, 5.6, 0.5]].map(([x, y, z], i) => <group key={i}><Cyl p={[x, y, z]} r={0.08} h={0.35} m={white} />
        <mesh position={[x + 0.08, y + 0.2, z]} rotation={[0, 0, Math.PI / 2]} material={white}><cylinderGeometry args={[0.14, 0.09, 0.2, 14]} /></mesh></group>)}
      {[[5.2, 0.6], [5.2, -0.6], [-6.4, 0.9], [-6.4, -0.9]].map(([x, z], i) => <Cyl key={i} p={[x, 3.0, z]} r={0.1} h={0.26} m={black} />)}
      <group position={[6.6, 2.0, 1.18]} rotation={[0, 0.5, 0]}>
        <mesh material={T("anchor", { color: "#2a2c30" })}><boxGeometry args={[0.08, 0.7, 0.06]} /></mesh>
        <mesh position={[0, -0.35, 0]} rotation={[0, 0, Math.PI / 2]} material={T("anchor", { color: "#2a2c30" })}><torusGeometry args={[0.22, 0.04, 8, 16, Math.PI]} /></mesh>
      </group>
      {/* open bow door with lit car deck + ramp onto the pier */}
      <group position={[4.4, 1.55, 1.62]}>
        <mesh material={B("doorin", { color: "#2b2f36" })}><boxGeometry args={[1.8, 1.8, 0.06]} /></mesh>
        <mesh position={[0, 0.0, 0.04]} material={B("doorlight", { color: "#ffe7a8", transparent: true, opacity: 0.55 })}><planeGeometry args={[1.5, 1.3]} /></mesh>
        <mesh position={[0, 0.75, 0.05]} material={B("lamp", { color: "#fff1b0" })}><boxGeometry args={[0.3, 0.06, 0.04]} /></mesh>
        <Box p={[0, 0.98, 0.05]} s={[2.0, 0.12, 0.12]} m={steel} /><Box p={[-0.98, 0, 0.05]} s={[0.12, 2.0, 0.12]} m={steel} /><Box p={[0.98, 0, 0.05]} s={[0.12, 2.0, 0.12]} m={steel} />
        <group position={[0, -0.85, 1.25]} rotation={[0.5, 0, 0]}>
          <mesh material={steel} castShadow><boxGeometry args={[1.5, 0.08, 2.6]} /></mesh>
          {Array.from({ length: 9 }).map((_, i) => <mesh key={i} position={[0, 0.05, -1.15 + i * 0.29]} material={T("steeld", { color: "#7e858b" })}><boxGeometry args={[1.45, 0.025, 0.05]} /></mesh>)}
          {[-0.72, 0.72].map((x) => <group key={x}><mesh position={[x, 0.5, 0]} material={steel}><boxGeometry args={[0.05, 0.05, 2.6]} /></mesh>
            {[-1.2, -0.4, 0.4, 1.2].map((z) => <mesh key={z} position={[x, 0.25, z]} material={steel}><boxGeometry args={[0.04, 0.5, 0.04]} /></mesh>)}</group>)}
        </group>
      </group>
      {/* thick dark smoke from both funnels */}
      {Array.from({ length: 14 }).map((_, i) => { const k = ((t * 0.22 + i / 14) % 1), x0 = i % 2 ? -3.6 : -2.0; return (
        <mesh key={"s" + i} position={[x0 - k * 7, 8.4 + k * 3.4, -k * 1.8]} material={B("smk" + (i % 4), { color: ["#4a4e52", "#5b5f63", "#6a6e72", "#3e4246"][i % 4], transparent: true, opacity: 0.7 - k * 0.45, depthWrite: false })} scale={0.6 + k * 2.0}>
          <sphereGeometry args={[1, 16, 12]} /></mesh>); })}
      {/* bow wave / foam against the hull */}
      {Array.from({ length: 16 }).map((_, i) => <mesh key={"f" + i} position={[-6 + i * 0.85, 0.36, (i % 2 ? 1 : -1) * (1.75 + 0.1 * Math.sin(t * 3 + i))]} rotation={[-Math.PI / 2, 0, 0]}
        material={B("foam2", { color: "#eef6f4", transparent: true, opacity: 0.8 })}><circleGeometry args={[0.28 + (i % 3) * 0.1, 12]} /></mesh>)}
    </group>
  );
};

const Rope: React.FC<{ a: [number, number, number]; b: [number, number, number]; sag?: number; r?: number }> = ({ a, b, sag = 0.3, r = 0.045 }) => {
  const geo = useMemo(() => {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), M = A.clone().lerp(Bv, 0.5); M.y -= sag;
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, M, Bv), 24, r, 8, false);
  }, [a.join(), b.join(), sag, r]);
  return <group><mesh geometry={geo} material={T("rope", { color: "#b58d55" })} /><mesh geometry={geo} material={B("inkb", { color: INK, side: THREE.BackSide })} scale={1.0} /></group>;
};
const Post: React.FC<{ p: [number, number, number]; h?: number }> = ({ p, h = 1.3 }) => (
  <group position={p}>
    <Cyl p={[0, h / 2 - 0.9, 0]} r={0.17} h={h + 0.9} m={T("post", { color: "#8a5a34" })} />
    <Cyl p={[0, h - 0.92 + 0.45 + 0.02, 0]} r={0.175} h={0.04} m={T("postt", { color: "#b07a4c" })} />
    <mesh position={[0, h * 0.62 - 0.9 + 0.45, 0]} material={T("rope", { color: "#b58d55" })}><torusGeometry args={[0.19, 0.04, 8, 24]} /></mesh>
  </group>
);
const Bollard: React.FC<{ p: [number, number, number] }> = ({ p }) => (
  <group position={p}>
    <Cyl p={[0, 0.18, 0]} r={0.16} rt={0.13} h={0.36} m={T("iron", { color: "#3b3f45" })} />
    <Cyl p={[0, 0.4, 0]} r={0.22} h={0.1} m={T("iron", { color: "#3b3f45" })} />
  </group>
);

export const Harbor: React.FC<{ t: number; lite?: boolean; sunX?: number; sunY?: number; rays?: number; burst?: [number, number, number, number]; illu?: any }> = ({ t, sunX = 14, sunY = 16, rays = 1, burst, illu }) => {
  HSTYLE.paint = illu === "paint"; HSTYLE.flat = illu === "flat";
  const P = HSTYLE.paint;
  return (
    <group>
      <hemisphereLight args={["#d4e4ee", "#4a4038", 0.85]} />
      <directionalLight position={[sunX, sunY, 6]} intensity={P ? 2.9 : 2.4} color="#fff6e6" castShadow={P} shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={80} shadow-bias={-0.0004} shadow-radius={6} />
      {P ? <directionalLight position={[-6, 5, -12]} intensity={1.1} color="#bcd8ff" /> : null}
      <directionalLight position={[-12, 6, 10]} intensity={0.5} color="#a8c4d6" />
      {/* sky + sun */}
      <mesh material={B("sky" + (HSTYLE.flat ? "f" : ""), { map: skyTex(), side: THREE.BackSide, fog: false })} rotation={[0, 1.2, 0]}><sphereGeometry args={[380, 48, 24]} /></mesh>
      <mesh position={[sunX * 9, sunY * 7, -300]} material={B("rays", { map: raysTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: (HSTYLE.flat ? 0 : 0.28) * rays, fog: false })}>
        <planeGeometry args={[300, 300]} /></mesh>
      {/* sea + far headland */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, -100]} material={T("sea", { map: seaTex() })}><planeGeometry args={[900, 700]} /></mesh>
      <mesh position={[150, -6, -260]} scale={[90, 22, 30]} material={T("hill", { color: "#5f7d66" })}><sphereGeometry args={[1, 32, 16]} /></mesh>
      <mesh position={[60, -4, -300]} scale={[50, 12, 20]} material={T("hill2", { color: "#7a948a" })}><sphereGeometry args={[1, 32, 16]} /></mesh>
      {/* foam where the hull meets the water */}
      {Array.from({ length: 30 }).map((_, i) => <mesh key={i} position={[-12 + i * 0.5 + Math.sin(i) * 0.2, -0.88, -3.2 + i * 0.22 + Math.sin(t * 2 + i) * 0.05]} rotation={[-Math.PI / 2, 0, 0]}
        material={B("foam", { color: "#e8f4f2", transparent: true, opacity: 0.75 })}><circleGeometry args={[0.25 + (i % 3) * 0.12, 12]} /></mesh>)}
      <Ferry t={t} />
      {/* the pier */}
      <mesh receiveShadow position={[4.5, -0.18, 0.5]} material={[T("dside", { map: woodSide() }), T("dside", { map: woodSide() }), T("dtop", { map: planks() }), T("dside", { map: woodSide() }), T("dside", { map: woodSide() }), T("dside", { map: woodSide() })]}>
        <boxGeometry args={[17, 0.36, 9]} /></mesh>
      <mesh position={[4.5, -0.18, 0.5]} material={B("inkb", { color: INK, side: THREE.BackSide })} scale={[1.004, 1.15, 1.006]}><boxGeometry args={[17, 0.36, 9]} /></mesh>
      {[-3.6, -0.8, 2.0, 4.8, 7.6, 10.4].map((x) => <Cyl key={x} p={[x, -0.9, -4.1]} r={0.2} h={1.4} m={T("pile", { color: "#5a3a22" })} />)}
      {/* posts + rope along the back-right edge, a stump at the front */}
      {[[6.5, -3.4], [9.0, -3.4], [11.5, -3.4], [12.6, -1.0], [12.6, 1.5]].map(([x, z], i) => <Post key={i} p={[x, 0, z]} />)}
      <Rope a={[6.5, 0.85, -3.4]} b={[9.0, 0.85, -3.4]} />
      <Rope a={[9.0, 0.85, -3.4]} b={[11.5, 0.85, -3.4]} />
      <Rope a={[11.5, 0.85, -3.4]} b={[12.6, 0.85, -1.0]} />
      <Rope a={[12.6, 0.85, -1.0]} b={[12.6, 0.85, 1.5]} />
      <Post p={[5.2, 0, 4.2]} h={0.55} />
      <Bollard p={[-1.6, 0, -3.3]} /><Bollard p={[-2.2, 0, 3.0]} /><Bollard p={[3.0, 0, -3.5]} />
      {/* mooring ropes from the ferry to the bollards */}
      <Rope a={[-1.6, 0.38, -3.3]} b={[-3.4, 1.6, -3.4]} sag={0.5} r={0.05} />
      {/* rope coil */}
      {[0, 1, 2].map((k) => <mesh key={k} position={[-2.6, 0.04 + k * 0.05, 1.6]} rotation={[-Math.PI / 2, 0, 0]} material={T("rope", { color: "#b58d55" })}><torusGeometry args={[0.32 - k * 0.07, 0.045, 8, 28]} /></mesh>)}
      {/* seagulls */}
      {[[-14, 9, -20], [-10, 11, -26], [16, 8, -22], [20, 10.5, -28], [12, 12, -35]].map(([x, y, z], i) => (
        <mesh key={i} position={[x + Math.sin(t * 0.6 + i) * 1.2, y + Math.sin(t * 2.2 + i) * 0.25, z]} material={B("gull", { map: gullTex(), transparent: true, depthWrite: false })} scale={[1.6, 0.8, 1]}>
          <planeGeometry args={[1, 1]} /></mesh>))}
      {/* golden burst behind the tickets */}
      {burst ? <mesh position={[burst[0], burst[1], burst[2]]} material={B("burst", { map: raysTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6, color: "#ffd98a" })}>
        <planeGeometry args={[burst[3], burst[3]]} /></mesh> : null}
      <fog attach="fog" args={["#a9bcc4", 90, 380]} />
    </group>
  );
};
