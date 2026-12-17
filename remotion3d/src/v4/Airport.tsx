// EP51 airport sets (night). Hall = departure hall with the flip board, big window onto the runway, dark corridor
// that glows green where the sleepy "zombies" shuffle out. Everything is built from simple geometry + painted canvas
// textures so it renders fast on the GPU. Units: metres; a countryball is ~1 m tall. Camera looks down -z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, tiles, label, rng } from "./tex";

const FLIGHTS = [
  ["PARIS", "AF 208"], ["TOKYO", "JL 61"], ["ROME", "AZ 609"], ["SYDNEY", "QF 12"], ["LONDON", "BA 178"],
  ["BERLIN", "LH 401"], ["TORONTO", "AC 857"], ["RIO", "LA 8064"], ["MEXICO CITY", "AM 25"],
];

function drawBoard(g: CanvasRenderingContext2D, W: number, H: number, flip: number, clock: string) {
  g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#11161f"; g.fillRect(0, 0, W, H * 0.13);
  g.font = `900 ${H * 0.075}px Inter, Arial, sans-serif`; g.textBaseline = "middle";
  g.fillStyle = "#ffd23a"; g.textAlign = "left"; g.fillText("DEPARTURES", W * 0.03, H * 0.068);
  g.textAlign = "right"; g.fillStyle = "#ffffff"; g.fillText(clock, W * 0.97, H * 0.068);
  const rows = FLIGHTS.length + 1, rh = (H * 0.85) / rows;
  for (let i = 0; i < rows; i++) {
    const y = H * 0.14 + i * rh;
    g.fillStyle = i % 2 ? "#0c1118" : "#0a0e14"; g.fillRect(0, y, W, rh - 4);
    const home = i === 0;
    const [dest, code] = home ? ["HOME", "FLIGHT 1"] : FLIGHTS[i - 1];
    // each row flips to CANCELLED one after another (flip goes 0 -> rows); HOME stays and blinks
    const f = Math.max(0, Math.min(1, flip - (i - 1) * 0.55));
    const status = home ? "LAST BOARDING 20:00" : f >= 1 ? "CANCELLED" : f > 0 ? "" : "ON TIME";
    const cy = y + rh / 2;
    // split-flap cells look
    g.fillStyle = "#151b25";
    for (let k = 0; k < 30; k++) g.fillRect(W * 0.02 + k * W * 0.032, cy - rh * 0.36, W * 0.029, rh * 0.72);
    g.fillStyle = "#000"; g.fillRect(0, cy - 1, W, 2);
    g.font = `800 ${rh * 0.5}px "Courier New", monospace`; g.textAlign = "left";
    g.fillStyle = home ? "#7dff9a" : "#e8eef7"; g.fillText(code, W * 0.03, cy);
    g.fillText(dest, W * 0.25, cy);
    if (f > 0 && f < 1) {                       // mid-flip: squashed half card
      g.save(); g.translate(W * 0.62, cy); g.scale(1, Math.abs(Math.cos(f * Math.PI)));
      g.fillStyle = "#2a3342"; g.fillRect(0, -rh * 0.36, W * 0.35, rh * 0.72); g.restore();
    } else {
      g.fillStyle = home ? "#7dff9a" : status === "CANCELLED" ? "#ff4040" : "#ffd23a";
      g.fillText(status, W * 0.62, cy);
    }
  }
}

const Board: React.FC<{ t: number; flipAt: number; clock: string; lite?: boolean }> = ({ t, flipAt, clock, lite }) => {
  const { tex, ctx } = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 2048; c.height = 1024;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return { tex, ctx: c.getContext("2d")! };
  }, []);
  const flip = Math.max(0, (t - flipAt) * 3.2);
  drawBoard(ctx, 2048, 1024, flip, clock); tex.needsUpdate = true;
  return (
    <group position={[-1.2, 3.6, -9.6]}>
      <mesh position={[0, 0, -0.2]}><boxGeometry args={[9.0, 4.7, 0.3]} /><meshStandardMaterial color="#1a1f27" metalness={0.6} roughness={0.35} /></mesh>
      <mesh><planeGeometry args={[8.6, 4.3]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      {lite ? null : <pointLight position={[0, -1, 2.5]} intensity={6} distance={9} color="#9fc3ff" />}
    </group>
  );
};

const Window: React.FC<{ t: number; lite?: boolean }> = ({ t, lite }) => {
  const sky = useMemo(() => canvasTex(2048, 768, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#050816"); gr.addColorStop(0.62, "#1b2347"); gr.addColorStop(0.66, "#2c2234"); gr.addColorStop(1, "#0b0c12");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 380; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * w, r() * h * 0.58, 1.5 + r() * 1.5, 1.5 + r() * 1.5); }
    g.fillStyle = "#f4f1d0"; g.beginPath(); g.arc(w * 0.82, h * 0.16, 34, 0, Math.PI * 2); g.fill();
    // runway lights
    for (let i = 0; i < 60; i++) { const x = (i / 60) * w; g.fillStyle = i % 2 ? "#ffcf6a" : "#6ab8ff"; g.beginPath(); g.arc(x, h * 0.74 + Math.sin(i) * 2, 3.5, 0, Math.PI * 2); g.fill(); }
    // parked plane silhouette
    g.fillStyle = "#0d1020"; const px = w * 0.28, py = h * 0.66;
    g.beginPath(); g.ellipse(px, py, 260, 34, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(px - 40, py); g.lineTo(px + 60, py + 140); g.lineTo(px + 110, py + 140); g.lineTo(px + 60, py); g.fill();
    g.beginPath(); g.moveTo(px - 230, py - 10); g.lineTo(px - 270, py - 120); g.lineTo(px - 220, py - 120); g.lineTo(px - 170, py - 10); g.fill();
    g.fillStyle = "#ffe9a8"; for (let k = 0; k < 18; k++) g.fillRect(px - 150 + k * 18, py - 8, 7, 7);
    g.fillStyle = "#ff3b3b"; g.beginPath(); g.arc(px - 250, py - 118, 5, 0, Math.PI * 2); g.fill();
  }), []);
  const mullion = <meshStandardMaterial color="#20252e" metalness={0.7} roughness={0.3} />;
  return (
    <group position={[7.5, 3.4, -10.2]}>
      <mesh><planeGeometry args={[16, 6.8]} /><meshBasicMaterial map={sky} toneMapped={false} /></mesh>
      {[-8, -4, 0, 4, 8].map((x) => <mesh key={x} position={[x, 0, 0.05]}><boxGeometry args={[0.18, 6.8, 0.2]} />{mullion}</mesh>)}
      {[-3.4, 0.6, 3.4].map((y) => <mesh key={y} position={[0, y, 0.05]}><boxGeometry args={[16, 0.14, 0.2]} />{mullion}</mesh>)}
      {/* blinking beacon of the plane outside */}
      {lite ? null : <pointLight position={[-4, -1.5, 1]} intensity={Math.sin(t * 4) > 0.6 ? 2.5 : 0} distance={4} color="#ff4040" />}
    </group>
  );
};

const Seats: React.FC<{ x: number; z: number; n: number; rot?: number }> = ({ x, z, n, rot = 0 }) => (
  <group position={[x, 0, z]} rotation={[0, rot, 0]}>
    <mesh position={[0, 0.42, 0]}><boxGeometry args={[n * 0.62, 0.06, 0.55]} /><meshStandardMaterial color="#2b3a55" roughness={0.5} /></mesh>
    {Array.from({ length: n }).map((_, i) => (
      <group key={i} position={[(i - (n - 1) / 2) * 0.62, 0, 0]}>
        <mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[0.54, 0.1, 0.5]} /><meshStandardMaterial color="#3f6fb5" roughness={0.45} /></mesh>
        <mesh position={[0, 0.82, -0.24]} rotation={[-0.12, 0, 0]} castShadow><boxGeometry args={[0.54, 0.62, 0.08]} /><meshStandardMaterial color="#3f6fb5" roughness={0.45} /></mesh>
      </group>
    ))}
    {[-1, 1].map((s) => <mesh key={s} position={[s * n * 0.28, 0.2, 0]}><boxGeometry args={[0.06, 0.4, 0.4]} /><meshStandardMaterial color="#888e99" metalness={0.8} roughness={0.25} /></mesh>)}
  </group>
);

export const AirportHall: React.FC<{ t: number; flipAt?: number; clock?: string; lite?: boolean }> = ({ t, flipAt = 0.6, clock = "19:30", lite }) => {
  const floorTex = useMemo(() => tiles("#c9ccd2", "#9aa0aa", 4, 5), []);
  floorTex.repeat.set(14, 9);
  const wallTex = useMemo(() => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#39424f"; g.fillRect(0, 0, w, h); g.fillStyle = "#323a46";
    for (let i = 0; i < 8; i++) g.fillRect(0, i * h / 8, w, 3);
  }, [10, 2]), []);
  const sign = useMemo(() => label("GATES  B  →", { bg: "#1b3d66", fg: "#ffd23a", w: 1024, h: 200 }), []);
  const sign2 = useMemo(() => label("✈  ALL GATES", { bg: "#1b3d66", fg: "#ffffff", w: 1024, h: 200 }), []);
  // the corridor on the left breathes a sickly green light (the "zombies" come from there)
  const glow = 1.6 + Math.sin(t * 1.7) * 0.4;
  return (
    <group>
      <color attach="background" args={["#05070c"]} />
      <fog attach="fog" args={["#0a0f1a", 14, 40]} />
      <hemisphereLight args={["#7e95c8", "#2a2630", lite ? 1.1 : 0.55]} />
      {lite ? <directionalLight position={[-3, 8, 4]} intensity={0.9} color="#ffe6c2" /> : null}
      <ambientLight intensity={0.18} />
      <directionalLight position={[4, 9, 6]} intensity={1.6} color="#ffe3bf" castShadow={!lite}
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-12} shadow-camera-right={12}
        shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
      {/* floor: glossy terminal tiles */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 34]} /><meshStandardMaterial map={floorTex} roughness={0.22} metalness={0.15} />
      </mesh>
      {/* back wall + ceiling */}
      <mesh position={[0, 4, -10.4]}><planeGeometry args={[60, 8]} /><meshStandardMaterial map={wallTex} roughness={0.8} /></mesh>
      <mesh position={[0, 7.6, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[60, 34]} /><meshStandardMaterial color="#1a1e26" roughness={0.9} /></mesh>
      {[-12, -6, 0, 6, 12].map((x) => (
        <group key={x}>
          <mesh position={[x, 7.5, -2]}><boxGeometry args={[0.35, 0.08, 18]} /><meshBasicMaterial color="#fff3dc" toneMapped={false} /></mesh>
          {lite ? null : <pointLight position={[x, 6.6, -3]} intensity={9} distance={11} color="#ffe6c2" />}
        </group>
      ))}
      {/* pillars */}
      {[-9, 3.2, 15].map((x) => <mesh key={x} position={[x, 3.8, -7.5]} castShadow><cylinderGeometry args={[0.45, 0.45, 7.6, 24]} /><meshStandardMaterial color="#d8dbe2" roughness={0.35} metalness={0.2} /></mesh>)}
      <Board t={t} flipAt={flipAt} clock={clock} lite={lite} />
      <Window t={t} lite={lite} />
      {/* dark corridor opening on the left with green light */}
      <group position={[-12.5, 0, -6]}>
        <mesh position={[0, 3.0, -0.2]}><planeGeometry args={[5.5, 6]} /><meshBasicMaterial color="#020403" /></mesh>
        <mesh position={[0, 6.2, 0]}><boxGeometry args={[6.2, 0.5, 0.6]} /><meshStandardMaterial color="#2a313c" /></mesh>
        <mesh position={[0, 6.2, 0.31]}><planeGeometry args={[4.2, 0.42]} /><meshBasicMaterial map={sign2} toneMapped={false} /></mesh>
        <pointLight position={[0, 1.5, 0.8]} intensity={glow * 6} distance={12} color="#7dff7a" />
      </group>
      <mesh position={[4, 5.9, -4]}><planeGeometry args={[3.2, 0.62]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      <Seats x={6.5} z={-4.5} n={7} />
      <Seats x={6.5} z={-2.6} n={7} rot={Math.PI} />
      <Seats x={-6} z={-5} n={5} />
      {/* luggage trolley + abandoned suitcases (props for the story) */}
      <group position={[10.5, 0, -1.5]}>
        <mesh position={[0, 0.35, 0]} castShadow><boxGeometry args={[0.6, 0.7, 0.3]} /><meshStandardMaterial color="#c0392b" roughness={0.5} /></mesh>
        <mesh position={[0.7, 0.28, 0.1]} castShadow><boxGeometry args={[0.5, 0.56, 0.28]} /><meshStandardMaterial color="#2c7a7b" roughness={0.5} /></mesh>
      </group>
    </group>
  );
};

// a sleepy "zombie" passenger is just a normal Ball with zombie=1 (pale green, droopy lids) - see Ball.tsx
