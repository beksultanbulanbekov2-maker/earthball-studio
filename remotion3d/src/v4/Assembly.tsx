// "assembly" world v2 (owner correction 2026-12-28: detailed cartoon environment, not a blockout).
// Grand assembly hall built in the cartoon style from the start: curved warm-gold back wall with pilasters and a cornice,
// ceiling ring with beams and hanging lamps, a raised presidium (green stone wall, upper bench with chairs and mics,
// black side blocks with gold trim), a detailed podium with a gold star medallion (our own emblem), three round stage
// tiers with gold edges, side staircases with gold rails, a blue curtain with a spotlight beam, wall screens and sconces,
// two curved rows of delegate desks with chairs, plates, papers and screens, black foreground rails and a front desk.
// Materials: matte toon (flat bands), stylised stone veins and painted wall panels, ink on silhouettes, bevelled edges.
import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const MC = new Map<string, any>();
const GRAD = (() => { const d = new Uint8Array([150, 150, 205, 255, 255]); const t = new THREE.DataTexture(d, 5, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const T = (key: string, color: string, map?: THREE.Texture, extra: any = {}) => { let m = MC.get(key); if (!m) { m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, map: map ?? null, ...extra }); MC.set(key, m); } return m as THREE.MeshToonMaterial; };
const BAS = (key: string, p: any) => { let m = MC.get("b" + key); if (!m) { m = new THREE.MeshBasicMaterial(p); MC.set("b" + key, m); } return m; };
const INK = new THREE.MeshBasicMaterial({ color: "#15110e", side: THREE.BackSide });
const geo = (key: string, mk: () => THREE.BufferGeometry) => { let g = MC.get("g" + key); if (!g) { g = mk(); MC.set("g" + key, g); } return g as THREE.BufferGeometry; };
const rbox = (w: number, h: number, d: number, r = 0.04) => geo(`rb${w}_${h}_${d}_${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)));
const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  let t = MC.get("t" + key); if (t) return t as THREE.CanvasTexture;
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } MC.set("t" + key, t); return t;
};
const rng = (s: number) => { let x = s; return () => (x = (x * 16807) % 2147483647) / 2147483647; };

// ---- painted textures (stylised, flat, no photo detail) ----
const goldWallTex = () => ctex("goldwall", 2048, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#e8961a"); gr.addColorStop(0.5, "#f4b82c"); gr.addColorStop(1, "#ffd248");
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  const R = rng(17);   // soft painted mottling (large, low-contrast blobs like the reference)
  for (let i = 0; i < 260; i++) { const x = R() * 2048, y = R() * 1024, r = 20 + R() * 90; const q = g.createRadialGradient(x, y, 1, x, y, r);
    const c = R() < 0.5 ? "255,236,150" : "214,132,20"; q.addColorStop(0, `rgba(${c},0.10)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  // pilasters + recessed panels
  for (let k = 0; k < 12; k++) { const x0 = k * 2048 / 12;
    g.fillStyle = "rgba(170,95,10,0.22)"; g.fillRect(x0, 130, 26, 1024);
    g.fillStyle = "rgba(255,240,170,0.28)"; g.fillRect(x0 + 26, 130, 8, 1024);
    g.strokeStyle = "rgba(160,90,10,0.28)"; g.lineWidth = 6; g.strokeRect(x0 + 50, 200, 2048 / 12 - 76, 560); }
  g.fillStyle = "#b8700f"; g.fillRect(0, 0, 2048, 60); g.fillStyle = "#d98f1c"; g.fillRect(0, 60, 2048, 50);
  g.fillStyle = "rgba(255,230,150,0.6)"; g.fillRect(0, 110, 2048, 10);
  g.fillStyle = "#c27a12"; g.fillRect(0, 960, 2048, 64);
});
const stoneTex = (seed: number, base = "#3f7a68", dark = "#2b5a4b") => ctex("stone" + seed + base, 1024, 1024, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  const R = rng(seed);
  for (let i = 0; i < 26; i++) { const x = R() * 1024, y = R() * 1024, r = 60 + R() * 160; const q = g.createRadialGradient(x, y, 2, x, y, r);
    q.addColorStop(0, R() < 0.5 ? "rgba(90,150,128,0.35)" : "rgba(30,70,58,0.3)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.lineCap = "round"; g.lineJoin = "round";
  for (let i = 0; i < 22; i++) { let x = R() * 1024, y = R() * 1024; g.strokeStyle = `rgba(215,250,235,${0.35 + R() * 0.35})`; g.lineWidth = 1.5 + R() * 3; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += 25 + R() * 70; y += (R() - 0.5) * 80; g.lineTo(x, y); if (R() < 0.3) { g.moveTo(x, y); } } g.stroke(); }
  g.strokeStyle = dark; g.lineWidth = 7;
  for (let x = 0; x <= 1024; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
  for (let y = 0; y <= 1024; y += 256) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = "rgba(200,245,225,0.35)"; g.lineWidth = 3;
  for (let x = 0; x <= 1024; x += 256) { g.beginPath(); g.moveTo(x + 6, 0); g.lineTo(x + 6, 1024); g.stroke(); }
});
const blackStoneTex = () => stoneTex(41, "#24282a", "#141718");
const floorTex = () => ctex("floor", 1024, 1024, (g) => {
  g.fillStyle = "#3f7a3c"; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "#356a33"; g.lineWidth = 6;
  for (let r = 60; r < 760; r += 70) { g.beginPath(); g.arc(512, 300, r, 0, Math.PI * 2); g.stroke(); }
  for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; g.beginPath(); g.moveTo(512, 300); g.lineTo(512 + Math.cos(t) * 900, 300 + Math.sin(t) * 900); g.stroke(); }
});
const medalTex = () => ctex("medal", 256, 256, (g) => {
  g.fillStyle = "#f2c33b"; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = "#a87414"; g.stroke();
  g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.stroke();
  for (let i = 0; i < 14; i++) { const a = Math.PI * 0.62 + i * 0.13; for (const sd of [-1, 1]) { g.fillStyle = "#c9921f";
    g.beginPath(); g.ellipse(128 + sd * Math.cos(a) * 80, 128 + Math.sin(a) * 80 - 6, 11, 5, sd * (a + 1.4), 0, 7); g.fill(); } }
  g.fillStyle = "#ffe486"; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 60; g.lineTo(128 + Math.cos(a) * r, 120 + Math.sin(a) * r); }
  g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = "#a87414"; g.stroke();
});
const paperTex = () => ctex("paper", 256, 180, (g) => {
  g.fillStyle = "#f7f3e8"; g.fillRect(0, 0, 256, 180); g.strokeStyle = "#3b4f8a"; g.lineWidth = 5; g.lineCap = "round";
  for (let y = 36; y < 160; y += 30) { g.beginPath(); for (let x = 24; x < 230; x += 8) g.lineTo(x, y + Math.sin(x * 0.18) * 4); g.stroke(); }
});
const screenTex = () => ctex("screen", 512, 288, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 288); gr.addColorStop(0, "#1f5d8c"); gr.addColorStop(1, "#123a5a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 288);
  g.strokeStyle = "#8fd3ff"; g.lineWidth = 6; g.beginPath(); g.arc(256, 144, 90, 0, 7); g.stroke();
  g.beginPath(); g.ellipse(256, 144, 40, 90, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(166, 144); g.lineTo(346, 144); g.stroke();
  g.beginPath(); g.moveTo(180, 100); g.lineTo(332, 100); g.moveTo(180, 188); g.lineTo(332, 188); g.stroke();
});
const curtainTex = () => ctex("curtain", 512, 512, (g) => {
  for (let x = 0; x < 512; x++) { const v = 0.5 + 0.5 * Math.sin(x / 512 * Math.PI * 14); const l = 34 + v * 30; g.fillStyle = `hsl(208,62%,${l}%)`; g.fillRect(x, 0, 1, 512); }
});

// ---- building blocks ----
const RB: React.FC<{ p: [number, number, number]; s: [number, number, number]; m: THREE.Material; r?: number; ink?: number; rot?: [number, number, number] }> = ({ p, s, m, r = 0.04, ink = 0.025, rot }) => (
  <group position={p} rotation={rot}>
    <mesh geometry={rbox(s[0], s[1], s[2], r)} material={m} castShadow receiveShadow />
    {ink ? <mesh geometry={rbox(s[0] + ink * 2, s[1] + ink * 2, s[2] + ink * 2, r + ink)} material={INK} /> : null}
  </group>
);
const Cyl: React.FC<{ p: [number, number, number]; r: number; h: number; m: THREE.Material; ink?: number; seg?: number }> = ({ p, r, h, m, ink = 0.035, seg = 96 }) => (
  <group position={p}>
    <mesh geometry={geo(`cy${r}_${h}_${seg}`, () => new THREE.CylinderGeometry(r, r, h, seg))} material={m} receiveShadow castShadow />
    {ink ? <mesh geometry={geo(`cy${r + ink}_${h + ink}_${seg}`, () => new THREE.CylinderGeometry(r + ink, r + ink, h + ink, seg))} material={INK} /> : null}
  </group>
);
const Bar: React.FC<{ a: [number, number, number]; b: [number, number, number]; th: number; m: THREE.Material }> = ({ a, b, th, m }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb), mid = va.clone().add(vb).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return (<group position={mid} quaternion={q}>
    <mesh geometry={geo(`bar${th}`, () => new THREE.CylinderGeometry(th, th, 1, 12))} scale={[1, len, 1]} material={m} castShadow />
    <mesh geometry={geo(`bar${th}`, () => new THREE.CylinderGeometry(th, th, 1, 12))} scale={[1.45, len, 1.45]} material={INK} /></group>);
};
const Rail: React.FC<{ a: [number, number, number]; b: [number, number, number]; h: number; m: THREE.Material; n?: number; th?: number }> = ({ a, b, h, m, n = 5, th = 0.035 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  return (<group>
    <Bar a={[a[0], a[1] + h, a[2]]} b={[b[0], b[1] + h, b[2]]} th={th} m={m} />
    <Bar a={[a[0], a[1] + h * 0.55, a[2]]} b={[b[0], b[1] + h * 0.55, b[2]]} th={th * 0.6} m={m} />
    {Array.from({ length: n }).map((_, i) => { const q = va.clone().lerp(vb, n === 1 ? 0.5 : i / (n - 1)); return <Bar key={i} a={[q.x, q.y, q.z]} b={[q.x, q.y + h, q.z]} th={th * 0.8} m={m} />; })}
  </group>);
};
const Chair: React.FC<{ p: [number, number, number]; ry: number }> = ({ p, ry }) => {
  const seat = T("chair", "#2f4f86"), leg = T("metal", "#3a3d42");
  return (<group position={p} rotation={[0, ry, 0]}>
    <RB p={[0, 0.5, 0]} s={[0.55, 0.12, 0.55]} m={seat} r={0.05} ink={0.015} />
    <RB p={[0, 0.95, -0.25]} s={[0.55, 0.8, 0.1]} m={seat} r={0.05} ink={0.015} />
    <Cyl p={[0, 0.25, 0]} r={0.04} h={0.5} m={leg} ink={0.01} seg={10} />
    <Cyl p={[0, 0.03, 0]} r={0.25} h={0.05} m={leg} ink={0.01} seg={24} />
  </group>);
};
const Mic: React.FC<{ p: [number, number, number]; ry?: number }> = ({ p, ry = 0 }) => {
  const k = T("mic", "#1c1e20");
  return (<group position={p} rotation={[0, ry, 0]}>
    <Cyl p={[0, 0.02, 0]} r={0.07} h={0.04} m={k} ink={0.008} seg={16} />
    <Bar a={[0, 0, 0]} b={[0, 0.28, 0.08]} th={0.012} m={k} />
    <mesh position={[0, 0.3, 0.1]} material={k}><sphereGeometry args={[0.035, 12, 8]} /></mesh>
  </group>);
};
// a delegate desk: green top, wood front with inset panel, name plate, papers, a small screen, mic and chair
const DelegateDesk: React.FC<{ p: [number, number, number]; ry: number; plate: string; seed: number }> = ({ p, ry, plate, seed }) => {
  const R = rng(seed);
  return (<group position={p} rotation={[0, ry, 0]}>
    <RB p={[0, 0.48, 0]} s={[1.7, 0.96, 0.75]} m={T("wood", "#8a5a32")} r={0.05} />
    <RB p={[0, 0.5, 0.38]} s={[1.4, 0.6, 0.04]} m={T("wood2", "#704626")} r={0.02} ink={0.01} />
    <RB p={[0, 1.0, 0.02]} s={[1.85, 0.07, 0.9]} m={T("desktop", "#5c8a52")} r={0.03} ink={0.015} />
    <RB p={[0.45, 1.13, 0.36]} s={[0.62, 0.17, 0.05]} m={T("plate" + plate, plate)} r={0.02} ink={0.01} rot={[-0.25, 0, 0]} />
    <mesh position={[-0.3 + R() * 0.2, 1.045, 0.05]} rotation={[-Math.PI / 2, 0, (R() - 0.5) * 0.5]} material={T("paper", "#ffffff", paperTex())}><planeGeometry args={[0.5, 0.36]} /></mesh>
    <group position={[-0.55, 1.04, -0.22]} rotation={[0, 0.3, 0]}>
      <RB p={[0, 0.2, 0]} s={[0.5, 0.32, 0.04]} m={T("monitor", "#1d2024")} r={0.02} ink={0.01} />
      <mesh position={[0, 0.2, 0.022]} material={BAS("scr", { map: screenTex() })}><planeGeometry args={[0.44, 0.26]} /></mesh>
      <Bar a={[0, 0, 0]} b={[0, 0.06, 0]} th={0.02} m={T("monitor", "#1d2024")} />
    </group>
    <Mic p={[0.1, 1.04, -0.1]} />
    <Chair p={[0, 0, -0.85]} ry={0} />
  </group>);
};
const Lamp: React.FC<{ p: [number, number, number] }> = ({ p }) => (
  <group position={p}>
    <Bar a={[0, 0, 0]} b={[0, 1.2, 0]} th={0.02} m={T("metal", "#3a3d42")} />
    <mesh position={[0, -0.12, 0]} material={T("lampshade", "#d9a43a")}><cylinderGeometry args={[0.18, 0.5, 0.3, 24, 1, true]} /></mesh>
    <mesh position={[0, -0.12, 0]} material={INK}><cylinderGeometry args={[0.2, 0.53, 0.32, 24, 1, true]} /></mesh>
    <mesh position={[0, -0.26, 0]} rotation={[Math.PI / 2, 0, 0]} material={BAS("bulb", { color: "#fff6d0" })}><circleGeometry args={[0.45, 24]} /></mesh>
  </group>
);
const Sconce: React.FC<{ p: [number, number, number]; ry: number }> = ({ p, ry }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <RB p={[0, 0, 0]} s={[0.16, 0.5, 0.08]} m={T("gold", "#e0a82a")} r={0.03} ink={0.012} />
    <mesh position={[0, 0.28, 0.1]} material={BAS("glow", { color: "#fff3c4" })}><sphereGeometry args={[0.12, 16, 12]} /></mesh>
    <mesh position={[0, 0.28, 0.1]} material={BAS("halo", { color: "#ffe08a", transparent: true, opacity: 0.25, depthWrite: false })}><sphereGeometry args={[0.32, 16, 12]} /></mesh>
  </group>
);

export const Assembly: React.FC<{ t: number }> = () => {
  const green = T("green", "#4f8f4a"), gold = T("gold", "#e0a82a"), black = T("black", "#16181a");
  const wood = T("wood", "#8a5a32"), dark = T("dark2", "#1f2325", blackStoneTex());
  const stone = T("stone", "#ffffff", stoneTex(5)), stoneSide = T("stoneS", "#ffffff", stoneTex(9));
  const goldWall = MC.get("goldwallM") ?? (MC.set("goldwallM", new THREE.MeshToonMaterial({ map: goldWallTex(), gradientMap: GRAD, side: THREE.BackSide })), MC.get("goldwallM"));
  const medal = BAS("medal", { map: medalTex(), transparent: true });
  const plates = ["#3a2a1e", "#2c3e5c", "#3a2a1e", "#4a2a2a", "#2a4a3a"];
  const rows: React.ReactNode[] = [];
  [[10.2, 7], [12.4, 8]].forEach(([R, n], ri) => {
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = sd * (0.62 + i * (0.62 / n)); const x = Math.sin(a) * R, z = -3 + Math.cos(a) * R * 0.62;
      if (z > 4.2 || Math.hypot(x + 4.2, z - 1.6) < 3.2) continue;
      rows.push(<DelegateDesk key={`${ri}_${sd}_${i}`} p={[x, ri * 0.3, z]} ry={a + Math.PI} plate={plates[(i + ri) % plates.length]} seed={ri * 100 + i * 7 + (sd + 1)} />);
      if (ri === 1) rows.push(<RB key={`tier${sd}_${i}`} p={[x, 0.15, z]} s={[2.1, 0.3, 2.0]} m={T("green2", "#3f7a3c")} r={0.04} ink={0.015} rot={[0, a, 0]} />);
    }
  });
  return (
    <group>
      <color attach="background" args={["#e9a020"]} />
      <ambientLight intensity={1.0} color="#fff4e0" />
      <hemisphereLight args={["#fff2c8", "#3c6a3a", 0.5]} />
      <directionalLight position={[-6, 10, 9]} intensity={1.85} color="#fff1d6" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={14} shadow-camera-bottom={-8} shadow-bias={-0.0005} />
      {/* curved gold back wall + cornice ring */}
      <mesh position={[0, 6.5, -1.5]} material={goldWall}><cylinderGeometry args={[11, 11, 13, 96, 1, true, Math.PI - 1.25, 2.5]} /></mesh>
      <mesh position={[0, 12.6, -1.5]} material={T("cornice", "#a8650f")}><cylinderGeometry args={[11.4, 11.4, 0.6, 96, 1, true, Math.PI - 1.3, 2.6]} /></mesh>
      {/* ceiling ring with radial beams and hanging lamps */}
      <mesh position={[0, 9.6, -2]} rotation={[-Math.PI / 2, 0, 0]} material={T("ceil", "#2a2320")}><ringGeometry args={[5.5, 12, 64, 1, Math.PI * 0.05, Math.PI * 0.9]} /></mesh>
      {Array.from({ length: 9 }).map((_, i) => { const a = -1.1 + i * 0.275; return <RB key={"beam" + i} p={[Math.sin(a) * 8.5, 9.3, -2 - Math.cos(a) * 8.5 + 0]} s={[0.35, 0.35, 6.5]} m={T("beam", "#4a3624")} r={0.06} ink={0.02} rot={[0, -a, 0]} />; })}
      {[-6, -2, 2, 6].map((x) => <Lamp key={"lamp" + x} p={[x, 8.0, -4.5 + Math.abs(x) * 0.25]} />)}
      {/* side wall sections with screens and sconces */}
      {[-1, 1].map((sd) => <group key={"side" + sd}>
        <RB p={[sd * 9.6, 4.5, -5.4]} s={[3.4, 9, 0.6]} m={T("sidewall", "#c98418")} r={0.08} ink={0.03} rot={[0, -sd * 0.55, 0]} />
        <group position={[sd * 9.25, 5.6, -5.0]} rotation={[0, -sd * 0.55, 0]}>
          <RB p={[0, 0, 0]} s={[2.3, 1.35, 0.12]} m={T("monitor", "#1d2024")} r={0.05} ink={0.02} />
          <mesh position={[0, 0, 0.07]} material={BAS("scr", { map: screenTex() })}><planeGeometry args={[2.1, 1.18]} /></mesh>
        </group>
        <Sconce p={[sd * 8.4, 3.2, -4.25]} ry={-sd * 0.55} /><Sconce p={[sd * 10.2, 3.2, -5.4]} ry={-sd * 0.55} />
      </group>)}
      {/* presidium: green stone wall, upper bench with chairs and mics, black side blocks with gold trim */}
      <RB p={[0, 2.35, -6.2]} s={[7.4, 4.1, 0.6]} m={stone} r={0.06} ink={0.04} />
      <RB p={[0, 4.48, -6.2]} s={[7.8, 0.2, 0.9]} m={T("trimDark", "#2b5a4b")} r={0.05} ink={0.02} />
      <RB p={[0, 4.62, -6.55]} s={[6.2, 0.12, 1.4]} m={wood} r={0.04} ink={0.02} />
      {[-2.2, 0, 2.2].map((x) => <group key={"pres" + x}><Chair p={[x, 4.68, -7.3]} ry={0} /><Mic p={[x, 4.68, -6.1]} /></group>)}
      {[-1, 1].map((sd) => <group key={"blk" + sd}>
        <RB p={[sd * 5.75, 1.45, -5.8]} s={[4.1, 2.5, 1.0]} m={dark} r={0.06} ink={0.035} />
        <RB p={[sd * 5.75, 2.74, -5.8]} s={[4.2, 0.08, 1.08]} m={gold} r={0.03} ink={0.012} />
        <RB p={[sd * 5.75, 1.45, -5.27]} s={[3.6, 1.9, 0.05]} m={stoneSide} r={0.02} ink={0.012} />
        <RB p={[sd * 4.1, 2.9, -6.2]} s={[0.5, 0.25, 0.5]} m={gold} r={0.05} ink={0.012} />
      </group>)}
      {/* floor with ring divisions + three stage tiers with gold edges */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={T("floor", "#ffffff", floorTex())} receiveShadow><planeGeometry args={[60, 40]} /></mesh>
      <Cyl p={[0, 0.12, -2.4]} r={6.6} h={0.24} m={green} />
      <mesh position={[0, 0.245, -2.4]} rotation={[-Math.PI / 2, 0, 0]} material={gold}><ringGeometry args={[6.45, 6.6, 96]} /></mesh>
      <Cyl p={[0, 0.36, -3.0]} r={4.6} h={0.24} m={T("green3", "#5a9a52")} />
      <mesh position={[0, 0.485, -3.0]} rotation={[-Math.PI / 2, 0, 0]} material={gold}><ringGeometry args={[4.45, 4.6, 96]} /></mesh>
      <Cyl p={[0, 0.6, -3.5]} r={2.8} h={0.24} m={green} />
      {/* podium: bevelled dark stone body, inset front, gold trims, medallion, wood top, mic */}
      <RB p={[0, 1.38, -2.95]} s={[2.6, 1.55, 1.2]} m={dark} r={0.08} ink={0.035} />
      <RB p={[0, 1.38, -2.34]} s={[2.2, 1.2, 0.04]} m={T("podInset", "#2c3133")} r={0.03} ink={0.012} />
      <RB p={[0, 0.66, -2.95]} s={[2.8, 0.14, 1.35]} m={gold} r={0.04} ink={0.015} />
      <RB p={[0, 2.2, -2.95]} s={[2.85, 0.1, 1.35]} m={wood} r={0.04} ink={0.02} />
      <mesh position={[0, 1.4, -2.31]} material={medal}><planeGeometry args={[0.95, 0.95]} /></mesh>
      <Mic p={[0.5, 2.25, -2.7]} ry={0.3} /><Mic p={[-0.5, 2.25, -2.7]} ry={-0.3} />
      {/* side staircases with gold rails */}
      {[-1, 1].map((sd) => <group key={"st" + sd}>
        {[0, 1, 2, 3, 4].map((i) => <RB key={i} p={[sd * (7.6 + i * 0.6), 0.15 + i * 0.28, -3.6]} s={[0.66, 0.3 + i * 0.56, 3.0]} m={i % 2 ? green : T("green3", "#5a9a52")} r={0.04} ink={0.02} />)}
        <Rail a={[sd * 7.3, 0.3, -2.0]} b={[sd * 10.4, 1.55, -2.0]} h={1.0} m={gold} n={5} />
        <Rail a={[sd * 7.3, 0.3, -5.2]} b={[sd * 10.4, 1.55, -5.2]} h={1.0} m={gold} n={5} />
      </group>)}
      {/* blue curtain + spotlight beam on the left */}
      <mesh position={[-11.5, 5.5, -3.5]} rotation={[0, 0.9, 0]} material={T("curtain", "#ffffff", curtainTex())}><planeGeometry args={[4, 11]} /></mesh>
      <mesh position={[-8.2, 6.4, -4.6]} rotation={[0.15, 0, 0.62]} material={BAS("beam", { color: "#fff6d8", transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })}>
        <coneGeometry args={[1.1, 8, 32, 1, true]} /></mesh>
      {/* delegate desks (two curved rows) */}
      {rows}
      {/* foreground: black rails and the front desk */}
      <Rail a={[-9, 0, 3.4]} b={[-3.6, 0, 3.8]} h={1.0} m={black} n={4} th={0.045} />
      <Rail a={[3.6, 0, 3.8]} b={[9, 0, 3.4]} h={1.0} m={black} n={4} th={0.045} />
      <group position={[-4.2, 0, 1.6]} rotation={[0, 0.25, 0]}>
        <RB p={[0, 0.5, 0]} s={[3.2, 1.0, 1.1]} m={wood} r={0.06} />
        <RB p={[0, 0.52, 0.56]} s={[2.8, 0.66, 0.04]} m={T("wood2", "#704626")} r={0.02} ink={0.01} />
        <RB p={[0, 1.04, 0]} s={[3.4, 0.08, 1.25]} m={T("desktop", "#5c8a52")} r={0.03} ink={0.02} />
        <mesh position={[-0.6, 1.09, 0.05]} rotation={[-Math.PI / 2, 0, 0.15]} material={T("paper", "#ffffff", paperTex())}><planeGeometry args={[0.7, 0.5]} /></mesh>
        <mesh position={[0.4, 1.09, -0.1]} rotation={[-Math.PI / 2, 0, -0.2]} material={T("paper", "#ffffff", paperTex())}><planeGeometry args={[0.7, 0.5]} /></mesh>
        <RB p={[0.95, 1.2, 0.38]} s={[0.9, 0.24, 0.08]} m={T("plate", "#3a2a1e")} r={0.03} ink={0.015} rot={[-0.25, 0, 0]} />
        <Mic p={[1.3, 1.08, -0.2]} ry={-0.4} />
      </group>
    </group>
  );
};
