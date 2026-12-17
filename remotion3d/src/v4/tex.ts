// Small canvas-texture helpers shared by the v4 worlds (deterministic: seeded, no Math.random()).
import * as THREE from "three";

export const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
                          repeat: [number, number] = [1, 1], srgb = true): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); t.anisotropy = 8;
  return t;
}

export function tiles(base: string, line: string, n = 4, seed = 3) {
  const r = rng(seed);
  return canvasTex(1024, 1024, (g, w, h) => {
    const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = 0.92 + r() * 0.12;
      const c = new THREE.Color(base).multiplyScalar(k);
      g.fillStyle = `#${c.getHexString()}`; g.fillRect(i * s, j * s, s, s);
    }
    g.strokeStyle = line; g.lineWidth = 6;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  });
}

export function label(text: string, opts: { w?: number; h?: number; bg?: string; fg?: string; font?: string; size?: number; border?: string } = {}) {
  const w = opts.w ?? 1024, h = opts.h ?? 256;
  return canvasTex(w, h, (g) => {
    g.fillStyle = opts.bg ?? "#14324f"; g.fillRect(0, 0, w, h);
    if (opts.border) { g.strokeStyle = opts.border; g.lineWidth = h * 0.06; g.strokeRect(0, 0, w, h); }
    g.fillStyle = opts.fg ?? "#ffd23a"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `900 ${opts.size ?? h * 0.55}px ${opts.font ?? "Inter, Arial, sans-serif"}`;
    g.fillText(text, w / 2, h / 2 + h * 0.03);
  });
}
