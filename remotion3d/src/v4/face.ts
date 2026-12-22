// Countryball face drawn on a canvas (eyes + mouth), used as a decal texture on the 3D ball.
// Style (owner reference, EP50 cover): big white eyes with thick black outline, emotion carried by eye shape
// (lids cut the eye), small pupils that look at the listener, simple black mouth for lip-sync.
import * as THREE from "three";

export const FACE_PX = 512;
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
  const big = emo === "surprised" || emo === "shock" || emo === "scared" ? 1.16 : 1.0;
  w *= big; h *= big;
  const cut = Math.min(1, L.cut + blink * (1 - L.cut));
  const ow = w * 0.13;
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
  // shine
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.beginPath(); g.arc(px - pr * 0.35, py - pr * 0.45, pr * 0.28, 0, Math.PI * 2); g.fill();
  g.restore();
  // lid line on top of the cut
  if (cut > 0.02) {
    g.save();
    g.beginPath(); g.ellipse(cx, cy, w + ow * 1.6, h + ow * 1.6, 0, 0, Math.PI * 2); g.clip();
    g.lineWidth = ow * 1.15; g.strokeStyle = "#111"; g.lineCap = "round";
    g.beginPath(); g.moveTo(cx - w * 1.3, lidY - tilt * 1.3); g.lineTo(cx + w * 1.3, lidY + tilt * 1.3); g.stroke();
    g.restore();
  }
  if (emo === "crying") {                              // tear streak (not sad-gore, just a blue drop)
    g.fillStyle = "#5fb7ff"; g.beginPath();
    g.ellipse(cx + w * 0.35 * side, cy + h * 1.25, w * 0.16, h * 0.28, 0, 0, Math.PI * 2); g.fill();
  }
}

// mouth shapes: rest (emotion line), A (wide open), O (round), E (wide flat), M (closed), F (small)
function mouth(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, emo: string, vis: string) {
  g.strokeStyle = "#111"; g.fillStyle = "#3a0d10"; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = s * 0.07;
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
  const key = `${emo}|${b}|${vis}|${qx}|${qy}|${sleepy ? 1 : 0}`;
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
  mouth(g, S * 0.5, S * 0.74, S * 0.42, e, vis);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(key, t); return t;
}
