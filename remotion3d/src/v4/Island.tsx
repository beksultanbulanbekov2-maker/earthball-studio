// EP53 island world (one set file, opts.spot picks the place): port, beach, palm, jungle, cave, falls, tower, deck.
// Shared: day sky that turns stormy (storm 0..1), sea, the giant wave on the horizon (wave 0..1, grows after waveAt),
// sunset at sea (sunsetAt). Action around x in [-5, 5], z in [-3, 1]; camera at z > 1 looking to -z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, rng, label } from "./tex";
import { glowTex, sm } from "./Ep52Fx";
import { FACE_STYLE } from "./face";
// flat style (owner 2026-12-27): props/sets get two flat tones instead of smooth shading
const FLAT_GRAD_I = (() => { const d = new Uint8Array([170, 255]); const t = new THREE.DataTexture(d, 2, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();

type IO = { t: number; lite?: boolean; spot?: string; storm?: number; wave?: number; waveAt?: number; digAt?: number; coconutAt?: number;
  floatAt?: number; darkAt?: number; beamAt?: number; batsAt?: number; floatTicketAt?: number; caughtAt?: number; bumpAt?: number;
  hitAt?: number; sunsetAt?: number; ticketUp?: number };

const SANDC = "#e3c891", GRASS = "#5f9a3c";
function noiseTex(base: string, spot: string, n: number, seed: number, rep: number) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = spot.replace("A", (0.08 + r() * 0.25).toFixed(2)); g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 10, 1 + r() * 5, r() * 3, 0, 7); g.fill(); }
  }, [rep, rep]);
}
// materials are cached (creating new materials every frame forced shader recompiles: the jungle rendered 4x slower)
const SMat: React.FC<any> = (p) => {
  if (!FACE_STYLE.flat) return <meshStandardMaterial {...p} />;
  const { roughness, metalness, envMapIntensity, ...q } = p; return <meshToonMaterial gradientMap={FLAT_GRAD_I} {...q} />;
};
const MCACHE = new Map<string, THREE.Material>();
const M = (c: string, r = 0.85, extra: any = {}): any => {
  const flat = FACE_STYLE.flat;
  const key = c + "|" + r + "|" + (flat ? "f|" : "") + Object.entries(extra).map(([k, v]) => k + ":" + ((v as any)?.uuid ?? String(v))).join(",");
  let m = MCACHE.get(key);
  if (!m) { m = flat ? new THREE.MeshToonMaterial({ color: c, gradientMap: FLAT_GRAD_I, ...Object.fromEntries(Object.entries(extra).filter(([k]) => !["roughness", "metalness"].includes(k))) })
    : new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra }); MCACHE.set(key, m); }
  return m;
};

// ---- painted palm: curved trunk of rings + 7 drooping fronds + coconuts
const Palm: React.FC<{ p: number[]; h?: number; lean?: number; t: number; seed?: number; coconuts?: boolean }> = ({ p, h = 4.2, lean = 0.25, t, seed = 1, coconuts = true }) => {
  const segs = 9, r = rng(seed); const sway = 0.04 * Math.sin(t * 0.9 + seed);
  const pts = Array.from({ length: segs + 1 }, (_, i) => { const k = i / segs; return [Math.sin(k * 1.3) * lean * h * 0.5 + sway * k * h, k * h]; });
  const top = pts[segs];
  return (
    <group position={[p[0], 0, p[1]]} rotation={[0, r() * 6, 0]}>
      {pts.slice(0, segs).map((a, i) => { const b = pts[i + 1]; const ang = Math.atan2(b[0] - a[0], b[1] - a[1]); const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return <mesh key={i} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]} rotation={[0, 0, -ang]} castShadow material={M(i % 2 ? "#8a6a44" : "#7a5a38", 0.9)}>
          <cylinderGeometry args={[0.13 - i * 0.006, 0.16 - i * 0.006, len * 1.04, 12]} /></mesh>; })}
      <group position={[top[0], top[1], 0]}>
        {Array.from({ length: 7 }).map((_, i) => (
          <group key={i} rotation={[0, i / 7 * Math.PI * 2, 0]}>
            <mesh position={[0.9, -0.25, 0]} rotation={[0, 0, -0.45 - 0.08 * Math.sin(t * 1.3 + i)]} scale={[1.1, 0.06, 0.32]} castShadow material={M(i % 2 ? "#3f8f3a" : "#4fa548", 0.7)}>
              <sphereGeometry args={[1, 16, 8]} /></mesh>
          </group>))}
        {coconuts ? [0, 2.1, 4.2].map((a, i) => <mesh key={i} position={[Math.cos(a) * 0.2, -0.22, Math.sin(a) * 0.2]} material={M("#6b4325", 0.8)}><sphereGeometry args={[0.15, 14, 10]} /></mesh>) : null}
      </group>
    </group>
  );
};
const Tree: React.FC<{ p: number[]; s?: number; c?: string }> = ({ p, s = 1, c = "#3e7f35" }) => (
  <group position={[p[0], 0, p[1]]} scale={[s, s, s]}>
    <mesh position={[0, 1.4, 0]} castShadow material={M("#5a4028", 0.9)}><cylinderGeometry args={[0.18, 0.28, 2.8, 10]} /></mesh>
    {[[0, 3.2, 0, 1.4], [0.7, 2.7, 0.2, 1.0], [-0.7, 2.8, -0.1, 1.05], [0.1, 3.9, -0.1, 0.95]].map(([x, y, z, r], i) =>
      <mesh key={i} position={[x, y, z]} castShadow material={M(i % 2 ? c : "#4d9443", 0.8)}><dodecahedronGeometry args={[r, 1]} /></mesh>)}
  </group>
);
const Rock: React.FC<{ p: number[]; s: number; c?: string }> = ({ p, s, c = "#6d6760" }) => (
  <mesh position={[p[0], s * 0.3 + (p[2] ?? 0), p[1]]} scale={[s * 1.3, s * 0.75, s]} castShadow material={M(c, 0.95)}><dodecahedronGeometry args={[1, 1]} /></mesh>);

// ---- the boat (used moored at the port and as the deck at sea)
const Boat: React.FC<{ p: number[]; s?: number; rot?: number; t: number; deck?: boolean }> = ({ p, s = 1, rot = 0, t, deck = false }) => {
  const sign = useMemo(() => label("LAST BOAT", { w: 1024, h: 220, bg: "#f4f1e6", fg: "#b3261e", border: "#1b2a4a" }), []);
  return (
    <group position={[p[0], p[1] + 0.06 * Math.sin(t * 1.4), p[2]]} rotation={[0.02 * Math.sin(t * 1.1), rot, 0.025 * Math.sin(t * 0.9)]} scale={[s, s, s]}>
      {deck ? null : <>
        <mesh position={[0, 0.4, 0]} castShadow material={M("#b3261e", 0.5)}><boxGeometry args={[7.5, 1.4, 2.6]} /></mesh>
        <mesh position={[3.9, 0.4, 0]} rotation={[0, 0, 0]} material={M("#b3261e", 0.5)} scale={[1, 1, 1]}><cylinderGeometry args={[1.3, 1.3, 1.4, 3, 1, false, -Math.PI / 6, Math.PI * 2]} /></mesh>
        <mesh position={[0, 1.15, 0]} material={M("#f4f1e6", 0.5)}><boxGeometry args={[7.6, 0.18, 2.7]} /></mesh>
      </>}
      <mesh position={[-1.2, 1.9, 0]} castShadow material={M("#f4f1e6", 0.5)}><boxGeometry args={[2.6, 1.4, 1.9]} /></mesh>
      {[-2.0, -1.2, -0.4].map((x) => <mesh key={x} position={[x, 2.0, 0.96]} material={M("#2d5b8a", 0.2, { emissive: "#5fa0e0", emissiveIntensity: 0.25 })}><boxGeometry args={[0.5, 0.45, 0.04]} /></mesh>)}
      <mesh position={[-1.2, 2.75, 0]} material={M("#1b2a4a", 0.5)}><boxGeometry args={[2.9, 0.18, 2.1]} /></mesh>
      <mesh position={[-0.4, 3.4, 0]} material={M("#1b2a4a", 0.5)}><cylinderGeometry args={[0.32, 0.36, 1.2, 16]} /></mesh>
      <mesh position={[-0.4, 4.02, 0]} material={M("#b3261e", 0.5)}><cylinderGeometry args={[0.34, 0.34, 0.12, 16]} /></mesh>
      <mesh position={[-1.2, 2.2, 0.97]}><planeGeometry args={[2.0, 0.42]} /><SMat map={sign} roughness={0.6} /></mesh>
      {Array.from({ length: 5 }).map((_, i) => <mesh key={i} position={[-2.9, 1.2 + 0.0, -1.0 + i * 0.5]} material={M("#ff8c1a", 0.5)}><torusGeometry args={[0.18, 0.06, 8, 16]} /></mesh>)}
    </group>
  );
};

// ---- the giant wave: a curling breaking wall (profile extruded along x), dark at the base, light at the top, white lip + spray
const PROF: [number, number][] = [[1.1, 0], [0.7, 0.03], [0.42, 0.14], [0.22, 0.34], [0.1, 0.56], [0.08, 0.74], [0.14, 0.88], [0.26, 0.97], [0.4, 0.98], [0.52, 0.9], [0.58, 0.78], [0.56, 0.68]];
const WAVE_GEO = (() => {
  const nx = 48, np = PROF.length, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j < np; j++) {
    const x = i / nx - 0.5, wob = 0.06 * Math.sin(i * 0.9) + 0.04 * Math.sin(i * 2.3);
    pos.push(x, PROF[j][1] * (1 + wob), PROF[j][0] * (1 + wob * 0.5)); uv.push(i / nx * 6, j / (np - 1));
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < np - 1; j++) { const a = i * np + j, b = a + np; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
})();
const Wave: React.FC<{ z: number; x?: number; h: number; w?: number; t: number; storm: number; opacity?: number }> = ({ z, x = 0, h, w = 220, t, storm, opacity = 1 }) => {
  const tex = useMemo(() => canvasTex(512, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#0a2f58"); gr.addColorStop(0.35, "#145a92"); gr.addColorStop(0.62, "#2f8cc4"); gr.addColorStop(0.8, "#8fd4f0"); gr.addColorStop(0.9, "#f4fcff"); gr.addColorStop(1, "#ffffff");
    g.fillStyle = gr; g.fillRect(0, 0, W, H); const r = rng(5);
    for (let i = 0; i < 160; i++) { const y = r() * H * 0.85; g.strokeStyle = `rgba(220,245,255,${0.06 + r() * 0.2})`; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(r() * W, y); g.bezierCurveTo(r() * W, y - 20, r() * W, y + 20, r() * W, y - 8); g.stroke(); }
  }), []);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.offset.x = t * 0.03;
  if (h < 0.05) return null;
  return (
    <group position={[x, -0.6, z]}>
      <mesh geometry={WAVE_GEO} scale={[w, h, h]}>
        <SMat map={tex} emissiveMap={tex} emissive="#6f9fc8" emissiveIntensity={0.35 - 0.15 * storm} roughness={0.3} transparent opacity={opacity} side={THREE.DoubleSide} fog={false} /></mesh>
      {Array.from({ length: 90 }).map((_, i) => { const r = rng(i + 900); const xx = -w / 2 + (i + r()) * w / 90; const b = (0.6 + 0.6 * r()) * (1 + 0.25 * Math.sin(t * 2.4 + i * 1.7));
        return <mesh key={i} position={[xx, h * (0.78 + 0.08 * r()), h * (0.5 + 0.1 * r())]} scale={[w / 90 * (0.5 + 0.5 * r()), h * 0.06 * b, h * 0.07 * b]}><sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial color="#f6fcff" transparent opacity={0.9 * opacity} fog={false} /></mesh>; })}
      {Array.from({ length: 30 }).map((_, i) => { const r = rng(i + 31); const k = (t * 0.35 + r()) % 1;
        return <mesh key={"s" + i} position={[-w / 2 + r() * w, h * (0.95 + k * 0.25), h * (0.3 + k * 0.4)]} scale={[h * 0.06 * (1 + k), h * 0.06 * (1 + k), h * 0.06 * (1 + k)]}><sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.6 * (1 - k) * opacity} depthWrite={false} fog={false} /></mesh>; })}
    </group>
  );
};

const Bats: React.FC<{ t: number }> = ({ t }) => {
  if (t < 0 || t > 3.5) return null;
  return <group>{Array.from({ length: 26 }).map((_, i) => {
    const r = rng(i + 3); const a = r() * 6.3, sp = 1.2 + r() * 1.3; const k = t * sp;
    const x = Math.sin(a) * 1.6 + Math.sin(t * 6 + i) * 0.3, y = 1.8 + r() * 1.2 - k * 0.2 + Math.sin(t * 9 + i) * 0.15, z = -6 + k * 3.2;
    const f = Math.sin(t * 28 + i) * 0.6;
    return <group key={i} position={[x, y, z]}>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.12, 0, 0]} rotation={[0, 0, sd * f]} scale={[0.16, 0.03, 0.08]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#151018" /></mesh>)}
      <mesh scale={[0.06, 0.07, 0.06]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#151018" /></mesh></group>; })}</group>;
};

export const Island: React.FC<IO> = (o) => {
  const { t, lite, spot = "beach", storm: storm0 = 0, wave = 0, waveAt = 999, digAt = 999, coconutAt = 999, floatAt = 999, darkAt = 999, beamAt = 999,
    batsAt = 999, floatTicketAt = 999, caughtAt = 999, bumpAt = 999, hitAt = 999, sunsetAt = 999 } = o;
  const sunset = sm((t - sunsetAt) / 3);
  const storm = storm0 * (1 - sunset);
  const sky = useMemo(() => canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2f7fd6"); gr.addColorStop(0.42, "#7cc2f2"); gr.addColorStop(0.5, "#cfeeff"); gr.addColorStop(0.56, "#7cc2f2"); gr.addColorStop(1, "#3a7cc0");
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(53);
    for (let i = 0; i < 46; i++) { const x = r() * w, y = h * (0.12 + r() * 0.3), s = 40 + r() * 110; g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.4})`;
      for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + (k - 2) * s * 0.45, y + Math.sin(k) * s * 0.12, s * 0.5, s * 0.28, 0, 0, 7); g.fill(); } }
  }), []);
  const stormSky = useMemo(() => canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2a3140"); gr.addColorStop(0.45, "#55607a"); gr.addColorStop(0.5, "#8a93a8"); gr.addColorStop(1, "#2a3140");
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(54);
    for (let i = 0; i < 60; i++) { const x = r() * w, y = h * (0.08 + r() * 0.36), s = 80 + r() * 160; g.fillStyle = `rgba(${40 + r() * 30},${46 + r() * 30},${60 + r() * 30},0.6)`;
      g.beginPath(); g.ellipse(x, y, s, s * 0.35, 0, 0, 7); g.fill(); }
  }), []);
  const dusk = useMemo(() => canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3b3b8f"); gr.addColorStop(0.3, "#c0569a"); gr.addColorStop(0.46, "#ff9a4a"); gr.addColorStop(0.5, "#ffd27a"); gr.addColorStop(0.56, "#d0708a"); gr.addColorStop(1, "#3b3b8f");
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(55);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,${150 + r() * 60},${120 + r() * 50},${0.3 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, h * (0.25 + r() * 0.2), 80 + r() * 200, 10 + r() * 18, 0, 0, 7); g.fill(); }
  }), []);
  const sand = useMemo(() => noiseTex(SANDC, "rgba(150,110,60,A)", 3000, 7, 14), []);
  const grass = useMemo(() => noiseTex(GRASS, "rgba(30,70,20,A)", 3000, 8, 14), []);
  const planks = useMemo(() => canvasTex(512, 512, (g, w, h) => {
    const r = rng(9); for (let i = 0; i < 8; i++) { const v = 120 + r() * 30; g.fillStyle = `rgb(${v},${v * 0.72},${v * 0.48})`; g.fillRect(0, i * h / 8, w, h / 8 - 4); }
    g.fillStyle = "#3d2a1a"; for (let i = 0; i < 8; i++) g.fillRect(0, i * h / 8 + h / 8 - 4, w, 4);
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(60,40,20,0.35)"; g.fillRect(r() * w, r() * h, 20 + r() * 60, 2); }
  }, [10, 10]), []);
  const sea = useMemo(() => canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(31); g.fillStyle = "#1f74b0"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(200,235,255,${0.08 + r() * 0.25})`; g.fillRect(r() * w, r() * h, 20 + r() * 80, 2 + r() * 2); }
  }, [16, 10]), []);
  const rockT = useMemo(() => noiseTex("#4a4542", "rgba(20,18,16,A)", 2500, 12, 6), []);
  const sunG = useMemo(() => glowTex("rgba(255,250,225,0.95)", "rgba(255,210,150,0.3)"), []);
  sea.offset.set(t * 0.012, t * 0.006);

  const W = wave * (1 + 0.15 * sm((t - waveAt) / 6));                     // wave size grows during the scene
  const waveH = 3 + 22 * W, waveZ = -95 + 30 * W;
  const dark = spot === "cave" ? 1 - 0.45 * sm((t - darkAt) / 1.2) : 1;
  const beam = sm((t - beamAt) / 0.3);
  // deck at sea: the swell passes under the boat (sea drops then rises: the boat rides up and down)
  const bt = t - bumpAt; const bump = bt > 0 && bt < 3 ? Math.sin(bt / 3 * Math.PI * 2) * 0.55 * Math.sin(bt / 3 * Math.PI) : 0;
  const hit = sm((t - hitAt) / 2.2), hitPast = sm((t - hitAt - 2.2) / 1.5);
  const seaY = spot === "deck" ? -1.1 - bump : -0.55;
  const skyMap = sunset > 0.5 ? dusk : storm > 0.5 ? stormSky : sky;
  const lightK = (1 - 0.45 * storm) * dark;
  const sunCol = new THREE.Color("#fff1d6").lerp(new THREE.Color("#ff9a5a"), sunset);
  const bg = new THREE.Color("#9fd2f5").lerp(new THREE.Color("#5a6478"), storm).lerp(new THREE.Color("#e08a7a"), sunset);
  const fog = spot === "cave" ? "#14110f" : `#${bg.getHexString()}`;

  const shore = spot === "beach" || spot === "palm";
  const ground = spot === "port" || spot === "deck" || spot === "aerial" || spot === "bridge" ? null : (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, spot === "beach" || spot === "palm" ? 2 : -6]} receiveShadow>
      <planeGeometry args={[spot === "cave" ? 30 : 140, shore ? 30 : 60]} />
      <SMat map={spot === "cave" ? rockT : shore ? sand : grass} roughness={0.95} color={spot === "jungle" ? "#c8e0b0" : "#ffffff"} />
    </mesh>);

  return (
    <group>
      <color attach="background" args={[spot === "cave" ? "#0b0908" : `#${bg.getHexString()}`]} />
      <fog attach="fog" args={[fog, spot === "cave" ? 8 : 60, spot === "cave" ? 26 : 330]} />
      <hemisphereLight args={["#fff4e0", spot === "jungle" ? "#2f5a2a" : "#7a6a50", (lite ? 1.5 : 0.75) * lightK]} />
      <ambientLight intensity={0.15 * dark} />
      <directionalLight position={[8, 12, 6]} intensity={(lite ? 1.6 : 1.9) * lightK} color={sunCol} castShadow={!lite} shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={10} shadow-camera-bottom={-10} />
      <directionalLight position={[-6, 4, 8]} intensity={0.5 * lightK} color="#cfe6ff" />
      {spot === "cave" && beam > 0 ? <>
        <spotLight position={[-1.0, 1.0, 1.2]} target-position={[0.4, 0.4, -3.6]} angle={0.42} penumbra={0.5} intensity={60 * beam} distance={14} color="#fff6d0" />
        <pointLight position={[0.4, 0.9, -3.0]} intensity={4 * beam} distance={5} color="#fff2b0" />
        <mesh position={[-0.3, 0.75, -1.3]} rotation={[Math.PI / 2 - 0.12, 0, -0.28]}><coneGeometry args={[1.05, 5.0, 32, 1, true]} />
          <meshBasicMaterial color="#fff6c8" transparent opacity={0.1 * beam} depthWrite={false} side={THREE.DoubleSide} /></mesh></> : null}

      {spot === "cave" ? null : <>
        <mesh><sphereGeometry args={[380, 48, 24]} /><meshBasicMaterial map={skyMap} side={THREE.BackSide} toneMapped={false} fog={false} /></mesh>
        <sprite position={sunset > 0.1 ? [20, 8 + 14 * (1 - sunset), -340] : [90, 130, -300]} scale={[80, 80, 1]}><spriteMaterial map={sunG} transparent opacity={0.9 * (1 - storm * 0.8)} depthWrite={false} fog={false} /></sprite>
        {/* the sea */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, seaY, -40]}><planeGeometry args={[900, 700]} />
          <SMat map={sea} emissiveMap={sea} emissive={sunset > 0.3 ? "#c07a60" : "#3a8ac0"} emissiveIntensity={0.55 - 0.2 * storm} color="#9fd0f0" roughness={0.2} metalness={0.15} /></mesh>
        <Wave z={waveZ} h={spot === "deck" ? waveH * (1 - 0.85 * sm((t - bumpAt + 1) / 2)) * (1 - hitPast) : waveH} t={t} storm={storm} />
      </>}

      {ground}
      {(o as any).extraWave ? <Wave x={(o as any).extraWave[0]} z={(o as any).extraWave[1]} w={(o as any).extraWave[2]} h={(o as any).extraWave[3]} t={t} storm={storm} /> : null}

      {/* ================= spots ================= */}
      {spot === "port" ? <>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.5]} receiveShadow><planeGeometry args={[18, 6]} /><SMat map={planks} roughness={0.85} /></mesh>
        <mesh position={[0, -0.35, -0.5]} material={M("#4a3220", 0.9)}><boxGeometry args={[18, 0.6, 6]} /></mesh>
        {[-8, -5, -2, 1, 4, 7].map((x) => [-3.3, 2.3].map((z) => <mesh key={x + "_" + z} position={[x, -0.55, z]} material={M("#3d2a1a", 0.9)}><cylinderGeometry args={[0.18, 0.18, 1.4, 10]} /></mesh>))}
        {[[-6.5, -2.6], [-5.8, -2.8], [6.8, 1.6]].map(([x, z], i) => <mesh key={i} position={[x, 0.32, z]} rotation={[0, i, 0]} castShadow material={M("#9a6b3a", 0.8)}><boxGeometry args={[0.64, 0.64, 0.64]} /></mesh>)}
        {[-7.6, 7.6].map((x) => <group key={x} position={[x, 0, -3.0]}>
          <mesh position={[0, 1.3, 0]} material={M("#222", 0.5)}><cylinderGeometry args={[0.06, 0.08, 2.6, 8]} /></mesh>
          <mesh position={[0, 2.65, 0]} material={M("#ffe9a8", 0.3, { emissive: "#ffd070", emissiveIntensity: 0.5 })}><sphereGeometry args={[0.18, 12, 10]} /></mesh></group>)}
        <Boat p={[3.4, -0.6, -5.2]} t={t} rot={0.08} />
        {/* the island behind the dock: green hill, palms */}
        <mesh position={[-34, -3, -30]} scale={[22, 9, 12]} material={M("#4f8f3a", 0.9)}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <mesh position={[-34, 3.6, -32]} scale={[5, 4, 4]} material={M("#7a6a58", 0.9)}><coneGeometry args={[1, 1.6, 12]} /></mesh>
        {[[-14, -14], [-17, -16], [-12, -18], [-20, -12]].map((p, i) => <Palm key={i} p={p} t={t} seed={i + 3} h={4.6} />)}
      </> : null}

      {spot === "beach" ? <>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -12.5]}><planeGeometry args={[140, 3]} /><meshBasicMaterial color="#f5fbff" transparent opacity={0.6} /></mesh>
        {[[-6.5, -3.5], [6.8, -2.8], [-8.5, 0.5], [8.6, 0.8], [3.5, -6], [-3.8, -7]].map((p, i) => <Palm key={i} p={p} t={t} seed={i + 11} h={3.6 + (i % 3) * 0.6} />)}
        {/* the sand mound USA digs into */}
        <mesh position={[-0.4, 0.0, -0.6]} scale={[1.2, 0.35 * (1 - 0.6 * sm((t - digAt) / 1.5)), 1.0]} material={M("#d9b97a", 0.95)}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        {t > digAt ? Array.from({ length: 14 }).map((_, i) => { const k = ((t - digAt) * 2.2 + i * 0.17) % 1; const a = i * 2.4;
          return t - digAt < 2.6 ? <mesh key={i} position={[-0.4 + Math.cos(a) * k * 1.4, 0.3 + Math.sin(k * Math.PI) * 1.1, -0.6 + Math.sin(a) * k * 0.6]}><sphereGeometry args={[0.05, 6, 4]} /><SMat color="#d9b97a" /></mesh> : null; }) : null}
        <mesh position={[1.6, 0.0, -1.8]} scale={[1.6, 0.4, 1.0]} material={M("#d9b97a", 0.95)}><sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <Rock p={[-4.5, -2.5]} s={0.5} /><Rock p={[5.0, -1.4]} s={0.6} />
      </> : null}

      {spot === "palm" ? <>
        <Palm p={[0.4, -1.6]} h={4.4} lean={0.15} t={t} seed={21} />
        {[[-5.5, -3.5], [5.8, -4.5], [-7.5, -1.0], [8.0, 0.5]].map((p, i) => <Palm key={i} p={p} t={t} seed={i + 30} h={3.8} />)}
        {/* the falling coconut (hits the tower top), then a coconut rolling into the sea and floating away */}
        {t > coconutAt && t < coconutAt + 1.4 ? (() => { const k = t - coconutAt; const y = Math.max(2.2, 4.1 - 9.8 * 0.5 * k * k) + (k > 0.6 ? Math.max(0, Math.sin((k - 0.6) * 5) * 0.4) : 0);
          return <mesh position={[0.9 + (k > 0.6 ? (k - 0.6) * 1.5 : 0), y, -0.9]} material={M("#6b4325", 0.8)}><sphereGeometry args={[0.17, 14, 10]} /></mesh>; })() : null}
        {t > floatAt ? (() => { const k = t - floatAt; const z = -1.2 - Math.min(1, k / 1.2) * 9 - Math.max(0, k - 1.2) * 1.2; const x = 3.0 + k * 0.9;
          const y = k < 1.2 ? 0.15 : -0.5 + 0.05 * Math.sin(k * 3);
          return <mesh position={[x, y, z]} material={M("#6b4325", 0.8)}><sphereGeometry args={[0.2, 14, 10]} /></mesh>; })() : null}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -12.5]}><planeGeometry args={[140, 3]} /><meshBasicMaterial color="#f5fbff" transparent opacity={0.6} /></mesh>
      </> : null}

      {spot === "jungle" ? <>
        {[[-6, -4, 1.3], [-3.6, -6, 1.5], [0, -7, 1.6], [3.6, -5.5, 1.4], [6.4, -3.6, 1.3], [-8, -1, 1.2], [8.4, -0.5, 1.2], [-1.8, -9, 1.7], [2.2, -10, 1.8], [-5, -10, 1.6], [5.6, -9, 1.6]]
          .map(([x, z, s], i) => <Tree key={i} p={[x, z]} s={s} c={i % 2 ? "#2f6f2a" : "#3e7f35"} />)}
        {[[-4.6, -1.4], [4.2, -1.8], [-1.6, -3.2], [2.2, -2.6], [1.6, -2.6]].map(([x, z], i) => <mesh key={i} position={[x, 0.3, z]} scale={[0.9, 0.55, 0.7]} castShadow material={M(i % 2 ? "#3d8a36" : "#2f7a2c", 0.8)}><dodecahedronGeometry args={[1, 1]} /></mesh>)}
        {[-2.6, 0.8, 3.4].map((x, i) => <mesh key={i} position={[x, 3.5, -3.4 - i]} material={M("#3a6a2a", 0.8)}><cylinderGeometry args={[0.03, 0.03, 4.0, 6]} /></mesh>)}
        <Rock p={[-3.0, -2.2]} s={0.4} c="#6a6a5a" />
      </> : null}

      {spot === "cave" ? <>
        {Array.from({ length: 22 }).map((_, i) => { const r = rng(i + 70); const side = i % 2 ? 1 : -1; const z = 2 - Math.floor(i / 2) * 1.3;
          return <mesh key={i} position={[side * (3.6 + r() * 0.8), 1.4 + r() * 1.5, z]} scale={[1.6 + r(), 2.2 + r() * 1.4, 1.4 + r()]} material={M("#6a625a", 0.95, { map: rockT })}><dodecahedronGeometry args={[1, 1]} /></mesh>; })}
        <mesh position={[0, 4.6, -4]} scale={[6, 1.6, 9]} material={M("#5a524a", 0.95, { map: rockT })}><sphereGeometry args={[1, 24, 12]} /></mesh>
        <mesh position={[0, 1.6, -11]} scale={[5, 3, 1]} material={M("#2a2624", 0.95)}><sphereGeometry args={[1, 20, 10]} /></mesh>
        {/* stalactites */}
        {Array.from({ length: 14 }).map((_, i) => { const r = rng(i + 90); return <mesh key={i} position={[-2.5 + r() * 5, 3.3, 1 - r() * 9]} rotation={[Math.PI, 0, 0]} material={M("#4a4440", 0.8)}><coneGeometry args={[0.12 + r() * 0.1, 0.6 + r() * 0.8, 8]} /></mesh>; })}
        {/* glowing crystals by the ticket */}
        {[[0.9, -3.8], [-0.2, -4.1], [0.5, -4.4]].map(([x, z], i) => <mesh key={i} position={[x, 0.25, z]} rotation={[0.2 * i, i, 0.3]} material={M("#7fd8ff", 0.2, { emissive: "#4fc0ff", emissiveIntensity: 0.6 + 0.6 * beam })}><octahedronGeometry args={[0.22, 0]} /></mesh>)}
        {/* the cave mouth light behind the camera side */}
        <pointLight position={[0, 2, 4]} intensity={18 * dark} distance={16} color="#cfe4ff" /><pointLight position={[0, 2.5, -2]} intensity={6 * dark} distance={10} color="#8fb0d8" />
        <Bats t={t - batsAt} />
      </> : null}

      {spot === "aerial" ? <>
        {/* the whole island from the air: beach ring, jungle hill, volcano-shaped peak, tower, waterfall, the dock + boat */}
        <mesh position={[0, -0.6, 0]} scale={[26, 1.2, 20]} material={M(SANDC, 0.95)}><cylinderGeometry args={[1, 1.05, 1, 48]} /></mesh>
        <mesh position={[0, 0, 0]} scale={[22, 9, 16]} material={M("#4f8f3a", 0.9)}><sphereGeometry args={[1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <mesh position={[-4, 11, -3]} scale={[7, 9, 6]} material={M("#7a6a58", 0.9)}><coneGeometry args={[1, 1.4, 16]} /></mesh>
        {Array.from({ length: 40 }).map((_, i) => { const a = i / 40 * Math.PI * 2; const r = rng(i + 400)();
          return <group key={i} position={[Math.cos(a) * 21.5, -0.1, Math.sin(a) * 16.5]} scale={[1.6, 1.6, 1.6]}><Palm p={[0, 0]} t={t} seed={i + 100} h={3 + r * 1.5} coconuts={false} /></group>; })}
        {Array.from({ length: 30 }).map((_, i) => { const r = rng(i + 500); const a = r() * 6.28, d = 4 + r() * 12;
          return <mesh key={i} position={[Math.cos(a) * d, 4 + 3 * Math.cos(d / 16 * 1.57), Math.sin(a) * d * 0.7]} material={M(i % 2 ? "#2f6f2a" : "#3e7f35", 0.8)}><dodecahedronGeometry args={[1.6, 1]} /></mesh>; })}
        <mesh position={[9, 9, 4]} material={M("#b8ab98", 0.95)}><cylinderGeometry args={[0.9, 1.0, 4, 16]} /></mesh>
        <mesh position={[-11, 4, 9]} rotation={[0, 0.6, 0]}><planeGeometry args={[1.6, 7]} /><meshBasicMaterial color="#dff4ff" /></mesh>
        <mesh position={[16, 0.2, 18]} material={M("#7a5a38", 0.9)}><boxGeometry args={[3, 0.4, 9]} /></mesh>
        <group position={[19, -0.4, 22]} scale={[0.6, 0.6, 0.6]}><Boat p={[0, 0, 0]} t={t} rot={1.5} /></group>
        {Array.from({ length: 12 }).map((_, i) => { const r = rng(i + 600); return <mesh key={i} position={[-60 + r() * 120, 30 + r() * 10, -40 + r() * 60]} scale={[8 + r() * 8, 2, 5 + r() * 4]}>
          <sphereGeometry args={[1, 16, 8]} /><SMat color={storm > 0.5 ? "#7a8296" : "#ffffff"} transparent opacity={0.85} /></mesh>; })}
      </> : null}

      {spot === "bridge" ? <BridgeSet t={t} swingAt={(o as any).swingAt ?? 999} breakAt={(o as any).breakAt ?? 999} /> : null}

      {spot === "falls" ? <FallsSet t={t} floatTicketAt={floatTicketAt} caughtAt={caughtAt} storm={storm} /> : null}

      {spot === "tower" ? <>
        <group position={[0.5, 0, -4.2]}>
          <mesh position={[0, 3.2, 0]} castShadow material={M("#c9bca6", 0.95)}><cylinderGeometry args={[1.5, 1.7, 6.4, 24]} /></mesh>
          {Array.from({ length: 10 }).map((_, i) => <mesh key={i} position={[Math.cos(i / 10 * 6.283) * 1.5, 6.65, Math.sin(i / 10 * 6.283) * 1.5]} material={M("#a89c8a", 0.95)}><boxGeometry args={[0.45, 0.5, 0.45]} /></mesh>)}
          <mesh position={[0, 1.0, 1.55]} material={M("#2a2018", 0.9)}><boxGeometry args={[0.9, 2.0, 0.2]} /></mesh>
          <mesh position={[0.4, 4.2, 1.5]} material={M("#2a2018", 0.9)}><boxGeometry args={[0.35, 0.6, 0.15]} /></mesh>
          {[-0.9, 0.2, 1.0].map((x, i) => <mesh key={i} position={[x, 3 + i * 0.6, 1.45]} rotation={[0, 0, 0.2 * i]} material={M("#3f7a32", 0.8)}><boxGeometry args={[0.12, 3.2 - i * 0.6, 0.05]} /></mesh>)}
        </group>
        {/* the ledge stone where the last ticket sits */}
        <mesh position={[0.5, 0.42, -1.9]} castShadow material={M("#8a8070", 0.9)}><boxGeometry args={[0.9, 0.84, 0.7]} /></mesh>
        {[[-5.5, -3.5], [6.2, -4]].map((p, i) => <Tree key={i} p={p} s={1.3} />)}
        <Rock p={[-3.0, -2.0]} s={0.5} /><Rock p={[3.6, -1.6]} s={0.45} /><Rock p={[-1.6, -3.4]} s={0.3} />
      </> : null}

      {spot === "deck" ? <>
        <group position={[0, 0, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.4, 0, -0.7]} receiveShadow><planeGeometry args={[9.5, 4.6]} /><SMat map={planks} roughness={0.8} /></mesh>
          <mesh position={[0.4, -0.5, -0.7]} material={M("#b3261e", 0.5)}><boxGeometry args={[9.6, 1.0, 4.7]} /></mesh>
          {[-3.0].map((z) => <mesh key={z} position={[0.4, 0.45, z]} material={M("#f4f1e6", 0.5)}><boxGeometry args={[9.5, 0.08, 0.08]} /></mesh>)}
          {Array.from({ length: 11 }).map((_, i) => [-3.0].map((z) => <mesh key={i + "_" + z} position={[-4.3 + i * 0.95, 0.22, z]} material={M("#f4f1e6", 0.5)}><cylinderGeometry args={[0.035, 0.035, 0.45, 6]} /></mesh>))}
          <Boat p={[6.0, -1.2, -1.4]} t={0} deck />
        </group>
        {/* the island behind the boat; the wave covers it after hitAt (nobody is there) */}
        <group position={[-6, 0, -55]}>
          <mesh position={[0, -2.5, 0]} scale={[22, 7 * (1 - 0.5 * hitPast), 10]} material={M(hitPast > 0.5 ? "#3f6f4a" : "#4f8f3a", 0.9)}><sphereGeometry args={[1, 32, 16]} /></mesh>
          {[[-6, 2], [-2, 4], [3, 3], [7, 1]].map((p, i) => <group key={i} position={[p[0], 3.6 * (1 - 0.5 * hitPast) - 3.5, p[1]]} scale={[1.4, 1.4, 1.4]}><Palm p={[0, 0]} t={t} seed={i + 50} h={4} /></group>)}
          {hit > 0 && hitPast < 1 ? <>
            <Wave z={14 - 14 * hit} h={2 + 12 * Math.sin(Math.min(1, hit) * Math.PI * 0.75)} w={60} t={t} storm={storm} opacity={1 - hitPast} />
            {Array.from({ length: 24 }).map((_, i) => { const r = rng(i + 7); const k = Math.max(0, hit - 0.6) / 0.4;
              return <mesh key={i} position={[-20 + r() * 40, 2 + k * (4 + r() * 8), 4 - r() * 8]} scale={[1 + k * 2, 1 + k * 2, 1 + k * 2]}><sphereGeometry args={[0.9, 10, 8]} />
                <meshBasicMaterial color="#f2fbff" transparent opacity={0.85 * (1 - hitPast) * Math.min(1, k * 3)} depthWrite={false} /></mesh>; })}</> : null}
        </group>
      </> : null}
    </group>
  );
};

const FallsSet: React.FC<{ t: number; floatTicketAt: number; caughtAt: number; storm: number }> = ({ t, floatTicketAt, caughtAt }) => {
  const water = useMemo(() => canvasTex(512, 512, (g, w, h) => {
    const r = rng(41); g.fillStyle = "#2a86c0"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(230,248,255,${0.1 + r() * 0.35})`; g.fillRect(r() * w, r() * h, 30 + r() * 90, 2 + r() * 3); }
  }, [6, 2]), []);
  const fall = useMemo(() => canvasTex(256, 512, (g, w, h) => {
    const r = rng(42); g.fillStyle = "#cfefff"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(80,160,210,${0.1 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 30 + r() * 80); }
  }, [3, 1]), []);
  water.offset.x = -t * 0.35; fall.offset.y = t * 1.2;
  const tk = t - floatTicketAt; const tx = Math.min(2.4, -3.5 + tk * 1.6); const showTk = tk > 0 && t < caughtAt;
  return (
    <group>
      {/* the river across the middle, flowing to the right edge where it falls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1, 0.02, -2.1]}><planeGeometry args={[9, 1.5]} />
        <SMat map={water} emissiveMap={water} emissive="#4fa8e0" emissiveIntensity={0.35} roughness={0.15} /></mesh>
      {[-1.35, -2.85].map((z) => Array.from({ length: 9 }).map((_, i) => <mesh key={z + "_" + i} position={[-5.2 + i * 1.0, 0.06, z]} scale={[0.5, 0.18, 0.25]} material={M("#7a7268", 0.9)}><dodecahedronGeometry args={[1, 0]} /></mesh>))}
      {/* the cliff edge and the falling water */}
      <mesh position={[3.4, -2.6, -2.1]} material={M("#5a5248", 0.95)}><boxGeometry args={[0.3, 5.2, 2.2]} /></mesh>
      <mesh position={[3.6, -2.4, -2.1]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.5, 5]} /><meshBasicMaterial map={fall} transparent opacity={0.9} /></mesh>
      {Array.from({ length: 10 }).map((_, i) => { const k = (t * 0.8 + i * 0.1) % 1; return <mesh key={i} position={[3.8 + k * 0.6, 0.1 + k * 0.6, -2.1 + Math.sin(i * 2) * 0.6]} scale={[0.3 + k * 0.5, 0.3 + k * 0.5, 0.3 + k * 0.5]}><sphereGeometry args={[0.5, 8, 6]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.5 * (1 - k)} depthWrite={false} /></mesh>; })}
      {/* the far side: cliffs, trees, a second big waterfall in the background (scale) */}
      <mesh position={[0, 3, -16]} scale={[20, 7, 4]} material={M("#6a6258", 0.95)}><dodecahedronGeometry args={[1, 1]} /></mesh>
      <mesh position={[-2.5, 3.5, -12.5]}><planeGeometry args={[2.2, 8]} /><meshBasicMaterial map={fall} transparent opacity={0.85} /></mesh>
      {[[-6, -5, 1.3], [5.5, -6, 1.4], [-4, -8, 1.6], [2, -9, 1.6], [7.5, -3.5, 1.2], [-7.6, -2.4, 1.2]].map(([x, z, s], i) => <Tree key={i} p={[x, z]} s={s} />)}
      {showTk ? <mesh position={[tx, 0.08 + 0.03 * Math.sin(t * 6), -2.1]} rotation={[-Math.PI / 2, 0, Math.sin(t * 2) * 0.3]}><planeGeometry args={[0.45, 0.24]} />
        <SMat color="#ffc52e" emissive="#ffb000" emissiveIntensity={0.6} /></mesh> : null}
    </group>
  );
};

// EP53 rope bridge over a deep canyon: planks from x -3.6 to 4.6 at z -0.6, two cliffs, a river far below.
// swingAt: the bridge sways; breakAt: the middle planks (x 0.2..1.4) fall away.
const BridgeSet: React.FC<{ t: number; swingAt: number; breakAt: number }> = ({ t, swingAt, breakAt }) => {
  const sw = t > swingAt ? 0.06 * Math.sin((t - swingAt) * 3.2) * Math.exp(-(t - swingAt) * 0.15) : 0;
  const N = 26, x0 = -3.6, x1 = 4.6;
  return (
    <group>
      {[[-1, -9.0], [1, 9.8]].map(([sd, x]) => (
        <group key={sd}>
          <mesh position={[x, -10, -0.6]} material={M("#7a6a58", 0.95)}><boxGeometry args={[10, 20, 14]} /></mesh>
          <mesh position={[x, 0.01, -0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={M(GRASS, 0.95)}><planeGeometry args={[10, 14]} /></mesh>
          {[-1.4, 0.2].map((z) => <mesh key={z} position={[x - sd * 4.8, 0.7, z]} material={M("#5a4028", 0.9)}><cylinderGeometry args={[0.09, 0.1, 1.4, 8]} /></mesh>)}
          {[[x + sd * 1.5, -3.5], [x + sd * 2.8, 2.0]].map((p, i) => <Tree key={i} p={p} s={1.2} />)}
        </group>))}
      <mesh position={[0.5, -22, -0.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[12, 40]} /><SMat color="#2a7ab0" emissive="#1f5f90" emissiveIntensity={0.4} /></mesh>
      {Array.from({ length: 8 }).map((_, i) => { const r = rng(i + 800); return <mesh key={i} position={[-4 + r() * 9, -8 - r() * 12, -6 - r() * 6]} scale={[1.5, 3, 1.5]} material={M("#6d6050", 0.95)}><dodecahedronGeometry args={[1, 0]} /></mesh>; })}
      <group rotation={[sw, 0, 0]} position={[0, 0, -0.6]}>
        {Array.from({ length: N }).map((_, i) => { const x = x0 + (i + 0.5) * (x1 - x0) / N; const broken = t > breakAt && x > 0.15 && x < 1.45;
          const fall = broken ? (t - breakAt) : 0; const sag = -0.08 * Math.sin((x - x0) / (x1 - x0) * Math.PI);
          if (fall > 3) return null;
          return <mesh key={i} position={[x, sag - 0.04 - 4.9 * fall * fall, 0 + fall * 0.3]} rotation={[fall * 2 * (i % 2 ? 1 : -1), 0, fall * 1.5]} castShadow material={M(i % 3 ? "#8a6a44" : "#7a5a38", 0.9)}>
            <boxGeometry args={[(x1 - x0) / N * 0.82, 0.07, 1.6]} /></mesh>; })}
        {[-0.8, 0.8].map((z) => <mesh key={z} position={[(x0 + x1) / 2, 0.75, z]} rotation={[0, 0, Math.PI / 2]} material={M("#c8a878", 0.8)}><cylinderGeometry args={[0.03, 0.03, x1 - x0 + 2, 6]} /></mesh>)}
        {Array.from({ length: 14 }).map((_, i) => [-0.8, 0.8].map((z) => <mesh key={i + "_" + z} position={[x0 + i * (x1 - x0) / 13, 0.38, z]} material={M("#c8a878", 0.8)}><cylinderGeometry args={[0.015, 0.015, 0.75, 4]} /></mesh>))}
      </group>
    </group>
  );
};
