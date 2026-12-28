// 1940s-style step-side pickup (no brands/emblems): smooth curved surfaces, rear view is the hero angle.
// Local frame: +z = front, +x = right side of the truck (viewer behind sees +x on the right), y up, ground y=0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const smooth = (g, tol = 1e-4) => { g.deleteAttribute('normal'); if (g.attributes.uv) g.deleteAttribute('uv'); const m = mergeVertices(g, tol); m.computeVertexNormals(); return m; };

function plateTex(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#f2efe4'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#1d1d1d'; x.lineWidth = 12; x.strokeRect(10, 10, 492, 236);
  x.fillStyle = '#1d1d1d'; x.font = 'bold 120px "DejaVu Sans Mono", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 132, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function roundRectPath3(w, h, r, z) {   // closed 3D path in the xy plane (for stamped frames, chrome surrounds)
  const pts = roundRect(w, h, r).getSpacedPoints(120).map(p => new THREE.Vector3(p.x, p.y, z));
  return new THREE.CatmullRomCurve3(pts, true);
}
// teardrop fender shell: upper half of a sphere, front round, tail stretched back and dropping
function fenderGeo(rx, ry, rz, tail = 1.7, drop = 0.45) {
  const g = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (z < 0) { const k = -z; z = -k * tail; y = y * (1 - drop * k * k); }
    p.setXYZ(i, x * rx, y * ry, z * rz);
  }
  return smooth(g);
}
// fender liner: closes the open underside/inside visually (dark), same footprint, slightly smaller
function linerGeo(rx, ry, rz, tail, drop) { const g = fenderGeo(rx * 0.97, ry * 0.97, rz * 0.97, tail, drop); return g; }
function lathe(profile, seg = 32) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg); }

export function buildPickup(opt = {}) {
  const g = new THREE.Group(); g.name = 'pickup';
  const L = (c, e = {}) => new THREE.MeshLambertMaterial({ color: c, ...e });
  const M = {
    body: L(opt.color || 0xa8262c), bodyIn: L(0x6a171b, { side: THREE.BackSide }), chrome: L(0xd9dee4), dark: L(0x1d1f23), glass: L(0x2c3a48),
    tyre: L(0x1b1c1f), white: L(0xf1f0ea), rim: L(0xe8e0c8), wood: L(0x9a6a3e), wood2: L(0x7d5230), red: L(0x000000, { emissive: 0xe0242c }),
    head: L(0x000000, { emissive: 0xfff1cf }), fir: L(0x2c5a3a), fir2: L(0x3e7a4c), firDark: L(0x1f4630), bow: L(0xc8202a), bulb: new THREE.MeshBasicMaterial({ color: 0xffffff }) /* basic: instance colours show */,
    star: L(0x000000, { emissive: 0xffd04a }), trunk: L(0x5a3d2a), floor: L(0x6e4a2e),
  };
  M.bodyShell = L(opt.color || 0xa8262c, { side: THREE.DoubleSide });
  if (opt.pbr) {   // step 2: clearcoat enamel with salt + chips, mirror chrome, grained wood
    M.body = opt.pbr.paint; M.bodyShell = opt.pbr.paintDouble; M.chrome = opt.pbr.chrome; M.wood = opt.pbr.wood; M.wood2 = opt.pbr.wood2; M.floor = opt.pbr.wood2;
    M.tyre = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.8 }); M.white = new THREE.MeshStandardMaterial({ color: 0xf0efe8, roughness: 0.6 });
    M.glass = new THREE.MeshStandardMaterial({ color: 0x1c2630, roughness: 0.03, envMapIntensity: 1.6 }); M.rim = new THREE.MeshPhysicalMaterial({ color: 0xe8e0c8, roughness: 0.3, clearcoat: 1 });
  }
  const add = (geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scl); g.add(m); return m; };

  // ---------------- wheels: tyre (lathe, rounded), white-wall ring, cream rim, chrome hubcap
  const WR = 0.39, WZF = 1.42, WZR = -1.6, WX = 0.76;
  const tyreGeo = lathe([[0.25, -0.11], [0.33, -0.115], [0.37, -0.1], [0.39, -0.06], [0.392, 0], [0.39, 0.06], [0.37, 0.1], [0.33, 0.115], [0.25, 0.11]], 40);
  const tyreIn = new THREE.CylinderGeometry(0.25, 0.25, 0.22, 32, 1, true);
  const ring = new THREE.TorusGeometry(0.31, 0.022, 8, 40);
  const rimGeo = new THREE.CylinderGeometry(0.235, 0.235, 0.16, 32);
  const hub = lathe([[0.0, 0.0], [0.12, 0.0], [0.13, 0.02], [0.1, 0.06], [0.05, 0.08], [0, 0.085]], 32);
  for (const [x, z] of [[WX, WZF], [-WX, WZF], [WX, WZR], [-WX, WZR]]) {
    const s = Math.sign(x);
    add(tyreGeo, M.tyre, [x, WR, z], [0, 0, Math.PI / 2]); add(tyreIn, M.tyre, [x, WR, z], [0, 0, Math.PI / 2]);
    add(rimGeo, M.rim, [x, WR, z], [0, 0, Math.PI / 2]);
    add(ring, M.white, [x + s * 0.112, WR, z], [0, Math.PI / 2, 0]);
    add(hub, M.chrome, [x + s * 0.08, WR, z], [0, 0, -s * Math.PI / 2]);
  }
  // ---------------- chassis + running boards
  add(new THREE.BoxGeometry(0.9, 0.16, 4.3), M.dark, [0, 0.5, -0.15]);
  for (const s of [-1, 1]) add(new RoundedBoxGeometry(0.24, 0.05, 1.5, 3, 0.02), M.dark, [s * 0.88, 0.52, -0.3]);

  // ---------------- cab: side profile extruded across, rounded by bevel, crowned roof, smooth normals
  const CW = 1.42, CB = 0.07;   // width without bevel, bevel
  const prof = new THREE.Shape();
  prof.moveTo(-0.55, 0.6); prof.lineTo(0.55, 0.6); prof.lineTo(0.55, 1.12);
  prof.lineTo(0.42, 1.66); prof.quadraticCurveTo(0.33, 1.9, 0.05, 1.93); prof.lineTo(-0.3, 1.93);
  prof.quadraticCurveTo(-0.55, 1.92, -0.56, 1.62); prof.lineTo(-0.55, 0.6);
  let cab = new THREE.ExtrudeGeometry(prof, { depth: CW, bevelEnabled: true, bevelSize: CB, bevelThickness: CB, bevelSegments: 5, curveSegments: 24, steps: 6 });
  cab.translate(0, 0, -CW / 2); cab.rotateY(-Math.PI / 2);   // shape x -> world z, extrude -> world x (proper rotation, no mirroring)
  { const p = cab.attributes.position; const hw = CW / 2 + CB;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (y > 1.45) p.setY(i, y - 0.13 * (x / hw) ** 2 * ((y - 1.45) / 0.55)); } }
  cab = smooth(cab, 1e-3); add(cab, M.body);
  // rear window (on the vertical back face) with chrome-ish dark rubber surround
  const back = -0.55 - CB - 0.004;
  add(new THREE.ShapeGeometry(roundRect(0.98, 0.3, 0.1), 12), M.dark, [0, 1.42, back - 0.001], [0, Math.PI, 0], [1.06, 1.16, 1]);
  add(new THREE.ShapeGeometry(roundRect(0.98, 0.3, 0.1), 12), M.glass, [0, 1.42, back - 0.004], [0, Math.PI, 0]);
  // side windows (door glass + small rear quarter), door seams, handles
  for (const s of [-1, 1]) {
    const sx = s * (CW / 2 + CB + 0.004);
    const k = -s;   // rotY(+-90deg) maps shape-x to -+world z: mirror the outline on the right side so the slanted edge stays at the front
    const sw = new THREE.Shape(); sw.moveTo(k * -0.44, 1.2); sw.lineTo(k * 0.3, 1.2); sw.lineTo(k * 0.38, 1.24); sw.lineTo(k * 0.3, 1.6); sw.quadraticCurveTo(k * 0.25, 1.68, k * 0.12, 1.69); sw.lineTo(k * -0.36, 1.69); sw.quadraticCurveTo(k * -0.44, 1.68, k * -0.45, 1.6); sw.lineTo(k * -0.44, 1.2);
    const swg = new THREE.ShapeGeometry(sw, 12);
    add(swg, M.dark, [sx + s * 0.001, 0, 0], [0, s * Math.PI / 2, 0], [1.04, 1, 1]);
    add(swg, M.glass, [sx + s * 0.004, 0.0, 0], [0, s * Math.PI / 2, 0]);
    // door seam: thin dark tube outline of the door
    const seam = new THREE.CatmullRomCurve3([[-0.47, 0.66], [-0.47, 1.7], [0.35, 1.7], [0.47, 1.14], [0.47, 0.66]].map(([z, y]) => new THREE.Vector3(sx + s * 0.003, y, z)));
    add(new THREE.TubeGeometry(seam, 60, 0.006, 4), M.dark);
    add(new RoundedBoxGeometry(0.03, 0.03, 0.14, 2, 0.012), M.chrome, [sx + s * 0.02, 1.1, -0.3]);
    // mirror arm + round mirror
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), M.chrome, [sx + s * 0.1, 1.55, 0.42], [0, 0, s * 1.2]);
    add(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 20), M.chrome, [sx + s * 0.2, 1.62, 0.42], [Math.PI / 2, 0, 0]);
  }
  // split windshield (two panes + centre bar), slanted
  { const a = -Math.atan2(0.13, 0.54), mid = new THREE.Vector3(0, 1.39, 0.485).add(new THREE.Vector3(0, 0.234, 0.973).multiplyScalar(CB + 0.004));
    for (const s of [-1, 1]) add(new THREE.ShapeGeometry(roundRect(0.6, 0.44, 0.06), 8), M.glass, [s * 0.33, mid.y, mid.z], [a, 0, 0]);
    add(new THREE.BoxGeometry(0.05, 0.46, 0.012), M.body, [0, mid.y, mid.z + 0.003], [a, 0, 0]); }

  // ---------------- hood: arched cross-section extruded forward, smooth; side louvers; grille
  const hood = new THREE.Shape(); hood.moveTo(-0.42, 0.82); hood.lineTo(-0.42, 0.98); hood.bezierCurveTo(-0.42, 1.12, -0.24, 1.15, 0, 1.15); hood.bezierCurveTo(0.24, 1.15, 0.42, 1.12, 0.42, 0.98); hood.lineTo(0.42, 0.82); hood.lineTo(-0.42, 0.82);
  let hg = new THREE.ExtrudeGeometry(hood, { depth: 1.45, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 28, steps: 8 });
  { const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); const t = Math.max(0, z / 1.45); p.setY(i, 0.82 + (p.getY(i) - 0.82) * (1 - 0.1 * t)); p.setX(i, p.getX(i) * (1 - 0.06 * t)); } }
  hg.translate(0, 0, 0.6); hg = smooth(hg, 1e-3); add(hg, M.body);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) add(new RoundedBoxGeometry(0.02, 0.025, 0.32, 2, 0.01), M.chrome, [s * 0.445, 0.88 + k * 0.05, 1.25]);
  // grille: dark arched recess + vertical chrome bars + chrome surround following the arch
  const gfront = 0.6 + 1.45 + 0.045;
  const gs = new THREE.Shape(); gs.moveTo(-0.32, 0.56); gs.lineTo(-0.32, 0.92); gs.bezierCurveTo(-0.32, 1.04, -0.18, 1.08, 0, 1.08); gs.bezierCurveTo(0.18, 1.08, 0.32, 1.04, 0.32, 0.92); gs.lineTo(0.32, 0.56); gs.lineTo(-0.32, 0.56);
  add(new THREE.ExtrudeGeometry(gs, { depth: 0.06, bevelEnabled: false, curveSegments: 20 }), M.dark, [0, 0, gfront - 0.06]);
  // nose panel under the hood front so the grille has body around it
  add(new RoundedBoxGeometry(0.84, 0.42, 0.08, 3, 0.03), M.body, [0, 0.74, gfront - 0.1]);
  for (let k = 0; k < 11; k++) { const x = -0.28 + k * 0.056, top = 0.56 + (1.08 - 0.56) * Math.sqrt(Math.max(0, 1 - (x / 0.34) ** 4)) - 0.03;
    add(new THREE.CylinderGeometry(0.009, 0.009, top - 0.6, 8), M.chrome, [x, 0.58 + (top - 0.6) / 2, gfront + 0.005]); }
  const gpts = gs.getSpacedPoints(80).map(p => new THREE.Vector3(p.x, p.y, gfront + 0.012));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gpts, true), 160, 0.016, 6, true), M.chrome);

  // ---------------- front fenders (teardrops) + liners + headlights in chrome buckets
  const FF = [0.32, 0.64, 0.66, 1.75, 0.5];
  const ffg = fenderGeo(...FF), ffl = linerGeo(...FF);
  for (const s of [-1, 1]) {
    add(ffg, M.bodyShell, [s * 0.64, 0.4, WZF]); add(ffl, M.bodyIn, [s * 0.64, 0.4, WZF]);
    const hx = s * 0.6, hy = 1.02, hz = 1.84;
    add(new THREE.CylinderGeometry(0.03, 0.045, 0.16, 10), M.chrome, [hx, hy - 0.12, hz - 0.03]);
    add(lathe([[0.0, -0.13], [0.06, -0.125], [0.11, -0.08], [0.13, -0.02], [0.135, 0.02], [0.128, 0.03]], 32), M.chrome, [hx, hy, hz], [Math.PI / 2, 0, 0]);
    add(new THREE.SphereGeometry(0.122, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.35), M.head, [hx, hy, hz + 0.005], [Math.PI / 2, 0, 0]);
  }
  // front bumper: curved chrome bar
  const fbPath = new THREE.CatmullRomCurve3([[-0.98, 0.42, 2.02], [-0.8, 0.42, 2.17], [0, 0.42, 2.22], [0.8, 0.42, 2.17], [0.98, 0.42, 2.02]].map(a => new THREE.Vector3(...a)));
  add(new THREE.ExtrudeGeometry(roundRect(0.05, 0.15, 0.02), { steps: 60, extrudePath: fbPath, bevelEnabled: false }), M.chrome);

  // ---------------- step-side bed: floor, sides, front panel, tailgate with stamped frame
  const BZ0 = -0.66, BZ1 = -2.52, BL = BZ0 - BZ1, BMID = (BZ0 + BZ1) / 2, BHX = 0.62;
  add(new THREE.BoxGeometry(BHX * 2, 0.05, BL), M.floor, [0, 0.8, BMID]);
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(0.06, 0.46, BL + 0.04, 4, 0.025), M.body, [s * BHX, 1.02, BMID]);
    add(new RoundedBoxGeometry(0.1, 0.035, BL + 0.08, 3, 0.015), M.body, [s * BHX, 1.26, BMID]);   // rolled top rail
  }
  add(new RoundedBoxGeometry(BHX * 2 + 0.06, 0.46, 0.06, 4, 0.025), M.body, [0, 1.02, BZ0]);
  add(new RoundedBoxGeometry(BHX * 2 + 0.06, 0.46, 0.06, 4, 0.025), M.body, [0, 1.02, BZ1]);
  const tgZ = BZ1 - 0.031;
  add(new THREE.TubeGeometry(roundRectPath3(1.08, 0.3, 0.06, tgZ - 0.012), 200, 0.016, 8, true), M.body, [0, 1.02, 0]);   // stamped frame (raised bead) on the tailgate centre
  add(new THREE.TubeGeometry(roundRectPath3(1.0, 0.24, 0.05, tgZ - 0.01), 200, 0.008, 6, true), new THREE.MeshLambertMaterial({ color: 0x8a1d22 }), [0, 1.02, 0]);
  for (const s of [-1, 1]) {   // tailgate hinges + chain hooks
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 10), M.chrome, [s * 0.5, 0.79, tgZ], [0, 0, Math.PI / 2]);
    add(new THREE.TorusGeometry(0.02, 0.006, 6, 12), M.chrome, [s * 0.66, 1.2, tgZ + 0.02]);
  }
  // rear fenders (outside the bed) + liners + round red lamps in chrome cups
  const RF = [0.25, 0.6, 0.6, 1.25, 0.35];
  const rfg = fenderGeo(...RF), rfl = linerGeo(...RF);
  for (const s of [-1, 1]) {
    add(rfg, M.bodyShell, [s * 0.8, 0.4, WZR]); add(rfl, M.bodyIn, [s * 0.8, 0.4, WZR]);
    const lx = s * 0.84, ly = 0.86, lz = WZR - 0.47;
    add(lathe([[0.0, -0.06], [0.05, -0.058], [0.075, -0.03], [0.082, 0.0], [0.078, 0.012]], 28), M.chrome, [lx, ly, lz], [-Math.PI / 2, 0, 0]);
    add(new THREE.SphereGeometry(0.07, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.3), M.red, [lx, ly, lz - 0.008], [-Math.PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), M.chrome, [lx, ly + 0.0, lz + 0.09], [Math.PI / 2, 0, 0]);
  }
  // rear bumper: wide curved chrome bar with two guards ("fangs")
  const rbPath = new THREE.CatmullRomCurve3([[-1.0, 0.42, -2.56], [-0.85, 0.42, -2.7], [0, 0.42, -2.76], [0.85, 0.42, -2.7], [1.0, 0.42, -2.56]].map(a => new THREE.Vector3(...a)));
  add(new THREE.ExtrudeGeometry(roundRect(0.05, 0.17, 0.02), { steps: 70, extrudePath: rbPath, bevelEnabled: false }), M.chrome);
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(0.038, 0.24, 6, 16), M.chrome, [s * 0.36, 0.5, -2.8]); add(new THREE.BoxGeometry(0.05, 0.05, 0.3), M.dark, [s * 0.36, 0.45, -2.6]); }
  add(new THREE.BoxGeometry(1.6, 0.05, 0.08), M.dark, [0, 0.42, -2.58]);   // bumper bracket bar (hidden behind)
  // licence plate ЁЛКА 27 with chrome frame + lamp
  add(new RoundedBoxGeometry(0.42, 0.22, 0.015, 2, 0.01), M.chrome, [0, 0.66, tgZ - 0.02]);
  add(new THREE.PlaneGeometry(0.38, 0.19), new THREE.MeshLambertMaterial({ map: plateTex('ЁЛКА 27') }), [0, 0.66, tgZ - 0.029], [0, Math.PI, 0]);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12), M.chrome, [0, 0.79, tgZ - 0.03], [Math.PI / 2, 0, 0]);
  // exhaust pipe (open end with dark inside), slightly down-turned
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 14, 1, true), M.chrome, [0.48, 0.3, -2.45], [Math.PI / 2 - 0.08, 0, 0]);
  add(new THREE.CircleGeometry(0.028, 14), M.dark, [0.48, 0.272, -2.8], [0, Math.PI, 0]);
  // wooden stake rails above the bed sides and front
  const boardMat = (i) => (i % 2 ? M.wood : M.wood2);
  for (const s of [-1, 1]) {
    for (const z of [BZ0 - 0.04, BMID, BZ1 + 0.04]) add(new RoundedBoxGeometry(0.06, 0.66, 0.07, 2, 0.01), M.wood2, [s * BHX, 1.58, z]);
    for (let k = 0; k < 3; k++) add(new RoundedBoxGeometry(0.035, 0.11, BL + 0.02, 2, 0.012), boardMat(k), [s * (BHX + 0.045), 1.4 + k * 0.17, BMID]);
  }
  for (let k = 0; k < 3; k++) add(new RoundedBoxGeometry(BHX * 2 + 0.12, 0.11, 0.035, 2, 0.012), boardMat(k + 1), [0, 1.4 + k * 0.17, BZ0 - 0.0]);

  // ---------------- fir wreath with red bow on the tailgate
  const wc = new THREE.Vector3(0, 1.03, tgZ - 0.05);
  add(new THREE.TorusGeometry(0.15, 0.04, 10, 36), M.firDark, [wc.x, wc.y, wc.z]);
  { const needle = new THREE.ConeGeometry(0.018, 0.1, 5).translate(0, 0.05, 0); const N = 420; const im = new THREE.InstancedMesh(needle, M.fir2, N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(); let r = 3;
    for (let i = 0; i < N; i++) { r = (r * 16807) % 2147483647; const a = (i / N) * Math.PI * 2 * 7 + (r % 100) / 100; const rr = 0.15 + ((r >> 3) % 100) / 100 * 0.05 - 0.025;
      const pos = new THREE.Vector3(wc.x + Math.cos(a) * rr, wc.y + Math.sin(a) * rr, wc.z - 0.02 - ((r >> 5) % 10) / 300);
      v.set(Math.cos(a + 0.9), Math.sin(a + 0.9), -0.5).normalize(); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      m.compose(pos, q, new THREE.Vector3(1, 0.8 + ((r >> 7) % 10) / 20, 1)); im.setMatrixAt(i, m); }
    g.add(im); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3; add(new THREE.SphereGeometry(0.014, 8, 6), M.bow, [wc.x + Math.cos(a) * 0.16, wc.y + Math.sin(a) * 0.16, wc.z - 0.06]); }
  const bowY = wc.y - 0.15;
  for (const s of [-1, 1]) {
    add(new THREE.TorusGeometry(0.045, 0.016, 8, 20), M.bow, [s * 0.05, bowY + 0.01, wc.z - 0.07], [0, 0, s * 0.5], [1.3, 0.8, 1]);
    add(new RoundedBoxGeometry(0.035, 0.13, 0.01, 2, 0.004), M.bow, [s * 0.035, bowY - 0.075, wc.z - 0.065], [0, 0, s * 0.35]);
  }
  add(new THREE.SphereGeometry(0.022, 12, 8), M.bow, [0, bowY + 0.005, wc.z - 0.08]);

  // ---------------- fluffy fir in the bed: trunk + hundreds of instanced branches, garland, star
  const TB = new THREE.Vector3(0, 0.82, BMID), TH = 2.3;
  add(new THREE.CylinderGeometry(0.05, 0.07, TH * 0.9, 10), M.trunk, [TB.x, TB.y + TH * 0.45, TB.z]);
  { const br = new THREE.ConeGeometry(0.075, 1, 6).translate(0, 0.5, 0); const N = 900;
    const im1 = new THREE.InstancedMesh(br, M.fir, N), im2 = new THREE.InstancedMesh(br, M.fir2, N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); let r = 11;
    const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      const h = Math.pow(i / N, 0.85), y = TB.y + 0.25 + h * (TH - 0.35), rad = (1 - h) * 0.5 + 0.05, a = i * 2.399963 + rnd() * 0.4;
      const dir = new THREE.Vector3(Math.cos(a), -0.35 - rnd() * 0.25, Math.sin(a)).normalize(); q.setFromUnitVectors(up, dir);
      const len = rad * (0.9 + rnd() * 0.3); m.compose(new THREE.Vector3(TB.x, y, TB.z), q, new THREE.Vector3(0.9 + rnd() * 0.6, len, 0.9 + rnd() * 0.6));
      im1.setMatrixAt(i, m);
      const tip = new THREE.Vector3(TB.x, y, TB.z).addScaledVector(dir, len * 0.75);   // fluff: shorter twigs near the tip
      const d2 = dir.clone().add(new THREE.Vector3(rnd() - 0.5, 0.3, rnd() - 0.5).multiplyScalar(0.6)).normalize(); q.setFromUnitVectors(up, d2);
      m.compose(tip, q, new THREE.Vector3(0.6, len * 0.35 + 0.06, 0.6)); im2.setMatrixAt(i, m);
    }
    g.add(im1, im2); }
  { const N = 90, bulb = new THREE.SphereGeometry(0.03, 10, 8); const cols = [0xff4d4d, 0xffd24d, 0x55d66f, 0x4da6ff, 0xfff1cc];
    const im = new THREE.InstancedMesh(bulb, M.bulb, N); const m = new THREE.Matrix4(); const c = new THREE.Color();
    const wire = [];
    for (let i = 0; i < N; i++) { const t = i / N, a = t * Math.PI * 2 * 6, y = TB.y + 0.35 + t * (TH - 0.55), rad = (1 - (y - TB.y - 0.25) / (TH - 0.35)) * 0.5 + 0.08;
      const p = new THREE.Vector3(TB.x + Math.cos(a) * rad, y, TB.z + Math.sin(a) * rad); m.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, m); im.setColorAt(i, c.set(cols[i % 5])); wire.push(p); }
    g.add(im); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 400, 0.004, 4), M.dark); }
  { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 0.05 : 0.13, a = Math.PI / 2 + i * Math.PI / 5; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).translate(0, 0, -0.015), M.star, [TB.x, TB.y + TH + 0.08, TB.z]); }
  return g;
}
