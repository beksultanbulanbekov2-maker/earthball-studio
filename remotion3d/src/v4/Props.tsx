// Story props drawn as painted billboard sprites (canvas, bold ink outline like the balls), always facing the camera.
// Kinds: coffee (giant cup), baguette, pizza, gadget (screen text), alarm (alarm clock), tea, urn, map, watch.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { leafTex } from "./Ep52Fx";

const INK = "#111";
function ink(g: CanvasRenderingContext2D, w = 14) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round"; }

const DRAW: Record<string, (g: CanvasRenderingContext2D, S: number, text?: string) => void> = {
  coffee: (g, S) => {
    ink(g); g.fillStyle = "#f5f1e8";
    g.beginPath(); g.moveTo(S * 0.25, S * 0.25); g.lineTo(S * 0.75, S * 0.25); g.lineTo(S * 0.68, S * 0.92); g.lineTo(S * 0.32, S * 0.92); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#7a4a26"; g.fillRect(S * 0.29, S * 0.48, S * 0.42, S * 0.2); g.strokeRect(S * 0.29, S * 0.48, S * 0.42, S * 0.2);
    g.fillStyle = "#3b2416"; g.beginPath(); g.ellipse(S * 0.5, S * 0.22, S * 0.28, S * 0.07, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.font = `900 ${S * 0.1}px Inter, Arial`; g.textAlign = "center"; g.fillText("XXL", S * 0.5, S * 0.62);
    g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 8;
    for (const x of [0.42, 0.52, 0.6]) { g.beginPath(); g.moveTo(S * x, S * 0.12); g.bezierCurveTo(S * (x - 0.05), S * 0.06, S * (x + 0.05), S * 0.03, S * x, S * -0.02); g.stroke(); }
  },
  baguette: (g, S) => {
    ink(g); g.save(); g.translate(S / 2, S / 2); g.rotate(-0.5);
    g.fillStyle = "#d89a4e"; g.beginPath(); g.ellipse(0, 0, S * 0.46, S * 0.11, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.strokeStyle = "#a8692a"; g.lineWidth = 9; for (const x of [-0.25, -0.08, 0.09, 0.26]) { g.beginPath(); g.moveTo(S * (x - 0.05), -S * 0.05); g.lineTo(S * (x + 0.05), S * 0.05); g.stroke(); }
    g.restore();
  },
  pizza: (g, S) => {
    ink(g); g.fillStyle = "#e9b44c"; g.beginPath(); g.moveTo(S * 0.5, S * 0.92); g.lineTo(S * 0.12, S * 0.18); g.quadraticCurveTo(S * 0.5, S * 0.02, S * 0.88, S * 0.18); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#c97a2c"; g.beginPath(); g.moveTo(S * 0.12, S * 0.18); g.quadraticCurveTo(S * 0.5, S * 0.02, S * 0.88, S * 0.18); g.quadraticCurveTo(S * 0.5, S * 0.12, S * 0.12, S * 0.18); g.fill(); g.stroke();
    g.fillStyle = "#c0392b"; for (const [x, y] of [[0.4, 0.32], [0.6, 0.35], [0.5, 0.55], [0.45, 0.72]]) { g.beginPath(); g.arc(S * x, S * y, S * 0.06, 0, Math.PI * 2); g.fill(); g.lineWidth = 6; g.stroke(); }
  },
  burger: (g, S) => {
    ink(g);
    g.fillStyle = "#e0a04a"; g.beginPath(); g.ellipse(S * 0.5, S * 0.4, S * 0.36, S * 0.2, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#fff6d8"; for (const [x, y] of [[0.36, 0.3], [0.5, 0.26], [0.62, 0.31], [0.44, 0.35], [0.57, 0.36]]) { g.beginPath(); g.ellipse(S * x, S * y, S * 0.018, S * 0.01, 0.4, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#5fbf3f"; g.beginPath(); g.moveTo(S * 0.12, S * 0.42); for (let i = 0; i <= 8; i++) g.lineTo(S * (0.12 + i * 0.095), S * (i % 2 ? 0.5 : 0.43)); g.lineTo(S * 0.88, S * 0.42); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#f5c518"; g.fillRect(S * 0.15, S * 0.48, S * 0.7, S * 0.05); g.strokeRect(S * 0.15, S * 0.48, S * 0.7, S * 0.05);
    g.fillStyle = "#6b3a1f"; g.beginPath(); g.roundRect(S * 0.14, S * 0.53, S * 0.72, S * 0.12, S * 0.05); g.fill(); g.stroke();
    g.fillStyle = "#e0a04a"; g.beginPath(); g.roundRect(S * 0.15, S * 0.65, S * 0.7, S * 0.12, S * 0.06); g.fill(); g.stroke();
  },
  gadget: (g, S, text) => {
    ink(g); g.fillStyle = "#2b2f3a"; g.beginPath(); g.roundRect(S * 0.08, S * 0.12, S * 0.84, S * 0.76, S * 0.08); g.fill(); g.stroke();
    g.fillStyle = "#0c2a1a"; g.fillRect(S * 0.15, S * 0.2, S * 0.7, S * 0.56);
    g.fillStyle = "#7dff9a"; g.font = `800 ${S * 0.075}px "Courier New", monospace`; g.textAlign = "left";
    (text || "HEART: OK|BRAIN: OK|SLEEP: 0 HOURS").split("|").forEach((l, i) => g.fillText(l, S * 0.19, S * 0.32 + i * S * 0.14));
  },
  alarm: (g, S) => {
    ink(g); g.fillStyle = "#e74c3c";
    for (const x of [0.3, 0.7]) { g.beginPath(); g.arc(S * x, S * 0.24, S * 0.12, Math.PI, 0); g.fill(); g.stroke(); }
    g.beginPath(); g.arc(S * 0.5, S * 0.55, S * 0.33, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(S * 0.5, S * 0.55, S * 0.25, 0, Math.PI * 2); g.fill(); g.lineWidth = 8; g.stroke();
    g.beginPath(); g.moveTo(S * 0.5, S * 0.55); g.lineTo(S * 0.5, S * 0.38); g.moveTo(S * 0.5, S * 0.55); g.lineTo(S * 0.62, S * 0.6); g.stroke();
  },
  tea: (g, S) => {
    ink(g); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(S * 0.22, S * 0.35); g.lineTo(S * 0.72, S * 0.35); g.quadraticCurveTo(S * 0.7, S * 0.85, S * 0.47, S * 0.85); g.quadraticCurveTo(S * 0.24, S * 0.85, S * 0.22, S * 0.35); g.fill(); g.stroke();
    g.beginPath(); g.arc(S * 0.76, S * 0.52, S * 0.1, -1.4, 1.4); g.stroke();
    g.fillStyle = "#b5651d"; g.beginPath(); g.ellipse(S * 0.47, S * 0.36, S * 0.24, S * 0.05, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 8; g.stroke();
  },
  watch: (g, S) => {
    ink(g); g.fillStyle = "#333"; g.fillRect(S * 0.4, S * 0.05, S * 0.2, S * 0.9); g.strokeRect(S * 0.4, S * 0.05, S * 0.2, S * 0.9);
    g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(S * 0.5, S * 0.5, S * 0.24, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = "#111"; g.font = `900 ${S * 0.11}px Inter, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("19:40", S * 0.5, S * 0.5);
  },
  zzz: (g, S) => {
    g.font = `900 ${S * 0.3}px Inter, Arial`; g.textAlign = "center"; ink(g, 12); g.fillStyle = "#b8f5a0";
    [["Z", 0.3, 0.8, 1], ["Z", 0.55, 0.5, 0.8], ["z", 0.75, 0.25, 0.6]].forEach(([c, x, y, k]) => { g.save(); g.translate(S * (x as number), S * (y as number)); g.scale(k as number, k as number); g.strokeText(c as string, 0, 0); g.fillText(c as string, 0, 0); g.restore(); });
  },
  // EP53: golden boat ticket, a torn half, a bottle with a note, the note itself
  ticket: (g, S) => {
    g.save(); g.translate(S / 2, S / 2); g.rotate(-0.12);
    const w = S * 0.86, h = S * 0.44; ink(g);
    const gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, "#ffe27a"); gr.addColorStop(0.5, "#ffc52e"); gr.addColorStop(1, "#f29d12");
    g.fillStyle = gr; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, -h * 0.12); g.arc(w / 2, 0, h * 0.12, -Math.PI / 2, Math.PI / 2, true);
    g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.lineTo(-w / 2, h * 0.12); g.arc(-w / 2, 0, h * 0.12, Math.PI / 2, -Math.PI / 2, true); g.closePath(); g.fill(); g.stroke();
    g.setLineDash([10, 10]); g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.22, -h * 0.42); g.lineTo(w * 0.22, h * 0.42); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#7a3b00"; g.font = `900 ${S * 0.1}px Inter, Arial`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("TICKET", -w * 0.12, -h * 0.08); g.font = `800 ${S * 0.05}px Inter, Arial`; g.fillText("LAST BOAT", -w * 0.12, h * 0.2);
    g.font = `900 ${S * 0.09}px Inter, Arial`; g.save(); g.translate(w * 0.36, 0); g.rotate(-Math.PI / 2); g.fillText("ADMIT 1", 0, 0); g.restore();
    g.restore();
  },
  ticketv: (g, S) => {        // tall golden ticket (reference): scalloped edges, "TICKET" reading upwards, perforation
    g.save(); g.translate(S / 2, S / 2); g.rotate(0.04);
    const w = S * 0.4, h = S * 0.86; ink(g); g.lineWidth = S * 0.018;
    const gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, "#fff0a8"); gr.addColorStop(0.45, "#f8c83c"); gr.addColorStop(1, "#d98d12");
    g.fillStyle = gr; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2);
    for (let i = 0; i < 6; i++) { const y0 = -h / 2 + (i + 0.5) * h / 6; g.lineTo(w / 2, y0 - h * 0.03); g.arc(w / 2, y0, h * 0.03, -Math.PI / 2, Math.PI / 2, true); }
    g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2);
    for (let i = 5; i >= 0; i--) { const y0 = -h / 2 + (i + 0.5) * h / 6; g.lineTo(-w / 2, y0 + h * 0.03); g.arc(-w / 2, y0, h * 0.03, Math.PI / 2, -Math.PI / 2, true); }
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = "rgba(140,80,0,0.8)"; g.lineWidth = S * 0.008; g.strokeRect(-w * 0.36, -h * 0.44, w * 0.72, h * 0.88);
    g.setLineDash([S * 0.015, S * 0.015]); g.beginPath(); g.moveTo(-w * 0.42, -h * 0.3); g.lineTo(w * 0.42, -h * 0.3); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#6a3600"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `800 ${S * 0.035}px Inter, Arial`; g.fillText("ADMISSION", 0, -h * 0.38);
    g.save(); g.rotate(-Math.PI / 2); g.font = `900 ${S * 0.13}px Inter, Arial`; g.fillText("TICKET", -h * 0.06, 0); g.restore();
    g.fillStyle = "rgba(255,255,255,0.45)"; g.fillRect(-w * 0.4, -h * 0.47, w * 0.12, h * 0.94);
    g.restore();
  },
  half: (g, S) => {
    g.save(); g.translate(S / 2, S / 2); g.rotate(0.2); const w = S * 0.46, h = S * 0.44; ink(g);
    g.fillStyle = "#ffc52e"; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2 - 6, -h / 2);
    for (let i = 0; i <= 8; i++) g.lineTo(w / 2 + (i % 2 ? 14 : -10), -h / 2 + (i / 8) * h);
    g.lineTo(-w / 2, h / 2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#7a3b00"; g.font = `900 ${S * 0.09}px Inter, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("TIC", -w * 0.05, 0);
    g.restore();
  },
  bottle: (g, S) => {
    g.save(); g.translate(S / 2, S / 2); g.rotate(-0.9); ink(g);
    g.fillStyle = "rgba(120,200,150,0.85)"; g.beginPath(); g.roundRect(-S * 0.14, -S * 0.1, S * 0.28, S * 0.46, S * 0.08); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(-S * 0.06, -S * 0.3, S * 0.12, S * 0.22, S * 0.03); g.fill(); g.stroke();
    g.fillStyle = "#a0703c"; g.fillRect(-S * 0.06, -S * 0.36, S * 0.12, S * 0.07); g.strokeRect(-S * 0.06, -S * 0.36, S * 0.12, S * 0.07);
    g.fillStyle = "#f4ead0"; g.save(); g.rotate(0.1); g.fillRect(-S * 0.07, -S * 0.02, S * 0.14, S * 0.3); g.restore();
    g.restore();
  },
  note: (g, S, text) => {
    ink(g, 10); g.fillStyle = "#f4ead0"; g.beginPath(); g.moveTo(S * 0.1, S * 0.14); g.lineTo(S * 0.9, S * 0.1); g.lineTo(S * 0.88, S * 0.86); g.lineTo(S * 0.12, S * 0.9); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#2a3a8a"; g.textAlign = "center"; g.textBaseline = "middle";
    (text || "HELP!").split("|").forEach((l, i, a) => { g.font = `900 ${S * (i ? 0.085 : 0.16)}px "Comic Sans MS", Inter, Arial`; g.fillText(l, S * 0.5, S * (0.5 + (i - (a.length - 1) / 2) * 0.2)); });
  },
  coconut: (g, S) => {
    ink(g); g.fillStyle = "#6b4325"; g.beginPath(); g.arc(S * 0.5, S * 0.5, S * 0.36, 0, Math.PI * 2); g.fill(); g.stroke();
    g.strokeStyle = "rgba(40,25,10,0.6)"; g.lineWidth = 6; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(S * 0.5, S * 0.5, S * (0.1 + i * 0.03), i, i + 1.6); g.stroke(); }
    g.fillStyle = "#2b1a0c"; for (const [x, y] of [[0.42, 0.34], [0.56, 0.34], [0.49, 0.45]]) { g.beginPath(); g.arc(S * x, S * y, S * 0.03, 0, 7); g.fill(); }
  },
};
export const PROP_KINDS = Object.keys(DRAW);

const texCache = new Map<string, THREE.CanvasTexture>();
function propTex(kind: string, text?: string) {
  const key = kind + "|" + (text || "");
  let t = texCache.get(key);
  if (!t && kind === "leaf") { t = leafTex(true); texCache.set(key, t); }
  if (!t) {
    const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!;
    (DRAW[kind] || DRAW.coffee)(g, 512, text);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texCache.set(key, t);
  }
  return t;
}

export type PropState = { id: string; kind: string; x: number; y: number; z: number; s: number; rot: number; text?: string; t?: number };

export const Prop: React.FC<{ p: PropState }> = ({ p }) => {
  const { camera } = useThree();
  const tex = propTex(p.kind, p.text);
  const pulse = p.kind === "leaf" ? 1 + 0.1 * Math.max(0, Math.sin((p.t ?? 0) * 5.2)) ** 3 : 1;     // the leaf beats like a heart
  const q = useMemo(() => new THREE.Quaternion(), []);
  q.copy(camera.quaternion);
  return (
    <mesh position={[p.x, p.y, p.z]} quaternion={q} renderOrder={3}>
      <planeGeometry args={[p.s * pulse, p.s * pulse]} />
      <meshBasicMaterial map={tex} transparent alphaTest={0.05} toneMapped={false} side={THREE.DoubleSide}
        onUpdate={(m) => { (m as any).map = tex; }} />
    </mesh>
  );
};
