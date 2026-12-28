// Viewer / renderer for the snowy-street tool (step 2: PBR). URL params: view=<name>&seed=<n>&w=&h=&flat=1 (step-1 flat look)
import * as THREE from 'three';
import { buildStreet, frame } from './street.js';
import { buildPickup } from './pickup.js';
import * as TX from './textures.js';
import { triplanar, carPaint, chrome, streetEnvironment } from './pbr.js';
import { countryball, placeBall } from './countryballs.js';
const Q = new URLSearchParams(location.search); const VIEW = Q.get('view') || 'cb_street', FLAT = Q.get('flat') === '1';
const W = +(Q.get('w') || 1600), H = +(Q.get('h') || 900);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); const SKY = 0x8d96a3; scene.background = new THREE.Color(SKY);
scene.fog = new THREE.FogExp2(SKY, 0.0065);                                   // light far haze (overcast dusk)
scene.add(new THREE.HemisphereLight(0xc4cad3, 0x8a8f98, FLAT ? 1.6 : 1.1)); scene.add(new THREE.AmbientLight(0xffffff, FLAT ? 0.35 : 0.15));
const cam = new THREE.PerspectiveCamera(45, W / H, 0.1, 2000);
const t0 = performance.now();
let pbr = null, tpb = null;
if (!FLAT) {
  pbr = { plaster: TX.plaster(), brick: TX.brick(), stone: TX.stone(), asphalt: TX.asphalt(), snow: TX.snow(), wood: TX.wood() };
  const paint = carPaint(0xa8121c), paintDouble = carPaint(0xa8121c); paintDouble.side = THREE.DoubleSide;
  tpb = { paint, paintDouble, chrome: chrome(), wood: triplanar(pbr.wood, 0.9, { env: 0.6 }), wood2: triplanar(pbr.wood, 0.7, { env: 0.6, color: 0xb08a6a }) };
}
const texMs = performance.now() - t0;
const st = buildStreet(scene, { seed: +(Q.get('seed') || 27), pbr });
const path = st.path; const truck = buildPickup({ pbr: tpb });
let s0 = 60; if (VIEW === 'street_square') { const tn = path.turns.find(t => t.square); s0 = tn.s0 - 70; }
const truckS = VIEW.startsWith('cb_') ? s0 + 14 : s0;
truck.applyMatrix4(frame(path, truckS, 2.2, 'fwd')); scene.add(truck);
const a = path.at(s0), ahead = path.at(s0 + 40);
const P = (s, off, y) => { const q = path.at(s); const p = q.p.clone().addScaledVector(q.r, off); p.y = y; return p; };

// countryballs on the snowy sidewalk (EARTHBALL cast)
const balls = [];
if (VIEW.startsWith('cb_')) {
  const cast = [['it', 'excited', 0.6, 0x0f8f45, 0.0, 6.7], ['fr', 'smug', 0.56, 0x1f3f9e, 2.3, 7.1], ['us', 'happy', 0.62, 0xb22234, -2.4, 6.3], ['gb', 'calm', 0.55, 0x1f3f9e, 4.6, 6.5], ['es', 'happy', 0.54, 0xc60b1e, -4.5, 7.0]];
  const centre = P(s0 + 0.5, 6.7, 0.16);
  for (const [flag, expr, r, hand, ds, off] of cast) {
    const b = countryball({ flag, expr, r, hand }); placeBall(b, P(s0 + ds, off, 0), centre.clone().addScaledVector(a.r, -2.5), 0.16); scene.add(b); balls.push(b);
  }
}
// environment map from this street (for paint / chrome / glass reflections)
if (!FLAT) streetEnvironment(renderer, scene, P(truckS, 2.2, 1.6), [truck, ...balls]);

const V = {
  cb_street: () => { cam.position.copy(P(s0 - 6.5, 1.2, 1.45)); cam.lookAt(P(s0 + 3, 7.4, 1.4)); },
  cb_close: () => { cam.position.copy(P(s0 - 1.2, 3.6, 1.0)); cam.lookAt(P(s0 + 0.6, 6.8, 0.95)); },
  street_drive: () => { const c = P(s0 - 8.5, 2.2, 3.0); cam.position.copy(c); const t = ahead.p.clone().addScaledVector(ahead.r, 1.0); t.y = 3.2; cam.lookAt(t); },
  street_square: () => V.street_drive(),
  street_aerial: () => { cam.position.copy(a.p).addScaledVector(a.r, -24).add(new THREE.Vector3(0, 42, 0)).addScaledVector(a.t, -30); cam.lookAt(path.at(s0 + 120).p); },
  pickup_back: () => { cam.position.copy(P(truckS - 6.2, 2.2, 1.55)); cam.lookAt(P(truckS - 1, 2.2, 1.15)); },
  pickup_side: () => { cam.position.copy(P(truckS + 0.2, -3.6, 1.35)); cam.lookAt(P(truckS - 0.3, 2.2, 1.0)); },
  pickup_front: () => { cam.position.copy(P(truckS + 6.5, 1.6, 1.35)); cam.lookAt(P(truckS + 1, 2.2, 1.0)); },
  pickup_detail: () => { cam.position.copy(P(truckS - 3.4, 3.4, 0.9)); cam.lookAt(P(truckS - 2.2, 2.6, 0.7)); },
};
(V[VIEW] || V.cb_street)();
if (VIEW.startsWith('pickup')) { cam.fov = 40; cam.updateProjectionMatrix(); }
// falling snow around the camera
{ const N = 45000, pos = new Float32Array(N * 3); let r = 7; const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) { pos[i * 3] = cam.position.x + (rnd() - 0.5) * 140; pos[i * 3 + 1] = rnd() * 30; pos[i * 3 + 2] = cam.position.z + (rnd() - 0.5) * 140; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false }))); }
// wait for the flag PNGs, then render
const LM = THREE.DefaultLoadingManager; let done = LM.itemsTotal === 0; LM.onLoad = () => { done = true; };
await new Promise(res => { const chk = () => (done || LM.itemsLoaded >= LM.itemsTotal ? res() : setTimeout(chk, 50)); chk(); });
await new Promise(r => setTimeout(r, 200));
renderer.render(scene, cam);
window.INFO = { view: VIEW, ...st.stats, texMs: Math.round(texMs), draws: renderer.info.render.calls, tris: renderer.info.render.triangles };
window.READY = true;
