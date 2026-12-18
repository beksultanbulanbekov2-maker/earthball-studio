// EP51 sets after the hall: security, moving walkway, food court, baggage hall (+ coffee cart), gate, cabin.
// Same building language as the hall (night, glossy tiles, warm ceiling strips, painted canvas signs).
// Layout convention: the action happens around x in [-6, 6], z in [-3, 1]; camera stays at z > 1.
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, tiles, label, rng } from "./tex";

// painted terminal wall: column panels, a band of tall night windows (sky, runway lights, a parked plane), posters.
// Self-lit (emissive) so it reads in every render mode; seeded so each set looks a little different.
function wallTexture(seed: number, wall: string, plane: boolean) {
  const r = rng(seed);
  return canvasTex(2048, 778, (g, w, h) => {
    g.fillStyle = wall; g.fillRect(0, 0, w, h);
    const bays = 4, bw = w / bays;
    for (let b = 0; b < bays; b++) {
      const x0 = b * bw;
      // column between bays
      const cg = g.createLinearGradient(x0, 0, x0 + 60, 0); cg.addColorStop(0, "#6b7384"); cg.addColorStop(1, "#3a404c");
      g.fillStyle = cg; g.fillRect(x0, 0, 60, h);
      // window
      const wx = x0 + 90, ww = bw - 120, wy = h * 0.16, wh = h * 0.62;
      const sky = g.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, "#0b1736"); sky.addColorStop(0.7, "#23345e"); sky.addColorStop(1, "#3a2c3e");
      g.fillStyle = sky; g.fillRect(wx, wy, ww, wh);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(wx + r() * ww, wy + r() * wh * 0.5, 2, 2); }
      // apron + runway lights
      g.fillStyle = "#141820"; g.fillRect(wx, wy + wh * 0.78, ww, wh * 0.22);
      for (let i = 0; i < 18; i++) { g.fillStyle = i % 3 ? "#ffcf6a" : "#6ad1ff"; g.beginPath(); g.arc(wx + (i + 0.5) * ww / 18, wy + wh * (0.84 + (i % 2) * 0.04), 3.5, 0, 7); g.fill(); }
      if (plane && b % 2 === 0) {          // parked airliner side view: long fuselage, tail fin, wing, engine, lit windows
        const L = ww * 0.82, px = wx + ww * 0.09, py = wy + wh * 0.72, fh = wh * 0.085;
        g.fillStyle = "#dfe4ec";
        g.beginPath(); g.moveTo(px + L * 0.06, py - fh / 2); g.lineTo(px + L * 0.9, py - fh / 2);
        g.quadraticCurveTo(px + L, py - fh / 2, px + L, py); g.quadraticCurveTo(px + L, py + fh / 2, px + L * 0.9, py + fh / 2);
        g.lineTo(px + L * 0.08, py + fh / 2); g.lineTo(px, py - fh * 0.1); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(px + L * 0.03, py - fh / 2); g.lineTo(px - L * 0.01, py - fh * 2.4); g.lineTo(px + L * 0.07, py - fh * 2.4);
        g.lineTo(px + L * 0.16, py - fh / 2); g.closePath(); g.fillStyle = "#c0392b"; g.fill();
        g.fillStyle = "#aeb6c4"; g.beginPath(); g.moveTo(px + L * 0.42, py + fh * 0.2); g.lineTo(px + L * 0.34, py + fh * 1.3);
        g.lineTo(px + L * 0.4, py + fh * 1.3); g.lineTo(px + L * 0.58, py + fh * 0.3); g.closePath(); g.fill();
        g.fillStyle = "#8d96a6"; g.fillRect(px + L * 0.44, py + fh * 0.55, L * 0.09, fh * 0.55);
        g.fillStyle = "#ffd98a"; for (let i = 0; i < 26; i++) g.fillRect(px + L * 0.2 + i * L * 0.026, py - fh * 0.22, fh * 0.16, fh * 0.2);
        g.fillStyle = "#1d3f73"; g.fillRect(px + L * 0.12, py + fh * 0.1, L * 0.8, fh * 0.12);
      }
      // mullions
      g.fillStyle = "#2a303b"; for (let i = 1; i < 4; i++) g.fillRect(wx + i * ww / 4 - 4, wy, 8, wh);
      g.fillRect(wx, wy + wh * 0.5, ww, 6);
      g.strokeStyle = "#8a93a6"; g.lineWidth = 8; g.strokeRect(wx, wy, ww, wh);
      // lower panel with a small lit poster
      if (r() > 0.4) {
        const cols = ["#ff7a59", "#43c6ac", "#ffd23a", "#7a9cff"]; const c = cols[Math.floor(r() * 4)];
        g.fillStyle = "#11151c"; g.fillRect(wx + ww * 0.38, wy + wh + 18, ww * 0.24, h * 0.14);
        g.fillStyle = c; g.fillRect(wx + ww * 0.38 + 8, wy + wh + 26, ww * 0.24 - 16, h * 0.14 - 16);
      }
    }
    // skirting strip
    g.fillStyle = "#1b1f27"; g.fillRect(0, h * 0.93, w, h * 0.07);
  }, [3, 1]);
}

const Shell: React.FC<{ lite?: boolean; floor?: [string, string]; wall?: string; fog?: string; amb?: number; lights?: number[]; seed?: number; plane?: boolean; width?: number }> = (
  { lite, floor = ["#c9ccd2", "#9aa0aa"], wall = "#39424f", fog = "#0a0f1a", amb = 0.55, lights = [-12, -6, 0, 6, 12], seed = 1, plane = true, width = 60 }) => {
  const floorTex = useMemo(() => { const t = tiles(floor[0], floor[1], 4, 7); t.repeat.set(14, 9); return t; }, [floor[0]]);
  const wallTex = useMemo(() => { const t = wallTexture(seed, wall, plane); t.repeat.set(width / 20, 1); return t; }, [seed, wall, plane, width]);
  return (
    <group>
      <color attach="background" args={["#05070c"]} />
      <fog attach="fog" args={[fog, 14, 40]} />
      <hemisphereLight args={["#7e95c8", "#2a2630", lite ? amb * 2 : amb]} />
      <ambientLight intensity={0.18} />
      {lite ? <directionalLight position={[-3, 8, 4]} intensity={0.9} color="#ffe6c2" /> : null}
      <directionalLight position={[4, 9, 6]} intensity={1.6} color="#ffe3bf" castShadow={!lite}
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-12} shadow-camera-right={12}
        shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[width, 34]} /><meshStandardMaterial map={floorTex} roughness={0.22} metalness={0.15} /></mesh>
      <mesh position={[0, 3.8, -10.4]}><planeGeometry args={[width, 7.6]} />
        <meshStandardMaterial map={wallTex} emissiveMap={wallTex} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.8} /></mesh>
      {[-1, 1].map((sd) => (   /* end walls: no black void when a wide shot looks down the hall */
        <mesh key={sd} position={[sd * width / 2, 3.8, 6.6]} rotation={[0, -sd * Math.PI / 2, 0]}><planeGeometry args={[34, 7.6]} />
          <meshStandardMaterial map={wallTex} emissiveMap={wallTex} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.8} /></mesh>))}
      <mesh position={[0, 7.6, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[width, 34]} /><meshStandardMaterial color="#1a1e26" roughness={0.9} /></mesh>
      {lights.map((x) => (
        <group key={x}>
          <mesh position={[x, 7.5, -2]}><boxGeometry args={[0.35, 0.08, 18]} /><meshBasicMaterial color="#fff3dc" toneMapped={false} /></mesh>
          {lite ? null : <pointLight position={[x, 6.6, -3]} intensity={9} distance={11} color="#ffe6c2" />}
        </group>
      ))}
    </group>
  );
};

const Sign: React.FC<{ text: string; pos: [number, number, number]; w?: number; bg?: string; fg?: string }> = ({ text, pos, w = 3.4, bg = "#1b3d66", fg = "#ffd23a" }) => {
  const t = useMemo(() => label(text, { bg, fg, w: 1024, h: 200 }), [text, bg, fg]);
  return <mesh position={pos}><planeGeometry args={[w, w * 200 / 1024]} /><meshBasicMaterial map={t} toneMapped={false} /></mesh>;
};

const Stanchions: React.FC<{ rows: number; x0: number; x1: number; z0: number; dz: number }> = ({ rows, x0, x1, z0, dz }) => {
  const posts: React.ReactNode[] = [];
  for (let r = 0; r <= rows; r++) {
    const z = z0 - r * dz;
    for (const x of [x0, (x0 + x1) / 2, x1]) posts.push(
      <group key={`${r}-${x}`} position={[x, 0, z]}>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.04, 0.04, 1.0, 12]} /><meshStandardMaterial color="#c8ccd4" metalness={0.9} roughness={0.2} /></mesh>
        <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.18, 0.2, 0.04, 20]} /><meshStandardMaterial color="#555b66" metalness={0.8} roughness={0.3} /></mesh>
      </group>);
    const span = (r % 2 ? [x0 + 1.4, x1] : [x0, x1 - 1.4]);
    posts.push(<mesh key={`b${r}`} position={[(span[0] + span[1]) / 2, 0.92, z]}><boxGeometry args={[span[1] - span[0], 0.07, 0.02]} /><meshStandardMaterial color="#2f62c9" roughness={0.5} /></mesh>);
  }
  return <group>{posts}</group>;
};

export const Security: React.FC<{ t: number; lite?: boolean; xrayAt?: number }> = ({ t, lite, xrayAt = 999 }) => {
  const xray = useMemo(() => canvasTex(512, 320, (g, w, h) => {
    g.fillStyle = "#08131f"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#6ff0ff"; g.lineWidth = 6; g.fillStyle = "rgba(111,240,255,0.25)";
    g.save(); g.translate(w / 2, h * 0.58); g.rotate(-0.15); g.beginPath(); g.ellipse(0, 0, w * 0.34, h * 0.1, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
    // baguette scoring cuts so the scan reads as bread at a glance
    g.save(); g.translate(w / 2, h * 0.58); g.rotate(-0.15); g.strokeStyle = "#6ff0ff"; g.lineWidth = 5;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * w * 0.11 - 18, h * 0.05); g.lineTo(i * w * 0.11 + 18, -h * 0.05); g.stroke(); }
    g.restore();
    g.fillStyle = "#ffd23a"; g.font = `800 26px "Courier New", monospace`; g.fillText("ITEM: BREAD?", w - 220, h - 22);
    g.fillStyle = "#6ff0ff"; g.font = `800 28px "Courier New", monospace`; g.fillText("SCAN 01", 16, 36);
  }), []);
  const blank = useMemo(() => canvasTex(512, 320, (g, w, h) => { g.fillStyle = "#08131f"; g.fillRect(0, 0, w, h); g.fillStyle = "#335"; g.fillRect(0, h * 0.5, w, 3); }), []);
  const belt = Math.max(0, t - 0) * 0.6;
  return (
    <group>
      <Shell lite={lite} wall="#3a3f4a" seed={11} />
      <Sign text="SECURITY CHECK" pos={[0, 5.6, -9.9]} w={5.2} />
      <Sign text="GATES B  →" pos={[7.5, 5.6, -9.9]} w={3.6} />
      {/* rope rows sit BETWEEN the queue lanes (lanes z = 0.2 / -0.9), never through a ball */}
      <Stanchions rows={4} x0={-9.5} x1={-3.0} z0={0.75} dz={1.1} />
      {/* walk-through metal detector arch */}
      <group position={[2.2, 0, -2.0]}>
        {[-0.85, 0.85].map((x) => <mesh key={x} position={[x, 1.25, 0]} castShadow><boxGeometry args={[0.22, 2.5, 0.55]} /><meshStandardMaterial color="#d9dce2" roughness={0.35} /></mesh>)}
        <mesh position={[0, 2.55, 0]}><boxGeometry args={[1.95, 0.25, 0.55]} /><meshStandardMaterial color="#d9dce2" roughness={0.35} /></mesh>
        <mesh position={[0, 2.55, 0.28]}><planeGeometry args={[0.5, 0.12]} /><meshBasicMaterial color={t > xrayAt ? "#3cff6a" : "#ff3b3b"} toneMapped={false} /></mesh>
      </group>
      {/* x-ray scanner with conveyor and screen */}
      <group position={[5.0, 0, -2.6]}>
        <mesh position={[0, 0.45, 0]} receiveShadow><boxGeometry args={[4.4, 0.9, 1.1]} /><meshStandardMaterial color="#5d6573" roughness={0.5} /></mesh>
        <mesh position={[(belt % 1) - 0.5, 0.91, 0]}><boxGeometry args={[4.4, 0.02, 0.95]} /><meshStandardMaterial color="#1b1d22" roughness={0.9} /></mesh>
        <mesh position={[0, 1.4, 0]} castShadow><boxGeometry args={[1.8, 1.1, 1.2]} /><meshStandardMaterial color="#c9ced8" roughness={0.4} /></mesh>
        <mesh position={[0, 1.4, 0.61]}><planeGeometry args={[1.2, 0.7]} /><meshStandardMaterial color="#2a2f38" /></mesh>
        <group position={[1.6, 2.1, 0.2]} rotation={[0, -0.35, 0]}>
          <mesh><boxGeometry args={[1.05, 0.7, 0.08]} /><meshStandardMaterial color="#20242b" /></mesh>
          <mesh position={[0, 0, 0.05]}><planeGeometry args={[0.95, 0.6]} /><meshBasicMaterial map={t > xrayAt ? xray : blank} toneMapped={false} /></mesh>
        </group>
      </group>
      {/* grey trays stack */}
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[-1.2, 0.05 + i * 0.08, -3.2]}><boxGeometry args={[0.8, 0.07, 0.55]} /><meshStandardMaterial color="#8a919c" roughness={0.6} /></mesh>)}
    </group>
  );
};

export const Walkway: React.FC<{ t: number; lite?: boolean; speed?: number }> = ({ t, lite, speed = 1.2 }) => {
  // a very long moving walkway running along x; its belt texture scrolls
  const beltTex = useMemo(() => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#2b2f36"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a3f48"; for (let i = 0; i < 16; i++) g.fillRect(i * 16, 0, 8, h);
  }, [60, 1]), []);
  beltTex.offset.x = -(t * speed) / 1.0 * (60 / 80);
  const rail = <meshStandardMaterial color="#c8ccd4" metalness={0.85} roughness={0.2} />;
  const glass = <meshStandardMaterial color="#9fc3e6" transparent opacity={0.18} depthWrite={false} roughness={0.05} metalness={0.3} />;
  return (
    <group>
      <Shell lite={lite} wall="#2f3844" lights={[-36, -24, -12, 0, 12, 24, 36]} seed={12} width={100} />
      <mesh position={[0, 0.06, -0.6]} receiveShadow><boxGeometry args={[80, 0.12, 2.6]} /><meshStandardMaterial map={beltTex} roughness={0.7} /></mesh>
      {[-1.95, 0.75].map((z) => (
        <group key={z}>
          <mesh position={[0, 0.55, z]}><boxGeometry args={[80, 0.9, 0.06]} />{glass}</mesh>
          <mesh position={[0, 1.02, z]}><boxGeometry args={[80, 0.08, 0.14]} /><meshStandardMaterial color="#111317" roughness={0.6} /></mesh>
          <mesh position={[0, 0.08, z]}><boxGeometry args={[80, 0.16, 0.2]} />{rail}</mesh>
        </group>
      ))}
      {/* window wall with runway lights along the whole walkway */}
      {Array.from({ length: 9 }).map((_, i) => <Sign key={i} text={i % 3 === 0 ? "GATES B  →" : i % 3 === 1 ? "B 30 - B 52  →" : "KEEP RIGHT"} pos={[-32 + i * 8, 5.4, -9.9]} w={3.2} />)}
    </group>
  );
};

export const FoodCourt: React.FC<{ t: number; lite?: boolean }> = ({ t, lite }) => {
  const neon = (txt: string, col: string) => label(txt, { bg: "#0b0b12", fg: col, w: 1024, h: 220, border: col });
  const signs = useMemo(() => [neon("PIZZA", "#ff5a7a"), neon("NOODLES", "#5af0ff"), neon("BURGERS", "#ffd23a"), neon("COFFEE  CLOSED", "#9a9aa8")], []);
  const flick = Math.sin(t * 23) > 0.9 ? 0.3 : 1;
  const menus = useMemo(() => [0, 1, 2, 3].map((k) => canvasTex(680, 180, (g, w, h) => {
    g.fillStyle = k === 3 ? "#15151a" : "#101820"; g.fillRect(0, 0, w, h);
    const items = [["SLICE", "BIG SLICE", "FAMILY"], ["RAMEN", "UDON", "DUMPLINGS"], ["CLASSIC", "DOUBLE", "FRIES"], ["SORRY", "NO", "COFFEE"]][k];
    g.font = "800 30px Inter, Arial, sans-serif"; g.textBaseline = "middle";
    items.forEach((it, j) => { const y = 34 + j * 52; g.fillStyle = k === 3 ? "#777" : "#f5f1e8"; g.fillText(it, 26, y);
      if (k !== 3) { g.fillStyle = "#ffd23a"; g.fillText(`${4 + j * 3}.99`, w - 130, y); } });
  })), []);
  return (
    <group>
      <Shell lite={lite} wall="#2c2433" floor={["#bfb8b0", "#8f877e"]} seed={13} plane={false} />
      {[[-7.5, "#ff5a7a"], [-2.5, "#5af0ff"], [2.5, "#ffd23a"], [7.5, "#9a9aa8"]].map(([x, col], i) => (
        <group key={i} position={[x as number, 0, -7.5]}>
          <mesh position={[0, 1.3, 0]}><boxGeometry args={[4.4, 2.6, 2]} /><meshStandardMaterial color="#3a3340" roughness={0.6} /></mesh>
          <mesh position={[0, 1.05, 1.02]}><boxGeometry args={[4.2, 0.1, 0.4]} /><meshStandardMaterial color="#d8d2c8" roughness={0.3} /></mesh>
          <mesh position={[0, 0.5, 1.005]}><planeGeometry args={[4.2, 0.95]} /><meshStandardMaterial color={col as string} emissive={col as string} emissiveIntensity={i === 3 ? 0.08 : 0.35} roughness={0.5} /></mesh>
          <mesh position={[0, 2.05, 1.005]}><planeGeometry args={[3.4, 0.9]} /><meshBasicMaterial map={menus[i]} toneMapped={false} /></mesh>
          <mesh position={[0, 3.3, 1.01]}><planeGeometry args={[3.6, 0.78]} /><meshBasicMaterial map={signs[i]} toneMapped={false} opacity={i === 3 ? flick : 1} transparent /></mesh>
          {lite ? null : <pointLight position={[0, 3.0, 2.2]} intensity={5} distance={7} color={col as string} />}
        </group>
      ))}
      {/* tables + chairs */}
      {/* zombies doze NEXT to the tables (z5..z8, z12 spots), never inside them */}
      {[[-5.95, -3], [-2.45, -3.5], [2.95, -3], [6.45, -3.4], [-4.45, -5.2], [4.75, -5.3]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.72, 0]} castShadow><cylinderGeometry args={[0.6, 0.6, 0.05, 28]} /><meshStandardMaterial color="#e8e2d8" roughness={0.35} /></mesh>
          <mesh position={[0, 0.36, 0]}><cylinderGeometry args={[0.05, 0.05, 0.72, 10]} /><meshStandardMaterial color="#888" metalness={0.8} roughness={0.3} /></mesh>
        </group>
      ))}
    </group>
  );
};

export const Baggage: React.FC<{ t: number; lite?: boolean; alarmAt?: number; sprayAt?: number }> = ({ t, lite, alarmAt = 999, sprayAt = 999 }) => {
  const cases = useMemo(() => { const r = rng(9); return Array.from({ length: 14 }).map(() => ({ c: ["#c0392b", "#2c7a7b", "#8e44ad", "#d35400", "#2c3e50", "#16a085"][Math.floor(r() * 6)], w: 0.45 + r() * 0.3, h: 0.3 + r() * 0.25 })); }, []);
  const R = 3.2, cx = 1.5, cz = -4.0;
  const alarm = t > alarmAt && t < alarmAt + 5 ? (Math.sin(t * 12) > 0 ? 1 : 0.25) : 0;
  return (
    <group>
      <Shell lite={lite} wall="#2e3641" seed={14} />
      <Sign text="BAGGAGE CLAIM  3" pos={[-3, 5.6, -9.9]} w={4.6} />
      {/* carousel: oval track with moving suitcases */}
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.25, 0]} scale={[1.9, 1, 1]}><cylinderGeometry args={[R, R, 0.5, 64]} /><meshStandardMaterial color="#5d6573" metalness={0.6} roughness={0.35} /></mesh>
        <mesh position={[0, 0.52, 0]} scale={[1.9, 1, 1]}><cylinderGeometry args={[R * 0.72, R * 0.72, 0.12, 64]} /><meshStandardMaterial color="#9aa3b0" metalness={0.7} roughness={0.25} /></mesh>
        {cases.map((c, i) => {
          const a = i / cases.length * Math.PI * 2 + t * 0.25;
          return <mesh key={i} position={[Math.cos(a) * R * 0.86 * 1.9, 0.5 + c.h / 2, Math.sin(a) * R * 0.86]} rotation={[0, -a, 0]} castShadow>
            <boxGeometry args={[c.w, c.h, 0.3]} /><meshStandardMaterial color={c.c} roughness={0.5} /></mesh>;
        })}
      </group>
      {/* rubber-flap tunnel where the belt disappears into the wall (front-right of the carousel) */}
      <group position={[6.6, 0, -1.9]}>
        <mesh position={[0, 1.1, 0]}><boxGeometry args={[1.4, 2.2, 1.8]} /><meshStandardMaterial color="#3a4250" roughness={0.6} /></mesh>
        <mesh position={[-0.71, 0.85, 0]}><planeGeometry args={[1.0, 0.7]} /><meshBasicMaterial color="#05060a" side={THREE.DoubleSide} /></mesh>
        {Array.from({ length: 6 }).map((_, i) => <mesh key={i} position={[-0.72, 0.85 + Math.sin(t * 3 + i) * 0.01, -0.42 + i * 0.17]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.15, 0.68]} /><meshStandardMaterial color="#14161a" side={THREE.DoubleSide} /></mesh>)}
        <mesh position={[-0.71, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.2, 0.3]} /><meshBasicMaterial color="#ffd23a" toneMapped={false} side={THREE.DoubleSide} /></mesh>
      </group>
      {/* warning beacons (yellow) flash when the alarm clock rings */}
      {[-6, 9].map((x) => (
        <group key={x} position={[x, 4.2, -8]}>
          <mesh><sphereGeometry args={[0.25, 20, 14]} /><meshBasicMaterial color={alarm ? "#ffd23a" : "#5a4a10"} toneMapped={false} /></mesh>
          {lite ? null : <pointLight intensity={alarm * 14} distance={14} color="#ffc83a" />}
        </group>
      ))}
      {/* coffee cart on the far right */}
      <group position={[9.0, 0, -1.8]}>
        <mesh position={[0, 0.6, 0]} castShadow><boxGeometry args={[1.6, 1.0, 0.9]} /><meshStandardMaterial color="#6b3e1f" roughness={0.5} /></mesh>
        <mesh position={[0, 2.0, 0]}><boxGeometry args={[1.8, 0.08, 1.1]} /><meshStandardMaterial color="#c0392b" roughness={0.5} /></mesh>
        {[-0.8, 0.8].map((x) => <mesh key={x} position={[x, 1.55, 0.45]}><cylinderGeometry args={[0.03, 0.03, 0.9, 8]} /><meshStandardMaterial color="#ccc" metalness={0.8} /></mesh>)}
        <mesh position={[0, 1.45, 0]} castShadow><cylinderGeometry args={[0.32, 0.36, 0.9, 28]} /><meshStandardMaterial color="#d7dbe2" metalness={0.85} roughness={0.15} /></mesh>
        <Sign text="FRESH" pos={[0, 1.5, 0.37]} w={0.6} bg="#111" fg="#ffd23a" />
        {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, 0.12, 0.3]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 0.08, 16]} /><meshStandardMaterial color="#222" /></mesh>)}
      </group>
      <CoffeeMist t={t - sprayAt} lite={lite} />
    </group>
  );
};

// warm golden coffee mist that sweeps over the hall (slow-motion win). t < 0: nothing.
export const CoffeeMist: React.FC<{ t: number; lite?: boolean }> = ({ t, lite }) => {
  const parts = useMemo(() => { const r = rng(21); return Array.from({ length: 160 }).map(() => ({ a: r() * Math.PI * 0.9 + Math.PI * 0.55, v: 2 + r() * 5, y: 1.2 + r() * 2.5, s: 0.3 + r() * 0.8, d: r() * 0.6 })); }, []);
  const tex = useMemo(() => canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, "rgba(255,214,140,0.9)"); gr.addColorStop(0.5, "rgba(214,150,70,0.35)"); gr.addColorStop(1, "rgba(160,100,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), []);
  if (t < 0 || t > 9) return null;
  const fade = Math.min(1, t / 0.4) * Math.min(1, (9 - t) / 2);
  return (
    <group position={[9.0, 1.9, -1.4]}>
      {parts.map((p, i) => {
        const tt = Math.max(0, t - p.d); const d = p.v * (1 - Math.exp(-tt * 0.6)) * 3;
        return <sprite key={i} position={[Math.cos(p.a) * d, p.y - 1.9 + Math.sin(tt * 0.8 + i) * 0.2, Math.sin(p.a) * d * 0.5]} scale={[p.s * (1 + tt * 0.4), p.s * (1 + tt * 0.4), 1]}>
          <spriteMaterial map={tex} transparent opacity={0.85 * fade} depthWrite={false} toneMapped={false} />
        </sprite>;
      })}
      {lite ? null : <pointLight position={[-3, 1, 1]} intensity={10 * fade} distance={16} color="#ffb860" />}
    </group>
  );
};

export const Gate: React.FC<{ t: number; lite?: boolean; doorAt?: number; doorDur?: number }> = ({ t, lite, doorAt = 999, doorDur = 1.2 }) => {
  const close = Math.min(1, Math.max(0, (t - doorAt) / doorDur));
  const seat = <meshStandardMaterial color="#2f62c9" roughness={0.5} />;
  return (
    <group>
      <Shell lite={lite} wall="#303945" seed={15} />
      <Sign text="B52   FLIGHT 1 — HOME" pos={[0, 5.4, -9.9]} w={6} />
      {/* jet-bridge door: lit frame, sliding panel closes when doorAt */}
      <group position={[0, 0, -9.0]}>
        <mesh position={[0, 1.7, -0.35]}><boxGeometry args={[3.6, 3.5, 0.3]} /><meshBasicMaterial color="#cfe6ff" toneMapped={false} /></mesh>
        <mesh position={[0, 1.6, -0.3]}><boxGeometry args={[3.0, 3.2, 0.32]} /><meshBasicMaterial color="#1a2a44" /></mesh>
        <mesh position={[0, 1.6, 0]} scale={[Math.max(0.001, close), 1, 1]}><boxGeometry args={[3.0, 3.2, 0.1]} /><meshStandardMaterial color="#c9ced8" metalness={0.6} roughness={0.3} /></mesh>
        <mesh position={[0, 3.55, 0.05]}><planeGeometry args={[1.4, 0.3]} /><meshBasicMaterial color={close > 0.9 ? "#ff3b3b" : "#3cff6a"} toneMapped={false} /></mesh>
        {lite ? null : <pointLight position={[0, 2.5, 1]} intensity={6} distance={7} color="#bfe0ff" />}
      </group>
      {/* boarding podium */}
      <group position={[-3.2, 0, -6.6]}>
        <mesh position={[0, 0.6, 0]}><boxGeometry args={[2.2, 1.2, 0.8]} /><meshStandardMaterial color="#1b3d66" roughness={0.5} /></mesh>
        <mesh position={[0, 1.22, 0]}><boxGeometry args={[2.3, 0.05, 0.9]} /><meshStandardMaterial color="#d8dde6" roughness={0.3} /></mesh>
        <mesh position={[0.5, 1.5, -0.1]} rotation={[-0.2, 0, 0]}><boxGeometry args={[0.6, 0.4, 0.04]} /><meshBasicMaterial color="#5af0ff" toneMapped={false} /></mesh>
      </group>
      {/* rows of empty waiting seats on both sides */}
      {[-1, 1].map((side) => [0, 1, 2].map((row) => (
        <group key={`${side}${row}`} position={[side * 6.2, 0, -3.5 - row * 1.8]}>
          {Array.from({ length: 6 }).map((_, c) => (
            <group key={c} position={[(c - 2.5) * 0.75, 0, 0]}>
              <mesh position={[0, 0.45, 0]}><boxGeometry args={[0.62, 0.1, 0.6]} />{seat}</mesh>
              <mesh position={[0, 0.8, -0.28]}><boxGeometry args={[0.62, 0.65, 0.08]} />{seat}</mesh>
            </group>))}
          <mesh position={[0, 0.2, 0]}><boxGeometry args={[4.6, 0.06, 0.12]} /><meshStandardMaterial color="#9aa0aa" metalness={0.8} roughness={0.3} /></mesh>
        </group>)))}
    </group>
  );
};

// cabin seen from the front of the plane: two seats each side of the aisle; balls sit IN the seats
// (seat x = +-0.85 / +-1.95, rows at z = -1.0 - r * 1.4; the ball centre sits on the seat line, the back is behind it)
export const CABIN_X = [-1.95, -0.85, 0.85, 1.95];
export const Cabin: React.FC<{ t: number; lite?: boolean }> = ({ t, lite }) => {
  const shake = Math.sin(t * 17) * 0.004;
  const seat = <meshStandardMaterial color="#2b4c8f" roughness={0.6} />;
  const head = <meshStandardMaterial color="#e9e4da" roughness={0.7} />;
  return (
    <group position={[0, shake, 0]}>
      <color attach="background" args={["#0a0c12"]} />
      <hemisphereLight args={["#cfd8ff", "#3a3030", lite ? 1.5 : 0.85]} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[2, 6, 5]} intensity={1.2} color="#fff1dc" castShadow={!lite} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[8, 30]} /><meshStandardMaterial color="#3d4a6a" roughness={0.9} /></mesh>
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 30]} /><meshStandardMaterial color="#7a2a35" roughness={0.9} /></mesh>
      <mesh position={[0, 1.0, -4]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[3.1, 3.1, 30, 64, 1, true, 1.2, Math.PI * 2 - 2.4]} /><meshStandardMaterial color="#e6e3dc" side={THREE.DoubleSide} roughness={0.7} /></mesh>
      {/* overhead bins */}
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 2.15, 2.75, -4]} rotation={[0, 0, sd * 0.45]}><boxGeometry args={[1.2, 0.55, 30]} /><meshStandardMaterial color="#f1ede4" roughness={0.6} /></mesh>)}
      <mesh position={[0, 3.75, -9]}><boxGeometry args={[0.4, 0.04, 18]} /><meshBasicMaterial color="#fff1d6" toneMapped={false} /></mesh>
      {/* galley wall + curtain at the far end of the tube */}
      <mesh position={[0, 1.0, -18.4]}><circleGeometry args={[3.1, 48]} /><meshStandardMaterial color="#cfc8bb" roughness={0.8} /></mesh>
      <mesh position={[0, 1.15, -18.3]}><planeGeometry args={[1.2, 2.3]} /><meshStandardMaterial color="#1d3f73" roughness={0.9} /></mesh>
      <mesh position={[0, 2.55, -18.28]}><planeGeometry args={[0.7, 0.22]} /><meshBasicMaterial color="#3cff6a" toneMapped={false} /></mesh>
      {Array.from({ length: 6 }).map((_, r) => CABIN_X.map((x) => (
        <group key={`${r}${x}`} position={[x, 0, -1.0 - r * 1.4]}>
          <mesh position={[0, 0.12, 0]}><boxGeometry args={[0.92, 0.24, 0.8]} />{seat}</mesh>
          <mesh position={[0, 0.75, -0.55]} castShadow><boxGeometry args={[0.92, 1.3, 0.16]} />{seat}</mesh>
          <mesh position={[0, 1.3, -0.46]}><boxGeometry args={[0.6, 0.22, 0.04]} />{head}</mesh>
          {[-0.5, 0.5].map((ax) => <mesh key={ax} position={[ax, 0.42, -0.1]}><boxGeometry args={[0.07, 0.07, 0.75]} /><meshStandardMaterial color="#20304f" /></mesh>)}
        </group>
      )))}
      {/* windows with night outside */}
      {Array.from({ length: 10 }).map((_, i) => [-1, 1].map((sd) => (
        <mesh key={`${i}${sd}`} position={[sd * 2.92, 1.45, 1 - i * 1.4]} rotation={[0, -sd * Math.PI / 2, 0]}><planeGeometry args={[0.42, 0.58]} /><meshBasicMaterial color="#1b2a5a" toneMapped={false} /></mesh>
      )))}
    </group>
  );
};

// night apron / runway crossing: dashed yellow taxi line along x (z = 0), blue edge lights, a parked airliner,
// the glowing terminal behind, and a baggage train (tractor + 3 carts) driving along the line.
// Train centre C(t) = trainX0 + trainV * max(0, t - trainAt); it matches the director's moving "raised" deck.
export const Runway: React.FC<{ t: number; lite?: boolean; trainAt?: number; trainX0?: number; trainV?: number }> = (
  { t, lite, trainAt = 999, trainX0 = 26, trainV = -4 }) => {
  const C = trainX0 + trainV * Math.max(0, t - trainAt);
  const asphalt = useMemo(() => canvasTex(512, 512, (g, w, h) => {
    const r = rng(5); g.fillStyle = "#4a4f58"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { const v = 62 + r() * 30; g.fillStyle = `rgb(${v},${v + 2},${v + 6})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, [30, 10]), []);
  const sky = useMemo(() => canvasTex(2048, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#050a1c"); gr.addColorStop(1, "#1c2550");
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(77);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * w, r() * h * 0.8, 2, 2); }
  }), []);
  const term = useMemo(() => canvasTex(2048, 256, (g, w, h) => {
    g.fillStyle = "#151a26"; g.fillRect(0, 0, w, h); const r = rng(9);
    for (let i = 0; i < 60; i++) { g.fillStyle = r() > 0.3 ? "#ffd98a" : "#9ad0ff"; g.fillRect(20 + i * 33, h * 0.35, 22, h * 0.3); }
    g.fillStyle = "#ffd23a"; g.font = "900 70px Inter, Arial, sans-serif"; g.fillText("GATES B", 60, 80);
  }), []);
  const cart = (x: number, k: number) => (
    <group key={k} position={[x, 0, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[1.8, 0.2, 1.1]} /><meshStandardMaterial color="#9aa2b0" metalness={0.4} roughness={0.5} /></mesh>
      <mesh position={[0, 0.36, 0.56]}><planeGeometry args={[1.7, 0.08]} /><meshBasicMaterial color="#ff8a2a" toneMapped={false} /></mesh>
      {[-0.6, 0.6].map((wx) => [-0.45, 0.45].map((wz) => <mesh key={`${wx}${wz}`} position={[wx, 0.18, wz]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 0.1, 14]} /><meshStandardMaterial color="#111" /></mesh>))}
      <mesh position={[-0.55, 0.68, -0.25]}><boxGeometry args={[0.5, 0.28, 0.4]} /><meshStandardMaterial color={["#c0392b", "#2c7a7b", "#8e44ad"][k % 3]} /></mesh>
      <mesh position={[0.6, 0.68, -0.3]}><boxGeometry args={[0.45, 0.3, 0.35]} /><meshStandardMaterial color={["#d35400", "#16a085", "#2c3e50"][k % 3]} /></mesh>
    </group>);
  return (
    <group>
      <color attach="background" args={["#060a18"]} />
      <fog attach="fog" args={["#0a1024", 18, 60]} />
      <hemisphereLight args={["#9fb4e8", "#3a3640", lite ? 2.2 : 1.0]} />
      <ambientLight intensity={0.35} />
      {/* apron floodlights (sodium orange key + cool fill), like a real night apron */}
      <directionalLight position={[8, 14, 10]} intensity={lite ? 2.0 : 2.4} color="#ffd9a8" castShadow={!lite} shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={12} shadow-camera-bottom={-12} />
      <directionalLight position={[-10, 8, 6]} intensity={lite ? 0.9 : 0.8} color="#bcd0ff" />
      {[-24, -8, 8, 24].map((x) => (
        <group key={x} position={[x, 0, -7]}>
          <mesh position={[0, 4, 0]}><cylinderGeometry args={[0.12, 0.16, 8, 10]} /><meshStandardMaterial color="#555b66" /></mesh>
          <mesh position={[0, 8.1, 0.2]}><boxGeometry args={[1.6, 0.5, 0.3]} /><meshBasicMaterial color="#fff0c8" toneMapped={false} /></mesh>
          {lite ? null : <pointLight position={[0, 7.5, 2]} intensity={30} distance={26} color="#ffdca8" />}
        </group>))}
      <mesh position={[0, 9, -40]}><planeGeometry args={[200, 30]} /><meshBasicMaterial map={sky} toneMapped={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 80]} /><meshStandardMaterial map={asphalt} roughness={0.85} /></mesh>
      {/* dashed yellow taxi line + white stop bars */}
      {Array.from({ length: 50 }).map((_, i) => <mesh key={i} position={[-60 + i * 2.5, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.5, 0.16]} /><meshBasicMaterial color="#ffcc2e" toneMapped={false} /></mesh>)}
      {/* blue edge lights */}
      {Array.from({ length: 40 }).map((_, i) => [-3.2, 3.4].map((z) => <mesh key={`${i}${z}`} position={[-60 + i * 3, 0.12, z]}><sphereGeometry args={[0.07, 8, 6]} /><meshBasicMaterial color="#4f8dff" toneMapped={false} /></mesh>))}
      {/* terminal far behind */}
      <mesh position={[0, 3, -30]}><planeGeometry args={[90, 9]} /><meshBasicMaterial map={term} toneMapped={false} /></mesh>
      {/* parked airliner (simple 3D), nose to the left */}
      <group position={[-6, 0, -14]}>
        <mesh position={[0, 3.0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.6, 1.6, 26, 32]} /><meshStandardMaterial color="#e6eaf0" roughness={0.4} /></mesh>
        <mesh position={[-13, 3.0, 0]} scale={[2.2, 1, 1]}><sphereGeometry args={[1.6, 24, 16]} /><meshStandardMaterial color="#e6eaf0" roughness={0.4} /></mesh>
        <mesh position={[2, 2.4, 0]}><boxGeometry args={[5, 0.3, 24]} /><meshStandardMaterial color="#c9ced8" /></mesh>
        <mesh position={[12, 6.0, 0]}><boxGeometry args={[3.5, 5, 0.3]} /><meshStandardMaterial color="#c0392b" /></mesh>
        <mesh position={[0, 3.3, 1.62]}><planeGeometry args={[22, 0.35]} /><meshBasicMaterial color="#ffd98a" toneMapped={false} /></mesh>
        {[-1.2, 5].map((x) => <mesh key={x} position={[x, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.45, 0.45, 3.0, 14]} /><meshStandardMaterial color="#222" /></mesh>)}
      </group>
      {/* baggage train: tractor at the front (towards -x), 3 carts behind */}
      <group position={[C, 0, 0]}>
        <group position={[-3.2, 0, 0]}>
          <mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[1.6, 0.6, 1.2]} /><meshStandardMaterial color="#f1c40f" emissive="#f1c40f" emissiveIntensity={0.35} roughness={0.4} /></mesh>
          <mesh position={[0.45, 0.95, 0]}><boxGeometry args={[0.7, 0.3, 1.0]} /><meshStandardMaterial color="#333" /></mesh>
          {[-0.5, 0.5].map((wz) => <mesh key={wz} position={[-0.86, 0.55, wz * 0.9]}><sphereGeometry args={[0.16, 10, 8]} /><meshBasicMaterial color="#fff6c8" toneMapped={false} /></mesh>)}
          <mesh position={[0, 1.35, 0]}><sphereGeometry args={[0.1, 10, 8]} /><meshBasicMaterial color={Math.sin(t * 8) > 0 ? "#ffa020" : "#5a3a10"} toneMapped={false} /></mesh>
          {lite ? null : <spotLight position={[-0.9, 0.6, 0]} target-position={[-8, 0, 0]} intensity={20} distance={18} angle={0.5} color="#fff3c0" />}
        </group>
        {[-1.0, 1.0, 3.0].map((x, k) => cart(x, k))}
      </group>
    </group>
  );
};
