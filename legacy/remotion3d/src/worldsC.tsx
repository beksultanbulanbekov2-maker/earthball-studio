// v3 adventure worlds (owner 2026-12-07: "фондор деталдуу, кызыктуу, атмосфера, аура, эффект, фильтр менен толсун,
// ар бир фон сценарийдин маанисине жараша"). Same drawing language as worlds2d (painted shapes, warm brown ink, painted light),
// but darker, richer, deeper: layered haze, rim-lit silhouettes, glowing sources, fog and particles live in 3D.
// themes: jungle (ruins at golden dusk), cave (crystal cavern, torch + crystal light).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Glow, Motes } from "./inst";
import { INK, rng, tex, blurred, vgrad, inked, mixc } from "./illus";

type G = CanvasRenderingContext2D; type V3 = [number, number, number];
const TAU = Math.PI * 2;
export const THEME_C: Record<string, string> = { pano_jungle: "jungle", pano_cave: "cave", pano_snow: "antarctic" };   // pano_snow -> v3 only (Video.tsx gates on V3)

const ridge = (W: number, seed: number, base: number, amp: number, n = 7) => {
  const r = rng(seed); const ks = Array.from({ length: n }, (_, i) => [i + 1 + Math.floor(r() * 3) * (i + 1), r() * TAU, (r() * 0.8 + 0.2) / (i + 1)]);
  return (x: number) => base - amp * ks.reduce((s, [k, ph, a]) => s + a * Math.sin((TAU * k * x) / W + ph), 0);
};
const fillRidge = (g: G, W: number, H: number, f: (x: number) => number, fill: string | CanvasGradient, rim?: string, rimW = 6) => {
  g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, f(x)); g.lineTo(W, H); g.closePath(); g.fillStyle = fill; g.fill();
  if (rim) { g.beginPath(); for (let x = 0; x <= W; x += 6) (x ? g.lineTo(x, f(x) + rimW / 2) : g.moveTo(x, f(x) + rimW / 2)); g.lineWidth = rimW; g.strokeStyle = rim; g.stroke(); }
};
const radial = (g: G, x: number, y: number, r: number, c: string, a = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; };
const blob = (g: G, x: number, y: number, r: number, n: number, rr: () => number, fill: string | CanvasGradient, ink = 0) => {
  g.beginPath(); for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, k = r * (0.82 + rr() * 0.3); const px = x + Math.cos(a) * k, py = y + Math.sin(a) * k * 0.8; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath(); g.fillStyle = fill; g.fill(); if (ink) { g.lineWidth = ink; g.strokeStyle = INK; g.stroke(); } };

// ================================================================== JUNGLE RUINS AT DUSK
const jSky = () => tex(1024, 1024, (g) => {
  g.fillStyle = vgrad(g, 0, 1024, [[0, "#0d2238"], [0.25, "#1f4a5e"], [0.38, "#6a6a7a"], [0.45, "#d98a5a"], [0.5, "#ffc27a"], [0.53, "#ffe0a0"], [1, "#ffe0a0"]]); g.fillRect(0, 0, 1024, 1024);
  const r = rng(4); for (let i = 0; i < 260; i++) { g.globalAlpha = 0.2 + r() * 0.6; g.fillStyle = "#fff6e0"; g.beginPath(); g.arc(r() * 1024, r() * 260, r() * 1.3 + 0.3, 0, TAU); g.fill(); } g.globalAlpha = 1;
  // long painted cloud streaks lit from below
  for (let i = 0; i < 14; i++) { const y = 330 + r() * 150, x = r() * 1024, w = 160 + r() * 260; g.fillStyle = `rgba(255,${150 + r() * 60 | 0},120,${0.25 + r() * 0.3})`; g.beginPath(); g.ellipse(x, y, w, 7 + r() * 9, 0, 0, TAU); g.fill(); }
});
const jFar = () => tex(4096, 1024, (g) => blurred(g, 4096, 1024, 3, (q) => {
  const layers: [number, number, number, string, string][] = [[560, 170, 3, "#7d6a86", "#e9a07a"], [650, 140, 8, "#4e5a72", "#d98a64"], [740, 110, 13, "#2e4a52", "#b8764e"]];
  layers.forEach(([b, a, sd, c, rim], i) => {
    const f = ridge(4096, sd, b, a); fillRidge(q, 4096, 1024, f, vgrad(q, b - a, 1024, [[0, c], [1, mixc(c, "#ffd2a0", 0.45)]]), rim, 5);
    // jungle canopy fuzz on the ridge
    const r = rng(sd + 1); q.fillStyle = mixc(c, "#000", 0.12);
    for (let x = 0; x < 4096; x += 14 + r() * 10) { q.beginPath(); q.arc(x, f(x) + 6, 10 + r() * 16 + i * 4, 0, TAU); q.fill(); }
    if (i === 1) {   // distant step pyramid silhouette on the middle ridge (story: the lost temple)
      [900, 2950].forEach((px) => { const by = f(px) + 20; q.fillStyle = mixc(c, "#000", 0.2);
        for (let s = 0; s < 6; s++) q.fillRect(px - 170 + s * 26, by - (s + 1) * 34, 340 - s * 52, 36); q.fillRect(px - 22, by - 250, 44, 50);
        radial(q, px, by - 230, 70, "rgba(255,200,120,0.6)"); });
    }
    q.fillStyle = vgrad(q, b - a * 0.4, b + 200, [[0, "rgba(255,200,160,0)"], [1, "rgba(255,190,150,0.32)"]]) as any; q.fillRect(0, b - a, 4096, 1024);   // haze
  });
  const r = rng(77); q.strokeStyle = "#2a1e22"; q.lineWidth = 3;           // birds
  for (let i = 0; i < 18; i++) { const x = r() * 4096, y = 260 + r() * 220, s = 6 + r() * 8; q.beginPath(); q.moveTo(x - s, y); q.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y); q.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y); q.stroke(); }
}), true);

const trunk = (q: G, x: number, base: number, w: number, top: number, r: () => number) => {
  q.beginPath(); q.moveTo(x - w * 1.9, base); q.bezierCurveTo(x - w * 0.9, base - 40, x - w * 0.6, base - 160, x - w * 0.5, top);
  q.lineTo(x + w * 0.5, top); q.bezierCurveTo(x + w * 0.6, base - 160, x + w * 0.9, base - 40, x + w * 1.9, base); q.closePath();
  const gr = q.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, "#ffb070"); gr.addColorStop(0.18, "#6a4a3a"); gr.addColorStop(0.6, "#3a2a26"); gr.addColorStop(1, "#1e1618");
  inked(q, gr, 4);
  q.strokeStyle = "rgba(20,10,10,0.35)"; q.lineWidth = 3; for (let k = 0; k < 7; k++) { const gx = x + (r() - 0.5) * w * 0.8; q.beginPath(); q.moveTo(gx, top); q.quadraticCurveTo(gx + (r() - 0.5) * 20, (top + base) / 2, gx + (r() - 0.5) * 40, base); q.stroke(); }
  q.fillStyle = "rgba(90,150,70,0.55)"; for (let k = 0; k < 10; k++) { q.beginPath(); q.ellipse(x + (r() - 0.5) * w, top + r() * (base - top), 10 + r() * 20, 6 + r() * 10, r(), 0, TAU); q.fill(); }   // moss
};
const vine = (q: G, x: number, y0: number, len: number, r: () => number) => {
  q.strokeStyle = "#1f3a22"; q.lineWidth = 6; q.beginPath(); q.moveTo(x, y0); const sw = (r() - 0.5) * 80;
  q.bezierCurveTo(x + sw, y0 + len * 0.3, x - sw, y0 + len * 0.7, x + sw * 0.3, y0 + len); q.stroke();
  for (let k = 0; k < len / 34; k++) { const u = k * 34 / len, px = x + sw * Math.sin(u * 3) * 0.6, py = y0 + u * len; q.fillStyle = k % 2 ? "#3f7a3a" : "#5aa04a";
    q.beginPath(); q.ellipse(px + (k % 2 ? 12 : -12), py, 14, 7, k % 2 ? 0.6 : -0.6, 0, TAU); q.fill(); }
};
const temple = (q: G, cx: number, base: number, r: () => number) => {
  const steps = 7, w0 = 1150, sh = 92;
  for (let s = 0; s < steps; s++) { const w = w0 - s * 130, y = base - (s + 1) * sh;
    q.beginPath(); q.rect(cx - w / 2, y, w, sh); inked(q, vgrad(q, y, y + sh, [[0, "#9a9a82"], [0.15, "#7a7a66"], [1, "#4a4a42"]]), 4);
    q.fillStyle = "rgba(255,180,110,0.35)"; q.fillRect(cx - w / 2, y, w * 0.3, sh);                       // dusk light from the left
    for (let bx = cx - w / 2 + 40; bx < cx + w / 2 - 40; bx += 80 + r() * 40) { q.strokeStyle = "rgba(30,30,25,0.45)"; q.lineWidth = 2.5; q.strokeRect(bx, y + 14, 60, sh - 28); }
    for (let k = 0; k < 6; k++) { q.fillStyle = "rgba(70,130,60,0.7)"; q.beginPath(); q.ellipse(cx - w / 2 + r() * w, y + sh - 6, 30 + r() * 50, 12, 0, 0, TAU); q.fill(); } }
  // stairs
  q.beginPath(); q.moveTo(cx - 120, base); q.lineTo(cx - 70, base - steps * sh); q.lineTo(cx + 70, base - steps * sh); q.lineTo(cx + 120, base); q.closePath(); inked(q, vgrad(q, base - steps * sh, base, [[0, "#8a8672"], [1, "#5a5848"]]), 4);
  for (let y = base; y > base - steps * sh; y -= 26) { q.strokeStyle = "rgba(30,30,25,0.5)"; q.lineWidth = 2; q.beginPath(); q.moveTo(cx - 118, y); q.lineTo(cx + 118, y); q.stroke(); }
  // shrine with a glowing doorway
  const ty = base - steps * sh; q.beginPath(); q.rect(cx - 170, ty - 210, 340, 210); inked(q, vgrad(q, ty - 210, ty, [[0, "#8e8a74"], [1, "#5e5a4a"]]), 4);
  radial(q, cx, ty - 80, 260, "rgba(120,255,220,0.55)"); q.beginPath(); q.moveTo(cx - 60, ty); q.lineTo(cx - 60, ty - 120); q.quadraticCurveTo(cx, ty - 175, cx + 60, ty - 120); q.lineTo(cx + 60, ty); q.closePath(); inked(q, "#aaffe8", 4);
  // carved face above the door
  q.fillStyle = "rgba(30,30,25,0.6)"; q.fillRect(cx - 100, ty - 195, 200, 14); q.beginPath(); q.arc(cx - 50, ty - 160, 14, 0, TAU); q.arc(cx + 50, ty - 160, 14, 0, TAU); q.fill();
};
const jMid = () => tex(4096, 1536, (g) => blurred(g, 4096, 1536, 1.6, (q) => {
  const r = rng(23), B = 1536;
  // back canopy wall (dark, rim-lit)
  for (let i = 0; i < 70; i++) blob(q, (i / 70) * 4096 + r() * 40, 300 + r() * 260, 110 + r() * 90, 14, r, vgrad(q, 150, 700, [[0, "#2e5a3a"], [1, "#16302a"]]));
  for (let i = 0; i < 70; i++) { const x = (i / 70) * 4096 + r() * 60, y = 250 + r() * 220; q.fillStyle = "rgba(255,170,90,0.28)"; q.beginPath(); q.ellipse(x - 30, y - 40, 60, 24, -0.3, 0, TAU); q.fill(); }
  q.fillStyle = vgrad(q, 500, B, [[0, "#1c3a2e"], [1, "#2a4632"]]) as any; q.fillRect(0, 560, 4096, B - 560);
  temple(q, 1380, B - 60, r);
  // broken colonnade
  [2350, 2560, 2770, 2980].forEach((x, i) => { const h = 380 + r() * 260 - (i === 2 ? 220 : 0); q.beginPath(); q.rect(x - 46, B - 60 - h, 92, h); inked(q, vgrad(q, B - h, B, [[0, "#a8a48c"], [1, "#5a584a"]]), 4);
    q.fillStyle = "rgba(255,180,110,0.3)"; q.fillRect(x - 46, B - 60 - h, 26, h); for (let y = B - 60 - h + 40; y < B - 60; y += 60) { q.strokeStyle = "rgba(30,30,25,0.4)"; q.lineWidth = 2; q.beginPath(); q.moveTo(x - 46, y); q.lineTo(x + 46, y); q.stroke(); }
    q.beginPath(); q.rect(x - 64, B - 60 - h - 26, 128, 26); inked(q, "#8e8a74", 4); });
  // giant trees with buttress roots and lianas
  [180, 760, 2100, 3320, 3800].forEach((x) => { trunk(q, x, B - 40, 70 + r() * 40, 0, r); });
  for (let i = 0; i < 40; i++) vine(q, r() * 4096, 0, 300 + r() * 700, r);
  // foreground canopy at the very top (frames the shot)
  for (let i = 0; i < 46; i++) blob(q, (i / 46) * 4096, 40 + r() * 70, 120 + r() * 80, 12, r, vgrad(q, 0, 220, [[0, "#10241c"], [1, "#24482e"]]), 3);
  // undergrowth
  for (let i = 0; i < 120; i++) { const x = r() * 4096, y = B - 40 - r() * 140; const c = r() < 0.5 ? "#2f6a36" : "#468a3e"; q.fillStyle = c;
    for (let k = 0; k < 5; k++) { q.beginPath(); q.ellipse(x + (k - 2) * 14, y, 40 + r() * 20, 12, (k - 2) * 0.5, 0, TAU); q.fill(); } }
  q.fillStyle = vgrad(q, B - 380, B, [[0, "rgba(255,180,120,0)"], [1, "rgba(255,170,110,0.14)"]]) as any; q.fillRect(0, B - 380, 4096, 380);   // ground haze
}), true);
const jFloor = () => tex(4096, 4096, (g) => {
  const S = 4096, C = S / 2, ppu = S / 44, r = rng(31);
  g.fillStyle = "#24402c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "#2e5a34" : "#1c3626"; g.fillRect(r() * S, r() * S, 4 + r() * 10, 2 + r() * 4); }
  // flagstone path across the clearing
  for (let i = 0; i < 260; i++) { const x = C + (r() - 0.5) * 34 * ppu, y = C + (r() - 0.5) * 6.4 * ppu - (x - C) * 0.08, s = (0.2 + r() * 0.2) * ppu;
    g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.lineTo(x + Math.cos(a) * s * (0.8 + r() * 0.3), y + Math.sin(a) * s * 0.7 * (0.8 + r() * 0.3)); } g.closePath();
    g.fillStyle = mixc("#6e6a56", "#3e4034", r()); g.fill(); g.lineWidth = 4; g.strokeStyle = "#142016"; g.stroke(); g.fillStyle = "rgba(255,170,100,0.10)"; g.fill(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = ["#7a5a2a", "#a8742e", "#5a8a3a"][i % 3]; g.beginPath(); g.ellipse(r() * S, r() * S, 10 + r() * 14, 5 + r() * 6, r() * 3, 0, TAU); g.fill(); }  // fallen leaves
  radial(g, C - 3 * ppu, C - 2 * ppu, 9 * ppu, "rgba(255,190,110,0.35)");
  const ao = g.createRadialGradient(C, C, 8 * ppu, C, C, 22 * ppu); ao.addColorStop(0, "rgba(0,0,0,0)"); ao.addColorStop(1, "rgba(5,15,10,0.7)"); g.fillStyle = ao; g.fillRect(0, 0, S, S);
});

// ================================================================== CRYSTAL CAVE
const crystal = (q: G, x: number, base: number, h: number, c: string, r: () => number, glow = true) => {
  if (glow) radial(q, x, base - h * 0.5, h * 1.3, c.replace("1)", "0.45)"));
  const n = 3 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.32 + (r() - 0.5) * 0.2, hh = h * (0.5 + r() * 0.6), w = h * 0.16 * (0.7 + r() * 0.5);
    const tx = x + Math.sin(a) * hh, ty = base - Math.cos(a) * hh, nx = Math.cos(a) * w, ny = Math.sin(a) * w;
    q.beginPath(); q.moveTo(x - nx, base - ny); q.lineTo(tx - nx * 0.7, ty - ny * 0.7 + w * 0.4); q.lineTo(tx, ty - w * 0.6); q.lineTo(tx + nx * 0.7, ty + ny * 0.7 + w * 0.4); q.lineTo(x + nx, base + ny); q.closePath();
    const gr = q.createLinearGradient(x - nx, 0, x + nx, 0); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, c); gr.addColorStop(1, mixc(c.replace(/rgba\((\d+),(\d+),(\d+),1\)/, "rgb($1,$2,$3)"), "#000", 0.5));
    inked(q, gr, 3.5); q.strokeStyle = "rgba(255,255,255,0.8)"; q.lineWidth = 3; q.beginPath(); q.moveTo(x - nx * 0.3, base); q.lineTo(tx - nx * 0.2, ty); q.stroke(); }
};
const cWall = () => tex(6144, 1536, (g) => blurred(g, 6144, 1536, 1.4, (q) => {
  const r = rng(51), W = 6144, B = 1536;
  q.fillStyle = vgrad(q, 0, B, [[0, "#0a0a1e"], [0.4, "#1c1838"], [1, "#2a2244"]]) as any; q.fillRect(0, 0, W, B);
  // rock masses with strata and rim light
  for (let i = 0; i < 60; i++) { const x = r() * W, y = 300 + r() * 1100, s = 160 + r() * 260;
    blob(q, x, y, s, 11, r, vgrad(q, y - s, y + s, [[0, mixc("#3a3058", "#55487a", r())], [1, "#14102a"]]), 3);
    q.strokeStyle = "rgba(10,8,24,0.5)"; q.lineWidth = 3; for (let k = 0; k < 5; k++) { const yy = y - s * 0.5 + k * s * 0.22; q.beginPath(); q.moveTo(x - s * 0.8, yy); q.quadraticCurveTo(x, yy + (r() - 0.5) * 30, x + s * 0.8, yy); q.stroke(); } }
  // crystal clusters glowing on the wall
  const cols = ["rgba(90,240,255,1)", "rgba(220,110,255,1)", "rgba(120,170,255,1)", "rgba(255,120,200,1)"];
  for (let i = 0; i < 46; i++) crystal(q, r() * W, 500 + r() * 1000, 90 + r() * 200, cols[i % 4], r);
  // stalactites along the top
  for (let x = 0; x < W; x += 40 + r() * 90) { const l = 80 + r() * 320, w = 24 + r() * 50; q.beginPath(); q.moveTo(x - w, 0); q.quadraticCurveTo(x - w * 0.3, l * 0.6, x, l); q.quadraticCurveTo(x + w * 0.3, l * 0.6, x + w, 0); q.closePath();
    inked(q, vgrad(q, 0, l, [[0, "#14102a"], [1, "#4a3e70"]]), 3); q.fillStyle = "rgba(140,220,255,0.6)"; q.beginPath(); q.arc(x, l + 6, 4, 0, TAU); q.fill(); }
  // two glittering underground waterfalls
  [1600, 4700].forEach((x) => { q.fillStyle = vgrad(q, 200, B, [[0, "rgba(140,220,255,0.15)"], [1, "rgba(160,240,255,0.65)"]]) as any; q.fillRect(x - 60, 200, 120, B - 200);
    q.strokeStyle = "rgba(230,250,255,0.7)"; q.lineWidth = 3; for (let k = 0; k < 14; k++) { const xx = x - 50 + r() * 100; q.beginPath(); q.moveTo(xx, 200 + r() * 300); q.lineTo(xx + (r() - 0.5) * 6, B); q.stroke(); }
    radial(q, x, B - 40, 260, "rgba(120,220,255,0.5)"); });
  q.fillStyle = vgrad(q, B - 420, B, [[0, "rgba(90,120,220,0)"], [1, "rgba(90,140,230,0.35)"]]) as any; q.fillRect(0, B - 420, W, 420);   // floor mist
}), true);
const cFloor = () => tex(4096, 4096, (g) => {
  const S = 4096, C = S / 2, ppu = S / 44, r = rng(61);
  g.fillStyle = "#1a1630"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 400; i++) { const x = r() * S, y = r() * S, s = (0.3 + r() * 0.9) * ppu; g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3, 0, TAU); g.fillStyle = mixc("#2a2448", "#14102a", r()); g.fill(); g.lineWidth = 4; g.strokeStyle = "#0c0a1a"; g.stroke(); }
  // wet puddles reflecting crystal light
  const cols = ["rgba(90,240,255,0.55)", "rgba(220,110,255,0.5)", "rgba(120,170,255,0.5)"];
  for (let i = 0; i < 26; i++) { const x = C + (r() - 0.5) * 30 * ppu, y = C + (r() - 0.5) * 30 * ppu; radial(g, x, y, (1.5 + r() * 3) * ppu, cols[i % 3]); }
  for (let i = 0; i < 12; i++) { const x = C + (r() - 0.5) * 20 * ppu, y = C + (r() - 0.5) * 14 * ppu; g.beginPath(); g.ellipse(x, y, (0.8 + r()) * ppu, (0.4 + r() * 0.4) * ppu, 0, 0, TAU);
    g.fillStyle = "rgba(150,200,255,0.25)"; g.fill(); g.lineWidth = 3; g.strokeStyle = "rgba(200,240,255,0.5)"; g.stroke(); }
  radial(g, C, C, 8 * ppu, "rgba(255,180,110,0.28)");          // torch pool in the middle
  const ao = g.createRadialGradient(C, C, 7 * ppu, C, C, 22 * ppu); ao.addColorStop(0, "rgba(0,0,0,0)"); ao.addColorStop(1, "rgba(0,0,10,0.8)"); g.fillStyle = ao; g.fillRect(0, 0, S, S);
});

// ================================================================== ANTARCTICA (polar dusk, aurora, glacier)
const aSky = () => tex(1024, 1024, (g) => {
  g.fillStyle = vgrad(g, 0, 1024, [[0, "#050a24"], [0.22, "#0e1c4a"], [0.36, "#2a3a78"], [0.44, "#7a6aa8"], [0.49, "#f0a8a8"], [0.52, "#ffd2b0"], [1, "#ffd2b0"]]); g.fillRect(0, 0, 1024, 1024);
  const r = rng(12); for (let i = 0; i < 700; i++) { g.globalAlpha = 0.25 + r() * 0.75; g.fillStyle = r() < 0.15 ? "#cfe0ff" : "#fffaf0"; g.beginPath(); g.arc(r() * 1024, r() * 380, r() * 1.4 + 0.3, 0, TAU); g.fill(); } g.globalAlpha = 1;
});
const auroraTex = () => tex(2048, 512, (g) => blurred(g, 2048, 512, 6, (q) => {
  for (let band = 0; band < 3; band++) { const r = rng(40 + band);
    for (let x = 0; x < 2048; x += 3) { const y = 300 + Math.sin(x / 2048 * TAU * (2 + band) + band) * 60 + Math.sin(x / 2048 * TAU * 7 + band * 2) * 20;
      const h = 120 + Math.sin(x / 2048 * TAU * 5 + band) * 60 + r() * 30;
      const gr = q.createLinearGradient(0, y - h, 0, y); gr.addColorStop(0, "rgba(120,80,255,0)"); gr.addColorStop(0.55, band === 1 ? "rgba(180,90,255,0.35)" : "rgba(80,255,170,0.32)"); gr.addColorStop(1, "rgba(160,255,200,0.75)");
      q.fillStyle = gr; q.fillRect(x, y - h, 3, h); } }
}), true);
const aFar = () => tex(4096, 1024, (g) => blurred(g, 4096, 1024, 2.5, (q) => {
  const lay: [number, number, number, string, string][] = [[520, 220, 21, "#6a74b0", "#ffc8c0"], [640, 170, 27, "#4a5a9a", "#ffb8b0"], [760, 120, 33, "#2e3e78", "#e8a0b0"]];
  lay.forEach(([b, a, sd, c, rim], i) => { const f = ridge(4096, sd, b, a, 9); const fs = (x: number) => f(x) - Math.abs(Math.sin(x / 37 + sd)) * 26;   // jagged peaks
    fillRidge(q, 4096, 1024, fs, vgrad(q, b - a, 1024, [[0, mixc(c, "#ffffff", 0.35)], [0.3, c], [1, mixc(c, "#000", 0.2)]]), rim, 4);
    const r = rng(sd); q.strokeStyle = "rgba(255,255,255,0.35)"; q.lineWidth = 3;     // snow gullies
    for (let k = 0; k < 120; k++) { const x = r() * 4096, y = fs(x) + 6; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (r() - 0.5) * 40, y + 40 + r() * 80); q.stroke(); }
    q.fillStyle = vgrad(q, b - a * 0.3, b + 220, [[0, "rgba(200,190,255,0)"], [1, `rgba(220,200,255,${0.25 - i * 0.05})`]]) as any; q.fillRect(0, b - a, 4096, 1024); });
}), true);
const aMid = () => tex(4096, 1536, (g) => blurred(g, 4096, 1536, 1.4, (q) => {
  const r = rng(91), B = 1536;
  // glacier front: tall blue ice cliffs with vertical fractures, lit pink from the low sun
  const top = (x: number) => 1060 + Math.sin(x / 260) * 50 + Math.sin(x / 71) * 18 + (Math.floor(x / 180) % 3) * 22;
  q.beginPath(); q.moveTo(0, B); for (let x = 0; x <= 4096; x += 8) q.lineTo(x, top(x)); q.lineTo(4096, B); q.closePath();
  q.fillStyle = vgrad(q, 1000, B, [[0, "#d8e8ff"], [0.1, "#8ab8e8"], [0.45, "#3a6ab0"], [1, "#16285e"]]); q.fill(); q.lineWidth = 4; q.strokeStyle = INK; q.stroke();
  for (let x = 0; x < 4096; x += 22 + r() * 40) { const y0 = top(x) + 10; q.strokeStyle = `rgba(10,24,80,${0.3 + r() * 0.3})`; q.lineWidth = 2 + r() * 3; q.beginPath(); q.moveTo(x, y0); q.lineTo(x + (r() - 0.5) * 30, y0 + 100 + r() * 220); q.stroke();
    if (r() < 0.3) { q.fillStyle = "rgba(220,235,255,0.35)"; q.fillRect(x + 4, y0, 5, 60 + r() * 120); } }
  for (let x = 0; x < 4096; x += 10) { q.fillStyle = "#ffffff"; q.beginPath(); q.ellipse(x, top(x) + 2, 12, 7, 0, 0, TAU); q.fill(); }     // snow cap
  q.fillStyle = "rgba(255,170,190,0.18)"; for (let x = 0; x < 4096; x += 512) q.fillRect(x, 1040, 160, 260);                               // sun-lit facets
  // research station far left: warm windows (story: the map is found near the station)
  const sx = 700, sy = 1345; q.beginPath(); q.rect(sx, sy - 120, 360, 120); inked(q, vgrad(q, sy - 120, sy, [[0, "#d84a3a"], [1, "#8a2a26"]]), 4);
  for (let k = 0; k < 5; k++) { q.fillStyle = "#ffd890"; q.fillRect(sx + 24 + k * 66, sy - 90, 40, 34); radial(q, sx + 44 + k * 66, sy - 73, 70, "rgba(255,200,120,0.45)"); }
  q.beginPath(); q.rect(sx + 380, sy - 220, 12, 220); inked(q, "#cfd6e0", 3);
  [[sx + 420, sy - 60], [sx + 470, sy - 160]].forEach(([x, y]) => { q.beginPath(); q.ellipse(x, y, 34, 34, 0, 0, TAU); inked(q, "#e8eef8", 3); });          // radar domes
  // penguin colony silhouettes on the snow shelf
  for (let k = 0; k < 70; k++) { const x = 1900 + r() * 1400, y = 1380 + r() * 90, h = 26 + r() * 14; q.fillStyle = "#14182a"; q.beginPath(); q.ellipse(x, y - h / 2, h * 0.32, h / 2, 0, 0, TAU); q.fill();
    q.fillStyle = "#f4f6ff"; q.beginPath(); q.ellipse(x + 2, y - h * 0.42, h * 0.16, h * 0.3, 0, 0, TAU); q.fill(); }
  // snow shelf in front
  q.beginPath(); q.moveTo(0, B); for (let x = 0; x <= 4096; x += 8) q.lineTo(x, 1330 + Math.sin(x / 300) * 18 + Math.sin(x / 90) * 6); q.lineTo(4096, B); q.closePath();
  q.fillStyle = vgrad(q, 1310, B, [[0, "#f0f2ff"], [1, "#9aaee0"]]); q.fill(); q.lineWidth = 3.5; q.strokeStyle = INK; q.stroke();
  for (let k = 0; k < 260; k++) { const x = r() * 4096, y = 1350 + r() * 170, l = 60 + r() * 220;      // drifts with blue shadows on the shelf
    q.strokeStyle = "rgba(90,110,190,0.35)"; q.lineWidth = 5; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + l / 2, y - 10, x + l, y + 3); q.stroke();
    q.strokeStyle = "rgba(255,255,255,0.8)"; q.lineWidth = 3; q.beginPath(); q.moveTo(x, y - 5); q.quadraticCurveTo(x + l / 2, y - 15, x + l, y - 3); q.stroke(); }
  for (let k = 0; k < 14; k++) { const x = r() * 4096, y = 1420 + r() * 80, w = 40 + r() * 90;          // dark rocks poking out of the snow
    q.beginPath(); q.moveTo(x - w, y); q.lineTo(x - w * 0.4, y - w * 0.7); q.lineTo(x + w * 0.2, y - w * 0.5); q.lineTo(x + w, y); q.closePath(); inked(q, vgrad(q, y - w, y, [[0, "#5a5470"], [1, "#24203a"]]), 3);
    q.fillStyle = "#ffffff"; q.beginPath(); q.moveTo(x - w * 0.55, y - w * 0.55); q.lineTo(x - w * 0.4, y - w * 0.7); q.lineTo(x + w * 0.2, y - w * 0.5); q.lineTo(x, y - w * 0.4); q.closePath(); q.fill(); }
  q.fillStyle = vgrad(q, B - 300, B, [[0, "rgba(200,190,255,0)"], [1, "rgba(200,190,255,0.25)"]]) as any; q.fillRect(0, B - 300, 4096, 300);
}), true);
const aFloor = () => tex(4096, 4096, (g) => {
  const S = 4096, C = S / 2, ppu = S / 44, r = rng(73);
  g.fillStyle = "#aebce0"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1600; i++) { const x = r() * S, y = r() * S, l = (0.6 + r() * 2.2) * ppu;     // sastrugi wind ripples with blue shadows
    g.strokeStyle = "rgba(70,90,170,0.35)"; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 18, x + l, y + (r() - 0.5) * 20); g.stroke();
    g.strokeStyle = "rgba(235,240,255,0.7)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 7); g.quadraticCurveTo(x + l / 2, y - 25, x + l, y - 7); g.stroke(); }
  for (let i = 0; i < 9; i++) { const x = C + (r() - 0.5) * 26 * ppu, y = C + (r() - 0.5) * 26 * ppu, s = (0.5 + r() * 0.8) * ppu;     // blue ice patches with cracks
    g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3, 0, TAU); g.fillStyle = "rgba(120,190,240,0.55)"; g.fill(); g.lineWidth = 4; g.strokeStyle = "rgba(60,110,190,0.6)"; g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 2.5; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * s * 1.6, y + (r() - 0.5) * s); g.stroke(); } }
  for (let i = 0; i < 1800; i++) { g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(r() * S, r() * S, 3, 3); }          // glitter
  radial(g, C + 4 * ppu, C - 3 * ppu, 10 * ppu, "rgba(255,190,190,0.30)");
  const ao = g.createRadialGradient(C, C, 9 * ppu, C, C, 22 * ppu); ao.addColorStop(0, "rgba(0,0,0,0)"); ao.addColorStop(1, "rgba(40,50,110,0.45)"); g.fillStyle = ao; g.fillRect(0, 0, S, S);
});
const Snowfall: React.FC<{ t: number; n?: number }> = ({ t, n = 420 }) => {
  const base = useMemo(() => { const r = rng(99); return Array.from({ length: n }, () => [r(), r(), r(), r() * 6.28, 0.5 + r()]); }, [n]);
  const mesh = useMemo(() => new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false }), n), [n]);
  const o = new THREE.Object3D();
  base.forEach((b, i) => { const [x0, y0, z0, ph, sp] = b; const y = 7 - ((y0 * 7 + t * 0.55 * sp) % 7);
    o.position.set(-10 + 20 * x0 + Math.sin(t * 0.8 * sp + ph) * 0.3 + t * 0.15, y, -10 + 14 * z0); const k = 0.012 + 0.014 * sp; o.scale.set(k, k, k); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
  mesh.instanceMatrix.needsUpdate = true; return <primitive object={mesh} />;
};

// ================================================================== props (camera-facing cards)
const B = 1010;
const card = (draw: (q: G, r: () => number) => void, seed: number) => tex(512, 1024, (g) => blurred(g, 512, 1024, 1.0, (q) => draw(q, rng(seed))));
const PDRAW: Record<string, (q: G, r: () => number) => void> = {
  fern: (q, r) => { for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + (k - 5) * 0.24, l = 330 + r() * 160; const ex = 256 + Math.cos(a) * l, ey = B + Math.sin(a) * l;
    q.strokeStyle = "#1e3a20"; q.lineWidth = 7; q.beginPath(); q.moveTo(256, B); q.quadraticCurveTo(256 + Math.cos(a) * l * 0.5, B + Math.sin(a) * l * 0.7 - 40, ex, ey); q.stroke();
    for (let s = 1; s < 12; s++) { const u = s / 12, px = 256 + (ex - 256) * u, py = B + (ey - B) * u - Math.sin(u * Math.PI) * 40; q.fillStyle = s % 2 ? "#3f8a3e" : "#5aa64a";
      q.beginPath(); q.ellipse(px, py, 34 * (1 - u * 0.6), 9, a + 1.2, 0, TAU); q.fill(); q.beginPath(); q.ellipse(px, py, 34 * (1 - u * 0.6), 9, a - 1.2, 0, TAU); q.fill(); } } },
  column: (q, r) => { q.beginPath(); q.rect(160, 520, 190, B - 520); inked(q, vgrad(q, 520, B, [[0, "#b0ac94"], [1, "#5e5c4c"]]), 5); q.fillStyle = "rgba(255,180,110,0.35)"; q.fillRect(160, 520, 60, B - 520);
    q.beginPath(); q.moveTo(150, 540); q.lineTo(190, 480); q.lineTo(250, 520); q.lineTo(300, 470); q.lineTo(360, 540); q.closePath(); inked(q, "#9a967e", 5);
    q.fillStyle = "rgba(80,140,60,0.8)"; for (let k = 0; k < 8; k++) { q.beginPath(); q.ellipse(170 + r() * 170, 600 + r() * 380, 26, 12, r(), 0, TAU); q.fill(); } },
  torch: (q) => { q.beginPath(); q.rect(238, 380, 36, B - 380); inked(q, "#4a2e1e", 4); q.beginPath(); q.moveTo(200, 380); q.lineTo(312, 380); q.lineTo(290, 440); q.lineTo(222, 440); q.closePath(); inked(q, "#2e2220", 4);
    radial(q, 256, 300, 230, "rgba(255,170,70,0.75)"); q.beginPath(); q.moveTo(256, 170); q.quadraticCurveTo(320, 300, 290, 380); q.lineTo(222, 380); q.quadraticCurveTo(192, 300, 256, 170); q.fillStyle = "#ff8a2a"; q.fill();
    q.beginPath(); q.moveTo(256, 240); q.quadraticCurveTo(290, 320, 274, 380); q.lineTo(238, 380); q.quadraticCurveTo(222, 320, 256, 240); q.fillStyle = "#ffe68a"; q.fill(); },
  bigleaf: (q, r) => { for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.4; const l = 380 + r() * 180, ex = 256 + Math.cos(a) * l, ey = B + Math.sin(a) * l;
    q.strokeStyle = "#1e3a20"; q.lineWidth = 8; q.beginPath(); q.moveTo(256, B); q.lineTo(ex, ey); q.stroke(); q.save(); q.translate(ex, ey); q.rotate(a + Math.PI / 2);
    q.beginPath(); q.ellipse(0, 0, 70, 130, 0, 0, TAU); inked(q, vgrad(q, -130, 130, [[0, "#6ab85a"], [1, "#2e6a32"]]), 4); q.strokeStyle = "#a8e08a"; q.lineWidth = 4; q.beginPath(); q.moveTo(0, -120); q.lineTo(0, 120); q.stroke(); q.restore(); } },
  crystalA: (q, r) => crystal(q, 256, B, 520, "rgba(90,240,255,1)", r),
  crystalB: (q, r) => crystal(q, 256, B, 460, "rgba(220,110,255,1)", r),
  icespike: (q, r) => { for (let k = 0; k < 5; k++) { const x = 130 + k * 62 + (r() - 0.5) * 20, h = 300 + r() * 420; q.beginPath(); q.moveTo(x - 46, B); q.lineTo(x + (r() - 0.5) * 30, B - h); q.lineTo(x + 46, B); q.closePath();
    inked(q, vgrad(q, B - h, B, [[0, "#f4fbff"], [0.4, "#9cd4f4"], [1, "#3a78c0"]]), 4); q.fillStyle = "rgba(255,255,255,0.7)"; q.beginPath(); q.moveTo(x - 30, B); q.lineTo(x - 4, B - h * 0.9); q.lineTo(x - 10, B); q.closePath(); q.fill(); } },
  snowmound: (q, r) => { q.beginPath(); q.moveTo(20, B); q.bezierCurveTo(60, 760, 200, 700, 280, 760); q.bezierCurveTo(380, 690, 490, 820, 495, B); q.closePath(); inked(q, vgrad(q, 690, B, [[0, "#ffffff"], [1, "#a8bce8"]]), 4);
    q.fillStyle = "rgba(255,200,210,0.35)"; q.beginPath(); q.ellipse(170, 760, 90, 30, -0.3, 0, TAU); q.fill(); },
  penguin: (q) => { q.beginPath(); q.ellipse(256, 760, 120, 230, 0, 0, TAU); inked(q, "#1a1e30", 5); q.beginPath(); q.ellipse(270, 790, 78, 180, 0, 0, TAU); q.fillStyle = "#f6f8ff"; q.fill();
    q.beginPath(); q.ellipse(300, 600, 40, 26, 0, 0, TAU); q.fillStyle = "#ffc23a"; q.fill(); q.beginPath(); q.moveTo(330, 640); q.lineTo(400, 660); q.lineTo(330, 672); q.closePath(); inked(q, "#ff9a2a", 3);
    q.beginPath(); q.arc(300, 610, 12, 0, TAU); q.fillStyle = "#fff"; q.fill(); q.beginPath(); q.arc(304, 610, 6, 0, TAU); q.fillStyle = "#111"; q.fill();
    q.beginPath(); q.ellipse(210, 990, 50, 18, 0, 0, TAU); q.ellipse(310, 990, 50, 18, 0, 0, TAU); q.fillStyle = "#ff9a2a"; q.fill(); },
  stalag: (q, r) => { q.beginPath(); q.moveTo(120, B); q.quadraticCurveTo(200, 600, 256, 260); q.quadraticCurveTo(310, 600, 390, B); q.closePath(); inked(q, vgrad(q, 260, B, [[0, "#5a4e86"], [1, "#1e1838"]]), 5);
    q.fillStyle = "rgba(140,220,255,0.35)"; q.beginPath(); q.ellipse(230, 700, 18, 140, 0.1, 0, TAU); q.fill(); },
};
const KINDS: Record<string, [string, number][]> = {
  jungle: [["fern", 2.0], ["column", 2.6], ["torch", 2.2], ["bigleaf", 2.6], ["fern", 1.8], ["torch", 2.2], ["column", 3.0], ["bigleaf", 2.4]],
  antarctic: [["icespike", 3.6], ["penguin", 1.5], ["snowmound", 2.0], ["icespike", 4.6], ["penguin", 1.4], ["snowmound", 1.8], ["icespike", 3.2], ["penguin", 1.6]],
  cave: [["crystalA", 2.4], ["stalag", 2.8], ["torch", 2.2], ["crystalB", 2.0], ["stalag", 3.2], ["crystalA", 1.8], ["torch", 2.2], ["crystalB", 2.6]],
};

const Card: React.FC<{ map: THREE.Texture; pos: V3; h: number }> = ({ map, pos, h }) => {
  const { camera } = useThree(); const ry = Math.atan2(camera.position.x - pos[0], camera.position.z - pos[2]);
  return <mesh position={[pos[0], pos[1] + h / 2, pos[2]]} rotation={[0, ry, 0]}><planeGeometry args={[h / 2, h]} /><meshBasicMaterial map={map} transparent alphaTest={0.02} fog={false} toneMapped={false} /></mesh>;
};
const Ring: React.FC<{ map: THREE.Texture; R: number; y0: number; H: number; rep: number }> = ({ map, R, y0, H, rep }) => {
  const m = useMemo(() => { const t = map.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(-rep, 1); t.needsUpdate = true; return t; }, [map, rep]);
  return <mesh position={[0, y0 + H / 2, 0]}><cylinderGeometry args={[R, R, H, 160, 1, true]} /><meshBasicMaterial map={m} side={THREE.BackSide} transparent alphaTest={0.01} fog={false} toneMapped={false} /></mesh>;
};
// soft volumetric light shaft (additive gradient plane facing the camera around its own axis)
let _shaft: THREE.Texture | null = null;
const shaftTex = () => _shaft ?? (_shaft = tex(128, 512, (g) => { const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 512); const v = g.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(0.25, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = v; g.fillRect(0, 0, 128, 512); }));
const Shaft: React.FC<{ p: V3; w: number; h: number; tilt: number; c: string; o: number }> = ({ p, w, h, tilt, c, o }) => {
  const { camera } = useThree(); const ry = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]);
  return <group position={p} rotation={[0, ry, 0]}><mesh rotation={[0, 0, tilt]}><planeGeometry args={[w, h]} />
    <meshBasicMaterial map={shaftTex()} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} side={THREE.DoubleSide} /></mesh></group>;
};
let _fog: THREE.Texture | null = null;
const fogTex = () => _fog ?? (_fog = tex(1024, 256, (g) => blurred(g, 1024, 256, 12, (q) => { const r = rng(3); for (let i = 0; i < 40; i++) { q.fillStyle = "rgba(255,255,255,0.35)"; q.beginPath(); q.ellipse(r() * 1024, 128 + (r() - 0.5) * 80, 80 + r() * 140, 30 + r() * 30, 0, 0, TAU); q.fill(); } }), true));
const FogBand: React.FC<{ R: number; y: number; h: number; c: string; o: number; t: number; sp: number }> = ({ R, y, h, c, o, t, sp }) => {
  const m = useMemo(() => { const x = fogTex().clone(); x.wrapS = THREE.RepeatWrapping; x.repeat.set(3, 1); x.needsUpdate = true; return x; }, []);
  m.offset.x = t * sp;
  return <mesh position={[0, y + h / 2, 0]}><cylinderGeometry args={[R, R, h, 96, 1, true]} /><meshBasicMaterial map={m} color={c} transparent opacity={o} side={THREE.BackSide} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} /></mesh>;
};

const AuroraRing: React.FC<{ map: THREE.Texture; t: number }> = ({ map, t }) => {
  const m = useMemo(() => { const x = map.clone(); x.wrapS = THREE.RepeatWrapping; x.repeat.set(-2, 1); x.needsUpdate = true; return x; }, [map]);
  m.offset.x = t * 0.012;
  return <mesh position={[0, 38, 0]}><cylinderGeometry args={[100, 100, 46, 128, 1, true]} /><meshBasicMaterial map={m} transparent opacity={0.85 + 0.15 * Math.sin(t * 0.6)} side={THREE.BackSide} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} /></mesh>;
};
const CACHE: Record<string, any> = {};
const build = (th: string) => {
  if (CACHE[th]) return CACHE[th];
  const props: Record<string, THREE.Texture> = {};
  KINDS[th].forEach(([k], i) => { if (!props[k]) props[k] = card(PDRAW[k], i * 13 + k.length); });
  const T = th === "jungle" ? { sky: jSky(), far: jFar(), mid: jMid(), floor: jFloor(), props } : th === "antarctic" ? { sky: aSky(), aur: auroraTex(), far: aFar(), mid: aMid(), floor: aFloor(), props } : { wall: cWall(), floor: cFloor(), props };
  return (CACHE[th] = T);
};

export const WorldC: React.FC<{ theme: string; t: number }> = ({ theme, t }) => {
  const T = build(theme);
  const P = useMemo(() => { const out: { k: string; h: number; a: number; r: number }[] = []; const rnd = rng(theme.length * 17); let a = 38; let i = 0;
    while (a < 322) { const [k, h] = KINDS[theme][i % KINDS[theme].length]; out.push({ k, h: h * (0.85 + rnd() * 0.3), a, r: theme === "cave" ? 7.6 + rnd() * 2.2 : 9.4 + rnd() * 2.6 }); a += 10 + rnd() * 10; i++; }
    return out; }, [theme]);
  const flick = (s: number) => 0.85 + 0.15 * Math.sin(t * 17 + s) * Math.sin(t * 7.3 + s * 2);
  if (theme === "antarctic") return (<group>
    <mesh><sphereGeometry args={[140, 32, 24]} /><meshBasicMaterial map={T.sky} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} /></mesh>
    <group rotation={[0, t * 0.01, 0]}><AuroraRing map={T.aur} t={t} /></group>
    <Glow p={[50, 6, -100]} s={90} c="#ff9aa0" o={0.5} /><Glow p={[50, 6, -99]} s={22} c="#ffe8d0" o={0.9} />
    <Ring map={T.far} R={45} y0={0} H={23.5} rep={3} />
    <FogBand R={30} y={0} h={5} c="#c8b8ff" o={0.16} t={t} sp={0.006} />
    <Ring map={T.mid} R={20} y0={0} H={15.7} rep={3} />
    <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[22, 128]} /><meshBasicMaterial map={T.floor} fog={false} toneMapped={false} /></mesh>
    {P.map((p, i) => { const a = THREE.MathUtils.degToRad(p.a); return <Card key={i} map={T.props[p.k]} h={p.h} pos={[Math.sin(a) * p.r, 0, Math.cos(a) * p.r]} />; })}
    <FogBand R={12} y={0} h={1.0} c="#ffffff" o={0.14} t={t} sp={0.03} />
    <Snowfall t={t} />
    <Motes t={t} n={60} box={[[-8, 0.5, -9], [8, 6, 3]]} c="#bfffe0" size={0.016} seed={21} />
  </group>);
  if (theme === "jungle") return (<group>
    <mesh><sphereGeometry args={[140, 32, 24]} /><meshBasicMaterial map={T.sky} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} /></mesh>
    <Glow p={[-45, 14, -110]} s={110} c="#ff9a50" o={0.6} /><Glow p={[-45, 14, -109]} s={34} c="#fff0c0" o={0.95} />
    <Ring map={T.far} R={45} y0={0} H={23.5} rep={3} />
    <FogBand R={30} y={0} h={6} c="#e8a070" o={0.16} t={t} sp={0.004} />
    <Ring map={T.mid} R={20} y0={0} H={15.7} rep={3} />
    <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[22, 128]} /><meshBasicMaterial map={T.floor} fog={false} toneMapped={false} /></mesh>
    {[[-6, 6, -9, 0.32], [-2, 7, -11, 0.26], [3, 6.5, -10, 0.3], [8, 7, -8, 0.22]].map(([x, y, z, tl], i) =>
      <Shaft key={i} p={[x, y, z]} w={2.2 + i * 0.4} h={15} tilt={tl} c="#ffd49a" o={0.22 + 0.05 * Math.sin(t * 0.7 + i)} />)}
    {P.map((p, i) => { const a = THREE.MathUtils.degToRad(p.a); const pos: V3 = [Math.sin(a) * p.r, 0, Math.cos(a) * p.r];
      return <React.Fragment key={i}><Card map={T.props[p.k]} h={p.h} pos={pos} />{p.k === "torch" ? <Glow p={[pos[0], p.h * 0.72, pos[2]]} s={3.2 * flick(i)} c="#ff9a40" o={0.75} /> : null}</React.Fragment>; })}
    <FogBand R={12} y={0} h={1.4} c="#d89870" o={0.12} t={t} sp={-0.01} />
    <Motes t={t} n={140} box={[[-9, 0.2, -9], [9, 4.5, 4]]} c="#d8ff8a" size={0.035} seed={3} />
    <Motes t={t} n={90} box={[[-8, 0.5, -10], [8, 7, 3]]} c="#ffe2b0" size={0.018} seed={7} />
  </group>);
  return (<group>
    <mesh><sphereGeometry args={[140, 16, 12]} /><meshBasicMaterial color="#05040e" side={THREE.BackSide} depthWrite={false} fog={false} /></mesh>
    <Ring map={T.wall} R={12} y0={0} H={10} rep={1} />
    <mesh position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[12.5, 64]} /><meshBasicMaterial color="#0a0818" side={THREE.DoubleSide} fog={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[12.5, 128]} /><meshBasicMaterial map={T.floor} fog={false} toneMapped={false} /></mesh>
    <Shaft p={[1.5, 6, -6]} w={2.6} h={14} tilt={0.12} c="#a8d8ff" o={0.3 + 0.05 * Math.sin(t * 0.9)} />
    <Glow p={[1.2, 9.5, -7]} s={5} c="#cfeaff" o={0.6} />
    {P.map((p, i) => { const a = THREE.MathUtils.degToRad(p.a); const pos: V3 = [Math.sin(a) * p.r, 0, Math.cos(a) * p.r];
      const gl = p.k === "torch" ? "#ff9a40" : p.k === "crystalA" ? "#5af0ff" : p.k === "crystalB" ? "#dc6eff" : null;
      return <React.Fragment key={i}><Card map={T.props[p.k]} h={p.h} pos={pos} />{gl ? <Glow p={[pos[0], p.h * (p.k === "torch" ? 0.72 : 0.4), pos[2]]} s={(p.k === "torch" ? 3.2 : 4) * flick(i)} c={gl} o={0.6} /> : null}</React.Fragment>; })}
    <FogBand R={9} y={0} h={1.6} c="#7aa8ff" o={0.28} t={t} sp={0.008} />
    <Motes t={t} n={160} box={[[-8, 0.2, -8], [8, 6, 4]]} c="#9af4ff" size={0.022} seed={11} />
    <Motes t={t} n={60} box={[[-6, 0.5, -6], [6, 5, 3]]} c="#f0a8ff" size={0.03} seed={13} />
  </group>);
};
