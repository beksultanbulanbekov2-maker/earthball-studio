// EP52 night beach: sand, a sea that rises up the slope (opts riseAt/riseDur/rise), campfire, rocks, starry sky,
// the Moon and the grey-green mirror Earth that fades in and keeps approaching (opts earthAt/earthDur),
// green villain light after greenAt. Action around x in [-5, 5], z in [-2.5, 1]; camera at z > 1 looking to -z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, rng } from "./tex";
import { HoloDemo, EngineRing, Rocket, Portal, Spray, glowTex } from "./Ep52Fx";

const A = 0.1;                       // sand slope angle into the sea (starts at z = -5)
const sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

function earthTex(mirror: boolean) {
  return canvasTex(1024, 512, (g, w, h) => {
    const r = rng(mirror ? 520 : 521);
    g.fillStyle = mirror ? "#3c4a52" : "#1d4f9a"; g.fillRect(0, 0, w, h);
    const land = mirror ? ["#5d7a52", "#6f8463", "#4f6448"] : ["#3c8f4a", "#6a9a45", "#a58b55"];
    for (let i = 0; i < 26; i++) {                  // blobby continents
      const cx = r() * w, cy = h * (0.2 + r() * 0.6), rr = 30 + r() * 90; g.fillStyle = land[i % 3];
      g.beginPath(); for (let a = 0; a < 6.3; a += 0.3) { const k = rr * (0.6 + r() * 0.5); g.lineTo(cx + Math.cos(a) * k * 1.4, cy + Math.sin(a) * k); } g.closePath(); g.fill();
    }
    g.fillStyle = "rgba(235,240,245,0.85)"; g.fillRect(0, 0, w, h * 0.06); g.fillRect(0, h * 0.94, w, h * 0.06);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 70, 6 + r() * 10, 0, 0, 7); g.fill(); }
  });
}

type BO = { t: number; lite?: boolean; riseAt?: number; riseDur?: number; rise?: number; earthAt?: number; earthDur?: number; greenAt?: number; earth0?: number;
  rise2At?: number; greenOff?: number; demoAt?: number; theiaAt?: number; moonAt?: number; demoPos?: number[]; ringAt?: number; ringOff?: number;
  rocketPos?: number[]; rocketShow?: number; launchAt?: number; wetAt?: number; closeAt?: number; portalPos?: number[]; portalAt?: number; portalOff?: number;
  morning?: boolean; fireOut?: boolean };
export const Beach: React.FC<BO> = (
  { t, lite, riseAt = 999, riseDur = 6, rise = 0.75, earthAt = 999, earthDur = 5, greenAt = 999, earth0 = 0, rise2At = 999, greenOff = 999,
    demoAt = 999, theiaAt = 999, moonAt = 999, demoPos, ringAt = 999, ringOff = 999, rocketPos, rocketShow = 999, launchAt = 999, wetAt = 999,
    closeAt = 999, portalPos, portalAt = 999, portalOff = 999, morning = false, fireOut = false }) => {
  const sky = useMemo(() => canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#02040c"); gr.addColorStop(0.42, "#07102a"); gr.addColorStop(0.5, "#16224a"); gr.addColorStop(0.56, "#0a1230"); gr.addColorStop(1, "#02040c");
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(77);
    for (let i = 0; i < 1600; i++) { const y = r() * h * 0.5; g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.75})`; const s = r() < 0.06 ? 3 : 1.6; g.fillRect(r() * w, y, s, s); }
    const mw = g.createLinearGradient(0, h * 0.1, w, h * 0.35);       // faint milky band
    mw.addColorStop(0, "rgba(120,140,200,0)"); mw.addColorStop(0.5, "rgba(140,160,220,0.12)"); mw.addColorStop(1, "rgba(120,140,200,0)");
    g.fillStyle = mw; g.save(); g.translate(w / 2, h * 0.25); g.rotate(-0.25); g.fillRect(-w, -60, w * 2, 120); g.restore();
  }), []);
  const dawn = useMemo(() => canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2c5a9e"); gr.addColorStop(0.3, "#5f8fd0"); gr.addColorStop(0.46, "#f4b98a"); gr.addColorStop(0.5, "#ffd9a8"); gr.addColorStop(0.56, "#9fb4d6"); gr.addColorStop(1, "#5a6f90");
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(78);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,${200 + r() * 40},${170 + r() * 50},${0.25 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, h * (0.2 + r() * 0.25), 60 + r() * 180, 8 + r() * 16, 0, 0, 7); g.fill(); }
  }), []);
  const sand = useMemo(() => canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(11); g.fillStyle = "#8c7a5c"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 110 + r() * 60; g.fillStyle = `rgba(${v},${v * 0.88},${v * 0.66},0.5)`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(60,50,35,0.25)"; g.lineWidth = 3; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 20, w * 0.6, y - 20, w, y + 10); g.stroke(); }
  }, [12, 12]), []);
  const sea = useMemo(() => canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(31); g.fillStyle = "#1a3466"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(170,200,255,${0.08 + r() * 0.25})`; g.fillRect(r() * w, r() * h, 20 + r() * 80, 2 + r() * 2); }
  }, [16, 10]), []);
  const glow = useMemo(() => canvasTex(256, 256, (g, w) => {
    const gr = g.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, "rgba(150,255,170,0.55)"); gr.addColorStop(0.55, "rgba(90,220,120,0.18)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }), []);
  const e1 = useMemo(() => earthTex(true), []);
  const sunG = useMemo(() => glowTex("rgba(255,244,220,0.95)", "rgba(255,200,140,0.35)"), []);
  const moonT = useMemo(() => canvasTex(512, 256, (g, w, h) => {
    const r = rng(9); g.fillStyle = "#c9ccd2"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,95,105,${0.2 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 22, 0, 7); g.fill(); }
  }), []);
  sea.offset.set(t * 0.01, t * 0.004);
  const level = -0.95 + rise * sm((t - riseAt) / riseDur) + 0.3 * sm((t - rise2At) / 2.5);
  const shoreZ = -5 + level / Math.tan(A);
  const ek = sm((t - earthAt) / earthDur), eScale = Math.max(earth0, ek) * (1 + 0.012 * Math.max(0, t - earthAt - earthDur)) * (1 + 0.45 * sm((t - closeAt) / 4));
  const gk = sm((t - greenAt) / 1.2) * (1 - sm((t - greenOff) / 0.6));
  const ringK = sm((t - ringAt) / 0.8) * (1 - sm((t - ringOff) / 0.5));
  const fl = 0.85 + 0.15 * Math.sin(t * 17) * Math.sin(t * 7.3 + 1);
  return (
    <group>
      <color attach="background" args={[morning ? "#8fa6c8" : "#02040c"]} />
      <fog attach="fog" args={[morning ? "#b9c4d6" : "#050a1c", 30, 110]} />
      <hemisphereLight args={[new THREE.Color(morning ? "#ffe2c0" : "#5d78b8").lerp(new THREE.Color("#3cff70"), 0.08 * gk), morning ? "#6a5a48" : "#2a2420", (lite ? 1.4 : 0.55) * (morning ? 1.3 : 1)]} />
      {morning ? <directionalLight position={[6, 5, -10]} intensity={1.4} color="#ffd2a0" /> : null}
      <ambientLight intensity={0.12} />
      {/* moonlight (cool, from the upper left) */}
      <directionalLight position={[-8, 12, -6]} intensity={lite ? 1.0 : 1.2} color="#a9c0ff" castShadow={!lite} shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={8} shadow-camera-bottom={-8} />
      {/* campfire key (warm, low, from the front) */}
      {lite ? <directionalLight position={[1, 2, 6]} intensity={(fireOut ? 0.9 : 1.3 * fl)} color={fireOut ? "#ffe6c8" : "#ffb070"} /> : <pointLight position={[0.4, 0.8, -0.6]} intensity={14 * fl} distance={9} color="#ff9a4a" />}
      {lite ? null : <directionalLight position={[0, 3, 8]} intensity={0.45} color="#ffd0a0" />}
      {/* villain green */}
      <directionalLight position={[2, 9, -12]} intensity={0.35 * gk} color="#4dff7a" />
      <mesh><sphereGeometry args={[100, 48, 24]} /><meshBasicMaterial map={morning ? dawn : sky} side={THREE.BackSide} toneMapped={false} fog={false} /></mesh>
      {morning ? <sprite position={[30, 6, -92]} scale={[30, 30, 1]}><spriteMaterial map={sunG} transparent opacity={0.95} depthWrite={false} fog={false} /></sprite> : null}
      {/* Moon + the mirror Earth */}
      <mesh position={[-22, 20, -78]}><sphereGeometry args={[4.2, 48, 32]} /><meshBasicMaterial map={moonT} transparent opacity={morning ? 0.35 : 1} toneMapped={false} fog={false} /></mesh>
      <sprite position={[-22, 20, -78.5]} scale={[16, 16, 1]}><spriteMaterial map={glow} color="#bcd0ff" transparent opacity={0.45} depthWrite={false} fog={false} /></sprite>
      {(
        <group position={[12, 18, -80]} scale={[Math.max(1e-3, eScale), Math.max(1e-3, eScale), Math.max(1e-3, eScale)]} visible={eScale > 0.001}>
          <mesh rotation={[0.3, t * 0.05, 0.15]}><sphereGeometry args={[9, 64, 40]} />
            <meshBasicMaterial map={e1} transparent opacity={ek > 0 ? Math.min(1, ek * 1.4) : 1} toneMapped={false} fog={false} /></mesh>
          <sprite scale={[30, 30, 1]}><spriteMaterial map={glow} transparent opacity={0.9 * Math.max(ek, earth0)} depthWrite={false} fog={false} /></sprite>
        </group>)}
      {/* far headland silhouettes */}
      {[[-55, -92, 30, 3.2], [48, -95, 36, 4.2]].map(([x, z, w, hh], i) => (
        <mesh key={i} position={[x, -1.4, z]} scale={[w, hh, 3]}><sphereGeometry args={[0.5, 24, 12]} /><meshBasicMaterial color="#0b1430" fog={false} /></mesh>))}
      {/* sand: flat beach + slope into the sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 10]} receiveShadow><planeGeometry args={[120, 30]} /><meshStandardMaterial map={sand} roughness={0.95} /></mesh>
      <mesh rotation={[-Math.PI / 2 - A, 0, 0]} position={[0, -Math.sin(A) * 15, -5 - Math.cos(A) * 15]} receiveShadow><planeGeometry args={[120, 30.2]} /><meshStandardMaterial map={sand} roughness={0.6} color="#9a9080" /></mesh>
      {/* the sea (level rises) + foam line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, level, -70]}><planeGeometry args={[240, 130]} /><meshStandardMaterial map={sea} emissiveMap={sea} emissive={morning ? "#7fa8e0" : "#3a64b8"} emissiveIntensity={0.9} color="#7fa2e0" roughness={0.18} metalness={0.2} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, level + 0.015, shoreZ - 0.1]}><planeGeometry args={[120, 0.5 + 0.12 * Math.sin(t * 2.2)]} />
        <meshBasicMaterial color="#dfeaff" transparent opacity={0.55} toneMapped={false} /></mesh>
      {/* moon path on the water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10, level + 0.01, -40]}><planeGeometry args={[3.5, 60]} /><meshBasicMaterial color="#9fb6ff" transparent opacity={0.12} toneMapped={false} /></mesh>
      {/* campfire: stone ring, crossed logs, flames, embers */}
      <group position={[0.4, 0, -0.7]}>
        {Array.from({ length: 9 }).map((_, i) => { const a = i / 9 * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42]} scale={[1, 0.7, 1]}><sphereGeometry args={[0.1, 10, 8]} /><meshStandardMaterial color="#5a5550" roughness={0.9} /></mesh>; })}
        {[0.5, -0.5, 1.6].map((a, i) => <mesh key={i} position={[0, 0.09, 0]} rotation={[0, a, Math.PI / 2 - 0.25]}><cylinderGeometry args={[0.05, 0.06, 0.62, 10]} /><meshStandardMaterial color="#4a2e18" roughness={0.9} /></mesh>)}
        {fireOut ? [0, 1, 2].map((i) => { const p = (t * 0.25 + i * 0.33) % 1; return <mesh key={"sm" + i} position={[Math.sin(t + i) * 0.1 * p, 0.2 + p * 1.4, 0]} scale={[1 + p * 2, 1 + p * 2, 1 + p * 2]}><sphereGeometry args={[0.08, 10, 8]} /><meshBasicMaterial color="#cfd3da" transparent opacity={0.35 * (1 - p)} depthWrite={false} /></mesh>; }) : null}
        {fireOut ? null : [0, 1, 2, 3].map((i) => { const s = 1 + 0.18 * Math.sin(t * (9 + i * 2.3) + i); return (
          <mesh key={i} position={[(i - 1.5) * 0.07, 0.2 * s + 0.08, (i % 2) * 0.05]} scale={[1, s, 1]}><coneGeometry args={[0.1 - i * 0.012, 0.42 - i * 0.04, 12]} />
            <meshBasicMaterial color={i % 2 ? "#ffd04a" : "#ff7a1a"} transparent opacity={0.92} toneMapped={false} /></mesh>); })}
        {fireOut ? null : Array.from({ length: 10 }).map((_, i) => { const p = (t * 0.6 + i * 0.137) % 1; return <mesh key={i} position={[Math.sin(i * 3.1 + t) * 0.15 * p, 0.3 + p * 1.6, Math.cos(i * 2.3) * 0.1]}><sphereGeometry args={[0.012, 6, 4]} /><meshBasicMaterial color="#ffb050" transparent opacity={1 - p} toneMapped={false} /></mesh>; })}
      </group>
      {/* rocks + driftwood */}
      {[[-5.8, -1.8, 0.7], [6.2, -2.2, 0.9], [-7.5, 0.5, 0.5], [7.8, 0.8, 0.6], [4.6, -3.6, 0.45]].map(([x, z, s], i) => (
        <mesh key={i} position={[x, s * 0.35, z]} scale={[s * 1.4, s * 0.8, s]} castShadow={!lite}><dodecahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#3d3a38" roughness={0.95} /></mesh>))}
      {demoPos ? <HoloDemo t={t} at={demoAt} theiaAt={theiaAt} moonAt={moonAt} pos={demoPos} /> : null}
      <EngineRing t={t} pos={[0.4, 4.2, -11.5]} R={4.4} on={ringK} holo />
      {rocketPos ? <Rocket t={t} pos={rocketPos} show={rocketShow} launchAt={launchAt} earth={[12, 18, -80]} earthR={9 * Math.max(0.05, eScale)} sea={level} /> : null}
      {portalPos ? <Portal t={t} pos={portalPos} at={portalAt} off={portalOff} /> : null}
      <Spray t={t - wetAt} />
      <mesh position={[-3.6, 0.14, -2.6]} rotation={[0, 0.3, Math.PI / 2]}><cylinderGeometry args={[0.14, 0.18, 3.0, 12]} /><meshStandardMaterial color="#6e5a44" roughness={0.9} /></mesh>
    </group>
  );
};
