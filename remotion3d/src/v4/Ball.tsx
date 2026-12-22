// Native three.js countryball: flag on a sphere (planar front projection keeps the flag undistorted from the front,
// like the classic 2D look), thick black outline (inverted hull), face decal (eyes + mouth) that lip-syncs.
import React, { useMemo } from "react";
import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { faceTexture } from "./face";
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

export const Ball: React.FC<{ flag: HTMLCanvasElement | null; s: BallState; floorY: number; kind?: string; t?: number }> = ({ flag, s, floorY, kind = "", t = 0 }) => {
  const evil = kind.startsWith("evil"), holo = kind.endsWith("holo");
  const flagTex = useMemo(() => {
    if (!flag) return null;
    const t = new THREE.CanvasTexture(flag); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, [flag]);
  const mat = useMemo(() => { const m = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.42, metalness: 0.0 }); if (holo) { m.transparent = true; m.opacity = 0.9; m.emissive = new THREE.Color("#ffffff"); m.emissiveMap = flagTex; m.emissiveIntensity = 0.75; } return m; }, [flagTex, holo]);
  // sleepy "zombie": the flag turns pale green (multiply + soft green glow), no wounds
  mat.color.setRGB(1 - 0.38 * s.zombie, 1 - 0.05 * s.zombie, 1 - 0.42 * s.zombie);
  if (!holo) mat.emissive.setRGB(0.10 * s.zombie, 0.22 * s.zombie, 0.08 * s.zombie);
  const face = faceTexture(s.emo, s.blink, s.vis, s.lx, s.ly, s.zombie > 0.5);
  const fmat = useMemo(() => new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false }), []);
  fmat.map = face; fmat.needsUpdate = true;
  const broken = evil && !holo && EVFX.ts >= EVFX.breakAt, bt = EVFX.ts - EVFX.breakAt;
  const sx = s.r / Math.sqrt(s.sq), sy = s.r * s.sq;
  const lift = s.y;
  return (
    <group>
      {holo ? null : <mesh position={[s.x, floorY + 0.002, s.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[s.r * 2.3 / (1 + lift * 1.5), s.r * 1.6 / (1 + lift * 1.5), 1]} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={SHADOW_TEX} transparent depthWrite={false} opacity={1 / (1 + lift * 2)} />
      </mesh>}
      <group position={[s.x, floorY + sy + lift, s.z]} rotation={[0, s.turn, s.tilt]} scale={[sx, sy, sx]}>
        <mesh geometry={SPHERE} material={mat} castShadow />
        <mesh geometry={SPHERE} material={OUTLINE_MAT} scale={1.05} />
        {evil && !broken ? <EvilGear t={t} talk={s.vis === "rest" ? 0 : 1} holo={holo} /> : <mesh geometry={FACE_GEO} material={fmat} renderOrder={2} />}
        {broken && bt < 1.6 ? [-1, 1].map((sd) => (                 // the two halves fly off and fall away
          <group key={sd} position={[sd * (0.25 + bt * 1.1), 0.1 + bt * 0.9 - 2.4 * bt * bt, 0.9 + bt * 0.8]} rotation={[bt * 2.0, sd * bt * 1.4, sd * bt * 3.0]}>
            <group position={[0, 0, 0.85]}><MaskHalf side={sd} eye={Math.max(0, 1 - bt * 2)} opacity={Math.max(0, 1 - Math.max(0, bt - 0.9) / 0.7)} /></group></group>)) : null}
      </group>
    </group>
  );
};
