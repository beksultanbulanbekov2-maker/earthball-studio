// "rome" world (owner 2026-12-27: history-of-a-country idea, painted "paint" look like the harbor reference).
// Painted Colosseum (three arcade tiers + attic, broken outer ring on one side), cobblestone plaza, cypress and umbrella pines,
// Roman hills, warm Italian sky with painted clouds. All our own drawing.
import React, { useMemo } from "react";
import * as THREE from "three";
const MC = new Map<string, any>();
const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]) => {
  let t = MC.get("t" + key); if (t) return t as THREE.CanvasTexture;
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } MC.set("t" + key, t); return t;
};
const S = (key: string, p: any) => { let m = MC.get("m" + key); if (!m) { m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...p }); MC.set("m" + key, m); } return m; };
const Bm = (key: string, p: any) => { let m = MC.get("b" + key); if (!m) { m = new THREE.MeshBasicMaterial(p); MC.set("b" + key, m); } return m; };
const INK = "#1c1410";
const rnd = (s: number) => { let x = s; return () => (x = (x * 16807) % 2147483647) / 2147483647; };

// travertine arcade: 3 tiers of arches + attic band with small windows; weathered streaks
const arcTex = (inner: boolean) => tex("arc" + inner, 2048, 1024, (g, w, h) => {
  const R = rnd(inner ? 9 : 5);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#e2cfa6"); gr.addColorStop(1, "#c9ad80"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${120 + R() * 60},${95 + R() * 40},${60 + R() * 30},${0.05 + R() * 0.1})`; g.fillRect(R() * w, R() * h, 2 + R() * 14, 2 + R() * 30); }
  const tiers = [[0.22, 0.25], [0.5, 0.25], [0.78, 0.25]]; const n = 8, cw = w / n;
  g.fillStyle = "#b39466"; for (const y of [0.09, 0.36, 0.64, 0.92]) g.fillRect(0, h * y, w, h * 0.03);
  if (!inner) { g.fillStyle = "#cfb88d"; g.fillRect(0, 0, w, h * 0.09); for (let c = 0; c < n * 2; c++) { g.fillStyle = "#3a2a1c"; g.fillRect(c * cw / 2 + cw * 0.2, h * 0.025, cw * 0.1, h * 0.045); } }
  for (const [cy, th] of tiers) for (let c = 0; c < n; c++) {
    const x = c * cw + cw * 0.18, ww = cw * 0.64, top = h * (cy - th * 0.38), bot = h * (cy + th * 0.5);
    g.fillStyle = "#c2a77a"; g.fillRect(c * cw + cw * 0.02, h * (cy - th * 0.45), cw * 0.1, h * th * 0.95);  // half-column
    g.beginPath(); g.moveTo(x, bot); g.lineTo(x, top + ww / 2); g.arc(x + ww / 2, top + ww / 2, ww / 2, Math.PI, 0); g.lineTo(x + ww, bot); g.closePath();
    const ig = g.createLinearGradient(0, top, 0, bot); ig.addColorStop(0, "#3b2a1d"); ig.addColorStop(1, "#6b5033"); g.fillStyle = ig; g.fill();
    g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.fillStyle = "rgba(255,240,200,0.18)"; g.fillRect(x + ww * 0.62, top + ww * 0.3, ww * 0.2, bot - top - ww * 0.3);
  }
  for (let i = 0; i < 60; i++) { const x = R() * w; const sg = g.createLinearGradient(0, 0, 0, h); sg.addColorStop(0, "rgba(90,70,50,0)"); sg.addColorStop(1, "rgba(90,70,50,0.25)"); g.fillStyle = sg; g.fillRect(x, R() * h * 0.5, 4 + R() * 8, h * 0.5); }
  g.fillStyle = INK; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
}, [inner ? 5 : 6, 1]);
const cobble = () => tex("cobble", 1024, 1024, (g, w, h) => {
  const R = rnd(3); g.fillStyle = "#8f7d68"; g.fillRect(0, 0, w, h);
  const s = 64; for (let y = 0; y < h; y += s * 0.8) for (let x = (y / (s * 0.8)) % 2 ? -s / 2 : 0; x < w; x += s) {
    const c = 150 + R() * 40; g.fillStyle = `rgb(${c},${c * 0.88},${c * 0.74})`;
    g.beginPath(); g.ellipse(x + s / 2, y + s * 0.4, s * 0.44, s * 0.34, R() * 0.3, 0, 7); g.fill();
    g.lineWidth = 3; g.strokeStyle = "rgba(60,45,32,0.5)"; g.stroke();
    g.fillStyle = "rgba(255,245,220,0.22)"; g.beginPath(); g.ellipse(x + s * 0.42, y + s * 0.3, s * 0.18, s * 0.1, 0, 0, 7); g.fill();
  }
}, [44, 44]);
const skyTex = () => tex("romesky", 2048, 1024, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h * 0.5); gr.addColorStop(0, "#4f86b8"); gr.addColorStop(0.7, "#9cc0d8"); gr.addColorStop(1, "#f1dcb8"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const R = rnd(11);
  const blob = (x: number, y: number, r: number, c0: string, c1: string) => { const q = g.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (let k = 0; k < 9; k++) { const cx = R() * w, cy = h * (0.37 + R() * 0.1), s = 50 + R() * 60;
    for (let i = 0; i < 9; i++) blob(cx + (i - 4) * s * 0.45, cy + Math.abs(i - 4) * s * 0.08, s * (0.5 + R() * 0.35), "rgba(170,180,195,0.9)", "rgba(170,180,195,0)");
    for (let i = 0; i < 9; i++) blob(cx + (i - 4) * s * 0.42, cy - s * 0.15 - Math.sin(i / 8 * Math.PI) * s * 0.3, s * (0.42 + R() * 0.3), "rgba(255,252,244,0.97)", "rgba(255,250,240,0)"); }
});
const Cypress: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.4, 0]} material={S("trunk", { color: "#5a3f2a" })}><cylinderGeometry args={[0.1, 0.13, 0.8, 10]} /></mesh>
    <mesh position={[0, 2.4, 0]} scale={[0.7, 2.4, 0.7]} material={S("cyp", { color: "#2f5a34" })} castShadow><sphereGeometry args={[1, 18, 14]} /></mesh>
    <mesh position={[0, 2.4, 0]} scale={[0.74, 2.46, 0.74]} material={Bm("ink", { color: INK, side: THREE.BackSide })}><sphereGeometry args={[1, 18, 14]} /></mesh>
  </group>
);
const Pine: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 2.2, 0]} rotation={[0, 0, 0.08]} material={S("trunk", { color: "#5a3f2a" })}><cylinderGeometry args={[0.12, 0.2, 4.4, 10]} /></mesh>
    {[[0, 4.6, 0, 2.4], [1.2, 4.3, 0.3, 1.5], [-1.1, 4.4, -0.2, 1.6]].map(([x, y, z, r], i) => <group key={i}>
      <mesh position={[x, y, z]} scale={[r, r * 0.42, r]} material={S("pine", { color: "#3f6b3a" })} castShadow><sphereGeometry args={[1, 20, 12]} /></mesh>
      <mesh position={[x, y, z]} scale={[r * 1.03, r * 0.45, r * 1.03]} material={Bm("ink", { color: INK, side: THREE.BackSide })}><sphereGeometry args={[1, 20, 12]} /></mesh></group>)}
  </group>
);
export const Rome: React.FC<{ t: number; illu?: any; sunX?: number; sunY?: number }> = ({ t, sunX = 10, sunY = 18 }) => {
  // Colosseum: ellipse ring = open cylinder scaled; outer wall broken (lower on the left part)
  const outer = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 96, 1, true, Math.PI * 0.1, Math.PI * 1.3), []);
  const outerLow = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 96, 1, true), []);
  return (
    <group>
      <hemisphereLight args={["#e6eef4", "#6a5640", 0.8]} />
      <directionalLight position={[sunX, sunY, 8]} intensity={2.9} color="#fff2dc" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={90} shadow-bias={-0.0004} shadow-radius={6} />
      <directionalLight position={[-8, 6, -10]} intensity={0.9} color="#bcd4ff" />
      <mesh material={Bm("sky", { map: skyTex(), side: THREE.BackSide, fog: false })}><sphereGeometry args={[380, 48, 24]} /></mesh>
      {/* far hills + city roofs */}
      {[[-120, -260, 110, 28, "#7f9a7a"], [90, -280, 140, 34, "#8ea488"], [0, -330, 200, 40, "#a3b39a"]].map(([x, z, sx, sy, c], i) =>
        <mesh key={i} position={[x as number, -6, z as number]} scale={[sx as number, sy as number, 40]} material={S("hill" + i, { color: c })}><sphereGeometry args={[1, 32, 16]} /></mesh>)}
      {/* plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow material={S("cob", { map: cobble() })}><planeGeometry args={[160, 120]} /></mesh>
      {/* Colosseum */}
      <group position={[0, 0, -26]} scale={[19, 1, 15]}>
        <mesh geometry={outer} position={[0, 7.2, 0]} scale={[1, 14.4, 1]} material={S("arcO", { map: arcTex(false), side: THREE.DoubleSide })} castShadow receiveShadow />
        <mesh geometry={outerLow} position={[0, 4.6, 0]} scale={[0.9, 9.2, 0.9]} material={S("arcO2", { map: arcTex(false), side: THREE.DoubleSide })} />
        <mesh position={[0, 5.8, 0]} scale={[0.78, 11.6, 0.78]} material={S("arcI", { map: arcTex(true), side: THREE.DoubleSide })}><cylinderGeometry args={[1, 1, 1, 96, 1, true]} /></mesh>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.78, 0.78, 1]} material={S("arena", { color: "#b49a74" })}><circleGeometry args={[1, 64]} /></mesh>
      </group>
      {/* trees */}
      <Cypress p={[-14, 0, -8]} s={1.3} /><Cypress p={[-16.5, 0, -10]} s={1.1} /><Cypress p={[15, 0, -9]} s={1.4} /><Cypress p={[17.5, 0, -12]} s={1.0} />
      <Pine p={[-22, 0, -16]} s={1.4} /><Pine p={[24, 0, -18]} s={1.3} />
      {/* stone blocks / column drums lying on the plaza */}
      {[[-6, -4, 0.3], [7, -5, -0.5], [5.4, -3.6, 1.0]].map(([x, z, r], i) => <group key={i} position={[x, 0.45, z]} rotation={[0, r, Math.PI / 2]}>
        <mesh material={S("drum", { color: "#d6c29c" })} castShadow><cylinderGeometry args={[0.45, 0.45, 1.1, 24]} /></mesh>
        <mesh scale={1.04} material={Bm("ink", { color: INK, side: THREE.BackSide })}><cylinderGeometry args={[0.45, 0.45, 1.1, 24]} /></mesh></group>)}
      <fog attach="fog" args={["#d9d4c4", 80, 380]} />
    </group>
  );
};
