// Cinematic camera director (owner 2026-12-03: "кадрлар бат-бат эмес, кино сымал кыймылдасын").
// Long shots (4-8 s) that keep moving: crane-in openers, slow dolly pushes, lateral tracks, arcs, low hero pushes,
// and close follows that PAN between speakers instead of cutting. Cuts only on a scene change, after a long take,
// or on a loud punchline (motivated). Loud words get a soft push-in, never a 5x crash zoom.
// Everything is precomputed once per frame (deterministic) and smoothed with a critically damped spring.
import * as THREE from "three";
import TL from "./timeline.json";

type V3 = [number, number, number];
const FPS = 30;
const N = TL.frames.length;
export const LANDSCAPE = (TL as any).format === "landscape";
export const WORLD_W = LANDSCAPE ? 6.0 : 4.0;
export const lx = (x: number) => (x - 0.5) * WORLD_W;
export const SIZE_K = LANDSCAPE ? WORLD_W * 1080 / 1920 : WORLD_W;   // spec sizes are fractions of min(W,H)
export const lz = (y: number) => (y < 0.55 ? 0 : Math.max(-1.5, Math.min(1.5, (y - 0.62) * -4.0)));
// No ball ever passes through another (owner 2026-12-04): per frame, grounded balls at a similar depth are pushed apart
// along x until their bodies just touch (+4 % gap); the offset is eased over time so neighbours slide aside, never jump.
export const SEPX: Record<string, number>[] = (() => {
  const out: Record<string, number>[] = []; let off: Record<string, number> = {};
  for (let k = 0; k < N; k++) {
    const f = TL.frames[k] as any;
    if (k > 0 && f.scene !== (TL.frames[k - 1] as any).scene) off = {};
    const pts = Object.entries(f.chars)            // airborne (dropping-in) balls too: they must land beside, not on top
      .map(([n, c]: any) => ({ n, x: lx(c.x), z: lz(c.y), r: c.size * SIZE_K * 0.52 }));
    const relax = (tx: Record<string, number>) => {
      for (let it = 0; it < 16; it++) {
        let moved = false;
        for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j], need = a.r + b.r;
          if (Math.abs(a.z - b.z) > need * 0.8) continue;         // clearly in front/behind: occlusion, not a collision
          const dx = tx[b.n] - tx[a.n], gap = need - Math.abs(dx);
          if (gap <= 0.001) continue;
          const s = dx === 0 ? (a.n < b.n ? 1 : -1) : Math.sign(dx);
          tx[a.n] -= s * gap / 2; tx[b.n] += s * gap / 2; moved = true;
        }
        if (!moved) break;
      }
      return tx;
    };
    const want = relax(Object.fromEntries(pts.map((q) => [q.n, q.x])));
    // ease toward the separated layout (neighbours slide aside), then a hard pass so bodies never overlap on any frame
    const eased = relax(Object.fromEntries(pts.map((q) => {
      const w = want[q.n] - q.x, p = off[q.n];
      return [q.n, q.x + (p === undefined ? w : p + (w - p) * 0.3)];
    })));
    const cur: Record<string, number> = {};
    for (const q of pts) cur[q.n] = eased[q.n] - q.x;
    off = cur;
    const row: Record<string, number> = {};
    for (const n of Object.keys(f.chars)) row[n] = (cur[n] ?? 0);
    out.push(row);
  }
  return out;
})();
export const sepX = (k: number, name: string) => SEPX[Math.max(0, Math.min(N - 1, k))]?.[name] ?? 0;

const ASPECT = LANDSCAPE ? 16 / 9 : 9 / 16;
const FOV = LANDSCAPE ? 34 : 58;                                     // vertical fov
const tanH = Math.tan(THREE.MathUtils.degToRad(FOV) / 2) * ASPECT;  // horizontal half-angle tangent
const fitD = (w: number) => Math.min(LANDSCAPE ? 9 : 4.4, Math.max(2.2, (w / 2 + 0.55) / tanH));

const loudCap = (c: any) => c.words.some((w: any) => { const s = String(w[0]).replace(/[^A-Za-z]/g, ""); return s.length > 2 && s === s.toUpperCase(); })
  || /!/.test(c.words.map((w: any) => w[0]).join(" "));

export type CShot = { t0: number; t1: number; kind: string };
const ROT = ["dolly_in", "close_follow", "track", "arc", "close_follow", "low_push", "dolly_in", "track", "close_follow", "arc"];
const MAXS = LANDSCAPE ? 9 : 7;

export const CSHOTS: CShot[] = (() => {
  const caps = [...TL.captions].sort((p: any, q: any) => p.t0 - q.t0) as any[];
  const cuts: { t: number; scene: boolean; loud: boolean }[] = [{ t: 0, scene: true, loud: false }];
  for (let k = 1; k < N; k++) if (TL.frames[k].scene !== TL.frames[k - 1].scene) cuts.push({ t: k / FPS, scene: true, loud: false });
  let last = 0; const sceneTs = cuts.map((c) => c.t);
  for (const c of caps) {
    const t = Math.max(0, c.t0 - 0.12);
    const prevScene = Math.max(...sceneTs.filter((s) => s <= t + 1e-6));
    last = Math.max(last, prevScene);
    const since = t - last, loud = loudCap(c);
    if (since >= MAXS || (loud && since >= 3.6)) { cuts.push({ t, scene: false, loud }); last = t; }
  }
  cuts.sort((a, b) => a.t - b.t);
  const out: CShot[] = []; let r = 0, prev = "";
  for (let i = 0; i < cuts.length; i++) {
    const t0 = cuts[i].t, t1 = i + 1 < cuts.length ? cuts[i + 1].t : TL.duration + 1;
    if (t1 - t0 < 0.4 && out.length) { out[out.length - 1].t1 = t1; continue; }
    let kind: string;
    if (cuts[i].scene) kind = t1 - t0 >= 2.5 ? "crane_in" : "dolly_in";
    else if (cuts[i].loud) kind = prev === "low_push" ? "close_follow" : "low_push";
    else { kind = ROT[r++ % ROT.length]; if (kind === prev) kind = ROT[r++ % ROT.length]; }
    out.push({ t0, t1, kind }); prev = kind;
  }
  return out;
})();

// ---------------------------------------------------------------- v3 director (owner 2026-12-07: "камера бир жерден тарта бербей,
// жай кыймылдасын, кадр алмашсын, кино сымал"): a cut on every new line (shot / reverse-shot, over-the-shoulder, medium close,
// close-up on loud lines), an establishing crane on every new place, a tracking shot whenever somebody walks. Every shot drifts slowly.
export const V3 = !!(TL as any).v3;
const walking = (k: number) => Object.values((TL.frames[k] as any).chars).some((c: any) => (c.walk || 0) > 0.3);
if (V3) {
  const caps = [...TL.captions].sort((p: any, q: any) => p.t0 - q.t0) as any[];
  const cuts: { t: number; kind: string }[] = [];
  let lastScene = -1;
  for (let k = 0; k < N; k++) {
    if (k === 0 || TL.frames[k].scene !== TL.frames[k - 1].scene) { cuts.push({ t: k / FPS, kind: "establish" }); lastScene = k / FPS; }
    else if (walking(k) && !walking(k - 1) && k / FPS - cuts[cuts.length - 1].t > 1.0) cuts.push({ t: k / FPS, kind: "track" });
  }
  const DLG = ["ots", "mcu", "ots", "two", "mcu", "ots"]; let di = 0;
  for (const c of caps) {
    const t = Math.max(0, c.t0 - 0.1);
    const prev = cuts.filter((q) => q.t <= t + 1e-6).pop()!;
    if (t - prev.t < 1.3) { if (prev.kind !== "establish" && prev.kind !== "track" && loudCap(c)) prev.kind = "cu"; continue; }
    const k = Math.min(N - 1, Math.round(t * FPS));
    cuts.push({ t, kind: walking(k) ? "track" : loudCap(c) ? "cu" : DLG[di++ % DLG.length] });
  }
  cuts.sort((a, b) => a.t - b.t);
  CSHOTS.length = 0;
  cuts.forEach((c, i) => CSHOTS.push({ t0: c.t, t1: i + 1 < cuts.length ? cuts[i + 1].t : TL.duration + 1, kind: c.kind }));
}
const shotAt = (t: number) => CSHOTS.find((s) => s.t0 <= t && t < s.t1) ?? CSHOTS[CSHOTS.length - 1];
const speakerAt = (t: number): string | null => {
  const caps = TL.captions as any[];
  const cur = caps.find((c) => c.t0 - 0.15 <= t && t < c.t1 + 0.35);
  if (cur) return cur.who;
  const prev = caps.filter((c) => c.t1 <= t).pop();
  return prev ? prev.who : null;
};
const partnerAt = (t: number, who: string | null): string | null => {
  const caps = TL.captions as any[];
  const before = caps.filter((c) => c.t0 <= t && c.who !== who).pop();
  const after = caps.find((c) => c.t0 > t && c.who !== who);
  if (before && (!after || t - before.t1 < after.t0 - t)) return before.who;
  return after ? after.who : before ? before.who : null;
};
const ease = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// soft push on loud words: 0..1 envelope
const pushAt = (t: number) => {
  let e = 0;
  for (const c of TL.captions as any[]) {
    if (!loudCap(c) || t < c.t0 - 0.05 || t > c.t1 + 0.8) continue;
    const a = ease((t - c.t0) / 0.3), b = 1 - ease((t - c.t1) / 0.8);
    e = Math.max(e, Math.min(a, b));
  }
  return e;
};

const raw = (k: number): { p: V3; l: V3; who: string | null; kind: string; fov: number } => {
  const t = k / FPS, f = TL.frames[k] as any, sh = shotAt(t);
  const u = Math.min(1, Math.max(0, (t - sh.t0) / Math.max(0.5, sh.t1 - sh.t0))), e = ease(u);
  const vis = Object.entries(f.chars).filter(([, c]: any) => c.y >= 0.55) as [string, any][];
  const pts = vis.map(([n, c]) => ({ n, x: lx(c.x) + sepX(k, n), z: lz(c.y), d: c.size * SIZE_K }));
  const who = speakerAt(t);
  const sp = pts.find((q) => q.n === who);
  // framing set: in a narrow vertical frame never the whole line-up — speaker + partner (last other speaker), or the nearest ones
  const partner = partnerAt(t, who);
  const wideK = sh.kind === "crane_in" || sh.kind === "track" || sh.kind === "arc";
  let set = pts;
  if (sp && pts.length > 2) {
    const byDist = [...pts].sort((a, b) => Math.abs(a.x - sp.x) - Math.abs(b.x - sp.x));
    const pq = pts.find((q) => q.n === partner);
    set = LANDSCAPE ? (wideK ? pts : byDist.slice(0, 3)) : [sp, pq ?? byDist[1]].concat(wideK ? [byDist[pq && byDist[1] === pq ? 2 : 1]] : []).filter(Boolean) as any;
    if (!LANDSCAPE && set.length === 3) { const xs = set.map((q) => q.x); if (Math.max(...xs) - Math.min(...xs) > 2.2) set = set.slice(0, 2); }
  }
  let gc: V3 = [0, 0.5, 0], gw = 1.2;
  if (set.length) {
    const xs = set.map((q) => q.x), dm = Math.max(...set.map((q) => q.d));
    gc = [(Math.min(...xs) + Math.max(...xs)) / 2, dm * 0.5, set.reduce((s, q) => s + q.z, 0) / set.length];
    gw = Math.max(...xs) - Math.min(...xs) + dm;
  }
  const spP: V3 = sp ? [sp.x, sp.d * 0.5, sp.z] : gc;
  const D = fitD(gw), push = 1 - 0.16 * pushAt(t);
  let az = 0, d = D, h = 1.0, look: V3 = mix(gc, spP, 0.35), side = 0;
  switch (sh.kind) {
    case "crane_in": az = -14 + 14 * e; d = D * (1.3 - 0.3 * e); h = 2.0 - 1.1 * e; look = mix(gc, spP, 0.2 * e); break;
    case "dolly_in": az = 6 - 10 * e; d = D * (1.15 - 0.32 * e); h = 1.05 - 0.2 * e; break;
    case "track": side = -1.1 + 2.2 * e; d = D * 1.02; h = 0.9; break;
    case "arc": az = 32 - 44 * e; d = D * 0.98; h = 1.35 - 0.45 * e; break;
    case "low_push": az = 12 - 6 * e; d = D * (0.95 - 0.22 * e); h = 0.22; look = mix(gc, spP, 0.6); look[1] += 0.18; break;
    case "close_follow": {      // medium close on the speaker; the spring turns this into a pan when the speaker changes
      look = sp ? spP : gc; d = Math.max(2.3, (sp ? sp.d : 1) * 2.4) * (1.08 - 0.1 * e);
      const other = pts.find((q) => q.n !== who);
      az = other ? (other.x < spP[0] ? -18 : 18) : 0; h = 0.8; break;
    }
  }
  let fov = FOV;
  if (V3) {
    const other = pts.filter((q) => q.n !== who).sort((a, b) => Math.abs(a.x - spP[0]) - Math.abs(b.x - spP[0]))[0];
    const drift = (u - 0.5);
    switch (sh.kind) {
      case "establish": az = -24 + 14 * e; d = D * (1.75 - 0.45 * e); h = 2.1 - 1.35 * e; look = [gc[0], gc[1] + 1.1 * (1 - e) + 0.2, gc[2]]; fov = 38; break;
      case "track": look = [gc[0], gc[1], gc[2]]; az = 28 - 6 * e; d = D * 1.15; h = 0.75; fov = 32; break;
      case "two": az = -16 + 20 * e; d = D * (1.0 - 0.08 * e); h = 0.85; fov = 32; break;
      case "mcu": look = spP; d = Math.max(1.6, (sp ? sp.d : 1) * 2.3) * (1.06 - 0.12 * e); az = other ? (other.x < spP[0] ? -24 : 24) + drift * 6 : drift * 8; h = 0.62; fov = 30; break;
      case "cu": look = spP; d = Math.max(1.2, (sp ? sp.d : 1) * 1.75) * (1.08 - 0.16 * e); az = other ? (other.x < spP[0] ? -14 : 14) : 0; h = 0.5; fov = 28; break;
      case "ots": {        // over the listener's shoulder: the listener is a big soft shape on one side, the speaker sharp on the other
        if (other && sp) {
          const dx = other.x - sp.x, s = dx === 0 ? 1 : Math.sign(dx);
          look = [sp.x + s * 0.15 * sp.d, sp.d * 0.55, sp.z];
          const az0 = Math.atan2(other.x - sp.x, (other.z - sp.z) + 2.2);
          az = THREE.MathUtils.radToDeg(az0) + s * 6 + drift * 5; d = Math.hypot(other.x - sp.x, (other.z - sp.z) + 2.2) + 1.1 + 0.25 * (1 - e); h = 0.62; fov = 30;
        } else { look = spP; d = 2.4; h = 0.7; }
        break;
      }
    }
  }
  d *= push;
  // composition: balls sit in the lower-middle third, the detailed set fills the top (captions live there too)
  if (V3) { if (sh.kind !== "establish") look = [look[0], look[1] + 0.12 * (sp ? sp.d : 1), look[2]]; }
  else if (sh.kind !== "low_push") { look = [look[0], look[1] + 0.32 * (sp ? sp.d : 1), look[2]]; h = Math.max(0.45, h * 0.75); }
  const a = THREE.MathUtils.degToRad(az);
  const p: V3 = [look[0] + Math.sin(a) * d + side, h, look[2] + Math.cos(a) * d];
  return { p, l: look, who, kind: sh.kind, fov };
};

// precompute + spring smoothing (reset on every cut so cuts stay clean)
const CAM: { p: V3; l: V3; who: string | null; kind: string; fov: number }[] = (() => {
  const out: { p: V3; l: V3; who: string | null; kind: string; fov: number }[] = [];
  let p: V3 = [0, 1, 5], l: V3 = [0, 0.5, 0], vp: V3 = [0, 0, 0], vl: V3 = [0, 0, 0], cur: CShot | null = null;
  const dt = 1 / FPS;
  const spring = (x: V3, v: V3, tg: V3, w: number) => { for (let i = 0; i < 3; i++) { const a = w * w * (tg[i] - x[i]) - 2 * w * v[i]; v[i] += a * dt; x[i] += v[i] * dt; } };
  for (let k = 0; k < N; k++) {
    const r = raw(k), sh = shotAt(k / FPS);
    if (sh !== cur) { cur = sh; p = [...r.p] as V3; l = [...r.l] as V3; vp = [0, 0, 0]; vl = [0, 0, 0]; }
    else { spring(p, vp, r.p, V3 ? 2.8 : 3.2); spring(l, vl, r.l, V3 ? 3.8 : 4.5); }
    out.push({ p: [...p] as V3, l: [...l] as V3, who: r.who, kind: r.kind, fov: r.fov });
  }
  return out;
})();

export const cineAt = (t: number): [V3, V3, number] => {
  const c = CAM[Math.max(0, Math.min(N - 1, Math.round(t * FPS)))];
  return [c.p, c.l, c.fov];
};
export const cineInfo = (t: number) => CAM[Math.max(0, Math.min(N - 1, Math.round(t * FPS)))];
