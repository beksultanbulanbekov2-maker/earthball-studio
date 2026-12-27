// EARTHBALL engine v4 composition. All story logic (positions, emotions, lip-sync, camera) is precomputed by
// Python (tools/eb4.py) into public/v4/timeline.json; this file only draws a frame.
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette, DepthOfField, N8AO } from "@react-three/postprocessing";
import { Harbor } from "./Harbor";
import { InkEffect } from "./Ink";
import { FACE_STYLE } from "./face";
const INK_FX = new InkEffect({ thick: 1.6, strength: 0.92 });
import { Ball, BallState } from "./Ball";
import { AirportHall } from "./Airport";
import { Security, Walkway, FoodCourt, Baggage, Gate, Cabin, Runway } from "./Sets2";
import { Prop } from "./Props";
import { Beach } from "./Beach";
import { Moon, Throne } from "./Moon";
import { EVFX } from "./Evil";
import { Island } from "./Island";
import { Rome2, Venice, Pizzeria, Pisa, Tuscany } from "./Italy";

const IP = getInputProps() as any;
const LITE = !!IP.lite;
const DBG: string = IP.dbg ?? "";

export type TL = {
  fps: number; w: number; h: number; n: number;
  chars: Record<string, { flag: string; kind?: string }>;
  emos: string[]; vis: string[];
  scenes: { f0: number; f1: number; world: string; opts?: any }[];
  cam: number[][];                                   // per frame: px py pz tx ty tz fov focus
  st: Record<string, (number[] | null)[]>;           // per frame: x y z turn tilt sq r emo blink vis lx ly zombie
  caps: { f0: number; f1: number; who: string; words: [string, number, number][] }[];
  shakes?: [number, number, number][]; flashes?: [number, number][];
  props?: { id: string; kind: string; text?: string; tr: (number[] | null)[] }[];   // tr per frame: x y z size
  black?: [number, number][]; cards?: [number, number, string][];
  hud?: [number, number, number, number][];          // EP53: [frame, tickets (-1 hides), clock seconds, rate]
};

function useTimeline(): TL | null {
  const [tl, setTl] = useState<TL | null>(null);
  const [h] = useState(() => delayRender("timeline"));
  useEffect(() => {
    fetch(staticFile("v4/timeline.json")).then((r) => r.json()).then((j) => { setTl(j); continueRender(h); });
  }, [h]);
  return tl;
}

function useFlags(tl: TL | null): Record<string, HTMLCanvasElement> | null {
  const [flags, setFlags] = useState<Record<string, HTMLCanvasElement> | null>(null);
  const [h] = useState(() => delayRender("flags"));
  useEffect(() => {
    if (!tl) return;
    const keys = Array.from(new Set(Object.values(tl.chars).map((c) => c.flag)));
    Promise.all(keys.map((k) => new Promise<[string, HTMLCanvasElement]>((res) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d")!;
        const s = Math.max(1024 / img.width, 1024 / img.height);       // cover-fit, centred (like the 2D engine)
        if (k.endsWith("_mirror")) g.filter = "grayscale(0.9) brightness(1.2) contrast(0.85)";   // EP52 mirror world: pale grey...
        g.drawImage(img, (1024 - img.width * s) / 2, (1024 - img.height * s) / 2, img.width * s, img.height * s);
        if (k.endsWith("_mirror")) { g.filter = "none"; g.globalCompositeOperation = "multiply"; g.fillStyle = "#a9dcb4"; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = "source-over"; }   // ...with a green cast
        res([k, c]);
      };
      img.onerror = () => { const c = document.createElement("canvas"); c.width = c.height = 8; res([k, c]); };
      img.src = staticFile(`flags/${k.replace(/_mirror$/, "")}.svg`);
    }))).then((arr) => { setFlags(Object.fromEntries(arr)); continueRender(h); });
  }, [tl, h]);
  return flags;
}

const Cam: React.FC<{ c: number[]; shake: number; t: number }> = ({ c, shake, t }) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const sx = shake * (Math.sin(t * 61.0) * 0.6 + Math.sin(t * 37.3) * 0.4), sy = shake * (Math.sin(t * 53.1 + 1) * 0.6 + Math.sin(t * 29.7) * 0.4);
  cam.position.set(c[0] + sx, c[1] + sy, c[2]);
  cam.fov = c[6]; cam.near = 0.1; cam.far = 420; cam.updateProjectionMatrix();
  cam.lookAt(c[3] + sx * 0.5, c[4] + sy * 0.5, c[5]);
  return null;
};

const World: React.FC<{ name: string; t: number; opts: any }> = ({ name, t, opts }) => {
  const o = opts || {};
  if (name === "security") return <Security t={t} lite={LITE} {...o} />;
  if (name === "walkway") return <Walkway t={t} lite={LITE} {...o} />;
  if (name === "food") return <FoodCourt t={t} lite={LITE} {...o} />;
  if (name === "baggage") return <Baggage t={t} lite={LITE} {...o} />;
  if (name === "gate") return <Gate t={t} lite={LITE} {...o} />;
  if (name === "cabin") return <Cabin t={t} lite={LITE} {...o} />;
  if (name === "beach") return <Beach t={t} lite={LITE} {...o} />;
  if (name === "moon") return <Moon t={t} lite={LITE} {...o} />;
  if (name === "throne") return <Throne t={t} lite={LITE} {...o} />;
  if (name === "harbor") return <Harbor t={t} lite={LITE} {...o} />;
  if (name === "rome") return <Rome2 t={t} {...o} />;
  if (name === "venice") return <Venice t={t} />;
  if (name === "pizzeria") return <Pizzeria t={t} />;
  if (name === "pisa") return <Pisa t={t} />;
  if (name === "tuscany") return <Tuscany t={t} />;
  if (name === "island") return <Island t={t} lite={LITE} {...o} />;
  if (name === "runway") return <Runway t={t} lite={LITE} {...o} />;
  return <AirportHall t={t} lite={LITE} {...o} />;
};

const Caption: React.FC<{ tl: TL; f: number }> = ({ tl, f }) => {
  const cap = tl.caps.find((c) => f >= c.f0 && f < c.f1);
  if (!cap) return null;
  const land = tl.w > tl.h;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: land ? 70 : 380, display: "flex", justifyContent: "center", padding: "0 80px" }}>
      <div style={{ maxWidth: land ? 1500 : 940, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: land ? 30 : 34, lineHeight: 1.12 }}>
        {cap.words.map(([w, a], i) => {
          const on = f >= a;
          return (
            <span key={i} style={{
              fontFamily: "Inter, Arial, sans-serif", fontWeight: 900, fontSize: land ? 64 : 74,
              color: on ? "#ffd23a" : "#ffffff", WebkitTextStroke: "11px #000", paintOrder: "stroke fill",
              textShadow: "0 6px 0 rgba(0,0,0,0.55)", display: "inline-block", transform: on && f - a < 4 ? "scale(1.06)" : "scale(1)",
            }}>{w}</span>
          );
        })}
      </div>
    </div>
  );
};


// EP53: ticket counter + countdown clock (top-left), bounces when a ticket is found
const Hud: React.FC<{ tl: TL; f: number }> = ({ tl, f }) => {
  const hs = (tl.hud || []).filter((h) => h[0] <= f); if (!hs.length) return null;
  const h = hs[hs.length - 1]; if (h[1] < 0) return null;
  const prev = hs.length > 1 ? hs[hs.length - 2][1] : h[1]; const since = (f - h[0]) / tl.fps;
  const pop = h[1] > prev && since < 0.5 ? 1 + 0.35 * Math.sin(since / 0.5 * Math.PI) : 1;
  const sec = Math.max(0, h[2] - since * h[3]); const mm = Math.floor(sec / 60), ss = Math.floor(sec % 60);
  const urgent = sec < 90;
  const box: React.CSSProperties = { fontFamily: "Inter, Arial, sans-serif", fontWeight: 900, fontSize: 54, WebkitTextStroke: "9px #000", paintOrder: "stroke fill",
    display: "flex", alignItems: "center", gap: 14, padding: "8px 26px", borderRadius: 22, background: "rgba(0,0,0,0.38)" };
  return (
    <div style={{ position: "absolute", left: 40, top: 34, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ ...box, color: "#ffd23a", transform: `scale(${pop})`, transformOrigin: "left center" }}>
        <svg width="78" height="46" viewBox="0 0 78 46"><path d="M4 4h70v13a6 6 0 0 0 0 12v13H4V29a6 6 0 0 0 0-12z" fill="#ffc52e" stroke="#000" strokeWidth="5" strokeLinejoin="round" />
          <path d="M54 8v30" stroke="#7a3b00" strokeWidth="3" strokeDasharray="4 4" /></svg>
        TICKETS {h[1]}/6</div>
      <div style={{ ...box, color: urgent && Math.floor(since * 2) % 2 === 0 ? "#ff4a3a" : "#ffffff" }}>
        <svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="25" r="18" fill="#fff" stroke="#000" strokeWidth="5" /><path d="M23 25V14M23 25l8 5" stroke="#000" strokeWidth="4" strokeLinecap="round" /><rect x="18" y="1" width="10" height="6" rx="2" fill="#000" /></svg>
        {mm}:{String(ss).padStart(2, "0")}</div>
    </div>
  );
};

export const EBVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const tl = useTimeline();
  const flags = useFlags(tl);
  if (!tl || !flags) return <AbsoluteFill style={{ background: "#000" }} />;
  const f = Math.min(frame, tl.n - 1);
  const t = f / fps;
  const sc = tl.scenes.find((s) => f >= s.f0 && f < s.f1) ?? tl.scenes[tl.scenes.length - 1];
  const shake = (tl.shakes || []).reduce((a, [f0, f1, amp]) => (f >= f0 && f < f1 ? Math.max(a, amp * (1 - (f - f0) / (f1 - f0))) : a), 0);
  const flash = (tl.flashes || []).reduce((a, [f0, f1]) => (f >= f0 && f < f1 ? Math.max(a, 1 - (f - f0) / (f1 - f0)) : a), 0);
  // style "paint" (owner 2026-12-27) is the default look for every new episode: every scene/world gets it
  const so = { ...(sc.opts || {}) }; if (((tl as any).style === "paint" || (tl as any).style === "flat") && so.illu === undefined) so.illu = (tl as any).style; EVFX.ts = (f - sc.f0) / fps; EVFX.crackAt = so.crackAt ?? 999; EVFX.breakAt = so.breakAt ?? 999;
  FACE_STYLE.illu = !!so.illu; FACE_STYLE.paint = so.illu === "paint"; FACE_STYLE.flat = so.illu === "flat";
  INK_FX.uniforms.get("thick")!.value = so.illu === "paint" ? 1.2 : so.illu === "flat" ? 2.4 : 1.6; INK_FX.uniforms.get("strength")!.value = so.illu === "paint" ? 0.75 : so.illu === "flat" ? 1.0 : 0.92;
  const card = (tl.cards || []).find(([a, b]) => f >= a && f < b);
  const balls: React.ReactNode[] = [];
  for (const [name, arr] of Object.entries(tl.st)) {
    // EP52 fix: never unmount a ball between frames (Remotion tabs jump between frames; unmount/remount swapped a
    // flag texture onto another ball). Off-stage balls stay mounted but invisible, posed at their first known state.
    const cur = arr[f]; const v = cur ?? arr.find((x) => x);
    if (!v) continue;
    const s: BallState = { x: v[0], y: v[1], z: v[2], turn: v[3], tilt: v[4], sq: v[5], r: v[6], emo: tl.emos[v[7]],
      blink: v[8], vis: tl.vis[v[9]], lx: v[10], ly: v[11], zombie: v[12] };
    balls.push(<group key={name} visible={!!cur}><Ball flag={flags[tl.chars[name].flag]} s={s} floorY={0} kind={tl.chars[name].kind || ""} t={t} /></group>);
  }
  const c = tl.cam[f];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} shadows={!LITE} gl={{ antialias: !LITE, preserveDrawingBuffer: true }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; }}>
        <Cam c={c} shake={shake} t={t} />
        {DBG.includes("noworld") ? null : <World name={sc.world} t={(f - sc.f0) / fps} opts={so} />}
        {DBG.includes("noballs") ? null : balls}
        {(tl.props || []).map((p) => { const v = p.tr[f]; return v ? <Prop key={p.id} p={{ id: p.id, kind: p.kind, text: p.text, x: v[0], y: v[1], z: v[2], s: v[3], rot: 0, t }} /> : null; })}
        {LITE ? null : (
          <EffectComposer multisampling={4}>
            {so.illu === "paint" ? <N8AO aoRadius={1.2} intensity={2.2} distanceFalloff={0.6} quality="performance" halfRes /> : <></>}
            <DepthOfField focusDistance={0} focalLength={0.02} bokehScale={so.illu ? 0 : (c[7] ?? 2.0)} target={[c[3], c[4], c[5]]} />
            <Bloom intensity={so.illu === "flat" ? 0 : 0.55} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />
            <Vignette eskil={false} offset={0.22} darkness={so.illu ? 0.38 : 0.62} />
            {so.illu ? <primitive object={INK_FX} /> : <></>}
          </EffectComposer>
        )}
      </ThreeCanvas>
      {flash > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.85 }} /> : null}
      {(tl.black || []).some(([a, b]) => f >= a && f < b) ? <AbsoluteFill style={{ background: "#000" }} /> : null}
      {card ? <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ fontFamily: "Inter, Arial, sans-serif", fontWeight: 900, fontSize: 104, color: "#ffd23a", WebkitTextStroke: "14px #000", paintOrder: "stroke fill",
          textAlign: "center", opacity: Math.min(1, (f - card[0]) / 18), transform: `scale(${1 + 0.03 * Math.min(1, (f - card[0]) / 60)})` }}>{card[2]}</div></AbsoluteFill> : null}
      <Hud tl={tl} f={f} />
      {IP.nocaps ? null : <Caption tl={tl} f={f} />}
      <Audio src={staticFile("v4/mix.wav")} />
    </AbsoluteFill>
  );
};
