// Shared painted kit for the Italy history worlds (owner 2026-12-27: "every background maximally detailed").
// All our own drawing: stucco facades with shutters/balconies/flowers, terracotta roofs, cobbles, painted sky with solid clouds,
// cypress + umbrella pines, street lamps, pigeons, flower pots. Smooth "paint" shading + inverted-hull ink outlines.
import React, { useMemo } from "react";
import * as THREE from "three";

const MC = new Map<string, any>();
export const INK = "#1c1410";
export const rnd = (s: number) => { let x = Math.max(1, Math.floor(s)); return () => (x = (x * 16807) % 2147483647) / 2147483647; };
export const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]) => {
  let t = MC.get("t" + key); if (t) return t as THREE.CanvasTexture;
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } MC.set("t" + key, t); return t;
};
export const S = (key: string, p: any) => { let m = MC.get("m" + key); if (!m) { m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...p }); MC.set("m" + key, m); } return m; };
export const Bm = (key: string, p: any) => { let m = MC.get("b" + key); if (!m) { m = new THREE.MeshBasicMaterial(p); MC.set("b" + key, m); } return m; };
export const INKB = () => Bm("inkback", { color: INK, side: THREE.BackSide });

// box / cylinder with ink outline
export const IBox: React.FC<{ p: [number, number, number]; s: [number, number, number]; m: any; r?: [number, number, number]; ink?: number; shadow?: boolean }> = ({ p, s, m, r = [0, 0, 0], ink = 0.04, shadow = true }) => (
  <group position={p} rotation={r}>
    <mesh material={m} castShadow={shadow} receiveShadow><boxGeometry args={s} /></mesh>
    {ink > 0 ? <mesh material={INKB()}><boxGeometry args={[s[0] + ink, s[1] + ink, s[2] + ink]} /></mesh> : null}
  </group>
);
export const ICyl: React.FC<{ p: [number, number, number]; r: number; h: number; m: any; rt?: number; seg?: number; rot?: [number, number, number]; ink?: number }> = ({ p, r, h, m, rt, seg = 24, rot = [0, 0, 0], ink = 0.03 }) => (
  <group position={p} rotation={rot}>
    <mesh material={m} castShadow receiveShadow><cylinderGeometry args={[rt ?? r, r, h, seg]} /></mesh>
    {ink > 0 ? <mesh material={INKB()}><cylinderGeometry args={[(rt ?? r) + ink, r + ink, h + ink, seg]} /></mesh> : null}
  </group>
);

// ---------- textures ----------
export const stucco = (g: CanvasRenderingContext2D, w: number, h: number, base: string, R: () => number) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${R() > 0.5 ? "255,240,210" : "90,60,40"},${0.03 + R() * 0.06})`; g.beginPath(); g.ellipse(R() * w, R() * h, 6 + R() * 40, 4 + R() * 26, R() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 18; i++) { const x = R() * w, y = R() * h * 0.6; const q = g.createLinearGradient(0, y, 0, y + h * 0.4); q.addColorStop(0, "rgba(80,55,35,0.22)"); q.addColorStop(1, "rgba(80,55,35,0)"); g.fillStyle = q; g.fillRect(x, y, 5 + R() * 10, h * 0.4); }
  // patches of bare brick
  for (let i = 0; i < 3; i++) { const x = R() * w * 0.8, y = h * (0.3 + R() * 0.5), ww = 60 + R() * 90, hh = 40 + R() * 60;
    g.fillStyle = "rgba(150,80,55,0.55)"; g.fillRect(x, y, ww, hh); g.strokeStyle = "rgba(240,220,190,0.5)"; g.lineWidth = 2;
    for (let yy = y; yy < y + hh; yy += 10) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + ww, yy); g.stroke(); } }
};
// facade: floors x cols windows with shutters, balconies with flowers, cornices, ground floor door/shop arches
export const facade = (key: string, o: { base: string; floors: number; cols: number; shutter?: string; seed?: number; shop?: string; arch?: boolean }) => tex("fac" + key, 1024, 1024, (g, w, h) => {
  const R = rnd(o.seed ?? 7); stucco(g, w, h, o.base, R);
  const fh = h / (o.floors + 0.35), cw = w / o.cols, sh = o.shutter ?? "#3f7a4a";
  g.fillStyle = "rgba(255,245,225,0.55)"; g.fillRect(0, 0, w, fh * 0.22); g.fillStyle = INK; g.fillRect(0, fh * 0.22, w, 5);  // top cornice
  for (let f = 0; f < o.floors; f++) {
    const y0 = fh * 0.35 + f * fh; const ground = f === o.floors - 1;
    g.fillStyle = "rgba(255,240,215,0.5)"; g.fillRect(0, y0 + fh - 10, w, 10); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, y0 + fh, w, 3);
    for (let c = 0; c < o.cols; c++) {
      const cx = c * cw + cw / 2;
      if (ground) {
        const ww = cw * 0.62, top = y0 + fh * 0.12, bot = y0 + fh;
        g.fillStyle = "#e8dcc4"; g.fillRect(cx - ww / 2 - 10, top - 10, ww + 20, bot - top + 10);
        g.beginPath(); g.moveTo(cx - ww / 2, bot); g.lineTo(cx - ww / 2, top + ww / 2); g.arc(cx, top + ww / 2, ww / 2, Math.PI, 0); g.lineTo(cx + ww / 2, bot); g.closePath();
        const shopLit = o.shop && c % 2 === 0;
        const q = g.createLinearGradient(0, top, 0, bot); q.addColorStop(0, shopLit ? "#f4c36a" : "#2c2620"); q.addColorStop(1, shopLit ? "#9a5a2a" : "#4a3a2c"); g.fillStyle = q; g.fill();
        g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
        if (!shopLit) { g.fillStyle = "#5a3a22"; g.fillRect(cx - ww * 0.4, top + ww * 0.5, ww * 0.8, bot - top - ww * 0.5); g.strokeStyle = "#2a1a10"; g.lineWidth = 3; g.strokeRect(cx - ww * 0.4, top + ww * 0.5, ww * 0.8, bot - top - ww * 0.5); g.beginPath(); g.moveTo(cx, top + ww * 0.5); g.lineTo(cx, bot); g.stroke(); }
        else { g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(cx - ww * 0.3, top + ww * 0.3, ww * 0.1, bot - top - ww * 0.4); }
        continue;
      }
      const ww = cw * 0.38, hh = fh * 0.58, x = cx - ww / 2, y = y0 + fh * 0.2;
      g.fillStyle = "#efe3cc"; g.fillRect(x - 10, y - 14, ww + 20, hh + 22);                      // stone frame
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x - 14, y - 20, ww + 28, 8);
      const q = g.createLinearGradient(0, y, 0, y + hh); q.addColorStop(0, "#1c2a36"); q.addColorStop(1, "#4d6a7e"); g.fillStyle = q; g.fillRect(x, y, ww, hh);
      g.strokeStyle = "#e9e2d0"; g.lineWidth = 4; g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + hh); g.moveTo(x, y + hh * 0.45); g.lineTo(x + ww, y + hh * 0.45); g.stroke();
      const open = R() > 0.35;
      for (const sd of [-1, 1]) {                                                                     // shutters with slats
        const sx = open ? (sd < 0 ? x - ww * 0.52 : x + ww + 2) : (sd < 0 ? x : x + ww / 2), sw = open ? ww * 0.5 : ww / 2;
        if (!open && R() > 0.5) continue;
        g.fillStyle = sh; g.fillRect(sx, y, sw, hh); g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 2;
        for (let yy = y + 6; yy < y + hh; yy += 9) { g.beginPath(); g.moveTo(sx + 3, yy); g.lineTo(sx + sw - 3, yy); g.stroke(); }
        g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(sx, y, sw, hh);
      }
      g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(x, y, ww, hh);
      if (R() > 0.45) {                                                                               // balcony / flower box
        const by = y + hh + 4; g.fillStyle = "#3a3230"; g.fillRect(x - 20, by, ww + 40, 8);
        for (let k = 0; k < 9; k++) { g.fillRect(x - 18 + k * (ww + 36) / 8, by - 30, 3, 30); } g.fillRect(x - 20, by - 32, ww + 40, 4);
        for (let k = 0; k < 14; k++) { g.fillStyle = ["#d8343a", "#f06a8a", "#ffffff", "#e8a020"][Math.floor(R() * 4)]; g.beginPath(); g.arc(x - 14 + R() * (ww + 28), by - 6 - R() * 18, 5 + R() * 4, 0, 7); g.fill(); }
        g.fillStyle = "#3f7a3a"; for (let k = 0; k < 10; k++) { g.beginPath(); g.ellipse(x - 14 + R() * (ww + 28), by + 4 + R() * 14, 5, 9, R(), 0, 7); g.fill(); }
      }
      if (R() > 0.8) { g.strokeStyle = "#ddd"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 40, y + hh + 30); g.quadraticCurveTo(cx, y + hh + 60, x + ww + 40, y + hh + 30); g.stroke();  // laundry line
        for (let k = 0; k < 4; k++) { g.fillStyle = ["#ffffff", "#7fb0e0", "#e86a5a", "#f4d35e"][k]; g.fillRect(x - 25 + k * (ww + 50) / 4, y + hh + 38 + Math.sin(k) * 6, 22, 30); } }
    }
  }
  if (o.shop) { g.fillStyle = "#2a1a10"; g.fillRect(w * 0.18, fh * 0.35 + (o.floors - 1) * fh - 6, w * 0.64, 50); g.fillStyle = "#f6e7c4"; g.font = "bold 40px Georgia"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.shop, w / 2, fh * 0.35 + (o.floors - 1) * fh + 19); }
  g.fillStyle = INK; g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h);
});
export const roofTex = () => tex("rooftiles", 512, 512, (g, w, h) => {
  const R = rnd(4); g.fillStyle = "#a9512f"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -16 : 0; x < w; x += 32) {
    const c = 150 + R() * 50; const q = g.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, `rgb(${c * 0.75},${c * 0.32},${c * 0.18})`); q.addColorStop(0.5, `rgb(${c * 1.1},${c * 0.5},${c * 0.3})`); q.addColorStop(1, `rgb(${c * 0.7},${c * 0.3},${c * 0.17})`);
    g.fillStyle = q; g.fillRect(x + 1, y, 30, 32); g.fillStyle = "rgba(40,15,8,0.6)"; g.fillRect(x, y + 28, 32, 4);
  }
}, [4, 2]);
export const cobbleTex = (key = "cob", c0 = 150, rep = 40) => tex("cobble" + key, 1024, 1024, (g, w, h) => {
  const R = rnd(3); g.fillStyle = "#6f6152"; g.fillRect(0, 0, w, h);
  const s = 52; for (let y = 0; y < h; y += s * 0.78) for (let x = (Math.round(y / (s * 0.78)) % 2) ? -s / 2 : 0; x < w; x += s) {
    const c = c0 + R() * 45; g.fillStyle = `rgb(${c},${c * 0.9},${c * 0.78})`;
    g.beginPath(); g.ellipse(x + s / 2 + (R() - 0.5) * 4, y + s * 0.4, s * 0.45, s * 0.35, (R() - 0.5) * 0.4, 0, 7); g.fill();
    g.lineWidth = 3; g.strokeStyle = "rgba(45,35,26,0.6)"; g.stroke();
    g.fillStyle = "rgba(255,248,230,0.2)"; g.beginPath(); g.ellipse(x + s * 0.42, y + s * 0.28, s * 0.2, s * 0.1, 0, 0, 7); g.fill();
  }
}, [rep, rep]);
export const grassTex = (key = "g", stripes = false) => tex("grass" + key, 1024, 1024, (g, w, h) => {
  const R = rnd(8); g.fillStyle = "#6f9a44"; g.fillRect(0, 0, w, h);
  if (stripes) for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "rgba(255,255,200,0.07)" : "rgba(0,40,0,0.06)"; g.fillRect(0, i * h / 8, w, h / 8); }
  for (let i = 0; i < 9000; i++) { const x = R() * w, y = R() * h, c = R(); g.strokeStyle = c > 0.5 ? `rgba(150,190,90,${0.3 + R() * 0.3})` : `rgba(60,100,40,${0.3 + R() * 0.3})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y - 6 - R() * 8); g.stroke(); }
  for (let i = 0; i < 70; i++) { g.fillStyle = ["#fff6c0", "#ffffff", "#f3b0d0"][i % 3]; g.beginPath(); g.arc(R() * w, R() * h, 2.5, 0, 7); g.fill(); }
}, [24, 24]);
// painted Italian sky: warm gradient, solid layered cumulus near the horizon so they are always in frame
export const italySky = (key = "it", warm = 0) => tex("sky" + key, 2048, 1024, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h * 0.5); q.addColorStop(0, "#3f78ad"); q.addColorStop(0.55, "#86b4d6"); q.addColorStop(0.88, warm ? "#f2c99a" : "#d6e3e6"); q.addColorStop(1, warm ? "#f7d6a8" : "#efe6d2");
  g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = warm ? "#f7d6a8" : "#efe6d2"; g.fillRect(0, h * 0.5, w, h * 0.5);
  const R = rnd(13 + warm);
  const puff = (x: number, y: number, r: number, col: string, soft = 0.8) => { const p = g.createRadialGradient(x, y, r * soft, x, y, r); p.addColorStop(0, col); p.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = p; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (let k = 0; k < 16; k++) {
    const cx = R() * w, cy = h * (0.3 + R() * 0.15), s = 26 + R() * 46, n = 5 + Math.floor(R() * 5);
    const pts = Array.from({ length: n }, (_, i) => [cx + (i - n / 2) * s * 0.55 + (R() - 0.5) * s * 0.3, cy - Math.sin((i + 0.5) / n * Math.PI) * s * (0.5 + R() * 0.4), s * (0.5 + R() * 0.35)]);
    for (const [x, y, r] of pts) puff(x, y + r * 0.22, r * 1.04, "rgba(196,204,218,1)", 0.7);           // shadowed base
    for (const [x, y, r] of pts) puff(x - r * 0.08, y - r * 0.05, r, warm ? "rgba(255,236,214,1)" : "rgba(250,250,247,1)");
    for (const [x, y, r] of pts) puff(x - r * 0.2, y - r * 0.25, r * 0.55, "rgba(255,255,255,1)", 0.5);   // lit tops
  }
});

// ---------- props ----------
export const Building: React.FC<{ p: [number, number, number]; w: number; h: number; d: number; base: string; floors: number; cols: number; seed: number; shutter?: string; rot?: number; shop?: string; roof?: boolean }> =
  ({ p, w, h, d, base, floors, cols, seed, shutter, rot = 0, shop, roof = true }) => {
  const front = S("fac" + seed + base + floors + cols + (shop || ""), { map: facade(seed + base + floors + cols + (shop || ""), { base, floors, cols, seed, shutter, shop }) });
  const side = S("facs" + seed + base, { map: facade("s" + seed + base, { base, floors, cols: 2, seed: seed + 50, shutter }) });
  const plain = S("plain" + base, { color: base });
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <mesh position={[0, h / 2, 0]} material={[side, side, plain, plain, front, front]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
      <mesh position={[0, h / 2, 0]} material={INKB()}><boxGeometry args={[w + 0.06, h + 0.04, d + 0.06]} /></mesh>
      {/* cornice */}
      <IBox p={[0, h + 0.08, 0]} s={[w + 0.3, 0.16, d + 0.3]} m={S("corn", { color: "#e9dcc0" })} />
      {roof ? <group position={[0, h + 0.16, 0]}>
        <mesh position={[0, 0.55, 0]} rotation={[0, 0, 0]} scale={[w / 2 + 0.2, 0.55, d / 2 + 0.2]} material={S("roof", { map: roofTex() })} castShadow>
          <cylinderGeometry args={[0.0, 1.0, 2, 4, 1, false, Math.PI / 4]} /></mesh>
        <mesh position={[0, 0.55, 0]} scale={[w / 2 + 0.24, 0.57, d / 2 + 0.24]} material={INKB()}><cylinderGeometry args={[0.0, 1.0, 2, 4, 1, false, Math.PI / 4]} /></mesh>
        <IBox p={[w * 0.28, 0.9, -d * 0.15]} s={[0.35, 0.8, 0.35]} m={S("chim", { color: "#c9a27c" })} />
        <IBox p={[w * 0.28, 1.33, -d * 0.15]} s={[0.48, 0.08, 0.48]} m={S("roof", { map: roofTex() })} />
      </group> : null}
    </group>
  );
};
export const Cypress: React.FC<{ p: [number, number, number]; s?: number; seed?: number }> = ({ p, s = 1, seed = 1 }) => {
  const R = rnd(seed * 31 + 5);
  return (
    <group position={p} scale={s}>
      <ICyl p={[0, 0.35, 0]} r={0.12} h={0.7} m={S("trunk", { color: "#5a3f2a" })} />
      {Array.from({ length: 6 }).map((_, i) => { const y = 0.9 + i * 0.62, r = 0.62 * Math.sin((i + 1.2) / 7.2 * Math.PI) + 0.12; const ox = (R() - 0.5) * 0.12; return (
        <group key={i}><mesh position={[ox, y, 0]} scale={[r, 0.62, r]} material={S("cyp" + (i % 2), { color: i % 2 ? "#2d5a32" : "#356a3a" })} castShadow><sphereGeometry args={[1, 16, 12]} /></mesh>
          <mesh position={[ox, y, 0]} scale={[r + 0.04, 0.66, r + 0.04]} material={INKB()}><sphereGeometry args={[1, 16, 12]} /></mesh></group>); })}
    </group>
  );
};
export const Pine: React.FC<{ p: [number, number, number]; s?: number; seed?: number }> = ({ p, s = 1, seed = 2 }) => {
  const R = rnd(seed * 17 + 3);
  const lobes = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2; const rr = i === 0 ? 0 : 1.1 + R() * 0.5; return [Math.cos(a) * rr, 4.9 + (R() - 0.3) * 0.4, Math.sin(a) * rr * 0.7, 1.1 + R() * 0.5]; });
  return (
    <group position={p} scale={s}>
      <mesh position={[0.25, 2.4, 0]} rotation={[0, 0, -0.1]} material={S("ptrunk", { color: "#6b4a32" })} castShadow><cylinderGeometry args={[0.13, 0.22, 4.9, 10]} /></mesh>
      <mesh position={[0.25, 2.4, 0]} rotation={[0, 0, -0.1]} material={INKB()}><cylinderGeometry args={[0.16, 0.25, 4.9, 10]} /></mesh>
      {[-0.7, 0.9].map((x, i) => <mesh key={i} position={[0.4 + x * 0.6, 4.4, 0]} rotation={[0, 0, -x * 0.9]} material={S("ptrunk", { color: "#6b4a32" })}><cylinderGeometry args={[0.06, 0.1, 1.4, 8]} /></mesh>)}
      {lobes.map(([x, y, z, r], i) => <group key={i}>
        <mesh position={[x + 0.5, y, z]} scale={[r, r * 0.38, r]} material={S("pine" + (i % 3), { color: ["#3f6b3a", "#4b7a40", "#365f34"][i % 3] })} castShadow><sphereGeometry args={[1, 18, 10]} /></mesh>
        <mesh position={[x + 0.5, y, z]} scale={[r + 0.05, r * 0.38 + 0.05, r + 0.05]} material={INKB()}><sphereGeometry args={[1, 18, 10]} /></mesh></group>)}
    </group>
  );
};
export const Lamp: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <ICyl p={[0, 0.12, 0]} r={0.16} rt={0.12} h={0.24} m={S("iron", { color: "#2b2d31", roughness: 0.5 })} />
    <ICyl p={[0, 1.4, 0]} r={0.05} h={2.6} m={S("iron", { color: "#2b2d31", roughness: 0.5 })} ink={0.02} />
    <mesh position={[0, 2.9, 0]} material={Bm("lampglow", { color: "#fff0c0" })}><boxGeometry args={[0.22, 0.32, 0.22]} /></mesh>
    <IBox p={[0, 3.1, 0]} s={[0.34, 0.06, 0.34]} m={S("iron", { color: "#2b2d31" })} ink={0.02} />
    <mesh position={[0, 3.2, 0]} material={S("iron", { color: "#2b2d31" })}><coneGeometry args={[0.16, 0.18, 4]} /></mesh>
  </group>
);
export const FlowerPot: React.FC<{ p: [number, number, number]; c?: string }> = ({ p, c = "#d8343a" }) => (
  <group position={p}>
    <ICyl p={[0, 0.2, 0]} r={0.18} rt={0.26} h={0.4} m={S("pot", { color: "#b8582f" })} />
    <mesh position={[0, 0.48, 0]} scale={[0.32, 0.22, 0.32]} material={S("bush", { color: "#3f7a3a" })} castShadow><sphereGeometry args={[1, 14, 10]} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[Math.cos(i * 1.3) * 0.2, 0.6, Math.sin(i * 1.3) * 0.2]} material={S("fl" + c, { color: c })}><sphereGeometry args={[0.06, 8, 6]} /></mesh>)}
  </group>
);
export const Pigeons: React.FC<{ t: number; pts: [number, number][] }> = ({ t, pts }) => (
  <group>{pts.map(([x, z], i) => { const peck = Math.max(0, Math.sin(t * 5 + i * 2.1)) * 0.25; return (
    <group key={i} position={[x, 0, z]} rotation={[0, i * 1.7, 0]} scale={1.8}>
      <mesh position={[0, 0.12, 0]} scale={[0.1, 0.08, 0.16]} material={S("pig", { color: "#8b8f99" })}><sphereGeometry args={[1, 12, 8]} /></mesh>
      <mesh position={[0, 0.2 - peck * 0.3, 0.12 + peck * 0.1]} scale={0.055} material={S("pigh", { color: "#5d6270" })}><sphereGeometry args={[1, 10, 8]} /></mesh>
      <mesh position={[0, 0.12, 0]} scale={[0.115, 0.095, 0.175]} material={INKB()}><sphereGeometry args={[1, 12, 8]} /></mesh>
    </group>); })}</group>
);
export const SkyDome: React.FC<{ map: THREE.Texture; rot?: number }> = ({ map, rot = 0 }) => (
  <mesh material={Bm("dome" + map.uuid, { map, side: THREE.BackSide, fog: false })} rotation={[0, rot, 0]}><sphereGeometry args={[380, 48, 24]} /></mesh>
);
export const Sun: React.FC<{ x: number; y: number; intensity?: number; warm?: boolean; span?: number }> = ({ x, y, intensity = 2.9, warm, span = 18 }) => (
  <>
    <hemisphereLight args={[warm ? "#f4e4d0" : "#e6eef4", "#6a5640", 0.8]} />
    <directionalLight position={[x, y, 8]} intensity={intensity} color={warm ? "#ffe2b8" : "#fff2dc"} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
      shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} shadow-camera-near={1} shadow-camera-far={100} shadow-bias={-0.0004} shadow-radius={6} />
    <directionalLight position={[-8, 6, -10]} intensity={0.8} color="#bcd4ff" />
  </>
);
export const useOnce = <T,>(f: () => T, deps: any[] = []) => useMemo(f, deps);
