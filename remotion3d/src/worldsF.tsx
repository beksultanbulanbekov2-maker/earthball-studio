// v3 worlds F (owner 2026-12-08: maximum detail, rich, atmospheric, cinematic, never empty or washed out).
// usahome : USA's big American home, the backyard at late golden afternoon. A large white clapboard house with a columned
//           porch, dormers, a brick chimney and a garage wing (basketball hoop); a US flag on a pole; a pool with animated
//           caustics and an inflatable flamingo; a green-copper Statue of Liberty garden replica on a plinth at the far end of
//           the pool; BBQ grill, picnic table, striped lawn, flower beds, big oaks, white picket fence all round, string party
//           lights with paper lanterns, balloons, garden lanterns, the neighbourhood beyond, soft clouds, sun shafts, pollen.
// Same drawing language as worldsE: real 3D masses shaded by one painted toon shader (key-light terminator, coloured shadows,
// warm bounce, rim light, distance haze) + canvas-painted camera-facing cards in warm brown ink. Deterministic from t.
// Layout (camera looks toward -z): the balls stand on the lawn at the origin; the house is behind them (front wall z = -18),
// the pool + statue + garage to the right, BBQ + picnic + flag + oaks to the left, the fence, shed, arbor and trees behind the camera.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Glow } from "./inst";
import { INK, rng, tex, blurred, vgrad, inked, mixc } from "./illus";

type G = CanvasRenderingContext2D; type V3 = [number, number, number];
const TAU = Math.PI * 2;
export const THEME_F: Record<string, string> = { pano_usa_home: "usahome" };

// ------------------------------------------------------------------ small helpers
const hash = (i: number, j: number, s: number) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vnoise = (x: number, y: number, s: number, P = 0) => { const i = Math.floor(x), j = Math.floor(y); const fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const w = (k: number) => (P ? ((k % P) + P) % P : k); const a = hash(w(i), j, s), b = hash(w(i + 1), j, s), c = hash(w(i), j + 1, s), d = hash(w(i + 1), j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x: number, y: number, s: number, o = 4, P = 0) => { let t = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { t += a * vnoise(x * f, y * f, s + k * 17, P ? P * f : 0); f *= 2; a *= 0.5; } return t / (1 - Math.pow(0.5, o)); };
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const radial = (g: G, x: number, y: number, r: number, c: string, a = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, c); gr.addColorStop(1, c.startsWith("rgba") ? c.replace(/,\s*[\d.]+\)$/, ",0)") : "rgba(0,0,0,0)"); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; };
const wrapX = (W: number, x: number, w: number, f: (x: number) => void) => { f(x); if (x - w < 0) f(x + W); if (x + w > W) f(x - W); };
const poly = (g: G, pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const ell = (g: G, x: number, y: number, rx: number, ry: number, rot = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); };
const rect = (g: G, x: number, y: number, w: number, h: number) => { g.beginPath(); g.rect(x, y, w, h); };
const rrect = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const hgrad = (g: G, x0: number, x1: number, stops: [number, string][]) => { const gr = g.createLinearGradient(x0, 0, x1, 0); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
const lin = (c: string) => new THREE.Color(c);
const line = (g: G, pts: number[][], c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };

// ------------------------------------------------------------------ the painted toon shader (same model as worldsE)
const VS = `attribute float aSh; varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vSh;
void main(){ vUv = uv; vSh = aSh; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `uniform sampler2D map; uniform sampler2D det; uniform float detK; uniform float detS; uniform float tri; uniform float alphaT;
uniform vec3 sunDir; uniform vec3 litC; uniform vec3 shdC; uniform vec3 sunC; uniform vec3 hazeC; uniform vec3 tint;
uniform float hazeD; uniform float hazeMax; uniform float rimK; uniform float soft; uniform float emis; uniform vec3 bncC; uniform float sat;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vSh;
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec4 b;
  if (tri > 0.0) { vec3 an = pow(abs(n), vec3(3.0)); an /= (an.x + an.y + an.z);
    b = texture2D(map, vW.zy * tri) * an.x + texture2D(map, vW.xz * tri) * an.y + texture2D(map, vW.xy * tri) * an.z; b.a = 1.0; }
  else b = texture2D(map, vUv);
  if (b.a < alphaT) discard;
  vec3 col = b.rgb * tint;
  if (detK > 0.0) { vec2 du = tri > 0.0 ? (vW.xz + vW.zy) * detS : vUv * detS; float d = texture2D(det, du).r * 0.65 + texture2D(det, du * 4.3 + 0.37).r * 0.35; col *= mix(1.0, 0.5 + d, detK); }
  float ndl = dot(n, sunDir);
  float lit = smoothstep(-0.06, soft, ndl) * (1.0 - vSh);
  vec3 light = mix(shdC, litC, lit);
  light += bncC * max(dot(n, normalize(vec3(-sunDir.x, -0.3, -sunDir.z))), 0.0) * (1.0 - lit);
  light += bncC * 0.6 * max(-n.y, 0.0);
  col = col * light + col * emis;
  vec3 V = normalize(cameraPosition - vW);
  float fr = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);
  col += rimK * fr * sunC * (0.35 + 0.65 * lit);
  float dist = length(cameraPosition - vW);
  float h = (1.0 - exp(-dist * hazeD)) * hazeMax;
  float sd = pow(clamp(dot(-V, normalize(vec3(sunDir.x, 0.1, sunDir.z))), 0.0, 1.0), 4.0);
  vec3 hz = mix(hazeC, sunC, sd * 0.35);
  col = mix(col, hz, clamp(h, 0.0, 0.9));
  float lum = dot(col, vec3(0.299, 0.587, 0.114)); col = max(mix(vec3(lum), col, sat), 0.0);
  gl_FragColor = vec4(col, b.a);
  #include <colorspace_fragment>
}`;
type Look = { sun: V3; lit: V3; shd: V3; bnc: V3; sat: number; sunC: string; haze: string; hazeD: number; hazeMax: number };
const LOOK: Look = { sun: [-0.8, 0.42, 0.2], lit: [1.0, 0.86, 0.66], shd: [0.42, 0.42, 0.62], bnc: [0.14, 0.11, 0.05], sat: 1.12, sunC: "#ffb45a", haze: "#e8b896", hazeD: 0.012, hazeMax: 0.42 };
const SUN = new THREE.Vector3(...LOOK.sun).normalize();
let DET: THREE.Texture | null = null;
type MatO = { map: THREE.Texture; tri?: number; detK?: number; detS?: number; alphaT?: number; rim?: number; soft?: number; tint?: string; emis?: number; side?: THREE.Side; det?: THREE.Texture };
const paintMat = (o: MatO, L: Look = LOOK) => {
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: o.side ?? THREE.DoubleSide, fog: false,
    uniforms: { map: { value: o.map }, det: { value: o.det ?? DET ?? o.map }, detK: { value: o.detK ?? 0 }, detS: { value: o.detS ?? 4 }, tri: { value: o.tri ?? 0 }, alphaT: { value: o.alphaT ?? 0 },
      sunDir: { value: SUN.clone() }, litC: { value: new THREE.Vector3(...L.lit) }, shdC: { value: new THREE.Vector3(...L.shd) }, sunC: { value: lin(L.sunC) }, hazeC: { value: lin(L.haze) },
      tint: { value: lin(o.tint ?? "#ffffff") }, hazeD: { value: L.hazeD }, hazeMax: { value: L.hazeMax }, rimK: { value: o.rim ?? 0.18 }, soft: { value: o.soft ?? 0.35 }, emis: { value: o.emis ?? 0 },
      bncC: { value: new THREE.Vector3(...L.bnc) }, sat: { value: L.sat } } });
  (m as any).defaultAttributeValues = { ...(m as any).defaultAttributeValues, aSh: [0] };
  return m;
};
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, fog: false });

// camera-facing painted card (props, plants, trees)
const Card: React.FC<{ map: THREE.Texture; pos: V3; h: number; w?: number; tint?: string; flip?: boolean; rz?: number }> = ({ map, pos, h, w, tint, flip, rz = 0 }) => {
  const { camera } = useThree(); const ry = Math.atan2(camera.position.x - pos[0], camera.position.z - pos[2]);
  return <group position={[pos[0], pos[1], pos[2]]} rotation={[0, ry, 0]}><mesh position={[0, h / 2, 0]} rotation={[0, 0, rz]} scale={[flip ? -1 : 1, 1, 1]}><planeGeometry args={[w ?? h / 2, h]} />
    <meshBasicMaterial map={map} color={tint ?? "#ffffff"} transparent alphaTest={0.08} fog={false} toneMapped={false} side={THREE.DoubleSide} /></mesh></group>;
};
// fixed painted panel (things fixed on walls / railings)
const Panel: React.FC<{ map: THREE.Texture; pos: V3; w: number; h: number; ry?: number; tint?: string }> = ({ map, pos, w, h, ry = 0, tint }) => (
  <mesh position={pos} rotation={[0, ry, 0]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={map} color={tint ?? "#ffffff"} transparent alphaTest={0.08} fog={false} toneMapped={false} side={THREE.DoubleSide} /></mesh>);
const Ring: React.FC<{ map: THREE.Texture; R: number; y0: number; H: number; rep: number; tint?: string }> = ({ map, R, y0, H, rep, tint }) => {
  const m = useMemo(() => { const t = map.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(-rep, 1); t.needsUpdate = true; return t; }, [map, rep]);
  return <mesh position={[0, y0 + H / 2, 0]}><cylinderGeometry args={[R, R, H, 200, 1, true]} /><meshBasicMaterial map={m} color={tint ?? "#ffffff"} side={THREE.BackSide} transparent alphaTest={0.02} fog={false} toneMapped={false} /></mesh>;
};
let _shaft: THREE.Texture | null = null;
const shaftTex = () => _shaft ?? (_shaft = tex(128, 512, (g) => { const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 512); const v = g.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, "rgba(0,0,0,0.75)"); v.addColorStop(0.25, "rgba(0,0,0,0)"); v.addColorStop(0.7, "rgba(0,0,0,0.25)"); v.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = v; g.fillRect(0, 0, 128, 512); }));
const Shaft: React.FC<{ p: V3; w: number; h: number; tilt: number; c: string; o: number }> = ({ p, w, h, tilt, c, o }) => {
  const { camera } = useThree(); const ry = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]);
  return <group position={p} rotation={[0, ry, 0]}><mesh rotation={[0, 0, tilt]}><planeGeometry args={[w, h]} />
    <meshBasicMaterial map={shaftTex()} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} side={THREE.DoubleSide} /></mesh></group>;
};
let _fog: THREE.Texture | null = null;
const fogTex = () => _fog ?? (_fog = tex(1024, 256, (g) => blurred(g, 1024, 256, 12, (q) => { const r = rng(3); for (let i = 0; i < 40; i++) { q.fillStyle = "rgba(255,255,255,0.35)";
  const x = r() * 1024, y = 128 + (r() - 0.5) * 80, rx = 80 + r() * 140, ry = 30 + r() * 30; wrapX(1024, x, rx, (xx) => { ell(q, xx, y, rx, ry); q.fill(); }); } }), true));
const FogBand: React.FC<{ R: number; y: number; h: number; c: string; o: number; t: number; sp: number }> = ({ R, y, h, c, o, t, sp }) => {
  const m = useMemo(() => { const x = fogTex().clone(); x.wrapS = THREE.RepeatWrapping; x.repeat.set(3, 1); x.needsUpdate = true; return x; }, []);
  m.offset.x = t * sp;
  return <mesh position={[0, y + h / 2, 0]}><cylinderGeometry args={[R, R, h, 96, 1, true]} /><meshBasicMaterial map={m} color={c} transparent opacity={o} side={THREE.BackSide} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} /></mesh>;
};
let _puff: THREE.Texture | null = null;
const puffTex = () => _puff ?? (_puff = tex(256, 256, (g) => blurred(g, 256, 256, 10, (q) => { const r = rng(5);
  for (let i = 0; i < 16; i++) { const a = r() * TAU, d = r() * 50; radial(q, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.7, 40 + r() * 40, "rgba(255,255,255,0.55)"); } })));
const Puff: React.FC<{ p: V3; s: number; c: string; o: number }> = ({ p, s, c, o }) => (
  <sprite position={p} scale={[s, s * 0.8, s]}><spriteMaterial map={puffTex()} color={c} transparent opacity={o} depthWrite={false} fog={false} /></sprite>);
// floating pollen / dust motes, hidden within 1.6 m of the lens
const Motes: React.FC<{ t: number; n: number; box: [V3, V3]; c: string; size: number; seed: number }> = ({ t, n, box, c, size, seed }) => {
  const { camera } = useThree();
  const base = useMemo(() => { const r = rng(seed * 13 + 1); return Array.from({ length: n }, () => [r(), r(), r(), r() * TAU, 0.3 + r() * 0.7]); }, [n, seed]);
  const mesh = useMemo(() => new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), n), [n, c]);
  const o = new THREE.Object3D(), cp = camera.position;
  base.forEach(([x0, y0, z0, ph, sp], i) => { const x = box[0][0] + (box[1][0] - box[0][0]) * ((x0 + Math.sin(t * 0.15 * sp + ph) * 0.03 + 1) % 1), y = box[0][1] + (box[1][1] - box[0][1]) * ((y0 + t * 0.015 * sp) % 1), z = box[0][2] + (box[1][2] - box[0][2]) * ((z0 + Math.cos(t * 0.11 * sp + ph) * 0.02 + 1) % 1);
    const d = Math.hypot(x - cp.x, y - cp.y, z - cp.z); const k = size * (0.6 + 0.6 * Math.abs(Math.sin(t * 1.3 * sp + ph))) * sstep(1.6, 2.6, d);
    o.position.set(x, y, z); o.scale.set(k, k, k); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ================================================================== LAYOUT (metres; camera looks toward -z)
const HX0 = -12, HX1 = 8, HZF = -18, HZB = -27, HH = 7.2, RIDGE = 11.0;           // main house block
const GX0 = 8, GX1 = 16, GZF = -11, GZB = -18, GH = 3.6, GRIDGE = 5.7;             // garage wing (door faces the yard)
const PX0 = -8.5, PX1 = 2.5, PZF = -14.6, PFH = 0.62, PRH = 3.25;                  // porch
const DOOR_X = -3;
const COLS = [-8.2, -6.15, -4.35, -1.65, 0.3, 2.2];
const POOL = { x0: 2.6, x1: 9.4, z0: -8.4, z1: -3.8, r: 0.9, y: 0.02 };
const DECK = { x0: 1.4, x1: 10.6, z0: -10.0, z1: -2.5 };
const COURT = { x0: 10.9, x1: 16.6, z0: -11, z1: -6.4 };
const STATUE: V3 = [6.0, 0, -11.0];
const FLAGP: V3 = [-9.7, 0, -13.4];
const BBQ: V3 = [-6.9, 0, -6.4];
const PICNIC: V3 = [-8.6, 0, -9.4];
const FX = 23, FZB = -25, FZF = 19;                                               // picket fence rectangle
const POSTL: V3 = [-8.9, 0, -2.4], POSTR: V3 = [10.4, 0, -2.0];                   // string-light posts
const OAKS: [number, number, number, number, number][] = [   // x, z, h, variant, flip
  [-16.5, -13.5, 13.5, 0, 0], [-17.5, -4.5, 12.5, 1, 1], [-19.5, 5.5, 13, 0, 1], [19.5, -15.5, 12.5, 1, 0], [19.8, -2.5, 13.5, 0, 0], [17.5, 9, 12, 1, 1],
  [-9, 15.5, 12.5, 1, 0], [8, 16, 13, 0, 1], [0.5, 22.5, 11, 1, 0], [-21, -21, 12, 1, 0], [21, -22, 11.5, 0, 1]];
const PATH: [number, number][] = [[-3, -13.2], [-3.4, -11.6], [-3.6, -10.0], [-3.2, -8.4], [-2.5, -6.9], [-1.7, -5.5], [-0.9, -4.2]];

// ================================================================== TEXTURES
const card = (draw: (q: G, r: () => number) => void, seed: number, w = 512, h = 1024, blur = 0.7) => tex(w, h, (g) => blurred(g, w, h, blur, (q) => draw(q, rng(seed))));
// tileable detail: soft speckle + short grass blades (multiplied in the shader)
const detTex = () => { const S = 512; const t = tex(S, S, (g) => { const r = rng(17);
  const img = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = 0.32 * fbm(x / 48, y / 48, 3, 3, S / 48) + 0.12 * vnoise(x / 4, y / 4, 9, S / 4) + 0.36; const c = Math.round(Math.min(1, v) * 255); const o = (y * S + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = c; img.data[o + 3] = 255; }
  g.putImageData(img, 0, 0); g.lineCap = "round";
  for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S, l = 5 + r() * 9, a = -Math.PI / 2 + (r() - 0.5) * 0.9; const dark = r() < 0.5;
    g.strokeStyle = dark ? `rgba(0,0,0,${0.08 + r() * 0.1})` : `rgba(255,255,255,${0.07 + r() * 0.09})`; g.lineWidth = 1 + r() * 1.2;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } }
}); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// --- sky dome: deep blue to gold, soft cumulus lit from the low sun on the left
const skyTex = () => tex(2048, 1024, (g) => {
  g.fillStyle = vgrad(g, 0, 1024, [[0, "#2c5a9c"], [0.2, "#4a7cb8"], [0.33, "#7ea4cc"], [0.41, "#c8c0bc"], [0.46, "#f2c69a"], [0.495, "#ffd49a"], [0.5, "#ffdca8"], [1, "#e8c49a"]]) as any; g.fillRect(0, 0, 2048, 1024);
  const r = rng(8);
  blurred(g, 2048, 1024, 3, (q) => {
    // high thin streaks
    for (let i = 0; i < 40; i++) { const x = r() * 2048, y = 170 + r() * 200, w = 120 + r() * 300, h = 3 + r() * 6;
      wrapX(2048, x, w, (xx) => { ell(q, xx, y, w, h); q.fillStyle = `rgba(255,236,214,${0.18 + r() * 0.2})`; q.fill(); }); }
    // soft cumulus puffs: violet-grey body, gold-pink lit tops toward the sun (left / low u)
    for (let i = 0; i < 46; i++) { const x = r() * 2048, y = 330 + r() * 150, w = 40 + r() * 110, n = 6 + Math.floor(r() * 7);
      const pts = Array.from({ length: n }, () => [(r() - 0.5) * w * 2, -r() * w * 0.45, w * (0.32 + r() * 0.4)]);
      wrapX(2048, x, w * 2.2, (xx) => {
        pts.forEach(([dx, dy, pr]) => { ell(q, xx + dx, y + dy, pr, pr * 0.62); q.fillStyle = "rgba(170,150,178,0.55)"; q.fill(); });
        pts.forEach(([dx, dy, pr]) => { ell(q, xx + dx - pr * 0.22, y + dy - pr * 0.18, pr * 0.78, pr * 0.46); q.fillStyle = "rgba(255,206,178,0.62)"; q.fill(); });
        pts.forEach(([dx, dy, pr]) => { ell(q, xx + dx - pr * 0.36, y + dy - pr * 0.28, pr * 0.42, pr * 0.24); q.fillStyle = "rgba(255,240,206,0.7)"; q.fill(); });
        ell(q, xx, y + w * 0.05, w * 1.6, w * 0.12); q.fillStyle = "rgba(150,128,160,0.35)"; q.fill(); }); }
  });
}, true);

// --- neighbourhood ring (R 55, y -0.5..15.5): houses with gables, porches, chimneys, big round trees, poles and wires
const NW = 6144, NH = 1024, NR = 55, NY0 = -0.5, NHm = 16;
const nbTex = () => tex(NW, NH, (g) => blurred(g, NW, NH, 1.2, (q) => {
  const ppx = NW / (TAU * NR / 2), ppy = NH / NHm;               // px per metre (2 repeats round the ring)
  const X = (m: number) => m * ppx, Y = (m: number) => NH - (m - NY0) * ppy, Lm = NW / ppx;
  const r = rng(77);
  const HC = ["#e9dcc8", "#d8c7a8", "#c9d4d8", "#e6cfc0", "#d0c0d8", "#f0e2c8", "#c8d8c4", "#e4d0a8"], RC = ["#5a5f72", "#6a5050", "#4c5866", "#6e6458", "#5c4e5c"];
  const tree = (x: number, base: number, h: number, w: number, hz: number) => { const c0 = mixc("#2e4a2a", "#9a9080", hz), c1 = mixc("#5a7a34", "#b8a888", hz), c2 = mixc("#c8b860", "#e8c8a0", hz);
    wrapX(NW, X(x), X(w), (xx) => { q.fillStyle = mixc("#3a2a20", "#9a8878", hz); q.fillRect(xx - X(0.25), Y(base + h * 0.45), X(0.5), Y(base) - Y(base + h * 0.45));
      const rr = rng(Math.floor(x * 31)); for (let k = 0; k < 9; k++) { const a = rr() * TAU, d = rr() * 0.4, px = xx + Math.cos(a) * X(w) * d, py = Y(base + h * 0.62) + Math.sin(a) * (Y(0) - Y(h)) * 0.22 * d, rx = X(w) * (0.32 + rr() * 0.2), ry = (Y(0) - Y(h)) * (0.2 + rr() * 0.1);
        ell(q, px, py, rx + 3, ry + 3); q.fillStyle = rgba(INK, 0.5 * (1 - hz)); q.fill(); ell(q, px, py, rx, ry); q.fillStyle = c0; q.fill(); ell(q, px - rx * 0.2, py - ry * 0.2, rx * 0.72, ry * 0.68); q.fillStyle = c1; q.fill();
        ell(q, px - rx * 0.42, py - ry * 0.4, rx * 0.34, ry * 0.3); q.fillStyle = rgba(c2, 0.8); q.fill(); } }); };
  const house = (x: number, w: number, h: number, hz: number) => { const body = mixc(HC[Math.floor(r() * HC.length)], "#c8a898", hz * 0.6), roof = mixc(RC[Math.floor(r() * RC.length)], "#a89090", hz * 0.6), rh = w * (0.28 + r() * 0.12);
    const twoGable = r() < 0.45;
    wrapX(NW, X(x), X(w), (xx) => { const x0 = xx - X(w / 2), x1 = xx + X(w / 2);
      rect(q, x0, Y(h), x1 - x0, Y(0) - Y(h)); q.fillStyle = vgrad(q, Y(h), Y(0), [[0, mixc(body, "#ffe0b0", 0.25)], [1, mixc(body, "#7a6a80", 0.25)]]) as any; q.fill(); q.lineWidth = 2; q.strokeStyle = rgba(INK, 0.7 * (1 - hz)); q.stroke();
      q.fillStyle = rgba("#ffd090", 0.35); q.fillRect(x0, Y(h), X(0.4), Y(0) - Y(h));
      // windows (warm lit glass) in two rows
      const nw = Math.max(2, Math.round(w / 2.6)); for (let k = 0; k < nw; k++) { const wx = x0 + (x1 - x0) * (k + 0.5) / nw; [h * 0.25, h * 0.66].forEach((wy, j) => { if (wy + 1.3 > h) return;
        rect(q, wx - X(0.45), Y(wy + 1.3), X(0.9), Y(wy) - Y(wy + 1.3)); q.fillStyle = r() < 0.4 ? mixc("#ffc870", "#e0b090", hz) : mixc("#5a6a80", "#a89aa0", hz); q.fill(); q.strokeStyle = mixc("#ffffff", "#d0c0b8", hz); q.lineWidth = 3; q.stroke();
        q.fillStyle = mixc("#2e4a3c", "#9a9a90", hz); q.fillRect(wx - X(0.75), Y(wy + 1.3), X(0.26), Y(wy) - Y(wy + 1.3)); q.fillRect(wx + X(0.49), Y(wy + 1.3), X(0.26), Y(wy) - Y(wy + 1.3)); }); }
      // roof
      const ov = X(0.5); poly(q, [[x0 - ov, Y(h) + 6], [x1 + ov, Y(h) + 6], twoGable ? [x1 - X(w * 0.25), Y(h + rh)] : [xx, Y(h + rh)], twoGable ? [x0 + X(w * 0.25), Y(h + rh)] : [xx, Y(h + rh)]]);
      q.fillStyle = vgrad(q, Y(h + rh), Y(h), [[0, mixc(roof, "#ffc890", 0.2)], [1, roof]]) as any; q.fill(); q.lineWidth = 2.5; q.strokeStyle = rgba(INK, 0.75 * (1 - hz)); q.stroke();
      for (let k = 1; k < 6; k++) { const yy = Y(h) - (Y(h) - Y(h + rh)) * k / 6; q.strokeStyle = rgba("#000000", 0.12); q.lineWidth = 1.5; q.beginPath(); q.moveTo(x0, yy); q.lineTo(x1, yy); q.stroke(); }
      q.strokeStyle = rgba("#ffd8a0", 0.7 * (1 - hz * 0.5)); q.lineWidth = 3; q.beginPath(); q.moveTo(x0 - ov, Y(h) + 6); q.lineTo(twoGable ? x0 + X(w * 0.25) : xx, Y(h + rh)); q.stroke();
      if (r() < 0.7) { const cx = x0 + X(w * (0.15 + r() * 0.2)); rect(q, cx, Y(h + rh * 0.95), X(0.7), Y(h + rh * 0.4) - Y(h + rh * 0.95)); q.fillStyle = mixc("#8a4a3a", "#b09090", hz); q.fill(); q.strokeStyle = rgba(INK, 0.6); q.lineWidth = 2; q.stroke(); }
    }); };
  // far row: hazy rooftops + trees; near row: full houses between big trees; bottom: neighbour fences and hedges
  for (let x = 0; x < Lm; x += 9 + r() * 10) tree(x, 0, 11 + r() * 5, 7 + r() * 4, 0.55);
  for (let x = 3; x < Lm; x += 14 + r() * 9) house(x, 9 + r() * 5, 5 + r() * 2.5, 0.4);
  for (let x = 6; x < Lm; x += 10 + r() * 14) tree(x, 0, 9 + r() * 5, 6 + r() * 4, 0.25);
  // utility poles with sagging wires
  const poles: number[] = []; for (let x = 4; x < Lm; x += 38) poles.push(x);
  poles.forEach((x, i) => { wrapX(NW, X(x), 20, (xx) => { q.fillStyle = "#5a4636"; q.fillRect(xx - 3, Y(10), 6, Y(0) - Y(10)); q.fillRect(xx - 26, Y(9.4), 52, 5); });
    const x2 = i + 1 < poles.length ? poles[i + 1] : poles[0] + Lm; q.strokeStyle = rgba("#3a3038", 0.5); q.lineWidth = 1.5;
    [9.6, 9.2].forEach((hy) => { q.beginPath(); for (let k = 0; k <= 20; k++) { const u = k / 20, px = X(x + (x2 - x) * u), py = Y(hy - 1.0 * 4 * u * (1 - u)); k ? q.lineTo(px, py) : q.moveTo(px, py); } q.stroke(); }); });
  // hedges + fences along the bottom
  for (let x = 0; x < Lm; x += 2) { const hh = 1.4 + 0.6 * vnoise(x / 6, 0, 5); wrapX(NW, X(x), X(2), (xx) => { ell(q, xx, Y(hh * 0.6), X(1.6), (Y(0) - Y(hh)) * 0.75); q.fillStyle = mixc("#33532c", "#8a8a70", 0.2); q.fill();
    ell(q, xx - X(0.3), Y(hh * 0.75), X(0.9), (Y(0) - Y(hh)) * 0.35); q.fillStyle = rgba("#a8b860", 0.6); q.fill(); }); }
  q.fillStyle = vgrad(q, Y(16), Y(0), [[0, "rgba(255,220,180,0)"], [0.6, "rgba(240,200,170,0.14)"], [1, "rgba(240,200,170,0.3)"]]) as any; q.fillRect(0, 0, NW, NH);
}), true);
// --- far ring (R 130, y -1..34): low hazy hills, treeline, a church steeple and a water tower in the haze
const farTex = () => tex(4096, 512, (g) => blurred(g, 4096, 512, 2.2, (q) => {
  const W = 4096, H = 512, ppx = W / (TAU * 130 / 2), ppy = H / 35, X = (m: number) => m * ppx, Y = (m: number) => H - (m + 1) * ppy, Lm = W / ppx; const r = rng(91);
  const ridge = (base: number, amp: number, c: string, s: number) => { q.beginPath(); q.moveTo(0, H); for (let x = 0; x <= W; x += 8) q.lineTo(x, Y(base + amp * fbm(x / W * 6, s, s, 4, 6))); q.lineTo(W, H); q.closePath(); q.fillStyle = c; q.fill(); };
  ridge(10, 12, "#a8909e", 3); ridge(6, 9, "#9a8a90", 5);
  // steeple + water tower (no lettering)
  [[0.18, 1], [0.66, 0]].forEach(([f, k]) => { const x = f * W; if (k) { q.fillStyle = "#b8a0a4"; rect(q, x - X(2), Y(16), X(4), Y(0) - Y(16)); q.fill(); poly(q, [[x - X(2.4), Y(16)], [x + X(2.4), Y(16)], [x, Y(30)]]); q.fill(); }
    else { q.strokeStyle = "#a8949c"; q.lineWidth = 3; for (let s = -1; s <= 1; s += 2) { q.beginPath(); q.moveTo(x + s * X(3), Y(0)); q.lineTo(x + s * X(1.6), Y(16)); q.stroke(); } ell(q, x, Y(19), X(4), Y(16) - Y(21)); q.fillStyle = "#b8a4ac"; q.fill(); poly(q, [[x - X(4), Y(20.5)], [x + X(4), Y(20.5)], [x, Y(24)]]); q.fill(); } });
  for (let x = 0; x < Lm; x += 2 + r() * 3) { const h = 6 + r() * 7, w = 3 + r() * 4; wrapX(W, X(x), X(w), (xx) => { ell(q, xx, Y(h * 0.6), X(w / 2), Y(0) - Y(h * 0.45)); q.fillStyle = mixc("#6a7a64", "#c0a4a0", 0.55 + r() * 0.1); q.fill(); }); }
  q.fillStyle = vgrad(q, 0, H, [[0, "rgba(255,214,170,0)"], [0.7, "rgba(250,206,170,0.3)"], [1, "rgba(250,206,170,0.6)"]]) as any; q.fillRect(0, 0, W, H);
}), true);

// --- lawn + patio + deck + court + beds + painted long shadows (disc R 56; 4096 px)
const GR = 56, GS = 4096, PPM = GS / (2 * GR);
const GP = (x: number, z: number): [number, number] => [(x + GR) * PPM, (z + GR) * PPM];
const poolPath = (g: G, x0: number, z0: number, x1: number, z1: number, rr0: number) => { const [a, b] = GP(x0, z0), [c, d] = GP(x1, z1); rrect(g, a, b, c - a, d - b, rr0 * PPM); };
const lawnTex = () => tex(GS, GS, (g) => {
  const r = rng(101);
  g.fillStyle = "#6e9e3e"; g.fillRect(0, 0, GS, GS);
  // mowing stripes along z (toward the house), alternating light / dark, slightly wavy
  for (let x = -GR; x < GR; x += 2.4) { const i = Math.round((x + GR) / 2.4); g.fillStyle = i % 2 ? "rgba(214,240,140,0.16)" : "rgba(20,60,20,0.10)";
    g.beginPath(); for (let z = -GR; z <= GR; z += 2) { const [px, py] = GP(x + 0.12 * Math.sin(z * 0.11 + i), z); z === -GR ? g.moveTo(px, py) : g.lineTo(px, py); }
    for (let z = GR; z >= -GR; z -= 2) { const [px, py] = GP(x + 2.4 + 0.12 * Math.sin(z * 0.11 + i + 1), z); g.lineTo(px, py); } g.closePath(); g.fill(); }
  // low frequency mottling (upscaled noise canvas)
  { const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N; const q = cv.getContext("2d")!; const img = q.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = fbm(x / 22, y / 22, 41, 4); const o = (y * N + x) * 4; const warm = v > 0.5;
      img.data[o] = warm ? 220 : 30; img.data[o + 1] = warm ? 210 : 70; img.data[o + 2] = warm ? 90 : 40; img.data[o + 3] = Math.round(Math.abs(v - 0.5) * 2 * 70); }
    q.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(cv, 0, 0, GS, GS); }
  // grass speckle
  for (let i = 0; i < 160000; i++) { const x = r() * GS, y = r() * GS; g.fillStyle = r() < 0.5 ? "rgba(30,70,25,0.16)" : "rgba(200,230,120,0.13)"; g.fillRect(x, y, 1, 1.5); }
  // flower beds: dark mulch with inked curvy edge + a scatter of painted blooms (the big plants are cards)
  const bed = (pts: [number, number][], seed: number) => { const rr = rng(seed); g.beginPath(); pts.forEach(([x, z], i) => { const [px, py] = GP(x, z); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath();
    g.fillStyle = "#5a3a26"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#3a2618"; g.stroke(); g.save(); g.clip();
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); const [ax, ay] = GP(Math.min(...xs), Math.min(...zs)), [bx, by] = GP(Math.max(...xs), Math.max(...zs));
    for (let k = 0; k < (bx - ax) * (by - ay) / 30; k++) { const px = ax + rr() * (bx - ax), py = ay + rr() * (by - ay); g.fillStyle = rr() < 0.5 ? "rgba(30,18,10,0.5)" : "rgba(140,96,60,0.5)"; g.fillRect(px, py, 3, 2); }
    for (let k = 0; k < (bx - ax) * (by - ay) / 90; k++) { const px = ax + rr() * (bx - ax), py = ay + rr() * (by - ay); ell(g, px, py, 5, 4); g.fillStyle = ["#3e7a32", "#58923c", "#2e6028"][k % 3]; g.fill();
      if (rr() < 0.5) { ell(g, px + 2, py - 2, 3, 3); g.fillStyle = ["#ff5a6a", "#ffd24a", "#ffffff", "#b06ae0", "#ff8a3a"][Math.floor(rr() * 5)]; g.fill(); } }
    g.restore(); };
  const box = (x0: number, z0: number, x1: number, z1: number, k = 0.4): [number, number][] => { const out: [number, number][] = []; for (let i = 0; i <= 8; i++) out.push([x0 + (x1 - x0) * i / 8, z0 + Math.sin(i * 1.7) * k * 0.3]);
    for (let i = 0; i <= 8; i++) out.push([x1 - (x1 - x0) * i / 8, z1 + Math.sin(i * 2.1 + 1) * k]); return out; };
  const circ = (cx: number, cz: number, rad: number): [number, number][] => Array.from({ length: 28 }, (_, i) => [cx + Math.cos(i / 28 * TAU) * rad * (1 + 0.06 * Math.sin(i * 3)), cz + Math.sin(i / 28 * TAU) * rad * (1 + 0.06 * Math.sin(i * 3))]);
  bed(box(HX0 - 0.4, HZF, PX0 - 0.1, HZF + 1.7), 1); bed(box(PX1 + 0.1, HZF, GX0, HZF + 1.6), 2);
  bed(box(PX0 + 0.1, PZF, DOOR_X - 1.2, PZF + 1.0, 0.2), 3); bed(box(DOOR_X + 1.2, PZF, PX1 - 0.1, PZF + 1.0, 0.2), 4);
  bed(circ(STATUE[0], STATUE[2], 1.7), 5); bed(circ(FLAGP[0], FLAGP[2], 1.1), 6);
  bed(box(-FX + 0.1, -16, -FX + 1.7, 12, 0.3), 7);
  bed(box(-14, FZF - 1.6, 14, FZF - 0.1, 0.4), 8); bed(box(FX - 1.6, -1, FX - 0.1, 14, 0.3), 9);
  OAKS.forEach(([x, z], i) => bed(circ(x, z, 1.4), 20 + i));
  // patio: irregular flagstones in front of the porch steps, extended left for the chairs
  { const rr = rng(55); const [ax, ay] = GP(-11.5, -14.7), [bx, by] = GP(3.2, -11.2); g.save(); rrect(g, ax, ay, bx - ax, by - ay, 1.2 * PPM); g.fillStyle = "#8a7a68"; g.fill(); g.clip();
    for (let y = ay; y < by; y += 0.55 * PPM) for (let x = ax - (rr() * 0.5) * PPM; x < bx; x += (0.6 + rr() * 0.4) * PPM) { const w = (0.55 + rr() * 0.35) * PPM, h = 0.5 * PPM;
      g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.lineTo(x + w / 2 + Math.cos(a) * w * 0.47 * (0.88 + rr() * 0.12), y + h / 2 + Math.sin(a) * h * 0.47 * (0.88 + rr() * 0.12)); } g.closePath();
      g.fillStyle = ["#d8c4a4", "#c8b090", "#e0cfb0", "#bfa888", "#d0b898"][Math.floor(rr() * 5)]; g.fill(); g.lineWidth = 2; g.strokeStyle = "rgba(60,44,32,0.7)"; g.stroke();
      ell(g, x + w * 0.4, y + h * 0.35, w * 0.25, h * 0.12); g.fillStyle = "rgba(255,240,210,0.35)"; g.fill(); }
    g.restore(); g.lineWidth = 4; g.strokeStyle = "#4a3828"; rrect(g, ax, ay, bx - ax, by - ay, 1.2 * PPM); g.stroke(); }
  // stepping-stone path from the porch steps into the lawn
  for (let i = 0; i < 22; i++) { const u = i / 21 * (PATH.length - 1), k = Math.min(PATH.length - 2, Math.floor(u)), f = u - k; const x = PATH[k][0] + (PATH[k + 1][0] - PATH[k][0]) * f, z = PATH[k][1] + (PATH[k + 1][1] - PATH[k][1]) * f;
    if (z > -11.2 + 0.0 && z < -11.0) continue; if (z < -11.2) continue; const [px, py] = GP(x + (i % 2 ? 0.12 : -0.12), z); const rr = rng(300 + i);
    ell(g, px + 4, py + 5, 0.36 * PPM, 0.24 * PPM, rr() * 0.6); g.fillStyle = "rgba(20,40,20,0.35)"; g.fill();
    ell(g, px, py, 0.34 * PPM, 0.24 * PPM, rr() * 0.6); inked(g, ["#d8c8ac", "#c8b496", "#e2d4b8"][i % 3], 2.5); ell(g, px - 4, py - 3, 0.18 * PPM, 0.1 * PPM); g.fillStyle = "rgba(255,245,220,0.45)"; g.fill(); }
  // pool deck: warm concrete with joints, wet splashes, coping shadow
  { g.save(); poolPath(g, DECK.x0, DECK.z0, DECK.x1, DECK.z1, 0.6); g.fillStyle = "#cdb698"; g.fill(); g.clip(); const rr = rng(60);
    for (let i = 0; i < 6000; i++) { const [px, py] = GP(DECK.x0 + rr() * (DECK.x1 - DECK.x0), DECK.z0 + rr() * (DECK.z1 - DECK.z0)); g.fillStyle = rr() < 0.5 ? "rgba(120,96,70,0.18)" : "rgba(255,250,235,0.3)"; g.fillRect(px, py, 2, 2); }
    g.strokeStyle = "rgba(120,96,74,0.6)"; g.lineWidth = 2; for (let x = DECK.x0; x < DECK.x1; x += 1.5) { const [a, b] = GP(x, DECK.z0), [, d] = GP(x, DECK.z1); g.beginPath(); g.moveTo(a, b); g.lineTo(a, d); g.stroke(); }
    for (let z = DECK.z0; z < DECK.z1; z += 1.5) { const [a, b] = GP(DECK.x0, z), [c] = GP(DECK.x1, z); g.beginPath(); g.moveTo(a, b); g.lineTo(c, b); g.stroke(); }
    for (let i = 0; i < 26; i++) { const a = rr() * TAU, x = (POOL.x0 + POOL.x1) / 2 + Math.cos(a) * 4.2, z = (POOL.z0 + POOL.z1) / 2 + Math.sin(a) * 2.9; const [px, py] = GP(x, z); ell(g, px, py, (0.2 + rr() * 0.4) * PPM, (0.12 + rr() * 0.2) * PPM, rr() * 3); g.fillStyle = "rgba(150,120,90,0.28)"; g.fill(); }
    g.restore(); poolPath(g, DECK.x0, DECK.z0, DECK.x1, DECK.z1, 0.6); g.lineWidth = 4; g.strokeStyle = "#5a4a3a"; g.stroke(); }
  // basketball court pad by the garage with painted key
  { const [ax, ay] = GP(COURT.x0, COURT.z0), [bx, by] = GP(COURT.x1, COURT.z1); rect(g, ax, ay, bx - ax, by - ay); g.fillStyle = "#cfc4b2"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#5a4a3a"; g.stroke();
    const cx = GP((GX0 + GX1) / 2, 0)[0]; g.strokeStyle = "rgba(255,255,250,0.9)"; g.lineWidth = 5; rect(g, cx - 1.0 * PPM, ay, 2.0 * PPM, 3.0 * PPM); g.stroke(); g.beginPath(); g.arc(cx, ay + 3.0 * PPM, 1.0 * PPM, 0, Math.PI); g.stroke();
    g.beginPath(); g.arc(cx, ay + 0.3 * PPM, 3.6 * PPM, 0.15, Math.PI - 0.15); g.stroke(); }
  // ground under the garage / house edges: thin gravel drip strip
  { const [ax, ay] = GP(HX0 - 0.6, HZF - 0.2), [bx] = GP(HX1, 0); g.fillStyle = "#8a8070"; g.fillRect(ax, ay, bx - ax, 0.25 * PPM); }
  // painted long shadows (sun low on the left): soft cool shapes stretched toward +x
  { const cv = document.createElement("canvas"); cv.width = cv.height = GS; const q = cv.getContext("2d")!; q.fillStyle = "#000";
    const D: [number, number] = [0.976, -0.22];
    const blob = (x: number, z: number, len: number, wid: number, a = 1) => { const [px, py] = GP(x + D[0] * len / 2, z + D[1] * len / 2); q.globalAlpha = a; ell(q, px, py, len / 2 * PPM, wid / 2 * PPM, Math.atan2(D[1], D[0])); q.fill(); q.globalAlpha = 1; };
    const stick = (x: number, z: number, len: number, w: number) => { const [a, b] = GP(x, z), [c, d] = GP(x + D[0] * len, z + D[1] * len); q.lineWidth = w * PPM; q.lineCap = "round"; q.strokeStyle = "#000"; q.beginPath(); q.moveTo(a, b); q.lineTo(c, d); q.stroke(); };
    OAKS.forEach(([x, z, h]) => { stick(x, z, h * 0.9, 0.6); const rr = rng(Math.floor(x * 7 + z));
      for (let k = 0; k < 10; k++) blob(x + D[0] * h * (0.9 + rr() * 0.8), z + D[1] * h * (0.9 + rr() * 0.8) + (rr() - 0.5) * 5, 5 + rr() * 5, 3 + rr() * 3, 0.85); });
    stick(STATUE[0], STATUE[2], 7.2, 0.5); blob(STATUE[0] + 0.3, STATUE[2], 2.4, 1.4);
    stick(FLAGP[0], FLAGP[2], 14, 0.12); blob(FLAGP[0] + D[0] * 13, FLAGP[2] + D[1] * 13, 3, 1.3, 0.6);
    stick(POSTL[0], POSTL[2], 6.4, 0.18); stick(POSTR[0], POSTR[2], 6.4, 0.18);
    blob(BBQ[0] + 0.3, BBQ[2], 3.2, 1.4); blob(PICNIC[0] + 0.5, PICNIC[2], 3.6, 2.2);
    { const [a, b] = GP(GX1, GZB), [c, d] = GP(GX1 + 6.5, GZF - 1.2); q.beginPath(); q.moveTo(a, b); q.lineTo(c, b); q.lineTo(c, d); q.lineTo(GP(GX1, GZF)[0], GP(0, GZF)[1]); q.closePath(); q.fill(); }
    for (let z = -16; z < 18; z += 0.15) stick(-FX, z, 2.2, 0.06);
    { const [a, b] = GP(PX0 - 0.2, PZF - 0.1), [c] = GP(PX1 + 1.2, 0); q.fillRect(a, b, c - a, 0.45 * PPM); }
    const bl = document.createElement("canvas"); bl.width = bl.height = GS; const b2 = bl.getContext("2d")!; b2.filter = "blur(10px)"; b2.drawImage(cv, 0, 0);
    // dappled sun flecks inside the tree shadows
    b2.filter = "none"; b2.globalCompositeOperation = "destination-out"; const rr = rng(808);
    OAKS.forEach(([x, z, h]) => { for (let k = 0; k < 40; k++) { const [px, py] = GP(x + D[0] * h * (0.6 + rr() * 1.5), z + D[1] * h + (rr() - 0.5) * 7); radial(b2, px, py, (0.2 + rr() * 0.5) * PPM, "rgba(0,0,0,0.85)"); } });
    b2.globalCompositeOperation = "source-in"; b2.fillStyle = "rgb(40,64,96)"; b2.fillRect(0, 0, GS, GS);
    g.globalAlpha = 0.42; g.globalCompositeOperation = "multiply"; g.drawImage(bl, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
  // contact occlusion under every prop that stands on the ground
  const ao = (x: number, z: number, rx: number, rz: number, a = 0.5) => { const [px, py] = GP(x, z); g.save(); g.translate(px, py); g.scale(1, rz / rx); radial(g, 0, 0, rx * PPM, `rgba(20,30,20,${a})`); g.restore(); };
  ao(BBQ[0], BBQ[2], 1.0, 0.5); ao(PICNIC[0], PICNIC[2], 1.8, 0.9); ao(STATUE[0], STATUE[2], 1.0, 0.8, 0.6); ao(FLAGP[0], FLAGP[2], 0.3, 0.3); ao(POSTL[0], POSTL[2], 0.3, 0.3); ao(POSTR[0], POSTR[2], 0.3, 0.3);
  OAKS.forEach(([x, z]) => ao(x, z, 1.6, 1.0, 0.55));
  // warm low-sun glow patches on the open lawn
  for (let i = 0; i < 14; i++) { const [px, py] = GP(-6 + r() * 20, -14 + r() * 26); radial(g, px, py, (2 + r() * 3) * PPM, "rgba(255,210,120,0.14)"); }
});

// --- house walls: white clapboard siding with painted windows / doors (drawn as seen from outside; metres from bottom-left)
type Feat = { k: "win" | "door" | "gdoor" | "sdoor" | "vent" | "lamp" | "half"; x: number; y: number; w: number; h: number; sh?: boolean; box?: boolean; lit?: boolean };
const WPPM = 100;
const SID = "#ece4d6";
const siding = (q: G, W: number, H: number, P: number, seed: number, top = true) => {
  const r = rng(seed);
  q.fillStyle = vgrad(q, 0, H * P, [[0, mixc(SID, "#fff6e4", 0.3)], [0.7, SID], [1, mixc(SID, "#b8aca0", 0.25)]]) as any; q.fillRect(0, 0, W * P, H * P);
  for (let y = 0.0; y < H; y += 0.19) { const py = H * P - y * P; q.fillStyle = "rgba(96,80,92,0.35)"; q.fillRect(0, py - 3, W * P, 3); q.fillStyle = "rgba(255,252,240,0.55)"; q.fillRect(0, py - 5, W * P, 1.5);
    q.fillStyle = `rgba(${r() < 0.5 ? "255,250,235" : "120,100,100"},${0.04 + r() * 0.05})`; q.fillRect(0, py - 0.19 * P, W * P, 0.19 * P - 3);
    for (let k = 0; k < W / 3; k++) { const x = r() * W * P; q.fillStyle = "rgba(96,80,92,0.25)"; q.fillRect(x, py - 0.19 * P + 2, 2, 0.19 * P - 4); } }
  for (let i = 0; i < W * H * 2; i++) { q.fillStyle = r() < 0.5 ? "rgba(120,100,90,0.06)" : "rgba(255,255,245,0.08)"; ell(q, r() * W * P, r() * H * P, 4 + r() * 30, 1 + r() * 2); q.fill(); }
  if (top) { q.fillStyle = "#f6f0e4"; q.fillRect(0, 0, W * P, 0.28 * P); q.fillStyle = "rgba(90,74,80,0.45)"; q.fillRect(0, 0.28 * P, W * P, 4); }
};
const cornerBoards = (q: G, W: number, H: number, P: number) => { [0, W * P - 0.16 * P].forEach((x) => { q.fillStyle = "#f8f2e6"; q.fillRect(x, 0, 0.16 * P, H * P); q.strokeStyle = rgba(INK, 0.55); q.lineWidth = 2; q.strokeRect(x, 0, 0.16 * P, H * P); });
  q.strokeStyle = INK; q.lineWidth = 5; q.strokeRect(2, 2, W * P - 4, H * P - 4); };
const foundation = (q: G, W: number, H: number, P: number, f: number, seed: number) => { const r = rng(seed), y0 = H * P - f * P;
  q.fillStyle = "#9a5a48"; q.fillRect(0, y0, W * P, f * P);
  for (let y = y0; y < H * P; y += 0.075 * P) for (let x = ((y - y0) / (0.075 * P)) % 2 ? -0.1 * P : 0; x < W * P; x += 0.2 * P) { q.fillStyle = ["#a8604a", "#8e4e3e", "#b46a52", "#9a5644"][Math.floor(r() * 4)]; q.fillRect(x + 1.5, y + 1.5, 0.2 * P - 3, 0.075 * P - 3); }
  q.fillStyle = "#e8dcc8"; q.fillRect(0, y0 - 0.06 * P, W * P, 0.06 * P); q.fillStyle = rgba(INK, 0.6); q.fillRect(0, y0, W * P, 3); };
const glass = (q: G, x: number, y: number, w: number, h: number, lit: boolean, r: () => number) => {
  rect(q, x, y, w, h); q.fillStyle = vgrad(q, y, y + h, [[0, "#ffe2b4"], [0.35, "#c8b8b0"], [0.6, "#6a7a8a"], [1, "#3a4656"]]) as any; q.fill();
  if (lit) { radial(q, x + w * 0.5, y + h * 0.7, Math.max(w, h) * 0.7, "rgba(255,190,100,0.75)"); }
  // curtains
  q.fillStyle = "rgba(250,236,210,0.85)"; [x, x + w - w * 0.22].forEach((cx, k) => { q.beginPath(); q.moveTo(cx, y); q.lineTo(cx + w * 0.22, y); q.quadraticCurveTo(cx + w * (k ? 0.02 : 0.2), y + h * 0.6, cx + w * (k ? 0.12 : 0.1), y + h); q.lineTo(cx + (k ? w * 0.22 : 0), y + h); q.closePath(); q.fill(); });
  q.strokeStyle = "rgba(255,255,255,0.55)"; q.lineWidth = Math.max(2, w * 0.05); q.beginPath(); q.moveTo(x + w * 0.2, y + h * 0.95); q.lineTo(x + w * 0.7, y + h * 0.05); q.stroke();
};
const drawFeat = (q: G, f: Feat, H: number, P: number, r: () => number) => {
  const x = f.x * P - f.w * P / 2, y = (H - f.y - f.h) * P, w = f.w * P, h = f.h * P, tr = 0.09 * P;
  if (f.k === "win" || f.k === "half") {
    if (f.sh) [x - w * 0.52 - tr, x + w + tr + 2].forEach((sx) => { rect(q, sx, y - 2, w * 0.5, h + 4); inked(q, vgrad(q, y, y + h, [[0, "#3a5a48"], [1, "#22382e"]]), 3);
      for (let s = y + 8; s < y + h - 6; s += 9) { q.fillStyle = "rgba(10,20,14,0.55)"; q.fillRect(sx + 6, s, w * 0.5 - 12, 3); q.fillStyle = "rgba(160,200,170,0.25)"; q.fillRect(sx + 6, s - 2, w * 0.5 - 12, 1.5); } });
    rect(q, x - tr, y - tr * 1.6, w + 2 * tr, h + tr * 2.6); inked(q, "#fbf6ec", 3);                         // trim + header
    q.fillStyle = "rgba(90,74,80,0.35)"; q.fillRect(x - tr, y - tr * 0.6, w + 2 * tr, 4);
    if (f.k === "half") { q.save(); q.beginPath(); q.moveTo(x, y + h); q.lineTo(x, y + h * 0.5); q.arc(x + w / 2, y + h * 0.5, w / 2, Math.PI, 0); q.lineTo(x + w, y + h); q.closePath(); q.clip(); glass(q, x, y, w, h, false, r); q.restore();
      q.strokeStyle = "#fbf6ec"; q.lineWidth = 6; for (let k = 1; k < 5; k++) { const a = Math.PI + k / 5 * Math.PI; q.beginPath(); q.moveTo(x + w / 2, y + h * 0.95); q.lineTo(x + w / 2 + Math.cos(a) * w / 2, y + h * 0.5 + Math.sin(a) * w / 2); q.stroke(); }
      return; }
    glass(q, x, y, w, h, !!f.lit, r);
    q.strokeStyle = "#fbf6ec"; q.lineWidth = Math.max(4, w * 0.06); q.strokeRect(x, y, w, h); q.lineWidth = Math.max(5, w * 0.07); q.beginPath(); q.moveTo(x, y + h / 2); q.lineTo(x + w, y + h / 2); q.stroke();
    q.lineWidth = Math.max(2.5, w * 0.035); for (let k = 1; k < 3; k++) { q.beginPath(); q.moveTo(x + w * k / 3, y); q.lineTo(x + w * k / 3, y + h); q.stroke(); } [0.25, 0.75].forEach((v) => { q.beginPath(); q.moveTo(x, y + h * v); q.lineTo(x + w, y + h * v); q.stroke(); });
    q.strokeStyle = rgba(INK, 0.6); q.lineWidth = 2; q.strokeRect(x, y, w, h);
    rect(q, x - tr * 1.4, y + h, w + tr * 2.8, tr * 0.9); inked(q, "#fffaf0", 2.5);                       // sill
    if (f.box) { const by = y + h + tr * 0.9; rect(q, x - tr, by, w + 2 * tr, 0.26 * P); inked(q, vgrad(q, by, by + 0.26 * P, [[0, "#f4ece0"], [1, "#c8bca8"]]), 2.5);
      for (let k = 0; k < 16; k++) { const px = x - tr + r() * (w + 2 * tr), py = by - r() * 0.12 * P; ell(q, px, py, 0.06 * P, 0.05 * P); q.fillStyle = k % 2 ? "#3e7a32" : "#5a9a40"; q.fill(); }
      for (let k = 0; k < 11; k++) { const px = x + r() * w, py = by - 0.06 * P - r() * 0.1 * P; ell(q, px, py, 0.045 * P, 0.04 * P); inked(q, ["#e83040", "#ff5a6a", "#ffffff"][k % 3], 1.5); }
      for (let k = 0; k < 5; k++) { const px = x - tr + r() * (w + 2 * tr); q.strokeStyle = "#3e7a32"; q.lineWidth = 3; q.beginPath(); q.moveTo(px, by + 4); q.quadraticCurveTo(px + 6, by + 0.2 * P, px - 4, by + 0.36 * P); q.stroke(); } }
  } else if (f.k === "door") {
    const sl = 0.32 * P;
    rect(q, x - sl - tr, y - 0.62 * P, w + 2 * sl + 2 * tr, h + 0.62 * P); inked(q, "#fbf6ec", 3);
    q.save(); q.beginPath(); q.moveTo(x - sl, y - 0.08 * P); q.lineTo(x - sl, y - 0.1 * P); q.ellipse(x + w / 2, y - 0.08 * P, w / 2 + sl, 0.46 * P, 0, Math.PI, 0); q.closePath(); q.clip(); glass(q, x - sl, y - 0.6 * P, w + 2 * sl, 0.55 * P, true, r); q.restore();
    q.strokeStyle = "#fbf6ec"; q.lineWidth = 5; for (let k = 1; k < 6; k++) { const a = Math.PI + k / 6 * Math.PI; q.beginPath(); q.moveTo(x + w / 2, y - 0.08 * P); q.lineTo(x + w / 2 + Math.cos(a) * (w / 2 + sl), y - 0.08 * P + Math.sin(a) * 0.46 * P); q.stroke(); }
    [x - sl, x + w + 4].forEach((sx) => { glass(q, sx + 4, y + 6, sl - 12, h - 0.35 * P, true, r); q.strokeStyle = "#fbf6ec"; q.lineWidth = 4; for (let k = 1; k < 4; k++) { q.beginPath(); q.moveTo(sx + 4, y + 6 + (h - 0.35 * P) * k / 4); q.lineTo(sx + sl - 8, y + 6 + (h - 0.35 * P) * k / 4); q.stroke(); } });
    rect(q, x, y, w, h); inked(q, vgrad(q, y, y + h, [[0, "#b8302e"], [1, "#7a1c1e"]]), 3);
    [[0.12, 0.08, 0.34, 0.36], [0.54, 0.08, 0.34, 0.36], [0.12, 0.5, 0.34, 0.2], [0.54, 0.5, 0.34, 0.2], [0.12, 0.76, 0.34, 0.18], [0.54, 0.76, 0.34, 0.18]].forEach(([a, b, c, d]) => {
      rect(q, x + w * a, y + h * b, w * c, h * d); q.fillStyle = "rgba(60,8,10,0.35)"; q.fill(); q.strokeStyle = "rgba(255,170,150,0.45)"; q.lineWidth = 3; q.beginPath(); q.moveTo(x + w * a, y + h * (b + d)); q.lineTo(x + w * a, y + h * b); q.lineTo(x + w * (a + c), y + h * b); q.stroke(); });
    ell(q, x + w * 0.86, y + h * 0.55, 6, 6); inked(q, "#f0c050", 1.5); rect(q, x + w * 0.05, y + h * 0.95, w * 0.9, h * 0.04); q.fillStyle = "#d8a840"; q.fill();
    // wreath of summer greenery + little flag pin
    ell(q, x + w / 2, y + h * 0.26, w * 0.2, w * 0.2); q.strokeStyle = "#3e7a32"; q.lineWidth = w * 0.07; q.stroke(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; ell(q, x + w / 2 + Math.cos(a) * w * 0.2, y + h * 0.26 + Math.sin(a) * w * 0.2, 5, 5); q.fillStyle = k % 3 ? "#ffffff" : "#e83040"; q.fill(); }
  } else if (f.k === "gdoor") {
    rect(q, x - tr, y - tr, w + 2 * tr, h + tr); inked(q, "#fbf6ec", 3);
    rect(q, x, y, w, h); q.fillStyle = vgrad(q, y, y + h, [[0, "#f6f0e4"], [1, "#d8d0c2"]]) as any; q.fill();
    const rows = 4, cols = 8;
    for (let j = 0; j < rows; j++) { const ry = y + h * j / rows; q.fillStyle = "rgba(80,66,74,0.45)"; q.fillRect(x, ry + h / rows - 3, w, 3);
      for (let i = 0; i < cols; i++) { const px = x + w * (i + 0.1) / cols, pw = w * 0.8 / cols, py = ry + h / rows * 0.18, ph = h / rows * 0.62;
        if (j === 0) { glass(q, px, py, pw, ph, false, r); q.strokeStyle = rgba(INK, 0.5); q.lineWidth = 2; q.strokeRect(px, py, pw, ph); }
        else { rect(q, px, py, pw, ph); q.fillStyle = "rgba(120,104,104,0.16)"; q.fill(); q.strokeStyle = "rgba(255,255,250,0.8)"; q.lineWidth = 2.5; q.beginPath(); q.moveTo(px, py + ph); q.lineTo(px, py); q.lineTo(px + pw, py); q.stroke();
          q.strokeStyle = "rgba(90,74,80,0.45)"; q.beginPath(); q.moveTo(px + pw, py); q.lineTo(px + pw, py + ph); q.lineTo(px, py + ph); q.stroke(); } } }
    q.strokeStyle = INK; q.lineWidth = 3; q.strokeRect(x, y, w, h); q.fillStyle = "rgba(40,30,40,0.25)"; q.fillRect(x, y, w, 0.12 * P);
  } else if (f.k === "sdoor") {
    rect(q, x - tr, y - tr, w + 2 * tr, h + tr); inked(q, "#fbf6ec", 3); rect(q, x, y, w, h); inked(q, "#f2ece0", 2.5);
    glass(q, x + w * 0.14, y + h * 0.08, w * 0.72, h * 0.4, true, r); q.strokeStyle = "#f2ece0"; q.lineWidth = 4; for (let k = 1; k < 3; k++) { q.beginPath(); q.moveTo(x + w * (0.14 + 0.72 * k / 3), y + h * 0.08); q.lineTo(x + w * (0.14 + 0.72 * k / 3), y + h * 0.48); q.stroke(); q.beginPath(); q.moveTo(x + w * 0.14, y + h * (0.08 + 0.4 * k / 3)); q.lineTo(x + w * 0.86, y + h * (0.08 + 0.4 * k / 3)); q.stroke(); }
    rect(q, x + w * 0.16, y + h * 0.56, w * 0.68, h * 0.36); q.strokeStyle = "rgba(90,74,80,0.4)"; q.lineWidth = 2; q.stroke(); ell(q, x + w * 0.85, y + h * 0.56, 5, 5); inked(q, "#d8a840", 1.5);
  } else if (f.k === "vent") {
    ell(q, x + w / 2, y + h / 2, w / 2 + tr, h / 2 + tr); inked(q, "#fbf6ec", 3); ell(q, x + w / 2, y + h / 2, w / 2, h / 2); q.fillStyle = "#4a4250"; q.fill();
    q.save(); q.clip(); for (let s = y; s < y + h; s += 8) { q.fillStyle = "rgba(240,232,220,0.85)"; q.fillRect(x, s, w, 4); } q.restore();
  } else if (f.k === "lamp") {
    rect(q, x + w * 0.3, y - h * 0.15, w * 0.4, h * 0.15); q.fillStyle = "#222"; q.fill();
    poly(q, [[x, y], [x + w, y], [x + w * 0.85, y + h * 0.8], [x + w * 0.15, y + h * 0.8]]); inked(q, "#2a2626", 2); poly(q, [[x + w * 0.12, y + h * 0.08], [x + w * 0.88, y + h * 0.08], [x + w * 0.78, y + h * 0.72], [x + w * 0.22, y + h * 0.72]]); q.fillStyle = "#ffd88a"; q.fill();
    radial(q, x + w / 2, y + h * 0.4, w * 1.4, "rgba(255,200,110,0.55)"); rect(q, x + w * 0.2, y + h * 0.8, w * 0.6, h * 0.12); q.fillStyle = "#222"; q.fill();
  }
};
const facadeTex = (W: number, H: number, feats: Feat[], seed: number, found = 0.55, top = true) => tex(Math.round(W * WPPM), Math.round(H * WPPM), (g) => {
  const r = rng(seed); siding(g, W, H, WPPM, seed, top); if (found > 0) foundation(g, W, H, WPPM, found, seed + 1);
  feats.forEach((f) => drawFeat(g, f, H, WPPM, r)); cornerBoards(g, W, H, WPPM);
  // soft eave shadow along the top + warm light gradient
  g.fillStyle = vgrad(g, 0, 0.9 * WPPM, [[0, "rgba(70,60,90,0.45)"], [1, "rgba(70,60,90,0)"]]) as any; if (top) g.fillRect(0, 0, W * WPPM, 0.9 * WPPM);
});
// triangular gable: siding inside the triangle (u 0..1 across, v 0..1 up), half-round attic window or louvered vent
const gableTex = (W: number, Hg: number, seed: number, kind: "half" | "vent") => tex(Math.round(W * WPPM), Math.round(Hg * WPPM), (g) => {
  const r = rng(seed); siding(g, W, Hg, WPPM, seed, false);
  const fw = kind === "half" ? Math.min(1.5, W * 0.18) : Math.min(0.9, W * 0.14);
  drawFeat(g, { k: kind, x: W / 2, y: Hg * 0.22, w: fw, h: kind === "half" ? fw * 0.8 : fw }, Hg, WPPM, r);
  const P = WPPM; g.strokeStyle = "#f8f2e6"; g.lineWidth = 0.18 * P; g.beginPath(); g.moveTo(0, Hg * P); g.lineTo(W * P / 2, 0); g.lineTo(W * P, Hg * P); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, Hg * P); g.lineTo(W * P / 2, 2); g.lineTo(W * P, Hg * P); g.stroke();
  g.fillStyle = "rgba(70,60,90,0.4)"; g.beginPath(); g.moveTo(0.1 * P, Hg * P); g.lineTo(W * P / 2, 0.1 * P); g.lineTo(W * P - 0.1 * P, Hg * P); g.lineTo(W * P - 0.6 * P, Hg * P); g.lineTo(W * P / 2, 0.6 * P); g.lineTo(0.6 * P, Hg * P); g.closePath(); g.fill();
});
// roof shingles (tile = 5 m): staggered architectural tabs, cool slate with warm sky light
const shingleTex = () => { const S = 1024, P = S / 5; const t = tex(S, S, (g) => { const r = rng(211);
  g.fillStyle = "#50586a"; g.fillRect(0, 0, S, S); const rowH = P * 0.3125; const rows = Math.round(S / rowH);
  for (let j = 0; j < rows; j++) { const y = j * (S / rows), h = S / rows; let x = -r() * 60;
    while (x < S) { const w = 0.25 * P + r() * 0.3 * P; const c = ["#5a6274", "#4c5466", "#646a7a", "#454c5c", "#6a6470", "#58606e"][Math.floor(r() * 6)];
      wrapX(S, x + w / 2, w, (xx) => { const x0 = xx - w / 2; rect(g, x0 + 1, y, w - 2, h - 2); g.fillStyle = vgrad(g, y, y + h, [[0, mixc(c, "#ffe0c0", 0.12)], [1, mixc(c, "#1e2030", 0.25)]]) as any; g.fill();
        g.fillStyle = "rgba(20,20,30,0.5)"; g.fillRect(x0, y, 2, h); for (let k = 0; k < 6; k++) { g.fillStyle = r() < 0.5 ? "rgba(255,230,200,0.12)" : "rgba(0,0,0,0.12)"; g.fillRect(x0 + r() * w, y + r() * h, 3, 2); } });
      x += w; }
    g.fillStyle = "rgba(14,14,24,0.65)"; g.fillRect(0, y + h - 4, S, 4); g.fillStyle = "rgba(255,226,190,0.22)"; g.fillRect(0, y + 1, S, 2); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const plainTex = (c: string, seed: number, grainV = true) => { const t = tex(256, 256, (g) => { const r = rng(seed); g.fillStyle = c; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.08)"; if (grainV) g.fillRect(r() * 256, r() * 256, 1.5, 10 + r() * 40); else g.fillRect(r() * 256, r() * 256, 10 + r() * 40, 1.5); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const brickTex = () => { const t = tex(512, 512, (g) => { const r = rng(5); g.fillStyle = "#d8cfc0"; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const x = i * 64 + (j % 2) * 32, y = j * 32; rect(g, x + 2, y + 2, 60, 28); g.fillStyle = ["#a8503c", "#94463a", "#b85e46", "#8a4034", "#a05a44"][Math.floor(r() * 5)]; g.fill();
    g.fillStyle = "rgba(255,210,170,0.18)"; g.fillRect(x + 2, y + 2, 60, 4); g.fillStyle = "rgba(40,10,10,0.25)"; g.fillRect(x + 2, y + 26, 60, 4); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const stoneTex = () => { const t = tex(512, 512, (g) => { const r = rng(15); g.fillStyle = "#cbbfae"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,74,60,0.12)" : "rgba(255,248,230,0.14)"; ell(g, r() * 512, r() * 512, 2 + r() * 10, 1 + r() * 5); g.fill(); }
  g.strokeStyle = "rgba(80,64,52,0.55)"; g.lineWidth = 3; for (let y = 0; y <= 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); for (let x = (y / 128) % 2 ? 0 : 128; x <= 512; x += 256) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 128); g.stroke(); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const boardsTex = (c: string, seed: number) => { const t = tex(512, 512, (g) => { const r = rng(seed); for (let i = 0; i < 8; i++) { const x = i * 64; g.fillStyle = mixc(c, i % 2 ? "#ffffff" : "#000000", 0.06 + r() * 0.04); g.fillRect(x, 0, 64, 512);
  g.fillStyle = "rgba(30,26,40,0.45)"; g.fillRect(x + 61, 0, 3, 512); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x + 1, 0, 2, 512); for (let k = 0; k < 2; k++) { const y = r() * 512; g.fillStyle = "rgba(30,26,40,0.35)"; g.fillRect(x, y, 64, 2); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const latticeTex = () => tex(512, 128, (g) => { g.fillStyle = "#2e2a30"; g.fillRect(0, 0, 512, 128); g.strokeStyle = "#f2ece0"; g.lineWidth = 7;
  for (let x = -128; x < 640; x += 26) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 128, 0); g.stroke(); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 128, 128); g.stroke(); }
  g.fillStyle = "#f6f0e4"; g.fillRect(0, 0, 512, 20); g.fillRect(0, 0, 10, 128); g.fillRect(502, 0, 10, 128); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(2, 2, 508, 124); });
const ceilTex = () => tex(512, 512, (g) => { g.fillStyle = "#a8d4d8"; g.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 24) { g.fillStyle = "rgba(40,80,90,0.25)"; g.fillRect(x, 0, 2, 512); } });
const fasciaTex = () => tex(1024, 64, (g) => { g.fillStyle = "#f8f2e6"; g.fillRect(0, 0, 1024, 64); g.fillStyle = "rgba(90,74,80,0.35)"; g.fillRect(0, 44, 1024, 4); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(2, 2, 1020, 60); });
const flagTex = () => tex(1140, 600, (g) => { const W = 1140, H = 600, sh = H / 13;
  for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? "#f6f2ea" : "#c22a34"; g.fillRect(0, i * sh, W, sh + 1); }
  g.fillStyle = "#2a3a78"; g.fillRect(0, 0, W * 0.4, sh * 7);
  const star = (x: number, y: number, s: number) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? s * 0.4 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = "#ffffff"; g.fill(); };
  const cw = W * 0.4, ch = sh * 7; for (let j = 0; j < 9; j++) { const n = j % 2 ? 5 : 6; for (let i = 0; i < n; i++) star(cw * ((j % 2 ? 2 : 1) + i * 2) / 12, ch * (j + 1) / 10, 13); }
  g.fillStyle = "rgba(255,255,255,0.08)"; for (let x = 0; x < W; x += 90) g.fillRect(x, 0, 30, H);
  g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6); });
const tileTex = () => { const t = tex(512, 64, (g) => { const r = rng(3); for (let x = 0; x < 512; x += 16) for (let y = 0; y < 64; y += 16) { g.fillStyle = ["#2a7aa8", "#3a90b8", "#1e6894", "#f2f0e8"][y < 16 ? 3 : Math.floor(r() * 3)]; g.fillRect(x + 1, y + 1, 14, 14); } }); t.wrapS = THREE.RepeatWrapping; return t; };

// ================================================================== CARDS (painted props, lit from the low sun on the left)
const CB = 1010;
const leafClumps = (q: G, cx: number, cy: number, rx: number, ry: number, n: number, r: () => number, pal: { ink: string; dark: string; mid: string; lit: string; hi: string; rim: string }, minR = 0.15, maxR = 0.27) => {
  const cl: number[][] = []; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()); cl.push([cx + Math.cos(a) * rx * d * 0.8, cy + Math.sin(a) * ry * d * 0.78, rx * (minR + r() * (maxR - minR))]); }
  cl.sort((a, b) => b[1] - a[1]);
  const lf = (x: number, y: number) => Math.min(1, Math.max(0, 0.5 + (cx - x) / rx * 0.55 + (cy - y) / ry * 0.45));
  const scal = (x: number, y: number, s: number, c: string, grow = 0) => { ell(q, x, y, s + grow, (s + grow) * 0.86); q.fillStyle = c; q.fill(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + s; ell(q, x + Math.cos(a) * s * 0.82, y + Math.sin(a) * s * 0.7, s * 0.32 + grow, s * 0.28 + grow); q.fill(); } };
  cl.forEach(([x, y, s]) => scal(x, y, s, pal.ink, 5));
  cl.forEach(([x, y, s]) => scal(x, y, s, pal.dark));
  cl.forEach(([x, y, s]) => { const l = lf(x, y); ell(q, x - s * 0.14, y - s * 0.16, s * 0.8, s * 0.66); q.fillStyle = mixc(pal.dark, pal.mid, 0.4 + 0.6 * l); q.fill(); });
  cl.forEach(([x, y, s]) => { const l = lf(x, y); if (l < 0.25) return; ell(q, x - s * 0.3, y - s * 0.32, s * 0.5, s * 0.38); q.fillStyle = rgba(pal.lit, Math.min(1, l)); q.fill();
    for (let k = 0; k < 14; k++) { const a = r() * TAU, d = r() * s * 0.7; ell(q, x - s * 0.25 + Math.cos(a) * d, y - s * 0.3 + Math.sin(a) * d * 0.8, s * 0.09, s * 0.06, r() * 3); q.fillStyle = rgba(pal.hi, 0.75 * l); q.fill(); } });
  cl.forEach(([x, y, s]) => { for (let k = 0; k < 18; k++) { const a = r() * TAU, d = r() * s * 0.85; ell(q, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, s * 0.08, s * 0.05, r() * 3); q.fillStyle = r() < 0.5 ? rgba(pal.dark, 0.6) : rgba(pal.mid, 0.6); q.fill(); } });
  cl.forEach(([x, y, s]) => { if (lf(x, y) < 0.55) return; q.strokeStyle = rgba(pal.rim, 0.85); q.lineWidth = Math.max(3, s * 0.07); q.beginPath(); q.arc(x, y, s * 0.95, Math.PI * 0.95, Math.PI * 1.45); q.stroke(); });
};
const OAKPAL = { ink: INK, dark: "#24401f", mid: "#4e7a30", lit: "#9ab84a", hi: "#e8d070", rim: "#ffd27a" };
const bark = (q: G, pts: number[][], w0: number, w1: number) => { // tapered limb along a polyline
  const n = pts.length; const L: number[][] = [], R: number[][] = [];
  for (let i = 0; i < n; i++) { const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = w0 + (w1 - w0) * i / (n - 1);
    L.push([p[0] - dy / l * w / 2, p[1] + dx / l * w / 2]); R.push([p[0] + dy / l * w / 2, p[1] - dx / l * w / 2]); }
  poly(q, [...L, ...R.reverse()]); inked(q, "#4a3426", 4); poly(q, [...L.slice(0, n), ...L.slice(0, n).reverse().map(([x, y]) => [x + w0 * 0.25, y])]); q.fillStyle = "rgba(255,190,110,0.35)"; q.fill(); };
const PDRAW: Record<string, (q: G, r: () => number) => void> = {
  oakA: (q, r) => { const tx = 512;
    bark(q, [[tx - 10, CB], [tx - 6, 820], [tx, 640], [tx - 30, 520]], 120, 60); bark(q, [[tx, 660], [tx + 90, 560], [tx + 200, 470]], 50, 18); bark(q, [[tx - 20, 600], [tx - 150, 500], [tx - 260, 430]], 46, 16); bark(q, [[tx - 20, 540], [tx + 20, 420], [tx + 10, 300]], 40, 14);
    for (let k = 0; k < 14; k++) { const y = 700 + r() * 300; q.strokeStyle = "rgba(30,18,12,0.55)"; q.lineWidth = 3; q.beginPath(); q.moveTo(tx - 40 + r() * 80, y); q.lineTo(tx - 40 + r() * 80, y + 30 + r() * 50); q.stroke(); }
    leafClumps(q, 512, 360, 470, 330, 46, r, OAKPAL); },
  oakB: (q, r) => { const tx = 500;
    bark(q, [[tx + 10, CB], [tx, 800], [tx + 20, 620], [tx + 60, 500]], 110, 50); bark(q, [[tx + 10, 640], [tx - 120, 540], [tx - 230, 500]], 44, 16); bark(q, [[tx + 30, 580], [tx + 180, 480], [tx + 260, 380]], 40, 14);
    leafClumps(q, 400, 430, 300, 230, 22, r, OAKPAL); leafClumps(q, 640, 330, 340, 260, 26, r, OAKPAL); },
  crape: (q, r) => { [[-60, 0.3], [0, 0], [60, -0.3]].forEach(([dx, a]) => bark(q, [[512 + dx * 0.3, CB], [512 + dx, 760], [512 + dx * 2.2, 560]], 34, 14));
    leafClumps(q, 512, 400, 360, 260, 30, r, { ink: INK, dark: "#2c4a26", mid: "#5a8a3a", lit: "#a8c050", hi: "#f0e090", rim: "#ffd890" }, 0.14, 0.24);
    for (let k = 0; k < 140; k++) { const a = r() * TAU, d = Math.sqrt(r()); const x = 512 + Math.cos(a) * 330 * d, y = 380 + Math.sin(a) * 230 * d; ell(q, x, y, 14 + r() * 14, 10 + r() * 8); q.fillStyle = r() < 0.6 ? "#e85a9a" : "#ff9ac8"; q.fill(); if (x < 512) { ell(q, x - 4, y - 4, 6, 4); q.fillStyle = "#ffd0e4"; q.fill(); } } },
  hedge: (q, r) => { leafClumps(q, 512, 300, 520, 190, 34, r, { ink: INK, dark: "#1f3a1c", mid: "#3e6a2c", lit: "#86a844", hi: "#d8d070", rim: "#ffd27a" }, 0.1, 0.16); q.fillStyle = "rgba(20,30,16,0.5)"; q.fillRect(0, 470, 1024, 42); },
  hydrangea: (q, r) => { leafClumps(q, 512, 320, 480, 180, 26, r, { ink: INK, dark: "#22401e", mid: "#3e7030", lit: "#80aa48", hi: "#c8d070", rim: "#ffd27a" }, 0.12, 0.2);
    for (let k = 0; k < 26; k++) { const x = 90 + r() * 840, y = 180 + r() * 220, s = 34 + r() * 26, c = r() < 0.55 ? ["#7a8ae8", "#a0a8ff", "#5a6ad0"] : ["#e88ab8", "#ffb0d0", "#c86098"]; ell(q, x, y, s + 4, s * 0.85 + 4); q.fillStyle = INK; q.fill();
      ell(q, x, y, s, s * 0.85); q.fillStyle = c[2]; q.fill(); ell(q, x - s * 0.15, y - s * 0.15, s * 0.75, s * 0.6); q.fillStyle = c[0]; q.fill(); for (let j = 0; j < 12; j++) { ell(q, x - s * 0.3 + (r() - 0.5) * s, y - s * 0.3 + (r() - 0.5) * s * 0.8, 6, 5); q.fillStyle = c[1]; q.fill(); } } },
  flowers: (q, r) => { for (let k = 0; k < 70; k++) { const x = 30 + r() * 964, h = 120 + r() * 220; q.strokeStyle = "#2e5a26"; q.lineWidth = 4; q.beginPath(); q.moveTo(x, 512); q.quadraticCurveTo(x + (r() - 0.5) * 30, 512 - h * 0.5, x + (r() - 0.5) * 20, 512 - h); q.stroke();
      ell(q, x - 10, 512 - h * 0.4, 16, 6, -0.6); q.fillStyle = "#4a8a36"; q.fill(); }
    for (let k = 0; k < 70; k++) { const x = 30 + r() * 964, y = 512 - 120 - r() * 220, s = 14 + r() * 12, c = ["#ff4a5a", "#ffd23a", "#ff8a2a", "#ffffff", "#c060e0", "#ff6ab0"][Math.floor(r() * 6)];
      for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; ell(q, x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7, s * 0.55, s * 0.4, a); inked(q, c, 1.5); } ell(q, x, y, s * 0.38, s * 0.38); q.fillStyle = "#6a3a14"; q.fill(); }
    leafClumps(q, 512, 470, 520, 60, 24, r, { ink: INK, dark: "#22401e", mid: "#3e7030", lit: "#80aa48", hi: "#c8d070", rim: "#ffd27a" }, 0.05, 0.08); },
  statue: (q, r) => {          // Statue of Liberty garden replica, green copper (verdigris), torch raised (viewer's left), tablet on the right
    const C = { dk: "#1f4a42", sh: "#2f6a5e", md: "#4e9884", lt: "#86c8b0", hi: "#c8f0dc", rim: "#ffd9a0" };
    const shade = (pts: number[][], cx: number, w: number, y0: number, y1: number) => { poly(q, pts); inked(q, hgrad(q, cx - w, cx + w, [[0, C.lt], [0.35, C.md], [0.75, C.sh], [1, C.dk]]) as any, 5); };
    // base slab
    rect(q, 150, 960, 212, 50); inked(q, vgrad(q, 960, 1010, [[0, C.md], [1, C.dk]]), 4);
    // robe: long draped body
    const robe = [[156, 966], [170, 900], [176, 760], [178, 640], [190, 520], [204, 430], [222, 398], [300, 396], [322, 432], [340, 540], [352, 660], [354, 800], [360, 920], [372, 966]];
    shade(robe, 262, 110, 400, 965);
    // drapery folds: long curved lines, light on the left side of each fold
    for (let k = 0; k < 9; k++) { const x0 = 196 + k * 16, x1 = 182 + k * 21 + (r() - 0.5) * 8; q.strokeStyle = rgba(C.dk, 0.75); q.lineWidth = 5; q.beginPath(); q.moveTo(x0 + 10, 470); q.bezierCurveTo(x0 + 14, 620, x1 - 6, 780, x1, 960); q.stroke();
      q.strokeStyle = rgba(C.hi, k < 4 ? 0.55 : 0.18); q.lineWidth = 3; q.beginPath(); q.moveTo(x0 + 2, 480); q.bezierCurveTo(x0 + 6, 620, x1 - 14, 780, x1 - 8, 958); q.stroke(); }
    // toga sash across the chest
    poly(q, [[200, 430], [318, 412], [326, 470], [210, 520]]); inked(q, hgrad(q, 200, 326, [[0, C.lt], [1, C.sh]]) as any, 4);
    for (let k = 0; k < 4; k++) { q.strokeStyle = rgba(C.dk, 0.6); q.lineWidth = 3; q.beginPath(); q.moveTo(206, 450 + k * 16); q.lineTo(320, 428 + k * 13); q.stroke(); }
    // left arm (viewer's right) holding the tablet against the body
    poly(q, [[300, 410], [338, 440], [346, 560], [318, 580], [300, 520]]); inked(q, hgrad(q, 300, 346, [[0, C.md], [1, C.dk]]) as any, 4);
    poly(q, [[392, 442], [404, 446], [430, 668], [418, 672]]); inked(q, C.dk, 3);                       // tablet edge
    poly(q, [[312, 468], [392, 442], [418, 668], [340, 694]]); inked(q, hgrad(q, 312, 418, [[0, C.hi], [0.45, C.lt], [1, C.md]]) as any, 5);
    for (let k = 0; k < 4; k++) { q.strokeStyle = rgba(C.dk, 0.45); q.lineWidth = 4; q.beginPath(); q.moveTo(334 + k * 3, 530 + k * 32); q.lineTo(392 + k * 3, 512 + k * 32); q.stroke(); }
    poly(q, [[326, 600], [372, 586], [380, 640], [334, 652]]); inked(q, hgrad(q, 326, 380, [[0, C.lt], [1, C.sh]]) as any, 3);   // hand over the tablet
    // raised right arm (viewer's left) with the torch
    poly(q, [[212, 420], [190, 360], [168, 250], [150, 150], [176, 142], [200, 240], [228, 350], [244, 406]]); inked(q, hgrad(q, 150, 244, [[0, C.hi], [0.3, C.lt], [0.8, C.md], [1, C.sh]]) as any, 5);
    poly(q, [[214, 425], [196, 370], [236, 352], [252, 404]]); inked(q, hgrad(q, 196, 252, [[0, C.lt], [1, C.sh]]) as any, 3);   // sleeve drape
    ell(q, 162, 140, 22, 18); inked(q, C.md, 4);
    // torch: handle, cup, gold flame
    poly(q, [[150, 140], [172, 140], [168, 96], [154, 96]]); inked(q, C.md, 4);
    poly(q, [[134, 98], [188, 98], [178, 70], [144, 70]]); inked(q, hgrad(q, 134, 188, [[0, C.lt], [1, C.sh]]) as any, 4);
    q.beginPath(); q.moveTo(140, 72); q.bezierCurveTo(130, 40, 160, 34, 158, 6); q.bezierCurveTo(176, 30, 196, 44, 182, 72); q.closePath(); inked(q, vgrad(q, 6, 72, [[0, "#fff4c0"], [0.5, "#ffc840"], [1, "#e08a20"]]) as any, 4);
    q.beginPath(); q.moveTo(150, 70); q.bezierCurveTo(146, 50, 162, 44, 160, 26); q.bezierCurveTo(172, 46, 178, 56, 172, 70); q.closePath(); q.fillStyle = "#fffbe0"; q.fill();
    // head + crown with seven rays
    poly(q, [[240, 400], [244, 360], [282, 360], [286, 400]]); inked(q, C.sh, 4);   // neck
    ell(q, 262, 322, 40, 46); inked(q, hgrad(q, 222, 302, [[0, C.hi], [0.4, C.lt], [1, C.sh]]) as any, 5);
    q.fillStyle = rgba(C.dk, 0.8); ell(q, 248, 322, 6, 3); q.fill(); ell(q, 276, 322, 6, 3); q.fill(); q.strokeStyle = rgba(C.dk, 0.8); q.lineWidth = 3; q.beginPath(); q.moveTo(262, 326); q.lineTo(258, 342); q.lineTo(266, 342); q.stroke(); q.beginPath(); q.moveTo(252, 352); q.quadraticCurveTo(262, 356, 272, 352); q.stroke();
    poly(q, [[222, 300], [302, 300], [298, 276], [226, 276]]); inked(q, hgrad(q, 222, 302, [[0, C.lt], [1, C.sh]]) as any, 4);   // crown band
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.36, bx = 262 + Math.cos(a) * 36, by = 284 + Math.sin(a) * 14, tx = 262 + Math.cos(a) * 112, ty = 288 + Math.sin(a) * 104;
      poly(q, [[bx - 7 * Math.sin(a), by + 7 * Math.cos(a) * 0.3], [tx, ty], [bx + 7 * Math.sin(a), by - 7 * Math.cos(a) * 0.3]]); inked(q, k < 3 ? C.lt : k === 3 ? C.md : C.sh, 3.5); }
    for (let k = 0; k < 5; k++) { ell(q, 236 + k * 13, 289, 4, 5); q.fillStyle = rgba(C.dk, 0.7); q.fill(); }
    // sun rim light on the left edges
    q.strokeStyle = rgba(C.rim, 0.85); q.lineWidth = 4; [[[176, 820], [184, 640], [196, 470]], [[168, 250], [150, 150]], [[226, 300], [222, 322], [230, 350]]].forEach((pts) => { q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x + 3, y) : q.moveTo(x + 3, y))); q.stroke(); });
    // verdigris streaks
    for (let k = 0; k < 40; k++) { const x = 180 + r() * 160, y = 420 + r() * 520; q.fillStyle = rgba(r() < 0.5 ? C.hi : C.dk, 0.18); q.fillRect(x, y, 2, 10 + r() * 30); } },
  bbq: (q, r) => {             // big gas grill, lid open, burgers + corn, side shelves, propane tank
    const y0 = 1000;
    [[300, 1], [724, -1]].forEach(([x]) => { rect(q, x - 10, 620, 20, 340); inked(q, "#3a3a40", 3); }); ell(q, 300, 975, 34, 34); inked(q, "#222", 4); ell(q, 300, 975, 12, 12); q.fillStyle = "#888"; q.fill();
    rect(q, 290, 760, 444, 200); inked(q, vgrad(q, 760, 960, [[0, "#4a4c56"], [1, "#2a2a30"]]), 4); [[320, 770], [520, 770]].forEach(([x, y]) => { rect(q, x, y, 184, 170); inked(q, hgrad(q, x, x + 184, [[0, "#9aa0aa"], [0.4, "#c8ccd4"], [1, "#6a707a"]]), 3); ell(q, x + 160, y + 85, 6, 18); q.fillStyle = "#333"; q.fill(); });
    rect(q, 760, 830, 80, 130); q.fillStyle = "#e8e8f0"; q.fill(); ell(q, 800, 830, 40, 14); inked(q, "#d8d8e0", 3); rrect(q, 760, 835, 80, 125, 30); inked(q, hgrad(q, 760, 840, [[0, "#f4f4fa"], [1, "#a8acb8"]]), 3);   // propane tank
    rect(q, 230, 620, 564, 140); inked(q, vgrad(q, 620, 760, [[0, "#d8dce4"], [0.3, "#a8aeb8"], [1, "#5a606a"]]), 5);   // firebox
    for (let k = 0; k < 4; k++) { ell(q, 330 + k * 120, 700, 18, 18); inked(q, "#222", 3); ell(q, 324 + k * 120, 694, 6, 6); q.fillStyle = "#aaa"; q.fill(); }
    rect(q, 90, 630, 140, 24); inked(q, "#8a6a4a", 3); rect(q, 794, 630, 140, 24); inked(q, "#8a6a4a", 3);   // side shelves
    // open lid behind
    q.beginPath(); q.moveTo(238, 620); q.lineTo(250, 380); q.quadraticCurveTo(512, 300, 774, 380); q.lineTo(786, 620); q.closePath(); inked(q, vgrad(q, 320, 620, [[0, "#2a2c34"], [1, "#4a4e58"]]), 5);
    q.strokeStyle = "rgba(255,210,150,0.5)"; q.lineWidth = 6; q.beginPath(); q.moveTo(254, 390); q.quadraticCurveTo(512, 312, 770, 390); q.stroke();
    // cooking grate with food
    rect(q, 250, 580, 524, 40); q.fillStyle = "#1a1a1e"; q.fill(); radial(q, 512, 600, 280, "rgba(255,120,40,0.6)");
    for (let x = 256; x < 770; x += 16) { q.fillStyle = "#555"; q.fillRect(x, 580, 4, 40); }
    for (let k = 0; k < 5; k++) { const x = 300 + k * 72; ell(q, x, 586, 30, 13); inked(q, vgrad(q, 574, 600, [[0, "#9a5a32"], [1, "#5a2a14"]]), 3); for (let j = 0; j < 3; j++) { q.fillStyle = "#2a1408"; q.fillRect(x - 22 + j * 16, 580, 3, 12); } }
    for (let k = 0; k < 3; k++) { const x = 660 + k * 36; ell(q, x, 590, 14, 40, 1.45); inked(q, vgrad(q, 576, 604, [[0, "#ffe060"], [1, "#d8a020"]]), 3); }
    // tongs + spatula hanging on the side shelf
    q.strokeStyle = "#c0c4cc"; q.lineWidth = 6; q.beginPath(); q.moveTo(870, 654); q.lineTo(880, 760); q.moveTo(890, 654); q.lineTo(884, 760); q.stroke();
    q.strokeStyle = "rgba(255,200,140,0.6)"; q.lineWidth = 5; q.beginPath(); q.moveTo(234, 630); q.lineTo(234, 750); q.stroke(); },
  picnic: (q, r) => {          // picnic table with gingham cloth, lemonade, paper cups, plain soda cans, chips, watermelon, cooler
    const wood = (x: number, y: number, w: number, h: number) => { rect(q, x, y, w, h); inked(q, vgrad(q, y, y + h, [[0, "#c08a56"], [1, "#7a5232"]]), 3); };
    wood(120, 340, 30, 170); wood(874, 340, 30, 170); wood(250, 330, 26, 180); wood(748, 330, 26, 180);
    wood(60, 372, 904, 34);                                               // bench
    poly(q, [[100, 250], [924, 250], [964, 330], [60, 330]]); q.save(); q.clip();               // gingham cloth top
    q.fillStyle = "#fff8f0"; q.fillRect(0, 240, 1024, 100); for (let x = 60; x < 980; x += 44) { q.fillStyle = "rgba(210,40,50,0.55)"; q.fillRect(x, 240, 22, 100); } for (let y = 250; y < 340; y += 22) { q.fillStyle = "rgba(210,40,50,0.45)"; q.fillRect(0, y, 1024, 11); } q.restore();
    poly(q, [[100, 250], [924, 250], [964, 330], [60, 330]]); q.lineWidth = 4; q.strokeStyle = INK; q.stroke();
    poly(q, [[60, 330], [964, 330], [950, 372], [74, 372]]); q.save(); q.clip(); q.fillStyle = "#fff8f0"; q.fillRect(0, 320, 1024, 60); for (let x = 60; x < 980; x += 44) { q.fillStyle = "rgba(200,30,40,0.6)"; q.fillRect(x, 320, 22, 60); } q.restore();
    poly(q, [[60, 330], [964, 330], [950, 372], [74, 372]]); q.lineWidth = 4; q.strokeStyle = INK; q.stroke(); q.fillStyle = "rgba(40,20,40,0.25)"; q.fillRect(74, 356, 876, 16);
    // pitcher of lemonade + glasses
    q.beginPath(); q.moveTo(200, 170); q.lineTo(196, 280); q.quadraticCurveTo(230, 296, 264, 280); q.lineTo(258, 170); q.closePath(); inked(q, "rgba(255,240,170,0.9)", 4); rect(q, 202, 200, 54, 76); q.fillStyle = "rgba(255,214,60,0.8)"; q.fill(); q.strokeStyle = INK; q.lineWidth = 6; q.beginPath(); q.arc(266, 220, 24, -1.2, 1.2); q.stroke();
    ell(q, 214, 214, 8, 8); q.fillStyle = "#fff8a0"; q.fill();
    // paper cups (red, blue, white) and plain soda cans
    [[300, "#d83a3a"], [340, "#3a5ab8"], [378, "#f4f0e8"], [560, "#d83a3a"], [600, "#3a5ab8"]].forEach(([x, c]) => { poly(q, [[x as number, 228], [(x as number) + 30, 228], [(x as number) + 26, 280], [(x as number) + 4, 280]]); inked(q, c as string, 3); ell(q, (x as number) + 15, 228, 15, 5); q.fillStyle = "#fff"; q.fill(); });
    [[640, "#e85a3a"], [672, "#3ab0e8"], [820, "#60c050"], [852, "#e8c040"]].forEach(([x, c]) => { rrect(q, x as number, 236, 26, 46, 5); inked(q, hgrad(q, x as number, (x as number) + 26, [[0, mixc(c as string, "#ffffff", 0.4)], [0.5, c as string], [1, mixc(c as string, "#000000", 0.3)]]), 3); ell(q, (x as number) + 13, 237, 13, 4); q.fillStyle = "#d8d8e0"; q.fill(); });
    // bowl of chips, watermelon platter, plates
    ell(q, 470, 268, 60, 18); inked(q, "#3a8ad0", 3); for (let k = 0; k < 14; k++) { ell(q, 430 + r() * 80, 250 + r() * 14, 13, 7, r() * 3); inked(q, "#f0c050", 1.5); }
    ell(q, 740, 284, 70, 16); inked(q, "#f4f0e8", 3); for (let k = 0; k < 4; k++) { const x = 700 + k * 26; q.beginPath(); q.moveTo(x - 16, 280); q.lineTo(x + 16, 280); q.lineTo(x, 240); q.closePath(); inked(q, "#ff4a5a", 2.5); q.fillStyle = "#3a8a3a"; q.fillRect(x - 16, 276, 32, 6); }
    ell(q, 900, 296, 40, 10); inked(q, "#f4f0e8", 2.5);
    // cooler on the ground at the end
    rrect(q, 930, 400, 90, 100, 10); inked(q, vgrad(q, 400, 500, [[0, "#3a8ad8"], [1, "#2a5aa0"]]), 4); rect(q, 930, 400, 90, 26); inked(q, "#f4f4f8", 3); rect(q, 960, 392, 30, 10); q.fillStyle = "#555"; q.fill();
    q.fillStyle = "rgba(255,200,130,0.35)"; q.fillRect(60, 372, 30, 34); },
  flamingo: (q, r) => {        // inflatable flamingo float
    const P = ["#ff6aa8", "#ff9ac4", "#ffd0e4", "#d83a80"];
    ell(q, 256, 400, 210, 84); q.fillStyle = INK; q.fill(); ell(q, 256, 400, 204, 78); q.fillStyle = vgrad(q, 322, 478, [[0, P[1]], [0.5, P[0]], [1, P[3]]]) as any; q.fill();
    ell(q, 256, 392, 120, 36); q.fillStyle = INK; q.fill(); ell(q, 256, 394, 114, 31); q.fillStyle = vgrad(q, 360, 425, [[0, "#1a6a8a"], [1, "#3ab0c8"]]) as any; q.fill();   // water seen through the hole
    ell(q, 160, 350, 60, 14, -0.15); q.fillStyle = rgba(P[2], 0.8); q.fill();
    // tail feathers
    q.beginPath(); q.moveTo(420, 380); q.quadraticCurveTo(480, 330, 470, 290); q.quadraticCurveTo(440, 330, 400, 350); q.closePath(); inked(q, P[0], 4);
    // neck + head
    q.lineCap = "round"; q.strokeStyle = INK; q.lineWidth = 62; q.beginPath(); q.moveTo(130, 380); q.bezierCurveTo(70, 280, 210, 230, 170, 140); q.quadraticCurveTo(150, 90, 196, 74); q.stroke();
    q.strokeStyle = P[0]; q.lineWidth = 52; q.stroke(); q.strokeStyle = rgba(P[2], 0.85); q.lineWidth = 12; q.beginPath(); q.moveTo(112, 360); q.bezierCurveTo(60, 280, 190, 236, 152, 146); q.stroke();
    ell(q, 206, 76, 44, 36); inked(q, P[1], 4); ell(q, 214, 66, 8, 9); q.fillStyle = INK; q.fill(); ell(q, 212, 63, 3, 3); q.fillStyle = "#fff"; q.fill();
    q.beginPath(); q.moveTo(240, 70); q.quadraticCurveTo(290, 80, 296, 116); q.quadraticCurveTo(276, 104, 238, 96); q.closePath(); inked(q, "#fff4e8", 3); q.beginPath(); q.moveTo(280, 92); q.quadraticCurveTo(296, 100, 296, 116); q.quadraticCurveTo(286, 108, 276, 104); q.closePath(); q.fillStyle = INK; q.fill();
    ell(q, 170, 120, 10, 30, 0.3); q.fillStyle = "rgba(255,255,255,0.7)"; q.fill(); },
  lounger: (q, r) => { const P = ["#f4f0e8", "#3aa0b0"];
    for (const [x, s] of [[150, 1], [870, -1]] as number[][]) { q.strokeStyle = "#e8e4dc"; q.lineWidth = 12; q.beginPath(); q.moveTo(x, 480); q.lineTo(x + s * 30, 330); q.stroke(); q.strokeStyle = INK; q.lineWidth = 3; q.stroke(); }
    poly(q, [[120, 300], [700, 300], [690, 380], [130, 380]]); q.save(); q.clip(); for (let x = 100; x < 720; x += 40) { q.fillStyle = (x / 40) % 2 ? P[0] : P[1]; q.fillRect(x, 290, 40, 100); } q.fillStyle = "rgba(20,40,60,0.3)"; q.fillRect(100, 350, 620, 40); q.restore(); poly(q, [[120, 300], [700, 300], [690, 380], [130, 380]]); q.lineWidth = 5; q.strokeStyle = INK; q.stroke();
    poly(q, [[700, 300], [900, 90], [960, 130], [745, 380]]); q.save(); q.clip(); for (let k = -10; k < 20; k++) { q.fillStyle = k % 2 ? P[0] : P[1]; poly(q, [[700 + k * 30, 390], [730 + k * 30, 390], [930 + k * 30, 80], [900 + k * 30, 80]]); q.fill(); } q.restore();
    poly(q, [[700, 300], [900, 90], [960, 130], [745, 380]]); q.lineWidth = 5; q.strokeStyle = INK; q.stroke(); rrect(q, 200, 262, 180, 44, 16); inked(q, "#ffb040", 3);   // rolled towel
    q.fillStyle = "rgba(255,210,150,0.4)"; q.fillRect(120, 330, 580, 8); },
  umbrella: (q, r) => { rect(q, 250, 300, 12, 690); inked(q, "#e8e4dc", 3); rect(q, 196, 980, 120, 30); inked(q, "#5a5a62", 3);
    const cx = 256, cy = 300; for (let k = 0; k < 8; k++) { const a0 = Math.PI + k / 8 * Math.PI, a1 = Math.PI + (k + 1) / 8 * Math.PI; q.beginPath(); q.moveTo(cx, cy - 120);
      q.lineTo(cx + Math.cos(a0) * 250, cy + 20 + Math.sin(a0) * 40 + 40); q.quadraticCurveTo(cx + Math.cos((a0 + a1) / 2) * 240, cy + 50 + 20, cx + Math.cos(a1) * 250, cy + 20 + Math.sin(a1) * 40 + 40); q.closePath();
      inked(q, k % 2 ? "#f4f0e8" : "#2a4a8a", 3); }
    q.fillStyle = "rgba(255,210,150,0.35)"; q.beginPath(); q.moveTo(cx, cy - 120); q.lineTo(cx - 250, cy + 60); q.lineTo(cx - 150, cy + 66); q.closePath(); q.fill(); ell(q, cx, cy - 122, 12, 10); inked(q, "#e8e4dc", 2.5);
    for (let k = 0; k < 8; k++) { const a = Math.PI + (k + 0.5) / 8 * Math.PI; ell(q, cx + Math.cos(a) * 248, cy + 70 + Math.sin(a) * 4, 14, 10); q.fillStyle = k % 2 ? "#2a4a8a" : "#f4f0e8"; q.fill(); } },
  rocker: (q, r) => { const C = "#f4f0e6"; q.lineCap = "round";
    const L = (pts: number[][], w: number) => { q.strokeStyle = INK; q.lineWidth = w + 6; q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.stroke(); q.strokeStyle = C; q.lineWidth = w; q.stroke(); };
    L([[120, 960], [256, 990], [420, 950]], 18); L([[170, 970], [190, 600]], 16); L([[350, 965], [330, 600]], 16); L([[180, 600], [140, 120]], 18); L([[340, 600], [380, 120]], 18);
    for (let k = 0; k < 6; k++) { const y = 160 + k * 70; L([[150 + k * 2, y], [370 - k * 2, y]], 12); } L([[160, 640], [360, 640]], 30); L([[120, 470], [200, 470]], 14); L([[320, 470], [400, 470]], 14);
    rrect(q, 170, 590, 180, 50, 18); inked(q, "#3a5ab8", 4); },
  adirondack: (q, r) => { const C = "#f4f0e6";
    const slat = (x: number, y: number, w: number, h: number, a = 0) => { q.save(); q.translate(x, y); q.rotate(a); rrect(q, -w / 2, -h, w, h, w / 2); inked(q, C, 3); q.restore(); };
    for (let k = 0; k < 5; k++) slat(170 + k * 44, 330, 40, 260, (k - 2) * 0.05);
    rect(q, 110, 320, 300, 40); inked(q, C, 3); rect(q, 90, 280, 90, 26); inked(q, C, 3); rect(q, 340, 280, 90, 26); inked(q, C, 3);
    rect(q, 120, 300, 20, 200); inked(q, C, 3); rect(q, 380, 300, 20, 200); inked(q, C, 3); rect(q, 130, 360, 260, 40); inked(q, "#e8e2d4", 3);
    q.fillStyle = "rgba(255,200,140,0.4)"; q.fillRect(170, 80, 10, 240); },
  balloons: (q, r) => { const cols = [["#e8303c", "#ff7a80"], ["#f4f0f0", "#ffffff"], ["#2a4ab8", "#6a8aff"], ["#ffc030", "#ffe080"], ["#e8303c", "#ff7a80"], ["#2a4ab8", "#6a8aff"]];
    const B = [[180, 230, 90], [330, 200, 92], [255, 330, 88], [130, 400, 80], [380, 380, 84], [250, 110, 80]];
    B.forEach(([x, y, s], i) => { q.strokeStyle = rgba(INK, 0.7); q.lineWidth = 2.5; q.beginPath(); q.moveTo(x, y + s * 1.2); q.bezierCurveTo(x + 10, y + 400, 250 + (i - 2) * 6, 800, 256, 1000); q.stroke(); });
    B.forEach(([x, y, s], i) => { const [c, l] = cols[i % cols.length]; ell(q, x, y, s * 0.82, s); inked(q, c, 4); poly(q, [[x - 10, y + s + 14], [x + 10, y + s + 14], [x, y + s - 2]]); inked(q, c, 2.5);
      ell(q, x - s * 0.3, y - s * 0.35, s * 0.2, s * 0.32, 0.4); q.fillStyle = rgba(l, 0.9); q.fill(); ell(q, x - s * 0.36, y - s * 0.5, s * 0.07, s * 0.1, 0.4); q.fillStyle = "#fff"; q.fill(); }); },
  lantern: (q, r) => { rect(q, 120, 330, 16, 680); inked(q, "#2a2a2e", 3); rect(q, 96, 990, 64, 20); q.fillStyle = "#222"; q.fill();
    poly(q, [[78, 170], [178, 170], [168, 330], [88, 330]]); inked(q, "#2a2a30", 4); poly(q, [[92, 186], [164, 186], [156, 318], [100, 318]]); q.fillStyle = "#ffd890"; q.fill(); radial(q, 128, 250, 70, "rgba(255,250,210,0.9)");
    poly(q, [[60, 170], [196, 170], [128, 100]]); inked(q, "#2a2a30", 4); q.strokeStyle = "#2a2a30"; q.lineWidth = 5; q.beginPath(); q.moveTo(128, 186); q.lineTo(128, 318); q.moveTo(94, 252); q.lineTo(162, 252); q.stroke(); },
  paper: (q, r) => { const c = ["#ff5a5a", "#ffd04a", "#5ac8ff", "#ff8ad0", "#7ae07a"][Math.floor(r() * 5)];
    ell(q, 128, 140, 100, 92); inked(q, c, 4); radial(q, 128, 150, 90, "rgba(255,250,220,0.75)"); for (let k = -3; k <= 3; k++) { q.strokeStyle = rgba(INK, 0.35); q.lineWidth = 2; q.beginPath(); q.ellipse(128, 140, Math.abs(k) * 30 + 2, 92, 0, 0, TAU); q.stroke(); }
    rect(q, 98, 40, 60, 14); q.fillStyle = "#2a2a2e"; q.fill(); rect(q, 98, 226, 60, 14); q.fill(); q.strokeStyle = "#2a2a2e"; q.lineWidth = 3; q.beginPath(); q.moveTo(128, 0); q.lineTo(128, 40); q.stroke(); },
  mailbox: (q, r) => { rect(q, 228, 500, 56, 510); inked(q, vgrad(q, 500, 1010, [[0, "#f4f0e6"], [1, "#c8c0b0"]]), 4); rect(q, 160, 480, 200, 30); inked(q, "#f4f0e6", 3);
    q.beginPath(); q.moveTo(120, 480); q.lineTo(120, 340); q.arc(256, 340, 136, Math.PI, 0); q.lineTo(392, 480); q.closePath(); inked(q, vgrad(q, 200, 480, [[0, "#4a5a8a"], [1, "#22305a"]]), 5);
    q.beginPath(); q.arc(256, 340, 120, Math.PI, Math.PI * 1.4); q.strokeStyle = "rgba(200,220,255,0.5)"; q.lineWidth = 8; q.stroke();
    rect(q, 380, 300, 16, 120); inked(q, "#d83030", 3); rect(q, 380, 300, 70, 40); inked(q, "#d83030", 3);   // flag up
    ell(q, 136, 400, 10, 10); q.fillStyle = "#e8e0d0"; q.fill(); },
  shed: (q, r) => { const R0 = "#a8382e";
    rect(q, 160, 440, 704, 560); inked(q, vgrad(q, 440, 1000, [[0, R0], [1, "#6a2420"]]), 5); for (let x = 180; x < 860; x += 30) { q.fillStyle = "rgba(40,10,10,0.35)"; q.fillRect(x, 440, 3, 560); }
    q.fillStyle = "rgba(255,190,130,0.3)"; q.fillRect(160, 440, 40, 560);
    poly(q, [[120, 450], [512, 180], [904, 450]]); inked(q, vgrad(q, 180, 450, [[0, "#5a5a68"], [1, "#3a3a46"]]), 6); q.strokeStyle = "#f4f0e6"; q.lineWidth = 18; q.beginPath(); q.moveTo(130, 450); q.lineTo(512, 190); q.lineTo(894, 450); q.stroke();
    rect(q, 380, 600, 264, 400); inked(q, "#f4f0e6", 4); [[392, 612], [516, 612]].forEach(([x, y]) => { rect(q, x, y, 116, 376); inked(q, R0, 3); q.strokeStyle = "#f4f0e6"; q.lineWidth = 12; q.beginPath(); q.moveTo(x, y); q.lineTo(x + 116, y + 376); q.moveTo(x + 116, y); q.lineTo(x, y + 376); q.stroke(); });
    rect(q, 210, 560, 120, 110); inked(q, "#f4f0e6", 4); glass(q, 222, 572, 96, 86, false, r); rect(q, 700, 560, 120, 110); inked(q, "#f4f0e6", 4); glass(q, 712, 572, 96, 86, false, r);
    ell(q, 512, 360, 44, 44); inked(q, "#f4f0e6", 4); ell(q, 512, 360, 32, 32); q.fillStyle = "#3a3040"; q.fill();
    leafClumps(q, 512, 960, 520, 60, 18, r, { ink: INK, dark: "#22401e", mid: "#3e7030", lit: "#80aa48", hi: "#c8d070", rim: "#ffd27a" }, 0.06, 0.1); },
  arbor: (q, r) => { const C = "#f4f0e6";
    [[200, 1], [824, -1]].forEach(([x]) => { rect(q, x - 30, 300, 60, 710); inked(q, C, 4); for (let y = 340; y < 980; y += 40) { q.strokeStyle = rgba(INK, 0.4); q.lineWidth = 2; q.beginPath(); q.moveTo(x - 30, y); q.lineTo(x + 30, y); q.stroke(); } });
    q.beginPath(); q.arc(512, 330, 340, Math.PI, 0); q.lineWidth = 44; q.strokeStyle = INK; q.stroke(); q.lineWidth = 36; q.strokeStyle = C; q.stroke();
    for (let k = 0; k < 120; k++) { const a = Math.PI + r() * Math.PI, d = 340 + (r() - 0.5) * 70; const x = 512 + Math.cos(a) * d, y = 330 + Math.sin(a) * d; ell(q, x, y, 16, 12); q.fillStyle = r() < 0.5 ? "#2e5a26" : "#4a8036"; q.fill(); }
    for (let k = 0; k < 90; k++) { const side = k % 2 ? 200 : 824, x = side + (r() - 0.5) * 90, y = 330 + r() * 640; ell(q, x, y, 15, 11); q.fillStyle = r() < 0.5 ? "#2e5a26" : "#4a8036"; q.fill(); }
    for (let k = 0; k < 70; k++) { const a = Math.PI + r() * Math.PI, d = 340 + (r() - 0.5) * 60, x = k < 40 ? 512 + Math.cos(a) * d : (k % 2 ? 200 : 824) + (r() - 0.5) * 80, y = k < 40 ? 330 + Math.sin(a) * d : 360 + r() * 560;
      ell(q, x, y, 13, 12); inked(q, ["#e83a5a", "#ff8aa8", "#ffffff"][k % 3], 2); } },
  pot: (q, r) => { poly(q, [[150, 300], [362, 300], [330, 500], [182, 500]]); inked(q, vgrad(q, 300, 500, [[0, "#c86a44"], [1, "#8a3e28"]]), 4); rect(q, 140, 290, 232, 34); inked(q, "#d87a50", 3);
    leafClumps(q, 256, 200, 150, 120, 12, r, { ink: INK, dark: "#22401e", mid: "#3e7030", lit: "#80aa48", hi: "#c8d070", rim: "#ffd27a" }, 0.2, 0.3);
    for (let k = 0; k < 12; k++) { ell(q, 140 + r() * 230, 120 + r() * 140, 14, 12); inked(q, ["#ff4a6a", "#ffffff", "#ff8aa8"][k % 3], 2); } },
  tufts: (q, r) => { for (let k = 0; k < 160; k++) { const x = r() * 1024, h = 60 + r() * 160, a = (r() - 0.5) * 0.6; q.strokeStyle = ["#3e6a2c", "#5a8a3a", "#86a848", "#2e5226"][k % 4]; q.lineWidth = 4 + r() * 3;
    q.beginPath(); q.moveTo(x, 256); q.quadraticCurveTo(x + a * h * 0.5, 256 - h * 0.6, x + a * h, 256 - h); q.stroke(); } },
  net: (q, r) => { q.strokeStyle = "#f4f0ea"; q.lineWidth = 4; for (let k = 0; k <= 8; k++) { const x0 = 28 + k * 25, x1 = 70 + k * 14.5; q.beginPath(); q.moveTo(x0, 10); q.lineTo(x1, 240); q.stroke(); q.beginPath(); q.moveTo(x0, 10); q.lineTo(x1 + (k % 2 ? 30 : -30), 240); q.stroke(); }
    for (let y = 60; y < 240; y += 50) { q.beginPath(); q.moveTo(28 + y * 0.18, y); q.lineTo(228 - y * 0.18, y); q.stroke(); } },
  bunting: (q, r) => { const cx = 512, cy = 0; for (let k = 0; k < 5; k++) { const R1 = 500 - k * 100; q.beginPath(); q.moveTo(cx - R1, cy); q.arc(cx, cy, R1, Math.PI, 0, true); q.closePath(); q.fillStyle = k % 2 ? "#f6f2ea" : k === 4 ? "#2a3a78" : "#c22a34"; q.fill(); }
    q.beginPath(); q.arc(cx, cy, 100, Math.PI, 0, true); q.fillStyle = "#2a3a78"; q.fill(); for (let k = 0; k < 5; k++) { const a = Math.PI * (k + 0.5) / 5; ell(q, cx + Math.cos(a) * 60, cy + Math.sin(a) * 60, 10, 10); q.fillStyle = "#fff"; q.fill(); }
    for (let k = 1; k < 12; k++) { const a = Math.PI * k / 12; q.strokeStyle = "rgba(60,30,40,0.3)"; q.lineWidth = 4; q.beginPath(); q.moveTo(cx, cy); q.lineTo(cx + Math.cos(a) * 500, cy + Math.sin(a) * 500); q.stroke(); }
    q.beginPath(); q.arc(cx, cy, 500, 0, Math.PI); q.lineWidth = 6; q.strokeStyle = INK; q.stroke(); },
  flame: (q, r) => { radial(q, 128, 380, 130, "rgba(255,140,40,0.6)"); q.beginPath(); q.moveTo(128, 60); q.bezierCurveTo(200, 200, 220, 330, 128, 470); q.bezierCurveTo(36, 330, 56, 200, 128, 60); q.fillStyle = "#ffb030"; q.fill();
    q.beginPath(); q.moveTo(128, 200); q.bezierCurveTo(170, 280, 176, 360, 128, 450); q.bezierCurveTo(80, 360, 86, 280, 128, 200); q.fillStyle = "#fff4c0"; q.fill(); },
};
const CARDS: Record<string, [number, number, number]> = {    // w, h, seed
  oakA: [1024, 1024, 1], oakB: [1024, 1024, 2], crape: [1024, 1024, 3], hedge: [1024, 512, 4], hydrangea: [1024, 512, 5], flowers: [1024, 512, 6], statue: [512, 1024, 7], bbq: [1024, 1024, 8],
  picnic: [1024, 512, 9], flamingo: [512, 512, 10], lounger: [1024, 512, 11], umbrella: [512, 1024, 12], rocker: [512, 1024, 13], adirondack: [512, 512, 14], balloons: [512, 1024, 15], balloons2: [512, 1024, 16],
  lantern: [256, 1024, 17], paper: [256, 256, 18], paper2: [256, 256, 19], paper3: [256, 256, 20], mailbox: [512, 1024, 21], shed: [1024, 1024, 22], arbor: [1024, 1024, 23], pot: [512, 512, 24], tufts: [1024, 256, 25],
  net: [256, 256, 26], bunting: [1024, 512, 27], flame: [256, 512, 28] };

// ================================================================== GEOMETRY BUILDERS
const ni = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
const boxAt = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rz = 0) => { const b = new THREE.BoxGeometry(w, h, d); if (rz) b.rotateZ(rz); if (ry) b.rotateY(ry); b.translate(x, y, z); return ni(b); };
const quad = (p: V3[], uv: number[][]) => { const g = new THREE.BufferGeometry(); const P = [p[0], p[1], p[2], p[0], p[2], p[3]], U = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]];
  g.setAttribute("position", new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U.flat(), 2)); g.computeVertexNormals(); return g; };
const triG = (p: V3[], uv: number[][]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv.flat(), 2)); g.computeVertexNormals(); return g; };
// gable roof: ridge along "x" (b = z) or along "z" (b = x); returns shingle slopes, the two gable triangles (wall plane) and a closed ink shell
const gable = (ax: "x" | "z", a0: number, a1: number, b0: number, b1: number, ye: number, yr: number, ov: number, ovA: number, tile = 5) => {
  const bm = (b0 + b1) / 2, k = (yr - ye) / ((b1 - b0) / 2), e0 = b0 - ov, e1 = b1 + ov, yE = ye - ov * k, A0 = a0 - ovA, A1 = a1 + ovA, sl = Math.hypot(bm - e0, yr - yE);
  const P = (a: number, b: number, y: number): V3 => (ax === "x" ? [a, y, b] : [b, y, a]);
  const s1 = quad([P(A0, e0, yE), P(A1, e0, yE), P(A1, bm, yr), P(A0, bm, yr)], [[0, 0], [(A1 - A0) / tile, 0], [(A1 - A0) / tile, sl / tile], [0, sl / tile]]);
  const s2 = quad([P(A1, e1, yE), P(A0, e1, yE), P(A0, bm, yr), P(A1, bm, yr)], [[0, 0], [(A1 - A0) / tile, 0], [(A1 - A0) / tile, sl / tile], [0, sl / tile]]);
  const tri = (a: number) => triG([P(a, b0, ye), P(a, b1, ye), P(a, bm, yr)], [[0, 0], [1, 0], [0.5, 1]]);
  const sh = new THREE.Shape(); const e = 0.07; sh.moveTo(e0 - e - bm, yE - 0.12); sh.lineTo(e1 + e - bm, yE - 0.12); sh.lineTo(0, yr + 0.09); sh.closePath();
  const shell = new THREE.ExtrudeGeometry(sh, { depth: A1 - A0 + 2 * e, bevelEnabled: false });
  if (ax === "z") shell.translate(bm, 0, A0 - e); else { shell.rotateY(-Math.PI / 2); shell.translate(A1 + e, 0, bm); }
  // fascia boards along the eaves (white trim) + rake boards
  const fas: THREE.BufferGeometry[] = []; const L = A1 - A0, rk = Math.atan2(yr - yE, bm - e0);
  [e0, e1].forEach((b, i) => fas.push(ax === "x" ? boxAt(L + 0.1, 0.2, 0.06, (A0 + A1) / 2, yE - 0.06, b + (i ? 0.03 : -0.03)) : boxAt(0.06, 0.2, L + 0.1, b + (i ? 0.03 : -0.03), yE - 0.06, (A0 + A1) / 2)));
  [A0, A1].forEach((a) => [-1, 1].forEach((s) => { const mb = bm + s * (bm - e0) / 2, my = (yE + yr) / 2 - 0.05;
    fas.push(ax === "x" ? boxAt(0.06, 0.2, sl + 0.05, a, my, mb, 0, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(-a, -my, -mb)).applyMatrix4(new THREE.Matrix4().makeRotationX(s * rk)).applyMatrix4(new THREE.Matrix4().makeTranslation(a, my, mb))
      : boxAt(sl + 0.05, 0.2, 0.06, mb, my, a).applyMatrix4(new THREE.Matrix4().makeTranslation(-mb, -my, -a)).applyMatrix4(new THREE.Matrix4().makeRotationZ(-s * rk)).applyMatrix4(new THREE.Matrix4().makeTranslation(mb, my, a))); }));
  return { slopes: mergeGeometries([s1, s2]), t0: tri(a0), t1: tri(a1), shell, fascia: mergeGeometries(fas) };
};
// sagging catenary points
const sag = (a: V3, b: V3, d: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - d * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u); });
// picket fence along a polyline of straight runs (x0,z0)->(x1,z1); a gap leaves room for the arbor gate
const buildFence = () => {
  const pk: THREE.BufferGeometry[] = [], sh: THREE.BufferGeometry[] = [];
  const pShape = (w: number, h: number, tip: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - tip); s.lineTo(0, h); s.lineTo(-w / 2, h - tip); s.closePath(); return s; };
  const P0 = ni(new THREE.ExtrudeGeometry(pShape(0.085, 1.12, 0.09), { depth: 0.024, bevelEnabled: false })); P0.translate(0, 0, -0.012);
  const S0 = ni(new THREE.ExtrudeGeometry(pShape(0.085 + 0.03, 1.12 + 0.04, 0.1), { depth: 0.046, bevelEnabled: false })); S0.translate(0, -0.02, -0.023);
  const runs: number[][] = [[-FX, FZB, -FX, FZF], [-FX, FZF, -1.6, FZF], [1.6, FZF, FX, FZF], [FX, FZF, FX, FZB], [-FX, FZB, HX0 + 0.2, FZB], [GX1 - 0.2, FZB, FX, FZB]];
  const m = new THREE.Matrix4();
  runs.forEach(([x0, z0, x1, z1]) => { const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, ry = Math.atan2(-dz, dx);
    for (let s = 0.08; s < L; s += 0.15) { const x = x0 + dx * s, z = z0 + dz * s; m.makeRotationY(ry).setPosition(x, 0, z); pk.push(P0.clone().applyMatrix4(m)); sh.push(S0.clone().applyMatrix4(m)); }
    [0.3, 0.86].forEach((y) => { const b = boxAt(L, 0.07, 0.04, 0, y, 0); b.rotateY(ry); b.translate((x0 + x1) / 2 - dz * 0.03 * 0, 0, (z0 + z1) / 2); pk.push(b); });
    for (let s = 0; s <= L + 0.01; s += 2.4) { const x = x0 + dx * s, z = z0 + dz * s; pk.push(boxAt(0.12, 1.3, 0.12, x, 0.65, z, ry)); pk.push(boxAt(0.17, 0.06, 0.17, x, 1.32, z, ry)); sh.push(boxAt(0.16, 1.36, 0.16, x, 0.66, z, ry)); sh.push(boxAt(0.21, 0.1, 0.21, x, 1.32, z, ry)); } });
  return { pk: mergeGeometries(pk), sh: mergeGeometries(sh) };
};
// porch: floor, steps, columns, railing, ceiling slab, shallow roof
const buildPorch = () => {
  const white: THREE.BufferGeometry[] = [], shell: THREE.BufferGeometry[] = [];
  const W = (g: THREE.BufferGeometry) => white.push(g), S = (g: THREE.BufferGeometry) => shell.push(g);
  COLS.forEach((x) => { const c = ni(new THREE.CylinderGeometry(0.12, 0.14, PRH - PFH - 0.3, 18)); c.translate(x, (PFH + PRH) / 2, PZF - 0.25); W(c);
    const cs = ni(new THREE.CylinderGeometry(0.15, 0.17, PRH - PFH - 0.3, 18)); cs.translate(x, (PFH + PRH) / 2, PZF - 0.25); S(cs);
    W(boxAt(0.38, 0.16, 0.38, x, PFH + 0.08, PZF - 0.25)); S(boxAt(0.43, 0.2, 0.43, x, PFH + 0.08, PZF - 0.25)); W(boxAt(0.4, 0.15, 0.4, x, PRH - 0.075, PZF - 0.25)); S(boxAt(0.45, 0.19, 0.45, x, PRH - 0.075, PZF - 0.25)); });
  // railing between columns (gap at the steps) + both porch ends
  const rail = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, ry = Math.atan2(-dz, dx), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    W(boxAt(L, 0.07, 0.11, cx, PFH + 0.9, cz, ry)); S(boxAt(L, 0.11, 0.15, cx, PFH + 0.9, cz, ry)); W(boxAt(L, 0.05, 0.07, cx, PFH + 0.12, cz, ry));
    for (let s = 0.12; s < L - 0.06; s += 0.14) W(boxAt(0.04, 0.78, 0.04, x0 + dx * s, PFH + 0.5, z0 + dz * s, ry)); };
  for (let i = 0; i < COLS.length - 1; i++) { if (COLS[i] === -4.35) continue; rail(COLS[i] + 0.16, PZF - 0.25, COLS[i + 1] - 0.16, PZF - 0.25); }
  rail(PX0 + 0.3, PZF - 0.25, PX0 + 0.3, HZF); rail(PX1 - 0.3, PZF - 0.25, PX1 - 0.3, HZF);
  // steps (white risers + board treads, see porchMats)
  const steps: THREE.BufferGeometry[] = []; for (let i = 0; i < 3; i++) { const top = PFH - (i + 1) * (PFH / 4), z0 = PZF + i * 0.34; steps.push(boxAt(2.5, top, 0.36, DOOR_X, top / 2, z0 + 0.18)); }
  return { white: mergeGeometries(white), shell: mergeGeometries(shell), steps: mergeGeometries(steps) };
};
const buildStrands = () => {
  const E1: V3 = [-8.4, 3.22, -14.25], E2: V3 = [-3.0, 3.22, -14.25], E3: V3 = [2.4, 3.22, -14.25], G1: V3 = [GX0 + 0.1, GH - 0.1, GZF + 0.05];
  const PL: V3 = [POSTL[0], 3.3, POSTL[2]], PR: V3 = [POSTR[0], 3.3, POSTR[2]], OK: V3 = [-15.6, 4.2, -5.6], OK2: V3 = [18.6, 4.0, -3.4];
  const S: [V3, V3, number][] = [[E1, PL, 0.55], [E2, PL, 0.7], [E2, PR, 0.8], [E3, PR, 0.6], [G1, PR, 0.4], [PL, PR, 0.7], [E1, E3, 0.18], [PL, OK, 0.45], [PR, OK2, 0.5], [[HX0 + 0.1, 3.0, HZF + 0.1], E1, 0.25]];
  const wires: THREE.BufferGeometry[] = [], bulbs: V3[] = [];
  S.forEach(([a, b, d]) => { const pts = sag(a, b, d, 40); const c = new THREE.CatmullRomCurve3(pts); wires.push(ni(new THREE.TubeGeometry(c, 60, 0.008, 4, false)));
    const L = c.getLength(), n = Math.max(2, Math.round(L / 0.5)); for (let i = 1; i < n; i++) { const p = c.getPointAt(i / n); bulbs.push([p.x, p.y - 0.07, p.z]); } });
  return { wire: mergeGeometries(wires), bulbs, S };
};

// ================================================================== BUILD (cached per browser tab)
const CACHE: { T?: any } = {};
const build = () => {
  if (CACHE.T) return CACHE.T;
  DET = detTex();
  const L = LOOK;
  const white = plainTex("#f2ece0", 3), wood = plainTex("#8a6040", 7), ink = plainTex(INK, 9), iron = plainTex("#3a3a40", 11);
  const shingles = shingleTex();
  const whiteMat = paintMat({ map: white, rim: 0.2, soft: 0.4, detK: 0.12, detS: 2 });
  const shingleMat = paintMat({ map: shingles, rim: 0.1, soft: 0.45, detK: 0.25, detS: 3 });
  // facades
  const front = facadeTex(HX1 - HX0, HH, [
    { k: "win", x: 2.0, y: 1.0, w: 1.1, h: 1.75, sh: true, box: true, lit: true }, { k: "win", x: 6.0, y: 1.25, w: 1.1, h: 1.7, sh: true }, { k: "door", x: DOOR_X - HX0, y: PFH, w: 1.05, h: 2.25 },
    { k: "win", x: 12.0, y: 1.25, w: 1.1, h: 1.7, sh: true, lit: true }, { k: "win", x: 17.8, y: 1.0, w: 1.1, h: 1.75, sh: true, box: true },
    { k: "lamp", x: DOOR_X - HX0 - 1.05, y: 2.15, w: 0.22, h: 0.36 }, { k: "lamp", x: DOOR_X - HX0 + 1.05, y: 2.15, w: 0.22, h: 0.36 },
    ...[2.0, 6.0, 9.0, 12.0, 17.8].map((x, i) => ({ k: "win" as const, x, y: 4.55, w: i === 2 ? 0.9 : 1.0, h: i === 2 ? 1.3 : 1.55, sh: i !== 2, lit: i === 1 || i === 4 }))], 41);
  const sideL = facadeTex(HZF - HZB, HH, [{ k: "win", x: 2.4, y: 1.0, w: 1.1, h: 1.75, sh: true, box: true }, { k: "win", x: 6.6, y: 1.0, w: 1.1, h: 1.75, sh: true, box: true, lit: true },
    { k: "win", x: 2.4, y: 4.55, w: 1.0, h: 1.55, sh: true }, { k: "win", x: 6.6, y: 4.55, w: 1.0, h: 1.55, sh: true, lit: true }], 43);
  const sideR = facadeTex(HZF - HZB, HH, [{ k: "win", x: 2.4, y: 4.55, w: 1.0, h: 1.55, sh: true }, { k: "win", x: 6.6, y: 4.55, w: 1.0, h: 1.55, sh: true }], 45);
  const back = facadeTex(HX1 - HX0, HH, [2, 6, 10, 14, 18].map((x) => ({ k: "win" as const, x, y: 4.55, w: 1.0, h: 1.55, sh: true })), 47);
  const gFront = facadeTex(GX1 - GX0, GH, [{ k: "gdoor", x: 4, y: 0, w: 5.0, h: 2.55 }, { k: "lamp", x: 0.75, y: 2.0, w: 0.22, h: 0.36 }, { k: "lamp", x: 7.25, y: 2.0, w: 0.22, h: 0.36 }], 49, 0.25);
  const gSideL = facadeTex(GZF - GZB, GH, [{ k: "win", x: 2.2, y: 1.0, w: 1.1, h: 1.3, sh: true, box: true }, { k: "sdoor", x: 5.2, y: 0, w: 0.9, h: 2.1 }], 51, 0.25);
  const gSideR = facadeTex(GZF - GZB, GH, [{ k: "win", x: 3.5, y: 1.0, w: 1.1, h: 1.3, sh: true }], 53, 0.25);
  const dorm = facadeTex(1.9, 1.9, [{ k: "win", x: 0.95, y: 0.78, w: 0.9, h: 0.98 }], 55, 0, false);
  const fm = (map: THREE.Texture) => paintMat({ map, rim: 0.12, soft: 0.4, detK: 0.1, detS: 3 });
  const mainMats = [fm(sideR), fm(sideL), whiteMat, whiteMat, fm(front), fm(back)];
  const garMats = [fm(gSideR), fm(gSideL), whiteMat, whiteMat, fm(gFront), whiteMat];
  const dormMats = [fm(facadeTex(2.6, 1.9, [], 57, 0, false)), fm(facadeTex(2.6, 1.9, [], 58, 0, false)), whiteMat, whiteMat, fm(dorm), whiteMat];
  const roof = gable("x", HX0, HX1, HZB, HZF, HH, RIDGE, 0.6, 0.45);
  const groof = gable("z", GZB, GZF, GX0, GX1, GH, GRIDGE, 0.4, 0.35);
  const dormers = [-8, -3, 2].map((x) => ({ x, roof: gable("z", -22.0, -19.15, x - 0.95, x + 0.95, 9.45, 10.25, 0.18, 0.12, 2) }));
  const gMain = fm(gableTex(HZF - HZB, RIDGE - HH, 61, "half")), gGar = fm(gableTex(GX1 - GX0, GRIDGE - GH, 63, "vent")), gDorm = fm(gableTex(1.9, 0.8, 65, "vent"));
  // porch
  const porch = buildPorch();
  const porchFloorMats = [paintMat({ map: latticeTex() }), paintMat({ map: latticeTex() }), paintMat({ map: boardsTex("#8a96a4", 71), rim: 0.05 }), whiteMat, paintMat({ map: latticeTex() }), whiteMat];
  const slabMats = [whiteMat, whiteMat, whiteMat, paintMat({ map: ceilTex(), soft: 0.4 }), paintMat({ map: fasciaTex() }), whiteMat];
  const stepMat = paintMat({ map: boardsTex("#8a96a4", 73), rim: 0.05 });
  const prRoof = quad([[PX0 - 0.35, PRH + 0.3, PZF + 0.18], [PX1 + 0.35, PRH + 0.3, PZF + 0.18], [PX1 + 0.35, PRH + 1.15, HZF], [PX0 - 0.35, PRH + 1.15, HZF]], [[0, 0], [(PX1 - PX0 + 0.7) / 5, 0], [(PX1 - PX0 + 0.7) / 5, 3.9 / 5], [0, 3.9 / 5]]);
  // fence, flag, strands, pool
  const fence = buildFence();
  const strands = buildStrands();
  const flagGeo = new THREE.PlaneGeometry(2.4, 1.27, 30, 14); flagGeo.translate(1.2, 0, 0);
  const poolShape = new THREE.Shape(); { const { x0, x1, z0, z1, r } = POOL; poolShape.moveTo(x0 + r, -z1); poolShape.lineTo(x1 - r, -z1); poolShape.quadraticCurveTo(x1, -z1, x1, -z1 + r); poolShape.lineTo(x1, -z0 - r); poolShape.quadraticCurveTo(x1, -z0, x1 - r, -z0);
    poolShape.lineTo(x0 + r, -z0); poolShape.quadraticCurveTo(x0, -z0, x0, -z0 - r); poolShape.lineTo(x0, -z1 + r); poolShape.quadraticCurveTo(x0, -z1, x0 + r, -z1); }
  const waterGeo = new THREE.ShapeGeometry(poolShape, 24); waterGeo.rotateX(-Math.PI / 2);
  const copShape = new THREE.Shape(); { const e = 0.42, { x0, x1, z0, z1 } = POOL, r = POOL.r + e; const X0 = x0 - e, X1 = x1 + e, Z0 = z0 - e, Z1 = z1 + e;
    copShape.moveTo(X0 + r, -Z1); copShape.lineTo(X1 - r, -Z1); copShape.quadraticCurveTo(X1, -Z1, X1, -Z1 + r); copShape.lineTo(X1, -Z0 - r); copShape.quadraticCurveTo(X1, -Z0, X1 - r, -Z0);
    copShape.lineTo(X0 + r, -Z0); copShape.quadraticCurveTo(X0, -Z0, X0, -Z0 - r); copShape.lineTo(X0, -Z1 + r); copShape.quadraticCurveTo(X0, -Z1, X0 + r, -Z1); copShape.holes.push(new THREE.Path(poolShape.getPoints(24).reverse())); }
  const copGeo = new THREE.ShapeGeometry(copShape, 24); copGeo.rotateX(-Math.PI / 2); copGeo.translate(0, 0.075, 0);
  // inner pool wall band (tiles) from the water line up to the coping
  const wallPts = poolShape.getPoints(24); const wp: number[] = [], wu: number[] = []; let acc = 0;
  for (let i = 0; i < wallPts.length; i++) { const a = wallPts[i], b = wallPts[(i + 1) % wallPts.length]; const l = a.distanceTo(b);
    const A: V3 = [a.x, POOL.y - 0.005, -a.y], B: V3 = [b.x, POOL.y - 0.005, -b.y], A2: V3 = [a.x, 0.075, -a.y], B2: V3 = [b.x, 0.075, -b.y];
    wp.push(...A, ...B, ...B2, ...A, ...B2, ...A2); wu.push(acc / 2, 0, (acc + l) / 2, 0, (acc + l) / 2, 1, acc / 2, 0, (acc + l) / 2, 1, acc / 2, 1); acc += l; }
  const poolWall = new THREE.BufferGeometry(); poolWall.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3)); poolWall.setAttribute("uv", new THREE.Float32BufferAttribute(wu, 2)); poolWall.computeVertexNormals();
  const waterMat = new THREE.ShaderMaterial({ vertexShader: W_VS, fragmentShader: W_FS, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, hazeC: { value: lin(L.haze) }, hazeD: { value: L.hazeD }, hazeMax: { value: L.hazeMax }, sunC: { value: lin(L.sunC) }, box: { value: new THREE.Vector4(POOL.x0, POOL.z0, POOL.x1, POOL.z1) } } });
  // statue plinth: stepped base, die, cornice
  const pl: THREE.BufferGeometry[] = [], pls: THREE.BufferGeometry[] = []; const [sx, , sz] = STATUE;
  [[1.5, 0.22, 0.11], [1.2, 0.18, 0.31], [0.92, 0.82, 0.81], [1.12, 0.14, 1.29], [0.96, 0.12, 1.42]].forEach(([w, h, y]) => { pl.push(boxAt(w, h, w, sx, y, sz)); pls.push(boxAt(w + 0.06, h + 0.05, w + 0.06, sx, y, sz)); });
  // light posts for the strands, basketball hoop, flag pole, chimney
  const posts: THREE.BufferGeometry[] = [], postSh: THREE.BufferGeometry[] = [];
  [POSTL, POSTR].forEach(([x, , z]) => { posts.push(boxAt(0.14, 3.5, 0.14, x, 1.75, z)); posts.push(boxAt(0.2, 0.08, 0.2, x, 3.52, z)); postSh.push(boxAt(0.19, 3.56, 0.19, x, 1.76, z)); });
  const chim = [boxAt(1.0, 12.4, 1.7, HX0 - 0.42, 6.2, -22.5), boxAt(1.2, 0.25, 1.9, HX0 - 0.42, 12.45, -22.5)];
  const chimSh = [boxAt(1.08, 12.48, 1.78, HX0 - 0.42, 6.2, -22.5), boxAt(1.28, 0.33, 1.98, HX0 - 0.42, 12.45, -22.5)];
  const props: Record<string, THREE.Texture> = {}; Object.entries(CARDS).forEach(([k, [w, h, s]]) => { props[k] = card(PDRAW[k.replace(/\d$/, "")], 900 + s * 7, w, h); });
  const nb = nbTex(), far = farTex(), sky = skyTex();
  return (CACHE.T = { L, whiteMat, shingleMat, mainMats, garMats, dormMats, roof, groof, dormers, gMain, gGar, gDorm, porch, porchFloorMats, slabMats, stepMat, prRoof, fence, strands,
    flagGeo, flagMat: paintMat({ map: flagTex(), rim: 0.1, soft: 0.5 }), waterGeo, waterMat, copGeo, copMat: paintMat({ map: stoneTex(), tri: 0.7, rim: 0.05, soft: 0.4 }), poolWall, tileMat: paintMat({ map: tileTex(), rim: 0 }),
    plinth: mergeGeometries(pl), plinthSh: mergeGeometries(pls), plinthMat: paintMat({ map: stoneTex(), tri: 1.4, rim: 0.25, soft: 0.4, detK: 0.2, detS: 2 }),
    posts: mergeGeometries(posts), postSh: mergeGeometries(postSh), woodMat: paintMat({ map: wood, rim: 0.15 }), ironMat: paintMat({ map: iron, rim: 0.3 }), inkTexMat: paintMat({ map: ink, rim: 0 }),
    chim: mergeGeometries(chim), chimSh: mergeGeometries(chimSh), brickMat: paintMat({ map: brickTex(), tri: 1.6, rim: 0.12, soft: 0.4, detK: 0.2, detS: 1 }),
    lawnMat: paintMat({ map: lawnTex(), detK: 0.38, detS: 2 * GR / 0.9, soft: 0.3, rim: 0 }), props, nb, far, sky,
    bulbMesh: (() => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: "#fff1c0", toneMapped: false, fog: false }), strands.bulbs.length); const o = new THREE.Object3D();
      strands.bulbs.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; return m; })(),
    wireMat: new THREE.MeshBasicMaterial({ color: "#4a3a32", fog: false }), backboard: paintMat({ map: tex(512, 340, (g) => { g.fillStyle = "#f8f6f0"; g.fillRect(0, 0, 512, 340); g.strokeStyle = "#e05a20"; g.lineWidth = 14; g.strokeRect(14, 14, 484, 312); g.strokeRect(180, 160, 152, 120); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(3, 3, 506, 334); }), rim: 0.1 }),
    rimMat: new THREE.MeshBasicMaterial({ color: "#e0541c", fog: false }) });
};

// --- pool water: procedural animated caustics, shallow/deep colour, sky fresnel, sun glint, soft edge shadow
const W_VS = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const W_FS = `uniform float t; uniform vec3 hazeC; uniform float hazeD; uniform float hazeMax; uniform vec3 sunC; uniform vec4 box; varying vec3 vW;
float caus(vec2 p, float tt){ vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 4; n++) { float k = tt * (1.0 - (3.5 / float(n + 1))); i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + k) / inten), p.y / (cos(i.y + k) / inten))); }
  c /= 4.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0); }
void main(){
  vec2 p = vW.xz;
  float ed = min(min(p.x - box.x, box.z - p.x), min(p.y - box.y, box.w - p.y));
  float deep = smoothstep(0.0, 1.8, ed);
  vec3 shallow = vec3(0.16, 0.62, 0.70), dcol = vec3(0.02, 0.26, 0.50);
  vec3 col = mix(shallow, dcol, deep);
  float c1 = caus(p * 1.9 + vec2(11.0, 3.0), t * 0.55), c2 = caus(p * 3.1 + vec2(-4.0, 7.0), t * 0.7 + 2.0);
  float c = clamp(c1 * 0.75 + c2 * 0.45, 0.0, 1.3);
  col += vec3(0.55, 0.9, 0.88) * c * 0.32;
  vec3 V = normalize(cameraPosition - vW);
  vec3 n = normalize(vec3(0.04 * sin(p.x * 5.0 + t * 1.6) + 0.03 * sin(p.y * 7.0 - t * 1.2), 1.0, 0.04 * cos(p.y * 4.5 + t * 1.3) + 0.03 * cos(p.x * 6.0 + t)));
  float fr = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);
  col = mix(col, mix(vec3(0.30, 0.48, 0.70), vec3(0.95, 0.70, 0.50), 0.35), fr * 0.5);
  vec3 sd = normalize(vec3(-0.77, 0.2, -0.6)); vec3 R = reflect(-V, n); float gl = pow(max(dot(R, sd), 0.0), 60.0);
  col += sunC * gl * 1.4;
  col *= mix(0.62, 1.0, smoothstep(0.0, 0.35, ed));            // the coping's soft shadow line along the edge
  col += vec3(0.6, 0.9, 0.9) * smoothstep(0.08, 0.0, ed) * 0.2;
  float dist = length(cameraPosition - vW); float h = (1.0 - exp(-dist * hazeD)) * hazeMax; col = mix(col, hazeC, h);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

// flag on the pole: waves travel along the fly, amplitude grows toward the free end
const Flag: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; t: number }> = ({ geo, mat, t }) => {
  const base = useMemo(() => Float32Array.from((geo.attributes.position as THREE.BufferAttribute).array as Float32Array), [geo]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], u = x / 2.4;
    p.setXYZ(i, x - 0.06 * u * u, y - 0.08 * u * u + 0.03 * Math.sin(x * 2.4 - t * 5.5) * u, 0.17 * u * Math.sin(x * 2.6 - t * 6.0 + y * 0.6) + 0.06 * u * Math.sin(x * 5.1 - t * 9.0 + y * 1.4)); }
  p.needsUpdate = true; geo.computeVertexNormals();
  return <mesh geometry={geo} material={mat} position={[FLAGP[0] + 0.06, 7.0, FLAGP[2]]} rotation={[0, 0.25, 0]} />;
};

const at = (x: number, z: number, y = 0): V3 => [x, y, z];
const UsaHome: React.FC<{ t: number }> = ({ t }) => {
  const T = build();
  T.waterMat.uniforms.t.value = t;
  const P = T.props;
  const bob = (i: number, a = 0.04) => Math.sin(t * 1.1 + i * 1.7) * a;
  const flick = (i: number) => 0.9 + 0.1 * Math.sin(t * 9 + i * 2.3) * Math.sin(t * 3.1 + i);
  const sunP: V3 = [-118, 26, -100];
  return (<group>
    {/* sky, sun, distance */}
    <mesh><sphereGeometry args={[190, 40, 24]} /><meshBasicMaterial map={T.sky} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} /></mesh>
    <Glow p={sunP} s={170} c="#ffa458" o={0.5} /><Glow p={sunP} s={60} c="#ffd890" o={0.8} /><Glow p={sunP} s={18} c="#fff6dc" o={1} />
    <Ring map={T.far} R={130} y0={-1} H={35} rep={2} />
    <Ring map={T.nb} R={NR} y0={NY0} H={NHm} rep={2} />
    {/* ground */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={T.lawnMat}><circleGeometry args={[GR, 128]} /></mesh>
    {/* house: main block, gable roof, dormers, chimney */}
    <mesh position={[(HX0 + HX1) / 2, HH / 2, (HZF + HZB) / 2]} material={T.mainMats}><boxGeometry args={[HX1 - HX0, HH, HZF - HZB]} /></mesh>
    <mesh position={[(HX0 + HX1) / 2, HH / 2, (HZF + HZB) / 2]} material={inkMat}><boxGeometry args={[HX1 - HX0 + 0.08, HH + 0.04, HZF - HZB + 0.08]} /></mesh>
    <mesh geometry={T.roof.slopes} material={T.shingleMat} /><mesh geometry={T.roof.shell} material={inkMat} /><mesh geometry={T.roof.fascia} material={T.whiteMat} />
    <mesh geometry={T.roof.t0} material={T.gMain} /><mesh geometry={T.roof.t1} material={T.gMain} />
    {T.dormers.map((d: any, i: number) => <group key={"d" + i}>
      <mesh position={[d.x, 8.5, -20.45]} material={T.dormMats}><boxGeometry args={[1.9, 1.9, 2.6]} /></mesh>
      <mesh position={[d.x, 8.5, -20.45]} material={inkMat}><boxGeometry args={[1.96, 1.94, 2.66]} /></mesh>
      <mesh geometry={d.roof.slopes} material={T.shingleMat} /><mesh geometry={d.roof.shell} material={inkMat} /><mesh geometry={d.roof.fascia} material={T.whiteMat} /><mesh geometry={d.roof.t1} material={T.gDorm} /></group>)}
    <mesh geometry={T.chim} material={T.brickMat} /><mesh geometry={T.chimSh} material={inkMat} />
    {/* garage wing + hoop */}
    <mesh position={[(GX0 + GX1) / 2, GH / 2, (GZF + GZB) / 2]} material={T.garMats}><boxGeometry args={[GX1 - GX0, GH, GZF - GZB]} /></mesh>
    <mesh position={[(GX0 + GX1) / 2, GH / 2, (GZF + GZB) / 2]} material={inkMat}><boxGeometry args={[GX1 - GX0 + 0.08, GH + 0.04, GZF - GZB + 0.08]} /></mesh>
    <mesh geometry={T.groof.slopes} material={T.shingleMat} /><mesh geometry={T.groof.shell} material={inkMat} /><mesh geometry={T.groof.fascia} material={T.whiteMat} /><mesh geometry={T.groof.t1} material={T.gGar} />
    <mesh position={[(GX0 + GX1) / 2, 3.55, GZF + 0.09]} material={T.backboard}><boxGeometry args={[1.6, 1.05, 0.05]} /></mesh>
    <mesh position={[(GX0 + GX1) / 2, 3.55, GZF + 0.09]} material={inkMat}><boxGeometry args={[1.66, 1.11, 0.09]} /></mesh>
    <mesh position={[(GX0 + GX1) / 2, 3.05, GZF + 0.42]} rotation={[Math.PI / 2, 0, 0]} material={T.rimMat}><torusGeometry args={[0.23, 0.018, 6, 28]} /></mesh>
    <Panel map={P.net} pos={[(GX0 + GX1) / 2, 2.84, GZF + 0.42]} w={0.48} h={0.44} />
    {/* porch */}
    <mesh position={[(PX0 + PX1) / 2, PFH / 2, (HZF + PZF) / 2]} material={T.porchFloorMats}><boxGeometry args={[PX1 - PX0, PFH, PZF - HZF]} /></mesh>
    <mesh position={[(PX0 + PX1) / 2, PFH / 2, (HZF + PZF) / 2]} material={inkMat}><boxGeometry args={[PX1 - PX0 + 0.06, PFH + 0.04, PZF - HZF + 0.06]} /></mesh>
    <mesh geometry={T.porch.steps} material={T.stepMat} />
    <mesh geometry={T.porch.white} material={T.whiteMat} /><mesh geometry={T.porch.shell} material={inkMat} />
    <mesh position={[(PX0 + PX1) / 2, PRH + 0.15, (HZF + PZF + 0.18) / 2]} material={T.slabMats}><boxGeometry args={[PX1 - PX0 + 0.6, 0.3, PZF + 0.18 - HZF]} /></mesh>
    <mesh position={[(PX0 + PX1) / 2, PRH + 0.15, (HZF + PZF + 0.18) / 2]} material={inkMat}><boxGeometry args={[PX1 - PX0 + 0.66, 0.36, PZF + 0.18 - HZF + 0.06]} /></mesh>
    <mesh geometry={T.prRoof} material={T.shingleMat} />
    {/* bunting on the porch railing, rocking chairs, pots, porch lamps */}
    {[-7.15, -5.25, -0.67, 1.25].map((x, i) => <Panel key={"bt" + i} map={P.bunting} pos={[x, PFH + 0.62, PZF - 0.18]} w={1.5} h={0.75} />)}
    <Panel map={P.bunting} pos={[(PX0 + PX1) / 2 - 3, PRH - 0.2, PZF + 0.2]} w={2.2} h={1.1} />
    <Card map={P.rocker} pos={[-7.0, PFH, -16.6]} h={1.15} w={0.58} /><Card map={P.rocker} pos={[1.0, PFH, -16.7]} h={1.15} w={0.58} flip />
    <Card map={P.pot} pos={[DOOR_X - 1.55, 0, PZF + 0.75]} h={0.9} w={0.9} /><Card map={P.pot} pos={[DOOR_X + 1.55, 0, PZF + 0.75]} h={0.9} w={0.9} flip />
    {[DOOR_X - 1.05, DOOR_X + 1.05].map((x, i) => <Glow key={"pl" + i} p={[x, 2.32, HZF + 0.12]} s={0.9 * flick(i)} c="#ffcf80" o={0.75} />)}
    {[GX0 + 0.75, GX1 - 0.75].map((x, i) => <Glow key={"gl" + i} p={[x, 2.15, GZF + 0.1]} s={0.8 * flick(i + 3)} c="#ffcf80" o={0.7} />)}
    {/* flag pole */}
    <mesh position={[FLAGP[0], 3.75, FLAGP[2]]} material={T.whiteMat}><cylinderGeometry args={[0.035, 0.06, 7.5, 10]} /></mesh>
    <mesh position={[FLAGP[0], 3.75, FLAGP[2]]} material={inkMat}><cylinderGeometry args={[0.055, 0.08, 7.54, 10]} /></mesh>
    <mesh position={[FLAGP[0], 7.6, FLAGP[2]]}><sphereGeometry args={[0.1, 14, 10]} /><meshBasicMaterial color="#f0c040" toneMapped={false} /></mesh>
    <Flag geo={T.flagGeo} mat={T.flagMat} t={t} />
    {/* chimney-side + house corner plants, flower beds */}
    {([[-11.0, -17.2, "crape", 5.6, 0], [-14.6, -17.8, "hedge", 1.5, 0], [6.6, -17.3, "hydrangea", 1.1, 0], [4.2, -17.3, "flowers", 0.8, 1], [-10.2, -17.2, "hydrangea", 1.1, 1], [-6.9, PZF + 0.55, "hydrangea", 1.0, 0], [-5.3, PZF + 0.5, "flowers", 0.75, 1],
      [-0.7, PZF + 0.5, "flowers", 0.75, 0], [1.2, PZF + 0.55, "hydrangea", 1.0, 1], [16.9, -10.0, "crape", 5.2, 1], [STATUE[0] - 1.0, STATUE[2] + 0.7, "flowers", 0.7, 0], [STATUE[0] + 1.0, STATUE[2] + 0.7, "flowers", 0.7, 1], [STATUE[0], STATUE[2] - 1.2, "hydrangea", 0.9, 0],
      [FLAGP[0] - 0.4, FLAGP[2] + 0.5, "flowers", 0.6, 1]] as [number, number, string, number, number][]).map(([x, z, k, h, f], i) =>
      <Card key={"pl" + i} map={P[k]} pos={at(x, z)} h={h} w={k === "crape" ? h : h * 2} flip={!!f} />)}
    {/* statue of liberty garden replica on its plinth at the far end of the pool */}
    <mesh geometry={T.plinth} material={T.plinthMat} /><mesh geometry={T.plinthSh} material={inkMat} />
    <Card map={P.statue} pos={at(STATUE[0], STATUE[2], 1.47)} h={2.8} w={1.4} />
    <Glow p={[STATUE[0] - 0.6, 1.47 + 2.8 - 0.06, STATUE[2]]} s={0.9 * flick(7)} c="#ffd060" o={0.75} />
    {/* pool: water, tile band, coping; flamingo float, loungers, umbrella */}
    <mesh geometry={T.waterGeo} material={T.waterMat} position={[0, POOL.y, 0]} />
    <mesh geometry={T.poolWall} material={T.tileMat} /><mesh geometry={T.copGeo} material={T.copMat} />
    <Card map={P.flamingo} pos={[5.4 + Math.sin(t * 0.13) * 0.6, POOL.y - 0.1 + bob(1, 0.03), -6.2 + Math.cos(t * 0.11) * 0.3]} h={1.45} w={1.45} rz={Math.sin(t * 0.9) * 0.04} />
    <Card map={P.lounger} pos={at(10.0, -4.4)} h={0.85} w={1.7} /><Card map={P.lounger} pos={at(10.0, -6.6)} h={0.85} w={1.7} />
    <Card map={P.umbrella} pos={at(10.3, -8.9)} h={2.7} w={1.35} />
    {/* BBQ with smoke, picnic table, adirondack chairs on the patio */}
    <Card map={P.bbq} pos={BBQ} h={1.55} w={1.55} />
    {Array.from({ length: 7 }, (_, i) => { const u = ((t * 0.18 + i / 7) % 1); return <Puff key={"sm" + i} p={[BBQ[0] - 0.05 + u * 0.9 + Math.sin(t * 0.7 + i) * 0.1, 1.15 + u * 3.2, BBQ[2] - u * 0.3]} s={0.5 + u * 1.6} c="#e8e0d8" o={0.32 * (1 - u)} />; })}
    <Card map={P.picnic} pos={PICNIC} h={1.25} w={2.5} />
    <Card map={P.adirondack} pos={at(-10.3, -12.2)} h={1.0} w={1.0} /><Card map={P.adirondack} pos={at(-8.6, -12.9)} h={1.0} w={1.0} flip />
    {/* string-light posts + strands + bulbs + paper lanterns */}
    <mesh geometry={T.posts} material={T.woodMat} /><mesh geometry={T.postSh} material={inkMat} />
    <mesh geometry={T.strands.wire} material={T.wireMat} />
    <primitive object={T.bulbMesh} />
    {T.strands.bulbs.map((p: V3, i: number) => <Glow key={"b" + i} p={p} s={0.55 * flick(i)} c="#ffc870" o={0.55} />)}
    {([[-5.6, 3.05, -8.2, 0], [-2.0, 2.9, -8.6, 1], [3.6, 2.8, -8.3, 2], [6.6, 2.85, -5.4, 0], [-6.0, 3.0, -2.4, 1], [3.6, 2.75, -2.25, 2]] as number[][]).map(([x, y, z, k], i) =>
      <React.Fragment key={"pp" + i}><Card map={P[["paper", "paper2", "paper3"][k]]} pos={[x, y - 0.42 + bob(i, 0.02), z]} h={0.42} w={0.42} rz={Math.sin(t * 1.3 + i) * 0.06} /><Glow p={[x, y - 0.22, z]} s={1.0 * flick(i + 9)} c="#ffd890" o={0.5} /></React.Fragment>)}
    {/* balloons */}
    {([[-8.2, PFH, PZF - 0.05, 0, 2.3], [2.2, PFH, PZF - 0.05, 1, 2.3], [-7.2, 0, -8.7, 1, 2.2], [POSTL[0] + 0.2, 0.6, POSTL[2], 0, 2.5], [POSTR[0] - 0.2, 0.6, POSTR[2], 1, 2.5], [17.4, 0, -6.2, 0, 2.0]] as number[][]).map(([x, y, z, k, h], i) =>
      <Card key={"bl" + i} map={k ? P.balloons2 : P.balloons} pos={[x + bob(i, 0.05), y + bob(i + 2, 0.03), z]} h={h} w={h / 2} rz={Math.sin(t * 0.8 + i) * 0.035} flip={i % 2 === 1} />)}
    {/* garden lanterns along the stepping-stone path */}
    {PATH.slice(1, -1).map(([x, z], i) => { const s = i % 2 ? 1 : -1, lx = x + s * 0.75, lz = z; return <React.Fragment key={"gln" + i}><Card map={P.lantern} pos={at(lx, lz)} h={0.85} w={0.21} />
      <Glow p={[lx, 0.62, lz]} s={0.7 * flick(i + 20)} c="#ffd080" o={0.75} /><Glow p={[lx, 0.4, lz]} s={1.8} c="#ffb050" o={0.12} /></React.Fragment>; })}
    {/* mailbox by the side path */}
    <Card map={P.mailbox} pos={at(18.2, -8.6)} h={1.35} w={0.68} />
    {/* fence */}
    <mesh geometry={T.fence.pk} material={T.whiteMat} /><mesh geometry={T.fence.sh} material={inkMat} />
    {/* big oaks */}
    {OAKS.map(([x, z, h, v, f], i) => { const d = Math.hypot(x, z); return <Card key={"o" + i} map={v ? P.oakB : P.oakA} pos={at(x, z, -0.05)} h={h} w={h} flip={!!f} tint={mixc("#ffffff", "#e8d4c4", sstep(16, 30, d))} />; })}
    {/* along the fence: hedges, hydrangeas, tufts; behind the camera: shed, arbor gate, more beds */}
    {([[-21.8, -12, "hedge"], [-21.8, -6, "hydrangea"], [-21.8, 1, "hedge"], [-21.8, 9, "hydrangea"], [21.8, -13.5, "hedge"], [21.8, 3, "hydrangea"], [21.8, 11, "hedge"], [-8, 17.9, "hedge"], [6, 17.9, "hydrangea"], [12, 17.9, "hedge"], [-4.6, 17.9, "flowers"], [3.6, 17.9, "flowers"]] as [number, number, string][]).map(([x, z, k], i) =>
      <Card key={"fb" + i} map={P[k]} pos={at(x, z)} h={k === "flowers" ? 0.8 : k === "hedge" ? 1.4 : 1.1} w={k === "flowers" ? 1.6 : k === "hedge" ? 2.8 : 2.2} flip={i % 2 === 1} />)}
    {Array.from({ length: 18 }, (_, i) => { const side = i % 3, x = side === 0 ? -FX + 0.5 : side === 1 ? FX - 0.5 : -18 + i * 2.2, z = side === 2 ? FZF - 0.5 : -20 + i * 2.1; return <Card key={"tf" + i} map={P.tufts} pos={at(x, z)} h={0.42} w={1.7} flip={i % 2 === 0} />; })}
    <Card map={P.shed} pos={at(-14.5, 15.5)} h={4.4} w={4.4} />
    <Card map={P.arbor} pos={at(0, FZF)} h={3.0} w={3.0} />
    {/* light: shafts through the left oaks, warm haze, pollen */}
    {([[-11.5, 6.5, -9.5, 0.55, 3.0], [-8.5, 6.0, -13, 0.5, 2.2], [-12.5, 6.2, -2.0, 0.6, 2.6], [-5.5, 6.6, -15.5, 0.52, 1.8], [-14, 6.5, -16, 0.55, 2.4], [-2.0, 6.8, -15.8, 0.5, 1.1], [-9.5, 6.0, -6.5, 0.56, 1.8]] as number[][]).map(([x, y, z, tl, w], i) =>
      <Shaft key={"sh" + i} p={[x, y, z]} w={w} h={15} tilt={tl} c="#ffc878" o={0.2 + 0.05 * Math.sin(t * 0.5 + i * 1.7)} />)}
    <FogBand R={24} y={0} h={2.6} c="#ffc890" o={0.13} t={t} sp={0.003} />
    <FogBand R={40} y={0} h={7} c="#ffb880" o={0.08} t={t} sp={-0.002} />
    {[[-14, 3, -10], [-18, 4, 0], [16, 3, -12], [-8, 5, -20], [14, 4, 6], [-6, 3, 14]].map(([x, y, z], i) => <Puff key={"hz" + i} p={[x + Math.sin(t * 0.08 + i) * 0.5, y, z]} s={9 + (i % 3) * 3} c="#ffd6a8" o={0.09} />)}
    <Motes t={t} n={120} box={[[-16, 0.4, -16], [-4, 7, -4]]} c="#ffcf70" size={0.024} seed={41} />
    <Motes t={t} n={60} box={[[-8, 0.3, -14], [10, 4.5, -2]]} c="#ffd890" size={0.014} seed={43} />
    <Motes t={t} n={24} box={[[-10, 0.3, 5], [10, 4, 16]]} c="#ffd890" size={0.016} seed={47} />
  </group>);
};

export const WorldF: React.FC<{ theme: string; t: number }> = ({ theme, t }) => <UsaHome t={t} />;
