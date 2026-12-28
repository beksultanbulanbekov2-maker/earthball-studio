// Native three.js countryball: flag on a sphere (planar front projection keeps the flag undistorted from the front,
// like the classic 2D look), thick black outline (inverted hull), face decal (eyes + mouth) that lip-syncs.
import React, { useMemo } from "react";
import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { faceTexture, FACE_STYLE } from "./face";
import { EvilGear, EVFX, MaskHalf } from "./Evil";

export type BallState = {
  x: number; y: number; z: number; turn: number; tilt: number; sq: number; r: number;
  emo: string; blink: number; vis: string; lx: number; ly: number; zombie: number; vis_on?: number;
};

const SPHERE = (() => {
  const g = new THREE.SphereGeometry(1, 96, 64);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) * 0.5, 0.5 + p.getY(i) * 0.5);
  uv.needsUpdate = true; return g;
})();
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: "#0b0b0b", side: THREE.BackSide });
const INK_MAT = new THREE.MeshBasicMaterial({ color: "#1c1410", side: THREE.BackSide });
// illustrated style: soft 4-tone cel shading (lit side flat, a clear shadow band on the far side)
export const TOON_GRAD = (() => { const d = new Uint8Array([120, 165, 215, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const FACE_GEO = (() => {
  const m = new THREE.Mesh(SPHERE); m.updateMatrixWorld();
  return new DecalGeometry(m, new THREE.Vector3(0, 0.04, 1), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.55, 1.55, 1.2));
})();
const SHADOW_TEX = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(0.6, "rgba(0,0,0,0.22)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t;
})();

// soft top-left gloss highlight painted over the flag (front projection, like the reference's airbrushed shine)
const GLOSS_TEX = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(70, 52, 2, 70, 52, 42); gr.addColorStop(0, "rgba(255,255,255,0.30)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); return t;
})();
// "cb" style (owner reference 2026-12-28, classic 2D countryball look): flat flag, soft airbrush shade toward the
// lower right, very thick black outline, small stubby hands in the flag's colour
const CB_SHADE = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(100, 90, 20, 128, 128, 150);
  gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.55, "rgba(0,0,0,0.04)"); gr.addColorStop(0.85, "rgba(0,0,0,0.2)"); gr.addColorStop(1, "rgba(0,0,0,0.32)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const hl = g.createRadialGradient(80, 62, 2, 80, 62, 40); hl.addColorStop(0, "rgba(255,255,255,0.16)"); hl.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = hl; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); return t;
})();
const handCol = (flag: HTMLCanvasElement | null) => {
  if (!flag) return "#cc2222";
  try { const d = flag.getContext("2d")!.getImageData(Math.floor(flag.width * 0.08), Math.floor(flag.height * 0.9), 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; } catch { return "#cc2222"; }
};
// "orb" style (Orbitville look, owner prompt 2026-12-28): hard toon terminator, painted grain on the flag, a cool
// cyan rim light on the shadow edge, a soft aura in the ball's own colour, outline in a dark tone of its own colour.
export const ORB_GRAD = (() => { const d = new Uint8Array([105, 105, 255, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const ORB_GRAIN = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!;
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { const v = rnd() < 0.8 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${v ? 0.03 : 0.03 + rnd() * 0.05})`; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 2); }
  g.strokeStyle = "rgba(255,255,255,0.06)"; g.lineWidth = 1.0;
  for (let i = 0; i < 7; i++) { const x = rnd() * 512, y = rnd() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + rnd() * 40, y + (rnd() - 0.5) * 18); g.stroke(); }
  return new THREE.CanvasTexture(c);
})();
const ORB_RIM = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { L: { value: new THREE.Vector3(-0.55, 0.65, 0.5).normalize() } },
  vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
      vW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 L; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main() { float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.0); float sh = smoothstep(-0.25, 0.45, dot(vW, -L));
      gl_FragColor = vec4(vec3(0.35, 0.82, 1.0) * f * sh * 1.1, 1.0); }`,
});
const AURA_TEX = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 60, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(0.45, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
})();
const flagAvg = (flag: HTMLCanvasElement | null) => {
  const c = new THREE.Color("#888888"); if (!flag) return c;
  try { const d = flag.getContext("2d")!.getImageData(0, 0, flag.width, flag.height).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * 97) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
    c.setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace); } catch {}
  return c;
};
export const Ball: React.FC<{ flag: HTMLCanvasElement | null; s: BallState; floorY: number; kind?: string; t?: number }> = ({ flag, s, floorY, kind = "", t = 0 }) => {
  const evil = kind.startsWith("evil"), holo = kind.endsWith("holo");
  const flagTex = useMemo(() => {
    if (!flag) return null;
    const t = new THREE.CanvasTexture(flag); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, [flag]);
  const cb = FACE_STYLE.cb, orb = FACE_STYLE.orb;
  const orbM = useMemo(() => { const avg = flagAvg(flag);
    const hsl = { h: 0, s: 0, l: 0 }; avg.getHSL(hsl);
    const ink = new THREE.Color().setHSL(hsl.h, Math.min(0.6, hsl.s * 0.8 + 0.1), 0.075);
    const aura = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s + 0.3), 0.6);
    return { ink: new THREE.MeshBasicMaterial({ color: ink, side: THREE.BackSide }),
      aura: new THREE.SpriteMaterial({ map: AURA_TEX, color: aura, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }),
      grain: new THREE.MeshBasicMaterial({ map: ORB_GRAIN, transparent: true, depthWrite: false }) }; }, [flag]);
  const flat = FACE_STYLE.flat || cb;
  const hmat = useMemo(() => new THREE.MeshBasicMaterial({ color: handCol(flag) }), [flag]);
  const illu = FACE_STYLE.illu && !FACE_STYLE.paint && !flat;
  const mat = useMemo(() => { const m: any = orb ? new THREE.MeshToonMaterial({ map: flagTex, gradientMap: ORB_GRAD }) : flat ? new THREE.MeshBasicMaterial({ map: flagTex }) : illu ? new THREE.MeshToonMaterial({ map: flagTex, gradientMap: TOON_GRAD }) : new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.42, metalness: 0.0 }); if (holo) { m.transparent = true; m.opacity = 0.9; m.emissive = new THREE.Color("#ffffff"); m.emissiveMap = flagTex; m.emissiveIntensity = 0.75; } return m; }, [flagTex, holo, illu, flat, orb]);
  if (FACE_STYLE.paint && mat.roughness !== undefined) { mat.roughness = 0.38; }
  // sleepy "zombie": the flag turns pale green (multiply + soft green glow), no wounds
  const mk = orb ? 0.9 : 1; mat.color.setRGB(mk * (1 - 0.38 * s.zombie), mk * (1 - 0.05 * s.zombie), mk * (1 - 0.42 * s.zombie));
  if (!holo && mat.emissive) mat.emissive.setRGB(0.10 * s.zombie, 0.22 * s.zombie, 0.08 * s.zombie);
  const face = faceTexture(s.emo, s.blink, s.vis, s.lx, s.ly, s.zombie > 0.5);
  const fmat = useMemo(() => FACE_STYLE.orb ? new THREE.MeshToonMaterial({ transparent: true, gradientMap: ORB_GRAD, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false }) as any : FACE_STYLE.illu ? new THREE.MeshBasicMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false }) as any
    : new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false }), [FACE_STYLE.illu, FACE_STYLE.orb]);
  fmat.map = face; fmat.needsUpdate = true;
  const broken = evil && !holo && EVFX.ts >= EVFX.breakAt, bt = EVFX.ts - EVFX.breakAt;
  const sx = s.r / Math.sqrt(s.sq), sy = s.r * s.sq;
  const lift = Math.max(0, s.y);
  return (
    <group>
      {holo ? null : <mesh position={[s.x, floorY + 0.002, s.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[s.r * 2.3 / (1 + lift * 1.5), s.r * 1.6 / (1 + lift * 1.5), 1]} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={SHADOW_TEX} transparent depthWrite={false} opacity={1 / (1 + lift * 2)} />
      </mesh>}
      {orb && !holo ? <sprite position={[s.x, floorY + sy + s.y, s.z]} scale={[s.r * 3.0, s.r * 3.0, 1]} material={orbM.aura} renderOrder={-1} /> : null}
      <group position={[s.x, floorY + sy + s.y, s.z]} rotation={[0, s.turn, s.tilt]} scale={[sx, sy, sx]}>
        <mesh geometry={SPHERE} material={mat} castShadow />
        <mesh geometry={SPHERE} material={orb ? orbM.ink : flat ? OUTLINE_MAT : FACE_STYLE.illu ? INK_MAT : OUTLINE_MAT} scale={orb ? 1.035 : FACE_STYLE.cartoon ? 1.05 : cb ? 1.075 : flat ? 1.065 : FACE_STYLE.paint ? 1.03 : illu ? 1.04 : 1.05} />
        {illu && !FACE_STYLE.toon ? <mesh geometry={SPHERE} scale={1.001} renderOrder={3}><meshBasicMaterial map={GLOSS_TEX} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></mesh> : null}
        {orb ? <><mesh geometry={SPHERE} scale={1.001} renderOrder={3} material={orbM.grain} /><mesh geometry={SPHERE} scale={1.004} renderOrder={4} material={ORB_RIM} /></> : null}
        {cb ? <mesh geometry={SPHERE} scale={1.002} renderOrder={3}><meshBasicMaterial map={CB_SHADE} transparent depthWrite={false} /></mesh> : null}
        {cb ? [-1, 1].map((sd) => <group key={"h" + sd} position={[sd * 0.78, -0.72, 0.42]}>
          <mesh geometry={SPHERE} material={hmat} scale={[0.19, 0.15, 0.17]} /><mesh geometry={SPHERE} material={OUTLINE_MAT} scale={[0.225, 0.185, 0.205]} /></group>) : null}
        {kind === "monkey" ? <MonkeyGear t={t} /> : null}
        {kind === "captain" ? <CaptainHat /> : null}
        {kind === "laurel" ? <Laurel /> : null}
        {evil && !broken ? <EvilGear t={t} talk={s.vis === "rest" ? 0 : 1} holo={holo} /> : <mesh geometry={FACE_GEO} material={fmat} renderOrder={2} />}
        {broken && bt < 1.6 ? [-1, 1].map((sd) => (                 // the two halves fly off and fall away
          <group key={sd} position={[sd * (0.25 + bt * 1.1), 0.1 + bt * 0.9 - 2.4 * bt * bt, 0.9 + bt * 0.8]} rotation={[bt * 2.0, sd * bt * 1.4, sd * bt * 3.0]}>
            <group position={[0, 0, 0.85]}><MaskHalf side={sd} eye={Math.max(0, 1 - bt * 2)} opacity={Math.max(0, 1 - Math.max(0, bt - 0.9) / 0.7)} /></group></group>)) : null}
      </group>
    </group>
  );
};

// EP53 extras: monkey ears + curly tail; the captain's cap (Norway). Drawn in the ball's unit space.
const FUR = new THREE.MeshStandardMaterial({ color: "#7a4a26", roughness: 0.8 });
const SKIN = new THREE.MeshStandardMaterial({ color: "#e8c49a", roughness: 0.7 });
const INKM = new THREE.MeshBasicMaterial({ color: "#0b0b0b", side: THREE.BackSide });
const MonkeyGear: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {[-1, 1].map((sd) => (
      <group key={sd} position={[sd * 0.92, 0.32, -0.05]} rotation={[0, 0, -sd * 0.3]}>
        <mesh material={FUR} scale={[0.32, 0.34, 0.16]}><sphereGeometry args={[1, 24, 16]} /></mesh>
        <mesh material={INKM} scale={[0.35, 0.37, 0.19]}><sphereGeometry args={[1, 24, 16]} /></mesh>
        <mesh material={SKIN} position={[0, 0, 0.08]} scale={[0.2, 0.22, 0.1]}><sphereGeometry args={[1, 20, 12]} /></mesh>
      </group>))}
    <group position={[0.55, -0.35, -0.75]} rotation={[0.4, 0.3, 0.25 * Math.sin(t * 3)]}>
      <mesh material={FUR}><torusGeometry args={[0.32, 0.07, 10, 28, Math.PI * 1.5]} /></mesh>
    </group>
  </group>
);
// golden laurel wreath (history idea, 2026-12-27): leaves along two arcs over the top of the ball
const LEAF = new THREE.MeshStandardMaterial({ color: "#e0b43a", roughness: 0.35, metalness: 0.4 });
const Laurel: React.FC = () => (
  <group position={[0, 0.5, 0.12]} rotation={[-0.5, 0, 0]}>
    {[-1, 1].map((sd) => Array.from({ length: 7 }).map((_, i) => { const a = 0.35 + i * 0.2; return (
      <group key={sd + "_" + i} position={[sd * Math.sin(a) * 0.9, Math.cos(a) * 0.42, Math.cos(a) * 0.35]} rotation={[0.3, 0, sd * (a + 0.9)]}>
        <mesh material={LEAF} scale={[0.13, 0.28, 0.05]}><sphereGeometry args={[1, 12, 8]} /></mesh>
        <mesh material={INKM} scale={[0.15, 0.31, 0.07]}><sphereGeometry args={[1, 12, 8]} /></mesh></group>); }))}
  </group>
);
const CAPW = new THREE.MeshStandardMaterial({ color: "#f4f4f4", roughness: 0.5 });
const CAPB = new THREE.MeshStandardMaterial({ color: "#16213a", roughness: 0.5 });
const GOLD = new THREE.MeshStandardMaterial({ color: "#f2c230", roughness: 0.3, metalness: 0.5 });
const CaptainHat: React.FC = () => (
  <group position={[0, 0.86, 0]} rotation={[-0.12, 0, 0]}>
    <mesh material={CAPB} position={[0, 0.02, 0]}><cylinderGeometry args={[0.55, 0.58, 0.16, 40]} /></mesh>
    <mesh material={CAPW} position={[0, 0.17, 0]} scale={[1, 0.55, 1]}><sphereGeometry args={[0.66, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    <mesh material={CAPB} position={[0, 0.0, 0.5]} rotation={[0.35, 0, 0]} scale={[0.5, 0.06, 0.3]}><sphereGeometry args={[1, 24, 12]} /></mesh>
    <mesh material={GOLD} position={[0, 0.12, 0.57]}><sphereGeometry args={[0.09, 16, 12]} /></mesh>
  </group>
);
