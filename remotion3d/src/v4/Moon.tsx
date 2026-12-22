// EP52 Moon surface: grey regolith with craters, black starry sky, our blue Earth and the grey-green mirror Earth hanging
// huge in the sky (gap closes, they touch with lightning, then drift apart and the mirror one fades), the Collider Engine
// ring behind Evil USA, the mirror team's beams, the green cage, sparks of USA vs USA, the shockwave, Canada's maple-leaf
// shield and his light motes, and a portal home. Action: x in [-5, 5], z in [-5, 2]; camera at z > 1 looking to -z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, rng } from "./tex";
import { sm, glowTex, earthTex, leafTex, EngineRing, Portal, Motes } from "./Ep52Fx";
import { MaskHalf } from "./Evil";

const R01 = (i: number, k: number) => { const x = Math.sin(i * 91.7 + k * 271.3) * 43758.5453; return x - Math.floor(x); };
const ER = 11, EY = 31, EZ = -70;                       // Earth radius / height / distance in the sky

type MO = { t: number; lite?: boolean; earthGap?: number; gapAt?: number; gap2?: number; touchAt?: number; apartAt?: number; fadeAt?: number;
  beamAt?: number; cageAt?: number; cageOff?: number; cagePos?: number[]; sparkAt?: number; shockAt?: number; engineOff?: number;
  shieldAt?: number; glowUp?: number; dissolveAt?: number; portal2At?: number; portal2Off?: number };

export const Moon: React.FC<MO> = ({ t, lite, earthGap = 5, gapAt = 999, gap2 = 2, touchAt = 999, apartAt = 999, fadeAt = 999, beamAt = 999,
  cageAt = 999, cageOff = 999, cagePos = [2.9, 0.4], sparkAt = 999, shockAt = 999, engineOff = 999, shieldAt = 999, glowUp = 999,
  dissolveAt = 999, portal2At = 999, portal2Off = 999, noEngine = false }) => {
  const sky = useMemo(() => canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = "#010103"; g.fillRect(0, 0, w, h); const r = rng(91);
    for (let i = 0; i < 2600; i++) { const s = r() < 0.05 ? 3 : 1.5; g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.8})`; g.fillRect(r() * w, r() * h * 0.62, s, s); }
    const mw = g.createLinearGradient(0, h * 0.05, w, h * 0.4); mw.addColorStop(0, "rgba(130,120,200,0)"); mw.addColorStop(0.5, "rgba(150,140,230,0.13)"); mw.addColorStop(1, "rgba(130,120,200,0)");
    g.fillStyle = mw; g.save(); g.translate(w / 2, h * 0.28); g.rotate(0.2); g.fillRect(-w, -80, w * 2, 160); g.restore();
  }), []);
  const ground = useMemo(() => canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(17); g.fillStyle = "#8d8f94"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12000; i++) { const v = 100 + r() * 80; g.fillStyle = `rgba(${v},${v},${v + 4},0.45)`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, rr = 6 + r() * 46;
      g.fillStyle = "rgba(40,42,48,0.35)"; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
      g.strokeStyle = "rgba(210,212,218,0.45)"; g.lineWidth = 2 + rr * 0.08; g.beginPath(); g.arc(x - rr * 0.08, y - rr * 0.08, rr, 3.6, 6.0); g.stroke();
    }
  }, [10, 10]), []);
  const eA = useMemo(() => earthTex(false), []), eB = useMemo(() => earthTex(true), []);
  const gG = useMemo(() => glowTex(), []), gB = useMemo(() => glowTex("rgba(170,210,255,0.6)", "rgba(80,140,255,0.18)"), []);
  const gW = useMemo(() => glowTex("rgba(255,255,255,1)", "rgba(220,220,255,0.35)"), []);
  const gR = useMemo(() => glowTex("rgba(255,235,235,1)", "rgba(255,90,90,0.4)"), []);
  const leaf = useMemo(() => leafTex(true), []);
  // the gap between the two Earths
  let gap = earthGap + (gap2 - earthGap) * sm((t - gapAt) / 3);
  gap = gap + (-1.2 - gap) * sm((t - touchAt) / 1.0);
  gap = gap + (16 - gap) * sm((t - apartAt) / 9);
  const fade = 1 - sm((t - fadeAt) / 3);
  const xA = -(ER + gap / 2), xB = ER + gap / 2;
  const close = gap < 3.5 ? (3.5 - gap) / 4.7 : 0;
  const eng = 1 - sm((t - engineOff) / 0.6);
  const beamK = (t > beamAt && t < beamAt + 1.6) ? sm((t - beamAt) / 0.2) * (1 - sm((t - beamAt - 1.3) / 0.3)) : 0;
  const cageK = sm((t - cageAt) / 0.35) * (1 - sm((t - cageOff) / 0.4));
  const sparkK = t > sparkAt && t < shockAt ? 1 : 0;
  const shock = t - shockAt;
  const sh = sm((t - shieldAt) / 0.8) * (1 - sm((t - dissolveAt - 0.4) / 1.2));
  const shB = 1 + 1.2 * sm((t - glowUp) / 6) + 2.0 * sm((t - dissolveAt) / 0.4);
  const SH = [0, 4.2, -1.2];
  // seeded lightning bolts between the Earths (new shape every ~80 ms); the 3 line objects are made once and only
  // their points change (a new geometry per frame leaked GPU buffers over a long render tab)
  const flick = close > 0 ? (R01(Math.floor(t * 14), 3) > 0.45 ? 1 : 0.25) : 0;
  const bolts = useMemo(() => [0, 1, 2].map((i) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 10 }, () => new THREE.Vector3())),
    new THREE.LineBasicMaterial({ color: i ? "#d9c8ff" : "#ffffff", transparent: true, toneMapped: false, fog: false }))), []);
  bolts.forEach((ln, s) => {
    const pa = ln.geometry.attributes.position as THREE.BufferAttribute; const k0 = Math.floor(t * 12) + s * 17;
    for (let i = 0; i <= 9; i++) pa.setXYZ(i, (R01(k0, i) - 0.5) * 3.0 * Math.sin(i / 9 * Math.PI), 8 - 16 * i / 9, 6);
    pa.needsUpdate = true; (ln.material as THREE.LineBasicMaterial).opacity = flick * Math.min(1, close * 1.6);
  });
  return (
    <group>
      <color attach="background" args={["#010103"]} />
      <ambientLight intensity={0.18} />
      <hemisphereLight args={["#9ab4ff", "#2a2a30", lite ? 0.9 : 0.35]} />
      <directionalLight position={[-7, 9, 8]} intensity={lite ? 1.6 : 1.9} color="#fff6ea" castShadow={!lite} shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <directionalLight position={[0, 6, -10]} intensity={0.5 + 0.4 * eng} color="#5dff7a" />
      <directionalLight position={[2, 3, 7]} intensity={lite ? 0.5 : 0.35} color="#cfd8ff" />
      <mesh><sphereGeometry args={[100, 48, 24]} /><meshBasicMaterial map={sky} side={THREE.BackSide} toneMapped={false} fog={false} /></mesh>
      {/* the two Earths */}
      <group position={[0, EY, EZ]}>
        <mesh position={[xA, 0, 0]} rotation={[0.3, t * 0.03, 0.1]}><sphereGeometry args={[ER, 64, 40]} /><meshBasicMaterial map={eA} toneMapped={false} fog={false} /></mesh>
        <sprite position={[xA, 0, -1]} scale={[ER * 3.0, ER * 3.0, 1]}><spriteMaterial map={gB} transparent opacity={0.6} depthWrite={false} fog={false} /></sprite>
        <mesh position={[xB, 0, 0]} rotation={[0.3, -t * 0.03, -0.1]} visible={fade > 0.01}><sphereGeometry args={[ER, 64, 40]} />
          <meshBasicMaterial map={eB} transparent opacity={fade} toneMapped={false} fog={false} depthWrite={fade > 0.98} /></mesh>
        <sprite position={[xB, 0, -1]} scale={[ER * 3.0, ER * 3.0, 1]}><spriteMaterial map={gG} transparent opacity={0.7 * fade * (0.4 + 0.6 * eng)} depthWrite={false} fog={false} /></sprite>
        {/* lightning where their air touches */}
        {bolts.map((ln, i) => <primitive key={i} object={ln} />)}
        <sprite position={[0, 0, 6.5]} scale={[10 + 30 * close, 10 + 30 * close, 1]}><spriteMaterial map={gW} transparent opacity={Math.min(1, close) * (0.35 + 0.4 * flick)} depthWrite={false} fog={false} /></sprite>
      </group>
      {/* ground: regolith plane + a few big craters and rocks */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><meshStandardMaterial map={ground} roughness={1} color="#a7a9ae" /></mesh>
      {[[-7.5, -6, 2.4], [8, -9, 3.2], [-12, -16, 4.5], [6.5, 3.5, 1.4], [14, -22, 6]].map(([x, z, r], i) => (
        <group key={i} position={[x, 0.01, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[r, 40]} /><meshStandardMaterial color="#6d6f75" roughness={1} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.35]}><torusGeometry args={[r, r * 0.12, 10, 48]} /><meshStandardMaterial color="#b4b6bb" roughness={1} /></mesh>
        </group>))}
      {Array.from({ length: 22 }).map((_, i) => { const x = (R01(i, 1) - 0.5) * 30, z = -3 - R01(i, 2) * 30, s = 0.2 + R01(i, 3) * 0.7;
        if (Math.abs(x) < 6 && z > -8) return null;
        return <mesh key={i} position={[x, s * 0.3, z]} scale={[s * 1.3, s * 0.7, s]} castShadow={!lite}><dodecahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#7b7d82" roughness={1} /></mesh>; })}
      {/* the Collider Engine + its beam into the sky between the planets */}
      <EngineRing t={t} pos={[0.4, 4.0, -7.4]} R={3.0} on={noEngine ? 0 : 1} power={eng} />
      <mesh position={[0.2, EY / 2 + 2.5, (EZ - 7.4) / 2]} rotation={[Math.atan2(EZ + 7.4, EY - 4) + Math.PI / 2, 0, 0]} visible={eng > 0.02 && !noEngine}>
        <cylinderGeometry args={[0.12, 0.12, Math.hypot(EY - 4, EZ + 7.4), 12, 1, true]} /><meshBasicMaterial color="#7dff95" transparent opacity={0.75 * eng} toneMapped={false} depthWrite={false} fog={false} /></mesh>
      {/* mirror team beams to the machine */}
      {beamK > 0 ? [-0.9, 0, 0.9].map((dx, i) => {
        const a = new THREE.Vector3(cagePos[0] + dx, 0.6, cagePos[1] + (i === 1 ? 0.5 : 0)), b = new THREE.Vector3(0.4, 1.0, -3.4);
        const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        return <mesh key={i} position={mid} quaternion={q}><cylinderGeometry args={[0.05, 0.05, len, 8, 1, true]} /><meshBasicMaterial color="#b8ffc8" transparent opacity={beamK} toneMapped={false} /></mesh>;
      }) : null}
      {/* the green cage */}
      <group position={[cagePos[0], 0, cagePos[1]]} visible={cageK > 0.01}>
        {Array.from({ length: 16 }).map((_, i) => { const a = i / 16 * Math.PI * 2; return (
          <mesh key={i} position={[Math.cos(a) * 1.7, 0.9 + (1 - cageK) * 3, Math.sin(a) * 1.2]}><cylinderGeometry args={[0.035, 0.035, 1.8, 6]} />
            <meshBasicMaterial color="#8dffa6" transparent opacity={cageK} toneMapped={false} /></mesh>); })}
        {[0.02, 1.8].map((y) => <mesh key={y} position={[0, y + (1 - cageK) * 3, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.2 / 1.7, 1]}><torusGeometry args={[1.7, 0.05, 8, 64]} /><meshBasicMaterial color="#c8ffd4" transparent opacity={cageK} toneMapped={false} /></mesh>)}
        <mesh position={[0, 0.9, 0]} scale={[1.7, 0.95, 1.2]}><sphereGeometry args={[1, 32, 16]} /><meshBasicMaterial color="#5dff7a" transparent opacity={0.08 * cageK} depthWrite={false} toneMapped={false} /></mesh>
      </group>
      {/* sparks between the two USAs */}
      {sparkK ? Array.from({ length: 26 }).map((_, i) => { const p = (t * 2.2 + R01(i, 5)) % 1, a = R01(i, 6) * 6.28 + Math.floor(t * 2.2 + R01(i, 5)) * 2.1;
        return <mesh key={i} position={[0.05 + Math.cos(a) * p * 0.9, 0.75 + Math.sin(a) * p * 0.7 + 0.3 * p, -2.95]}><sphereGeometry args={[0.025, 5, 4]} /><meshBasicMaterial color={i % 2 ? "#fff6a0" : "#8dffa6"} transparent opacity={1 - p} toneMapped={false} /></mesh>; }) : null}
      {sparkK ? <sprite position={[0.05, 0.8, -2.9]} scale={[1.6, 1.6, 1]}><spriteMaterial map={gW} transparent opacity={0.5 + 0.3 * Math.sin(t * 30)} depthWrite={false} /></sprite> : null}
      {/* ENOUGH! shockwave */}
      {shock >= 0 && shock < 1.4 ? <group position={[0.4, 0.05, -4.4]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[shock * 10, shock * 10 + 0.6, 96]} /><meshBasicMaterial color="#b8ffc8" transparent opacity={1 - shock / 1.4} toneMapped={false} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.8, 0]} scale={[shock * 6 + 0.1, shock * 3 + 0.1, shock * 6 + 0.1]}><sphereGeometry args={[1, 32, 16]} /><meshBasicMaterial color="#5dff7a" transparent opacity={0.3 * (1 - shock / 1.4)} depthWrite={false} toneMapped={false} /></mesh>
      </group> : null}
      {/* Canada's maple-leaf shield + the light he turns into */}
      <group position={SH as any} visible={sh > 0.01}>
        <sprite scale={[9 * shB, 9 * shB, 1]}><spriteMaterial map={gR} transparent opacity={0.55 * sh} depthWrite={false} /></sprite>
        <mesh scale={[Math.max(1e-3, sh * 5.2), Math.max(1e-3, sh * 5.2), 1]} rotation={[0, 0, 0.04 * Math.sin(t * 2)]}><planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={leaf} transparent opacity={Math.min(1, sh * 0.95)} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        <pointLight intensity={8 * sh * shB} distance={14} color="#ff6a6a" />
      </group>
      {/* light rays from the shield to the two planets (it pushes them apart) */}
      {sh > 0.01 ? [-1, 1].map((s) => { const a = new THREE.Vector3(SH[0], SH[1], SH[2]), b = new THREE.Vector3(s * (gap / 2 + 2), EY, EZ);
        const mid = a.clone().add(b).multiplyScalar(0.5), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        return <mesh key={s} position={mid} quaternion={q}><cylinderGeometry args={[0.18, 1.2, a.distanceTo(b), 12, 1, true]} /><meshBasicMaterial color="#ffd6d6" transparent opacity={0.22 * sh * shB / 2} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh>; }) : null}
      <Motes t={t - dissolveAt} at={[0, 4.0, -0.9]} n={120} />
      <Portal t={t} pos={[4.8, -5.2]} at={portal2At} off={portal2Off} size={1.4} />
    </group>
  );
};

// ---------------------------------------------------------------- cliffhanger: the mirror throne room, the broken mask
export const Throne: React.FC<{ t: number; lite?: boolean; eyeAt?: number }> = ({ t, lite, eyeAt = 999 }) => {
  const floor = useMemo(() => canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(33); g.fillStyle = "#121a15"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(${20 + r() * 14},${34 + r() * 16},${26 + r() * 12},1)`; g.fillRect(i * 256 + 3, j * 256 + 3, 250, 250); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(160,200,170,0.12)"; g.lineWidth = 2; g.beginPath(); g.moveTo(r() * w, r() * h); g.bezierCurveTo(r() * w, r() * h, r() * w, r() * h, r() * w, r() * h); g.stroke(); }
  }, [6, 6]), []);
  const gG = useMemo(() => glowTex(), []);
  const eye = sm((t - eyeAt) / 0.8);
  return (
    <group>
      <color attach="background" args={["#020403"]} />
      <fog attach="fog" args={["#020403", 6, 22]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 5, 2]} intensity={1.2} color="#bfe0c8" />
      <directionalLight position={[-4, 2, -4]} intensity={0.9} color="#3dff6a" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[60, 60]} /><meshStandardMaterial map={floor} roughness={0.25} metalness={0.4} /></mesh>
      {/* pillars + the empty throne in the dark */}
      {[-3, 3].flatMap((x) => [-3, -7, -11].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 3, z]}><cylinderGeometry args={[0.45, 0.55, 6, 24]} /><meshStandardMaterial color="#2a332d" roughness={0.6} /></mesh>)))}
      <group position={[0, 0, -6.5]}>
        <mesh position={[0, 0.6, 0]}><boxGeometry args={[2.2, 1.2, 1.4]} /><meshStandardMaterial color="#1c2420" /></mesh>
        <mesh position={[0, 2.4, -0.55]}><boxGeometry args={[2.2, 3.6, 0.35]} /><meshStandardMaterial color="#1a221d" /></mesh>
        <mesh position={[0, 3.9, -0.5]}><sphereGeometry args={[0.18, 16, 12]} /><meshBasicMaterial color="#2fbf4f" toneMapped={false} /></mesh>
      </group>
      {/* the two halves of the mask on the floor */}
      <group position={[-0.32, 0.06, 0]} rotation={[-1.35, 0, 0.5]} scale={[0.55, 0.55, 0.55]}><MaskHalf side={-1} eye={0} /></group>
      <group position={[0.34, 0.06, 0.12]} rotation={[-1.3, 0, -0.35]} scale={[0.55, 0.55, 0.55]}><MaskHalf side={1} eye={eye} /></group>
      <sprite position={[0.45, 0.25, 0.2]} scale={[1.4 * eye + 0.01, 1.4 * eye + 0.01, 1]}><spriteMaterial map={gG} transparent opacity={eye} depthWrite={false} /></sprite>
    </group>
  );
};
