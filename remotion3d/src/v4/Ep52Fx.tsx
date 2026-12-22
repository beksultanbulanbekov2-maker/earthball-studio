// EP52 story pieces shared by the beach and the Moon: Japan's hologram table (Theia demo), the holo Collider ring,
// Germany's Planet Pusher rocket (launch, bounce off the green field, splash), the green portal, falling spray,
// the maple-leaf shield and light motes. Every piece is driven only by scene time t and its *At options.
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, rng } from "./tex";

export const sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const R01 = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function glowTex(inner = "rgba(150,255,170,0.75)", mid = "rgba(90,220,120,0.25)") {
  return canvasTex(256, 256, (g, w) => {
    const gr = g.createRadialGradient(128, 128, 6, 128, 128, 128); gr.addColorStop(0, inner); gr.addColorStop(0.5, mid); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
}

export function earthTex(mirror: boolean) {
  return canvasTex(1024, 512, (g, w, h) => {
    const r = rng(mirror ? 520 : 521);
    g.fillStyle = mirror ? "#3c4a52" : "#1d4f9a"; g.fillRect(0, 0, w, h);
    const land = mirror ? ["#5d7a52", "#6f8463", "#4f6448"] : ["#3c8f4a", "#6a9a45", "#a58b55"];
    for (let i = 0; i < 26; i++) {
      const cx = r() * w, cy = h * (0.2 + r() * 0.6), rr = 30 + r() * 90; g.fillStyle = land[i % 3];
      g.beginPath(); for (let a = 0; a < 6.3; a += 0.3) { const k = rr * (0.6 + r() * 0.5); g.lineTo(cx + Math.cos(a) * k * 1.4, cy + Math.sin(a) * k); } g.closePath(); g.fill();
    }
    g.fillStyle = "rgba(235,240,245,0.85)"; g.fillRect(0, 0, w, h * 0.06); g.fillRect(0, h * 0.94, w, h * 0.06);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 70, 6 + r() * 10, 0, 0, 7); g.fill(); }
  });
}

function spiralTex() {
  return canvasTex(512, 512, (g, w) => {
    const c = w / 2; const gr = g.createRadialGradient(c, c, 4, c, c, c); gr.addColorStop(0, "rgba(220,255,225,1)"); gr.addColorStop(0.35, "rgba(70,230,110,0.9)");
    gr.addColorStop(0.8, "rgba(10,90,40,0.85)"); gr.addColorStop(1, "rgba(0,40,15,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.strokeStyle = "rgba(210,255,220,0.55)"; g.lineWidth = 7;
    for (let a = 0; a < 6; a++) { g.beginPath(); for (let k = 0; k < 120; k++) { const rr = k * 2.1, ang = a * 1.047 + k * 0.06; g.lineTo(c + Math.cos(ang) * rr, c + Math.sin(ang) * rr); } g.stroke(); }
  });
}

export function leafPath(g: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  // stylised 11-point maple leaf (our own drawing), s = half height
  const P = [[0, -1], [0.12, -0.72], [0.32, -0.8], [0.26, -0.42], [0.62, -0.62], [0.56, -0.4], [0.82, -0.3], [0.62, -0.08], [0.7, 0.06],
    [0.34, 0.08], [0.4, 0.3], [0.06, 0.26], [0.06, 0.62], [-0.06, 0.62], [-0.06, 0.26], [-0.4, 0.3], [-0.34, 0.08], [-0.7, 0.06],
    [-0.62, -0.08], [-0.82, -0.3], [-0.56, -0.4], [-0.62, -0.62], [-0.26, -0.42], [-0.32, -0.8], [-0.12, -0.72]];
  g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(cx + x * s, cy + y * s) : g.moveTo(cx + x * s, cy + y * s))); g.closePath();
}

export function leafTex(glow = true) {
  return canvasTex(512, 512, (g, w) => {
    const c = w / 2;
    if (glow) { const gr = g.createRadialGradient(c, c, 20, c, c, c); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.45, "rgba(255,120,110,0.45)"); gr.addColorStop(1, "rgba(255,60,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }
    leafPath(g, c, c * 1.02, c * 0.78); g.fillStyle = "#e8202b"; g.shadowColor = "#ffffff"; g.shadowBlur = glow ? 40 : 0; g.fill(); g.shadowBlur = 0;
    g.lineWidth = 12; g.strokeStyle = glow ? "#fff4f0" : "#111"; g.stroke();
  });
}

// ---------------------------------------------------------------- Japan's hologram table: Earth, Theia, debris ring, Moon
export const HoloDemo: React.FC<{ t: number; at: number; theiaAt: number; moonAt: number; pos: number[] }> = ({ t, at, theiaAt, moonAt, pos }) => {
  const e0 = useMemo(() => earthTex(false), []);
  const gl = useMemo(() => glowTex("rgba(170,230,255,0.8)", "rgba(80,170,255,0.2)"), []);
  const on = sm((t - at) / 0.6);
  const C = [pos[0], 1.55, pos[1]];
  const th = t - theiaAt, hit = th >= 1.6, k = sm(th / 1.6);
  const mk = sm((t - moonAt) / 1.6);
  const fl = 0.85 + 0.1 * Math.sin(t * 19);
  return (
    <group>
      {/* the table */}
      <group position={[pos[0], 0, pos[1]]}>
        <mesh position={[0, 0.28, 0]}><cylinderGeometry args={[0.3, 0.38, 0.56, 24]} /><meshStandardMaterial color="#3a3f4a" metalness={0.5} roughness={0.35} /></mesh>
        <mesh position={[0, 0.57, 0]}><cylinderGeometry args={[0.34, 0.34, 0.04, 32]} /><meshBasicMaterial color="#7fd4ff" toneMapped={false} /></mesh>
        <mesh position={[0, 1.0, 0]} visible={on > 0.01}><coneGeometry args={[0.75, 0.9, 32, 1, true]} /><meshBasicMaterial color="#6cc8ff" transparent opacity={0.12 * on * fl} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} /></mesh>
      </group>
      <group position={C as any} scale={[Math.max(1e-3, on), Math.max(1e-3, on), Math.max(1e-3, on)]} visible={on > 0.01}>
        <sprite scale={[2.0, 2.0, 1]}><spriteMaterial map={gl} transparent opacity={0.55 * on} depthWrite={false} /></sprite>
        {/* young Earth (glows orange-hot for a moment after the hit) */}
        <mesh rotation={[0.2, t * 0.6, 0]}><sphereGeometry args={[0.34, 40, 24]} />
          <meshBasicMaterial map={e0} color={hit ? new THREE.Color("#ffffff").lerp(new THREE.Color("#ff8a3a"), Math.max(0, 1 - (th - 1.6) / 2.5)) : "#cfeeff"} transparent opacity={0.92 * fl} toneMapped={false} /></mesh>
        {/* Theia flies in */}
        <mesh position={[1.5 - 1.28 * k, 0.45 - 0.38 * k, 0.1 - 0.1 * k]} visible={th > 0 && !hit}><sphereGeometry args={[0.2, 24, 16]} /><meshBasicMaterial color="#ffb070" transparent opacity={0.9} toneMapped={false} /></mesh>
        {/* debris: bursts out, swirls into a ring, then gathers into the Moon */}
        {hit ? Array.from({ length: 70 }).map((_, i) => {
          const d = th - 1.6, a = R01(i, 1) * Math.PI * 2 + d * (0.9 + R01(i, 2) * 0.6), burst = 1 - Math.exp(-d * 2.2);
          const rr = (0.45 + R01(i, 3) * 0.45) * burst, y = (R01(i, 4) - 0.5) * 0.5 * Math.exp(-d * 0.9);
          let x = Math.cos(a) * rr, z = Math.sin(a) * rr;
          const ma = t * 0.9, mx = Math.cos(ma) * 0.7, mz = Math.sin(ma) * 0.7;
          x += (mx - x) * mk; z += (mz - z) * mk;
          return <mesh key={i} position={[x, y * (1 - mk), z]} visible={mk < 0.98}><sphereGeometry args={[0.018 + R01(i, 5) * 0.025, 6, 4]} /><meshBasicMaterial color={R01(i, 6) > 0.5 ? "#ffd2a0" : "#cfe6ff"} toneMapped={false} /></mesh>;
        }) : null}
        {hit && th - 1.6 < 0.5 ? <sprite scale={[1.6, 1.6, 1]}><spriteMaterial map={gl} color="#ffffff" transparent opacity={1 - (th - 1.6) / 0.5} depthWrite={false} /></sprite> : null}
        <mesh position={[Math.cos(t * 0.9) * 0.7, 0, Math.sin(t * 0.9) * 0.7]} scale={[Math.max(1e-3, mk), Math.max(1e-3, mk), Math.max(1e-3, mk)]} visible={mk > 0.01}>
          <sphereGeometry args={[0.11, 24, 16]} /><meshBasicMaterial color="#eef3ff" toneMapped={false} /></mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- the Collider Engine ring (solid on the Moon, holo on the call)
export const EngineRing: React.FC<{ t: number; pos: number[]; R: number; on: number; holo?: boolean; power?: number }> = ({ t, pos, R, on, holo = false, power = 1 }) => {
  const sp = useMemo(() => spiralTex(), []);
  const s = Math.max(1e-3, on);
  return (
    <group position={pos as any} scale={[s, s, s]} visible={on > 0.01}>
      <mesh rotation={[0, 0, t * 0.15]}><torusGeometry args={[R, R * 0.12, 20, 96]} />
        {holo ? <meshBasicMaterial color="#8dffa8" transparent opacity={0.55} toneMapped={false} depthWrite={false} /> : <meshStandardMaterial color="#3b4048" metalness={0.6} roughness={0.35} />}</mesh>
      {Array.from({ length: 12 }).map((_, i) => { const a = i / 12 * Math.PI * 2 + t * 0.15; return (
        <mesh key={i} position={[Math.cos(a) * R, Math.sin(a) * R, 0.1]} rotation={[0, 0, a]}><boxGeometry args={[R * 0.12, R * 0.3, R * 0.2]} />
          {holo ? <meshBasicMaterial color="#c8ffd4" transparent opacity={0.6} toneMapped={false} depthWrite={false} /> : <meshStandardMaterial color="#59616b" metalness={0.6} roughness={0.3} emissive="#3dff6a" emissiveIntensity={0.6 * power} />}</mesh>); })}
      <mesh rotation={[0, 0, -t * 0.9]} position={[0, 0, -0.05]} visible={power > 0.01}><circleGeometry args={[R * 0.9, 64]} />
        <meshBasicMaterial map={sp} transparent opacity={(holo ? 0.45 : 0.9) * power} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      {holo ? null : <mesh position={[0, -R - 0.6, 0]}><cylinderGeometry args={[R * 0.35, R * 0.55, 1.4, 24]} /><meshStandardMaterial color="#2c3036" metalness={0.5} roughness={0.5} /></mesh>}
    </group>
  );
};

// ---------------------------------------------------------------- portal (vertical, faces the camera at +z)
export const Portal: React.FC<{ t: number; pos: number[]; at: number; off?: number; size?: number }> = ({ t, pos, at, off = 999, size = 1.15 }) => {
  const sp = useMemo(() => spiralTex(), []);
  const gl = useMemo(() => glowTex(), []);
  const k = sm((t - at) / 0.6) * (1 - sm((t - off) / 0.5));
  const s = Math.max(1e-3, k * size);
  return (
    <group position={[pos[0], size * 1.0, pos[1]]} scale={[s, s, s]} visible={k > 0.01}>
      <sprite scale={[4, 4, 1]}><spriteMaterial map={gl} transparent opacity={0.8} depthWrite={false} /></sprite>
      <mesh rotation={[0, 0, -t * 2.2]}><circleGeometry args={[1, 64]} /><meshBasicMaterial map={sp} transparent toneMapped={false} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <mesh><torusGeometry args={[1, 0.07, 12, 64]} /><meshBasicMaterial color="#c8ffd2" toneMapped={false} /></mesh>
      <pointLight intensity={6 * k} distance={6} color="#5dff7a" />
    </group>
  );
};

// ---------------------------------------------------------------- Germany's Planet Pusher
const ROCKET_BAND = (() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d")!;
  ["#111111", "#dd1e1e", "#ffcc00"].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 21, 256, 22); });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
})();
export const RocketPiece: React.FC<{ flame: number; t: number }> = ({ flame, t }) => (
  <group>
    <mesh position={[0, 1.4, 0]}><cylinderGeometry args={[0.36, 0.4, 2.4, 32]} /><meshStandardMaterial color="#eef0f2" metalness={0.2} roughness={0.4} /></mesh>
    <mesh position={[0, 1.4, 0]} scale={[1.02, 1, 1.02]}><cylinderGeometry args={[0.37, 0.4, 0.45, 32, 1, true]} /><meshStandardMaterial map={ROCKET_BAND} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 2.85, 0]}><cylinderGeometry args={[0.12, 0.36, 0.5, 32]} /><meshStandardMaterial color="#c9ced4" metalness={0.5} roughness={0.3} /></mesh>
    {/* the huge push-plate */}
    <mesh position={[0, 3.16, 0]}><cylinderGeometry args={[0.95, 0.95, 0.16, 48]} /><meshStandardMaterial color="#d8a92a" metalness={0.7} roughness={0.25} /></mesh>
    <mesh position={[0, 3.16, 0]} scale={[1.04, 1.25, 1.04]}><cylinderGeometry args={[0.95, 0.95, 0.16, 48]} /><meshBasicMaterial color="#111" side={THREE.BackSide} /></mesh>
    {[0, 1, 2, 3].map((i) => <mesh key={i} position={[Math.cos(i * 1.571) * 0.45, 0.45, Math.sin(i * 1.571) * 0.45]} rotation={[0, -i * 1.571, 0]}><boxGeometry args={[0.32, 0.7, 0.05]} /><meshStandardMaterial color="#dd1e1e" /></mesh>)}
    <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.24, 0.3, 0.25, 24]} /><meshStandardMaterial color="#333" metalness={0.6} /></mesh>
    {flame > 0 ? [0, 1].map((i) => { const s = flame * (1 + 0.15 * Math.sin(t * 40 + i * 2)); return (
      <mesh key={i} position={[0, -0.5 * s - 0.05, 0]} rotation={[Math.PI, 0, 0]} scale={[1, s, 1]}><coneGeometry args={[0.3 - i * 0.1, 1.2 - i * 0.4, 16]} />
        <meshBasicMaterial color={i ? "#fff2b0" : "#ff8a2a"} transparent opacity={0.9} toneMapped={false} /></mesh>); }) : null}
  </group>
);

export const Rocket: React.FC<{ t: number; pos: number[]; show: number; launchAt: number; earth: number[]; earthR: number; sea: number }> = ({ t, pos, show, launchAt, earth, earthR, sea }) => {
  const gl = useMemo(() => glowTex(), []);
  if (t < show) return null;
  const L = t - launchAt, BOUNCE = 3.2, SPLASH = 6.8;
  const pad = new THREE.Vector3(pos[0], 0, pos[1]);
  const E = new THREE.Vector3(...(earth as [number, number, number]));
  const T1 = E.clone().add(pad.clone().sub(E).normalize().multiplyScalar(earthR + 1.5));
  const SPL = new THREE.Vector3(2.6, sea, -11);
  let p = pad.clone(), dir = new THREE.Vector3(0, 1, 0), spin = 0, flame = 0, vis = true;
  if (L > 0 && L < BOUNCE) {
    const k = L / BOUNCE, e = k * k;
    p = pad.clone().lerp(T1, e); p.y += Math.sin(k * Math.PI) * 6 * (1 - k);
    const k2 = Math.min(1, k + 0.02), e2 = k2 * k2; const q = pad.clone().lerp(T1, e2); q.y += Math.sin(k2 * Math.PI) * 6 * (1 - k2);
    dir = q.sub(p).normalize(); if (L < 0.4) dir.set(0, 1, 0); flame = Math.min(1, L * 4);
  } else if (L >= BOUNCE && L < SPLASH) {
    const k = (L - BOUNCE) / (SPLASH - BOUNCE);
    p = T1.clone().lerp(SPL, k * k); p.y += Math.sin(k * Math.PI) * 4; spin = L * 7; dir.set(Math.sin(spin), Math.cos(spin), 0.3);
  } else if (L >= SPLASH) vis = false;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  const sc = L > 0 && L < SPLASH ? 1 + Math.min(1, L / BOUNCE) * 3.0 : 1;        // grows with distance so it stays readable
  const hitK = L >= BOUNCE ? Math.max(0, 1 - (L - BOUNCE) / 1.2) : 0;
  return (
    <group>
      {vis ? <group position={p} quaternion={q} scale={[sc, sc, sc]}><RocketPiece flame={flame} t={t} /></group> : null}
      {/* the green field around the mirror Earth lights up where the rocket bounces */}
      {hitK > 0 ? <group position={E}><mesh><sphereGeometry args={[earthR + 1.6, 48, 32]} /><meshBasicMaterial color="#5dff7a" transparent opacity={0.45 * hitK} toneMapped={false} depthWrite={false} fog={false} /></mesh>
        <sprite position={T1.clone().sub(E)} scale={[18 * hitK + 4, 18 * hitK + 4, 1]}><spriteMaterial map={gl} transparent opacity={hitK} depthWrite={false} fog={false} /></sprite></group> : null}
      <Splash t={L - SPLASH} at={SPL} />
    </group>
  );
};

export const Splash: React.FC<{ t: number; at: THREE.Vector3 | number[] }> = ({ t, at }) => {
  if (t < 0 || t > 3.0) return null;
  const P = Array.isArray(at) ? at : [at.x, at.y, at.z];
  const col = Math.sin(Math.min(1, t / 1.6) * Math.PI);
  return (
    <group position={P as any}>
      <mesh position={[0, col * 2.5, 0]} scale={[1 + t * 0.4, Math.max(0.01, col * 5), 1 + t * 0.4]}><cylinderGeometry args={[0.5, 1.1, 1, 24, 1, true]} />
        <meshBasicMaterial color="#e6f1ff" transparent opacity={0.85 * (1 - t / 3)} side={THREE.DoubleSide} toneMapped={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[t * 3.0, t * 3.0 + 0.35, 64]} /><meshBasicMaterial color="#f2f7ff" transparent opacity={0.8 * (1 - t / 3)} toneMapped={false} /></mesh>
      {Array.from({ length: 50 }).map((_, i) => {
        const a = R01(i, 7) * Math.PI * 2, v = 1.5 + R01(i, 8) * 3, up = 5 + R01(i, 9) * 6;
        const y = up * t - 4.9 * t * t; if (y < -0.2) return null;
        return <mesh key={i} position={[Math.cos(a) * v * t, y, Math.sin(a) * v * t]}><sphereGeometry args={[0.06 + R01(i, 10) * 0.08, 6, 4]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>;
      })}
    </group>
  );
};

// ---------------------------------------------------------------- spray falling on the group after the splash
export const Spray: React.FC<{ t: number }> = ({ t }) => {
  if (t < 0 || t > 1.8) return null;
  return (
    <group>
      {Array.from({ length: 120 }).map((_, i) => {
        const x = -5 + R01(i, 11) * 10, z = -1.5 + R01(i, 12) * 2.8, t0 = R01(i, 13) * 0.8, d = t - t0;
        if (d < 0) return null; const y = 3.5 - 9.8 * 0.5 * d * d * 1.4; if (y < 0) return null;
        return <mesh key={i} position={[x, y, z]} scale={[1, 3, 1]}><sphereGeometry args={[0.025, 5, 4]} /><meshBasicMaterial color="#cfe4ff" toneMapped={false} /></mesh>;
      })}
    </group>
  );
};

// ---------------------------------------------------------------- light motes (Canada turning into light)
export const Motes: React.FC<{ t: number; at: number[]; n?: number }> = ({ t, at, n = 90 }) => {
  if (t < 0 || t > 6) return null;
  return (
    <group position={at as any}>
      {Array.from({ length: n }).map((_, i) => {
        const a = R01(i, 21) * Math.PI * 2, b = (R01(i, 22) - 0.5) * 2, sp = 0.4 + R01(i, 23) * 1.4;
        const d = 1 - Math.exp(-t * 0.8);
        const x = Math.cos(a) * sp * d * 2.2, y = b * sp * d * 1.6 + t * 0.35, z = Math.sin(a) * sp * d * 0.8;
        const o = Math.max(0, 1 - t / 6) * (0.6 + 0.4 * Math.sin(t * 6 + i));
        return <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.03 + R01(i, 24) * 0.04, 6, 4]} /><meshBasicMaterial color={i % 5 ? "#ffffff" : "#ffd0d0"} transparent opacity={o} toneMapped={false} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};
