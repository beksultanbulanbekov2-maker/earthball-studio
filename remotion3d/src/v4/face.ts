// Countryball face drawn on a canvas (eyes + mouth), used as a decal texture on the 3D ball.
// Style (owner reference, EP50 cover): big white eyes with thick black outline, emotion carried by eye shape
// (lids cut the eye), small pupils that look at the listener, simple black mouth for lip-sync.
import * as THREE from "three";

export const FACE_PX = 512;
// "illu" = illustrated style (owner reference 2026-12-27): worried brows, sweat drops, screaming mouths, tear streams
export const FACE_STYLE = { illu: false, paint: false, flat: false, toon: false, cb: false, orb: false, cartoon: false };
const cache = new Map<string, THREE.CanvasTexture>();

type Lid = { cut: number; tilt: number };   // cut: 0 open .. 1 closed ; tilt: + angry (inner low), - sad (outer low)
const LIDS: Record<string, Lid> = {
  normal: { cut: 0.0, tilt: 0 }, happy: { cut: 0.0, tilt: 0 }, angry: { cut: 0.34, tilt: 0.55 },
  sad: { cut: 0.28, tilt: -0.5 }, scared: { cut: 0.0, tilt: -0.25 }, surprised: { cut: 0.0, tilt: 0 },
  shock: { cut: 0.0, tilt: 0 }, smug: { cut: 0.42, tilt: 0.1 }, sleepy: { cut: 0.55, tilt: -0.1 },
  crying: { cut: 0.25, tilt: -0.5 }, closed: { cut: 1.0, tilt: 0 }, love: { cut: 0, tilt: 0 }, worried: { cut: 0.12, tilt: -0.35 },
  determined: { cut: 0.22, tilt: 0.35 }, yawn: { cut: 0.8, tilt: -0.1 },
};
export const EMOTIONS = Object.keys(LIDS);

function eye(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, side: number, emo: string,
             blink: number, lx: number, ly: number) {
  const L = LIDS[emo] ?? LIDS.normal;
  if (FACE_STYLE.orb) return orbEye(g, cx, cy, w, h, side, emo, blink, lx, ly, L);
  const big = emo === "surprised" || emo === "shock" || emo === "scared" ? 1.16 : 1.0;
  w *= big; h *= big;
  const cut = Math.min(1, L.cut + blink * (1 - L.cut));
  const ow = w * (FACE_STYLE.flat || FACE_STYLE.cb ? 0.22 : 0.13);
  // the eye area (ellipse) minus the lid (a tilted half-plane from the top)
  const lidY = cy - h + 2 * h * cut;                  // y of the lid edge at the eye centre
  const tilt = -L.tilt * side * h * 0.9;              // L.tilt + : inner corner (towards nose) lower = angry; - = sad (EP52 fix: sign was inverted)
  const clip = () => {
    g.beginPath();
    g.moveTo(cx - w * 1.6, lidY - tilt); g.lineTo(cx + w * 1.6, lidY + tilt);
    g.lineTo(cx + w * 1.6, cy + h * 2); g.lineTo(cx - w * 1.6, cy + h * 2); g.closePath();
  };
  if (cut >= 0.97) {                                   // closed: a thick curved line
    g.lineWidth = ow * 1.2; g.strokeStyle = "#111"; g.lineCap = "round";
    g.beginPath();
    if (emo === "happy") g.ellipse(cx, cy + h * 0.25, w * 0.85, h * 0.45, 0, Math.PI * 1.08, Math.PI * 1.92);
    else g.ellipse(cx, cy - h * 0.1, w * 0.85, h * 0.4, 0, Math.PI * 0.08, Math.PI * 0.92);
    g.stroke(); return;
  }
  g.save(); clip(); g.clip();
  g.beginPath(); g.ellipse(cx, cy, w + ow, h + ow, 0, 0, Math.PI * 2); g.fillStyle = "#111"; g.fill();
  g.beginPath(); g.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
  if (FACE_STYLE.flat && emo !== "love") { g.restore(); lidLine(); if (emo === "crying") tear(); return; }
  // pupil: small black dot, looks at the listener; love = heart
  const pr = (emo === "shock" ? 0.16 : emo === "scared" ? 0.2 : 0.3) * w;
  const px = cx + lx * w * 0.42, py = cy + ly * h * 0.35 + h * 0.08;
  g.fillStyle = "#111";
  if (emo === "love") {
    g.fillStyle = "#e0203a"; const s = w * 0.55;
    g.beginPath(); g.moveTo(px, py + s * 0.55);
    g.bezierCurveTo(px - s * 1.1, py - s * 0.1, px - s * 0.5, py - s * 0.95, px, py - s * 0.35);
    g.bezierCurveTo(px + s * 0.5, py - s * 0.95, px + s * 1.1, py - s * 0.1, px, py + s * 0.55); g.fill();
  } else { g.beginPath(); g.ellipse(px, py, pr, pr * 1.15, 0, 0, Math.PI * 2); g.fill(); }
  if (FACE_STYLE.cb) { g.restore(); lidLine(); if (emo === "crying") tear(); return; }   // cb: plain dot pupil, no shine
  // shine
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.beginPath(); g.arc(px - pr * 0.35, py - pr * 0.45, pr * 0.28, 0, Math.PI * 2); g.fill();
  g.restore();
  lidLine(); if (emo === "crying") tear();
  function lidLine() { if (cut > 0.02) {
    g.save();
    g.beginPath(); g.ellipse(cx, cy, w + ow * 1.6, h + ow * 1.6, 0, 0, Math.PI * 2); g.clip();
    g.lineWidth = ow * 1.15; g.strokeStyle = "#111"; g.lineCap = "round";
    g.beginPath(); g.moveTo(cx - w * 1.3, lidY - tilt * 1.3); g.lineTo(cx + w * 1.3, lidY + tilt * 1.3); g.stroke();
    g.restore();
  } }
  function tear() {                                    // tear drop (not sad-gore, just a blue drop)
    g.fillStyle = "#5fb7ff"; g.beginPath();
    g.ellipse(cx + w * 0.35 * side, cy + h * 1.25, w * 0.16, h * 0.28, 0, 0, Math.PI * 2); g.fill();
  }
}

// ---- "orb" style (Orbitville look, owner prompt 2026-12-28): brow + eye are one unit. A thick hard-edged dark brow
// slab lies on top of each eye and cuts it; white half-oval with a thin ink line, small solid dot pupil, no shine.
const ORB_INK = "#1d1526";
function orbEye(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, side: number, emo: string,
                blink: number, lx: number, ly: number, L: Lid) {
  const big = emo === "surprised" || emo === "shock" || emo === "scared" ? 1.12 : 1.0;
  w *= big; h *= big;
  const raised = emo === "surprised" || emo === "shock" || emo === "scared" || emo === "love" || emo === "happy";
  const cut = Math.min(1, Math.max(raised ? 0.12 : 0.3, L.cut) + blink * (1 - Math.max(0.3, L.cut)));
  const lidY = cy - h + 2 * h * cut, tilt = -L.tilt * side * h * 0.95;
  if (cut >= 0.97) {
    g.lineWidth = w * 0.22; g.strokeStyle = ORB_INK; g.lineCap = "round"; g.beginPath();
    g.ellipse(cx, cy + h * 0.1, w * 0.85, h * 0.35, 0, Math.PI * 0.08, Math.PI * 0.92); g.stroke();
  } else {
    g.save(); g.beginPath();
    g.moveTo(cx - w * 1.6, lidY - tilt); g.lineTo(cx + w * 1.6, lidY + tilt); g.lineTo(cx + w * 1.6, cy + h * 2); g.lineTo(cx - w * 1.6, cy + h * 2); g.closePath(); g.clip();
    g.beginPath(); g.ellipse(cx, cy, w * 1.07, h * 1.07, 0, 0, Math.PI * 2); g.fillStyle = ORB_INK; g.fill();
    g.beginPath(); g.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2); g.fillStyle = "#fbf6ee"; g.fill();
    const pr = (emo === "shock" ? 0.15 : 0.21) * w;
    const px = cx + lx * w * 0.42, py = Math.max(lidY + pr * 1.3, cy + ly * h * 0.3 + h * 0.18);
    g.fillStyle = ORB_INK; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // the brow slab (emotion is read from its angle); raised a little on surprise
  const by = lidY + h * 0.04, th = h * 0.4, ex = w * 1.22;
  g.fillStyle = ORB_INK; g.beginPath();
  g.moveTo(cx - ex, by - tilt * 1.28 - th * 0.15); g.lineTo(cx + ex, by + tilt * 1.28 - th * 0.15);
  g.lineTo(cx + ex * 0.96, by + tilt * 1.28 - th); g.lineTo(cx - ex * 0.96, by - tilt * 1.28 - th); g.closePath(); g.fill();
  if (emo === "angry" || emo === "determined") {          // warm cheek glow on anger / effort
    const gr = g.createRadialGradient(cx + side * w * 0.3, cy + h * 1.5, 1, cx + side * w * 0.3, cy + h * 1.5, w * 0.8);
    gr.addColorStop(0, "rgba(255,110,40,0.45)"); gr.addColorStop(1, "rgba(255,110,40,0)"); g.fillStyle = gr;
    g.fillRect(cx - w * 1.5, cy, w * 3.6, h * 3);
  }
}
function orbMouth(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, emo: string, vis: string) {
  g.strokeStyle = ORB_INK; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = s * 0.09;
  const open = (w: number, h: number, teeth: boolean) => {
    g.save(); g.beginPath(); g.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2); g.fillStyle = "#2a0c12"; g.fill(); g.clip();
    g.fillStyle = "#d8404e"; g.beginPath(); g.ellipse(cx, cy + h * 0.75, w * 0.62, h * 0.5, 0, 0, Math.PI * 2); g.fill();
    if (teeth) { g.fillStyle = "#fbf6ee"; g.fillRect(cx - w, cy - h, w * 2, h * 0.42);
      g.strokeStyle = ORB_INK; g.lineWidth = s * 0.018; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * w * 0.33, cy - h); g.lineTo(cx + i * w * 0.33, cy - h * 0.58); g.stroke(); } }
    g.restore(); g.strokeStyle = ORB_INK; g.lineWidth = s * 0.07; g.beginPath(); g.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2); g.stroke();
  };
  if (vis === "A") return open(s * 0.3, s * 0.24, true);
  if (vis === "O") return open(s * 0.16, s * 0.2, false);
  if (vis === "E") return open(s * 0.32, s * 0.13, true);
  if (vis === "F") return open(s * 0.18, s * 0.08, true);
  if (emo === "angry" || emo === "shock") return open(s * 0.28, s * 0.16, true);
  if (emo === "surprised" || emo === "yawn") return open(s * 0.14, s * 0.17, false);
  g.beginPath();
  if (emo === "happy" || emo === "love") { g.moveTo(cx - s * 0.28, cy - s * 0.03); g.quadraticCurveTo(cx, cy + s * 0.24, cx + s * 0.28, cy - s * 0.03); }
  else if (emo === "smug") { g.moveTo(cx - s * 0.22, cy + s * 0.02); g.quadraticCurveTo(cx + s * 0.06, cy + s * 0.12, cx + s * 0.28, cy - s * 0.12); }   // crooked smirk
  else if (emo === "sad" || emo === "crying" || emo === "scared" || emo === "worried") { g.moveTo(cx - s * 0.24, cy + s * 0.1); g.quadraticCurveTo(cx, cy - s * 0.1, cx + s * 0.24, cy + s * 0.1); }
  else { g.moveTo(cx - s * 0.2, cy + s * 0.02); g.lineTo(cx + s * 0.2, cy); }
  g.stroke();
}

// mouth shapes: rest (emotion line), A (wide open), O (round), E (wide flat), M (closed), F (small)
function mouth(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, emo: string, vis: string, lw = 1) {
  g.strokeStyle = "#111"; g.fillStyle = "#3a0d10"; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = s * 0.07 * lw;
  const open = (w: number, h: number) => {
    g.beginPath(); g.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    if (h > s * 0.12) { g.fillStyle = "#e0566a"; g.beginPath(); g.ellipse(cx, cy + h * 0.45, w * 0.55, h * 0.38, 0, 0, Math.PI * 2); g.fill(); }
  };
  if (vis === "A") return open(s * 0.3, s * 0.26);
  if (vis === "O") return open(s * 0.17, s * 0.22);
  if (vis === "E") return open(s * 0.32, s * 0.12);
  if (vis === "F") return open(s * 0.18, s * 0.08);
  if (emo === "yawn") return open(s * 0.26, s * 0.34);
  if (emo === "shock" || emo === "surprised") return open(s * 0.14, s * 0.17);
  g.beginPath();
  if (emo === "happy" || emo === "love" || emo === "smug") {
    const k = emo === "smug" ? 0.6 : 1;
    g.moveTo(cx - s * 0.28, cy - s * 0.04 * k); g.quadraticCurveTo(cx + (emo === "smug" ? s * 0.08 : 0), cy + s * 0.26 * k, cx + s * 0.28, cy - s * (emo === "smug" ? 0.14 : 0.04));
  } else if (emo === "sad" || emo === "crying" || emo === "scared" || emo === "worried") {
    g.moveTo(cx - s * 0.24, cy + s * 0.1); g.quadraticCurveTo(cx, cy - s * 0.12, cx + s * 0.24, cy + s * 0.1);
  } else if (emo === "angry" || emo === "determined") {
    g.moveTo(cx - s * 0.24, cy + s * 0.06); g.lineTo(cx + s * 0.24, cy + s * 0.02);
  } else {
    g.moveTo(cx - s * 0.18, cy); g.quadraticCurveTo(cx, cy + s * 0.06, cx + s * 0.18, cy);
  }
  g.stroke();
}

export function faceTexture(emo: string, blink: number, vis: string, lx: number, ly: number, sleepy = false): THREE.CanvasTexture {
  const b = Math.round(blink * 4) / 4, qx = Math.round(lx * 4) / 4, qy = Math.round(ly * 2) / 2;
  const key = `${emo}|${b}|${vis}|${qx}|${qy}|${sleepy ? 1 : 0}|${FACE_STYLE.illu ? 1 : 0}|${FACE_STYLE.flat ? 1 : 0}|${FACE_STYLE.cb ? 1 : 0}|${FACE_STYLE.orb ? 1 : 0}`;
  const hit = cache.get(key);
  if (hit) { cache.delete(key); cache.set(key, hit); return hit; }        // LRU touch
  // EP52 fix: the cache grew without limit over a long render tab (hundreds of 512px GPU textures), and the GL
  // texture memory ran out: random textures went black (the Moon) or wrong. Keep the newest 96, free the rest.
  while (cache.size >= 96) { const k0 = cache.keys().next().value as string; cache.get(k0)?.dispose(); cache.delete(k0); }
  const c = document.createElement("canvas"); c.width = c.height = FACE_PX;
  const g = c.getContext("2d")!;
  const S = FACE_PX;
  const e = sleepy && emo === "normal" ? "sleepy" : emo;
  eye(g, S * 0.33, S * 0.42, S * 0.12, S * 0.16, -1, e, b, qx, qy);
  eye(g, S * 0.67, S * 0.42, S * 0.12, S * 0.16, 1, e, b, qx, qy);
  if (sleepy) {                                         // zombie-jetlag: dark rings under the eyes (no wounds, no gore)
    g.strokeStyle = "rgba(70,40,90,0.55)"; g.lineWidth = S * 0.018; g.lineCap = "round";
    for (const cx of [S * 0.33, S * 0.67]) { g.beginPath(); g.ellipse(cx, S * 0.6, S * 0.1, S * 0.035, 0, 0.15, Math.PI - 0.15); g.stroke(); }
  }
  if (FACE_STYLE.orb) orbMouth(g, S * 0.5, S * 0.76, S * 0.42, e, vis);
  else if (FACE_STYLE.cb) mouth(g, S * 0.5, S * 0.74, S * 0.42, e, vis, 1.6);
  else if (FACE_STYLE.flat) { if (vis !== "rest" && vis !== "M" || e === "shock" || e === "surprised" || e === "yawn" || e === "happy" || e === "angry") mouth(g, S * 0.5, S * 0.74, S * 0.42, e, vis); }
  else if (FACE_STYLE.illu) illuExtras(g, S, e, vis); else mouth(g, S * 0.5, S * 0.74, S * 0.42, e, vis);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(key, t); return t;
}

// ---- illustrated-style extras -------------------------------------------------------------------------------
const FEAR = new Set(["scared", "worried", "crying", "shock", "sad", "surprised"]);
function brow(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, side: number, kind: string) {
  g.save(); g.strokeStyle = "#1a1210"; g.lineCap = "round"; g.lineWidth = w * 0.2;
  g.beginPath();
  if (kind === "angry" || kind === "determined" || kind === "smug") {       // inner end low
    g.moveTo(cx - side * w * 1.0, cy + w * 0.2); g.quadraticCurveTo(cx, cy - w * 0.25, cx + side * w * 0.95, cy - w * 0.4);
  } else if (FEAR.has(kind)) {                                              // worried: inner end high, wavy
    g.moveTo(cx - side * w * 0.95, cy - w * 0.6); g.quadraticCurveTo(cx - side * w * 0.2, cy - w * 0.15, cx + side * w * 0.95, cy + w * 0.05);
  } else { g.moveTo(cx - w * 0.85, cy - w * 0.1); g.quadraticCurveTo(cx, cy - w * 0.45, cx + w * 0.85, cy - w * 0.1); }
  g.stroke(); g.restore();
}
function drop(g: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.beginPath(); g.moveTo(0, -r * 1.9); g.bezierCurveTo(r * 0.9, -r * 0.6, r, r * 0.2, r, r * 0.35);
  g.arc(0, r * 0.35, r, 0, Math.PI); g.bezierCurveTo(-r, r * 0.2, -r * 0.9, -r * 0.6, 0, -r * 1.9); g.closePath();
  const gr = g.createLinearGradient(0, -r * 2, 0, r * 1.4); gr.addColorStop(0, "#e9f8ff"); gr.addColorStop(1, "#6cc4f0");
  g.fillStyle = gr; g.fill(); g.lineWidth = r * 0.28; g.strokeStyle = "#2a6f9a"; g.stroke();
  g.fillStyle = "rgba(255,255,255,0.95)"; g.beginPath(); g.ellipse(-r * 0.35, r * 0.1, r * 0.22, r * 0.38, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}
function scream(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, h: number) {
  // wailing mouth (reference): arched top, corners pulled down, flat-ish bottom; dark inside, pink tongue at the bottom
  g.save(); g.lineJoin = "round"; g.lineCap = "round";
  const w = s * 0.27;
  const path = () => { g.beginPath(); g.moveTo(cx - w, cy + h * 0.45);
    g.bezierCurveTo(cx - w * 0.9, cy - h * 0.75, cx + w * 0.9, cy - h * 0.75, cx + w, cy + h * 0.45);
    g.quadraticCurveTo(cx, cy + h * 0.75, cx - w, cy + h * 0.45); g.closePath(); };
  path(); g.fillStyle = "#4a1014"; g.fill();
  g.save(); path(); g.clip();
  g.fillStyle = "#e46a78"; g.beginPath(); g.ellipse(cx, cy + h * 0.62, w * 0.62, h * 0.4, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  path(); g.lineWidth = s * 0.065; g.strokeStyle = "#1a1210"; g.stroke();
  g.restore();
}
function illuExtras(g: CanvasRenderingContext2D, S: number, e: string, vis: string) {
  const fear = FEAR.has(e);
  brow(g, S * 0.33, S * 0.2, S * 0.11, -1, e); brow(g, S * 0.67, S * 0.2, S * 0.11, 1, e);
  if (e === "crying") {                                     // tear streams down from both eyes
    for (const [x, sd] of [[S * 0.27, -1], [S * 0.73, 1]] as const) {
      const gr = g.createLinearGradient(0, S * 0.5, 0, S * 0.98); gr.addColorStop(0, "rgba(120,200,255,0.95)"); gr.addColorStop(1, "rgba(120,200,255,0.2)");
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - S * 0.035, S * 0.52); g.quadraticCurveTo(x + sd * S * 0.02, S * 0.75, x - S * 0.02 + sd * S * 0.03, S * 0.98);
      g.lineTo(x + S * 0.05 + sd * S * 0.03, S * 0.98); g.quadraticCurveTo(x + S * 0.05 + sd * S * 0.02, S * 0.75, x + S * 0.04, S * 0.52); g.closePath(); g.fill();
      g.strokeStyle = "rgba(40,110,160,0.6)"; g.lineWidth = S * 0.008; g.stroke();
    }
  }
  if (vis === "A" || vis === "O" || vis === "E" || vis === "F") {
    const h = vis === "A" ? S * 0.2 : vis === "O" ? S * 0.17 : vis === "E" ? S * 0.11 : S * 0.07;
    scream(g, S * 0.5, S * 0.72, vis === "O" ? S * 0.3 : S * 0.42, h * 1.4);
  } else if (fear && e !== "sad") scream(g, S * 0.5, S * 0.74, e === "worried" ? S * 0.32 : S * 0.42, e === "worried" ? S * 0.12 : S * 0.2);
  else mouth(g, S * 0.5, S * 0.74, S * 0.42, e, vis);
  if (fear) { drop(g, S * 0.86, S * 0.3, S * 0.032, 0.15); if (e !== "worried") drop(g, S * 0.13, S * 0.56, S * 0.025, -0.1); }
}
