// EARTHBALL 3D: our countryball sprites (acting from the Python engine) inside a real three.js world:
// painted CC0 panorama as the environment, a shadow-catching floor, scene lights, depth of field, moving camera.
import React, { useMemo, useState, useEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender, Easing, getInputProps } from "remotion";
const LITE = !!(getInputProps() as any).lite;
const MOOD: string = (getInputProps() as any).mood ?? "sunset";
const PAINTED: boolean = (getInputProps() as any).painted ?? false;
const moodOf = (s: string) => s === "pano_city_night" || s === "pano_cave" || s === "pano_ship" || s === "pano_treasure" ? "night" : s === "pano_island" || s === "pano_canyon" || s === "pano_usa_home" ? "sunset" : V3 && s === "pano_snow" ? "sunset" : s === "pano_city_day" || s === "pano_jungle" ? "sunset" : "day";
const V3 = !!(TL as any).v3;
const BG: string = (getInputProps() as any).bg ?? "illus";     // owner 2026-12-02: hand-illustrated 2D multiplane background, from zero     // owner 2026-12-02: background painted in 2D   // owner choice 2026-12-02: variant 2 (golden hour)   // cloud preview without GPU: no DOF post, fewer shadow casters
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, DepthOfField, Bloom, Vignette } from "@react-three/postprocessing";
import TL from "./timeline.json";
import { StageSet, CitySet } from "./sets";
import { CitySunset } from "./city2";
import { Paint } from "./paint";
import { IllusCity } from "./illus";
import { World2D, THEME_OF } from "./worlds2d";
import { WorldC, THEME_C } from "./worldsC";
import { WorldD, THEME_D } from "./worldsD";
import { WorldE, THEME_E } from "./worldsE";
import { WorldF, THEME_F } from "./worldsF";
import { cineAt, cineInfo, WORLD_W as CW, lx as clx, LANDSCAPE, SIZE_K, sepX } from "./cine";
const CAMMODE: string = (getInputProps() as any).cam ?? "cine";

const FPS = 30;
export const TOTAL = TL.frames.length;
type V3 = [number, number, number];
const WORLD_W = CW;                       // layout width == 4 m -> a 0.24-size ball is ~1 m (fits seats, doors)
const lx = clx;
const PANO_YAW: Record<string, number> = { pano_stage: 0, pano_city_day: -62, pano_city_night: 40, pano_desert: -100, pano_snow: 135, pano_meadow: 62, pano_beach: 0 };
const LIGHT: Record<string, { key: string; ki: number; dir: V3; hemi: [string, string, number] }> = {
  pano_stage: { key: "#ffd9a8", ki: 2.4, dir: [1.5, 5, 2.5], hemi: ["#ffe6c8", "#5a3020", 0.9] },
  pano_city_day: { key: "#fff1dc", ki: 2.8, dir: [-3, 6, 3], hemi: ["#cfe3ff", "#6a5a48", 1.0] },
};

// ---------------------------------------------------------------- automatic camera director
// Every line gets a different angle (front, side L/R, low hero, high top, over-the-shoulder, orbit, crash zoom 1x->5x,
// telephoto 15x punch, dolly-out reveal). Inside a shot the camera keeps moving (dolly/orbit/zoom). Hard cuts between shots.
type Shot = { t0: number; t1: number; kind: string; who: string | null };
// fov here is VERTICAL (three.js) for a 9:16 frame: 60 deg vertical ~= 36 deg horizontal. Big moves inside every shot.
const ANG: Record<string, { az: [number, number]; h: [number, number]; d: [number, number]; fov: [number, number]; ly: number; ease?: string }> = {
  wide_orbit:  { az: [-40, 30], h: [2.4, 1.9], d: [6.5, 5.4], fov: [72, 68], ly: 0.6 },
  front_push:  { az: [10, -6], h: [1.1, 0.9], d: [3.6, 2.5], fov: [62, 56], ly: 0.55 },
  side_left:   { az: [-75, -45], h: [0.7, 0.9], d: [3.0, 2.3], fov: [60, 56], ly: 0.5 },
  side_right:  { az: [70, 40], h: [0.9, 0.8], d: [3.0, 2.4], fov: [60, 56], ly: 0.5 },
  low_hero:    { az: [25, 5], h: [0.12, 0.2], d: [2.8, 2.1], fov: [64, 58], ly: 0.75 },
  high_top:    { az: [-30, -10], h: [4.0, 3.2], d: [3.4, 2.8], fov: [62, 56], ly: 0.35 },
  crash_5x:    { az: [0, 0], h: [1.0, 1.0], d: [4.2, 4.2], fov: [64, 13], ly: 0.55, ease: "crash" },
  tele_15x:    { az: [8, 6], h: [0.9, 0.9], d: [16, 16], fov: [64, 4.4], ly: 0.6, ease: "crash" },
  dolly_out:   { az: [-10, -35], h: [0.8, 1.8], d: [1.8, 6.0], fov: [56, 68], ly: 0.5 },
  ots:         { az: [0, 0], h: [1.0, 1.0], d: [3.0, 2.6], fov: [58, 54], ly: 0.55 },
};
const ORDER = ["front_push", "side_left", "ots", "low_hero", "side_right", "high_top", "crash_5x", "dolly_out", "tele_15x"];
const posOf = (who: string | null, t: number): V3 | null => {
  if (!who) return null;
  const f = TL.frames[Math.max(0, Math.min(TL.frames.length - 1, Math.round(t * FPS)))];
  const c = (f.chars as any)[who]; if (!c) return null;
  return [lx(c.x), 0, c.y < 0.55 ? 0 : Math.max(-1.5, Math.min(1.5, (c.y - 0.62) * -4.0))];
};
const SHOTS: Shot[] = (() => {
  const out: Shot[] = []; let cur = 0, i = 0, lastScene = TL.frames[0].scene;
  const caps = [...TL.captions].sort((p: any, q: any) => p.t0 - q.t0);
  const sceneAt = (t: number) => TL.frames[Math.max(0, Math.min(TL.frames.length - 1, Math.round(t * FPS)))].scene;
  for (const c of caps as any[]) {
    const s0 = Math.max(cur, c.t0 - 0.15);
    if (s0 > cur + 0.05) out.push({ t0: cur, t1: s0, kind: "wide_orbit", who: c.who });
    const loud = c.words.some((w: any) => w[0].length > 2 && w[0].replace(/[^A-Za-z]/g, "") === w[0].replace(/[^A-Za-z]/g, "").toUpperCase()) || /!/.test(c.words.map((w: any) => w[0]).join(" "));
    let kind = ORDER[i % ORDER.length]; i++;
    if (loud && kind !== "tele_15x") kind = i % 2 ? "crash_5x" : "low_hero";
    out.push({ t0: s0, t1: c.t1 + 0.1, kind, who: c.who }); cur = c.t1 + 0.1;
  }
  if (cur < TL.duration) out.push({ t0: cur, t1: TL.duration + 1, kind: "dolly_out", who: null });
  // a new scene always opens on a wide establishing orbit
  for (let k = 1; k < TL.frames.length; k++) { const sc = TL.frames[k].scene; if (sc !== lastScene) { const t = k / FPS;
    const sh = out.find((s) => s.t0 <= t && t < s.t1);
    if (sh && sh.kind !== "wide_orbit") {           // split: [..cut] old shot, [cut..+0.7] establishing wide, [+0.7..] old shot again
      const e = sh.t1; sh.t1 = t; out.push({ t0: t, t1: Math.min(e, t + 0.7), kind: "wide_orbit", who: sh.who });
      if (e > t + 0.7) out.push({ t0: t + 0.7, t1: e, kind: sh.kind, who: sh.who });
    }
    lastScene = sc; } }
  return out.sort((p, q) => p.t0 - q.t0);
})();
const camAt = (t: number): [V3, V3, number] => {
  if (CAMMODE === "cine") return cineAt(t);
  const sh = SHOTS.find((s) => s.t0 <= t && t < s.t1) ?? { t0: t, t1: t + 1, kind: "wide_orbit", who: null };
  const A = ANG[sh.kind];
  const span = Math.max(0.3, sh.t1 - sh.t0), u = Math.min(1, Math.max(0, (t - sh.t0) / span));
  const dt = t - sh.t0;
  const k = A.ease === "crash" ? (dt < 0.35 ? Easing.out(Easing.exp)(dt / 0.35) : dt < 1.0 ? 1 : 1 - 0.62 * Easing.inOut(Easing.sin)(Math.min(1, (dt - 1.0) / Math.max(0.5, span - 1.0))))
                               : Easing.inOut(Easing.sin)(u);
  const L = (r: [number, number]) => r[0] + (r[1] - r[0]) * k;
  const tgt = posOf(sh.who, sh.t0 + 0.05) ?? [0, 0, 0];
  let az = L(A.az);
  if (sh.kind === "ots") {    // behind the nearest other character, looking at the speaker
    const f = TL.frames[Math.max(0, Math.min(TL.frames.length - 1, Math.round(sh.t0 * FPS)))];
    const other = Object.keys(f.chars).find((n) => n !== sh.who);
    const op = other ? posOf(other, sh.t0) : null;
    if (op) az = THREE.MathUtils.radToDeg(Math.atan2(op[0] - tgt[0], (op[2] - tgt[2]) + 1.2)) ;
  }
  const d = L(A.d), h = L(A.h), a = THREE.MathUtils.degToRad(az);
  const p: V3 = [tgt[0] + Math.sin(a) * d, h, tgt[2] + Math.cos(a) * d];
  return [p, [tgt[0], A.ly, tgt[2]], L(A.fov)];
};
const CamRig: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  const [p, l, fov] = camAt(t);
  let hh = 0.012 * (52 / fov);   // handheld float, smaller in telephoto
  for (const sk of ((TL as any).shakes || [])) if (sk[0] <= t && t < sk[1]) hh += (sk[2] > 1 ? sk[2] / 400 : sk[2] * 12) * (1 - (t - sk[0]) / (sk[1] - sk[0])) * Math.sin(frame * 2.3);
  c.position.set(p[0] + Math.sin(frame / 19) * hh, p[1] + Math.sin(frame / 13 + 1) * hh * 0.7, p[2]);
  c.lookAt(l[0] + Math.sin(frame / 29) * hh * 0.3, l[1], l[2]); c.fov = fov; c.near = 0.05; c.far = 400; c.updateProjectionMatrix();
  return null;
};

// ---------------------------------------------------------------- textures (frame-exact loading)
const loader = new THREE.TextureLoader();
const cache = new Map<string, THREE.Texture>();
const useTex = (url: string | null) => {
  const [tex, setTex] = useState<THREE.Texture | null>(url ? cache.get(url) ?? null : null);
  useEffect(() => {
    if (!url) { setTex(null); return; }
    if (cache.has(url)) { setTex(cache.get(url)!); return; }
    const h = delayRender("tex " + url);
    loader.load(url, (tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; cache.set(url, tx); setTex(tx); continueRender(h); },
      undefined, () => continueRender(h));
  }, [url]);
  return tex;
};

const Panorama: React.FC<{ name: string }> = ({ name }) => {
  const tex = useTex(staticFile(`panos/${name}.jpg`));
  const { scene } = useThree();
  if (tex) { tex.mapping = THREE.EquirectangularReflectionMapping; scene.background = tex; scene.backgroundRotation.set(0, THREE.MathUtils.degToRad(-(PANO_YAW[name] ?? 0)), 0); scene.backgroundIntensity = 1.0; }
  return null;
};

// ---------------------------------------------------------------- a countryball: lit, shadow-casting billboard standing on the floor
const Ball: React.FC<{ name: string; frame: number; c: any; cam: V3 }> = ({ name, frame, c, cam }) => {
  const tex = useTex(staticFile(`chars/${name}/${frame}.png`));
  const D = c.size * SIZE_K;
  const w = D * c.w, h = D * c.h;
  const x = lx(c.x) + sepX(frame, name), z = c.y < 0.55 ? 0 : Math.max(-1.5, Math.min(1.5, (c.y - 0.62) * -4.0));
  const air = c.y < 0.55 ? (0.62 - c.y) * 3.0 : 0;          // entering from the sky
  const y = c.hop * D + air + h / 2;
  const yaw = Math.atan2(cam[0] - x, cam[2] - z);
  const depthMat = useMemo(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 }), []);
  if (tex) depthMat.map = tex;
  if (!tex) return null;
  return (<group position={[x, 0, z]}>
    <mesh position={[0, y, 0]} rotation={[0, yaw, 0]} castShadow customDepthMaterial={depthMat}>
      <planeGeometry args={[w, h]} />
      <meshLambertMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.55} transparent alphaTest={0.5} side={THREE.DoubleSide} />
    </mesh>
    {/* contact occlusion right under the body (soft, darker when grounded) */}
    <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[D * 0.3, 40]} />
      <meshBasicMaterial color="#000" transparent opacity={0.28 * Math.max(0, 1 - c.hop * 4 - air)} depthWrite={false} />
    </mesh>
  </group>);
};

const PropCard: React.FC<{ p: any; cam: V3 }> = ({ p, cam }) => {
  const tex = useTex(staticFile(`props/${p.img}`));
  if (!tex || p.size <= 0.005) return null;
  const D = p.size * SIZE_K * 1.25, w = D * p.w, h = D * p.h;
  const x = lx(p.x), z = p.y < 0.6 ? -2.2 : Math.max(-1.5, Math.min(1.5, (p.y - 0.62) * -4.0));
  const yaw = Math.atan2(cam[0] - x, cam[2] - z);
  return (<group position={[x, 0, z]} rotation={[0, yaw, 0]}>
    <mesh position={[0, h / 2, 0]} rotation={[0, 0, THREE.MathUtils.degToRad(p.rot || 0)]} castShadow>
      <planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} transparent alphaTest={0.4} side={THREE.DoubleSide} toneMapped={false} /></mesh></group>);
};
const GRADE: Record<string, { c: string; blend: string; o: number }> = { danger: { c: "#ff2a2a", blend: "multiply", o: 0.45 }, gold: { c: "#ffc45a", blend: "soft-light", o: 0.55 },
  memory: { c: "#d8b48a", blend: "color", o: 0.45 }, ruin: { c: "#8a8a8a", blend: "saturation", o: 0.7 }, night: { c: "#2a3a8a", blend: "multiply", o: 0.4 } };
const Grades: React.FC<{ t: number }> = ({ t }) => (<>{((TL as any).grades || []).map((g: any, i: number) => {
  if (!(g.t0 <= t && t < g.t1)) return null; const fd = Math.max(0.05, g.fade || 0.2); const a = Math.min(1, (t - g.t0) / fd, (g.t1 - t) / fd); const G = GRADE[g.kind]; if (!G) return null;
  return (<React.Fragment key={i}><AbsoluteFill style={{ backgroundColor: G.c, mixBlendMode: G.blend as any, opacity: G.o * a }} />
    {g.kind === "memory" ? <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(255,255,255,0) 55%, rgba(255,255,255,0.85) 100%)", opacity: a }} /> : null}</React.Fragment>); })}</>);

const Lights: React.FC<{ stage: boolean; shadows: boolean; mood?: string }> = ({ stage, shadows, mood = MOOD }) => { const MOOD_ = mood; return (<>
  <hemisphereLight args={stage ? ["#ffd8f0", "#3a1a44", 1.15] : MOOD_ === "night" ? ["#5a6cff", "#1a1236", 0.75] : MOOD_ === "sunset" ? ["#ffe2c8", "#6a5a8a", 1.25] : ["#d6ecff", "#9a8f80", 1.35]} />
  <directionalLight position={stage ? [2.5, 7, 4] : MOOD_ === "sunset" ? [-3, 9, -4] : [-9, 7, 4]} intensity={stage ? 2.2 : MOOD_ === "night" ? 0.6 : 2.5}
    color={stage ? "#fff0dc" : MOOD_ === "sunset" ? "#ffc890" : MOOD_ === "night" ? "#8fa0ff" : "#fff1dc"} castShadow={shadows}
    shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-radius={5} shadow-bias={-0.0006}
    shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
  {stage ? (<><spotLight position={[-2.5, 6, 2]} angle={0.45} penumbra={0.7} intensity={45} decay={1.2} color="#ff9ccf" />
    <spotLight position={[2.5, 6, 2]} angle={0.45} penumbra={0.7} intensity={45} decay={1.2} color="#9ceeff" /></>) : null}
</>); };

// background layer: the whole set, painted look (2D paint pass), soft DOF
const WorldBG: React.FC<{ fr: any; t: number; frame: number }> = ({ fr, t, frame }) => {
  const stage = fr.scene === "pano_stage";
  const names = Object.keys(fr.chars);
  const focus: V3 = cineInfo(t).l;
  return (<>
    <CamRig t={t} frame={frame} />
    {V3 && THEME_F[fr.scene] ? <WorldF theme={THEME_F[fr.scene]} t={t} /> : V3 && THEME_E[fr.scene] ? <WorldE theme={THEME_E[fr.scene]} t={t} /> : V3 && THEME_D[fr.scene] ? <WorldD theme={THEME_D[fr.scene]} t={t} /> : V3 && THEME_C[fr.scene] ? <WorldC theme={THEME_C[fr.scene]} t={t} /> : BG === "illus" ? <World2D theme={THEME_OF[fr.scene] ?? "city_day"} t={t} /> : stage ? <StageSet t={t} /> : MOOD === "sunset" ? <CitySunset t={t} /> : <CitySet t={t} mood={MOOD} />}
    <Lights stage={stage} shadows={!LITE} mood={moodOf(fr.scene)} />
    <EffectComposer multisampling={0}>
      {LITE ? <></> : <DepthOfField target={focus} focalLength={0.02} bokehScale={2.0} height={640} />}
      {PAINTED ? <Paint radius={LITE ? 6 : 6} grain={0} /> : <></>}
      {V3 ? <Bloom intensity={0.85} luminanceThreshold={0.7} luminanceSmoothing={0.3} mipmapBlur /> : <></>}
      <Vignette eskil={false} offset={0.32} darkness={0.38} />
    </EffectComposer>
  </>);
};
// character layer: crisp countryballs + their shadows on an invisible shadow-catcher floor
const WorldFG: React.FC<{ fr: any; t: number; frame: number }> = ({ fr, t, frame }) => {
  const stage = fr.scene === "pano_stage";
  const [p] = camAt(t);
  const names = Object.keys(fr.chars);
  return (<>
    <CamRig t={t} frame={frame} />
    <Lights stage={stage} shadows mood={moodOf(fr.scene)} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow><planeGeometry args={[60, 60]} /><shadowMaterial opacity={0.32} /></mesh>
    {names.map((n) => <Ball key={n} name={n} frame={frame} c={fr.chars[n]} cam={p} />)}
    {((fr as any).props || []).map((q: any) => <PropCard key={q.id} p={q} cam={p} />)}
  </>);
};

// ---------------------------------------------------------------- comic captions (reference-study style)
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const cap = TL.captions.find((c: any) => t >= c.t0 && t < c.t1 + 0.15);
  if (!cap) return null;
  const shown = cap.words.filter((w: any) => w[1] <= t + 0.02).map((w: any) => (w[0] as string).toUpperCase());
  if (!shown.length) return null;
  return (<AbsoluteFill style={{ padding: "70px 64px", alignItems: "flex-start" }}>
    <div style={{ fontFamily: "Bangers", fontSize: LANDSCAPE ? 84 : 112, lineHeight: 0.98, color: "#fff", maxWidth: LANDSCAPE ? 1150 : 860, transform: "rotate(-6deg)", transformOrigin: "left top",
      WebkitTextStroke: "14px #000", paintOrder: "stroke fill", textShadow: "7px 7px 0 #000, 5px 5px 0 #000, 3px 3px 0 #000" }}>{shown.join(" ")}</div>
  </AbsoluteFill>);
};
const BigText: React.FC<{ t: number }> = ({ t }) => {
  const x = TL.texts.find((c: any) => t >= c.t0 && t < c.t1);
  if (!x) return null;
  const k = Math.min(1, (t - x.t0) / 0.15);
  return (<AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "flex-end", paddingTop: LANDSCAPE ? 230 : 560, paddingRight: 70 }}>
    <div style={{ fontFamily: "Bangers", fontSize: LANDSCAPE ? 130 : 170, color: "#ffe94f", transform: `scale(${0.6 + 0.4 * k}) rotate(6deg)`,
      WebkitTextStroke: "16px #000", paintOrder: "stroke fill", textShadow: "9px 9px 0 #000" }}>{x.text}</div>
  </AbsoluteFill>);
};

// v3 atmosphere (owner 2026-12-07: aura / effect / filter): painted light leaks, coloured shadow grade, vignette and fine grain,
// per place and animated, so every scene has its own mood. Flag colours stay true: the grade is soft and mostly at the frame edges.
const ATM: Record<string, { leak: string; leakAt: [number, number]; shadow: string; vig: string; tint?: string }> = {
  pano_jungle: { leak: "rgba(255,160,80,0.30)", leakAt: [8, 12], shadow: "rgba(10,60,60,0.38)", vig: "rgba(8,18,14,0.75)", tint: "rgba(255,190,120,0.06)" },
  pano_snow: { leak: "rgba(255,170,190,0.26)", leakAt: [85, 30], shadow: "rgba(30,40,120,0.32)", vig: "rgba(6,10,36,0.7)", tint: "rgba(140,170,255,0.05)" },
  pano_ship: { leak: "rgba(255,150,80,0.24)", leakAt: [20, 18], shadow: "rgba(10,30,60,0.42)", vig: "rgba(4,8,20,0.8)", tint: "rgba(120,160,255,0.05)" },
  pano_island: { leak: "rgba(255,170,90,0.34)", leakAt: [78, 30], shadow: "rgba(20,60,90,0.30)", vig: "rgba(30,14,8,0.6)", tint: "rgba(255,190,120,0.06)" },
  pano_usa_home: { leak: "rgba(255,180,100,0.30)", leakAt: [14, 10], shadow: "rgba(40,40,90,0.28)", vig: "rgba(30,14,10,0.62)", tint: "rgba(255,190,130,0.05)" },
  pano_canyon: { leak: "rgba(255,170,90,0.28)", leakAt: [12, 8], shadow: "rgba(20,40,80,0.35)", vig: "rgba(20,10,20,0.7)" },
  pano_treasure: { leak: "rgba(255,200,110,0.30)", leakAt: [30, 4], shadow: "rgba(6,40,44,0.45)", vig: "rgba(4,10,10,0.82)" },
  pano_cave: { leak: "rgba(90,200,255,0.30)", leakAt: [70, 6], shadow: "rgba(40,10,80,0.42)", vig: "rgba(4,2,14,0.85)", tint: "rgba(255,150,80,0.05)" },
};
const Atmos3: React.FC<{ scene: string; t: number }> = ({ scene, t }) => {
  const A = ATM[scene] ?? { leak: "rgba(255,220,170,0.25)", leakAt: [15, 10] as [number, number], shadow: "rgba(20,20,60,0.25)", vig: "rgba(0,0,0,0.6)" };
  const lx = A.leakAt[0] + Math.sin(t * 0.35) * 6, ly = A.leakAt[1] + Math.cos(t * 0.27) * 4;
  return (<>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${lx}% ${ly}%, ${A.leak} 0%, rgba(0,0,0,0) 55%)`, mixBlendMode: "screen" }} />
    <AbsoluteFill style={{ background: `linear-gradient(to top, ${A.shadow} 0%, rgba(0,0,0,0) 38%)`, mixBlendMode: "multiply" }} />
    {A.tint ? <AbsoluteFill style={{ backgroundColor: A.tint, mixBlendMode: "soft-light" }} /> : null}
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, ${A.vig} 100%)` }} />
    <AbsoluteFill style={{ opacity: 0.07, mixBlendMode: "overlay", backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${Math.floor(t * 30) % 17}'/></filter><rect width='256' height='256' filter='url(%23n)'/></svg>")` }} />
  </>);
};

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;
  const fr0 = TL.frames[Math.min(frame, TL.frames.length - 1)];
  const FS = (getInputProps() as any).scene; const fr = FS ? { ...fr0, scene: FS } : fr0;
  let cutK = 0;     // editing: 2-frame white flash + short blur at every scene change
  for (let k = Math.max(1, frame - 4); k <= frame; k++) if (TL.frames[k] && TL.frames[k - 1] && TL.frames[k].scene !== TL.frames[k - 1].scene) cutK = 1 - (frame - k) / 5;
  return (<AbsoluteFill style={{ backgroundColor: "black" }}>
    <style>{`@font-face { font-family: Bangers; src: url(${staticFile("Bangers-Regular.woff")}) format("woff"); }`}</style>
    <AbsoluteFill style={{ filter: BG === "illus" ? "none" : MOOD === "sunset" ? "saturate(1.12) contrast(1.12) brightness(1.03)" : "saturate(1.32) contrast(1.1) brightness(1.04)" }}>
    <ThreeCanvas width={width} height={height} gl={{ toneMapping: THREE.NoToneMapping, antialias: false, preserveDrawingBuffer: true }}>
      <WorldBG fr={fr} t={t} frame={frame} />
    </ThreeCanvas>
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ toneMapping: THREE.NoToneMapping, antialias: true, alpha: true, preserveDrawingBuffer: true }} style={{ background: "transparent" }}>
        <WorldFG fr={fr} t={t} frame={frame} />
      </ThreeCanvas>
    </AbsoluteFill>
    </AbsoluteFill>
    {(fr as any).fx ? <Img src={staticFile(`fx/${frame}.png`)} style={{ position: "absolute", width: "100%", height: "100%" }} /> : null}
    {V3 ? <Atmos3 scene={fr.scene} t={t} /> : null}
    <Grades t={t} />
    {V3 && ((TL as any).flashes || []).some((f: any) => f[0] <= t && t < f[1] + 0.1) ? <AbsoluteFill style={{ backgroundColor: "#fff8e8", opacity: 0.75 }} /> : null}
    {cutK > 0 ? <AbsoluteFill style={{ backgroundColor: "#fff", opacity: cutK > 0.6 ? 0.85 : cutK * 0.6 }} /> : null}
    {(getInputProps() as any).debug ? <div style={{ position: "absolute", left: 20, bottom: 20, fontSize: 40, color: "#0f0", background: "#000" }}>{(() => { const sh = cineInfo(t); const [p, l, f] = camAt(t); return `${sh.kind} ${sh.who} p=${p.map((v) => v.toFixed(2))} l=${l.map((v) => v.toFixed(2))} fov=${f.toFixed(0)}`; })()}</div> : null}
    <BigText t={t} />
    <Captions t={t} />
    <Audio src={staticFile("mix.wav")} />
  </AbsoluteFill>);
};
