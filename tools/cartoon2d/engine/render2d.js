// EARTHBALL 2D renderer: draws one frame of an eb4 director timeline (timeline.json) in the approved 2D style.
// eb4 decides timing, positions, acting, lip-sync and camera in 3D world units; here every ball, prop and world layer is
// projected through that camera and drawn as an illustration (2.5D layers: sky -> wall plane -> floor -> depth-sorted
// billboards and balls -> FX -> captions). window.setFrame(f) then the page is screenshotted.
import { WORLDS, PROPS, ROCKETS, EXTRA_PATTERNS, PLATE_URLS } from './worlds.js';

const Q = new URLSearchParams(location.search);
const TL = await (await fetch(Q.get('tl'))).json();
const W = TL.w, H = TL.h, root = document.getElementById('root');
root.setAttribute('width', W); root.setAttribute('height', H); root.setAttribute('viewBox', `0 0 ${W} ${H}`);
const EXPR = { normal: ['normal'], happy: ['happy'], angry: ['angry'], sad: ['sad'], scared: ['scared'], surprised: ['surprised'], shock: ['surprised', { sweat: 1 }],
  smug: ['smug'], sleepy: ['sleepy'], crying: ['sad', { tears: 1 }], closed: ['normal', { lid: 1 }], love: ['happy'], worried: ['scared', { sweat: 1 }],
  determined: ['determined'], yawn: ['surprised', { lid: 0.5 }] };
const HAND = { it: '#159a4e', fr: '#23409a', us: '#283f8f', gb: '#23409a', jp: '#c8202e', es: '#c8202e', gr: '#2a63b8', de: '#1d1d1d' };

// ---------------------------------------------------------------- camera
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function makeCam(c, shx, shy) {
  const P = [c[0], c[1], c[2]], f = norm(sub([c[3], c[4], c[5]], P)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  // 2D framing: eb4's close shots (fov ~32) are tuned for 3D balls; the inked 2D balls read better with a bit more air
  const fov = c[6] + Math.max(0, 40 - c[6]) * 0.8, fpx = (H / 2) / Math.tan(fov * Math.PI / 360);
  const cam = { P, f, W, H, fpx, yaw: Math.atan2(f[0], -f[2]), pitch: Math.asin(f[1]), zNear: P[2] - 0.6 };
  cam.p = (X) => { const d = sub(X, P), zc = Math.max(0.05, dot(d, f)); return [W / 2 + dot(d, r) / zc * fpx + shx, H / 2 - dot(d, u) / zc * fpx + shy, zc, fpx / zc]; };
  const clipZ = (q) => { const d = sub(q, P); const zc = dot(d, f); if (zc >= 0.35) return q; const k = (0.35 - zc) / Math.max(1e-3, -f[2]); return [q[0], q[1], q[2] - k]; };
  cam.quad = (pts, fill, lw = 3) => `<path d="M${pts.map(q => cam.p(clipZ(q)).slice(0, 2).map(v => v.toFixed(1)).join(' ')).join(' L')} Z" fill="${fill}" ${lw ? `stroke="#17100c" stroke-width="${lw}"` : ''} stroke-linejoin="round"/>`;
  cam.line = (a, b, lw = 2) => { const A = cam.p(clipZ(a)), B = cam.p(clipZ(b)); return `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#17100c" stroke-width="${lw}" opacity="0.55"/>`; };
  cam.hz = cam.p([P[0] + f[0] * 4000, 0, P[2] + f[2] * 4000])[1];   // screen y of the horizon
  cam.ground = (fill) => { const hz = cam.p([P[0] + f[0] * 4000, 0, P[2] + f[2] * 4000])[1]; const y = Math.max(-50, Math.min(H, hz)); return `<rect x="-50" y="${y.toFixed(1)}" width="${W + 100}" height="${H - y + 60}" fill="${fill}"/>`; };
  cam.disc = (cx, cz, rr, fill, lw = 3) => { const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; pts.push([cx + Math.cos(a) * rr, 0.003, cz + Math.sin(a) * rr]); } return cam.quad(pts, fill, lw); };
  return cam;
}
// upright illustrated plane at z = wall.z: affine map of the art through three projected corners
function wallLayer(cam, wl) {
  const s = wl.w / wl.AW, x0 = wl.x0 - wl.w / 2, top = wl.AH * s;
  const TL_ = cam.p([x0, top, wl.z]), TR = cam.p([x0 + wl.w, top, wl.z]), BL = cam.p([x0, 0, wl.z]);
  const m = [(TR[0] - TL_[0]) / wl.AW, (TR[1] - TL_[1]) / wl.AW, (BL[0] - TL_[0]) / wl.AH, (BL[1] - TL_[1]) / wl.AH, TL_[0], TL_[1]].map(v => v.toFixed(4));
  return `<g transform="matrix(${m.join(' ')})">${wl.art}</g>`;
}
// billboard at a world point (bottom-centre), art in cm
function billboard(cam, kind, x, y, z, s = 1, extra = '') {
  const art = PROPS[kind]; if (!art) return null; const p = cam.p([x, y, z]); const k = p[3] / 100 * s;
  return { z: p[2], svg: `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${k.toFixed(4)})">${extra}${art()}</g>` };
}
function shadow(cam, x, z, rr, lift = 0) {
  const a = cam.p([x - rr, 0.002, z]), b = cam.p([x + rr, 0.002, z]), c = cam.p([x, 0.002, z - rr * 0.6]), d = cam.p([x, 0.002, z + rr * 0.6]);
  const cx = (a[0] + b[0]) / 2, cy = (c[1] + d[1]) / 2, rx = Math.abs(b[0] - a[0]) / 2, ry = Math.max(2, Math.abs(d[1] - c[1]) / 2), o = 0.32 / (1 + lift * 2);
  return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="#1b1030" opacity="${o.toFixed(2)}"/>`;
}
function flameAt(cam, x, y, z, s, t) {   // exhaust flame + smoke puffs under a climbing rocket
  const p = cam.p([x, y, z]), k = p[3] / 100 * s, fl = 1 + 0.18 * Math.sin(t * 40);
  return `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${k.toFixed(4)})"><path d="M-46 0 Q-30 ${120 * fl} 0 ${210 * fl} Q30 ${120 * fl} 46 0 Z" fill="#ff9a2a" stroke="#17100c" stroke-width="7"/><path d="M-26 0 Q-14 ${80 * fl} 0 ${140 * fl} Q14 ${80 * fl} 26 0 Z" fill="#ffe36a"/>` +
    [0, 1, 2, 3].map(i => `<circle cx="${(i - 1.5) * 50}" cy="${200 + i * 30}" r="${50 + i * 10}" fill="#eef0f4" stroke="#17100c" stroke-width="6" opacity="0.9"/>`).join('') + `</g>`;
}

// ---------------------------------------------------------------- captions (comic, word-by-word highlight)
function caption(f) {
  const cap = TL.caps.find(c => f >= c.f0 && f < c.f1); if (!cap) return '';
  const fs = 66, words = cap.words, gap = 20; let widths = words.map(([w]) => w.length * fs * 0.55 + 14), tot = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  let x = W / 2 - tot / 2, s = '';
  words.forEach(([w, a], i) => { const on = f >= a, pop = on && f - a < 5 ? 1.08 : 1, cx = x + widths[i] / 2;
    s += `<text x="${cx}" y="${H - 80}" transform="translate(${cx} ${H - 100}) scale(${pop}) translate(${-cx} ${-(H - 100)})" font-family="Arial Black, Arial" font-weight="900" font-size="${fs}" text-anchor="middle" fill="${on ? '#ffd23a' : '#ffffff'}" stroke="#000" stroke-width="12" paint-order="stroke" stroke-linejoin="round">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
    x += widths[i] + gap; });
  return s;
}

function sceneSVG(f, t, push = 0) {
  const sc = [...TL.scenes].reverse().find(s => f >= s.f0) || TL.scenes[0]; const world = WORLDS[sc.world] || WORLDS.launchfield;
  const sh = TL.shakes.find(([a, b]) => f >= a && f < b); const amp = sh ? sh[2] * 40 * (1 - (f - sh[0]) / Math.max(1, sh[1] - sh[0])) : 0;
  const c = TL.cam[f].slice(); if (push) c[6] = c[6] * (1 - push);
  const cam = makeCam(c, Math.sin(t * 87) * amp, Math.cos(t * 71) * amp);
  const items = [];
  for (const sc2 of world.scenery) { const b = billboard(cam, sc2.kind, sc2.x, sc2.y || 0, sc2.z, sc2.s || 1); if (b) items.push(b); }
  for (const p of TL.props) { const v = p.tr[f]; if (!v) continue;
    if (f - sc.f0 <= 1 && f > 0 && sc.f0 > 0 && p.tr[sc.f0 - 1] && !p.tr[f + 2]) continue;   // removed at the cut: no 1-frame leftover in the new scene
    const prev = p.tr[Math.max(0, f - 3)], climbing = ROCKETS.has(p.kind) && prev && v[1] - prev[1] > 0.02;
    const b = billboard(cam, p.kind, v[0], v[1], v[2], v[3]); if (!b) continue;
    if (climbing) b.svg = flameAt(cam, v[0], v[1], v[2], v[3], t) + b.svg;
    if (v[1] < 0.6) b.svg = shadow(cam, v[0], v[2], 0.9 * v[3], v[1]) + b.svg;
    items.push(b); }
  let subj = Infinity;
  for (const [name, arr] of Object.entries(TL.st)) {
    const v = arr[f]; if (!v) continue;
    const [x, y, z, turn, tilt, sq, r, ei, blink, vi, lx, ly] = v, emo = TL.emos[ei], vis = TL.vis[vi];
    const pc = cam.p([x, y + r * sq, z]), R = r * pc[3]; if (pc[2] < 0.3) continue;
    if (pc[0] > -R && pc[0] < W + R) subj = Math.min(subj, pc[2]);
    const [expr, ex] = EXPR[emo] || ['normal']; const flag = TL.chars[name].flag;
    const look = Math.max(-1, Math.min(1, Math.sin(turn) * 1.8 + lx * 0.6));
    const ball = ballPro({ cx: pc[0], cy: pc[1], r: R, flag, look, expr, vis, rim: world.light.rim, rimDir: world.light.dir, sx: 1 / Math.sqrt(sq), sy: sq,
      tilt: -tilt * 57.3, blink, hands: [0, 0], handCol: HAND[flag] || '#ffffff', mouthOpen: 0.6, t, ...(ex || {}) });
    items.push({ z: pc[2], svg: shadow(cam, x, z, r * 1.05, y) + ball });
  }
  items.sort((a, b) => b.z - a.z);
  // depth of field on close shots (approved face-off look): everything well behind the subject is softly blurred
  const dof = c[6] < 38 && subj < Infinity ? Math.min(4.5, (38 - c[6]) * 0.75) : 0;
  let back = world.sky(cam) + wallLayer(cam, world.wall) + world.floor(cam), front = '';
  for (const it of items) { if (dof && it.z > subj + 1.4) back += it.svg; else front += it.svg; }
  if (dof) back = `<filter id="dof" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${dof.toFixed(2)}"/></filter><g filter="url(#dof)">${back}</g>`;
  return back + front;
}

// painted plates must be decoded before a frame is captured
await Promise.all(PLATE_URLS.map(u => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = u; })));
const settle = () => Promise.all([...root.querySelectorAll('image')].map(i => (i.decode ? i.decode().catch(() => {}) : null)));
window.setFrame = async (f) => {
  uid = 1000; const t = f / TL.fps;
  const card = (TL.cards || []).find(([a, b]) => f >= a && f < b), blk = (TL.black || []).find(([a, b]) => f >= a && f < b && !card);
  let svg = PATTERNS + EXTRA_PATTERNS;
  if (card) {   // animated end card: the final scene keeps living behind (slow push, soft blur, darkened), title bounces in
    const k = (f - card[0]) / Math.max(1, card[1] - card[0]), fs = Math.max(0, card[0] - 1);
    svg += `<filter id="cardblur"><feGaussianBlur stdDeviation="5"/></filter><g filter="url(#cardblur)">${sceneSVG(fs, t, 0.12 * k)}</g>`;
    svg += `<rect width="${W}" height="${H}" fill="#0b0b20" opacity="0.45"/>`;
    const pop = Math.min(1, k * 6), sc = 0.6 + 0.4 * (1 - Math.pow(1 - pop, 3)) + 0.06 * Math.sin(pop * Math.PI) + 0.015 * Math.sin(t * 6);
    const words = card[2].replace(/&/g, '&amp;').split(' '), half = Math.ceil(words.length / 2), lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')];
    svg += `<g transform="translate(${W / 2} ${H / 2}) scale(${sc.toFixed(3)}) rotate(${(-3 + Math.sin(t * 3)).toFixed(2)})">` +
      lines.map((l, i) => `<text x="0" y="${-30 + i * 130}" font-family="Arial Black, Arial" font-weight="900" font-size="118" text-anchor="middle" fill="${i ? '#ffffff' : '#ffd23a'}" stroke="#17100c" stroke-width="18" paint-order="stroke" stroke-linejoin="round">${l}</text>`).join('') + `</g>`;
    root.innerHTML = svg; await settle(); return;
  }
  svg += sceneSVG(f, t);
  if (TL.flashes.find(([a, b]) => f >= a && f < b)) svg += `<rect width="${W}" height="${H}" fill="#fff" opacity="0.85"/>`;
  svg += caption(f);
  if (blk) svg += `<rect width="${W}" height="${H}" fill="#0b0b12"/>`;
  root.innerHTML = svg; await settle();
};
window.NF = TL.n; await window.setFrame(0); window.READY = true;
