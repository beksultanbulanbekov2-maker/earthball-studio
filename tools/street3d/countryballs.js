// EARTHBALL countryballs for the street tool: flag projected flat from the front (classic look), code-drawn face decal
// (white eyes with ink outline + dot pupils, expression per character), black ink outline (inverted hull), small hands.
import * as THREE from 'three';

function faceTex(expr) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  const eye = (cx, lid = 0, look = [0, 0], brow = 0) => {
    x.save(); x.beginPath(); x.ellipse(cx, 470, 92, 112, 0, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 22; x.strokeStyle = '#141414'; x.stroke();
    x.clip(); x.fillStyle = '#141414'; x.beginPath(); x.arc(cx + look[0] * 40, 480 + look[1] * 40, 30, 0, Math.PI * 2); x.fill();
    if (lid) { x.fillStyle = 'rgba(0,0,0,0)'; x.globalCompositeOperation = 'destination-out'; x.fillRect(cx - 120, 340, 240, 112 * lid + 20); x.globalCompositeOperation = 'source-over'; }
    x.restore();
    if (lid) { x.lineWidth = 22; x.strokeStyle = '#141414'; x.beginPath(); x.moveTo(cx - 92, 358 + 112 * lid); x.lineTo(cx + 92, 358 + 112 * lid); x.stroke(); }
    if (brow) { x.lineWidth = 30; x.beginPath(); x.moveTo(cx - 100, 330 - brow * (cx < 512 ? -40 : 40)); x.lineTo(cx + 100, 330 + brow * (cx < 512 ? -40 : 40)); x.stroke(); }
  };
  x.strokeStyle = '#141414'; x.fillStyle = '#141414';
  if (expr === 'happy') { eye(380, 0, [0.3, -0.1]); eye(644, 0, [0.3, -0.1]); x.lineWidth = 22; x.beginPath(); x.arc(512, 610, 90, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); }
  if (expr === 'smug') { eye(380, 0.45, [0.5, 0.2]); eye(644, 0.45, [0.5, 0.2]); x.lineWidth = 20; x.beginPath(); x.moveTo(440, 650); x.quadraticCurveTo(540, 690, 610, 630); x.stroke(); }
  if (expr === 'excited') { eye(380, 0, [0, -0.3]); eye(644, 0, [0, -0.3]); x.beginPath(); x.ellipse(512, 660, 70, 60, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#d9474f'; x.beginPath(); x.ellipse(512, 690, 40, 24, 0, 0, Math.PI * 2); x.fill(); }
  if (expr === 'angry') { eye(380, 0.2, [0.2, 0], 1); eye(644, 0.2, [-0.2, 0], 1); x.lineWidth = 22; x.beginPath(); x.arc(512, 720, 80, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); }
  if (expr === 'calm') { eye(380, 0.25, [-0.4, 0]); eye(644, 0.25, [-0.4, 0]); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}

// planar front projection in object space (+z = front): uv = pos.xy / (2r) + 0.5
function projected(tex, r, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: opts.rough ?? 0.42, metalness: 0, transparent: !!opts.decal, envMapIntensity: 0.7 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.pTex = { value: tex }; sh.uniforms.pR = { value: r * (opts.k ?? 1) };
    sh.vertexShader = 'varying vec3 vOP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = 'varying vec3 vOP; uniform sampler2D pTex; uniform float pR;\n' + sh.fragmentShader.replace('#include <map_fragment>', opts.decal
      ? `{ vec2 pu = vOP.xy / (2.0 * pR) + 0.5; vec4 c = texture2D(pTex, vec2(pu.x, pu.y)); if (vOP.z < 0.0 || c.a < 0.5 || pu.x < 0.0 || pu.x > 1.0 || pu.y < 0.0 || pu.y > 1.0) discard; diffuseColor *= c; }`
      : `{ vec2 pu = clamp(vOP.xy / (2.0 * pR) + 0.5, 0.0, 1.0); diffuseColor *= texture2D(pTex, pu); }`);
  };
  m.customProgramCacheKey = () => 'proj' + (opts.decal ? 'd' : 'f') + r + (opts.k ?? 1);
  return m;
}

const loader = new THREE.TextureLoader(); const flagCache = {};
export function countryball({ flag, expr = 'happy', r = 0.55, hand = 0xffffff, flagBase = '/out/blender/flags/' }) {
  const g = new THREE.Group(); g.name = 'ball_' + flag;
  const ft = flagCache[flag] || (flagCache[flag] = loader.load(flagBase + flag + '.png', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; }));
  const geo = new THREE.SphereGeometry(r, 64, 40);
  g.add(new THREE.Mesh(geo, projected(ft, r)));
  const face = new THREE.Mesh(new THREE.SphereGeometry(r * 1.006, 64, 40), projected(faceTex(expr), r * 1.006, { decal: true, k: 0.8 })); g.add(face);
  const ink = new THREE.Mesh(new THREE.SphereGeometry(r * 1.045, 48, 32), new THREE.MeshBasicMaterial({ color: 0x0c0c0c, side: THREE.BackSide })); g.add(ink);
  const hm = new THREE.MeshStandardMaterial({ color: hand, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 24, 16), hm); h.position.set(s * r * 0.86, -r * 0.45, r * 0.3); h.scale.set(1, 0.85, 0.85); g.add(h);
    const hi = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2 * 1.12, 20, 14), ink.material); hi.position.copy(h.position); hi.scale.copy(h.scale); g.add(hi);
  }
  g.userData.r = r; return g;
}
// place a ball standing on y=ground, looking at a world point
export function placeBall(b, pos, lookAt, ground = 0) { b.position.set(pos.x, ground + b.userData.r, pos.z); const t = lookAt.clone(); t.y = b.position.y; b.lookAt(t); return b; }
