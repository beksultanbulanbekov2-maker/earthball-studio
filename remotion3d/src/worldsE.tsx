// v3 adventure worlds E (owner 2026-12-07: maximum detail, rich, atmospheric, cinematic, never empty or washed out).
// canyon  : a sturdy rope bridge high above a deep gorge; layered red/ochre cliffs with moss and hanging plants, a giant two-tier
//           waterfall with mist and a rainbow, birds circling far below, blue depth haze, golden late-afternoon shafts.
// treasure: a golden chamber deep inside an ancient temple; carved glyph walls, animal-headed guardian statues, braziers,
//           coin piles, open chests, idols, a ceiling shaft lighting a pedestal with the old map scroll, dust motes.
// Same drawing language as worldsC (canvas-painted shapes, warm brown ink, painted light), but the big masses are real 3D
// surfaces shaded by one painted toon shader: key-light terminator, cool coloured shadows, rim light, distance + depth haze.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Glow } from "./inst";
import { INK, rng, tex, blurred, vgrad, inked, mixc } from "./illus";

type G = CanvasRenderingContext2D; type V3 = [number, number, number];
const TAU = Math.PI * 2;
export const THEME_E: Record<string, string> = { pano_canyon: "canyon", pano_treasure: "treasure" };

// ------------------------------------------------------------------ small helpers
const hash = (i: number, j: number, s: number) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vnoise = (x: number, y: number, s: number, P = 0) => { let i = Math.floor(x), j = Math.floor(y); const fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const w = (k: number) => (P ? ((k % P) + P) % P : k); const a = hash(w(i), j, s), b = hash(w(i + 1), j, s), c = hash(w(i), j + 1, s), d = hash(w(i + 1), j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x: number, y: number, s: number, o = 4, P = 0) => { let t = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { t += a * vnoise(x * f, y * f, s + k * 17, P ? P * f : 0); f *= 2; a *= 0.5; } return t / (1 - Math.pow(0.5, o)); };
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clear = (c: string) => c.startsWith("rgba") ? c.replace(/,\s*[\d.]+\)$/, ",0)") : "rgba(0,0,0,0)";   // fade to the same colour (no dark fringe)
const radial = (g: G, x: number, y: number, r: number, c: string, a = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, c); gr.addColorStop(1, clear(c)); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; };
const wave = (W: number, seed: number, amp: number, n = 6) => { const r = rng(seed); const ks = Array.from({ length: n }, (_, i) => [1 + i + Math.floor(r() * 3) * (i + 1), r() * TAU, (r() * 0.8 + 0.2) / (i + 1)]);
  return (x: number) => amp * ks.reduce((s, [k, ph, a]) => s + a * Math.sin((TAU * k * x) / W + ph), 0); };
// draw something that may cross the horizontal tile seam (W) of a wrapping texture
const wrapX = (W: number, x: number, w: number, f: (x: number) => void) => { f(x); if (x - w < 0) f(x + W); if (x + w > W) f(x - W); };
const poly = (g: G, pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const ell = (g: G, x: number, y: number, rx: number, ry: number, rot = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); };
const lin = (c: string) => new THREE.Color(c);

// ------------------------------------------------------------------ the painted toon shader shared by every 3D mass
const VS = `attribute float aSh; attribute vec3 aC; varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vSh; varying vec3 vC;
void main(){ vUv = uv; vSh = aSh; vC = aC; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `uniform sampler2D map; uniform sampler2D det; uniform float detK; uniform float detS; uniform float tri; uniform float alphaT;
uniform vec3 sunDir; uniform vec3 litC; uniform vec3 shdC; uniform vec3 sunC; uniform vec3 hazeC; uniform vec3 deepC; uniform vec3 tint;
uniform float hazeD; uniform float hazeMax; uniform float deepY; uniform float deepK; uniform float rimK; uniform float soft; uniform float emis;
uniform vec3 pl; uniform vec3 plC; uniform float plR; uniform float cut; uniform vec3 bncC; uniform float sat;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vSh; varying vec3 vC;
void main(){
  if (cut > 0.0) {   // near bridge rail: dissolve only where it would cross the characters (they are drawn on top of the background layer)
    vec3 cp = cameraPosition;
    if (abs(cp.z) > 2.05 && vC.z * cp.z > 0.0 && abs(vC.z) > 1.0) {   // whole rail pieces (post, rope span) by their centre: no speckle
      vec3 P = cp + (vC - cp) * (cp.z / (cp.z - vC.z));
      if (abs(P.x) < 4.0 && P.y > -0.8 && P.y < 2.3) discard;
    }
  }
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec4 b;
  if (tri > 0.0) { vec3 an = pow(abs(n), vec3(3.0)); an /= (an.x + an.y + an.z);
    vec2 o = vec2(0.0, 0.42); b = texture2D(map, vW.zy * tri + o) * an.x + texture2D(map, vW.xz * tri + o) * an.y + texture2D(map, vW.xy * tri + o) * an.z; b.a = 1.0; }
  else b = texture2D(map, vUv);
  if (b.a < alphaT) discard;
  vec3 col = b.rgb * tint;
  if (detK > 0.0) { vec2 du = tri > 0.0 ? (vW.xy + vW.zy) * detS : vUv * detS; float d = texture2D(det, du).r * 0.65 + texture2D(det, du * 4.3 + 0.37).r * 0.35; col *= mix(1.0, 0.5 + d, detK); }
  float ndl = dot(n, sunDir);
  float lit = smoothstep(-0.06, soft, ndl) * (1.0 - vSh);
  vec3 light = mix(shdC, litC, lit);
  light += bncC * max(dot(n, normalize(vec3(-sunDir.x, -0.3, -sunDir.z))), 0.0) * (1.0 - lit);   // warm bounce from the sunlit side
  if (plR > 0.0) { float dd = length(vW - pl); light += plC * pow(clamp(1.0 - dd / plR, 0.0, 1.0), 2.0); }
  col = col * light + col * emis;
  vec3 V = normalize(cameraPosition - vW);
  float fr = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);
  col += rimK * fr * sunC * (0.35 + 0.65 * lit);
  float dist = length(cameraPosition - vW);
  float h = (1.0 - exp(-dist * hazeD)) * hazeMax;
  float deep = clamp(-vW.y / deepY, 0.0, 1.0);
  vec3 hz = mix(hazeC, deepC, deep);
  float sd = pow(clamp(dot(-V, sunDir), 0.0, 1.0), 5.0);
  hz = mix(hz, sunC, sd * 0.25 * (1.0 - deep));
  col = mix(col, hz, clamp(h + deep * deepK, 0.0, 0.93));
  float lum = dot(col, vec3(0.299, 0.587, 0.114)); col = max(mix(vec3(lum), col, sat), 0.0);
  gl_FragColor = vec4(col, b.a);
  #include <colorspace_fragment>
}`;
type Look = { sun: V3; lit: V3; shd: V3; bnc?: V3; sat?: number; sunC: string; haze: string; deep: string; hazeD: number; hazeMax: number; deepY: number; deepK: number };
let DET: THREE.Texture | null = null;
const paintMat = (L: Look, o: { map: THREE.Texture; tri?: number; detK?: number; detS?: number; alphaT?: number; rim?: number; soft?: number; tint?: string; emis?: number; side?: THREE.Side; pl?: [V3, string, number]; cut?: boolean }) => {
  const s = new THREE.Vector3(...L.sun).normalize();
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: o.side ?? THREE.DoubleSide, fog: false,
    uniforms: { map: { value: o.map }, det: { value: DET ?? o.map }, detK: { value: o.detK ?? 0 }, detS: { value: o.detS ?? 4 }, tri: { value: o.tri ?? 0 }, alphaT: { value: o.alphaT ?? 0.5 },
      sunDir: { value: s }, litC: { value: new THREE.Vector3(...L.lit) }, shdC: { value: new THREE.Vector3(...L.shd) }, sunC: { value: lin(L.sunC) }, hazeC: { value: lin(L.haze) }, deepC: { value: lin(L.deep) },
      tint: { value: lin(o.tint ?? "#ffffff") }, hazeD: { value: L.hazeD }, hazeMax: { value: L.hazeMax }, deepY: { value: L.deepY }, deepK: { value: L.deepK }, rimK: { value: o.rim ?? 0.25 }, soft: { value: o.soft ?? 0.3 }, emis: { value: o.emis ?? 0 },
      pl: { value: new THREE.Vector3(...(o.pl ? o.pl[0] : [0, 0, 0])) }, plC: { value: lin(o.pl ? o.pl[1] : "#000000") }, plR: { value: o.pl ? o.pl[2] : 0 }, cut: { value: o.cut ? 1 : 0 }, bncC: { value: new THREE.Vector3(...(L.bnc ?? [0, 0, 0])) }, sat: { value: L.sat ?? 1 } } });
  (m as any).defaultAttributeValues = { ...(m as any).defaultAttributeValues, aSh: [0], aC: [0, 0, 0] };
  return m;
};
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, fog: false });

// camera-facing painted card (props, plants), optional tint for shadowed places
const Card: React.FC<{ map: THREE.Texture; pos: V3; h: number; w?: number; tint?: string; flip?: boolean }> = ({ map, pos, h, w, tint, flip }) => {
  const { camera } = useThree(); const ry = Math.atan2(camera.position.x - pos[0], camera.position.z - pos[2]);
  return <mesh position={[pos[0], pos[1] + h / 2, pos[2]]} rotation={[0, ry, 0]} scale={[flip ? -1 : 1, 1, 1]}><planeGeometry args={[w ?? h / 2, h]} />
    <meshBasicMaterial map={map} color={tint ?? "#ffffff"} transparent alphaTest={0.08} fog={false} toneMapped={false} side={THREE.DoubleSide} /></mesh>;
};
const Ring: React.FC<{ map: THREE.Texture; R: number; y0: number; H: number; rep: number; tint?: string }> = ({ map, R, y0, H, rep, tint }) => {
  const m = useMemo(() => { const t = map.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(-rep, 1); t.needsUpdate = true; return t; }, [map, rep]);
  return <mesh position={[0, y0 + H / 2, 0]}><cylinderGeometry args={[R, R, H, 200, 1, true]} /><meshBasicMaterial map={m} color={tint ?? "#ffffff"} side={THREE.BackSide} transparent alphaTest={0.01} fog={false} toneMapped={false} /></mesh>;
};
let _shaft: THREE.Texture | null = null;
const shaftTex = () => _shaft ?? (_shaft = tex(128, 512, (g) => { const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 512); const v = g.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, "rgba(0,0,0,0.6)"); v.addColorStop(0.2, "rgba(0,0,0,0)"); v.addColorStop(0.7, "rgba(0,0,0,0.2)"); v.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = v; g.fillRect(0, 0, 128, 512); }));
const Shaft: React.FC<{ p: V3; w: number; h: number; tilt: number; c: string; o: number }> = ({ p, w, h, tilt, c, o }) => {
  const { camera } = useThree(); const ry = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]);
  return <group position={p} rotation={[0, ry, 0]}><mesh rotation={[0, 0, tilt]}><planeGeometry args={[w, h]} />
    <meshBasicMaterial map={shaftTex()} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} side={THREE.DoubleSide} /></mesh></group>;
};
let _fog: THREE.Texture | null = null;
const fogTex = () => _fog ?? (_fog = tex(1024, 256, (g) => blurred(g, 1024, 256, 12, (q) => { const r = rng(3); for (let i = 0; i < 40; i++) { q.fillStyle = "rgba(255,255,255,0.35)";
  const x = r() * 1024, y = 128 + (r() - 0.5) * 80, rx = 80 + r() * 140, ry = 30 + r() * 30; wrapX(1024, x, rx, (xx) => { ell(q, xx, y, rx, ry); q.fill(); }); } }), true));
const FogBand: React.FC<{ R: number; y: number; h: number; c: string; o: number; t: number; sp: number; add?: boolean }> = ({ R, y, h, c, o, t, sp, add = true }) => {
  const m = useMemo(() => { const x = fogTex().clone(); x.wrapS = THREE.RepeatWrapping; x.repeat.set(3, 1); x.needsUpdate = true; return x; }, []);
  m.offset.x = t * sp;
  return <mesh position={[0, y + h / 2, 0]}><cylinderGeometry args={[R, R, h, 96, 1, true]} /><meshBasicMaterial map={m} color={c} transparent opacity={o} side={THREE.BackSide} depthWrite={false} fog={false} blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} /></mesh>;
};
// soft cloud puff sprite (mist, spray, depth haze)
let _puff: THREE.Texture | null = null;
const puffTex = () => _puff ?? (_puff = tex(256, 256, (g) => blurred(g, 256, 256, 10, (q) => { const r = rng(5);
  for (let i = 0; i < 16; i++) { const a = r() * TAU, d = r() * 50; radial(q, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.7, 40 + r() * 40, "rgba(255,255,255,0.55)"); } })));
const Puff: React.FC<{ p: V3; s: number; c: string; o: number; add?: boolean }> = ({ p, s, c, o, add }) => (
  <sprite position={p} scale={[s, s * 0.7, s]}><spriteMaterial map={puffTex()} color={c} transparent opacity={o} depthWrite={false} fog={false} blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} /></sprite>);

// floating motes (aura) that never pop up huge right in front of the lens: hidden within 1.6 m of the camera
const MotesE: React.FC<{ t: number; n: number; box: [V3, V3]; c: string; size: number; seed: number }> = ({ t, n, box, c, size, seed }) => {
  const { camera } = useThree();
  const base = useMemo(() => { const r = rng(seed * 13 + 1); return Array.from({ length: n }, () => [r(), r(), r(), r() * TAU, 0.3 + r() * 0.7]); }, [n, seed]);
  const mesh = useMemo(() => new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), n), [n, c]);
  const o = new THREE.Object3D(), cp = camera.position;
  base.forEach(([x0, y0, z0, ph, sp], i) => { const x = box[0][0] + (box[1][0] - box[0][0]) * ((x0 + Math.sin(t * 0.15 * sp + ph) * 0.03 + 1) % 1), y = box[0][1] + (box[1][1] - box[0][1]) * ((y0 + t * 0.02 * sp) % 1), z = box[0][2] + (box[1][2] - box[0][2]) * z0;
    const d = Math.hypot(x - cp.x, y - cp.y, z - cp.z); const k = size * (0.6 + 0.6 * Math.abs(Math.sin(t * 1.3 * sp + ph))) * sstep(1.6, 2.6, d);
    o.position.set(x, y, z); o.scale.set(k, k, k); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ================================================================== CANYON
const C_LOOK: Look = { sun: [-0.55, 0.62, -0.56], lit: [1.12, 0.93, 0.68], shd: [0.17, 0.21, 0.4], bnc: [0.26, 0.12, 0.05], sat: 1.18, sunC: "#ffb860", haze: "#a8684a", deep: "#1c4a7c", hazeD: 0.006, hazeMax: 0.45, deepY: 72, deepK: 0.62 };
const WALL_TOP = 30, WALL_BOT = -60, FLOOR_Y = -58;
// canyon plan: a narrow gorge (half width 12 m) at the bridge, opening into a wide basin with the waterfall at -z
const wallX = (z: number) => 15 + 19 * sstep(-14, -44, z) + 3 * sstep(30, 60, z);
const backZ = (x: number) => -72 + 0.0055 * x * x;
const sideTop = (z: number) => 27 + 3 * Math.sin(z * 0.07 + 1) + 2 * Math.sin(z * 0.19) - 8 * sstep(-30, -60, z);
const backTop = (x: number) => 13 + 2.5 * Math.sin(x * 0.11) + 1.5 * Math.sin(x * 0.31 + 2) - 3.5 * Math.exp(-((x - 16) ** 2) / 30) + 6 * sstep(30, 50, Math.abs(x));
const FALL_X = 16;

// --- painted rock wall texture (tiles along the wall; rows are fixed heights: top of texture = wall top)
const WW = 2048, WH = 4096;
const STRATA = ["#8e3222", "#b8602c", "#a2441f", "#cf8a4a", "#7a2a1e", "#bd7034", "#983a20", "#d49a58", "#6a2e2a", "#ac5228", "#863420", "#c27a3c", "#5e2a2c", "#9c4424"];
const wallTex = () => tex(WW, WH, (g) => blurred(g, WW, WH, 0.8, (q) => {
  const r = rng(91);
  q.fillStyle = vgrad(q, 0, WH, [[0, "#b0603a"], [0.5, "#8a4030"], [1, "#4a2a34"]]) as any; q.fillRect(0, 170, WW, WH);
  // strata bands, each with a wavy top line, ink edge, lit lip and an overhang shadow
  let y = 190; let k = 0; const bands: { y: number; h: number; f: (x: number) => number; hard: boolean }[] = [];
  while (y < WH + 40) { const h = 40 + r() * 190, f = wave(WW, 200 + k, 6 + r() * 14); bands.push({ y, h, f, hard: r() < 0.45 }); y += h; k++; }
  bands.forEach((b, i) => {
    const c0 = STRATA[i % STRATA.length], c1 = mixc(c0, "#2a1420", 0.15 + 0.35 * (b.y / WH));
    q.beginPath(); q.moveTo(0, WH); for (let x = 0; x <= WW; x += 8) q.lineTo(x, b.y + b.f(x)); q.lineTo(WW, WH); q.closePath();
    q.fillStyle = vgrad(q, b.y - 20, b.y + b.h + 20, [[0, mixc(c1, "#ffd9a0", 0.12)], [0.5, c1], [1, mixc(c1, "#1a0c18", 0.3)]]) as any; q.fill();
    // inner texture: blocks, pebbles, hatch
    for (let n = 0; n < b.h * WW / 1800; n++) { const x = r() * WW, yy = b.y + r() * b.h, w = 8 + r() * 46, hh = 3 + r() * 10;
      q.fillStyle = r() < 0.5 ? "rgba(255,210,160,0.10)" : "rgba(40,10,20,0.14)"; wrapX(WW, x, w, (xx) => { ell(q, xx, yy, w, hh, (r() - 0.5) * 0.2); q.fill(); }); }
    if (b.hard) {           // a harder layer that sticks out: bright lip + dark undercut below it
      q.strokeStyle = "rgba(255,214,150,0.55)"; q.lineWidth = 5; q.beginPath(); for (let x = 0; x <= WW; x += 8) (x ? q.lineTo(x, b.y + b.f(x) + 3) : q.moveTo(x, b.y + b.f(x) + 3)); q.stroke();
      const nb = bands[i + 1]; if (nb) { q.beginPath(); for (let x = 0; x <= WW; x += 8) (x ? q.lineTo(x, nb.y + nb.f(x)) : q.moveTo(x, nb.y + nb.f(x))); for (let x = WW; x >= 0; x -= 8) q.lineTo(x, nb.y + nb.f(x) + 26);
        q.closePath(); q.fillStyle = "rgba(30,8,24,0.45)"; q.fill(); }
    }
    q.strokeStyle = "rgba(46,18,18,0.9)"; q.lineWidth = 3; q.beginPath(); for (let x = 0; x <= WW; x += 8) (x ? q.lineTo(x, b.y + b.f(x)) : q.moveTo(x, b.y + b.f(x))); q.stroke();
  });
  // vertical joints / cracks with ink, desert-varnish streaks
  for (let i = 0; i < 70; i++) { const x0 = r() * WW, y0 = 200 + r() * (WH - 300), l = 120 + r() * 700;
    q.fillStyle = `rgba(30,10,20,${0.10 + r() * 0.16})`; wrapX(WW, x0, 30, (xx) => { q.beginPath(); q.moveTo(xx - 6 - r() * 10, y0); q.quadraticCurveTo(xx + (r() - 0.5) * 30, y0 + l * 0.5, xx - 2, y0 + l); q.lineTo(xx + 3, y0 + l); q.quadraticCurveTo(xx + 14, y0 + l * 0.4, xx + 8 + r() * 10, y0); q.closePath(); q.fill(); }); }
  for (let i = 0; i < 90; i++) { let x = r() * WW, yy = 200 + r() * (WH - 300); const l = 60 + r() * 380; q.strokeStyle = "rgba(40,16,18,0.75)"; q.lineWidth = 2 + r() * 2;
    wrapX(WW, x, 40, (xx) => { q.beginPath(); q.moveTo(xx, yy); let cx = xx, cy = yy; for (let s = 0; s < 6; s++) { cx += (r() - 0.5) * 26; cy += l / 6; q.lineTo(cx, cy); } q.stroke(); });
    x += 4; q.strokeStyle = "rgba(255,200,150,0.18)"; q.lineWidth = 2; wrapX(WW, x, 40, (xx) => { q.beginPath(); q.moveTo(xx + 3, yy); q.lineTo(xx + 5, yy + l * 0.5); q.stroke(); }); }
  // wind-carved hollows and small caves (dark inside, lit lip on top, ink rim), boulders resting on ledges
  for (let i = 0; i < 12; i++) { const x = r() * WW, yy = 400 + r() * 3000, w = 40 + r() * 110, h = w * (0.3 + r() * 0.25), sk = (r() - 0.5) * 0.5;
    wrapX(WW, x, w + 10, (xx) => { q.beginPath(); for (let k = 0; k <= 16; k++) { const a = k / 16 * TAU, kk = 0.8 + vnoise(k, i, 3) * 0.4; q.lineTo(xx + Math.cos(a) * w * kk, yy + Math.sin(a) * h * kk * (Math.sin(a) > 0 ? 0.7 : 1.1)); } q.closePath(); q.fillStyle = vgrad(q, yy - h, yy + h, [[0, "#1e0c16"], [1, "#4a2228"]]) as any; q.fill(); q.lineWidth = 3; q.strokeStyle = INK; q.stroke();
      q.strokeStyle = "rgba(255,210,150,0.5)"; q.lineWidth = 4; q.beginPath(); q.ellipse(xx, yy - 3, w, h, 0, Math.PI * 1.1, Math.PI * 1.9); q.stroke(); }); }
  bands.forEach((b, i) => { if (!b.hard || b.y > WH - 300) return; for (let n = 0; n < 5; n++) { const x = r() * WW, s0 = 6 + r() * 12, yy = b.y + b.f(x) - s0 * 0.6;
    wrapX(WW, x, s0 * 2, (xx) => { ell(q, xx, yy, s0 * 1.3, s0 * 0.8); inked(q, mixc(STRATA[(i + 3) % STRATA.length], "#2a1018", 0.35), 2); ell(q, xx - s0 * 0.3, yy - s0 * 0.3, s0 * 0.5, s0 * 0.25); q.fillStyle = "rgba(255,220,170,0.2)"; q.fill(); }); } });
  // moss on some ledges + drips, hanging vines, clinging bushes
  bands.forEach((b, i) => { if (i % 3 !== 1 || b.y > WH - 200) return;
    for (let x = 0; x < WW; x += 10 + r() * 30) { if (vnoise(x / 180, i, 7) < 0.45) continue; const yy = b.y + b.f(x), s = 10 + r() * 22;
      wrapX(WW, x, s, (xx) => { ell(q, xx, yy - s * 0.2, s, s * 0.55); q.fillStyle = r() < 0.5 ? "#3e6a2c" : "#55823a"; q.fill(); ell(q, xx - s * 0.2, yy - s * 0.45, s * 0.55, s * 0.28); q.fillStyle = "rgba(190,220,110,0.55)"; q.fill(); });
      if (r() < 0.25) { const l = 20 + r() * 90; q.strokeStyle = "rgba(60,100,40,0.8)"; q.lineWidth = 3; wrapX(WW, x, 10, (xx) => { q.beginPath(); q.moveTo(xx, yy); q.quadraticCurveTo(xx + 4, yy + l * 0.5, xx + (r() - 0.5) * 8, yy + l); q.stroke(); }); } } });
  for (let i = 0; i < 46; i++) { const x = r() * WW, y0 = 220 + r() * 2600, l = 160 + r() * 620, sw = (r() - 0.5) * 60;
    wrapX(WW, x, 80, (xx) => { q.strokeStyle = "#24401e"; q.lineWidth = 4; q.beginPath(); q.moveTo(xx, y0); q.bezierCurveTo(xx + sw, y0 + l * 0.3, xx - sw, y0 + l * 0.7, xx + sw * 0.3, y0 + l); q.stroke();
      for (let s = 0; s < l / 22; s++) { const u = (s * 22) / l, px = xx + sw * Math.sin(u * 3) * 0.6, py = y0 + u * l; q.fillStyle = s % 3 === 0 ? "#6a9a44" : s % 3 === 1 ? "#3f7032" : "#82b052";
        ell(q, px + (s % 2 ? 9 : -9), py, 11, 5, s % 2 ? 0.7 : -0.7); q.fill(); } }); }
  for (let i = 0; i < 40; i++) { const x = r() * WW, yy = 260 + r() * 2900, s = 16 + r() * 30;
    wrapX(WW, x, s * 3, (xx) => { q.fillStyle = "rgba(20,8,12,0.5)"; ell(q, xx, yy + s * 0.3, s * 0.5, s * 0.18); q.fill();
      for (let k2 = 0; k2 < 22; k2++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.6, l = s * (0.6 + r() * 0.9), ex = xx + Math.cos(a) * l, ey = yy + Math.sin(a) * l * 0.8 + l * 0.25;
        q.beginPath(); q.moveTo(xx, yy + s * 0.25); q.quadraticCurveTo((xx + ex) / 2 + Math.sin(a) * 6, (yy + ey) / 2 - 4, ex, ey); q.quadraticCurveTo((xx + ex) / 2 - Math.sin(a) * 6, (yy + ey) / 2 + 4, xx, yy + s * 0.25);
        q.fillStyle = k2 % 3 === 0 ? "#2f5a26" : k2 % 3 === 1 ? "#477e34" : "#6a9e42"; q.fill(); }
      q.fillStyle = "rgba(210,235,130,0.5)"; for (let k2 = 0; k2 < 5; k2++) { ell(q, xx + (r() - 0.5) * s, yy - r() * s * 0.6, 4, 2, r()); q.fill(); } }); }
  // damp, darker, bluer depths
  q.fillStyle = vgrad(q, 2400, WH, [[0, "rgba(20,40,70,0)"], [1, "rgba(20,40,70,0.55)"]]) as any; q.fillRect(0, 2400, WW, WH - 2400);
  for (let i = 0; i < 40; i++) { const x = r() * WW, yy = 2600 + r() * 1300; q.fillStyle = "rgba(60,110,70,0.35)"; wrapX(WW, x, 60, (xx) => { ell(q, xx, yy, 30 + r() * 60, 10 + r() * 16); q.fill(); }); }
  // grassy rim: soil band, roots, grass + small trees against the sky, transparent above
  const rim = wave(WW, 17, 22);
  q.globalCompositeOperation = "destination-out"; q.beginPath(); q.moveTo(0, 0); for (let x = 0; x <= WW; x += 8) q.lineTo(x, 150 + rim(x)); q.lineTo(WW, 0); q.closePath(); q.fill(); q.globalCompositeOperation = "source-over";
  q.beginPath(); q.moveTo(0, 230); for (let x = 0; x <= WW; x += 8) q.lineTo(x, 150 + rim(x)); q.lineTo(WW, 230); q.closePath(); q.fillStyle = vgrad(q, 130, 230, [[0, "#3c5a2a"], [0.5, "#5a3a26"], [1, "rgba(90,50,30,0)"]]) as any; q.fill();
  for (let x = 0; x < WW; x += 5) { const yy = 152 + rim(x), l = 10 + r() * 26; q.strokeStyle = r() < 0.5 ? "#4f7a32" : "#6f9a3e"; q.lineWidth = 3; q.beginPath(); q.moveTo(x, yy + 4); q.lineTo(x + (r() - 0.5) * 10, yy - l); q.stroke(); }
  for (let i = 0; i < 9; i++) { const x = r() * WW, yy = 150 + rim(x), h = 60 + r() * 70;
    wrapX(WW, x, 60, (xx) => { q.strokeStyle = "#3a2a20"; q.lineWidth = 6; q.beginPath(); q.moveTo(xx, yy + 6); q.lineTo(xx + (r() - 0.5) * 10, yy - h * 0.6); q.stroke();
      for (let k2 = 0; k2 < 7; k2++) { ell(q, xx + (r() - 0.5) * 50, yy - h * 0.55 - r() * h * 0.45, 18 + r() * 14, 13 + r() * 8); inked(q, k2 % 2 ? "#3e6a2e" : "#55883a", 2.5); } }); }
  for (let x = 0; x < WW; x += 14) { const yy = 152 + rim(x); if (r() < 0.6) { const l = 30 + r() * 120; q.strokeStyle = "rgba(50,70,30,0.8)"; q.lineWidth = 2.5; q.beginPath(); q.moveTo(x, yy + 20); q.quadraticCurveTo(x + 6, yy + l * 0.6, x - 3, yy + 20 + l); q.stroke(); } }
}), true);
// tileable rock detail (multiplied in the shader: cracks, speckle, small blocks)
const detTex = () => { const t = tex(1024, 1024, (g) => { const r = rng(13), S = 1024;
  const img = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = 0.35 * fbm(x / 64, y / 64, 3, 4, 16) + 0.15 * vnoise(x / 6, y / 6, 9, S / 6) + 0.35; const c = Math.round(Math.min(1, v) * 255); const o = (y * S + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = c; img.data[o + 3] = 255; }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 70; i++) { let x = r() * S, y = r() * S; g.strokeStyle = `rgba(0,0,0,${0.25 + r() * 0.3})`; g.lineWidth = 1.5 + r() * 2;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.beginPath(); g.moveTo(x + dx, y + dy); let cx = x + dx, cy = y + dy; const a0 = r() * TAU; for (let s = 0; s < 8; s++) { cx += Math.cos(a0 + (r() - 0.5)) * 14; cy += Math.sin(a0 + (r() - 0.5)) * 14; g.lineTo(cx, cy); } g.stroke(); } x++; y++; }
}); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// --- sky dome + far mesas
const cSky = () => tex(1024, 1024, (g) => {
  g.fillStyle = vgrad(g, 0, 1024, [[0, "#14294e"], [0.18, "#24497a"], [0.33, "#4f78a0"], [0.42, "#b59a8a"], [0.47, "#eab278"], [0.5, "#ffd08a"], [1, "#ffd08a"]]); g.fillRect(0, 0, 1024, 1024);
  const r = rng(8);
  blurred(g, 1024, 1024, 2, (q) => { for (let i = 0; i < 30; i++) { const y = 250 + r() * 230, x = r() * 1024, w = 50 + r() * 160, h = 6 + r() * 14;
    wrapX(1024, x, w * 1.3, (xx) => { ell(q, xx, y, w, h); q.fillStyle = `rgba(120,90,120,${0.35 + r() * 0.25})`; q.fill(); ell(q, xx - w * 0.1, y + h * 0.35, w * 0.9, h * 0.55); q.fillStyle = `rgba(255,${170 + r() * 50 | 0},120,${0.55 + r() * 0.3})`; q.fill(); }); } });
}, true);
const FAR_W = 4096, FAR_H = 1536;   // R 130, y -24..56 (80 m): row = (56 - y) * 19.2
const cFar = () => tex(FAR_W, FAR_H, (g) => blurred(g, FAR_W, FAR_H, 2, (q) => {
  const ry = (y: number) => (56 - y) * (FAR_H / 80);
  // flat-topped mesas and buttes with steep eroded flanks, three depths, rim-lit by the low sun
  const layers: [number, number, number, string, string, number, number][] = [[24, 26, 6, "#6a4e70", "#ffc488", 0.2, 7], [16, 24, 8, "#4e3654", "#ffad6a", 0.12, 11], [8, 20, 10, "#3a2a44", "#f49a5c", 0.05, 15]];
  layers.forEach(([base, amp, jag, c, rimc, hz, P], li) => {
    const H = (x: number) => { const u = (x / FAR_W) * P; const n = fbm(u, li * 3.1, 400 + li, 3, P); const v = sstep(0.42, 0.58, n);
      return base + amp * v + jag * (fbm(u * 6, li + 9, 450 + li, 3, P * 6) - 0.5) * (0.4 + 0.6 * (1 - v)) + 1.5 * v * (vnoise(u * 20, li, 77, P * 20) - 0.5); };
    const hs: number[] = []; for (let x = 0; x <= FAR_W; x += 4) hs.push(H(x));
    const pts: number[][] = [[0, FAR_H]]; hs.forEach((h, i) => pts.push([i * 4, ry(h)])); pts.push([FAR_W, FAR_H]);
    poly(q, pts); q.fillStyle = vgrad(q, ry(base + amp), ry(-22), [[0, c], [0.45, mixc(c, "#a87478", 0.3)], [1, mixc(c, "#c89488", 0.55)]]) as any; q.fill();
    q.save(); poly(q, pts); q.clip(); const r = rng(500 + li);
    for (let k = 0; k < 220; k++) { const gx = r() * FAR_W, y0 = ry(H(gx)) + 4, l = 40 + r() * 260, w = 3 + r() * 9; q.fillStyle = r() < 0.6 ? "rgba(25,10,30,0.16)" : "rgba(255,200,150,0.10)";
      q.beginPath(); q.moveTo(gx - w, y0); q.lineTo(gx + w, y0); q.lineTo(gx + w * 0.2, y0 + l); q.closePath(); q.fill(); }
    q.fillStyle = vgrad(q, ry(base + amp), ry(base), [[0, "rgba(255,190,130,0.20)"], [1, "rgba(255,190,130,0)"]]) as any; q.fillRect(0, 0, FAR_W, ry(base));
    q.restore();
    // rim light along the silhouette: strong on the mesa tops, thin on the flanks
    for (let i = 0; i < hs.length - 1; i++) { const slope = Math.abs(hs[i + 1] - hs[i]); q.fillStyle = rimc; q.globalAlpha = slope < 0.25 ? 0.95 : 0.4; q.fillRect(i * 4, ry(hs[i]), 4.5, slope < 0.25 ? 5 : 2.5); }
    q.globalAlpha = 1;
    q.fillStyle = vgrad(q, ry(base + amp), ry(-22), [[0, "rgba(220,150,120,0)"], [0.6, `rgba(200,130,110,${hz})`], [1, `rgba(170,110,110,${hz + 0.25})`]]) as any; q.fillRect(0, 0, FAR_W, FAR_H);
  });
  const r = rng(71); q.strokeStyle = "#3a2430"; q.lineWidth = 3;
  for (let i = 0; i < 26; i++) { const x = r() * FAR_W, y = ry(52 + r() * 3), s = 5 + r() * 7; q.beginPath(); q.moveTo(x - s, y); q.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y); q.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y); q.stroke(); }
  q.fillStyle = vgrad(q, ry(5), FAR_H, [[0, "rgba(70,70,120,0)"], [1, "rgba(30,50,90,0.9)"]]) as any; q.fillRect(0, ry(5), FAR_W, FAR_H);
}), true);
// --- canyon floor far below: river, gravel bars, tiny trees, plunge pool (disc R 80)
const cFloor = () => tex(2048, 2048, (g) => {
  const S = 2048, C = S / 2, ppu = S / 160, r = rng(41);
  const P = (x: number, z: number): [number, number] => [C + x * ppu, C + z * ppu];
  g.fillStyle = "#4a4a3a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "#3e5a34" : "#5a4a36"; ell(g, r() * S, r() * S, 4 + r() * 12, 3 + r() * 8); g.fill(); }
  const riverX = (z: number) => 2 * Math.sin(z * 0.05) + (z < -40 ? (FALL_X - 2) * sstep(-40, -66, z) : 0);
  g.lineCap = "round";
  [[14, "#6a6a52"], [9, "#2c6a78"], [6, "#3a8a92"], [2.2, "#8ad0d0"]].forEach(([w, c]) => { g.strokeStyle = c as string; g.lineWidth = (w as number) * ppu; g.beginPath();
    for (let z = 80; z >= -66; z -= 2) { const [x, y] = P(riverX(z), z); z === 80 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); });
  const [px, py] = P(FALL_X, -64); radial(g, px, py, 16 * ppu, "rgba(140,230,230,0.9)"); radial(g, px, py, 8 * ppu, "rgba(255,255,255,0.9)");
  for (let i = 0; i < 400; i++) { const z = 80 - r() * 146, [x, y] = P(riverX(z) + (r() - 0.5) * 5, z); g.fillStyle = "rgba(255,255,255,0.6)"; ell(g, x, y, 3 + r() * 6, 1.5); g.fill(); }
  for (let i = 0; i < 700; i++) { const z = 80 - r() * 150, side = r() < 0.5 ? -1 : 1, x = riverX(z) + side * (6 + r() * 10); const [qx, qy] = P(x, z); ell(g, qx, qy, 6 + r() * 10, 5 + r() * 8); inked(g, r() < 0.5 ? "#2e5a2a" : "#467a34", 1.5); }
});
// --- falling water streaks (scrolled in the shader)
const waterTex = () => { const t = tex(256, 1024, (g) => { const r = rng(19); g.fillStyle = "#000"; g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 220; i++) { const x = r() * 256, y = r() * 1024, l = 60 + r() * 400, w = 1 + r() * 5; const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, `rgba(255,255,255,${0.4 + r() * 0.6})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; for (const dy of [-1024, 0, 1024]) for (const dx of [-256, 0, 256]) g.fillRect(x + dx, y + dy, w, l); } });
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const WATER_FS = `uniform sampler2D map; uniform float t; uniform float sp; uniform vec3 deepC; uniform vec3 hazeC; uniform float hazeD; uniform float deepY; uniform float opa;
varying vec2 vUv; varying vec3 vW;
void main(){
  float a1 = texture2D(map, vec2(vUv.x * 2.0, vUv.y * 1.5 + t * sp)).r, a2 = texture2D(map, vec2(vUv.x * 3.1 + 0.37, vUv.y * 2.3 + t * sp * 1.6)).r;
  float s = clamp(a1 * 0.7 + a2 * 0.6, 0.0, 1.0);
  float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
  vec3 c = mix(vec3(0.16, 0.36, 0.48), vec3(1.0, 0.98, 0.93), 0.35 + 0.65 * s);
  c = mix(c, c * vec3(1.15, 1.0, 0.8), smoothstep(0.6, 1.0, vUv.y));
  float dist = length(cameraPosition - vW); float h = 1.0 - exp(-dist * hazeD); float deep = clamp(-vW.y / deepY, 0.0, 1.0);
  c = mix(c, mix(hazeC, deepC, deep), clamp(h * 0.45 + deep * 0.55, 0.0, 0.9));
  gl_FragColor = vec4(c, edge * (0.55 + 0.45 * s) * opa);
  #include <colorspace_fragment>
}`;
const WATER_VS = `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

// --- canyon props (cards)
const CB = 1010;
const card = (draw: (q: G, r: () => number) => void, seed: number, w = 512, h = 1024) => tex(w, h, (g) => blurred(g, w, h, 0.8, (q) => draw(q, rng(seed))));
const C_PDRAW: Record<string, (q: G, r: () => number) => void> = {
  vines: (q, r) => { for (let k = 0; k < 7; k++) { const x = 60 + r() * 390, l = 500 + r() * 480, sw = (r() - 0.5) * 70;
    q.strokeStyle = "#1f3a1c"; q.lineWidth = 5; q.beginPath(); q.moveTo(x, 0); q.bezierCurveTo(x + sw, l * 0.3, x - sw, l * 0.7, x + sw * 0.4, l); q.stroke();
    for (let s = 0; s < l / 24; s++) { const u = (s * 24) / l, px = x + sw * Math.sin(u * 3) * 0.55, py = u * l; q.beginPath(); q.ellipse(px + (s % 2 ? 12 : -12), py, 15, 7, s % 2 ? 0.6 : -0.6, 0, TAU);
      inked(q, s % 3 === 0 ? "#6aa04a" : s % 3 === 1 ? "#43803a" : "#88b85a", 1.5); } }
    q.globalCompositeOperation = "destination-out"; q.fillStyle = vgrad(q, 0, 140, [[0, "rgba(0,0,0,1)"], [1, "rgba(0,0,0,0)"]]) as any; q.fillRect(0, 0, 512, 140); q.globalCompositeOperation = "source-over"; },
  bush: (q, r) => { const blobs = Array.from({ length: 14 }, () => [256 + (r() - 0.5) * 380, CB - 60 - r() * 220, 50 + r() * 40]);
    blobs.forEach(([x, y, s]) => { q.beginPath(); q.arc(x, y, s + 4, 0, TAU); q.fillStyle = INK; q.fill(); });
    blobs.forEach(([x, y, s]) => { q.beginPath(); q.arc(x, y + 6, s, 0, TAU); q.fillStyle = "#2f5a2a"; q.fill(); });
    blobs.forEach(([x, y, s]) => { q.beginPath(); q.arc(x - s * 0.15, y - s * 0.12, s * 0.75, 0, TAU); q.fillStyle = "#4f8a3a"; q.fill(); });
    blobs.forEach(([x, y, s]) => { q.beginPath(); q.arc(x - s * 0.35, y - s * 0.35, s * 0.32, 0, TAU); q.fillStyle = "#9ac85a"; q.fill(); });
    for (let k = 0; k < 9; k++) { q.beginPath(); q.arc(256 + (r() - 0.5) * 300, CB - 80 - r() * 200, 9, 0, TAU); inked(q, ["#ffd04a", "#ff7a5a", "#fff0c0"][k % 3], 2); } },
  fern: (q, r) => { for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + (k - 5) * 0.25, l = 300 + r() * 160; const ex = 256 + Math.cos(a) * l, ey = CB + Math.sin(a) * l;
    q.strokeStyle = "#1e3a20"; q.lineWidth = 6; q.beginPath(); q.moveTo(256, CB); q.quadraticCurveTo(256 + Math.cos(a) * l * 0.5, CB + Math.sin(a) * l * 0.7 - 40, ex, ey); q.stroke();
    for (let s = 1; s < 12; s++) { const u = s / 12, px = 256 + (ex - 256) * u, py = CB + (ey - CB) * u - Math.sin(u * Math.PI) * 40; q.fillStyle = s % 2 ? "#3f8a3e" : "#62ac4c";
      q.beginPath(); q.ellipse(px, py, 32 * (1 - u * 0.6), 8, a + 1.2, 0, TAU); q.fill(); q.beginPath(); q.ellipse(px, py, 32 * (1 - u * 0.6), 8, a - 1.2, 0, TAU); q.fill(); } } },
  pine: (q, r) => { q.beginPath(); q.rect(240, 600, 32, CB - 600); inked(q, "#4a2e1e", 4);
    for (let k = 0; k < 7; k++) { const y = 140 + k * 100, w = 90 + k * 34; q.beginPath(); q.moveTo(256, y - 80); q.quadraticCurveTo(256 + w * 0.4, y, 256 + w, y + 70); q.lineTo(256 - w, y + 70); q.quadraticCurveTo(256 - w * 0.4, y, 256, y - 80); q.closePath();
      inked(q, vgrad(q, y - 80, y + 70, [[0, "#3f7a40"], [1, "#1e4a2e"]]), 4); q.fillStyle = "rgba(255,190,110,0.32)"; q.beginPath(); q.moveTo(256, y - 76); q.quadraticCurveTo(256 - w * 0.4, y, 256 - w + 6, y + 64); q.lineTo(256 - w * 0.4, y + 64); q.closePath(); q.fill(); } },
};
const birdTex = (up: boolean) => tex(128, 64, (g) => { g.strokeStyle = "#2a1a1e"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath();
  if (up) { g.moveTo(10, 14); g.quadraticCurveTo(40, 24, 64, 40); g.quadraticCurveTo(88, 24, 118, 14); } else { g.moveTo(10, 46); g.quadraticCurveTo(36, 26, 64, 36); g.quadraticCurveTo(92, 26, 118, 46); }
  g.stroke(); g.fillStyle = "#2a1a1e"; g.beginPath(); g.ellipse(64, 38, 10, 6, 0, 0, TAU); g.fill(); });
const rainbowTex = () => tex(512, 256, (g) => blurred(g, 512, 256, 5, (q) => { const cols = ["#ff4a4a", "#ff9a3a", "#ffe24a", "#5ad05a", "#4aa0ff", "#8a5aff"];
  cols.forEach((c, i) => { q.strokeStyle = c; q.lineWidth = 10; q.beginPath(); q.arc(256, 256, 220 - i * 10, Math.PI, TAU); q.stroke(); });
  q.globalCompositeOperation = "destination-in"; const gr = q.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.3, "rgba(0,0,0,1)"); gr.addColorStop(0.7, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = gr; q.fillRect(0, 0, 512, 256); }));
// --- wood + rope textures for the bridge
const woodTex = () => tex(1024, 1024, (g) => { const r = rng(27);
  const tones = ["#a8703e", "#8e5a32", "#b47c46", "#9a6436"];
  tones.forEach((c, k) => { const x0 = k * 256; g.fillStyle = vgrad(g, 0, 1024, [[0, c], [0.5, mixc(c, "#ffd9a0", 0.12)], [1, mixc(c, "#3a2010", 0.2)]]) as any; g.fillRect(x0, 0, 256, 1024);
    for (let i = 0; i < 26; i++) { const x = x0 + 10 + r() * 236; g.strokeStyle = `rgba(${60 + r() * 30 | 0},30,14,${0.25 + r() * 0.35})`; g.lineWidth = 1.5 + r() * 2.5; g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= 1024; y += 32) g.lineTo(x + Math.sin(y * 0.01 + i) * 6 + (r() - 0.5) * 2, y); g.stroke(); }
    for (let i = 0; i < 3; i++) { const x = x0 + 40 + r() * 176, y = r() * 1024; ell(g, x, y, 12 + r() * 8, 26 + r() * 10); g.fillStyle = "#4a2a16"; g.fill(); ell(g, x, y, 5, 12); g.fillStyle = "#2a160c"; g.fill();
      g.strokeStyle = "rgba(60,30,14,0.5)"; g.lineWidth = 2; for (let s = 1; s < 4; s++) { ell(g, x, y, 12 + s * 9, 30 + s * 16); g.stroke(); } }
    g.fillStyle = "rgba(255,220,170,0.35)"; g.fillRect(x0 + 6, 0, 10, 1024); g.fillStyle = "rgba(40,20,10,0.45)"; g.fillRect(x0 + 238, 0, 18, 1024);
    for (let y = 70 + r() * 80; y < 1024; y += 300 + r() * 200) { g.fillStyle = "#5a5a60"; [x0 + 90, x0 + 166].forEach((nx) => { g.beginPath(); g.arc(nx, y, 9, 0, TAU); g.fill(); }); }   // nails
  }); });
const ropeTex = () => tex(256, 64, (g) => { g.fillStyle = "#c8a46a"; g.fillRect(0, 0, 256, 64); g.strokeStyle = "#7a5a32"; g.lineWidth = 7;
  for (let x = -64; x < 320; x += 22) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 40, 0); g.stroke(); } g.strokeStyle = "rgba(255,240,200,0.5)"; g.lineWidth = 3;
  for (let x = -60; x < 320; x += 22) { g.beginPath(); g.moveTo(x, 56); g.lineTo(x + 30, 6); g.stroke(); } }, true);

// --- geometry builders
const wallD = (s: number, y: number, seed: number, yt: number) => {
  const strata = Math.floor(y / 2.6 + vnoise(s * 0.05, 0, seed) * 1.5); const step = (hash(strata, 0, seed) - 0.5) * 1.1;
  return (fbm(s * 0.045, y * 0.035, seed, 4) - 0.5) * 9 + (fbm(s * 0.16, y * 0.12, seed + 5, 3) - 0.5) * 2.6 + step - 2.2 * sstep(yt - 3, yt, y); };
// rock wall ribbon along a path; pushed by buttress noise and stepped strata ledges; uv u by length, v by height
const UV_BOT = -30;
const wallRibbon = (path: (s: number) => [number, number], inward: (s: number) => [number, number], s0: number, s1: number, top: (s: number) => number, seed: number, ns = 220, nv = 110, tile = 30) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= ns; i++) { const s = s0 + (s1 - s0) * (i / ns); const [px, pz] = path(s), [nx, nz] = inward(s), yt = top(s);
    for (let j = 0; j <= nv; j++) { const v = j / nv, y = WALL_BOT + (yt - WALL_BOT) * v;
      const d = wallD(s, y, seed, yt);
      pos.push(px + nx * d, y, pz + nz * d); uv.push((s - s0) / tile, (y - UV_BOT) / (yt - UV_BOT)); }
  }
  for (let i = 0; i < ns; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
};
// cast shadows from the canyon walls (march toward the sun through the rock volume)
const solid = (x: number, y: number, z: number) => (Math.abs(x) > wallX(z) + 1 && y < sideTop(z)) || (z < backZ(x) + 1 && y < backTop(x));
const bakeShadow = (geo: THREE.BufferGeometry, sun: V3) => { const p = geo.attributes.position as THREE.BufferAttribute; const s = new THREE.Vector3(...sun).normalize(); const sh = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { let occ = 0; for (let k = 4; k < 110; k += 2.5) { if (solid(p.getX(i) + s.x * k, p.getY(i) + s.y * k, p.getZ(i) + s.z * k)) { occ = 1; break; } } sh[i] = occ * 0.92; }
  geo.setAttribute("aSh", new THREE.BufferAttribute(sh, 1)); return geo; };
// lumpy rock (ledges under the bridge anchors, shelf at the waterfall)
const rockGeo = (sx: number, sy: number, sz: number, seed: number, flatTop?: number) => { const g0 = new THREE.IcosahedronGeometry(1, 6); g0.deleteAttribute("uv"); g0.deleteAttribute("normal"); const g = mergeVertices(g0, 1e-4); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + (fbm(x * 1.6 + 3, y * 1.6 + z * 1.3, seed, 4) - 0.5) * 0.55;
    let Y = y * k * sy; if (flatTop !== undefined && Y > flatTop) Y = flatTop + (Y - flatTop) * 0.08; p.setXYZ(i, x * k * sx, Y, z * k * sz); }
  g.computeVertexNormals(); return g; };
// sagging rope tube through points
const ropeGeo = (pts: THREE.Vector3[], r: number) => { const c = new THREE.CatmullRomCurve3(pts); const l = c.getLength(); const g = new THREE.TubeGeometry(c, Math.max(8, Math.round(l * 6)), r, 6, false);
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * l / 0.25, uv.getY(i)); return g; };
const sag = (a: THREE.Vector3, b: THREE.Vector3, d: number, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return new THREE.Vector3().lerpVectors(a, b, u).add(new THREE.Vector3(0, -d * 4 * u * (1 - u), 0)); });

const tagC = (g: THREE.BufferGeometry, c: V3) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute("aC", new THREE.BufferAttribute(a, 3)); return g; };
const BR_X = 13.2;                                  // bridge spans x -13.2..13.2 between the two ledges
const deckY = (x: number) => 0.012 * Math.max(0, Math.abs(x) - 4) ** 2;   // flat where the balls stand, rising to the anchors
const buildBridge = () => {
  const planks: THREE.BufferGeometry[] = [], shells: THREE.BufferGeometry[] = [], posts: THREE.BufferGeometry[] = [], pshell: THREE.BufferGeometry[] = [], ropes: THREE.BufferGeometry[] = [], rshell: THREE.BufferGeometry[] = [];
  const r = rng(5); const PW = 0.3, GAP = 0.055;
  for (let x = -BR_X; x < BR_X; x += PW + GAP) {
    const cx = x + PW / 2, y = deckY(cx), len = 3.7 + (r() - 0.5) * 0.18, yaw = Math.abs(cx) < 3.6 ? (r() - 0.5) * 0.02 : (r() - 0.5) * 0.06, th = 0.075, var_ = Math.floor(r() * 4), voff = r() * 0.4;
    const tilt = Math.atan(0.024 * Math.sign(cx) * Math.max(0, Math.abs(cx) - 4));
    const mk = (w: number, h: number, d: number) => { const b = new THREE.BoxGeometry(w, h, d); b.rotateY(yaw); b.rotateZ(tilt); b.translate(cx, y - th / 2, (r() - 0.5) * 0.06); return b; };
    const b = mk(PW, th, len); const uv = b.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (var_ + uv.getX(i)) / 4, voff + uv.getY(i) * 0.6); planks.push(b);
    shells.push(mk(PW + 0.022, th + 0.02, len + 0.022));
  }
  // stringers under the deck + cross ties
  [-1.55, 1.55].forEach((z) => { const pts = Array.from({ length: 41 }, (_, i) => { const x = -BR_X + (2 * BR_X * i) / 40; return new THREE.Vector3(x, deckY(x) - 0.12, z); });
    ropes.push(tagC(ropeGeo(pts, 0.06), [0, 0, 0])); rshell.push(tagC(ropeGeo(pts, 0.08), [0, 0, 0])); });
  // posts along both sides, hand ropes + lower ropes sagging between them, vertical netting
  const PX: number[] = []; for (let x = -BR_X + 0.1; x <= BR_X; x += 1.65) PX.push(x);
  [-1.92, 1.92].forEach((z) => {
    PX.forEach((x, i) => { const end = i === 0 || i === PX.length - 1, h = end ? 1.75 : 1.12, rad = end ? 0.16 : 0.075, y0 = deckY(x) - 0.25;
      const c = new THREE.CylinderGeometry(rad * 0.9, rad, h + 0.25, 10); const uv = c.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 0.25 + (i % 4) * 0.25, uv.getY(k) * 0.4);
      c.rotateZ((r() - 0.5) * 0.05); c.translate(x, y0 + (h + 0.25) / 2, z); const pc: V3 = [x, 0.6, z]; posts.push(tagC(c, pc));
      const s = new THREE.CylinderGeometry(rad * 0.9 + 0.025, rad + 0.025, h + 0.27, 10); s.translate(x, y0 + (h + 0.25) / 2, z); pshell.push(tagC(s, pc));
      const cap = new THREE.SphereGeometry(rad * 1.15, 10, 6); cap.translate(x, y0 + h + 0.27, z); posts.push(tagC(cap, pc)); const cs = new THREE.SphereGeometry(rad * 1.15 + 0.025, 10, 6); cs.translate(x, y0 + h + 0.27, z); pshell.push(tagC(cs, pc));
      // rope lashing bands
      [0.3, h - 0.05].forEach((hy) => { const t = new THREE.TorusGeometry(rad + 0.02, 0.022, 5, 12); t.rotateX(Math.PI / 2); t.translate(x, y0 + 0.25 + hy, z); ropes.push(tagC(t, pc)); });
    });
    [1.02, 0.52].forEach((hh, li) => { for (let i = 0; i < PX.length - 1; i++) { const a = new THREE.Vector3(PX[i], deckY(PX[i]) + hh, z), b = new THREE.Vector3(PX[i + 1], deckY(PX[i + 1]) + hh, z);
      const pts = sag(a, b, li ? 0.07 : 0.1); const rc: V3 = [(PX[i] + PX[i + 1]) / 2, 0.6, z]; ropes.push(tagC(ropeGeo(pts, li ? 0.022 : 0.032), rc)); rshell.push(tagC(ropeGeo(pts, li ? 0.036 : 0.048), rc)); } });
    for (let i = 0; i < PX.length - 1; i++) for (let k = 1; k < 4; k++) { const x = PX[i] + (PX[i + 1] - PX[i]) * k / 4, top = deckY(x) + 1.02 - 0.1 * 4 * (k / 4) * (1 - k / 4);
      const pts = [new THREE.Vector3(x, top, z), new THREE.Vector3(x, deckY(x) - 0.04, z * 0.985)]; ropes.push(tagC(ropeGeo(pts, 0.012), [(PX[i] + PX[i + 1]) / 2, 0.6, z])); }
  });
  // big anchor cables from the end posts down into the ledge rock
  [-1, 1].forEach((sx) => [-1.92, 1.92].forEach((z) => { const a = new THREE.Vector3(sx * (BR_X - 0.1), deckY(BR_X) + 1.6, z), b = new THREE.Vector3(sx * (BR_X + 2.4), deckY(BR_X) + 0.1, z * 1.35);
    const pts = sag(a, b, 0.12, 8); ropes.push(tagC(ropeGeo(pts, 0.05), [0, 0, 0])); rshell.push(tagC(ropeGeo(pts, 0.068), [0, 0, 0])); }));
  return { planks: mergeGeometries(planks), shells: mergeGeometries(shells), posts: mergeGeometries(posts.map((g) => g.index ? g.toNonIndexed() : g)), pshell: mergeGeometries(pshell.map((g) => g.index ? g.toNonIndexed() : g)),
    ropes: mergeGeometries(ropes.map((g) => g.index ? g.toNonIndexed() : g)), rshell: mergeGeometries(rshell.map((g) => g.index ? g.toNonIndexed() : g)) };
};

const C_CACHE: { T?: any } = {};
const buildCanyon = () => {
  if (C_CACHE.T) return C_CACHE.T;
  DET = detTex();
  const L = C_LOOK, wall = wallTex(), wood = woodTex(), rope = ropeTex(), water = waterTex();
  wall.wrapT = THREE.MirroredRepeatWrapping; wall.needsUpdate = true;
  const wallMat = paintMat(L, { map: wall, detK: 0.85, detS: 7, rim: 0.18, soft: 0.28 });
  const rockMat = paintMat(L, { map: wall, tri: 1 / 30, detK: 0.6, detS: 0.25, rim: 0.2, soft: 0.3, alphaT: 0.0 });
  // left wall (x<0), right wall (x>0), back wall (waterfall amphitheatre), front bend wall
  const sideL = bakeShadow(wallRibbon((s) => [-wallX(s), s], () => [1, 0], 82, -66, (s) => sideTop(s), 11), L.sun);
  const sideR = bakeShadow(wallRibbon((s) => [wallX(s), s], () => [-1, 0], 82, -66, (s) => sideTop(s), 23), L.sun);
  const back = bakeShadow(wallRibbon((s) => [s, backZ(s)], () => [0, 1], -56, 56, (s) => backTop(s), 37, 220, 100), L.sun);
  const front = bakeShadow(wallRibbon((s) => [s, 74 - 0.01 * s * s], () => [0, -1], -26, 26, () => 26, 51, 80, 80), L.sun);
  const B = buildBridge();
  const inkTex = tex(4, 4, (g) => { g.fillStyle = INK; g.fillRect(0, 0, 4, 4); });
  const woodMat = paintMat(L, { map: wood, rim: 0.12, soft: 0.25, alphaT: 0 });
  const ropeMat = paintMat(L, { map: rope, rim: 0.1, soft: 0.4, alphaT: 0, cut: true });
  const postMat = paintMat(L, { map: wood, rim: 0.12, soft: 0.25, alphaT: 0, cut: true });
  const waterMat = (sp: number, opa: number) => new THREE.ShaderMaterial({ vertexShader: WATER_VS, fragmentShader: WATER_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { map: { value: water }, t: { value: 0 }, sp: { value: sp }, deepC: { value: lin(L.deep) }, hazeC: { value: lin(L.haze) }, hazeD: { value: L.hazeD }, deepY: { value: L.deepY }, opa: { value: opa } } });
  const floorMat = paintMat(L, { map: cFloor(), alphaT: 0, soft: 0.3 });
  const props: Record<string, THREE.Texture> = {}; ["vines", "bush", "fern", "pine"].forEach((k, i) => { props[k] = card(C_PDRAW[k], 70 + i * 7); });
  return (C_CACHE.T = { L, sky: cSky(), far: cFar(), sideL, sideR, back, front, wallMat, rockMat, B, woodMat, postMat, ropeMat, postInk: Object.assign(paintMat({ ...L, lit: [1, 1, 1], shd: [1, 1, 1], bnc: [0, 0, 0], sat: 1 }, { map: inkTex, alphaT: 0, cut: true, rim: 0, side: THREE.BackSide })), floorMat, props,
    fall1: waterMat(-0.55, 1), fall2: waterMat(-0.75, 0.9), fallThin: waterMat(-0.6, 0.4), river: waterMat(-0.3, 0.8), birdU: birdTex(true), birdD: birdTex(false), rainbow: rainbowTex(),
    ledgeL: rockGeo(4.2, 3.4, 4.4, 61, 0.42), ledgeR: rockGeo(4.2, 3.4, 4.4, 67, 0.42), shelf: rockGeo(9, 3, 4, 71), knob: rockGeo(2.2, 6, 2.2, 79) });
};

const Bird: React.FC<{ t: number; c: V3; R: number; sp: number; ph: number; s: number; T: any; dy?: number }> = ({ t, c, R, sp, ph, s, T, dy = 0 }) => {
  const a = t * sp + ph; const up = Math.sin(t * 9 + ph * 3) > 0;
  return <sprite position={[c[0] + Math.cos(a) * R, c[1] + Math.sin(a * 0.7) * dy, c[2] + Math.sin(a) * R]} scale={[s, s / 2, s]}><spriteMaterial map={up ? T.birdU : T.birdD} transparent depthWrite={false} fog={false} opacity={0.9} /></sprite>;
};

const Canyon: React.FC<{ t: number }> = ({ t }) => {
  const T = buildCanyon(); const L = T.L as Look;
  [T.fall1, T.fall2, T.fallThin, T.river].forEach((m: THREE.ShaderMaterial) => { m.uniforms.t.value = t; });
  const fallZ = backZ(FALL_X) + 1.6, fallTop = backTop(FALL_X) - 1.4;
  const thinX = -wallX(-24) + 1.4;
  // wall plants: hanging vine curtains and clinging bushes near the bridge, both walls
  const plants = useMemo(() => { const out: { k: string; p: V3; h: number; tint: string; flip: boolean }[] = []; const r = rng(17);
    for (let i = 0; i < 34; i++) { const side = i % 2 ? 1 : -1, z = -24 + r() * 40, h = 5 + r() * 4, top = 1 + r() * 10;
      // hang from the most protruding point of the rock over the card height, so the curtain touches the wall and never floats
      let d = -99; for (let y = top - h; y <= top; y += 0.5) d = Math.max(d, wallD(z, y, side < 0 ? 11 : 23, sideTop(z)));
      out.push({ k: "vines", p: [side * (wallX(z) - d - 0.15), top - h, z], h, tint: side < 0 ? "#8a9ab4" : "#ffe2c0", flip: r() < 0.5 }); }
    return out; }, []);
  return (<group>
    <mesh><sphereGeometry args={[190, 32, 24]} /><meshBasicMaterial map={T.sky} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} /></mesh>
    <Glow p={[-95, 70, -100]} s={150} c="#ffa050" o={0.55} /><Glow p={[-95, 70, -99]} s={45} c="#fff2c8" o={0.9} />
    <Ring map={T.far} R={130} y0={-24} H={80} rep={2} />
    {/* rock masses */}
    <mesh geometry={T.sideL} material={T.wallMat} /><mesh geometry={T.sideR} material={T.wallMat} />
    <mesh geometry={T.back} material={T.wallMat} /><mesh geometry={T.front} material={T.wallMat} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} material={T.floorMat}><circleGeometry args={[80, 96]} /></mesh>
    <mesh geometry={T.ledgeL} material={T.rockMat} position={[-BR_X - 3.2, deckY(BR_X) - 0.42, 0]} />
    <mesh geometry={T.ledgeR} material={T.rockMat} position={[BR_X + 3.2, deckY(BR_X) - 0.42, 0]} />
    <mesh geometry={T.shelf} material={T.rockMat} position={[FALL_X, -14, fallZ - 1]} />
    <mesh geometry={T.knob} material={T.rockMat} position={[-6, -30, -40]} />
    {/* the bridge */}
    <mesh geometry={T.B.planks} material={T.woodMat} /><mesh geometry={T.B.shells} material={inkMat} />
    <mesh geometry={T.B.posts} material={T.postMat} /><mesh geometry={T.B.pshell} material={T.postInk} />
    <mesh geometry={T.B.ropes} material={T.ropeMat} /><mesh geometry={T.B.rshell} material={T.postInk} />
    {/* waterfall: upper tier, spray shelf, lower tier; a thin side fall on the left wall; river below */}
    <mesh position={[FALL_X, (fallTop - 14) / 2, fallZ]} material={T.fall1}><planeGeometry args={[8, fallTop + 14, 1, 1]} /></mesh>
    <mesh position={[FALL_X, (-14 + FLOOR_Y) / 2, fallZ + 1.5]} material={T.fall2}><planeGeometry args={[11, -14 - FLOOR_Y, 1, 1]} /></mesh>
    <mesh position={[thinX, (sideTop(-24) - 2 + FLOOR_Y) / 2, -24]} rotation={[0, Math.PI / 2, 0]} material={T.fallThin}><planeGeometry args={[2.4, sideTop(-24) - 2 - FLOOR_Y, 1, 1]} /></mesh>
    {[-6, -18, -32].map((y, i) => <Puff key={"tf" + i} p={[thinX + 1.5, y + Math.sin(t * 0.3 + i) * 0.5, -24]} s={5 + i * 2} c="#e8f0ff" o={0.35} />)}
    <mesh position={[0, FLOOR_Y + 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={T.river}><planeGeometry args={[6, 150, 1, 1]} /></mesh>
    {Array.from({ length: 9 }, (_, i) => { const u = ((t * 0.04 + i / 9) % 1); return <Puff key={"m" + i} p={[FALL_X + (i % 3 - 1) * 4 + Math.sin(i * 2.3) * 2, -14 + u * 9, fallZ + 3 + (i % 2) * 2]} s={9 + u * 10} c="#c4d0e4" o={0.38 * (1 - u) + 0.08} />; })}
    {Array.from({ length: 7 }, (_, i) => { const u = ((t * 0.03 + i / 7) % 1); return <Puff key={"b" + i} p={[FALL_X + (i % 3 - 1) * 6, FLOOR_Y + 3 + u * 14, fallZ + 6]} s={16 + u * 14} c="#dfeeff" o={0.5 * (1 - u) + 0.1} />; })}
    <mesh position={[FALL_X - 1, -10, fallZ + 9]}><planeGeometry args={[20, 10]} /><meshBasicMaterial map={T.rainbow} transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} /></mesh>
    <Glow p={[FALL_X, -12, fallZ + 4]} s={20} c="#fff4e0" o={0.14} />
    {/* depth haze puffs in the gorge below the bridge */}
    {[[-3, -10, -6], [4, -16, 4], [-2, -24, -14], [3, -30, 8], [0, -38, -24], [-4, -20, 14], [2, -12, -26], [-1, -44, 0]].map(([x, y, z], i) =>
      <Puff key={"h" + i} p={[x + Math.sin(t * 0.1 + i) * 0.6, y, z]} s={16 + (i % 3) * 5} c={y < -25 ? "#5a86b0" : "#a8b8c8"} o={0.28} />)}
    {/* sun shafts across the gorge, gold */}
    {[[-7, 14, -16, -0.42], [-2, 12, -26, -0.38], [-9, 10, -6, -0.45], [3, 16, -38, -0.36]].map(([x, y, z, tl], i) =>
      <Shaft key={i} p={[x, y, z]} w={3 + i * 0.7} h={34} tilt={tl} c="#ffc98a" o={0.22 + 0.05 * Math.sin(t * 0.6 + i)} />)}
    {plants.map((p, i) => <Card key={i} map={T.props[p.k]} pos={p.p} h={p.h} tint={p.tint} flip={p.flip} />)}
    {/* ledge plants at both bridge anchors */}
    {[[-15.2, 0.38, -2.6, "fern", 1.4], [-16.4, 0.38, 2.2, "bush", 1.3], [-17.5, 0.38, -1, "pine", 4.2], [15.0, 0.38, 2.7, "fern", 1.5], [16.6, 0.38, -2.4, "bush", 1.2], [17.6, 0.38, 1.4, "pine", 3.8], [-14.6, 0.38, 2.9, "fern", 1.1], [14.6, 0.38, -2.9, "fern", 1.2]].map(([x, y, z, k, h], i) =>
      <Card key={"l" + i} map={T.props[k as string]} pos={[x as number, y as number, z as number]} h={h as number} tint={(x as number) < 0 ? "#b8c0cc" : "#ffffff"} />)}
    {/* birds circling far below and in the basin air */}
    {Array.from({ length: 11 }, (_, i) => <Bird key={"bd" + i} t={t} T={T} c={[1 + (i % 2) * 2, -14 - (i % 4) * 5, -6 + (i % 3) * 4]} R={4 + i * 1.6} sp={(0.22 + (i % 3) * 0.07) * (i % 2 ? 1 : -1)} ph={i * 1.7} s={1.3} dy={1.5} />)}
    {Array.from({ length: 5 }, (_, i) => <Bird key={"ba" + i} t={t} T={T} c={[-4, 6 + i, -46]} R={8 + i * 3} sp={0.18 + i * 0.03} ph={i * 2.1} s={1.4} dy={2} />)}
    <FogBand R={11} y={-3} h={3} c="#ffc890" o={0.12} t={t} sp={0.004} />
    <MotesE t={t} n={150} box={[[-9, -1, -10], [9, 6, 5]]} c="#ffe2a0" size={0.02} seed={21} />
    <MotesE t={t} n={40} box={[[FALL_X - 6, -16, fallZ], [FALL_X + 6, -4, fallZ + 8]]} c="#dfe8ff" size={0.07} seed={23} />
  </group>);
};

// ================================================================== TREASURE CHAMBER
// key light: the sun shaft from a broken hole in the ceiling onto the pedestal; warm braziers; teal shadow everywhere else
const T_LOOK: Look = { sun: [-0.25, 0.9, -0.35], lit: [0.85, 0.7, 0.46], shd: [0.11, 0.23, 0.27], bnc: [0.14, 0.08, 0.02], sat: 1.18, sunC: "#ffcc70", haze: "#0c262a", deep: "#0c262a", hazeD: 0.05, hazeMax: 0.38, deepY: 100, deepK: 0 };
const T_R = 12, T_H = 10;
const PED: V3 = [-3.2, 0, -6.2];
const TW = 4096, TH = 1640, TPM = TH / T_H;          // wall: 3 repeats around (25.1 m per tile), ~164 px per metre
const ty = (m: number) => TH - m * TPM;
const GOLD = ["#fff2a8", "#ffd34a", "#e8a82a", "#b8741a", "#7a4410"];
const goldGrad = (q: G, y0: number, y1: number) => vgrad(q, y0, y1, [[0, GOLD[0]], [0.3, GOLD[1]], [0.65, GOLD[2]], [1, GOLD[3]]]);
const sparkle = (q: G, x: number, y: number, s: number) => { q.fillStyle = "rgba(255,255,240,0.95)"; q.beginPath(); q.moveTo(x, y - s); q.quadraticCurveTo(x, y, x + s, y); q.quadraticCurveTo(x, y, x, y + s); q.quadraticCurveTo(x, y, x - s, y); q.quadraticCurveTo(x, y, x, y - s); q.fill(); };
const coin = (q: G, x: number, y: number, r: number, tilt: number, rot: number, ink = true) => {
  ell(q, x, y, r, r * tilt, rot); q.fillStyle = GOLD[3]; q.fill(); if (ink) { q.lineWidth = Math.max(1, r * 0.14); q.strokeStyle = "#4a2408"; q.stroke(); }
  ell(q, x, y - r * tilt * 0.12, r * 0.92, r * tilt * 0.85, rot); q.fillStyle = goldGrad(q, y - r, y + r) as any; q.fill();
  ell(q, x, y - r * tilt * 0.12, r * 0.58, r * tilt * 0.52, rot); q.strokeStyle = "rgba(122,68,16,0.7)"; q.lineWidth = Math.max(1, r * 0.1); q.stroke();
  ell(q, x - r * 0.3, y - r * tilt * 0.4, r * 0.28, r * tilt * 0.16, rot); q.fillStyle = "rgba(255,255,230,0.85)"; q.fill(); };
const gem = (q: G, x: number, y: number, s: number, c: string) => {
  poly(q, [[x, y - s], [x + s * 0.8, y - s * 0.2], [x + s * 0.5, y + s * 0.8], [x - s * 0.5, y + s * 0.8], [x - s * 0.8, y - s * 0.2]]); inked(q, c, Math.max(1.5, s * 0.12));
  poly(q, [[x, y - s], [x + s * 0.8, y - s * 0.2], [x, y + s * 0.1], [x - s * 0.8, y - s * 0.2]]); q.fillStyle = "rgba(255,255,255,0.35)"; q.fill();
  ell(q, x - s * 0.3, y - s * 0.45, s * 0.18, s * 0.1); q.fillStyle = "#fff"; q.fill(); };
const GEMC = ["#e8203a", "#20b0e8", "#30d070", "#a040f0", "#ff8a20", "#f04aa0"];
// a mound of coins: dome body + hundreds of coins on its surface + gems + glints
const coinMound = (q: G, cx: number, base: number, w: number, h: number, r: () => number, dens = 1) => {
  q.beginPath(); q.moveTo(cx - w, base); q.bezierCurveTo(cx - w * 0.75, base - h * 0.15, cx - w * 0.45, base - h, cx, base - h); q.bezierCurveTo(cx + w * 0.45, base - h, cx + w * 0.75, base - h * 0.15, cx + w, base); q.closePath();
  inked(q, vgrad(q, base - h, base, [[0, GOLD[1]], [0.5, GOLD[2]], [1, GOLD[3]]]), 4);
  q.save(); q.clip();
  const n = Math.round(w * h * 0.02 * dens);
  for (let i = 0; i < n; i++) { const u = r(), y = base - h * Math.pow(r(), 0.8), half = w * Math.sqrt(Math.max(0, 1 - (base - y) / h)) * 1.05, x = cx + (u * 2 - 1) * half; const s = 7 + r() * 9;
    coin(q, x, y, s, 0.35 + r() * 0.5, (r() - 0.5) * 0.8); }
  q.fillStyle = vgrad(q, base - h, base, [[0, "rgba(255,240,180,0.25)"], [0.6, "rgba(0,0,0,0)"], [1, "rgba(40,20,0,0.35)"]]) as any; q.fillRect(cx - w, base - h, w * 2, h);
  q.restore();
  for (let i = 0; i < Math.round(w * 0.04 * dens); i++) gem(q, cx + (r() - 0.5) * w * 1.3, base - r() * h * 0.7, 7 + r() * 9, GEMC[i % GEMC.length]);
  for (let i = 0; i < 18; i++) coin(q, cx + (r() - 0.5) * w * 2.3, base - 4 - r() * 8, 6 + r() * 7, 0.3 + r() * 0.3, (r() - 0.5) * 0.4);
  for (let i = 0; i < Math.round(w * 0.03); i++) sparkle(q, cx + (r() - 0.5) * w * 1.4, base - r() * h, 8 + r() * 12);
};
const goblet = (q: G, x: number, base: number, s: number, r: () => number) => {
  poly(q, [[x - s * 0.5, base], [x + s * 0.5, base], [x + s * 0.12, base - s * 0.18], [x + s * 0.08, base - s * 0.8], [x - s * 0.08, base - s * 0.8], [x - s * 0.12, base - s * 0.18]]); inked(q, goldGrad(q, base - s, base), 3);
  q.beginPath(); q.moveTo(x - s * 0.55, base - s * 1.6); q.quadraticCurveTo(x - s * 0.55, base - s * 0.75, x, base - s * 0.75); q.quadraticCurveTo(x + s * 0.55, base - s * 0.75, x + s * 0.55, base - s * 1.6); q.closePath(); inked(q, goldGrad(q, base - s * 1.6, base - s * 0.7), 3);
  ell(q, x, base - s * 1.6, s * 0.55, s * 0.14); inked(q, "#7a4410", 3); gem(q, x, base - s * 1.2, s * 0.16, GEMC[Math.floor(r() * 6)]);
  q.fillStyle = "rgba(255,255,230,0.7)"; q.fillRect(x - s * 0.4, base - s * 1.5, s * 0.08, s * 0.6); };
const crown = (q: G, x: number, base: number, s: number, r: () => number) => {
  q.beginPath(); q.moveTo(x - s, base); q.lineTo(x - s, base - s * 0.6); q.lineTo(x - s * 0.6, base - s * 0.25); q.lineTo(x - s * 0.3, base - s * 0.85); q.lineTo(x, base - s * 0.3); q.lineTo(x + s * 0.3, base - s * 0.85); q.lineTo(x + s * 0.6, base - s * 0.25); q.lineTo(x + s, base - s * 0.6); q.lineTo(x + s, base); q.closePath();
  inked(q, goldGrad(q, base - s, base), 3); q.fillStyle = "rgba(120,60,10,0.5)"; q.fillRect(x - s, base - s * 0.22, s * 2, s * 0.08);
  [-0.6, 0, 0.6].forEach((k, i) => gem(q, x + k * s, base - s * 0.12, s * 0.13, GEMC[(i + Math.floor(r() * 6)) % 6]));
  [-1, -0.3, 0.3, 1].forEach((k) => { q.beginPath(); q.arc(x + k * s, base - s * (Math.abs(k) > 0.5 ? 0.62 : 0.88), s * 0.08, 0, TAU); inked(q, "#fff4e0", 2); }); };

// --- wall: masonry, niches with idols, relief panels, glyph friezes, painted mural, coin heaps along the base
const tWall = () => tex(TW, TH, (g) => blurred(g, TW, TH, 0.7, (q) => {
  const r = rng(301);
  q.fillStyle = vgrad(q, 0, TH, [[0, "#2a2a26"], [0.35, "#5a4a36"], [0.75, "#7a6040"], [1, "#5a4630"]]) as any; q.fillRect(0, 0, TW, TH);
  // ashlar blocks in courses (worn edges, chips, cracks), brick grid offset per course
  const course = (y0: number, y1: number, bw: number, c0: string) => { const h = y1 - y0; let row = 0;
    for (let y = y0; y < y1 - 2; y += h) { const off = (row++ % 2) * bw * 0.5; for (let x = -bw + off; x < TW + bw; x += bw) { const w = bw - 6, c = mixc(c0, r() < 0.5 ? "#1a1410" : "#d8b888", r() * 0.18);
      q.beginPath(); q.roundRect(x + 3, y + 3, w, h - 6, 10); q.fillStyle = vgrad(q, y, y + h, [[0, mixc(c, "#ffe0a8", 0.12)], [1, mixc(c, "#000", 0.2)]]) as any; q.fill(); q.lineWidth = 3; q.strokeStyle = "rgba(30,20,12,0.85)"; q.stroke();
      q.fillStyle = "rgba(255,220,160,0.18)"; q.fillRect(x + 8, y + 6, w - 12, 5);
      for (let k = 0; k < 5; k++) { q.fillStyle = r() < 0.5 ? "rgba(20,14,8,0.25)" : "rgba(255,230,180,0.12)"; ell(q, x + r() * w, y + r() * h, 4 + r() * 16, 2 + r() * 6); q.fill(); }
      if (r() < 0.25) { q.strokeStyle = "rgba(20,12,8,0.7)"; q.lineWidth = 2; q.beginPath(); let cx = x + r() * w, cy = y + 4; q.moveTo(cx, cy); for (let s = 0; s < 5; s++) { cx += (r() - 0.5) * 30; cy += h / 6; q.lineTo(cx, cy); } q.stroke(); } } } };
  course(ty(0.55), ty(3.55), 1.3 * TPM, "#8a7656");
  course(ty(4.25), ty(8.15), 1.6 * TPM, "#7a6a54");
  // plinth + cornice bands with carved key pattern
  const band = (y0: number, y1: number, c: string, key: boolean) => { q.fillStyle = vgrad(q, y0, y1, [[0, mixc(c, "#ffe0a0", 0.2)], [1, mixc(c, "#000", 0.3)]]) as any; q.fillRect(0, y0, TW, y1 - y0);
    q.fillStyle = "rgba(20,12,6,0.8)"; q.fillRect(0, y0, TW, 4); q.fillRect(0, y1 - 4, TW, 4);
    if (key) { const h = y1 - y0, s = h * 0.5; q.strokeStyle = "rgba(30,18,8,0.8)"; q.lineWidth = Math.max(3, h * 0.08); for (let x = 0; x < TW; x += s * 2) { q.beginPath(); q.moveTo(x, y1 - h * 0.25); q.lineTo(x, y0 + h * 0.25); q.lineTo(x + s * 1.4, y0 + h * 0.25); q.lineTo(x + s * 1.4, y1 - h * 0.4); q.lineTo(x + s * 0.6, y1 - h * 0.4); q.lineTo(x + s * 0.6, y0 + h * 0.55); q.stroke(); } } };
  band(ty(0.55), ty(0), "#5a4a36", true); band(ty(8.8), ty(8.15), "#4a3e30", true); band(ty(10), ty(8.8), "#24221e", false);
  for (let x = 0; x < TW; x += 60) { q.fillStyle = "#3a342c"; q.fillRect(x + 8, ty(8.8), 40, 34); q.fillStyle = "rgba(255,210,150,0.15)"; q.fillRect(x + 8, ty(8.8), 40, 5); }   // dentils
  // glyph friezes (carved dark grooves; the glow lives in the overlay texture)
  const frieze = (y0: number, y1: number) => { q.fillStyle = vgrad(q, y0, y1, [[0, "#3e3a30"], [1, "#2a2620"]]) as any; q.fillRect(0, y0, TW, y1 - y0); q.fillStyle = "#c8962a"; q.fillRect(0, y0, TW, 6); q.fillRect(0, y1 - 6, TW, 6);
    glyphRow(q, y0, y1, "rgba(10,30,30,0.9)", 0, 41); };
  frieze(ty(4.25), ty(3.55)); frieze(ty(10), ty(9.35));
  // painted mural in the upper register: sun disc, birds, fish, elephants, boats (faded pigment + gold leaf)
  const my0 = ty(7.9), my1 = ty(4.5);
  for (let k = 0; k < 3; k++) { const x0 = k * (TW / 3) + 120, x1 = x0 + TW / 3 - 240;
    q.save(); q.beginPath(); q.roundRect(x0, my0, x1 - x0, my1 - my0, 18); q.fillStyle = "rgba(200,160,100,0.35)"; q.fill(); q.lineWidth = 8; q.strokeStyle = "#c8962a"; q.stroke(); q.clip();
    const cx = (x0 + x1) / 2; radial(q, cx, my0 + 180, 220, "rgba(255,200,80,0.35)");
    q.beginPath(); q.arc(cx, my0 + 170, 92, 0, TAU); inked(q, goldGrad(q, my0 + 80, my0 + 260), 5);
    for (let a = 0; a < 16; a++) { const an = (a / 16) * TAU; q.strokeStyle = "#e8a82a"; q.lineWidth = 9; q.beginPath(); q.moveTo(cx + Math.cos(an) * 110, my0 + 170 + Math.sin(an) * 110); q.lineTo(cx + Math.cos(an) * 160, my0 + 170 + Math.sin(an) * 160); q.stroke(); }
    q.beginPath(); q.arc(cx - 28, my0 + 160, 10, 0, TAU); q.arc(cx + 28, my0 + 160, 10, 0, TAU); q.fillStyle = "#7a4410"; q.fill(); q.beginPath(); q.arc(cx, my0 + 180, 34, 0.2, Math.PI - 0.2); q.lineWidth = 7; q.strokeStyle = "#7a4410"; q.stroke();
    // procession of friendly animals walking toward the sun
    const animals = ["elephant", "bird", "fish", "cat", "turtle", "bird"];
    animals.forEach((an, i) => { const side = i < 3 ? -1 : 1, x = cx + side * (260 + (i % 3) * 300), by = my1 - 70, c = ["#3a8a8a", "#c0503a", "#d8a040", "#4a6aa0"][i % 4];
      q.save(); q.translate(x, by); q.scale(-side, 1);
      if (an === "elephant") { ell(q, 0, -80, 110, 70); inked(q, c, 5); ell(q, 80, -110, 50, 45); inked(q, c, 5); q.beginPath(); q.moveTo(115, -100); q.quadraticCurveTo(150, -40, 130, 0); q.lineWidth = 22; q.strokeStyle = INK; q.stroke(); q.lineWidth = 15; q.strokeStyle = c; q.stroke();
        [-70, -20, 30, 70].forEach((lx) => { q.beginPath(); q.rect(lx - 14, -40, 28, 40); inked(q, c, 4); }); ell(q, 60, -120, 30, 36); inked(q, mixc(c, "#000", 0.2), 4); q.beginPath(); q.arc(95, -125, 6, 0, TAU); q.fillStyle = INK; q.fill(); }
      else if (an === "bird") { ell(q, 0, -120, 60, 34); inked(q, c, 5); q.beginPath(); q.arc(60, -150, 26, 0, TAU); inked(q, c, 5); poly(q, [[84, -150], [120, -142], [84, -136]]); inked(q, "#e8a82a", 3);
        q.beginPath(); q.moveTo(-20, -130); q.quadraticCurveTo(-40, -230, 40, -260); q.quadraticCurveTo(20, -180, 30, -130); q.closePath(); inked(q, mixc(c, "#fff", 0.2), 4); q.strokeStyle = INK; q.lineWidth = 6; q.beginPath(); q.moveTo(-10, -90); q.lineTo(-10, -30); q.moveTo(15, -90); q.lineTo(15, -30); q.stroke(); }
      else if (an === "fish") { ell(q, 0, -130, 90, 44); inked(q, c, 5); poly(q, [[-80, -130], [-140, -170], [-140, -90]]); inked(q, c, 5); q.beginPath(); q.arc(50, -140, 8, 0, TAU); q.fillStyle = INK; q.fill();
        for (let k2 = 0; k2 < 4; k2++) { q.beginPath(); q.arc(-20 + k2 * 25, -130, 16, -1, 1); q.strokeStyle = "rgba(30,20,10,0.6)"; q.lineWidth = 3; q.stroke(); } }
      else if (an === "cat") { ell(q, 0, -70, 80, 50); inked(q, c, 5); q.beginPath(); q.arc(70, -120, 38, 0, TAU); inked(q, c, 5); poly(q, [[48, -150], [58, -190], [76, -156]]); inked(q, c, 4); poly(q, [[80, -156], [100, -190], [104, -146]]); inked(q, c, 4);
        q.strokeStyle = INK; q.lineWidth = 4; q.beginPath(); q.arc(60, -122, 7, Math.PI, 0); q.stroke(); q.beginPath(); q.arc(88, -122, 7, Math.PI, 0); q.stroke(); q.beginPath(); q.moveTo(-80, -80); q.quadraticCurveTo(-150, -110, -120, -170); q.lineWidth = 14; q.strokeStyle = c; q.stroke(); }
      else { ell(q, 0, -60, 100, 56); inked(q, c, 5); for (let k2 = 0; k2 < 5; k2++) { q.beginPath(); q.arc(-60 + k2 * 30, -70, 18, 0, TAU); q.strokeStyle = "rgba(30,20,10,0.6)"; q.lineWidth = 3; q.stroke(); }
        ell(q, 110, -50, 30, 24); inked(q, mixc(c, "#fff", 0.3), 4); q.beginPath(); q.arc(120, -56, 5, 0, TAU); q.fillStyle = INK; q.fill(); }
      q.restore(); });
    // fade + flaking
    q.fillStyle = vgrad(q, my0, my1, [[0, "rgba(40,30,20,0.35)"], [0.5, "rgba(40,30,20,0)"], [1, "rgba(40,30,20,0.3)"]]) as any; q.fillRect(x0, my0, x1 - x0, my1 - my0);
    for (let k2 = 0; k2 < 40; k2++) { q.fillStyle = "rgba(90,74,54,0.55)"; ell(q, x0 + r() * (x1 - x0), my0 + r() * (my1 - my0), 6 + r() * 30, 4 + r() * 16, r()); q.fill(); }
    q.restore(); }
  // niches with small golden idols and candles in the main register (5 per tile) + sealed doorway relief in the middle tile
  for (let k = 0; k < 9; k++) { const cx = (k + 0.5) * (TW / 9), w = 150, y1 = ty(0.7), y0 = ty(3.1);
    if (k === 4) { // great sealed doorway with a carved sun lintel
      const dw = 420; q.beginPath(); q.moveTo(cx - dw / 2, y1); q.lineTo(cx - dw / 2, ty(2.6)); q.quadraticCurveTo(cx, ty(3.55), cx + dw / 2, ty(2.6)); q.lineTo(cx + dw / 2, y1); q.closePath(); inked(q, vgrad(q, ty(3.5), y1, [[0, "#3a3226"], [1, "#22201a"]]), 6);
      for (let yy = y1 - 60; yy > ty(2.5); yy -= 70) { q.strokeStyle = "rgba(10,8,4,0.7)"; q.lineWidth = 3; q.beginPath(); q.moveTo(cx - dw / 2 + 10, yy); q.lineTo(cx + dw / 2 - 10, yy); q.stroke(); }
      q.beginPath(); q.arc(cx, ty(1.9), 70, 0, TAU); inked(q, vgrad(q, ty(2.3), ty(1.5), [[0, "#a07a3a"], [1, "#5a4020"]]), 5); for (let a = 0; a < 12; a++) { const an = a / 12 * TAU; q.fillStyle = "#7a5a2a"; q.save(); q.translate(cx + Math.cos(an) * 100, ty(1.9) + Math.sin(an) * 100); q.rotate(an); q.fillRect(-14, -5, 28, 10); q.restore(); }
      q.strokeStyle = "rgba(255,230,160,0.5)"; q.lineWidth = 4; q.strokeRect(cx - dw / 2 - 18, ty(3.0), dw + 36, 8);
      continue; }
    q.beginPath(); q.moveTo(cx - w / 2, y1); q.lineTo(cx - w / 2, y0 + w / 2); q.arc(cx, y0 + w / 2, w / 2, Math.PI, 0); q.lineTo(cx + w / 2, y1); q.closePath(); inked(q, vgrad(q, y0, y1, [[0, "#1a1612"], [1, "#3a2c1e"]]), 5);
    q.lineWidth = 10; q.strokeStyle = "#a07a3a"; q.stroke(); q.lineWidth = 3; q.strokeStyle = INK; q.stroke();
    radial(q, cx, y1 - 120, 150, "rgba(255,170,60,0.55)");
    // idol (seated owl / cat / frog, golden)
    const kind = k % 3, iy = y1 - 30;
    q.beginPath(); q.rect(cx - 50, iy - 24, 100, 24); inked(q, "#6a5030", 3);
    if (kind === 0) { ell(q, cx, iy - 80, 44, 56); inked(q, goldGrad(q, iy - 140, iy - 24), 4); q.beginPath(); q.arc(cx - 16, iy - 104, 14, 0, TAU); q.arc(cx + 16, iy - 104, 14, 0, TAU); inked(q, "#fff4c0", 3); q.beginPath(); q.arc(cx - 16, iy - 104, 5, 0, TAU); q.arc(cx + 16, iy - 104, 5, 0, TAU); q.fillStyle = INK; q.fill();
      poly(q, [[cx - 6, iy - 92], [cx + 6, iy - 92], [cx, iy - 82]]); q.fillStyle = "#b8741a"; q.fill(); poly(q, [[cx - 40, iy - 126], [cx - 26, iy - 150], [cx - 16, iy - 128]]); inked(q, GOLD[1], 3); poly(q, [[cx + 40, iy - 126], [cx + 26, iy - 150], [cx + 16, iy - 128]]); inked(q, GOLD[1], 3); }
    else if (kind === 1) { ell(q, cx, iy - 70, 40, 46); inked(q, goldGrad(q, iy - 120, iy - 24), 4); q.beginPath(); q.arc(cx, iy - 130, 30, 0, TAU); inked(q, goldGrad(q, iy - 160, iy - 100), 4);
      poly(q, [[cx - 26, iy - 146], [cx - 20, iy - 176], [cx - 6, iy - 156]]); inked(q, GOLD[1], 3); poly(q, [[cx + 26, iy - 146], [cx + 20, iy - 176], [cx + 6, iy - 156]]); inked(q, GOLD[1], 3);
      q.strokeStyle = INK; q.lineWidth = 3; q.beginPath(); q.arc(cx - 11, iy - 132, 6, Math.PI, 0); q.stroke(); q.beginPath(); q.arc(cx + 11, iy - 132, 6, Math.PI, 0); q.stroke(); gem(q, cx, iy - 80, 10, "#20b0e8"); }
    else { ell(q, cx, iy - 52, 52, 32); inked(q, goldGrad(q, iy - 90, iy - 24), 4); q.beginPath(); q.arc(cx - 22, iy - 84, 14, 0, TAU); q.arc(cx + 22, iy - 84, 14, 0, TAU); inked(q, GOLD[1], 3);
      q.beginPath(); q.arc(cx - 22, iy - 84, 5, 0, TAU); q.arc(cx + 22, iy - 84, 5, 0, TAU); q.fillStyle = INK; q.fill(); q.beginPath(); q.arc(cx, iy - 56, 22, 0.2, Math.PI - 0.2); q.lineWidth = 3; q.strokeStyle = "#7a4410"; q.stroke(); }
    sparkle(q, cx - 30, iy - 110, 12);
    // two candles
    [-56, 56].forEach((dx) => { q.beginPath(); q.rect(cx + dx - 8, iy - 56, 16, 32); inked(q, "#f4e4c0", 2); radial(q, cx + dx, iy - 70, 40, "rgba(255,190,80,0.8)"); ell(q, cx + dx, iy - 68, 5, 11); q.fillStyle = "#fff0b0"; q.fill(); });
  }
  // roots and a little moss creeping in at the top in a few places
  for (let i = 0; i < 14; i++) { const x = r() * TW, l = 200 + r() * 600; q.strokeStyle = "#3a2a1c"; wrapX(TW, x, 80, (xx) => { for (let k = 0; k < 3; k++) { q.lineWidth = 9 - k * 2.5; q.beginPath(); q.moveTo(xx + k * 10, 0); q.bezierCurveTo(xx + 40 - k * 30, l * 0.3, xx - 30 + k * 20, l * 0.6, xx + (r() - 0.5) * 60, l * (0.6 + k * 0.15)); q.stroke(); }
    for (let k = 0; k < 8; k++) { q.fillStyle = k % 2 ? "#3e6a2e" : "#55883a"; ell(q, xx + (r() - 0.5) * 60, r() * l * 0.5, 14, 7, r() * 3); q.fill(); } }); }
  // treasure heaps against the base of the wall (they meet the floor heaps)
  for (let i = 0; i < 10; i++) { const x = (i + r() * 0.5) * (TW / 10); wrapX(TW, x, 260, (xx) => coinMound(q, xx, TH + 6, 140 + r() * 120, 60 + r() * 80, r, 0.8)); }
  // light: warm from below (floor glow), teal shadow at the top
  q.fillStyle = vgrad(q, 0, TH, [[0, "rgba(10,40,44,0.6)"], [0.45, "rgba(10,40,44,0.15)"], [0.8, "rgba(0,0,0,0)"], [1, "rgba(255,160,60,0.18)"]]) as any; q.fillRect(0, 0, TW, TH);
}), true);
// glyph row: little pictograms in cartouches (used carved on the wall and glowing in the overlay)
const glyphRow = (q: G, y0: number, y1: number, c: string, glow: number, seed: number) => { const r = rng(seed), h = y1 - y0, s = h * 0.32; q.strokeStyle = c; q.fillStyle = c; q.lineWidth = Math.max(3, h * 0.05); q.lineCap = "round";
  for (let x = s * 1.5; x < TW - s; x += s * 2.6) { const k = Math.floor(r() * 8), cy = (y0 + y1) / 2; q.beginPath();
    if (k === 0) { q.arc(x, cy, s * 0.6, 0, TAU); q.moveTo(x + s * 0.2, cy); q.arc(x, cy, s * 0.2, 0, TAU); }
    else if (k === 1) { q.moveTo(x - s * 0.6, cy + s * 0.6); q.lineTo(x, cy - s * 0.6); q.lineTo(x + s * 0.6, cy + s * 0.6); q.closePath(); }
    else if (k === 2) { q.moveTo(x - s * 0.7, cy); q.quadraticCurveTo(x - s * 0.35, cy - s * 0.6, x, cy); q.quadraticCurveTo(x + s * 0.35, cy + s * 0.6, x + s * 0.7, cy); }
    else if (k === 3) { q.moveTo(x, cy - s * 0.7); q.lineTo(x, cy + s * 0.7); q.moveTo(x - s * 0.5, cy - s * 0.2); q.lineTo(x + s * 0.5, cy - s * 0.2); q.moveTo(x - s * 0.3, cy + s * 0.3); q.lineTo(x + s * 0.3, cy + s * 0.3); }
    else if (k === 4) { q.ellipse(x, cy, s * 0.7, s * 0.35, 0, 0, TAU); q.moveTo(x + s * 0.15, cy); q.arc(x, cy, s * 0.15, 0, TAU); }
    else if (k === 5) { q.moveTo(x - s * 0.6, cy + s * 0.5); q.lineTo(x - s * 0.6, cy - s * 0.5); q.lineTo(x + s * 0.6, cy - s * 0.5); q.moveTo(x - s * 0.6, cy); q.lineTo(x + s * 0.3, cy); }
    else if (k === 6) { q.arc(x, cy + s * 0.2, s * 0.45, Math.PI, 0); q.moveTo(x, cy - s * 0.25); q.lineTo(x, cy - s * 0.7); q.moveTo(x - s * 0.3, cy - s * 0.5); q.lineTo(x + s * 0.3, cy - s * 0.5); }
    else { q.moveTo(x - s * 0.5, cy - s * 0.5); q.lineTo(x + s * 0.5, cy + s * 0.5); q.moveTo(x + s * 0.5, cy - s * 0.5); q.lineTo(x - s * 0.5, cy + s * 0.5); }
    q.stroke(); if (glow) radial(q, x, cy, s * 1.6, "rgba(80,255,230,0.25)"); }
  q.lineCap = "butt"; };
const tGlyphGlow = () => tex(TW / 2, TH / 2, (g) => { g.scale(0.5, 0.5); blurred(g, TW, TH, 3, (q) => {
  glyphRow(q, ty(4.25), ty(3.55), "rgba(120,255,235,1)", 1, 41); glyphRow(q, ty(10), ty(9.35), "rgba(120,255,235,1)", 1, 41); }); g.setTransform(1, 0, 0, 1, 0, 0); }, true);
// --- floor: worn square pavers, inlaid gold medallion round the pedestal, scattered coins, light pools, teal AO at the walls
const tFloor = () => tex(4096, 4096, (g) => {
  const S = 4096, C = S / 2, ppu = S / 25, r = rng(311); const P = (x: number, z: number): [number, number] => [C + x * ppu, C + z * ppu];
  g.fillStyle = "#2a2418"; g.fillRect(0, 0, S, S);
  const tp = 1.05 * ppu;
  for (let y = 0; y < S; y += tp) for (let x = 0; x < S; x += tp) { const off = (Math.floor(y / tp) % 2) * tp * 0.5, c = mixc("#7a6648", r() < 0.5 ? "#4a3e2c" : "#9a8460", r() * 0.5);
    g.beginPath(); g.roundRect(x + off + 5, y + 5, tp - 10, tp - 10, 14); g.fillStyle = vgrad(g, y, y + tp, [[0, mixc(c, "#ffe0b0", 0.1)], [1, mixc(c, "#000", 0.15)]]) as any; g.fill(); g.lineWidth = 4; g.strokeStyle = "#1a140c"; g.stroke();
    if (off === 0 || x + off < S) { g.beginPath(); g.roundRect(x + off - tp + 5, y + 5, tp - 10, tp - 10, 14); }
    for (let k = 0; k < 6; k++) { g.fillStyle = r() < 0.5 ? "rgba(20,14,8,0.22)" : "rgba(255,230,180,0.08)"; ell(g, x + off + r() * tp, y + r() * tp, 6 + r() * 26, 3 + r() * 12, r()); g.fill(); }
    if (r() < 0.3) { g.strokeStyle = "rgba(15,10,5,0.7)"; g.lineWidth = 3; g.beginPath(); let cx = x + off + r() * tp, cy = y + r() * tp; g.moveTo(cx, cy); for (let s = 0; s < 5; s++) { cx += (r() - 0.5) * 50; cy += (r() - 0.5) * 50; g.lineTo(cx, cy); } g.stroke(); } }
  // gold inlay medallion around the pedestal
  const [mx, my] = P(PED[0], PED[2]);
  for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(mx, my, (1.8 + k * 0.45) * ppu, 0, TAU); g.lineWidth = 16 - k * 4; g.strokeStyle = k === 1 ? "#20a0a0" : "#d8a030"; g.stroke(); }
  for (let a = 0; a < 24; a++) { const an = (a / 24) * TAU; g.save(); g.translate(mx + Math.cos(an) * 2.3 * ppu, my + Math.sin(an) * 2.3 * ppu); g.rotate(an); poly(g, [[-20, 0], [0, -14], [20, 0], [0, 14]]); g.fillStyle = a % 2 ? "#d8a030" : "#20a0a0"; g.fill(); g.restore(); }
  // coins scattered: dense near the walls and piles, sparse where the balls stand
  for (let i = 0; i < 5200; i++) { const a = r() * TAU, d = Math.pow(r(), 0.55) * 12.3, x = Math.sin(a) * d, z = Math.cos(a) * d;
    const near = Math.abs(x) < 3.6 && Math.abs(z) < 2.2; if (near && r() < 0.92) continue; if (d < 5 && r() < 0.5) continue;
    const [px, py] = P(x, z); coin(g, px, py, 7 + r() * 8, 0.6 + r() * 0.4, r() * 3); }
  for (let i = 0; i < 160; i++) { const a = r() * TAU, d = 5 + r() * 7, [px, py] = P(Math.sin(a) * d, Math.cos(a) * d); gem(g, px, py, 7 + r() * 7, GEMC[i % 6]); }
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 6.5 + r() * 5.5, [px, py] = P(Math.sin(a) * d, Math.cos(a) * d); const w = (0.5 + r() * 0.9) * ppu; g.globalAlpha = 0.9; coinMound(g, px, py + w * 0.3, w, w * 0.45, r, 0.5); g.globalAlpha = 1; }
  // light pools: the sun shaft on the medallion, braziers, and teal shadow to the walls
  radial(g, mx, my, 3.2 * ppu, "rgba(255,210,120,0.55)"); radial(g, mx, my, 1.4 * ppu, "rgba(255,240,190,0.5)");
  const ao = g.createRadialGradient(C, C, 4 * ppu, C, C, 12.5 * ppu); ao.addColorStop(0, "rgba(0,0,0,0)"); ao.addColorStop(1, "rgba(4,22,26,0.7)"); g.fillStyle = ao; g.fillRect(0, 0, S, S);
  radial(g, C, C, 5 * ppu, "rgba(255,170,80,0.12)");
});
// --- ceiling: coffered stone rings, beams, the broken hole above the pedestal with light on its rim
const tCeil = () => { const t = tex(2048, 2048, (g) => {
  const S = 2048, C = S / 2, ppu = S / 25, r = rng(321); g.fillStyle = "#1a1c1a"; g.fillRect(0, 0, S, S);
  for (let ring = 0; ring < 6; ring++) { const r0 = (1.5 + ring * 1.85) * ppu, r1 = r0 + 1.6 * ppu, n = 8 + ring * 6;
    for (let k = 0; k < n; k++) { const a0 = (k / n) * TAU + 0.02, a1 = ((k + 1) / n) * TAU - 0.02; g.beginPath(); g.arc(C, C, r1, a0, a1); g.arc(C, C, r0, a1, a0, true); g.closePath();
      g.fillStyle = mixc("#3a3a32", "#22241e", r()); g.fill(); g.lineWidth = 5; g.strokeStyle = "#0a0a08"; g.stroke(); } }
  g.lineWidth = 3; g.strokeStyle = "rgba(200,150,60,0.4)"; for (let ring = 0; ring < 7; ring++) { g.beginPath(); g.arc(C, C, (1.45 + ring * 1.85) * ppu, 0, TAU); g.stroke(); }
  const hx = C + PED[0] * ppu, hy = C - PED[2] * ppu;   // shape y = -z after the rotation used for the ceiling mesh
  radial(g, hx, hy, 4.5 * ppu, "rgba(255,190,100,0.55)");
  for (let k = 0; k < 40; k++) { const a = r() * TAU, l = (1.6 + r() * 2.6) * ppu; g.strokeStyle = "rgba(10,8,6,0.8)"; g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(hx + Math.cos(a) * 1.5 * ppu, hy + Math.sin(a) * 1.5 * ppu);
    let cx = hx + Math.cos(a) * 1.5 * ppu, cy = hy + Math.sin(a) * 1.5 * ppu; for (let s = 0; s < 5; s++) { cx += Math.cos(a + (r() - 0.5)) * l / 5; cy += Math.sin(a + (r() - 0.5)) * l / 5; g.lineTo(cx, cy); } g.stroke(); }
  g.beginPath(); for (let k = 0; k <= 30; k++) { const a = (k / 30) * TAU, rr2 = (1.55 + vnoise(k, 0, 4) * 0.35) * ppu; g.lineTo(hx + Math.cos(a) * rr2, hy + Math.sin(a) * rr2); } g.closePath(); g.lineWidth = 26; g.strokeStyle = "#ffcf80"; g.stroke(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  for (let k = 0; k < 30; k++) { const a = r() * TAU, d = (1.6 + r() * 0.8) * ppu; g.fillStyle = k % 2 ? "#3e6a2e" : "#5a8a3a"; ell(g, hx + Math.cos(a) * d, hy + Math.sin(a) * d, 26, 14, a); g.fill(); }
}); return t; };
// --- columns: carved drum bands, glyph rings, gold collars (1024x1024 wraps around the shaft)
const tColumn = () => tex(1024, 1024, (g) => { const r = rng(331);
  g.fillStyle = vgrad(g, 0, 1024, [[0, "#6a5a44"], [1, "#8a7454"]]) as any; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 128) { g.fillStyle = "rgba(20,14,8,0.8)"; g.fillRect(0, y, 1024, 5); for (let k = 0; k < 30; k++) { g.fillStyle = r() < 0.5 ? "rgba(20,14,8,0.2)" : "rgba(255,230,180,0.1)"; ell(g, r() * 1024, y + r() * 128, 8 + r() * 30, 3 + r() * 10); g.fill(); } }
  for (let x = 0; x < 1024; x += 64) { g.fillStyle = "rgba(20,14,8,0.35)"; g.fillRect(x, 0, 10, 1024); g.fillStyle = "rgba(255,220,170,0.12)"; g.fillRect(x + 12, 0, 6, 1024); }    // flutes
  [[300, 390], [700, 790]].forEach(([a, b]) => { g.fillStyle = vgrad(g, a, b, [[0, "#3a3428"], [1, "#2a261e"]]) as any; g.fillRect(0, a, 1024, b - a); g.fillStyle = "#d8a030"; g.fillRect(0, a, 1024, 10); g.fillRect(0, b - 10, 1024, 10);
    const rr2 = rng(a); g.strokeStyle = "rgba(10,30,30,0.9)"; g.lineWidth = 6; for (let x = 40; x < 1024; x += 90) { g.beginPath(); const k = Math.floor(rr2() * 3), cy = (a + b) / 2; if (k === 0) g.arc(x, cy, 22, 0, TAU); else if (k === 1) { g.moveTo(x - 20, cy + 20); g.lineTo(x, cy - 22); g.lineTo(x + 20, cy + 20); } else { g.moveTo(x - 24, cy); g.quadraticCurveTo(x, cy - 30, x + 24, cy); } g.stroke(); } });
  g.fillStyle = vgrad(g, 0, 60, [[0, GOLD[1]], [1, GOLD[3]]]) as any; g.fillRect(0, 0, 1024, 50); g.fillRect(0, 974, 1024, 50);
}, true);
// --- tall cards atlas (8 cells of 512x1024): 4 guardian statues, brazier, hanging roots, tall urn, golden idol
const TB = 1012;
const statue = (q: G, kind: number, r: () => number) => {
  const stone = (y0: number, y1: number) => vgrad(q, y0, y1, [[0, "#8a8a7a"], [0.5, "#6a6e64"], [1, "#4a4e48"]]);
  // plinth with glyphs
  q.beginPath(); q.rect(70, 820, 372, TB - 820); inked(q, stone(820, TB), 5); q.fillStyle = "#c8962a"; q.fillRect(70, 820, 372, 12); glyphMini(q, 256, 900, r);
  if (kind === 0) {        // seated cat guardian, calm closed eyes, gold collar
    q.beginPath(); q.moveTo(140, 820); q.quadraticCurveTo(120, 560, 200, 440); q.lineTo(320, 440); q.quadraticCurveTo(400, 560, 380, 820); q.closePath(); inked(q, stone(440, 820), 5);
    q.beginPath(); q.moveTo(170, 820); q.lineTo(190, 640); q.lineTo(230, 640); q.lineTo(230, 820); q.closePath(); inked(q, stone(640, 820), 4); q.beginPath(); q.moveTo(350, 820); q.lineTo(330, 640); q.lineTo(290, 640); q.lineTo(290, 820); q.closePath(); inked(q, stone(640, 820), 4);
    q.beginPath(); q.arc(256, 330, 105, 0, TAU); inked(q, stone(225, 435), 5);
    poly(q, [[170, 280], [175, 150], [240, 245]]); inked(q, stone(150, 280), 5); poly(q, [[342, 280], [337, 150], [272, 245]]); inked(q, stone(150, 280), 5);
    poly(q, [[185, 255], [188, 185], [225, 245]]); q.fillStyle = "#4a3a3a"; q.fill(); poly(q, [[327, 255], [324, 185], [287, 245]]); q.fillStyle = "#4a3a3a"; q.fill();
    q.strokeStyle = INK; q.lineWidth = 6; q.lineCap = "round"; q.beginPath(); q.arc(215, 330, 18, Math.PI * 1.1, Math.PI * 1.9); q.stroke(); q.beginPath(); q.arc(297, 330, 18, Math.PI * 1.1, Math.PI * 1.9); q.stroke();
    poly(q, [[246, 360], [266, 360], [256, 372]]); q.fillStyle = "#c8962a"; q.fill(); q.beginPath(); q.moveTo(256, 372); q.quadraticCurveTo(240, 392, 226, 380); q.moveTo(256, 372); q.quadraticCurveTo(272, 392, 286, 380); q.stroke();
    [[180, 370, 120, 355], [332, 370, 392, 355]].forEach(([a, b, c, d]) => { q.lineWidth = 2.5; q.beginPath(); q.moveTo(a, b); q.lineTo(c, d); q.stroke(); });
    q.beginPath(); q.ellipse(256, 450, 110, 30, 0, 0, TAU); inked(q, goldGrad(q, 420, 480), 4); gem(q, 256, 470, 18, "#20b0e8");
    q.beginPath(); q.moveTo(380, 800); q.bezierCurveTo(470, 780, 470, 660, 420, 620); q.lineWidth = 30; q.strokeStyle = INK; q.stroke(); q.lineWidth = 22; q.strokeStyle = "#6a6e64"; q.stroke();
  } else if (kind === 1) { // owl guardian holding a golden sun disc
    q.beginPath(); q.ellipse(256, 600, 150, 230, 0, 0, TAU); inked(q, stone(370, 830), 5);
    for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) { q.beginPath(); q.arc(196 + j * 40, 560 + k * 44, 18, 0.2, Math.PI - 0.2); q.strokeStyle = "rgba(30,30,25,0.6)"; q.lineWidth = 3; q.stroke(); }
    q.beginPath(); q.ellipse(256, 330, 125, 110, 0, 0, TAU); inked(q, stone(220, 440), 5);
    poly(q, [[150, 270], [160, 190], [215, 250]]); inked(q, stone(190, 270), 4); poly(q, [[362, 270], [352, 190], [297, 250]]); inked(q, stone(190, 270), 4);
    [200, 312].forEach((x) => { q.beginPath(); q.arc(x, 330, 42, 0, TAU); inked(q, "#d8d4c0", 4); q.beginPath(); q.arc(x, 334, 14, 0, TAU); q.fillStyle = "#1a8a8a"; q.fill(); q.beginPath(); q.arc(x - 5, 328, 5, 0, TAU); q.fillStyle = "#fff"; q.fill(); });
    poly(q, [[240, 370], [272, 370], [256, 405]]); inked(q, "#c8962a", 3);
    q.beginPath(); q.arc(256, 640, 80, 0, TAU); inked(q, goldGrad(q, 560, 720), 5); for (let a = 0; a < 12; a++) { const an = a / 12 * TAU; q.strokeStyle = "#ffd34a"; q.lineWidth = 8; q.beginPath(); q.moveTo(256 + Math.cos(an) * 90, 640 + Math.sin(an) * 90); q.lineTo(256 + Math.cos(an) * 116, 640 + Math.sin(an) * 116); q.stroke(); }
    q.beginPath(); q.arc(256, 640, 30, 0, TAU); q.fillStyle = "#fff2a8"; q.fill();
    [[150, 560, 200, 680], [362, 560, 312, 680]].forEach(([a, b, c, d]) => { q.beginPath(); q.moveTo(a, b); q.quadraticCurveTo(a, d, c, d); q.lineWidth = 34; q.strokeStyle = INK; q.stroke(); q.lineWidth = 26; q.strokeStyle = "#6a6e64"; q.stroke(); });
  } else if (kind === 2) { // seated elephant guardian, gentle smile, gold headdress
    q.beginPath(); q.moveTo(130, 820); q.quadraticCurveTo(110, 520, 256, 480); q.quadraticCurveTo(402, 520, 382, 820); q.closePath(); inked(q, stone(480, 820), 5);
    [[150, 360], [362, 360]].forEach(([x, y]) => { q.beginPath(); q.ellipse(x, y, 85, 110, x < 256 ? 0.3 : -0.3, 0, TAU); inked(q, stone(250, 470), 5); q.beginPath(); q.ellipse(x, y, 55, 75, x < 256 ? 0.3 : -0.3, 0, TAU); q.fillStyle = "rgba(160,110,100,0.35)"; q.fill(); });
    q.beginPath(); q.arc(256, 330, 100, 0, TAU); inked(q, stone(230, 430), 5);
    q.beginPath(); q.moveTo(236, 380); q.bezierCurveTo(220, 520, 300, 560, 320, 500); q.lineWidth = 50; q.strokeStyle = INK; q.stroke(); q.lineWidth = 42; q.strokeStyle = "#727668"; q.stroke();
    for (let k = 0; k < 5; k++) { q.beginPath(); q.moveTo(232 + k * 3, 410 + k * 24); q.lineTo(262 + k * 3, 410 + k * 24); q.strokeStyle = "rgba(30,30,25,0.5)"; q.lineWidth = 3; q.stroke(); }
    q.strokeStyle = INK; q.lineWidth = 6; q.lineCap = "round"; q.beginPath(); q.arc(215, 320, 14, Math.PI * 1.1, Math.PI * 1.9); q.stroke(); q.beginPath(); q.arc(297, 320, 14, Math.PI * 1.1, Math.PI * 1.9); q.stroke();
    poly(q, [[200, 400], [190, 450], [215, 405]]); inked(q, "#f4ecd8", 3); poly(q, [[312, 400], [322, 450], [297, 405]]); inked(q, "#f4ecd8", 3);
    q.beginPath(); q.moveTo(170, 260); q.quadraticCurveTo(256, 170, 342, 260); q.lineTo(320, 280); q.quadraticCurveTo(256, 220, 192, 280); q.closePath(); inked(q, goldGrad(q, 190, 280), 4); gem(q, 256, 230, 20, "#e8203a");
  } else {                 // falcon guardian standing, wings folded, gold necklace
    q.beginPath(); q.moveTo(170, 820); q.lineTo(190, 470); q.quadraticCurveTo(256, 430, 322, 470); q.lineTo(342, 820); q.closePath(); inked(q, stone(430, 820), 5);
    [[175, 480, 120, 800], [337, 480, 392, 800]].forEach(([a, b, c, d]) => { q.beginPath(); q.moveTo(a, b); q.quadraticCurveTo(c - (c < 256 ? 20 : -20), (b + d) / 2, c, d); q.lineTo(a + (a < 256 ? 30 : -30), d); q.closePath(); inked(q, stone(b, d), 4);
      for (let k = 0; k < 6; k++) { q.beginPath(); q.moveTo(a + (c - a) * 0.3, b + 60 + k * 50); q.lineTo(a + (c - a) * 0.9, b + 90 + k * 50); q.strokeStyle = "rgba(30,30,25,0.5)"; q.lineWidth = 3; q.stroke(); } });
    q.beginPath(); q.ellipse(256, 340, 90, 100, 0, 0, TAU); inked(q, stone(240, 440), 5);
    q.beginPath(); q.moveTo(320, 320); q.quadraticCurveTo(390, 330, 372, 380); q.quadraticCurveTo(350, 360, 320, 370); q.closePath(); inked(q, "#c8962a", 4);
    q.beginPath(); q.arc(286, 320, 20, 0, TAU); inked(q, "#d8d4c0", 3); q.beginPath(); q.arc(290, 322, 8, 0, TAU); q.fillStyle = "#1a8a8a"; q.fill();
    q.beginPath(); q.moveTo(266, 340); q.quadraticCurveTo(240, 380, 200, 380); q.strokeStyle = "rgba(30,30,25,0.6)"; q.lineWidth = 5; q.stroke();
    q.beginPath(); q.ellipse(256, 470, 100, 34, 0, 0, Math.PI); inked(q, goldGrad(q, 450, 510), 4); for (let k = 0; k < 7; k++) gem(q, 176 + k * 27, 488 + Math.sin(k / 6 * Math.PI) * 14, 9, GEMC[k % 6]);
  }
  // warm key light from the braziers on the left, rim of gold
  q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(255,170,70,0.28)"; q.fillRect(0, 0, 200, TB); const gr = q.createLinearGradient(300, 0, 512, 0); gr.addColorStop(0, "rgba(10,40,44,0)"); gr.addColorStop(1, "rgba(10,40,44,0.5)"); q.fillStyle = gr; q.fillRect(300, 0, 212, TB);
  q.globalCompositeOperation = "source-over";
  for (let k = 0; k < 30; k++) { q.fillStyle = "rgba(30,30,25,0.18)"; ell(q, 100 + r() * 312, 150 + r() * 680, 4 + r() * 14, 2 + r() * 6); q.fill(); }
};
const glyphMini = (q: G, cx: number, cy: number, r: () => number) => { q.strokeStyle = "rgba(10,30,30,0.85)"; q.lineWidth = 5; q.lineCap = "round"; for (let k = 0; k < 5; k++) { const x = cx - 140 + k * 70; q.beginPath();
  const kk = Math.floor(r() * 4); if (kk === 0) q.arc(x, cy, 18, 0, TAU); else if (kk === 1) { q.moveTo(x - 18, cy + 18); q.lineTo(x, cy - 18); q.lineTo(x + 18, cy + 18); } else if (kk === 2) { q.moveTo(x, cy - 20); q.lineTo(x, cy + 20); q.moveTo(x - 14, cy); q.lineTo(x + 14, cy); } else { q.ellipse(x, cy, 20, 10, 0, 0, TAU); } q.stroke(); } q.lineCap = "butt"; };
const tTall = () => tex(4096, 1024, (g) => {
  for (let k = 0; k < 4; k++) { g.save(); g.translate(k * 512, 0); blurred(g, 512, 1024, 0.6, (q) => statue(q, k, rng(400 + k))); g.restore(); }
  // brazier: bronze bowl on a carved stand (the flame is a separate animated card)
  g.save(); g.translate(4 * 512, 0); blurred(g, 512, 1024, 0.6, (q) => {
    poly(q, [[170, TB], [342, TB], [300, TB - 50], [212, TB - 50]]); inked(q, "#5a3a20", 4);
    q.beginPath(); q.rect(226, 640, 60, TB - 690); inked(q, vgrad(q, 640, TB, [[0, "#8a5a2a"], [1, "#4a2e16"]]), 4); [700, 780, 860].forEach((y) => { q.beginPath(); q.rect(214, y, 84, 18); inked(q, "#c8862a", 3); });
    q.beginPath(); q.moveTo(120, 560); q.quadraticCurveTo(140, 660, 256, 660); q.quadraticCurveTo(372, 660, 392, 560); q.closePath(); inked(q, vgrad(q, 560, 660, [[0, "#d8962a"], [1, "#6a3a14"]]), 5);
    q.beginPath(); q.ellipse(256, 560, 136, 26, 0, 0, TAU); inked(q, "#3a1a0a", 4); q.beginPath(); q.ellipse(256, 556, 120, 18, 0, 0, TAU); q.fillStyle = "#ff8a20"; q.fill(); q.beginPath(); q.ellipse(256, 554, 80, 10, 0, 0, TAU); q.fillStyle = "#fff0a0"; q.fill();
    for (let k = 0; k < 6; k++) { q.beginPath(); q.arc(150 + k * 42, 610, 9, 0, TAU); inked(q, "#ffd34a", 2); }
  }); g.restore();
  // hanging roots + vines (from the ceiling hole)
  g.save(); g.translate(5 * 512, 0); blurred(g, 512, 1024, 0.6, (q) => { const r = rng(450); C_PDRAW.vines(q, r);
    for (let k = 0; k < 5; k++) { const x = 80 + r() * 350; q.strokeStyle = "#3a2a1c"; q.lineWidth = 8; q.beginPath(); q.moveTo(x, 0); q.bezierCurveTo(x + 30, 300, x - 30, 500, x + (r() - 0.5) * 50, 500 + r() * 300); q.stroke(); } }); g.restore();
  // tall urn spilling coins
  g.save(); g.translate(6 * 512, 0); blurred(g, 512, 1024, 0.6, (q) => { const r = rng(460);
    q.beginPath(); q.moveTo(200, 360); q.bezierCurveTo(60, 480, 90, 860, 210, TB - 20); q.lineTo(302, TB - 20); q.bezierCurveTo(422, 860, 452, 480, 312, 360); q.closePath(); inked(q, vgrad(q, 360, TB, [[0, "#3aa0a0"], [0.5, "#1e6e74"], [1, "#0e3a40"]]), 5);
    q.fillStyle = "rgba(255,200,120,0.3)"; q.beginPath(); q.ellipse(160, 600, 30, 160, 0.1, 0, TAU); q.fill();
    [[520, "#d8a030"], [700, "#d8a030"]].forEach(([y, c]) => { q.fillStyle = c as string; q.fillRect(90, (y as number), 332, 16); });
    glyphMini(q, 256, 620, r); q.beginPath(); q.rect(196, 300, 120, 64); inked(q, "#1e6e74", 4); q.beginPath(); q.ellipse(256, 300, 80, 20, 0, 0, TAU); inked(q, "#0e2a2e", 4);
    coinMound(q, 256, 316, 70, 40, r, 1.2); coinMound(q, 256, TB, 220, 130, r, 1); }); g.restore();
  // golden idol (seated monkey king with a crown) on a little coin heap
  g.save(); g.translate(7 * 512, 0); blurred(g, 512, 1024, 0.6, (q) => { const r = rng(470);
    q.beginPath(); q.rect(150, 800, 212, 80); inked(q, "#5a4630", 4); coinMound(q, 256, TB, 240, 140, r, 1);
    q.beginPath(); q.ellipse(256, 690, 120, 120, 0, 0, TAU); inked(q, goldGrad(q, 570, 810), 5);
    q.beginPath(); q.arc(256, 520, 92, 0, TAU); inked(q, goldGrad(q, 430, 610), 5);
    [[160, 510], [352, 510]].forEach(([x, y]) => { q.beginPath(); q.arc(x, y, 34, 0, TAU); inked(q, GOLD[2], 4); });
    q.beginPath(); q.ellipse(256, 545, 60, 46, 0, 0, TAU); q.fillStyle = "#ffe68a"; q.fill();
    q.strokeStyle = INK; q.lineWidth = 6; q.lineCap = "round"; q.beginPath(); q.arc(226, 505, 12, Math.PI * 1.1, Math.PI * 1.9); q.stroke(); q.beginPath(); q.arc(286, 505, 12, Math.PI * 1.1, Math.PI * 1.9); q.stroke(); q.beginPath(); q.arc(256, 550, 26, 0.3, Math.PI - 0.3); q.stroke();
    crown(q, 256, 440, 80, r); gem(q, 256, 700, 26, "#30d070"); sparkle(q, 200, 470, 18); sparkle(q, 330, 640, 14); }); g.restore();
});
// --- wide cards atlas (8 cells of 1024x512): coin mounds, open chests, goblets + crowns, gem pile, small heaps
const WB = 500;
const tWide = () => tex(2048, 2048, (g) => {
  const cell = (k: number, f: (q: G, r: () => number) => void) => { g.save(); g.translate((k % 2) * 1024, Math.floor(k / 2) * 512); blurred(g, 1024, 512, 0.6, (q) => { q.fillStyle = "rgba(10,6,0,0.4)"; ell(q, 512, WB - 4, 470, 22); q.fill(); f(q, rng(500 + k)); }); g.restore(); };
  cell(0, (q, r) => { coinMound(q, 512, WB, 440, 330, r, 1.2); goblet(q, 330, WB - 160, 70, r); crown(q, 640, WB - 250, 60, r); });
  cell(1, (q, r) => { coinMound(q, 512, WB, 470, 220, r, 1.2); for (let k = 0; k < 5; k++) gem(q, 300 + k * 110, WB - 120 - r() * 60, 16, GEMC[k]); });
  const chest = (q: G, r: () => number, open: number) => {   // open wooden chest with gold bands, overflowing
    q.beginPath(); q.moveTo(250, 200); q.lineTo(774, 200); q.lineTo(744, 60 - open * 30); q.lineTo(280, 60 - open * 30); q.closePath(); inked(q, vgrad(q, 40, 200, [[0, "#6a3a1a"], [1, "#3a1e0c"]]), 5);
    q.fillStyle = "#d8a030"; [300, 512, 724].forEach((x) => { poly(q, [[x - 20, 200], [x + 20, 200], [x + 16 + (x - 512) * 0.06, 60 - open * 30], [x - 16 + (x - 512) * 0.06, 60 - open * 30]]); q.fill(); });
    coinMound(q, 512, 250, 270, 130, r, 1.5); goblet(q, 640, 190, 50, r); crown(q, 420, 170, 46, r);
    q.beginPath(); q.rect(230, 230, 564, WB - 240); inked(q, vgrad(q, 230, WB, [[0, "#8a5226"], [1, "#4a2a12"]]), 5);
    for (let y = 290; y < WB - 20; y += 60) { q.strokeStyle = "rgba(40,20,8,0.6)"; q.lineWidth = 3; q.beginPath(); q.moveTo(236, y); q.lineTo(788, y); q.stroke(); }
    [[230, 270], [450, 574], [754, 794]].forEach(([a, b]) => { q.beginPath(); q.rect(a, 230, b - a, WB - 240); inked(q, goldGrad(q, 230, WB), 3); });
    q.beginPath(); q.rect(480, 300, 64, 70); inked(q, goldGrad(q, 300, 370), 3); q.beginPath(); q.arc(512, 330, 10, 0, TAU); q.fillStyle = INK; q.fill();
    q.strokeStyle = "#f4ecd8"; q.lineWidth = 9; q.beginPath(); q.moveTo(320, 236); q.quadraticCurveTo(300, 330, 340, 380); q.stroke();      // pearl string over the edge
    for (let k = 0; k < 9; k++) { q.beginPath(); q.arc(322 - Math.sin(k / 8 * 3) * 18, 240 + k * 17, 7, 0, TAU); inked(q, "#fffaf0", 2); }
    for (let k = 0; k < 22; k++) coin(q, 160 + r() * 700, WB - 8 - r() * 30, 9 + r() * 7, 0.35 + r() * 0.3, (r() - 0.5) * 0.4); for (let k = 0; k < 4; k++) sparkle(q, 300 + r() * 420, 150 + r() * 120, 14);
  };
  cell(2, (q, r) => chest(q, r, 1)); cell(3, (q, r) => chest(q, r, 0.4));
  cell(4, (q, r) => { coinMound(q, 512, WB, 300, 120, r, 1); [260, 420, 600, 760].forEach((x, i) => (i % 2 ? crown(q, x, WB - 70 - r() * 40, 50, r) : goblet(q, x, WB - 40, 70, r))); });
  cell(5, (q, r) => { coinMound(q, 512, WB, 260, 110, r, 0.8); for (let k = 0; k < 36; k++) gem(q, 300 + r() * 420, WB - 30 - r() * 140, 14 + r() * 14, GEMC[k % 6]); for (let k = 0; k < 6; k++) sparkle(q, 300 + r() * 420, WB - 60 - r() * 140, 16); });
  cell(6, (q, r) => { coinMound(q, 512, WB, 330, 150, r, 1); coinMound(q, 300, WB, 160, 70, r, 1); });
  cell(7, (q, r) => { coinMound(q, 512, WB, 200, 80, r, 1); goblet(q, 700, WB - 10, 60, r); });
});
// --- flame + scroll
const tFlame = () => tex(256, 512, (g) => blurred(g, 256, 512, 2, (q) => { radial(q, 128, 380, 130, "rgba(255,140,40,0.6)");
  q.beginPath(); q.moveTo(128, 60); q.bezierCurveTo(200, 200, 230, 330, 190, 440); q.quadraticCurveTo(128, 500, 66, 440); q.bezierCurveTo(26, 330, 56, 200, 128, 60); q.fillStyle = "#ff7a1a"; q.fill();
  q.beginPath(); q.moveTo(128, 170); q.bezierCurveTo(176, 260, 190, 350, 160, 430); q.quadraticCurveTo(128, 470, 96, 430); q.bezierCurveTo(66, 350, 80, 260, 128, 170); q.fillStyle = "#ffc23a"; q.fill();
  q.beginPath(); q.moveTo(128, 290); q.bezierCurveTo(154, 340, 158, 390, 140, 440); q.quadraticCurveTo(128, 456, 116, 440); q.bezierCurveTo(98, 390, 102, 340, 128, 290); q.fillStyle = "#fff6c0"; q.fill(); }));
const tScroll = () => tex(1024, 512, (g) => { const r = rng(480);
  g.beginPath(); g.moveTo(170, 120); g.quadraticCurveTo(512, 90, 854, 120); g.lineTo(854, 390); g.quadraticCurveTo(512, 360, 170, 390); g.closePath(); inked(g, vgrad(g, 100, 400, [[0, "#f8e4b0"], [1, "#d8b478"]]), 5);
  g.save(); g.clip(); for (let k = 0; k < 30; k++) { g.fillStyle = "rgba(140,90,40,0.12)"; ell(g, 170 + r() * 684, 110 + r() * 280, 10 + r() * 40, 6 + r() * 20); g.fill(); }
  g.strokeStyle = "#7a4a22"; g.lineWidth = 5; g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU; const rr2 = 70 + vnoise(k, 1, 7, 40) * 40; g.lineTo(420 + Math.cos(a) * rr2 * 1.4, 250 + Math.sin(a) * rr2 * 0.8); } g.closePath(); g.stroke(); g.fillStyle = "rgba(90,160,80,0.35)"; g.fill();
  g.beginPath(); for (let k = 0; k <= 30; k++) { const a = k / 30 * TAU; const rr2 = 40 + vnoise(k, 2, 7, 30) * 25; g.lineTo(700 + Math.cos(a) * rr2, 190 + Math.sin(a) * rr2 * 0.8); } g.closePath(); g.stroke(); g.fill();
  g.setLineDash([12, 12]); g.lineWidth = 5; g.strokeStyle = "#a02a1a"; g.beginPath(); g.moveTo(330, 300); g.bezierCurveTo(420, 200, 560, 330, 690, 205); g.stroke(); g.setLineDash([]);
  g.lineWidth = 9; g.beginPath(); g.moveTo(675, 190); g.lineTo(705, 220); g.moveTo(705, 190); g.lineTo(675, 220); g.stroke();
  g.strokeStyle = "#7a4a22"; g.lineWidth = 3; g.beginPath(); g.arc(270, 170, 30, 0, TAU); g.stroke(); poly(g, [[270, 132], [278, 170], [270, 208], [262, 170]]); g.fillStyle = "#7a4a22"; g.fill();
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(560 + k * 30, 330); g.lineTo(575 + k * 30, 305); g.lineTo(590 + k * 30, 330); g.stroke(); }
  g.restore();
  [[150, 190], [874, 834]].forEach(([x]) => { g.beginPath(); g.roundRect(x - 34, 100, 68, 310, 30); inked(g, vgrad(g, 100, 410, [[0, "#f0d8a0"], [1, "#b8925a"]]), 4); g.beginPath(); g.roundRect(x - 16, 70, 32, 370, 12); inked(g, "#6a3a1a", 4); [70, 440].forEach((y) => { g.beginPath(); g.arc(x, y, 22, 0, TAU); inked(g, goldGrad(g, y - 22, y + 22), 3); }); });
  for (let k = 0; k < 8; k++) sparkle(g, 190 + r() * 640, 130 + r() * 250, 10 + r() * 10);
});

// the map scroll lies tilted on the pedestal top, turned toward the camera like a reading stand
const Scroll: React.FC<{ map: THREE.Texture; y: number }> = ({ map, y }) => {
  const { camera } = useThree(); const ry = Math.atan2(camera.position.x - PED[0], camera.position.z - PED[2]);
  return <group position={[PED[0], y, PED[2]]} rotation={[0, ry, 0]}><mesh rotation={[-1.05, 0, 0]} position={[0, 0.12, 0]}><planeGeometry args={[1.0, 0.5]} />
    <meshBasicMaterial map={map} transparent alphaTest={0.03} side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh></group>;
};
const T_CACHE: { T?: any } = {};
const atlas = (t: THREE.Texture, i: number, cols: number, rows: number) => { const c = t.clone(); c.repeat.set(1 / cols, 1 / rows); c.offset.set((i % cols) / cols, 1 - (Math.floor(i / cols) + 1) / rows); c.needsUpdate = true; return c; };
const buildTreasure = () => {
  if (T_CACHE.T) return T_CACHE.T;
  if (!DET) DET = detTex();
  const L = T_LOOK, pl: [V3, string, number] = [[PED[0], 2.2, PED[2]], "#c87a30", 9];
  const wallT = tWall(); wallT.wrapS = THREE.RepeatWrapping;
  const wallGeo = new THREE.CylinderGeometry(T_R, T_R, T_H, 240, 1, true); { const uv = wallGeo.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, -uv.getX(i) * 3); } wallGeo.translate(0, T_H / 2, 0);
  const glow = tGlyphGlow(); glow.wrapS = THREE.RepeatWrapping;
  const ceilShape = new THREE.Shape(); ceilShape.absarc(0, 0, T_R + 0.3, 0, TAU, false); const hole = new THREE.Path(); hole.absarc(PED[0], -PED[2], 1.55, 0, TAU, true); ceilShape.holes.push(hole);
  const ceilGeo = new THREE.ShapeGeometry(ceilShape, 64); { const p = ceilGeo.attributes.position as THREE.BufferAttribute, uv = ceilGeo.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 25 + 0.5, p.getY(i) / 25 + 0.5); }
  const colT = tColumn(); colT.wrapS = THREE.RepeatWrapping;
  const colGeo = new THREE.CylinderGeometry(0.55, 0.62, 8.6, 24, 1, true); colGeo.translate(0, 0.7 + 4.3, 0);
  const capGeo = new THREE.BoxGeometry(1.7, 0.7, 1.7); capGeo.translate(0, 9.65, 0); const baseGeo = new THREE.BoxGeometry(1.6, 0.7, 1.6); baseGeo.translate(0, 0.35, 0);
  const stoneT = tex(512, 512, (g) => { const r = rng(9); g.fillStyle = "#7a6a52"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? "rgba(20,14,8,0.2)" : "rgba(255,230,180,0.12)"; ell(g, r() * 512, r() * 512, 4 + r() * 20, 2 + r() * 8); g.fill(); }
    g.fillStyle = "#d8a030"; g.fillRect(0, 0, 512, 14); g.fillRect(0, 498, 512, 14); });
  // pedestal: stepped drums + carved shaft + top slab
  const ped = [new THREE.CylinderGeometry(1.05, 1.15, 0.22, 40), new THREE.CylinderGeometry(0.78, 0.86, 0.22, 40), new THREE.CylinderGeometry(0.36, 0.44, 0.88, 32), new THREE.CylinderGeometry(0.6, 0.52, 0.12, 40)];
  [0.11, 0.33, 0.88, 1.38].forEach((y, i) => ped[i].translate(PED[0], y, PED[2]));
  const pedGeo = mergeGeometries(ped.map((g) => g.toNonIndexed())); const pedInk = mergeGeometries(ped.map((g) => { const c = g.clone().toNonIndexed(); c.translate(-PED[0], 0, -PED[2]); c.scale(1.03, 1.06, 1.03); c.translate(PED[0], 0, PED[2]); return c; }));
  const tall = tTall(), wide = tWide();
  return (T_CACHE.T = { L, wallGeo, ceilGeo, colGeo, capGeo, baseGeo, pedGeo, pedInk,
    wallMat: paintMat(L, { map: wallT, alphaT: 0, detK: 0.35, detS: 6, rim: 0.05, soft: 0.6, pl, side: THREE.BackSide }),
    glowMat: new THREE.MeshBasicMaterial({ map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false, color: "#7affe8" }),
    ceilMat: paintMat(L, { map: tCeil(), alphaT: 0, rim: 0, soft: 0.5, pl: [[PED[0], 8, PED[2]], "#ffb050", 6] }),
    floorMat: paintMat(L, { map: tFloor(), alphaT: 0, rim: 0, soft: 0.5, pl: [[PED[0], 0.5, PED[2]], "#ff9a40", 5] }),
    colMat: paintMat(L, { map: colT, alphaT: 0, detK: 0.4, detS: 3, rim: 0.3, soft: 0.5, pl }), stoneMat: paintMat(L, { map: stoneT, alphaT: 0, detK: 0.4, detS: 2, rim: 0.3, soft: 0.5, pl }),
    pedMat: paintMat(L, { map: stoneT, alphaT: 0, detK: 0.4, detS: 2, rim: 0.4, soft: 0.5, pl: [[PED[0], 4, PED[2]], "#ffc060", 4], emis: 0.15 }),
    tall: Array.from({ length: 8 }, (_, i) => atlas(tall, i, 8, 1)), wide: Array.from({ length: 8 }, (_, i) => atlas(wide, i, 2, 4)), flame: tFlame(), scroll: tScroll(), skyHole: tex(4, 4, (g) => { g.fillStyle = "#fff4d8"; g.fillRect(0, 0, 4, 4); }) });
};
const at = (a: number, r: number): V3 => { const t = THREE.MathUtils.degToRad(a); return [Math.sin(t) * r, 0, Math.cos(t) * r]; };
const T_STATUES: [number, number, number][] = [[100, 0, 4.4], [148, 2, 4.6], [252, 1, 4.4], [298, 3, 4.6], [0, 1, 4.5]];
const T_BRAZ: [number, number][] = [[122, 8.2], [170, 9.4], [232, 8.6], [275, 8.2], [74, 8.8], [318, 9.0], [36, 10.2], [324, 10.2]];
const T_WIDE: [number, number, number, number][] = [[116, 7.4, 0, 1.6], [190, 9.8, 1, 1.0], [242, 7.8, 6, 1.4], [284, 6.6, 2, 1.25], [66, 8.6, 6, 1.2], [150, 6.4, 3, 1.15], [258, 5.6, 4, 0.9], [138, 5.4, 5, 0.8], [215, 5.2, 7, 0.75], [300, 8.6, 1, 1.2], [92, 6.2, 7, 0.8], [204, 8.0, 0, 1.5], [170, 6.0, 7, 0.7], [270, 9.6, 0, 1.4], [84, 9.8, 1, 1.2], [20, 10.3, 6, 1.2], [342, 10.3, 0, 1.3], [52, 10.2, 3, 1.0], [306, 10.2, 2, 1.0]];
const T_TALLP: [number, number, number, number][] = [[136, 8.4, 7, 2.3], [108, 6.6, 6, 2.0], [262, 8.8, 6, 2.2], [306, 7.0, 7, 2.0]];

const Treasure: React.FC<{ t: number }> = ({ t }) => {
  const T = buildTreasure();
  const flick = (s: number) => 0.85 + 0.15 * Math.sin(t * 17 + s) * Math.sin(t * 7.3 + s * 2.1);
  const pulse = 0.55 + 0.25 * Math.sin(t * 1.4);
  T.glowMat.opacity = pulse;
  return (<group>
    <mesh><sphereGeometry args={[140, 16, 12]} /><meshBasicMaterial color="#0a0806" side={THREE.BackSide} depthWrite={false} fog={false} /></mesh>
    <mesh geometry={T.wallGeo} material={T.wallMat} />
    <mesh geometry={T.wallGeo} material={T.glowMat} scale={[0.995, 1, 0.995]} />
    <mesh geometry={T.ceilGeo} material={T.ceilMat} position={[0, T_H, 0]} rotation={[Math.PI / 2, 0, 0]} />
    {/* daylight beyond the hole */}
    <mesh position={[PED[0], T_H + 3, PED[2]]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[4, 32]} /><meshBasicMaterial color="#fff2d0" side={THREE.DoubleSide} fog={false} toneMapped={false} /></mesh>
    <Glow p={[PED[0], T_H + 0.5, PED[2]]} s={9} c="#ffe0a0" o={0.8} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={T.floorMat}><circleGeometry args={[T_R + 0.3, 128]} /></mesh>
    {/* carved columns round the chamber */}
    {Array.from({ length: 10 }, (_, i) => { const p = at(18 + i * 36, 10.8); return <group key={"c" + i} position={p}>
      <mesh geometry={T.colGeo} material={T.colMat} /><mesh geometry={T.capGeo} material={T.stoneMat} /><mesh geometry={T.baseGeo} material={T.stoneMat} />
      <mesh geometry={T.capGeo} material={inkMat} scale={[1.04, 1.06, 1.04]} position={[0, -0.58, 0]} /><mesh geometry={T.baseGeo} material={inkMat} scale={[1.04, 1.08, 1.04]} /></group>; })}
    {/* guardian statues between the columns */}
    {T_STATUES.map(([a, k, h], i) => <Card key={"s" + i} map={T.tall[k]} pos={at(a, 10.0)} h={h} />)}
    {/* pedestal with the old map scroll in the sun shaft */}
    <mesh geometry={T.pedGeo} material={T.pedMat} /><mesh geometry={T.pedInk} material={inkMat} />
    <Scroll map={T.scroll} y={1.47 + 0.03 * Math.sin(t * 1.2)} />
    <Glow p={[PED[0], 1.75, PED[2]]} s={2.6} c="#ffd080" o={0.55 + 0.1 * Math.sin(t * 2)} />
    <Shaft p={[PED[0], 5.6, PED[2]]} w={2.6} h={10} tilt={0.03} c="#ffd89a" o={0.4 + 0.05 * Math.sin(t * 0.8)} />
    <Shaft p={[PED[0] + 0.2, 5.6, PED[2]]} w={1.4} h={10} tilt={-0.02} c="#fff0c8" o={0.35} />
    {[0, 1, 2].map((i) => <Card key={"v" + i} map={T.tall[5]} pos={[PED[0] + [-1.2, 0.9, 0.1][i], T_H - 2.6, PED[2] + [0.4, -0.6, 1.2][i]]} h={2.6} />)}
    {/* braziers with animated flames */}
    {T_BRAZ.map(([a, r], i) => { const p = at(a, r); const f = flick(i * 3);
      return <React.Fragment key={"b" + i}><Card map={T.tall[4]} pos={p} h={1.9} />
        <Card map={T.flame} pos={[p[0], 1.02, p[2]]} h={0.95 * (0.92 + 0.12 * Math.sin(t * 11 + i))} w={0.48 * (1 + 0.06 * Math.sin(t * 7 + i * 2))} />
        <Glow p={[p[0], 1.35, p[2]]} s={3.6 * f} c="#ff9a40" o={0.7} /><Glow p={[p[0], 2.2, p[2]]} s={7 * f} c="#ff7020" o={0.18} /></React.Fragment>; })}
    {/* treasure: coin mounds, chests, goblets, crowns, gems, urns, idols */}
    {T_WIDE.map(([a, r, k, h], i) => <Card key={"w" + i} map={T.wide[k]} pos={at(a, r)} h={h} w={h * 2} flip={i % 2 === 1} />)}
    {T_TALLP.map(([a, r, k, h], i) => <Card key={"tp" + i} map={T.tall[k]} pos={at(a, r)} h={h} />)}
    {/* dust in the shaft, embers over braziers, faint teal glyph dust */}
    <MotesE t={t} n={140} box={[[PED[0] - 1.3, 0.3, PED[2] - 1.3], [PED[0] + 1.3, 9, PED[2] + 1.3]]} c="#ffe6a0" size={0.022} seed={31} />
    <MotesE t={t} n={120} box={[[-9, 0.3, -9], [9, 6, 4]]} c="#ffcf80" size={0.014} seed={33} />
    <MotesE t={t} n={50} box={[[-10, 3, -10], [10, 9, 6]]} c="#7affe8" size={0.02} seed={35} />
    <FogBand R={9.5} y={0} h={1.4} c="#ffb060" o={0.1} t={t} sp={0.006} />
    <FogBand R={11} y={5} h={5} c="#3ac0c0" o={0.06} t={t} sp={-0.004} />
  </group>);
};

export const WorldE: React.FC<{ theme: string; t: number }> = ({ theme, t }) => theme === "canyon" ? <Canyon t={t} /> : <Treasure t={t} />;
