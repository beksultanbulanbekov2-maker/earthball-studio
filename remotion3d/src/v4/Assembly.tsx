// "assembly" world (owner prompt 2026-12-28: stylized 3D designed as a clean 2D cartoon from the start).
// A grand assembly hall: warm yellow back wall, teal-green stone wall with simple stylised veins, a dark podium with a
// gold medallion (our own star emblem), round green stage tiers, side stairs with gold rails, black foreground rails and a
// delegate desk. Every material is a matte toon material (2-3 flat bands), no photo textures, ink only on silhouettes.
import React from "react";
import * as THREE from "three";

const MC = new Map<string, any>();
const GRAD = (() => { const d = new Uint8Array([150, 150, 205, 255, 255]); const t = new THREE.DataTexture(d, 5, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const T = (key: string, color: string, map?: THREE.Texture) => { let m = MC.get(key); if (!m) { m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, map: map ?? null }); MC.set(key, m); } return m as THREE.MeshToonMaterial; };
const INK = (() => new THREE.MeshBasicMaterial({ color: "#14110f", side: THREE.BackSide }))();
const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  let t = MC.get("t" + key); if (t) return t as THREE.CanvasTexture;
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; MC.set("t" + key, t); return t;
};
// warm back wall: clean vertical gradient, very soft painted light pool (no noise)
const wallTex = () => ctex("wall", 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#f0a51c"); gr.addColorStop(0.55, "#f7c331"); gr.addColorStop(1, "#ffd84a");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const p = g.createRadialGradient(512, 330, 20, 512, 330, 420); p.addColorStop(0, "rgba(255,240,170,0.55)"); p.addColorStop(1, "rgba(255,240,170,0)");
  g.fillStyle = p; g.fillRect(0, 0, 1024, 512);
});
// teal stone: flat panels, a thin grid and a few simple light veins (stylised, not a photo)
const stoneTex = () => ctex("stone", 1024, 512, (g) => {
  g.fillStyle = "#3f7a68"; g.fillRect(0, 0, 1024, 512);
  let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = "rgba(220,255,240,0.55)"; g.lineCap = "round";
  for (let i = 0; i < 14; i++) { let x = R() * 1024, y = R() * 512; g.lineWidth = 1.5 + R() * 2; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += 30 + R() * 60; y += (R() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = "#2b5a4b"; g.lineWidth = 5;
  for (let x = 0; x <= 1024; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  for (let y = 0; y <= 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
});
const medalTex = () => ctex("medal", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#f2c33b"; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
  g.lineWidth = 10; g.strokeStyle = "#a87414"; g.stroke();
  g.fillStyle = "#ffe486"; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 34 : 78; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
  g.closePath(); g.fill(); g.lineWidth = 6; g.strokeStyle = "#a87414"; g.stroke();
});
const paperTex = () => ctex("paper", 256, 180, (g) => {
  g.fillStyle = "#f7f3e8"; g.fillRect(0, 0, 256, 180); g.strokeStyle = "#3b4f8a"; g.lineWidth = 5; g.lineCap = "round";
  for (let y = 36; y < 160; y += 30) { g.beginPath(); for (let x = 24; x < 230; x += 8) g.lineTo(x, y + Math.sin(x * 0.18) * 4); g.stroke(); }
});

// box with an ink hull (silhouette outline)
const Bx: React.FC<{ p: [number, number, number]; s: [number, number, number]; m: THREE.Material; ink?: number; r?: [number, number, number] }> = ({ p, s, m, ink = 0.03, r }) => (
  <group position={p} rotation={r}>
    <mesh material={m} castShadow receiveShadow><boxGeometry args={s} /></mesh>
    {ink ? <mesh material={INK}><boxGeometry args={[s[0] + ink * 2, s[1] + ink * 2, s[2] + ink * 2]} /></mesh> : null}
  </group>
);
const Cyl: React.FC<{ p: [number, number, number]; r: number; h: number; m: THREE.Material; ink?: number }> = ({ p, r, h, m, ink = 0.04 }) => (
  <group position={p}>
    <mesh material={m} receiveShadow castShadow><cylinderGeometry args={[r, r, h, 96]} /></mesh>
    {ink ? <mesh material={INK}><cylinderGeometry args={[r + ink, r + ink, h + ink, 96]} /></mesh> : null}
  </group>
);
const Rail: React.FC<{ a: [number, number, number]; b: [number, number, number]; h: number; m: THREE.Material; n?: number; th?: number }> = ({ a, b, h, m, n = 5, th = 0.05 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb), mid = va.clone().add(vb).multiplyScalar(0.5);
  const ang = Math.atan2(vb.y - va.y, Math.hypot(vb.x - va.x, vb.z - va.z)), yaw = Math.atan2(-(vb.z - va.z), vb.x - va.x);
  return (
    <group>
      <group position={[mid.x, mid.y + h, mid.z]} rotation={[0, yaw, ang]}><Bx p={[0, 0, 0]} s={[len, th, th]} m={m} ink={0.015} /></group>
      {Array.from({ length: n }).map((_, i) => { const k = n === 1 ? 0.5 : i / (n - 1); const q = va.clone().lerp(vb, k);
        return <Bx key={i} p={[q.x, q.y + h / 2, q.z]} s={[th * 0.8, h, th * 0.8]} m={m} ink={0.012} />; })}
    </group>
  );
};

export const Assembly: React.FC<{ t: number }> = () => {
  const green = T("green", "#4f8f4a"), green2 = T("green2", "#3f7a3c"), dark = T("dark", "#262a2c"), dark2 = T("dark2", "#1b1e20");
  const gold = T("gold", "#e0a82a"), wood = T("wood", "#8a5a32"), deskTop = T("desktop", "#5c8a52"), black = T("black", "#16181a");
  const wall = T("wall", "#ffffff", wallTex()), stone = T("stone", "#ffffff", stoneTex());
  const medal = MC.get("medalM") ?? (MC.set("medalM", new THREE.MeshBasicMaterial({ map: medalTex(), transparent: true })), MC.get("medalM"));
  const paper = T("paper", "#ffffff", paperTex());
  return (
    <group>
      <color attach="background" args={["#f2b02a"]} />
      <ambientLight intensity={1.05} color="#fff4e0" />
      <hemisphereLight args={["#fff2c8", "#3c6a3a", 0.5]} />
      <directionalLight position={[-6, 10, 9]} intensity={1.9} color="#fff1d6" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={12} shadow-camera-bottom={-6} shadow-bias={-0.0005} />
      {/* back wall (curved band) and side shadow columns */}
      <mesh position={[0, 6, -9]} material={wall}><planeGeometry args={[44, 14]} /></mesh>
      <Bx p={[-12.5, 4.5, -7.6]} s={[3, 11, 1]} m={T("blue", "#2a5f8f")} ink={0} />
      {/* stone wall behind the podium + dark side blocks */}
      <Bx p={[0, 2.1, -6.0]} s={[7.2, 3.6, 0.5]} m={stone} ink={0.04} />
      <Bx p={[-5.6, 1.3, -5.6]} s={[4.0, 2.2, 0.8]} m={dark} />
      <Bx p={[5.6, 1.3, -5.6]} s={[4.0, 2.2, 0.8]} m={dark} />
      {[-2.4, 2.4].map((x) => <group key={x}><Bx p={[x, 3.98, -5.8]} s={[1.6, 0.06, 0.25]} m={gold} ink={0.012} />
        <Bx p={[x, 4.15, -5.8]} s={[0.05, 0.3, 0.05]} m={black} ink={0} /></group>)}
      {/* floor and round stage tiers */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={green2} receiveShadow><planeGeometry args={[60, 40]} /></mesh>
      <Cyl p={[0, 0.12, -2.2]} r={6.2} h={0.24} m={green} />
      <Cyl p={[0, 0.34, -3.0]} r={3.6} h={0.24} m={green} />
      {/* podium with gold medallion */}
      <Bx p={[0, 1.1, -2.9]} s={[2.6, 1.55, 1.2]} m={dark2} ink={0.035} />
      <Bx p={[0, 1.92, -2.9]} s={[2.75, 0.1, 1.3]} m={wood} ink={0.02} />
      <mesh position={[0, 1.12, -2.29]} material={medal}><planeGeometry args={[0.95, 0.95]} /></mesh>
      <Bx p={[0, 2.08, -2.6]} s={[0.04, 0.3, 0.04]} m={black} ink={0} />
      {/* side stairs with gold rails */}
      {[-1, 1].map((sd) => <group key={sd}>
        {[0, 1, 2, 3].map((i) => <Bx key={i} p={[sd * (8.0 + i * 0.7), 0.18 + i * 0.3, -3.6]} s={[0.8, 0.36 + i * 0.6, 3.2]} m={green} ink={0.025} />)}
        <Rail a={[sd * 7.6, 0.2, -2.1]} b={[sd * 10.4, 1.4, -2.1]} h={1.1} m={gold} n={4} />
      </group>)}
      {/* foreground: black rails and a delegate desk with papers */}
      <Rail a={[-9, 0, 3.2]} b={[-3.4, 0, 3.6]} h={1.0} m={black} n={3} th={0.07} />
      <Rail a={[3.4, 0, 3.6]} b={[9, 0, 3.2]} h={1.0} m={black} n={3} th={0.07} />
      <group position={[-4.2, 0, 1.6]} rotation={[0, 0.25, 0]}>
        <Bx p={[0, 0.5, 0]} s={[3.2, 1.0, 1.1]} m={wood} />
        <Bx p={[0, 1.04, 0]} s={[3.4, 0.08, 1.25]} m={deskTop} ink={0.02} />
        <mesh position={[-0.6, 1.09, 0.05]} rotation={[-Math.PI / 2, 0, 0.15]} material={paper}><planeGeometry args={[0.7, 0.5]} /></mesh>
        <mesh position={[0.4, 1.09, -0.1]} rotation={[-Math.PI / 2, 0, -0.2]} material={paper}><planeGeometry args={[0.7, 0.5]} /></mesh>
        <Bx p={[0.9, 1.2, 0.35]} s={[0.9, 0.24, 0.08]} m={T("plate", "#3a2a1e")} ink={0.015} />
      </group>
    </group>
  );
};
