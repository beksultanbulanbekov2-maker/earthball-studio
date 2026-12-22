// EP52 "Evil USA" (mirror universe) accessories, drawn inside the ball's unit-sphere group (front = +z):
// strapped-on steel mask with glowing green eyes, green cape with folds + silver trim, layered pauldrons,
// two star clasps with a hanging chain. Our own design (design/evil_usa_v5.jpg): no hood, no crown, no horns.
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, rng } from "./tex";

// EP52 mask damage, set every frame by EBVideo from the current scene: scene time + crackAt / breakAt (scene seconds)
export const EVFX = { ts: 0, crackAt: 999, breakAt: 999 };

const PH0 = Math.PI / 2 - 0.78, PHL = 1.56, TH0 = 0.5, THL = 1.62;   // mask patch on the sphere (phi around y, theta from top)

function maskTex(eyes = false) {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2;
    // oval plate (alpha outside = cut out)
    const oval = new Path2D(); oval.ellipse(cx, h * 0.5, w * 0.47, h * 0.48, 0, 0, Math.PI * 2);
    g.save(); g.clip(oval);
    const gr = g.createLinearGradient(0, 0, w * 0.3, h); gr.addColorStop(0, "#f1f4f7"); gr.addColorStop(0.35, "#b9c0c9");
    gr.addColorStop(0.55, "#7c8591"); gr.addColorStop(0.6, "#5c646f"); gr.addColorStop(0.85, "#8d96a1"); gr.addColorStop(1, "#3a3f47");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(52); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.05})`; g.fillRect(r() * w, r() * h, r() * 120, 1); }
    // forehead plate line + ornament
    g.strokeStyle = "#353b44"; g.lineWidth = 7; g.beginPath(); g.moveTo(0, h * 0.36); g.quadraticCurveTo(cx, h * 0.24, w, h * 0.36); g.stroke();
    g.lineWidth = 5; g.strokeStyle = "#4a515b";
    g.beginPath(); g.moveTo(cx, h * 0.07); g.lineTo(cx, h * 0.2); g.stroke();
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(cx, h * 0.13); g.bezierCurveTo(cx + s * 60, h * 0.08, cx + s * 120, h * 0.12, cx + s * 140, h * 0.2); g.stroke();
      g.beginPath(); g.moveTo(cx + s * 180, h * 0.2); g.bezierCurveTo(cx + s * 230, h * 0.13, cx + s * 290, h * 0.16, cx + s * 310, h * 0.25); g.stroke();
    }
    g.fillStyle = "#2fbf4f"; g.beginPath(); g.arc(cx, h * 0.225, 16, 0, 7); g.fill();
    // cheek plates (darker sides) + panel lines
    for (const s of [-1, 1]) {
      g.fillStyle = `rgba(0,0,0,${s < 0 ? 0.18 : 0.3})`;
      g.beginPath(); g.moveTo(cx + s * w * 0.5, h * 0.47); g.bezierCurveTo(cx + s * 230, h * 0.5, cx + s * 160, h * 0.58, cx + s * 130, h * 0.72);
      g.lineTo(cx + s * 70, h); g.lineTo(cx + s * w * 0.5, h); g.closePath(); g.fill();
      g.strokeStyle = "#2b3038"; g.lineWidth = 6;
      g.beginPath(); g.moveTo(cx + s * w * 0.5, h * 0.47); g.bezierCurveTo(cx + s * 230, h * 0.5, cx + s * 160, h * 0.58, cx + s * 130, h * 0.72); g.lineTo(cx + s * 70, h); g.stroke();
      // vents
      g.fillStyle = "#0b0d10"; g.strokeStyle = "#c9d0d7"; g.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const vx = cx + s * (300 - k * 10) - (s > 0 ? 0 : 80), vy = h * (0.64 + k * 0.045); g.beginPath(); g.roundRect(vx, vy, 80 - k * 8, 16, 8); g.fill(); g.stroke(); }
    }
    // nose ridge
    g.fillStyle = "rgba(255,255,255,0.28)"; g.beginPath(); g.moveTo(cx, h * 0.42); g.lineTo(cx - 30, h * 0.64); g.lineTo(cx, h * 0.67); g.fill();
    g.fillStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.moveTo(cx, h * 0.42); g.lineTo(cx + 30, h * 0.64); g.lineTo(cx, h * 0.67); g.fill();
    // brow ridge (V) + eye sockets
    g.fillStyle = "#4f5661"; g.strokeStyle = "#111"; g.lineWidth = 8;
    g.beginPath(); g.moveTo(cx - 400, h * 0.36); g.lineTo(cx - 40, h * 0.42); g.lineTo(cx, h * 0.46); g.lineTo(cx + 40, h * 0.42); g.lineTo(cx + 400, h * 0.36);
    g.lineTo(cx + 395, h * 0.395); g.lineTo(cx + 45, h * 0.455); g.lineTo(cx, h * 0.495); g.lineTo(cx - 45, h * 0.455); g.lineTo(cx - 395, h * 0.395); g.closePath(); g.fill(); g.stroke();
    for (const s of [-1, 1]) {
      g.fillStyle = "#050706"; g.beginPath(); g.moveTo(cx + s * 360, h * 0.42); g.lineTo(cx + s * 70, h * 0.47); g.lineTo(cx + s * 95, h * 0.55); g.lineTo(cx + s * 345, h * 0.5); g.closePath(); g.fill();
    }
    // mouth slit + chin line
    g.strokeStyle = "#0b0d10"; g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); g.moveTo(cx - 150, h * 0.8); g.quadraticCurveTo(cx, h * 0.78, cx + 150, h * 0.8); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.45)"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 140, h * 0.815); g.quadraticCurveTo(cx, h * 0.795, cx + 140, h * 0.815); g.stroke();
    g.strokeStyle = "#2b3038"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 190, h * 0.88); g.quadraticCurveTo(cx, h * 0.85, cx + 190, h * 0.88); g.stroke();
    // scratches + specular streak
    g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 3;
    for (const [a, b, c, d] of [[230, 160, 300, 200], [250, 180, 290, 205], [760, 560, 840, 500], [430, 930, 500, 905]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    const sp = g.createRadialGradient(cx - 200, h * 0.2, 10, cx - 200, h * 0.2, 220); sp.addColorStop(0, "rgba(255,255,255,0.45)"); sp.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = sp; g.fillRect(0, 0, w, h);
    // rivets
    for (const [x, y] of [[90, 430], [934, 430], [120, 640], [904, 640], [300, 900], [724, 900], [512, 40]]) {
      g.fillStyle = "#6b737e"; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.strokeStyle = "#111"; g.lineWidth = 4; g.stroke();
      g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.arc(x - 5, y - 5, 6, 0, 7); g.fill();
    }
    if (eyes) {                                            // hologram (unlit): paint the glowing slits into the plate
      g.restore(); g.save(); g.clip(oval);
      for (const s of [-1, 1]) {
        g.shadowColor = "#5dff7a"; g.shadowBlur = 40; g.fillStyle = "#7dff95";
        g.beginPath(); g.moveTo(cx + s * 330, h * 0.435); g.lineTo(cx + s * 95, h * 0.475); g.lineTo(cx + s * 110, h * 0.525); g.lineTo(cx + s * 320, h * 0.485); g.closePath(); g.fill();
      }
      g.shadowBlur = 0;
    }
    g.restore();
    // bevel rim
    g.strokeStyle = "#0b0b0b"; g.lineWidth = 26; g.stroke(oval);
    const inner = new Path2D(); inner.ellipse(cx, h * 0.5, w * 0.445, h * 0.455, 0, 0, Math.PI * 2);
    g.strokeStyle = "rgba(235,240,245,0.7)"; g.lineWidth = 6; g.stroke(inner);
  });
}

function eyeTex() {   // emissive map: only the eye slits
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h); const cx = w / 2;
    for (const s of [-1, 1]) {
      g.fillStyle = "#6dff8a";
      g.beginPath(); g.moveTo(cx + s * 330, h * 0.435); g.lineTo(cx + s * 95, h * 0.475); g.lineTo(cx + s * 110, h * 0.525); g.lineTo(cx + s * 320, h * 0.485); g.closePath(); g.fill();
      g.fillStyle = "#e8ffee"; g.fillRect(cx + s * 270 - (s > 0 ? 120 : 0), h * 0.47, 120, 8);
    }
  });
}

function capeTex() {
  return canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3fbf5a"); gr.addColorStop(0.6, "#24803a"); gr.addColorStop(1, "#12451f");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {                         // vertical folds: dark valley + light crest
      const x = (i + 0.5) * w / 14;
      const v = g.createLinearGradient(x - 36, 0, x + 36, 0);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(0.45, "rgba(0,0,0,0.42)"); v.addColorStop(0.55, "rgba(120,220,140,0.22)"); v.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = v; g.fillRect(x - 36, h * 0.08, 72, h);
    }
    const r = rng(53); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * w, r() * h, 1, 3); }
    g.fillStyle = "#aeb6bf"; g.fillRect(0, h - 26, w, 18);              // silver hem trim
    g.strokeStyle = "#e2e8ee"; g.setLineDash([12, 10]); g.lineWidth = 3; g.beginPath(); g.moveTo(0, h - 40); g.lineTo(w, h - 40); g.stroke();
  }, [1, 1]);
}

const CACHE: any = {};
function mats(holo: boolean) {
  const k = holo ? "h" : "n";
  if (CACHE[k]) return CACHE[k];
  let r: any;
  if (holo) {
    const B = (o: any) => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false, ...o });
    r = {
      mask: B({ map: maskTex(true), alphaTest: 0.5, color: "#e4fff0", polygonOffset: true, polygonOffsetFactor: -6, depthWrite: true, opacity: 1 }),
      steel: B({ color: "#c9d6cf", opacity: 1, depthWrite: true }), steelD: B({ color: "#8fa39a", opacity: 1, depthWrite: true }),
      cape: B({ map: capeTex(), color: "#bfffd0", side: THREE.DoubleSide }),
      lining: B({ color: "#0d3a1c", side: THREE.BackSide }),
      leather: B({ color: "#8a6a48" }), gem: B({ color: "#7dff95" }),
      ink: new THREE.MeshBasicMaterial({ color: "#06140a", side: THREE.BackSide, transparent: true, opacity: 0.9 }),
    };
  } else {
    r = {
      mask: new THREE.MeshStandardMaterial({ map: maskTex(), emissiveMap: eyeTex(), emissive: new THREE.Color("#7dff95"), emissiveIntensity: 2.2,
        metalness: 0.35, roughness: 0.38, transparent: true, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -6 }),
      steel: new THREE.MeshStandardMaterial({ color: "#c3cad3", metalness: 0.45, roughness: 0.32 }),
      steelD: new THREE.MeshStandardMaterial({ color: "#7d8590", metalness: 0.45, roughness: 0.36 }),
      cape: new THREE.MeshStandardMaterial({ map: capeTex(), roughness: 0.85, side: THREE.DoubleSide }),
      lining: new THREE.MeshStandardMaterial({ map: capeTex(), color: "#9fe0ad", emissive: new THREE.Color("#0d3a18"), roughness: 0.8, side: THREE.BackSide }),   // inside of the cape is green too (seen from the front)
      leather: new THREE.MeshStandardMaterial({ color: "#5a3a20", roughness: 0.7 }),
      gem: new THREE.MeshBasicMaterial({ color: "#5dff7a", toneMapped: false }),
      ink: new THREE.MeshBasicMaterial({ color: "#0b0b0b", side: THREE.BackSide }),
    };
  }
  CACHE[k] = r; return r;
}

const MASK_GEO = new THREE.SphereGeometry(1.018, 64, 48, PH0, PHL, TH0, THL);
// wider + taller so the green cape reads from the front (owner 2026-12-22: green cape + green hood)
const CAPE_GEO = new THREE.CylinderGeometry(0.86, 1.55, 1.75, 64, 6, true, Math.PI * 0.4, Math.PI * 1.2);
// green cloth hood (owner 2026-12-22: hood like the reference villain): shell around back/top/sides with a face opening,
// plus a front brim over the forehead so the mask sits in a shadowed hood
const HOOD_R = 1.17, HOOD_A = 0.74;
const HOOD_GEO = new THREE.SphereGeometry(HOOD_R, 64, 40, Math.PI / 2 + HOOD_A, Math.PI * 2 - 2 * HOOD_A, 0, 2.15);
const BRIM_GEO = new THREE.SphereGeometry(HOOD_R, 48, 16, Math.PI / 2 - HOOD_A, 2 * HOOD_A, 0, 0.72);
const HOOD_IN: any = {};
function hoodIn(holo: boolean) {
  const k = holo ? "h" : "s";
  if (!HOOD_IN[k]) HOOD_IN[k] = holo ? new THREE.MeshBasicMaterial({ color: "#0d3a1c", side: THREE.BackSide, transparent: true, opacity: 0.85 })
    : new THREE.MeshStandardMaterial({ color: "#16502a", roughness: 0.95, side: THREE.BackSide });
  return HOOD_IN[k];
}
const PAUL_GEO = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);


function crackTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = "#050505"; g.lineCap = "round"; g.lineJoin = "round"; const r = rng(77);
    const main = [[512, 60], [540, 220], [488, 360], [530, 470], [500, 640], [545, 780], [512, 960]];
    g.lineWidth = 14; g.beginPath(); main.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.lineWidth = 6;
    for (const [x, y] of main.slice(1, -1)) for (let k = 0; k < 2; k++) {
      g.beginPath(); g.moveTo(x, y); let px = x, py = y; const dx = (r() < 0.5 ? -1 : 1) * (40 + r() * 60);
      for (let j = 0; j < 3; j++) { px += dx * (0.6 + r() * 0.5); py += (r() - 0.4) * 60; g.lineTo(px, py); } g.stroke();
    }
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3; g.beginPath(); main.forEach(([x, y], i) => (i ? g.lineTo(x + 8, y) : g.moveTo(x + 8, y))); g.stroke();
  });
}
const CRACK_MAT = (() => ({ m: null as any }))();
function crackMat() { if (!CRACK_MAT.m) CRACK_MAT.m = new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8 }); return CRACK_MAT.m; }

// one half of the mask (side -1 = left as seen from the front), used when it breaks and on the throne-room floor
const HALF_GEO = { [-1]: new THREE.SphereGeometry(1.018, 32, 48, PH0, PHL / 2, TH0, THL), [1]: new THREE.SphereGeometry(1.018, 32, 48, PH0 + PHL / 2, PHL / 2, TH0, THL) } as any;
// uv of a phi-half covers 0..1 of its own slice; remap so each half shows its half of the mask picture
for (const s of [-1, 1]) { const uv = HALF_GEO[s].attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 * uv.getX(i) + (s > 0 ? 0.5 : 0)); uv.needsUpdate = true; }
const HALF_MATS: any = {};
export const MaskHalf: React.FC<{ side: number; eye?: number; opacity?: number }> = ({ side, eye = 0, opacity = 1 }) => {
  const k = side > 0 ? "r" : "l";
  if (!HALF_MATS[k]) HALF_MATS[k] = new THREE.MeshStandardMaterial({ map: maskTex(), emissiveMap: eyeTex(), emissive: new THREE.Color("#7dff95"), metalness: 0.35, roughness: 0.38,
    transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  const m = HALF_MATS[k]; m.emissiveIntensity = 2.6 * eye; m.opacity = opacity;
  // centre the half on its own origin (the mask patch sits on the sphere front at z ~ 1)
  return <group position={[0, 0, -0.85]}><mesh geometry={HALF_GEO[side]} material={m} /></group>;
};

export const EvilGear: React.FC<{ t: number; talk: number; holo?: boolean }> = ({ t, talk, holo = false }) => {
  const m = mats(holo);
  if (!holo) m.mask.emissiveIntensity = (1.8 + 1.6 * Math.min(1, talk) + 0.25 * Math.sin(t * 3.1)) * (EVFX.ts >= EVFX.crackAt ? 0.6 + 0.4 * (Math.sin(t * 40) > 0 ? 1 : 0) : 1);
  if (!holo && crackMat()) crackMat().opacity = Math.min(1, Math.max(0, (EVFX.ts - EVFX.crackAt) / 0.5));
  else { const fl = 0.84 + 0.06 * Math.sin(t * 23) + 0.05 * Math.sin(t * 7.7); for (const key of ["cape", "leather"]) m[key].opacity = fl; }
  const sway = 0.035 * Math.sin(t * 1.3), flare = 1 + 0.02 * Math.sin(t * 1.7 + 1);
  return (
    <group>
      {/* cape (behind), with dark lining and ink outline */}
      <group position={[0, -0.28, -0.18]} rotation={[sway - 0.1, 0, 0]} scale={[flare, 1, flare]}>
        <mesh geometry={CAPE_GEO} material={m.cape} />
        <mesh geometry={CAPE_GEO} material={m.lining} scale={[0.985, 1, 0.985]} />
        <mesh geometry={CAPE_GEO} material={m.ink} scale={[1.03, 1.01, 1.03]} />
      </group>
      {/* hood: outer green cloth, dark inside, ink outline; slightly peaked */}
      <group position={[0, 0.1, -0.06]} scale={[1, 1.12, 1]}>
        <mesh geometry={HOOD_GEO} material={m.cape} />
        <mesh geometry={HOOD_GEO} material={hoodIn(holo)} scale={0.985} />
        <mesh geometry={HOOD_GEO} material={m.ink} scale={1.03} />
        <mesh geometry={BRIM_GEO} material={m.cape} />
        <mesh geometry={BRIM_GEO} material={hoodIn(holo)} scale={0.985} />
        <mesh geometry={BRIM_GEO} material={m.ink} scale={1.03} />
      </group>
      {/* pauldrons: two layered steel shells per shoulder */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.8, 0.32, -0.1]} rotation={[0, 0, -s * 0.85]}>
          <mesh geometry={PAUL_GEO} material={m.steel} scale={[0.46, 0.26, 0.5]} />
          <mesh geometry={PAUL_GEO} material={m.steelD} position={[s * 0.05, -0.14, 0]} scale={[0.5, 0.22, 0.54]} />
          <mesh geometry={PAUL_GEO} material={m.ink} scale={[0.49, 0.29, 0.53]} />
          {[-0.25, 0, 0.25].map((z) => <mesh key={z} position={[s * 0.02, 0.24, z]}><sphereGeometry args={[0.035, 10, 8]} /><primitive object={m.steelD} attach="material" /></mesh>)}
        </group>))}
      {/* strap around the head */}
      {/* (only around the back: the front of a full ring poked through the mask as a brown line, EP52 QA) */}
      <group position={[0, 0.2, 0]} rotation={[Math.PI / 2 + 0.12, 0, 0]}><group rotation={[0, 0, Math.PI / 2 + 0.95]}>
        <mesh material={m.leather}><torusGeometry args={[0.985, 0.05, 10, 64, Math.PI * 2 - 1.9]} /></mesh></group></group>
      {/* the mask (+ a crack that grows after crackAt) */}
      <mesh geometry={MASK_GEO} material={m.mask} />
      {!holo && EVFX.ts >= EVFX.crackAt ? <mesh geometry={MASK_GEO} material={crackMat()} scale={1.003} /> : null}
      {/* clasps + chain */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.46, -0.62, 0.78]} rotation={[Math.PI / 2 - 0.65, 0, 0]}>
          <mesh material={m.steel}><cylinderGeometry args={[0.085, 0.085, 0.04, 28]} /></mesh>
          <mesh material={m.gem} position={[0, 0.035, 0]}><cylinderGeometry args={[0.045, 0.045, 0.015, 5]} /></mesh>
        </group>))}
      <mesh position={[0, -0.64, 0.8]} rotation={[0.6, 0, Math.PI]} material={m.steel}><torusGeometry args={[0.46, 0.012, 8, 40, Math.PI]} /></mesh>
    </group>
  );
};
