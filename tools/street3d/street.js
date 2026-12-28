// Procedural snowy old-European street built from InstancedMesh copies (step 1: flat colours, even grey dusk light).
// Units: metres. The street follows a centreline with gentle turns; every few turns a square with a huge fir sits
// on the OUTER side of the turn, on the line of the incoming lane, so it is seen straight ahead while driving.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Inst } from './inst.js';
import { triplanar } from './pbr.js';

export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const UP = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- centreline
export function makePath(R, opt = {}) {
  const segs = []; let total = 0; const L = opt.length || 1400;
  segs.push({ len: 70, turn: 0 });
  let k = 0;
  while (total < L) {
    const straight = 60 + R() * 50; segs.push({ len: straight, turn: 0 });
    const sgn = (k % 2 ? 1 : -1) * (R() < 0.2 ? -1 : 1);
    segs.push({ len: 42, turn: sgn * (0.42 + R() * 0.2), square: k % 3 === 1 });
    total = segs.reduce((a, b) => a + b.len, 0); k++;
  }
  segs.push({ len: 80, turn: 0 });
  const P = [], T = [], RT = []; let h = 0, x = 0, z = 0, s = 0; const turns = [];
  for (const g of segs) {
    if (g.turn) turns.push({ s0: s, s1: s + g.len, turn: g.turn, square: g.square });
    for (let i = 0; i < g.len; i++) {
      const d = new THREE.Vector3(Math.sin(h), 0, -Math.cos(h));
      P.push(new THREE.Vector3(x, 0, z)); T.push(d.clone()); RT.push(new THREE.Vector3(-d.z, 0, d.x));
      h += g.turn / g.len; x += d.x; z += d.z; s++;
    }
  }
  const n = P.length;
  const at = (q) => { const i = Math.max(0, Math.min(n - 2, Math.floor(q))); const f = Math.min(1, Math.max(0, q - i));
    return { p: P[i].clone().lerp(P[i + 1], f), t: T[i].clone().lerp(T[i + 1], f).normalize(), r: RT[i].clone().lerp(RT[i + 1], f).normalize() }; };
  return { P, T, RT, n, at, turns, length: n };
}

// frame for an object standing at centreline station s, lateral offset off (+ = right), facing direction
export function frame(path, s, off, face = 'street', y = 0) {
  const a = path.at(s); const pos = a.p.clone().addScaledVector(a.r, off); pos.y = y;
  let z;  // local +z = facing direction
  if (face === 'street') z = a.r.clone().multiplyScalar(off > 0 ? -1 : 1);
  else if (face === 'fwd') z = a.t.clone(); else if (face === 'back') z = a.t.clone().negate(); else z = face.clone();
  const x = new THREE.Vector3().crossVectors(UP, z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, UP, z); m.setPosition(pos); return m;
}

// ---------------------------------------------------------------- shared unit geometries
function prismGeo() {   // gable roof: ridge along x, unit width/height/depth, eaves at z=+-0.5, base y=0
  const g = new THREE.BufferGeometry();
  const v = [-0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 1, 0, -0.5, 0, -0.5, 0.5, 0, -0.5];
  const idx = [0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2, 0, 3, 4, 1, 5, 2, 0, 4, 5, 0, 5, 1];
  const pos = []; for (const i of idx) pos.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
function textTex(word, bg, fg) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 256); x.strokeStyle = fg; x.lineWidth = 10; x.strokeRect(14, 14, 996, 228);
  x.fillStyle = fg; x.font = 'bold 150px "DejaVu Serif", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(word, 512, 136, 940); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function stripeTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#f1ece2'; x.fillRect(i * 32, 0, 32, 16); }
  for (let i = 0; i < 8; i += 2) { x.fillStyle = '#ffffff'; x.fillRect(i * 32, 0, 32, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function awningTex() {   // white/cream stripes; the per-instance colour tints the coloured stripes
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#fbf3e4'; x.fillRect(i * 32, 0, 32, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const WORDS = ['ПЕКАРНЯ', 'КНИГИ', 'КОФЕ', 'ИГРУШКИ', 'ЧАЙ', 'ЦВЕТЫ'];
const FACADES = ['#d9b98a', '#c9d2b0', '#e2b4a0', '#efe2c6', '#b9cad6', '#d7c4d8', '#e8cf9a', '#c8b8a4', '#a9c2b3', '#e6d8b8'];
const AWN = ['#b3333a', '#2f6e4e', '#2e5a8c', '#c7832e', '#7a3f6e', '#a8553a'];
const CARS = ['#7d2a2a', '#2a4a6e', '#3d5c3a', '#b8a27a', '#5a5f66', '#8a6a3a', '#2f3e52'];

// ---------------------------------------------------------------- street builder
export function buildStreet(scene, opt = {}) {
  const R = rng(opt.seed || 27); const path = makePath(R, opt); const I = new Inst();
  const lam = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
  const M = {
    wall: lam(0xffffff), snow: lam(0xf4f6fa), trim: lam(0xffffff), glass: lam(0x39485a), lit: lam(0x000000, { emissive: 0xffd9a0, emissiveIntensity: 1 }),
    frame: lam(0xf0ece4), roof: lam(0x6b4e44), dark: lam(0x2a2d33), wood: lam(0x6e4a32), metal: lam(0x2b2e33),
    lamp: lam(0x000000, { emissive: 0xffe2a8 }), fir: lam(0x2f5d3f), fir2: lam(0x3d7050), car: lam(0xffffff), tyre: lam(0x1e2024),
    head: lam(0x000000, { emissive: 0xfff3d6 }), bulb: new THREE.MeshBasicMaterial({ color: 0xffffff }), star: lam(0x000000, { emissive: 0xffd35a }),
    awn: lam(0xffffff, { map: awningTex() }), vitr: lam(0x000000, { emissive: 0xffcf8a, emissiveIntensity: 0.85 }), door: lam(0xffffff),
    pave: lam(0xdfe3e8), trunk: lam(0x5a3d2a),
  };
  const P = opt.pbr;
  if (P) {   // step 2: real materials (procedural textures from textures.js, triplanar on instanced boxes)
    M.wall = triplanar(P.plaster, 3.0, { env: 0.4 }); M.brick = triplanar(P.brick, 2.0, { env: 0.4 }); M.stoneF = triplanar(P.stone, 3.0, { env: 0.4 });
    M.snow = triplanar(P.snow, 2.0, { env: 0.8 }); M.wood = triplanar(P.wood, 1.0, { env: 0.5 }); M.trim = triplanar(P.plaster, 1.5, { env: 0.4 });
    M.roof = triplanar(P.stone, 1.2, { env: 0.4 }); M.door = triplanar(P.wood, 0.8, { env: 0.5 });
    M.glass = new THREE.MeshStandardMaterial({ color: 0x24303c, roughness: 0.05, metalness: 0.0, envMapIntensity: 1.5 });
    M.car = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.08 });
    M.metal = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.45, metalness: 0.8 }); M.tyre = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.85 });
    M.fir = new THREE.MeshStandardMaterial({ color: 0x2b5a3c, roughness: 0.9 }); M.pave = triplanar(P.stone, 1.5, { env: 0.4 });
  }
  const G = { box: new THREE.BoxGeometry(1, 1, 1), prism: prismGeo(), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 12), cone: new THREE.ConeGeometry(0.5, 1, 10),
    sph: new THREE.SphereGeometry(0.5, 10, 8), sphLo: new THREE.SphereGeometry(0.5, 7, 5), plane: new THREE.PlaneGeometry(1, 1), drift: new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2) };
  // lamp arm: curved wrought-iron hook (one tube geometry, instanced)
  const armCurve = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.9, 0), new THREE.Vector3(0, 1.0, 0.9), new THREE.Vector3(0, 0.55, 1.05));
  G.arm = new THREE.TubeGeometry(armCurve, 24, 0.035, 6); G.scroll = new THREE.TorusGeometry(0.16, 0.022, 6, 16, Math.PI * 1.5);
  // car body (rounded), dark parts (wheels + window band), snow caps, headlights
  {
    const b1 = new RoundedBoxGeometry(1.75, 0.66, 4.2, 4, 0.22).translate(0, 0.62, 0);
    const b2 = new RoundedBoxGeometry(1.58, 0.62, 2.2, 4, 0.26).translate(0, 1.16, -0.25);
    G.carBody = mergeGeometries([b1, b2]);
    const wheels = [], wg = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 16).rotateZ(Math.PI / 2);
    for (const [x, z] of [[-0.78, 1.35], [0.78, 1.35], [-0.78, -1.35], [0.78, -1.35]]) wheels.push(wg.clone().translate(x, 0.33, z));
    wheels.push(new RoundedBoxGeometry(1.6, 0.4, 2.12, 3, 0.16).translate(0, 1.14, -0.25));
    G.carDark = mergeGeometries(wheels);
    G.carSnow = mergeGeometries([new RoundedBoxGeometry(1.45, 0.2, 1.9, 3, 0.09).translate(0, 1.52, -0.28), new RoundedBoxGeometry(1.5, 0.12, 1.0, 3, 0.05).translate(0, 0.98, 1.45),
      new RoundedBoxGeometry(1.5, 0.12, 0.7, 3, 0.05).translate(0, 0.98, -1.75)]);
    G.carHead = mergeGeometries([new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12).rotateX(Math.PI / 2).translate(-0.6, 0.66, 2.1), new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12).rotateX(Math.PI / 2).translate(0.6, 0.66, 2.1)]);
  }
  const signMats = WORDS.map((w, i) => new THREE.MeshLambertMaterial({ map: textTex(w, ['#24382e', '#3a2a24', '#2b2f45', '#4a2632', '#203a3a', '#3a3324'][i], '#f3e3b8') }));
  const signMatsLit = signMats;

  // ---- squares: find tree positions first (outer side of marked turns, straight ahead of the incoming lane)
  const trees = [];
  for (const tn of path.turns) {
    if (!tn.square) continue;
    const a = path.at(tn.s0); const lane = a.p.clone().addScaledVector(a.r, 2.2);
    for (let d = 10; d < 140; d += 1) {
      const q = lane.clone().addScaledVector(a.t, d); let best = 1e9;
      for (let i = Math.floor(tn.s0); i < Math.min(path.n, tn.s1 + 60); i++) best = Math.min(best, q.distanceTo(path.P[i]));
      if (best > 17) { trees.push({ pos: q, s: tn.s0 + d * 0.7 }); break; }
    }
  }
  const nearTree = (p, r) => trees.some(t => t.pos.distanceTo(p) < r);

  // ---- ground: road, curbs, snowy sidewalks (ribbons following the path)
  const ribbon = (o0, o1, y0, y1, mat) => {
    const pos = [], idx = [];
    for (let i = 0; i < path.n; i += 2) {
      const a = path.P[i], r = path.RT[i];
      const A = a.clone().addScaledVector(r, o0), B = a.clone().addScaledVector(r, o1); pos.push(A.x, y0, A.z, B.x, y1, B.z);
    }
    const n = pos.length / 6;
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const uv = []; for (let i = 0; i < n; i++) uv.push(0, i * 2 / 10, 1, i * 2 / 10);   // u across, v along (10 m per tile)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.material.side = THREE.DoubleSide; scene.add(m); return m;
  };
  ribbon(-5, 5, 0, 0, P ? new THREE.MeshStandardMaterial({ map: P.asphalt.map, normalMap: P.asphalt.normalMap, roughnessMap: P.asphalt.roughnessMap, roughness: 1, envMapIntensity: 0.9 }) : lam(0x8e939b));   // asphalt: grain, cracks, ruts, slush, worn line
  if (!P) { for (const o of [-2.6, -1.0, 1.0, 2.6]) ribbon(o - 0.35, o + 0.35, 0.005, 0.005, lam(0x6f747c)); ribbon(-0.08, 0.08, 0.006, 0.006, lam(0xb9bdc4)); }   // flat-step tracks
  for (const sd of [-1, 1]) { ribbon(sd * 5, sd * 5, 0, 0.16, P ? M.stoneF : lam(0x9aa0a8)); ribbon(sd * 5, sd * 9, 0.16, 0.16, P ? M.snow : lam(0xe4e8ee)); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), P ? M.snow : lam(0xe9edf2)); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);

  // ---- buildings
  let shopIdx = 0, nb = 0;
  for (const sd of [-1, 1]) {
    let s = 2;
    while (s < path.n - 12) {
      const W = 8 + Math.floor(R() * 6); const sc = s + W / 2; const a = path.at(sc);
      const facadePos = a.p.clone().addScaledVector(a.r, sd * 9);
      let skip = nearTree(facadePos, 26);
      for (const tn of path.turns) if (sc > tn.s0 - 6 && sc < tn.s1 + 6 && Math.sign(tn.turn) === sd) skip = skip || R() < 0.0;   // inner side ok
      if (!skip) { building(frame(path, sc, sd * 9, 'street'), W, R, I, G, M, signMats, shopIdx++); nb++; }
      s += W + (R() < 0.12 ? 3 : 0.0);
    }
  }
  // ---- street furniture
  for (const sd of [-1, 1]) {
    for (let s = (sd > 0 ? 6 : 16); s < path.n - 6; s += 20) {           // wrought-iron lamps, arm over the road
      const a = path.at(s); if (nearTree(a.p.clone().addScaledVector(a.r, sd * 5.6), 12)) continue;
      const F = frame(path, s, sd * 5.6, 'street');
      I.add('lampbase', G.cyl, M.metal, F, [0, 0.3, 0], [0.32, 0.6, 0.32]);
      I.add('lamppost', G.cyl, M.metal, F, [0, 2.4, 0], [0.12, 4.2, 0.12]);
      I.add('lamparm', G.arm, M.metal, F, [0, 4.4, 0], [1.1, 1.1, 1.1]);
      I.add('lampscroll', G.scroll, M.metal, F, [0, 4.75, 0.3], [1, 1, 1], [0, Math.PI / 2, 0]);
      I.add('lampglass', G.cyl, M.lamp, F, [0, 4.5, 1.15], [0.28, 0.42, 0.28]);
      I.add('lamptop', G.cone, M.metal, F, [0, 4.82, 1.15], [0.46, 0.26, 0.46]);
      I.add('lampsnow', G.cone, M.snow, F, [0, 4.9, 1.15], [0.36, 0.14, 0.36]);
      I.add('lampfin', G.sph, M.metal, F, [0, 5.0, 1.15], [0.08, 0.08, 0.08]);
    }
    for (let s = 3; s < path.n - 3; s += 1.7) {                            // snowdrifts along the curb
      const a = path.at(s); if (nearTree(a.p.clone().addScaledVector(a.r, sd * 5.3), 14)) continue;
      const F = frame(path, s, sd * (5.25 + R() * 0.25), 'fwd', 0.12);
      I.add('drift', G.drift, M.snow, F, [0, 0, 0], [0.9 + R() * 0.6, 0.35 + R() * 0.35, 1.8 + R() * 1.2], [0, R() * 0.5, 0]);
    }
    for (let s = 10; s < path.n - 10; s += 7 + R() * 4) {                  // parked cars under snow caps
      if (R() < 0.35) continue; const a = path.at(s); if (nearTree(a.p.clone().addScaledVector(a.r, sd * 4), 14)) continue;
      const F = frame(path, s, sd * 4.0, sd > 0 ? 'fwd' : 'back'); const col = CARS[Math.floor(R() * CARS.length)];
      I.add('carbody', G.carBody, M.car, F, [0, 0, 0], [1, 1, 1], [0, 0, 0], col); I.add('cardark', G.carDark, M.tyre, F, [0, 0, 0]); I.add('carsnow', G.carSnow, M.snow, F, [0, 0, 0]);
      s += 4.5;
    }
  }
  for (let s = 120; s < path.n - 20; s += 150 + R() * 120) {               // rare oncoming cars, headlights on
    const F = frame(path, s, -2.1, 'back'); const col = CARS[Math.floor(R() * CARS.length)];
    I.add('carbody', G.carBody, M.car, F, [0, 0, 0], [1, 1, 1], [0, 0, 0], col); I.add('cardark', G.carDark, M.tyre, F, [0, 0, 0]);
    I.add('carsnow', G.carSnow, M.snow, F, [0, 0, 0]); I.add('carhead', G.carHead, M.head, F, [0, 0, 0]);
  }
  // ---- garlands: every 24 m, 8.5 m high, 2 m sag, 45 bulbs; every second one with a big star
  const wire = []; const BUL = ['#ff5a4f', '#ffd25a', '#59d07a', '#5aa8ff', '#fff2d0'];
  const starGeo = (() => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.42 : 1, a = Math.PI / 2 + i * Math.PI / 5; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    return new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0, -0.09); })();
  let gi = 0;
  for (let s = 12; s < path.n - 12; s += 24, gi++) {
    const a = path.at(s); const A = a.p.clone().addScaledVector(a.r, -8.8), B = a.p.clone().addScaledVector(a.r, 8.8);
    if (nearTree(A, 18) || nearTree(B, 18)) continue;
    const pt = (t) => { const p = A.clone().lerp(B, t); p.y = 8.5 - 2 * 4 * t * (1 - t); return p; };
    for (let k = 0; k < 40; k++) { const p0 = pt(k / 40), p1 = pt((k + 1) / 40); wire.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z); }
    for (let k = 0; k < 45; k++) { const p = pt((k + 0.5) / 45); I.add('bulb', G.sphLo, M.bulb, null, [p.x, p.y - 0.12, p.z], [0.16, 0.2, 0.16], [0, 0, 0], BUL[k % 5]); }
    if (gi % 2 === 0) { const p = pt(0.5); const F = frame(path, s, 0, 'fwd', 0); I.add('star', starGeo, M.star, F, [0, p.y - 0.95, 0], [0.62, 0.62, 0.62]); wire.push(p.x, p.y, p.z, p.x, p.y - 0.35, p.z); }
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x24272c })));
  // ---- squares with the huge fir
  for (const t of trees) {
    const sq = new THREE.Mesh(new THREE.CircleGeometry(16, 48), M.pave); sq.rotation.x = -Math.PI / 2; sq.position.set(t.pos.x, 0.17, t.pos.z); scene.add(sq);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 8, 40), lam(0x8f949c)); ring.rotation.x = -Math.PI / 2; ring.position.set(t.pos.x, 0.3, t.pos.z); scene.add(ring);
    bigFir(I, G, M, t.pos, 19, R);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; I.add('drift', G.drift, M.snow, null, [t.pos.x + Math.cos(a) * 12, 0.15, t.pos.z + Math.sin(a) * 12], [2.5, 0.6, 1.6], [0, a, 0]); }
  }
  const stats = I.build(scene);
  return { path, trees, stats: { ...stats, buildings: nb, garlands: gi } };
}

// one building: facade at local z=0 facing +z (street), body extends to -z
function building(F, W, R, I, G, M, signMats, si) {
  const floors = 3 + Math.floor(R() * 3), shopH = 4.4, fh = 3.3, H = shopH + floors * fh, D = 11;
  const wall = FACADES[Math.floor(R() * FACADES.length)], trim = R() < 0.5 ? '#f4efe6' : '#e2d6c2';
  if (M.brick && R() < 0.42) I.add('wallBrick', G.box, M.brick, F, [0, H / 2, -D / 2], [W, H, D], [0, 0, 0], '#ffffff');
  else I.add('wall', G.box, M.wall, F, [0, H / 2, -D / 2], [W, H, D], [0, 0, 0], wall);
  if (M.stoneF) I.add('stoneFloor', G.box, M.stoneF, F, [0, shopH / 2, 0.02], [W + 0.03, shopH, 0.06], [0, 0, 0], '#ffffff');
  I.add('plinth', G.box, M.wall, F, [0, 0.35, 0.04], [W + 0.02, 0.7, 0.1], [0, 0, 0], '#8c8378');
  // string courses between floors + snow on them
  for (let f = 0; f <= floors; f++) {
    const y = shopH + f * fh - (f === 0 ? 0.05 : 0);
    I.add('course', G.box, M.trim, F, [0, y, 0.09], [W + 0.04, f === 0 ? 0.32 : 0.16, 0.2], [0, 0, 0], trim);
    I.add('courseSnow', G.box, M.snow, F, [0, y + (f === 0 ? 0.2 : 0.12), 0.12], [W + 0.02, 0.07, 0.22]);
  }
  // cornice (stepped) + snow
  I.add('cornice', G.box, M.trim, F, [0, H + 0.12, 0.22], [W + 0.5, 0.26, 0.55], [0, 0, 0], trim);
  I.add('cornice2', G.box, M.trim, F, [0, H - 0.12, 0.12], [W + 0.3, 0.22, 0.35], [0, 0, 0], trim);
  I.add('corniceSnow', G.box, M.snow, F, [0, H + 0.3, 0.26], [W + 0.48, 0.12, 0.55]);
  // pitched roof with snow (ridge along the facade)
  const rh = 3.2 + R() * 1.4, roofCol = ['#6b4e44', '#5a5f66', '#7a4a3a', '#4f5a52'][Math.floor(R() * 4)];
  I.add('roof', G.prism, M.roof, F, [0, H + 0.24, -D / 2], [W + 0.2, rh, D + 0.6], [0, 0, 0], roofCol);
  I.add('roofSnow', G.prism, M.snow, F, [0, H + 0.42, -D / 2], [W + 0.26, rh * 0.95, (D + 0.6) * 0.93]);
  // chimneys
  const nc = 1 + Math.floor(R() * 2);
  for (let c = 0; c < nc; c++) {
    const x = (c ? 1 : -1) * W * (0.22 + R() * 0.15), z = -D * (0.3 + R() * 0.3), hgt = rh * 0.9 + 1.2;
    I.add('chimney', G.box, M.wall, F, [x, H + hgt / 2, z], [0.7, hgt, 0.6], [0, 0, 0], '#8a5a48');
    I.add('chimcap', G.box, M.dark, F, [x, H + hgt + 0.06, z], [0.86, 0.12, 0.76]);
    I.add('chimsnow', G.box, M.snow, F, [x, H + hgt + 0.17, z], [0.8, 0.12, 0.7]);
  }
  // dormers on the front slope
  const nd = Math.max(1, Math.floor(W / 4));
  for (let d = 0; d < nd; d++) {
    const x = (d - (nd - 1) / 2) * (W / nd), z = -1.9, y = H + 0.3 + rh * 0.3;
    I.add('dormer', G.box, M.wall, F, [x, y + 0.55, z], [1.3, 1.5, 1.6], [0, 0, 0], wall);
    I.add('dormerRoof', G.prism, M.roof, F, [x, y + 1.3, z - 0.05], [1.6, 0.8, 1.8], [0, Math.PI / 2, 0], roofCol);
    I.add('dormerSnow', G.prism, M.snow, F, [x, y + 1.38, z - 0.05], [1.62, 0.76, 1.7], [0, Math.PI / 2, 0]);
    win(F, I, G, M, x, y + 0.5, z + 0.81, 0.7, 1.0, trim, R);
  }
  // windows on every floor
  const nw = Math.max(2, Math.floor(W / 2.3)), step = W / nw;
  for (let f = 0; f < floors; f++) for (let w = 0; w < nw; w++)
    win(F, I, G, M, -W / 2 + step * (w + 0.5), shopH + f * fh + 1.55, 0, 1.0, 1.6, trim, R, f === 0);
  // shop: vitrine, door, awning with snow, Russian sign
  const word = si % 6, vw = W * 0.58, dx = W / 2 - 1.4;
  I.add('vitrFrame', G.box, M.wood, F, [-0.9, 1.95, 0.06], [vw + 0.3, 2.7, 0.12], [0, 0, 0], ['#3b2b22', '#24302a', '#2a2f3a'][si % 3]);
  I.add('vitrine', G.box, M.vitr, F, [-0.9, 1.98, 0.1], [vw, 2.4, 0.06]);
  for (let k = 1; k < 3; k++) I.add('vitrBar', G.box, M.wood, F, [-0.9 - vw / 2 + vw * k / 3, 1.98, 0.14], [0.08, 2.4, 0.05], [0, 0, 0], '#3b2b22');
  I.add('vitrSill', G.box, M.trim, F, [-0.9, 0.7, 0.18], [vw + 0.4, 0.1, 0.3], [0, 0, 0], trim);
  I.add('vitrSnow', G.box, M.snow, F, [-0.9, 0.79, 0.19], [vw + 0.35, 0.08, 0.27]);
  I.add('doorFrame', G.box, M.wood, F, [dx, 1.45, 0.06], [1.5, 2.9, 0.12], [0, 0, 0], '#3b2b22');
  I.add('door', G.box, M.door, F, [dx, 1.35, 0.1], [1.15, 2.6, 0.06], [0, 0, 0], AWN[(si + 2) % 6]);
  I.add('doorGlass', G.box, M.vitr, F, [dx, 1.8, 0.14], [0.7, 1.0, 0.03]);
  I.add('doorKnob', G.sph, M.star, F, [dx + 0.42, 1.25, 0.16], [0.08, 0.08, 0.08]);
  const aw = W - 0.6;
  I.add('awning', G.box, M.awn, F, [0, 3.55, 0.75], [aw, 0.08, 1.6], [0.42, 0, 0], AWN[si % 6]);
  I.add('awningSnow', G.box, M.snow, F, [0, 3.66, 0.72], [aw - 0.1, 0.1, 1.5], [0.42, 0, 0]);
  I.add('awningValance', G.box, M.awn, F, [0, 3.12, 1.5], [aw, 0.28, 0.04], [0, 0, 0], AWN[si % 6]);
  I.add('sign_' + word, G.plane, signMats[word], F, [0, 4.0, 0.13], [Math.min(W - 1, 5.2), 0.62, 1]);
  // little firs by the window
  for (const sx of [-0.9 - vw / 2 - 0.35, dx + 0.95]) {
    if (Math.abs(sx) > W / 2 - 0.2) continue;
    I.add('pot', G.cyl, M.wood, F, [sx, 0.25, 0.55], [0.5, 0.5, 0.5], [0, 0, 0], '#6a4a35');
    for (let k = 0; k < 3; k++) {
      I.add('smallFir', G.cone, M.fir, F, [sx, 0.85 + k * 0.42, 0.55], [0.9 - k * 0.24, 0.8, 0.9 - k * 0.24]);
      I.add('smallFirSnow', G.cone, M.snow, F, [sx, 1.05 + k * 0.42, 0.55], [0.45 - k * 0.12, 0.38, 0.45 - k * 0.12]);
    }
  }
}

// window: surround (наличник) with pediment, frame, glass (some lit), cross mullions, sill, snow on sill + pediment
function win(F, I, G, M, x, y, z, w, h, trim, R, balcony = false) {
  I.add('surround', G.box, M.trim, F, [x, y, z + 0.03], [w + 0.36, h + 0.36, 0.06], [0, 0, 0], trim);
  I.add('pediment', G.box, M.trim, F, [x, y + h / 2 + 0.28, z + 0.07], [w + 0.6, 0.14, 0.16], [0, 0, 0], trim);
  I.add('pedSnow', G.box, M.snow, F, [x, y + h / 2 + 0.39, z + 0.08], [w + 0.56, 0.07, 0.17]);
  I.add('wframe', G.box, M.frame, F, [x, y, z + 0.07], [w + 0.08, h + 0.08, 0.04]);
  I.add(R() < 0.33 ? 'glassLit' : 'glass', G.box, R() < 0.33 ? M.lit : M.glass, F, [x, y, z + 0.09], [w - 0.06, h - 0.06, 0.02]);
  I.add('mullV', G.box, M.frame, F, [x, y, z + 0.11], [0.05, h - 0.06, 0.02]);
  I.add('mullH', G.box, M.frame, F, [x, y + h * 0.18, z + 0.11], [w - 0.06, 0.05, 0.02]);
  I.add('sill', G.box, M.trim, F, [x, y - h / 2 - 0.12, z + 0.12], [w + 0.5, 0.09, 0.26], [0, 0, 0], trim);
  I.add('sillSnow', G.box, M.snow, F, [x, y - h / 2 - 0.04, z + 0.13], [w + 0.44, 0.08, 0.24]);
}

// huge fir on the square: stacked cone tiers + snow + garland spiral + star
function bigFir(I, G, M, p, H, R) {
  I.add('firTrunk', G.cyl, M.trunk, null, [p.x, 1.2, p.z], [1.0, 2.4, 1.0]);
  const tiers = 9;
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers, r = (1 - t) * 6.2 + 0.6, y = 2 + t * (H - 3);
    I.add('firTier', G.cone, M.fir, null, [p.x, y + 1.4, p.z], [r * 2, 3.4, r * 2], [0, k * 0.7, 0]);
    I.add('firTierSnow', G.cone, M.snow, null, [p.x, y + 1.95, p.z], [r * 1.1, 1.5, r * 1.1], [0, k * 0.7, 0]);
  }
  const BUL = ['#ff5a4f', '#ffd25a', '#59d07a', '#5aa8ff', '#fff2d0'];
  for (let i = 0; i < 260; i++) {
    const t = i / 260, a = t * Math.PI * 2 * 9, y = 2.3 + t * (H - 3.5), r = (1 - (y - 2) / (H - 3)) * 6.4 + 0.5;
    I.add('firBulb', G.sphLo, M.bulb, null, [p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r], [0.32, 0.32, 0.32], [0, 0, 0], BUL[i % 5]);
  }
  I.add('firStar', G.sph, M.star, null, [p.x, H + 0.6, p.z], [1.4, 1.4, 1.4]);
}
