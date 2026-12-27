// Italy history worlds (owner 2026-12-27): "rome" (Colosseum plaza), "venice" (canal), "pizzeria" (street),
// "pisa" (leaning tower lawn), "tuscany" (cypress road + farmhouse). Maximum painted detail, "paint" look, our own drawing.
import React, { useMemo } from "react";
import * as THREE from "three";
import { INK, rnd, tex, S, Bm, INKB, IBox, ICyl, stucco, roofTex, cobbleTex, grassTex, italySky, Building, Cypress, Pine, Lamp, FlowerPot, Pigeons, SkyDome, Sun } from "./ItalyKit";

// EP54 burst: spray of drops/straw/dust from a point at time `at` (seconds into the scene)
const Burst: React.FC<{ t: number; at?: number; p: [number, number, number]; color: string; n?: number; spd?: number; size?: number; life?: number }> = ({ t, at = 999, p, color, n = 40, spd = 4, size = 0.12, life = 1.3 }) => {
  const k = t - at; if (k < 0 || k > life) return null;
  const R = rnd(Math.floor(p[0] * 13 + p[2] * 7 + 50));
  return (<group position={p}>{Array.from({ length: n }).map((_, i) => {
    const a = R() * Math.PI * 2, v = spd * (0.5 + R() * 0.7), up = spd * (0.8 + R() * 0.9);
    const x = Math.cos(a) * v * k, z = Math.sin(a) * v * k, y = up * k - 4.9 * k * k; if (y < -0.3) return null;
    const sc = size * (0.6 + R() * 0.8) * (1 - k / life * 0.5);
    return <mesh key={i} position={[x, y, z]} scale={sc} material={S("burst" + color, { color, roughness: 0.4 })}><sphereGeometry args={[1, 8, 6]} /></mesh>;
  })}</group>);
};
const sstep = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

// ================= ROME =================
const arcTex = (k: string, tone: [string, string], tiers: number, n: number, attic: boolean, rep: number) => tex("arc" + k, 2048, 1024, (g, w, h) => {
  const R = rnd(k.length * 7 + 3);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, tone[0]); gr.addColorStop(1, tone[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 22) for (let x = (y / 22) % 2 ? -30 : 0; x < w; x += 60) { g.strokeStyle = "rgba(90,70,45,0.16)"; g.lineWidth = 1.5; g.strokeRect(x, y, 60, 22); }   // travertine blocks
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${110 + R() * 70},${85 + R() * 50},${55 + R() * 30},${0.05 + R() * 0.12})`; g.fillRect(R() * w, R() * h, 2 + R() * 10, 2 + R() * 6); }
  const top = attic ? 0.16 : 0.03, th = (1 - top - 0.03) / tiers, cw = w / n;
  if (attic) { for (let c = 0; c < n * 2; c++) { const x = c * cw / 2 + cw * 0.18; g.fillStyle = "#3a2a1c"; g.fillRect(x, h * 0.05, cw * 0.12, h * 0.06); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x, h * 0.05, cw * 0.12, h * 0.06); }
    for (let c = 0; c < n; c++) { g.fillStyle = "#c4a87c"; g.fillRect(c * cw - cw * 0.04, h * 0.02, cw * 0.08, h * 0.13); } }
  for (let t = 0; t < tiers; t++) {
    const y0 = h * (top + t * th);
    g.fillStyle = "#b89a6c"; g.fillRect(0, y0, w, h * 0.022); g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(0, y0 + h * 0.022, w, 4);
    for (let c = 0; c < n; c++) {
      const x = c * cw + cw * 0.2, ww = cw * 0.6, a0 = y0 + h * th * 0.16, b0 = y0 + h * th;
      // half column with capital
      g.fillStyle = "#d9c193"; g.fillRect(c * cw - cw * 0.05, y0 + h * 0.03, cw * 0.1, h * th - h * 0.03);
      g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(c * cw + cw * 0.02, y0 + h * 0.03, cw * 0.03, h * th - h * 0.03);
      g.fillStyle = "#c9ad80"; g.fillRect(c * cw - cw * 0.07, y0 + h * 0.03, cw * 0.14, h * 0.018);
      // arch opening with depth (inner vault lighter at top), keystone voussoirs
      g.beginPath(); g.moveTo(x, b0); g.lineTo(x, a0 + ww / 2); g.arc(x + ww / 2, a0 + ww / 2, ww / 2, Math.PI, 0); g.lineTo(x + ww, b0); g.closePath();
      const ig = g.createLinearGradient(0, a0, 0, b0); ig.addColorStop(0, "#2e2016"); ig.addColorStop(0.6, "#4a3524"); ig.addColorStop(1, "#7a5c3c"); g.fillStyle = ig; g.fill();
      g.save(); g.clip(); g.fillStyle = "rgba(255,230,190,0.22)"; g.fillRect(x + ww * 0.55, a0, ww * 0.45, b0 - a0);
      g.fillStyle = "rgba(150,190,220,0.25)"; g.fillRect(x + ww * 0.2, a0 + ww * 0.6, ww * 0.25, b0 - a0); g.restore();
      g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
      g.strokeStyle = "rgba(60,40,25,0.5)"; g.lineWidth = 2;
      for (let v = 0; v <= 8; v++) { const an = Math.PI + v / 8 * Math.PI; const cx = x + ww / 2, cy = a0 + ww / 2; g.beginPath(); g.moveTo(cx + Math.cos(an) * ww / 2, cy + Math.sin(an) * ww / 2); g.lineTo(cx + Math.cos(an) * (ww / 2 + 16), cy + Math.sin(an) * (ww / 2 + 16)); g.stroke(); }
      if (R() > 0.85) { g.fillStyle = "rgba(90,120,60,0.6)"; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(x + R() * ww, y0 + h * 0.02 + R() * 10, 4 + R() * 5, 0, 7); g.fill(); } }
    }
  }
  for (let i = 0; i < 40; i++) { const x = R() * w; const sg = g.createLinearGradient(0, 0, 0, h); sg.addColorStop(0, "rgba(80,60,40,0)"); sg.addColorStop(1, "rgba(80,60,40,0.22)"); g.fillStyle = sg; g.fillRect(x, R() * h * 0.4, 3 + R() * 6, h * 0.6); }
  g.fillStyle = INK; g.fillRect(0, 0, w, 7);
}, [rep, 1]);
const archOfTriumph = () => tex("triumph", 1024, 768, (g, w, h) => {
  const R = rnd(31); stucco(g, w, h, "#dcc8a0", R);
  for (let y = 0; y < h; y += 26) for (let x = (y / 26) % 2 ? -35 : 0; x < w; x += 70) { g.strokeStyle = "rgba(90,70,45,0.18)"; g.lineWidth = 1.5; g.strokeRect(x, y, 70, 26); }
  g.fillStyle = "#cdb58a"; g.fillRect(0, 0, w, h * 0.28); g.fillStyle = INK; g.fillRect(0, h * 0.28, w, 5);
  g.fillStyle = "#3a2a1c"; g.font = "bold 46px Georgia"; g.textAlign = "center"; g.fillText("S · P · Q · R", w / 2, h * 0.17);
  const arch = (cx: number, ww: number, top: number) => { g.beginPath(); g.moveTo(cx - ww / 2, h); g.lineTo(cx - ww / 2, top + ww / 2); g.arc(cx, top + ww / 2, ww / 2, Math.PI, 0); g.lineTo(cx + ww / 2, h); g.closePath();
    const q = g.createLinearGradient(0, top, 0, h); q.addColorStop(0, "#2e2016"); q.addColorStop(1, "#8a6a48"); g.fillStyle = q; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); };
  arch(w / 2, w * 0.3, h * 0.36); arch(w * 0.15, w * 0.14, h * 0.55); arch(w * 0.85, w * 0.14, h * 0.55);
  for (const x of [0.06, 0.27, 0.73, 0.94]) { g.fillStyle = "#e8d6b0"; g.fillRect(w * x - 16, h * 0.3, 32, h * 0.7); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(w * x - 16, h * 0.3, 32, h * 0.7);
    g.fillStyle = "#cdb58a"; g.fillRect(w * x - 24, h * 0.3, 48, 18); }
  for (const x of [0.15, 0.85]) { g.fillStyle = "rgba(90,70,50,0.35)"; g.fillRect(w * x - 60, h * 0.36, 120, h * 0.14); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(w * x - 60, h * 0.36, 120, h * 0.14); }
});
const Colosseum: React.FC = () => {
  const geo = useMemo(() => {
    const seg = (a: number, b: number, n = 64) => new THREE.CylinderGeometry(1, 1, 1, n, 1, true, a, b);
    const cap = (a: number, b: number, r0: number) => new THREE.RingGeometry(r0, 1, 64, 1, a, b);
    return { high: seg(Math.PI * 0.08, Math.PI * 1.3, 120), steps: [0, 1, 2, 3].map((i) => seg(Math.PI * (1.38 + i * 0.05), Math.PI * 0.05, 8)), full: seg(0, Math.PI * 2, 120), capH: cap(Math.PI * 0.08 - Math.PI / 2, Math.PI * 1.3, 0.955), capL: cap(0, Math.PI * 2, 0.86) };
  }, []);
  const out = S("colO", { map: arcTex("o", ["#e4d0a6", "#c9ab7c"], 3, 9, true, 7), side: THREE.DoubleSide });
  const mid = S("colM", { map: arcTex("m", ["#d8c296", "#b99c6e"], 2, 9, false, 6), side: THREE.DoubleSide });
  const inn = S("colI", { map: arcTex("i", ["#cbb487", "#a88c60"], 3, 9, false, 5), side: THREE.DoubleSide });
  const top = S("coltop", { color: "#bfa274", side: THREE.DoubleSide });
  return (
    <group position={[0, 0, -30]} scale={[21, 1, 16.5]}>
      <mesh geometry={geo.high} position={[0, 7.6, 0]} scale={[1, 15.2, 1]} material={out} castShadow receiveShadow />
      <mesh geometry={geo.high} position={[0, 7.6, 0]} scale={[0.955, 15.2, 0.955]} material={S("colback", { color: "#9e835a", side: THREE.DoubleSide })} />
      <mesh geometry={geo.capH} position={[0, 15.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={top} />
      {geo.steps.map((gm, i) => <mesh key={i} geometry={gm} position={[0, (15.2 - (i + 1) * 2.3) / 2, 0]} scale={[0.985, 15.2 - (i + 1) * 2.3, 0.985]} material={out} castShadow />)}
      <mesh geometry={geo.full} position={[0, 4.7, 0]} scale={[0.9, 9.4, 0.9]} material={mid} castShadow receiveShadow />
      <mesh geometry={geo.capL} position={[0, 9.4, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.9, 0.9, 1]} material={top} />
      <mesh geometry={geo.full} position={[0, 6.2, 0]} scale={[0.78, 12.4, 0.78]} material={inn} />
      {/* seating terraces seen through the broken side */}
      {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[0, 2 + i * 1.9, 0]} scale={[0.74 - i * 0.07, 1, 0.74 - i * 0.07]} material={S("seat" + (i % 2), { color: i % 2 ? "#b49668" : "#a3865a" })}>
        <cylinderGeometry args={[1, 1, 1.9, 64, 1, true]} /></mesh>)}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.42, 0.42, 1]} material={S("arena", { color: "#c4a679" })}><circleGeometry args={[1, 48]} /></mesh>
      {/* weeds on the ruined top edges */}
      {Array.from({ length: 40 }).map((_, i) => { const a = (i / 40) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.9, 9.5, Math.cos(a) * 0.9]} scale={[0.012, 0.35, 0.016]} material={S("weed", { color: "#5f7d3c" })}><sphereGeometry args={[1, 8, 6]} /></mesh>; })}
    </group>
  );
};
export const Rome2: React.FC<{ t: number; sunX?: number; sunY?: number }> = ({ t, sunX = -12, sunY = 18 }) => (
  <group>
    <Sun x={sunX} y={sunY} span={20} />
    <SkyDome map={italySky("rome")} rot={0.4} />
    {[[-140, -260, 110, 26, "#86a07f"], [100, -290, 150, 32, "#93a98c"], [0, -340, 220, 40, "#a8b8a0"]].map(([x, z, sx, sy, c], i) =>
      <mesh key={i} position={[x as number, -6, z as number]} scale={[sx as number, sy as number, 40]} material={S("rhill" + i, { color: c })}><sphereGeometry args={[1, 32, 16]} /></mesh>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -25]} receiveShadow material={S("rcob", { map: cobbleTex("r", 165, 60) })}><planeGeometry args={[200, 150]} /></mesh>
    {/* travertine path band toward the Colosseum */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -6]} receiveShadow material={S("rpath", { map: cobbleTex("rp", 195, 8) })}><planeGeometry args={[6, 26]} /></mesh>
    <Colosseum />
    {/* city behind, left + right */}
    {[[-34, -40, 0.5], [-42, -30, 0.9], [36, -42, -0.5], [44, -30, -0.9]].map(([x, z, r], i) =>
      <Building key={i} p={[x, 0, z]} w={9} h={8 + (i % 2) * 3} d={7} base={["#d9a46b", "#e2bf86", "#c98a5a", "#e7c99a"][i]} floors={3 + (i % 2)} cols={4} seed={70 + i} rot={r} />)}
    {/* Arch of triumph on the right */}
    <group position={[17, 0, -14]} rotation={[0, -0.55, 0]}>
      <mesh position={[0, 4.2, 0]} material={[S("trs", { color: "#d2bd94" }), S("trs", { color: "#d2bd94" }), S("trs", { color: "#d2bd94" }), S("trs", { color: "#d2bd94" }), S("trf", { map: archOfTriumph() }), S("trf", { map: archOfTriumph() })]} castShadow receiveShadow>
        <boxGeometry args={[11, 8.4, 3]} /></mesh>
      <mesh position={[0, 4.2, 0]} material={INKB()}><boxGeometry args={[11.08, 8.46, 3.08]} /></mesh>
      <IBox p={[0, 8.6, 0]} s={[11.6, 0.4, 3.4]} m={S("trtop", { color: "#c9b083" })} />
    </group>
    {/* fountain */}
    <group position={[-9, 0, -6]}>
      <ICyl p={[0, 0.35, 0]} r={2.2} h={0.7} m={S("fstone", { color: "#d8c8a8" })} seg={36} />
      <mesh position={[0, 0.66, 0]} rotation={[-Math.PI / 2, 0, 0]} material={S("fwater", { color: "#5aa6c6", roughness: 0.15, metalness: 0.2 })}><circleGeometry args={[2.0, 36]} /></mesh>
      <ICyl p={[0, 1.4, 0]} r={0.3} h={1.6} m={S("fstone", { color: "#d8c8a8" })} />
      <ICyl p={[0, 2.25, 0]} r={0.9} rt={1.0} h={0.25} m={S("fstone", { color: "#d8c8a8" })} seg={28} />
      {Array.from({ length: 10 }).map((_, i) => { const k = ((t * 1.6 + i / 10) % 1); const a = i / 10 * Math.PI * 2; return (
        <mesh key={i} position={[Math.cos(a) * (0.9 + k * 0.6), 2.3 + k * 0.4 - k * k * 1.6, Math.sin(a) * (0.9 + k * 0.6)]} material={Bm("drop", { color: "#d8f0ff", transparent: true, opacity: 0.8 })}><sphereGeometry args={[0.07, 8, 6]} /></mesh>); })}
    </group>
    {/* trees, lamps, pots, drums, pigeons */}
    <Cypress p={[-15, 0, -10]} s={1.5} seed={1} /><Cypress p={[-17.5, 0, -12]} s={1.25} seed={2} /><Cypress p={[14, 0, -24]} s={1.5} seed={3} /><Cypress p={[-24, 0, -20]} s={1.3} seed={4} />
    <Pine p={[-22, 0, -8]} s={1.3} seed={1} /><Pine p={[27, 0, -22]} s={1.4} seed={2} /><Pine p={[-28, 0, -28]} s={1.2} seed={3} />
    {[[-4.5, -2], [4.5, -2], [-4.5, -10], [4.5, -10]].map(([x, z], i) => <Lamp key={i} p={[x, 0, z]} />)}
    {[[-3.6, 1.5, "#d8343a"], [3.6, 1.5, "#f06a8a"], [-3.6, -6, "#e8a020"], [3.6, -6, "#d8343a"]].map(([x, z, c], i) => <FlowerPot key={i} p={[x as number, 0, z as number]} c={c as string} />)}
    {[[-6.5, -3, 0.3], [7.5, -4.5, -0.5], [6.2, -3.2, 1.0], [9.5, -8, 0.2]].map(([x, z, r], i) => <group key={i} position={[x, 0.42, z]} rotation={[0, r, Math.PI / 2]}>
      <ICyl p={[0, 0, 0]} r={0.42} h={1.0 + (i % 2) * 0.4} m={S("drum", { color: "#ddc9a2" })} /></group>)}
    <IBox p={[8.4, 0.3, -6.2]} s={[1.6, 0.6, 1.0]} m={S("block", { color: "#d6c29a" })} />
    <fog attach="fog" args={["#e2dccb", 90, 380]} />
  </group>
);

// ================= VENICE =================
const waterTex = (k: string, deep: string, light: string) => tex("water" + k, 1024, 1024, (g, w, h) => {
  const R = rnd(5); const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, deep); q.addColorStop(0.5, light); q.addColorStop(1, deep); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const x = R() * w, y = R() * h, l = 20 + R() * 70; g.strokeStyle = R() > 0.55 ? "rgba(255,255,255,0.35)" : "rgba(10,40,45,0.35)"; g.lineWidth = 2 + R() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${R() > 0.5 ? "230,170,110" : "240,210,150"},0.18)`; g.fillRect(R() * w, R() * h, 8, 40 + R() * 80); }   // facade colour reflections
}, [3, 10]);
const Gondola: React.FC<{ p: [number, number, number]; rot?: number }> = ({ p, rot = 0 }) => (
  <group position={p} rotation={[0, rot, 0]}>
    <mesh scale={[0.55, 0.35, 4.2]} position={[0, 0.1, 0]} material={S("gond", { color: "#141418", roughness: 0.3 })} castShadow><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
    <mesh scale={[0.58, 0.38, 4.26]} position={[0, 0.1, 0]} material={INKB()}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
    <mesh position={[0, 0.25, 4.0]} rotation={[0.5, 0, 0]} material={S("ferro", { color: "#d8d8d0", metalness: 0.7, roughness: 0.3 })}><boxGeometry args={[0.06, 0.9, 0.3]} /></mesh>
    <mesh position={[0, 0.35, -4.0]} rotation={[-0.7, 0, 0]} material={S("gond", { color: "#141418" })}><boxGeometry args={[0.08, 0.7, 0.2]} /></mesh>
    <IBox p={[0, 0.2, 0.4]} s={[0.8, 0.22, 1.2]} m={S("gseat", { color: "#a3262b" })} ink={0.03} />
    <IBox p={[0, 0.16, -1.2]} s={[0.7, 0.12, 0.5]} m={S("gwood", { color: "#8a5a34" })} ink={0.03} />
  </group>
);
const Pole: React.FC<{ p: [number, number, number]; c: string }> = ({ p, c }) => {
  const m = S("pole" + c, { map: tex("pole" + c, 64, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f0e6" : c; g.fillRect(0, i * h / 8, w, h / 8); } }) });
  return <group position={p}><ICyl p={[0, 1.2, 0]} r={0.11} h={3.2} m={m} /><mesh position={[0, 2.9, 0]} material={S("poleTop", { color: "#d9b44a", metalness: 0.4, roughness: 0.4 })}><sphereGeometry args={[0.15, 12, 8]} /></mesh></group>;
};
export const Venice: React.FC<{ t: number; boat?: number; rockAt?: number; splashAt?: number; sx?: number; sz?: number }> = ({ t, boat = 0, rockAt = 999, splashAt = 999, sx = 2.2, sz = 0 }) => {
  const rk = t > rockAt ? Math.sin((t - rockAt) * 7) * 0.32 * Math.exp(-(t - rockAt) * 0.6) : 0;
  const wt = waterTex("v", "#2c6a6e", "#4b938f"); wt.offset.y = -t * 0.06; wt.offset.x = Math.sin(t * 0.4) * 0.01;
  const colors = ["#d9744a", "#e7b96a", "#c9534a", "#e8d2a4", "#d98f5c", "#b86a8a", "#e3a35a", "#cfb48c"];
  return (
    <group>
      <Sun x={10} y={16} span={22} warm />
      <SkyDome map={italySky("ven", 1)} rot={1.0} />
      {/* canal water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.5, -0.6, -30]} material={S("vwater", { map: wt, roughness: 0.18, metalness: 0.15 })} receiveShadow><planeGeometry args={[11, 140]} /></mesh>
      {/* fondamenta (stone walkway) right side, where the balls stand */}
      <mesh position={[7.5, -0.3, -30]} material={[S("fside", { color: "#bfb29a" }), S("fside", { color: "#bfb29a" }), S("fond", { map: cobbleTex("v", 175, 30) }), S("fside", { color: "#bfb29a" }), S("fside", { color: "#bfb29a" }), S("fside", { color: "#bfb29a" })]} receiveShadow>
        <boxGeometry args={[7, 0.6, 140]} /></mesh>
      <mesh position={[7.5, -0.3, -30]} material={INKB()}><boxGeometry args={[7.06, 0.64, 140.06]} /></mesh>
      <IBox p={[4.05, 0.03, -30]} s={[0.15, 0.08, 140]} m={S("edge", { color: "#e8e0cc" })} ink={0.02} shadow={false} />
      {/* building rows */}
      {Array.from({ length: 9 }).map((_, i) => <Building key={"r" + i} p={[13.5, 0, 8 - i * 8.2]} w={7.6} h={9 + ((i * 5) % 4) * 1.6} d={6} base={colors[i % 8]} floors={3 + (i % 2)} cols={4} seed={100 + i} rot={-Math.PI / 2} shutter={i % 3 ? "#3f7a4a" : "#6a4a2a"} shop={i === 1 ? "GELATO" : undefined} />)}
      {Array.from({ length: 9 }).map((_, i) => <Building key={"l" + i} p={[-10.5, -0.6, 6 - i * 8.2]} w={7.6} h={10 + ((i * 3) % 4) * 1.5} d={6} base={colors[(i + 3) % 8]} floors={3 + ((i + 1) % 2)} cols={4} seed={200 + i} rot={Math.PI / 2} shutter={i % 2 ? "#2f6a6a" : "#3f7a4a"} />)}
      {/* water stairs + mooring poles on the left bank */}
      {[[-6.4, -2, "#2f5aa8"], [-6.4, -4, "#2f5aa8"], [-6.4, -18, "#b8342f"], [-6.4, -20, "#b8342f"], [3.4, -12, "#2f7a3a"], [3.4, -26, "#2f5aa8"]].map(([x, z, c], i) => <Pole key={i} p={[x as number, -0.6, z as number]} c={c as string} />)}
      {/* stone bridge across the canal */}
      <group position={[-1.5, -0.6, -28]}>
        <mesh scale={[6.6, 3.2, 3]} material={S("bridge", { color: "#e3d7bf" })} castShadow><torusGeometry args={[1, 0.18, 12, 40, Math.PI]} /></mesh>
        <mesh position={[0, 3.0, 0]} material={S("bridge", { color: "#e3d7bf" })} castShadow><boxGeometry args={[8.6, 0.5, 3.0]} /></mesh>
        <mesh position={[0, 3.0, 0]} material={INKB()}><boxGeometry args={[8.66, 0.56, 3.06]} /></mesh>
        {[-1.35, 1.35].map((z) => <group key={z}><IBox p={[0, 3.7, z]} s={[8.4, 0.12, 0.2]} m={S("bridge", { color: "#e3d7bf" })} ink={0.02} />
          {Array.from({ length: 15 }).map((_, i) => <mesh key={i} position={[-4 + i * 0.57, 3.45, z]} material={S("bal", { color: "#f0e6d0" })}><cylinderGeometry args={[0.07, 0.09, 0.5, 8]} /></mesh>)}</group>)}
        {[-5.2, 5.2].map((x) => <IBox key={x} p={[x, 1.6, 0]} s={[1.8, 3.2, 3.0]} m={S("bridge", { color: "#e3d7bf" })} />)}
      </group>
      {/* gondolas: one gliding past, two moored */}
      <Gondola p={[-0.5, -0.45, 10 - ((t * 2.2) % 60)]} />
      {boat ? <group position={[2.5, -0.45, sz]} rotation={[0, 0, rk]}><Gondola p={[0, 0, 0]} /></group> : null}
      <Burst t={t} at={splashAt} p={[sx, -0.55, sz]} color="#e8f4f2" n={55} spd={3.2} size={0.11} />
      {t > splashAt && t < splashAt + 2.5 ? <mesh rotation={[-Math.PI / 2, 0, 0]} position={[sx, -0.57, sz]} scale={0.4 + (t - splashAt) * 2.2}><ringGeometry args={[0.8, 1, 40]} /><meshBasicMaterial color="#f4fbfa" transparent opacity={Math.max(0, 0.8 - (t - splashAt) * 0.32)} /></mesh> : null}
      <Gondola p={[-5.2, -0.45, -9]} rot={0.04} /><Gondola p={[-5.3, -0.45, -14]} rot={-0.03} />
      {/* walkway dressing */}
      {[[5.0, -6], [5.0, -16], [5.0, -26]].map(([x, z], i) => <Lamp key={i} p={[x, 0, z]} />)}
      {[[9.4, 2.2, "#d8343a"], [9.4, -3.5, "#f06a8a"], [9.4, -9, "#e8a020"], [9.4, -14.5, "#d8343a"]].map(([x, z, c], i) => <FlowerPot key={i} p={[x as number, 0, z as number]} c={c as string} />)}
      <fog attach="fog" args={["#e8d9c0", 60, 300]} />
    </group>
  );
};

// ================= PIZZERIA STREET =================
const awningTex = () => tex("awning", 512, 256, (g, w, h) => {
  const cols = ["#2f8a4a", "#f6f2e8", "#c93a34"]; for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % 3]; g.fillRect(i * w / 12, 0, w / 12, h); }
  for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % 3]; g.beginPath(); g.arc(i * w / 12 + w / 24, h - 6, w / 24, 0, Math.PI); g.fill(); }
  g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(0, 0, w, 20);
});
const clothTex = () => tex("cloth", 256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#f4efe4" : "#c8343a"; g.fillRect(x * 32, y * 32, 32, 32); } });
const pizzaTex = () => tex("pizzatop", 512, 512, (g, w, h) => {
  const R = rnd(9); g.fillStyle = "#d9a057"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.fillStyle = "#c8381f"; g.beginPath(); g.arc(256, 256, 215, 0, 7); g.fill();
  for (let i = 0; i < 26; i++) { g.fillStyle = "#f8eccb"; g.beginPath(); g.ellipse(256 + (R() - 0.5) * 340, 256 + (R() - 0.5) * 340, 22 + R() * 18, 16 + R() * 12, R() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 10; i++) { g.fillStyle = "#3d7a2e"; g.beginPath(); g.ellipse(256 + (R() - 0.5) * 300, 256 + (R() - 0.5) * 300, 14, 8, R() * 3, 0, 7); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.stroke();
});
const Table: React.FC<{ p: [number, number, number]; pizza?: boolean }> = ({ p, pizza }) => (
  <group position={p}>
    <ICyl p={[0, 0.38, 0]} r={0.05} h={0.76} m={S("iron", { color: "#2b2d31" })} ink={0.02} />
    <ICyl p={[0, 0.04, 0]} r={0.3} h={0.06} m={S("iron", { color: "#2b2d31" })} ink={0.02} />
    <ICyl p={[0, 0.78, 0]} r={0.62} h={0.05} m={S("cloth", { map: clothTex() })} seg={32} />
    <mesh position={[0, 0.72, 0]} material={S("cloth", { map: clothTex() })}><cylinderGeometry args={[0.64, 0.7, 0.14, 32, 1, true]} /></mesh>
    {pizza ? <mesh position={[0, 0.82, 0]} rotation={[-Math.PI / 2, 0, 0]} material={S("pz", { map: pizzaTex() })}><circleGeometry args={[0.4, 32]} /></mesh> : null}
    <ICyl p={[0.35, 0.88, 0.2]} r={0.06} h={0.18} m={S("glass", { color: "#cfe8f0", transparent: true, opacity: 0.7, roughness: 0.1 })} ink={0.015} />
    {[0, Math.PI].map((a, i) => <group key={i} position={[Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0]} rotation={[0, -a + Math.PI / 2, 0]}>
      <IBox p={[0, 0.45, 0]} s={[0.45, 0.05, 0.45]} m={S("chair", { color: "#2d5a3a" })} ink={0.02} />
      <IBox p={[0, 0.75, -0.21]} s={[0.45, 0.55, 0.04]} m={S("chair", { color: "#2d5a3a" })} ink={0.02} />
      {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([x, z], k) => <mesh key={k} position={[x, 0.22, z]} material={S("chair", { color: "#2d5a3a" })}><boxGeometry args={[0.04, 0.45, 0.04]} /></mesh>)}
    </group>)}
  </group>
);
const Scooter: React.FC<{ p: [number, number, number]; rot?: number }> = ({ p, rot = 0 }) => (
  <group position={p} rotation={[0, rot, 0]}>
    {[-0.6, 0.6].map((z) => <group key={z} position={[0, 0.25, z]} rotation={[0, 0, Math.PI / 2]}><mesh material={S("tyre", { color: "#1a1a1c" })}><torusGeometry args={[0.2, 0.07, 10, 20]} /></mesh></group>)}
    <mesh position={[0, 0.55, -0.35]} scale={[0.34, 0.32, 0.55]} material={S("vespa", { color: "#8fc8c0", roughness: 0.35 })} castShadow><sphereGeometry args={[1, 20, 14]} /></mesh>
    <mesh position={[0, 0.55, -0.35]} scale={[0.37, 0.35, 0.58]} material={INKB()}><sphereGeometry args={[1, 20, 14]} /></mesh>
    <IBox p={[0, 0.85, -0.3]} s={[0.3, 0.1, 0.6]} m={S("vseat", { color: "#5a3a22" })} ink={0.02} />
    <IBox p={[0, 0.7, 0.5]} s={[0.36, 0.7, 0.1]} m={S("vespa", { color: "#8fc8c0" })} r={[-0.25, 0, 0]} ink={0.02} />
    <IBox p={[0, 1.15, 0.62]} s={[0.7, 0.05, 0.05]} m={S("iron", { color: "#2b2d31" })} ink={0.015} />
    <mesh position={[0, 1.05, 0.68]} material={Bm("lampglow", { color: "#fff0c0" })}><sphereGeometry args={[0.08, 10, 8]} /></mesh>
  </group>
);
const StringLights: React.FC<{ a: [number, number, number]; b: [number, number, number]; n?: number; t: number }> = ({ a, b, n = 16, t }) => {
  const geo = useMemo(() => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), M = A.clone().lerp(B, 0.5); M.y -= 0.8; return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, M, B), 30, 0.015, 5, false); }, [a.join(), b.join()]);
  const pts = useMemo(() => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), M = A.clone().lerp(B, 0.5); M.y -= 0.8; const c = new THREE.QuadraticBezierCurve3(A, M, B); return Array.from({ length: n }, (_, i) => c.getPoint((i + 0.5) / n)); }, [a.join(), b.join(), n]);
  return <group><mesh geometry={geo} material={Bm("wire", { color: "#222" })} />{pts.map((p, i) => <mesh key={i} position={[p.x, p.y - 0.08, p.z]} material={Bm("bulb" + (i % 3), { color: ["#ffe7a0", "#ffd27a", "#fff3c8"][i % 3] })}><sphereGeometry args={[0.07, 8, 6]} /></mesh>)}</group>;
};
export const Pizzeria: React.FC<{ t: number }> = ({ t }) => {
  const colors = ["#e2a45e", "#d9744a", "#efd3a0", "#c9634a", "#e7c27a", "#d4a07a"];
  return (
    <group>
      <Sun x={8} y={14} span={20} warm intensity={2.6} />
      <SkyDome map={italySky("pz", 1)} rot={2.0} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -30]} receiveShadow material={S("pcob", { map: cobbleTex("p", 160, 50) })}><planeGeometry args={[16, 120]} /></mesh>
      {/* sidewalks */}
      {[-6.4, 6.4].map((x) => <IBox key={x} p={[x, 0.08, -30]} s={[3.2, 0.16, 120]} m={S("swalk", { color: "#cfc4ad" })} ink={0.02} />)}
      {/* the pizzeria (left, facing +x) with awning */}
      <Building p={[-11.5, 0, 1]} w={8} h={8.6} d={6} base="#e8c690" floors={3} cols={4} seed={301} rot={Math.PI / 2} shop="PIZZERIA" shutter="#2f6a3a" />
      <group position={[-8.2, 3.0, 1]} rotation={[0, 0, -0.35]}>
        <mesh material={S("awn", { map: awningTex(), side: THREE.DoubleSide })} castShadow><boxGeometry args={[2.0, 0.05, 7.4]} /></mesh>
        <mesh material={INKB()}><boxGeometry args={[2.04, 0.09, 7.44]} /></mesh>
      </group>
      {[-1.8, 3.8].map((z) => <mesh key={z} position={[-7.25, 1.9, z]} material={Bm("oven", { color: "#ffb45a", transparent: true, opacity: 0.35 })}><planeGeometry args={[0.1, 0.1]} /></mesh>)}
      {Array.from({ length: 5 }).map((_, i) => <Building key={"L" + i} p={[-11.5, 0, -7.4 - i * 8]} w={8} h={8 + (i % 3) * 1.6} d={6} base={colors[i % 6]} floors={3 + (i % 2)} cols={4} seed={310 + i} rot={Math.PI / 2} />)}
      {Array.from({ length: 6 }).map((_, i) => <Building key={"R" + i} p={[11.5, 0, 3 - i * 8]} w={8} h={8.6 + (i % 2) * 2} d={6} base={colors[(i + 2) % 6]} floors={3 + ((i + 1) % 2)} cols={4} seed={330 + i} rot={-Math.PI / 2} shop={i === 2 ? "CAFFE" : undefined} />)}
      {/* outdoor tables, scooter, pots, string lights, lamps */}
      <Table p={[-5.6, 0.16, -1.2]} pizza /><Table p={[-5.6, 0.16, 3.4]} pizza /><Table p={[-5.6, 0.16, -5.8]} />
      <Scooter p={[6.0, 0.16, -3.5]} rot={0.3} />
      {[[-7.2, 5.4, "#d8343a"], [-7.2, -3.4, "#f06a8a"], [7.2, 1.0, "#e8a020"], [7.2, -8, "#d8343a"]].map(([x, z, c], i) => <FlowerPot key={i} p={[x as number, 0.16, z as number]} c={c as string} />)}
      {[[-7.4, 6.6, 0, 7.4, 6.8, 0], [-7.4, 6.4, -8, 7.4, 6.6, -8], [-7.4, 6.2, -16, 7.4, 6.4, -16]].map((v, i) => <StringLights key={i} a={[v[0], v[1], v[2]]} b={[v[3], v[4], v[5]]} t={t} />)}
      {[[6.0, -12], [-6.0, -14]].map(([x, z], i) => <Lamp key={i} p={[x, 0.16, z]} />)}
      <fog attach="fog" args={["#ecd8b8", 50, 260]} />
    </group>
  );
};

// ================= PISA =================
const marbleArc = (k: string, n: number, open = true) => tex("marb" + k, 1024, 512, (g, w, h) => {
  const R = rnd(k.length + 11); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#f6f1e6"); q.addColorStop(1, "#e0d8c6"); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(150,140,125,${0.06 + R() * 0.08})`; g.lineWidth = 1; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.bezierCurveTo(x + 20, y + 10, x + 40, y - 10, x + 70, y + 4); g.stroke(); }
  const cw = w / n;
  for (let c = 0; c < n; c++) {
    const x = c * cw + cw * 0.16, ww = cw * 0.68, top = h * 0.14, bot = h * 0.92;
    g.beginPath(); g.moveTo(x, bot); g.lineTo(x, top + ww / 2); g.arc(x + ww / 2, top + ww / 2, ww / 2, Math.PI, 0); g.lineTo(x + ww, bot); g.closePath();
    const ig = g.createLinearGradient(0, top, 0, bot); ig.addColorStop(0, open ? "#4a443c" : "#d6ccb6"); ig.addColorStop(1, open ? "#8a7f70" : "#c4b8a0"); g.fillStyle = ig; g.fill();
    g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.fillStyle = "#fbf8f0"; g.fillRect(c * cw - cw * 0.06, top + ww * 0.3, cw * 0.12, bot - top - ww * 0.3);        // column
    g.strokeStyle = "rgba(60,50,40,0.6)"; g.lineWidth = 2; g.strokeRect(c * cw - cw * 0.06, top + ww * 0.3, cw * 0.12, bot - top - ww * 0.3);
    g.fillStyle = "#e9e1cf"; g.fillRect(c * cw - cw * 0.09, top + ww * 0.28, cw * 0.18, 12);
  }
  g.fillStyle = "#d8cfbb"; g.fillRect(0, 0, w, h * 0.08); g.fillRect(0, h * 0.94, w, h * 0.06); g.fillStyle = INK; g.fillRect(0, h * 0.08, w, 3);
  for (let i = 0; i < 12; i++) { const x = R() * w; const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, "rgba(120,110,90,0)"); s.addColorStop(1, "rgba(120,110,90,0.18)"); g.fillStyle = s; g.fillRect(x, 0, 6, h); }
}, [1, 1]);
const Tower: React.FC<{ lean?: number }> = ({ lean = 0 }) => {
  const lev = S("tlev", { map: marbleArc("t", 10), side: THREE.DoubleSide });
  const base = S("tbase", { map: marbleArc("tb", 8, false) });
  const ledge = S("tledge", { color: "#efe8d8" });
  return (
    <group position={[-3, 0, -20]} rotation={[0, 0, -0.075 - lean]}>
      <ICyl p={[0, 2.1, 0]} r={2.3} h={4.2} m={base} seg={48} ink={0.05} />
      {Array.from({ length: 6 }).map((_, i) => <group key={i}>
        <ICyl p={[0, 4.4 + i * 2.6, 0]} r={2.6} h={0.22} m={ledge} seg={48} ink={0.04} />
        <mesh position={[0, 5.7 + i * 2.6, 0]} material={lev} castShadow><cylinderGeometry args={[2.45, 2.45, 2.4, 48, 1, true]} /></mesh>
        <mesh position={[0, 5.7 + i * 2.6, 0]} material={S("tcore", { color: "#cfc4ae" })}><cylinderGeometry args={[2.0, 2.0, 2.4, 32]} /></mesh>
      </group>)}
      <ICyl p={[0, 20.0, 0]} r={2.6} h={0.22} m={ledge} seg={48} ink={0.04} />
      <mesh position={[0, 21.1, 0]} material={S("tbell", { map: marbleArc("tbell", 6), side: THREE.DoubleSide })} castShadow><cylinderGeometry args={[1.6, 1.6, 2.0, 40, 1, true]} /></mesh>
      <mesh position={[0, 21.1, 0]} material={S("tcore", { color: "#cfc4ae" })}><cylinderGeometry args={[1.25, 1.25, 2.0, 24]} /></mesh>
      <ICyl p={[0, 22.2, 0]} r={1.75} h={0.2} m={ledge} seg={40} ink={0.04} />
      <mesh position={[0, 22.4, 0]} material={S("tcone", { color: "#a9a59c" })}><coneGeometry args={[1.0, 0.4, 24]} /></mesh>
    </group>
  );
};
export const Pisa: React.FC<{ t: number; dropAt?: number; dropX?: [number, number]; dropZ?: number; leanAt?: number; backAt?: number }> = ({ t, dropAt = 999, dropX = [-0.3, -2.7], dropZ = -16.6, leanAt = 999, backAt = 999 }) => {
  const lean = 0.035 * (sstep((t - leanAt) / 1.4) - sstep((t - backAt) / 1.6)) * (1 + 0.15 * Math.sin(t * 6) * (t > leanAt && t < backAt + 1.6 ? 1 : 0));
  const fall = (r: number) => { const k = t - dropAt; const y0 = 19.6; const y = k < 0 ? y0 : Math.max(r, y0 - 4.9 * k * k); return y; };
  const tLand = dropAt + Math.sqrt((19.6 - 0.4) / 4.9);
  return (
  <group>
    {t > dropAt - 0.01 ? <>
      <group position={[dropX[0], fall(0.55), dropZ]}><mesh material={S("dropBig", { color: "#5b5f66", roughness: 0.5, metalness: 0.3 })} castShadow><sphereGeometry args={[0.55, 24, 16]} /></mesh><mesh scale={1.06} material={INKB()}><sphereGeometry args={[0.55, 24, 16]} /></mesh></group>
      <group position={[dropX[1], fall(0.22), dropZ]}><mesh material={S("dropSmall", { color: "#b5763a", roughness: 0.6 })} castShadow><sphereGeometry args={[0.22, 18, 12]} /></mesh><mesh scale={1.08} material={INKB()}><sphereGeometry args={[0.22, 18, 12]} /></mesh></group>
      <Burst t={t} at={tLand} p={[dropX[0], 0.05, dropZ]} color="#cdbf9e" n={26} spd={2.2} size={0.12} life={1.0} />
      <Burst t={t} at={tLand} p={[dropX[1], 0.05, dropZ]} color="#cdbf9e" n={16} spd={1.6} size={0.08} life={0.9} />
    </> : null}
    <Sun x={-10} y={20} span={24} />
    <SkyDome map={italySky("pisa")} rot={2.6} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -30]} receiveShadow material={S("pgrass", { map: grassTex("pisa", true) })}><planeGeometry args={[220, 160]} /></mesh>
    {/* marble paths */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -2]} receiveShadow material={S("ppath", { map: cobbleTex("pp", 205, 10) })}><planeGeometry args={[60, 5]} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0.02, -12]} receiveShadow material={S("ppath2", { map: cobbleTex("pp2", 205, 6) })}><planeGeometry args={[4, 18]} /></mesh>
    <Tower lean={lean} />
    {/* long marble hall in the back right (arcades, striped bands) */}
    <group position={[22, 0, -34]} rotation={[0, -0.25, 0]}>
      <mesh position={[0, 5, 0]} material={[S("hs", { map: marbleArc("hs", 4) }), S("hs", { map: marbleArc("hs", 4) }), S("ht", { color: "#e6dfcf" }), S("ht", { color: "#e6dfcf" }), S("hf", { map: marbleArc("hf", 12) }), S("hf", { map: marbleArc("hf", 12) })]} castShadow receiveShadow>
        <boxGeometry args={[30, 10, 10]} /></mesh>
      <mesh position={[0, 5, 0]} material={INKB()}><boxGeometry args={[30.1, 10.06, 10.1]} /></mesh>
      <mesh position={[0, 10.9, 0]} rotation={[0, 0, 0]} scale={[15, 1.8, 5.2]} material={S("hroof", { color: "#8c7f70" })}><cylinderGeometry args={[0, 1, 1, 4, 1, false, Math.PI / 4]} /></mesh>
      <mesh position={[0, 16, -2]} material={S("hdome", { color: "#d9d2c0" })} castShadow><sphereGeometry args={[3.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <ICyl p={[0, 14, -2]} r={3.7} h={3.2} m={S("hdrum", { map: marbleArc("hd", 8) })} seg={40} />
    </group>
    {/* low wall, cypresses, lamps, benches */}
    <IBox p={[0, 0.4, -46]} s={[160, 0.8, 1.2]} m={S("wall", { color: "#d8c39a" })} />
    {[-30, -22, 30, 38].map((x, i) => <Cypress key={i} p={[x, 0, -42]} s={1.6} seed={i + 9} />)}
    <Pine p={[-24, 0, -20]} s={1.4} seed={6} /><Pine p={[-34, 0, -30]} s={1.3} seed={7} />
    {[[-8, -1], [6, -1], [14, -1]].map(([x, z], i) => <Lamp key={i} p={[x, 0, z]} />)}
    {[[-11, 1.8], [9.5, 1.8]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><IBox p={[0, 0.45, 0]} s={[2.2, 0.1, 0.6]} m={S("bench", { color: "#8a5a34" })} /><IBox p={[0, 0.8, -0.28]} s={[2.2, 0.5, 0.08]} m={S("bench", { color: "#8a5a34" })} />
      {[-0.9, 0.9].map((xx) => <IBox key={xx} p={[xx, 0.22, 0]} s={[0.08, 0.45, 0.55]} m={S("iron", { color: "#2b2d31" })} ink={0.02} />)}</group>)}
    <fog attach="fog" args={["#dfe2dc", 90, 380]} />
  </group>
  );
};

// ================= TUSCANY =================
const fieldTex = (k: string, a: string, b: string, rows: number) => tex("field" + k, 1024, 1024, (g, w, h) => {
  const R = rnd(k.length * 5 + 2);
  for (let i = 0; i < rows; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * h / rows, w, h / rows + 1); }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${R() > 0.5 ? "255,240,190" : "60,70,30"},${0.06 + R() * 0.08})`; g.fillRect(R() * w, R() * h, 2, 5); }
}, [1, 1]);
const roadTex = () => tex("road", 256, 1024, (g, w, h) => {
  const R = rnd(4); g.fillStyle = "#d8c49c"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const c = 150 + R() * 80; g.fillStyle = `rgba(${c},${c * 0.9},${c * 0.7},0.7)`; g.beginPath(); g.arc(R() * w, R() * h, 1 + R() * 2.5, 0, 7); g.fill(); }
  g.fillStyle = "rgba(120,100,70,0.25)"; g.fillRect(w * 0.22, 0, w * 0.1, h); g.fillRect(w * 0.68, 0, w * 0.1, h);
  g.fillStyle = "#7a9a4a"; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h);
}, [1, 8]);
const Olive: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.7, 0]} rotation={[0, 0, 0.15]} material={S("olt", { color: "#6a5a48" })} castShadow><cylinderGeometry args={[0.12, 0.22, 1.4, 8]} /></mesh>
    {[[0, 1.7, 0, 0.9], [0.6, 1.5, 0.2, 0.6], [-0.6, 1.6, -0.1, 0.65], [0.1, 2.1, -0.3, 0.6]].map(([x, y, z, r], i) => <group key={i}>
      <mesh position={[x, y, z]} scale={[r, r * 0.75, r]} material={S("olv" + (i % 2), { color: i % 2 ? "#7c8f5e" : "#8fa06e" })} castShadow><sphereGeometry args={[1, 14, 10]} /></mesh>
      <mesh position={[x, y, z]} scale={[r + 0.05, r * 0.75 + 0.05, r + 0.05]} material={INKB()}><sphereGeometry args={[1, 14, 10]} /></mesh></group>)}
  </group>
);
export const Tuscany: React.FC<{ t: number; crashAt?: number }> = ({ t, crashAt = 999 }) => {
  const hills: [number, number, number, number, number, string, string, number][] = [
    [-40, -70, 60, 12, 40, "#9aae55", "#b8c46a", 14], [30, -80, 70, 14, 45, "#d7b45a", "#c9a24a", 18], [-10, -130, 120, 20, 60, "#8aa65a", "#a3b866", 22],
    [60, -150, 110, 24, 60, "#b6b06a", "#c8bf78", 16], [-80, -160, 120, 26, 60, "#7f9c5a", "#94ad66", 20]];
  return (
    <group>
      <Sun x={14} y={12} span={26} warm intensity={2.7} />
      <SkyDome map={italySky("tus", 2)} rot={0.2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]} receiveShadow material={S("tgrass", { map: grassTex("tus") })}><planeGeometry args={[300, 200]} /></mesh>
      {hills.map(([x, z, sx, sy, sz, a, b, rows], i) => <mesh key={i} position={[x, -sy * 0.35, z]} scale={[sx, sy, sz]} material={S("hillf" + i, { map: fieldTex("h" + i, a, b, rows) })} receiveShadow><sphereGeometry args={[1, 48, 24]} /></mesh>)}
      {/* gravel road to the farmhouse, cypresses both sides */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -24]} receiveShadow material={S("troad", { map: roadTex() })}><planeGeometry args={[4.2, 60]} /></mesh>
      {Array.from({ length: 9 }).map((_, i) => [-3.2, 3.2].map((x) => <Cypress key={i + "_" + x} p={[x, 0, -6 - i * 5.6]} s={1.35 - i * 0.02} seed={i * 2 + (x > 0 ? 1 : 0) + 20} />))}
      {/* farmhouse */}
      <group position={[0, 0, -60]}>
        <Building p={[0, 0, 0]} w={10} h={6.5} d={7} base="#d8b98c" floors={2} cols={5} seed={401} shutter="#6a4a2a" />
        <Building p={[6.8, 0, 1.2]} w={4} h={9.5} d={4} base="#cfae80" floors={3} cols={2} seed={402} shutter="#6a4a2a" />
      </group>
      {/* vineyard rows on the left */}
      {Array.from({ length: 10 }).map((_, r) => <group key={r}>
        <mesh position={[-14 - r * 1.6, 0.45, -24]} material={S("vine", { color: "#4f7a34" })} castShadow><boxGeometry args={[0.5, 0.9, 36]} /></mesh>
        {Array.from({ length: 12 }).map((_, k) => <mesh key={k} position={[-14 - r * 1.6, 0.6 + (k % 2) * 0.15, -8 - k * 3]} scale={[0.32, 0.38, 0.9]} material={S("vinel" + (k % 2), { color: k % 2 ? "#5d8a3a" : "#467030" })}><sphereGeometry args={[1, 10, 8]} /></mesh>)}
      </group>)}
      {/* sunflower patch on the right */}
      {Array.from({ length: 70 }).map((_, i) => { const x = 9 + (i % 10) * 1.0 + ((i / 10) % 2) * 0.5, z = -6 - Math.floor(i / 10) * 1.2; return (
        <group key={i} position={[x, 0, z]} rotation={[0.2, -0.6, 0]}>
          <mesh position={[0, 0.7, 0]} material={S("sfst", { color: "#4f7a34" })}><cylinderGeometry args={[0.03, 0.04, 1.4, 6]} /></mesh>
          <mesh position={[0, 1.45, 0.05]} material={S("sfp", { color: "#f2c22e" })}><circleGeometry args={[0.32, 14]} /></mesh>
          <mesh position={[0, 1.45, 0.06]} material={S("sfc", { color: "#5a3a1a" })}><circleGeometry args={[0.13, 12]} /></mesh>
        </group>); })}
      {/* hay bales + olive trees */}
      {[[7, -18], [9.5, -20], [-8, -14]].map(([x, z], i) => <group key={i} position={[x, 0.55, z]} rotation={[0, i, Math.PI / 2]}>
        <ICyl p={[0, 0, 0]} r={0.55} h={1.1} m={S("hay", { map: tex("hay", 256, 256, (g, w, h) => { const R = rnd(3); g.fillStyle = "#d9b45a"; g.fillRect(0, 0, w, h); for (let k = 0; k < 600; k++) { g.strokeStyle = `rgba(${150 + R() * 80},${110 + R() * 60},40,0.6)`; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.lineTo(x + 12, y + 2); g.stroke(); } }) })} /></group>)}
      <Burst t={t} at={crashAt} p={[7, 0.6, -18]} color="#e2c062" n={70} spd={3.6} size={0.1} life={1.8} />
      <Olive p={[-6, 0, -4]} s={1.2} /><Olive p={[7, 0, -30]} s={1.1} /><Olive p={[-9, 0, -34]} s={1.0} />
      {/* small birds */}
      {[[-10, 14, -40], [-7, 15, -44], [12, 13, -50]].map(([x, y, z], i) => <mesh key={i} position={[x + Math.sin(t * 0.5 + i) * 2, y + Math.sin(t * 2 + i) * 0.3, z]} material={Bm("bird", { color: "#2a2a2a" })} rotation={[0, 0, Math.sin(t * 8 + i) * 0.4]}>
        <boxGeometry args={[0.8, 0.06, 0.1]} /></mesh>)}
      <fog attach="fog" args={["#efdcc0", 70, 330]} />
    </group>
  );
};
