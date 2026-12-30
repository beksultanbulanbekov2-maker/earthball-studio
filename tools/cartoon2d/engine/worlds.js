// EARTHBALL 2D worlds + props (approved style v3: bold black ink, ornament patterns, cel shade + hatching).
// A world = { sky(cam) screen-space far layer, wall: {z, x0, w, h, art} illustrated upright plane mapped by the camera,
//             floor(cam) projected ground shapes, scenery: [{kind, x, y, z, s}] billboards, light: {rim, dir} }.
// Props are billboards: art in centimetres, origin at the bottom centre, 100 units = 1 m.

// ---------------------------------------------------------------- small art helpers (art units)
const cloud = (x, y, s, fill = '#ffffff') => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-90 24 Q-98 -16 -52 -18 Q-40 -62 6 -48 Q32 -78 70 -40 Q112 -42 104 4 Q124 24 96 32 Z" fill="${fill}" stroke="#17100c" stroke-width="5" stroke-linejoin="round"/>
  <path d="M-84 24 Q-20 40 96 30 L94 36 Q0 46 -88 30 Z" fill="#c9def0"/><path d="M-40 -14 Q-30 -40 0 -36" fill="none" stroke="#17100c" stroke-width="3" opacity="0.5"/></g>`;
const tree = (x, y, s, c = '#3fae5a') => `<g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-7" y="-40" width="14" height="40" fill="#7a4a26" stroke="#17100c" stroke-width="4"/>
  <circle cx="0" cy="-70" r="40" fill="${c}" stroke="#17100c" stroke-width="5"/><circle cx="-26" cy="-52" r="24" fill="${c}" stroke="#17100c" stroke-width="5"/><circle cx="26" cy="-54" r="26" fill="${c}" stroke="#17100c" stroke-width="5"/>
  <path d="M8 -100 A40 40 0 0 1 36 -60 A36 40 0 0 0 8 -100 Z" fill="#000" opacity="0.18"/><path d="M-20 -90 q10 -10 22 -8" fill="none" stroke="#fff" stroke-width="5" opacity="0.5" stroke-linecap="round"/></g>`;
const lattice = (x, y, w, h, col) => { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${col}" stroke-width="10"/>`; const n = Math.round(h / w);
  for (let i = 0; i < n; i++) { const yy = y + i * h / n; s += `<path d="M${x} ${yy} L${x + w} ${yy + h / n} M${x + w} ${yy} L${x} ${yy + h / n} M${x} ${yy} L${x + w} ${yy}" stroke="${col}" stroke-width="6"/>`; }
  return s + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#17100c" stroke-width="3"/>`; };

// ---------------------------------------------------------------- painted plates (plates.js, baked by bake_plates.js)
const PLATE = (n) => `/out/cartoon2d/plates/${n}.png`;
import { ITALY_WORLDS, ITALY_PLATE_URLS } from './italy.js';
const BASE_PLATES = ['launch_sky', 'launch_wall', 'moon_sky', 'moon_wall', 'grain'].map(PLATE);
export const PLATE_URLS = [...BASE_PLATES];
export const plateUrlsFor = (worlds) => [...BASE_PLATES, ...(worlds.some(w => ITALY_WORLDS[w]) ? ITALY_PLATE_URLS : [])];
const skyPlate = (name, top, bottom, under) => (cam) => {
  // far panorama at "infinity": its mountain foot (plate y 930) sits on the camera horizon, scaled with the lens, panned with yaw
  const k = cam.fpx / 1158, base = cam.hz + 6, ox = cam.W / 2 - 2000 * k - cam.yaw * cam.fpx * 0.6, oy = base - 930 * k;
  return `<defs><linearGradient id="skyfb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>` +
    `<rect width="${cam.W}" height="${cam.H}" fill="url(#skyfb)"/><image href="${PLATE(name)}" x="${ox.toFixed(1)}" y="${oy.toFixed(1)}" width="${(4000 * k).toFixed(1)}" height="${(1000 * k).toFixed(1)}" preserveAspectRatio="none"/>` +
    `<rect x="-50" y="${(oy + 990 * k).toFixed(1)}" width="${cam.W + 100}" height="${cam.H * 3}" fill="${under}"/>`;
};
const grainOver = (cam, op = 0.5) => `<defs><pattern id="grainp" width="512" height="512" patternUnits="userSpaceOnUse"><image href="${PLATE('grain')}" width="512" height="512"/></pattern></defs><rect width="${cam.W}" height="${cam.H}" fill="url(#grainp)" opacity="${op}"/>`;
// painted grass tufts / pebbles scattered on the ground plane (projected, depth-scaled)
const TUFTS = (() => { let r = 77; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647); const a = []; for (let i = 0; i < 260; i++) a.push([R() * 36 - 18, -R() * 16 + 5.5, R()]); return a; })();

// ---------------------------------------------------------------- LAUNCH FIELD (space race)
const LAUNCH_WALL = (() => {
  const AW = 4400, AH = 1300; let s = '';
  // far rolling hills with patterned fields
  s += `<path d="M0 ${AH - 420} Q400 ${AH - 560} 900 ${AH - 470} T1900 ${AH - 500} T3000 ${AH - 450} T${AW} ${AH - 520} L${AW} ${AH} L0 ${AH} Z" fill="#7cc96a" stroke="#17100c" stroke-width="5"/>`;
  for (let i = 0; i < 14; i++) { const x = 120 + i * 310; s += `<path d="M${x} ${AH - 380} l140 -40 l160 30 l-120 60 Z" fill="${['#9bd66f', '#e9d36b', '#6dbb5c', '#c7e27a'][i % 4]}" stroke="#17100c" stroke-width="3"/>`;
    for (let k = 1; k < 4; k++) s += `<path d="M${x + k * 32} ${AH - 380 - k * 9} l${120 - k * 6} ${22 + k * 4}" stroke="#17100c" stroke-width="1.6" opacity="0.5"/>`; }
  for (let i = 0; i < 26; i++) s += tree(60 + i * 170 + (i % 3) * 30, AH - 300 - (i % 2) * 30, 0.9 + (i % 3) * 0.15, ['#3fae5a', '#2f9a4e', '#56bf63'][i % 3]);
  s += `<path d="M0 ${AH - 260} Q1100 ${AH - 330} 2200 ${AH - 280} T${AW} ${AH - 300} L${AW} ${AH} L0 ${AH} Z" fill="#5fbd5d" stroke="#17100c" stroke-width="5"/>`;
  // mission control building (left): white + teal, dome, windows, antennas, dish
  const bx = 400, by = AH - 140;
  s += `<rect x="${bx}" y="${by - 420}" width="760" height="420" rx="18" fill="#f3f1ea" stroke="#17100c" stroke-width="7"/>`;
  s += `<rect x="${bx}" y="${by - 120}" width="760" height="120" fill="#2fa8a0" stroke="#17100c" stroke-width="6"/>`;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { const x = bx + 40 + c * 120, y = by - 390 + r * 130;
    s += `<rect x="${x}" y="${y}" width="80" height="90" rx="8" fill="#7cc8f0" stroke="#17100c" stroke-width="5"/><path d="M${x + 40} ${y} V${y + 90} M${x} ${y + 45} H${x + 80}" stroke="#17100c" stroke-width="3"/><path d="M${x + 8} ${y + 10} l20 0 l-16 30 Z" fill="#fff" opacity="0.6"/>`; }
  s += `<path d="M${bx + 230} ${by - 420} A150 150 0 0 1 ${bx + 530} ${by - 420} Z" fill="#dfe6ef" stroke="#17100c" stroke-width="7"/><path d="M${bx + 380} ${by - 570} V${by - 420} M${bx + 300} ${by - 520} Q${bx + 380} ${by - 480} ${bx + 460} ${by - 520}" stroke="#17100c" stroke-width="4" fill="none"/>`;
  s += `<rect x="${bx + 80}" y="${by - 100}" width="150" height="100" fill="#f0b23a" stroke="#17100c" stroke-width="5"/><rect x="${bx + 520}" y="${by - 100}" width="170" height="100" fill="#f0b23a" stroke="#17100c" stroke-width="5"/>`;
  s += `<text x="${bx + 380}" y="${by - 38}" font-family="Arial Black, Arial" font-weight="900" font-size="58" text-anchor="middle" fill="#fff" stroke="#17100c" stroke-width="6" paint-order="stroke">MISSION CONTROL</text>`;
  s += `<g transform="translate(${bx + 690} ${by - 470})"><path d="M-70 0 A80 80 0 0 0 70 0 Z" fill="#e9eef5" stroke="#17100c" stroke-width="6" transform="rotate(-30)"/><path d="M0 0 L40 60" stroke="#17100c" stroke-width="7"/><circle cx="-8" cy="-16" r="10" fill="#e8473f" stroke="#17100c" stroke-width="4"/></g>`;
  // red launch gantry tower (right) with cross-bracing and an arm
  const gx = 3300; s += lattice(gx, AH - 1180, 150, 1040, '#d9473f') + `<rect x="${gx - 30}" y="${AH - 1200}" width="210" height="40" fill="#f0b23a" stroke="#17100c" stroke-width="6"/>`;
  s += `<path d="M${gx + 150} ${AH - 900} h260 v30 h-260 Z M${gx + 150} ${AH - 600} h220 v30 h-220 Z" fill="#d9473f" stroke="#17100c" stroke-width="5"/>`;
  s += `<circle cx="${gx + 75}" cy="${AH - 1215}" r="16" fill="#ffe36a" stroke="#17100c" stroke-width="5"/>`;
  // bleachers with crowd flags (centre-right)
  const sx = 2050; for (let k = 0; k < 4; k++) s += `<rect x="${sx + k * 40}" y="${AH - 220 - k * 60}" width="${900 - k * 80}" height="60" fill="${['#2f6fbf', '#3d63aa', '#2f6fbf', '#3d63aa'][k]}" stroke="#17100c" stroke-width="5"/>`;
  const fl = ['#d4303a', '#f7f5ef', '#159a4e', '#23409a', '#f6c32c'];
  for (let i = 0; i < 26; i++) { const x = sx + 40 + (i % 13) * 62 + (i > 12 ? 60 : 0), y = AH - 250 - (i > 12 ? 120 : 0); s += `<path d="M${x} ${y} V${y - 50}" stroke="#17100c" stroke-width="4"/><path d="M${x} ${y - 50} h30 v20 h-30 Z" fill="${fl[i % 5]}" stroke="#17100c" stroke-width="3"/>`; }
  // big banner over the bleachers
  s += `<path d="M${sx + 60} ${AH - 540} H${sx + 860} V${AH - 440} H${sx + 60} Z" fill="#f6c32c" stroke="#17100c" stroke-width="7"/><path d="M${sx + 60} ${AH - 540} H${sx + 860} V${AH - 440} H${sx + 60} Z" fill="url(#scales)" opacity="0.35"/>`;
  s += `<text x="${sx + 460}" y="${AH - 468}" font-family="Arial Black, Arial" font-weight="900" font-size="74" text-anchor="middle" fill="#d9473f" stroke="#17100c" stroke-width="6" paint-order="stroke">GREAT SPACE RACE</text>`;
  s += `<path d="M${sx + 80} ${AH - 440} V${AH - 260} M${sx + 840} ${AH - 440} V${AH - 260}" stroke="#17100c" stroke-width="10"/>`;
  // fence along the base with posts
  s += `<path d="M0 ${AH - 70} H${AW} M0 ${AH - 30} H${AW}" stroke="#f3f1ea" stroke-width="12"/><path d="M0 ${AH - 70} H${AW} M0 ${AH - 30} H${AW}" stroke="#17100c" stroke-width="2"/>`;
  for (let x = 20; x < AW; x += 120) s += `<rect x="${x}" y="${AH - 100}" width="16" height="100" fill="#f3f1ea" stroke="#17100c" stroke-width="4"/>`;
  return { AW, AH, art: s };
})();
function skyDay(cam) {
  const ox = -cam.yaw * cam.fpx * 0.25, oy = cam.pitch * cam.fpx * 0.35; let s = `<defs><linearGradient id="skyd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb0f0"/><stop offset="1" stop-color="#cdeeff"/></linearGradient></defs>`;
  s += `<rect width="${cam.W}" height="${cam.H}" fill="url(#skyd)"/><g transform="translate(${ox} ${oy})">`;
  s += `<circle cx="1550" cy="170" r="90" fill="#fff1a8" opacity="0.5"/><circle cx="1550" cy="170" r="62" fill="#ffe36a" stroke="#17100c" stroke-width="5"/>`;
  for (const [x, y, k] of [[180, 160, 1.3], [620, 110, 0.9], [1080, 200, 1.15], [1850, 260, 1.0], [-260, 260, 1.0], [2300, 140, 1.2], [860, 330, 0.7]]) s += cloud(x, y, k);
  // distant blue mountains with snow caps
  let m = `M-600 640`; for (let i = 0; i <= 18; i++) m += ` L${-600 + i * 190} ${i % 2 ? 470 - (i * 37 % 80) : 600}`; m += ' L3200 900 L-600 900 Z';
  s += `<path d="${m}" fill="#8aa6d6" stroke="#17100c" stroke-width="4"/>`;
  for (let i = 1; i <= 17; i += 2) { const x = -600 + i * 190, y = 470 - (i * 37 % 80); s += `<path d="M${x} ${y} l-40 50 l20 -6 l20 14 l20 -14 l20 6 Z" fill="#fff" stroke="#17100c" stroke-width="3"/>`; }
  return s + `</g>`;
}
function floorGrass(cam) {
  // painted lawn: depth gradient (lighter far, richer near), soft mowing bands, worn concrete apron, hazard pads with wear
  let s = `<defs><linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc768"/><stop offset="1" stop-color="#3f9a45"/></linearGradient>
    <linearGradient id="apron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9d3c6"/><stop offset="1" stop-color="#b9b2a3"/></linearGradient></defs>`;
  s += cam.ground('url(#lawn)');
  for (let x = -24; x < 24; x += 2) if ((x / 2) % 2) s += cam.quad([[x, 0, -11], [x + 2, 0, -11], [x + 2, 0, 6], [x, 0, 6]], '#8fd87a', 0).replace('<path', '<path opacity="0.28"');
  s += cam.quad([[-9, 0.001, -6], [9, 0.001, -6], [9, 0.001, 3.2], [-9, 0.001, 3.2]], 'url(#apron)', 0);
  s += cam.quad([[-9, 0.001, -6], [9, 0.001, -6], [9, 0.001, 3.2], [-9, 0.001, 3.2]], 'none', 3).replace('stroke="#17100c"', 'stroke="#6d665a"');
  for (let x = -9; x <= 9; x += 1.5) s += cam.line([x, 0.002, -6], [x, 0.002, 3.2], 1.6).replace('stroke="#17100c"', 'stroke="#857d6e"');
  for (let z = -6; z <= 3.2; z += 1.5) s += cam.line([-9, 0.002, z], [9, 0.002, z], 1.6).replace('stroke="#17100c"', 'stroke="#857d6e"');
  for (const [cx, cz, rr] of [[-4.2, -4.4, 0.9], [2.2, -0.6, 1.2], [6.6, 1.4, 0.7], [-7.6, 0.8, 1.0], [0.6, -5.0, 0.6]]) s += cam.disc(cx, cz, rr, '#8f8676', 0).replace('<path', '<path opacity="0.16"');
  for (const px of [-6, -3, 0, 3, 6]) { s += cam.disc(px, -2.6, 1.22, '#2b2f36', 0).replace('<path', '<path opacity="0.25"'); s += cam.disc(px, -2.6, 1.15, '#f2bf2e', 2.5).replace('stroke="#17100c"', 'stroke="#6b4a12"'); s += cam.disc(px, -2.6, 0.85, '#3a3f48', 2).replace('stroke="#17100c"', 'stroke="#1e2126"'); s += cam.disc(px + 0.12, -2.55, 0.6, '#2a2e35', 0); s += cam.disc(px, -2.6, 0.22, '#f2bf2e', 2).replace('stroke="#17100c"', 'stroke="#6b4a12"'); }
  // grass tufts outside the apron
  for (const [x, z, k] of TUFTS) { if (x > -9.3 && x < 9.3 && z > -6.3 && z < 3.5) continue; const p = cam.p([x, 0, z]); if (p[2] < 0.6 || p[0] < -40 || p[0] > cam.W + 40 || p[1] > cam.H + 40) continue; const sc = p[3] / 100 * (0.5 + k * 0.6);
    s += `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${sc.toFixed(3)})"><path d="M-14 0 Q-12 -18 -18 -30 Q-6 -16 -4 0 M-4 0 Q-2 -26 2 -40 Q6 -22 6 0 M6 0 Q12 -16 20 -26 Q14 -10 14 0 Z" fill="${k > 0.5 ? '#2f7f3a' : '#5bb352'}" stroke="#2a6a31" stroke-width="2"/></g>`; }
  return s + grainOver(cam, 0.35);
}

// ---------------------------------------------------------------- MOON
const MOON_WALL = (() => {
  const AW = 5000, AH = 1100; let s = '';
  let d = `M0 ${AH - 380}`; for (let i = 0; i <= 25; i++) d += ` Q${i * 200 - 100} ${AH - 520 - (i * 53 % 160)} ${i * 200} ${AH - 380 - (i * 31 % 90)}`; d += ` L${AW} ${AH} L0 ${AH} Z`;
  s += `<path d="${d}" fill="#9e97b8" stroke="#17100c" stroke-width="6"/>`;
  for (let i = 0; i < 18; i++) { const x = 120 + i * 270, y = AH - 330 + (i % 3) * 40, w = 60 + (i * 41 % 80);
    s += `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.3}" fill="#857ea3" stroke="#17100c" stroke-width="4"/><path d="M${x - w * 0.8} ${y - 4} A${w} ${w * 0.3} 0 0 1 ${x + w * 0.8} ${y - 4}" fill="none" stroke="#c9c3dd" stroke-width="4"/>`; }
  s += `<path d="M0 ${AH - 200} Q1250 ${AH - 290} 2500 ${AH - 220} T${AW} ${AH - 230} L${AW} ${AH} L0 ${AH} Z" fill="#b2acc9" stroke="#17100c" stroke-width="6"/><path d="M0 ${AH - 200} Q1250 ${AH - 290} 2500 ${AH - 220} T${AW} ${AH - 230} L${AW} ${AH} L0 ${AH} Z" fill="url(#hatch)" opacity="0.12"/>`;
  return { AW, AH, art: s };
})();
function skyMoon(cam) {
  const ox = -cam.yaw * cam.fpx * 0.25, oy = cam.pitch * cam.fpx * 0.35;
  let s = `<defs><linearGradient id="skym" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b24"/><stop offset="1" stop-color="#26306a"/></linearGradient>
    <radialGradient id="gal" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#f7c6ff" stop-opacity="0.8"/><stop offset="1" stop-color="#6a4fd0" stop-opacity="0"/></radialGradient></defs>`;
  s += `<rect width="${cam.W}" height="${cam.H}" fill="url(#skym)"/><g transform="translate(${ox} ${oy})">`;
  let r = 9; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { const x = R() * 3200 - 640, y = R() * 760, k = R(); s += k > 0.93 ? `<path d="M${x} ${y - 9} L${x + 2} ${y - 2} L${x + 9} ${y} L${x + 2} ${y + 2} L${x} ${y + 9} L${x - 2} ${y + 2} L${x - 9} ${y} L${x - 2} ${y - 2} Z" fill="#fff6c8"/>` : `<circle cx="${x}" cy="${y}" r="${1 + k * 2.2}" fill="#fff" opacity="${0.5 + k * 0.5}"/>`; }
  s += `<ellipse cx="420" cy="220" rx="260" ry="80" fill="url(#gal)" transform="rotate(-18 420 220)"/>`;
  // Earth with oceans, continents, clouds, ink + cel shadow
  const ex = 1450, ey = 230, er = 140;
  s += `<defs><clipPath id="earthc"><circle cx="${ex}" cy="${ey}" r="${er}"/></clipPath></defs><circle cx="${ex}" cy="${ey}" r="${er + 22}" fill="#7fd0ff" opacity="0.25"/>`;
  s += `<g clip-path="url(#earthc)"><circle cx="${ex}" cy="${ey}" r="${er}" fill="#2f8fe0"/>`;
  s += `<path d="M${ex - 110} ${ey - 60} q40 -50 90 -20 q30 30 -10 60 q-30 40 -60 10 q-40 -10 -20 -50 Z M${ex + 20} ${ey + 10} q50 -30 90 10 q10 50 -40 80 q-50 10 -60 -40 Z M${ex - 40} ${ey + 70} q30 -10 40 20 q-20 30 -40 -20 Z" fill="#4cbd66" stroke="#17100c" stroke-width="4"/>`;
  s += `<path d="M${ex - 130} ${ey - 10} q60 -20 120 0 M${ex - 30} ${ey - 100} q60 -14 110 6 M${ex - 60} ${ey + 110} q50 -16 110 4" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity="0.85" fill="none"/>`;
  s += `<path d="M${ex + 40} ${ey - er} A${er} ${er} 0 0 1 ${ex + 40} ${ey + er} A${er * 0.75} ${er} 0 0 0 ${ex + 40} ${ey - er} Z" fill="#0b1640" opacity="0.45"/><path d="M${ex + 40} ${ey - er} A${er} ${er} 0 0 1 ${ex + 40} ${ey + er} A${er * 0.75} ${er} 0 0 0 ${ex + 40} ${ey - er} Z" fill="url(#hatch)" opacity="0.35"/></g>`;
  s += `<circle cx="${ex}" cy="${ey}" r="${er}" fill="none" stroke="#17100c" stroke-width="7"/>`;
  return s + `</g>`;
}
function floorMoon(cam) {
  let s = `<defs><linearGradient id="regolith" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bdb7d6"/><stop offset="1" stop-color="#9690b4"/></linearGradient></defs>`;
  s += cam.ground('url(#regolith)');
  for (const [cx, cz, rr] of [[-7, -6, 1.6], [5.5, -9, 2.2], [-2, -12, 1.2], [8, -3, 0.9], [-9.5, -1, 1.1], [1.5, -4.2, 0.7], [-4.5, 1.2, 0.6], [11, -12, 2.6], [-13, -10, 2.0]]) {
    s += cam.disc(cx, cz, rr * 1.18, '#d3cee6', 0).replace('<path', '<path opacity="0.9"');
    s += cam.disc(cx, cz, rr, '#8f88ad', 2).replace('stroke="#17100c"', 'stroke="#5f587f"');
    s += cam.disc(cx - rr * 0.1, cz - rr * 0.12, rr * 0.82, '#6f6890', 0);
    s += cam.disc(cx + rr * 0.08, cz + rr * 0.1, rr * 0.7, '#a49dc2', 0);
  }
  for (const [x, z, k] of TUFTS) { const p = cam.p([x, 0, z]); if (p[2] < 0.6 || p[0] < -40 || p[0] > cam.W + 40 || p[1] > cam.H + 40) continue; const sc = p[3] / 100 * (0.3 + k * 0.5);
    s += `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${sc.toFixed(3)})"><ellipse cx="6" cy="2" rx="22" ry="6" fill="#4f4870" opacity="0.35"/><path d="M-16 0 q4 -18 16 -18 q14 0 16 18 Z" fill="${k > 0.5 ? '#b3acce' : '#a39cc0'}" stroke="#6f6890" stroke-width="2"/><path d="M-8 -10 q6 -6 12 -4" stroke="#e6e2f2" stroke-width="3" fill="none" stroke-linecap="round"/></g>`; }
  return s + grainOver(cam, 0.4);
}

// ---------------------------------------------------------------- props (billboards, cm, origin bottom-centre)
// ---------------------------------------------------------------- props: detailed painted story objects (bold black ink kept)
// Shared cylinder/volume gradients live in EXTRA_PATTERNS (objectBoundingBox, so they fit any shape).
const INKP = '#17100c';
const cylBand = (w, y, h, fill, bulge = 10) => `<path d="M${-w / 2} ${y} Q0 ${y + bulge} ${w / 2} ${y} V${y + h} Q0 ${y + h + bulge} ${-w / 2} ${y + h} Z" fill="${fill}" stroke="${INKP}" stroke-width="3"/>`;
const seam = (w, y, bulge = 10) => `<path d="M${-w / 2} ${y} Q0 ${y + bulge} ${w / 2} ${y}" fill="none" stroke="#6b6670" stroke-width="2.4"/><path d="M${-w / 2} ${y + 3} Q0 ${y + bulge + 3} ${w / 2} ${y + 3}" fill="none" stroke="#fff" stroke-width="1.6" opacity="0.7"/>`;
const rivets = (w, y, n = 7, bulge = 10) => { let o = ''; for (let i = 1; i < n; i++) { const t = i / n, x = -w / 2 + t * w, yy = y + bulge * 4 * t * (1 - t) - 6; o += `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="2.6" fill="#8d8a94"/><circle cx="${(x - 0.8).toFixed(1)}" cy="${(yy - 0.8).toFixed(1)}" r="1.1" fill="#fff"/>`; } return o; };
const spec = (x0, y0, y1, w = 12) => `<rect x="${x0}" y="${y0}" width="${w}" height="${y1 - y0}" rx="${w / 2}" fill="#fff" opacity="0.55"/><rect x="${x0 + w + 6}" y="${y0 + 20}" width="${w * 0.35}" height="${y1 - y0 - 40}" rx="2" fill="#fff" opacity="0.35"/>`;
const finP = (col, w, y, k = 1) => { const o = w / 2;
  const d = `M${k * o} ${y} C${k * (o + 40)} ${y + 20} ${k * (o + 70)} ${y + 60} ${k * (o + 74)} ${y + 118} L${k * (o + 6)} ${y + 92} Z`;
  return `<path d="${d}" fill="url(#${col})" stroke="${INKP}" stroke-width="7" stroke-linejoin="round"/><path d="M${k * (o + 10)} ${y + 22} C${k * (o + 40)} ${y + 42} ${k * (o + 58)} ${y + 70} ${k * (o + 62)} ${y + 100}" fill="none" stroke="#fff" stroke-width="4" opacity="0.45" stroke-linecap="round"/><path d="M${k * (o + 6)} ${y + 92} L${k * (o + 74)} ${y + 118}" stroke="#000" stroke-width="5" opacity="0.25"/>`; };
const fins2 = (col, w, y) => finP(col, w, y, -1) + finP(col, w, y, 1);
const nozzle = (w) => `<path d="M${-w * 0.33} -60 L${-w * 0.42} -4 Q0 8 ${w * 0.42} -4 L${w * 0.33} -60 Z" fill="url(#cylM)" stroke="${INKP}" stroke-width="7" stroke-linejoin="round"/>` +
  [0.25, 0.5, 0.75].map(t => `<path d="M${-w * (0.33 + 0.09 * t)} ${-60 + 56 * t} Q0 ${-56 + 56 * t + 6} ${w * (0.33 + 0.09 * t)} ${-60 + 56 * t}" fill="none" stroke="#2a2e36" stroke-width="2.5" opacity="0.7"/>`).join('') +
  `<ellipse cx="0" cy="-2" rx="${w * 0.4}" ry="9" fill="#1a1c22" stroke="${INKP}" stroke-width="4"/><path d="M${-w * 0.36} -62 H${w * 0.36}" stroke="${INKP}" stroke-width="9" stroke-linecap="round"/>`;
const portP = (y, r = 30) => `<circle cx="0" cy="${y}" r="${r + 11}" fill="url(#cylM)" stroke="${INKP}" stroke-width="6"/>` +
  [...Array(8).keys()].map(i => { const a = i * Math.PI / 4; return `<circle cx="${(Math.cos(a) * (r + 5.5)).toFixed(1)}" cy="${(y + Math.sin(a) * (r + 5.5)).toFixed(1)}" r="2.6" fill="#e8e8ee" stroke="#4a4f58" stroke-width="1"/>`; }).join('') +
  `<circle cx="0" cy="${y}" r="${r}" fill="url(#glassR)" stroke="${INKP}" stroke-width="5"/><path d="M${-r * 0.62} ${y - r * 0.1} a${r * 0.66} ${r * 0.66} 0 0 1 ${r * 0.56} ${-r * 0.52}" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.9"/><circle cx="${r * 0.35}" cy="${y + r * 0.35}" r="${r * 0.12}" fill="#fff" opacity="0.6"/>`;
const scoring = (x, y, l, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="${l}" ry="10" fill="#f6dfaa" stroke="#8a4c16" stroke-width="4"/><ellipse cx="0" cy="-3" rx="${l * 0.8}" ry="4" fill="#fff4d6" opacity="0.85"/><path d="M${-l} 2 Q0 14 ${l} 2" fill="none" stroke="#6e3a0e" stroke-width="3" opacity="0.55"/></g>`;
const flour = (w, y0, y1, n, seed) => { let r = seed, o = ''; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n; i++) o += `<circle cx="${((R() - 0.5) * w).toFixed(1)}" cy="${(y0 + R() * (y1 - y0)).toFixed(1)}" r="${(1 + R() * 2.2).toFixed(1)}" fill="#fff8ea" opacity="${(0.4 + R() * 0.5).toFixed(2)}"/>`; return o; };
export const PROPS = {
  rocket_us: () => { const w = 124; let s = `<path d="M${-w / 2} -60 V-320 Q${-w / 2} -440 0 -480 Q${w / 2} -440 ${w / 2} -320 V-60 Z" fill="url(#cylW)" stroke="${INKP}" stroke-width="8"/>`;
    s += `<clipPath id="usnose"><path d="M${-w / 2} -320 Q${-w / 2} -440 0 -480 Q${w / 2} -440 ${w / 2} -320 Z"/></clipPath><g clip-path="url(#usnose)"><rect x="${-w / 2}" y="-490" width="${w}" height="140" fill="url(#cylR)"/></g>`;
    s += `<path d="M${-w / 2} -350 Q0 -338 ${w / 2} -350" fill="none" stroke="${INKP}" stroke-width="5"/><circle cx="0" cy="-478" r="7" fill="url(#cylM)" stroke="${INKP}" stroke-width="3"/>`;
    s += cylBand(w, -228, 22, 'url(#cylB)') + cylBand(w, -206, 14, 'url(#cylW)') + cylBand(w, -192, 14, 'url(#cylR)') + cylBand(w, -178, 14, 'url(#cylW)') + cylBand(w, -164, 14, 'url(#cylR)');
    for (let i = 0; i < 4; i++) s += `<path transform="translate(${-36 + i * 24} -214) scale(0.55)" d="M0 -12 L3.5 -4 L12 -3.7 L5.5 2 L7.4 10 L0 5.6 L-7.4 10 L-5.5 2 L-12 -3.7 L-3.5 -4 Z" fill="#fff" stroke="${INKP}" stroke-width="2.4"/>`;
    s += seam(w, -300) + rivets(w, -300) + seam(w, -120) + rivets(w, -120) + portP(-268);
    s += `<rect x="${-w / 2 + 70}" y="-140" width="26" height="40" rx="4" fill="url(#cylM)" stroke="${INKP}" stroke-width="3"/><text x="0" y="-80" font-family="Arial Black, Arial" font-size="24" text-anchor="middle" fill="#283f8f" stroke="#fff" stroke-width="3" paint-order="stroke">USA</text>`;
    s += spec(-w / 2 + 14, -420, -80) + fins2('cylR', w, -170) + nozzle(w);
    return s; },
  rocket_jp: () => { const w = 112; let s = `<path d="M${-w / 2} -60 V-300 Q${-w / 2} -460 0 -510 Q${w / 2} -460 ${w / 2} -300 V-60 Z" fill="url(#cylW)" stroke="${INKP}" stroke-width="8"/>`;
    s += `<ellipse cx="4" cy="-196" rx="32" ry="36" fill="url(#cylR)" stroke="${INKP}" stroke-width="5"/><ellipse cx="-6" cy="-206" rx="10" ry="12" fill="#fff" opacity="0.35"/>`;
    s += cylBand(w, -340, 12, 'url(#cylB)', 9) + cylBand(w, -326, 5, '#e8e8ee', 9) + seam(w, -120, 9) + rivets(w, -120, 6, 9) + seam(w, -280, 9) + rivets(w, -280, 6, 9) + portP(-410, 24);
    for (let i = 0; i < 3; i++) s += `<rect x="${w / 2 - 22}" y="${-260 + i * 14}" width="12" height="8" rx="2" fill="#4a4f58"/>`;
    s += spec(-w / 2 + 13, -440, -80) + fins2('cylR', w, -160) + nozzle(w);
    return s; },
  rocket_it: () => { let s = '';   // brick pizza-oven rocket: dome of bricks, stone arch, live fire, chimney
    const dome = `M-112 -60 V-180 Q-112 -330 0 -342 Q112 -330 112 -180 V-60 Z`;
    s += `<path d="${dome}" fill="url(#cylBrick)" stroke="${INKP}" stroke-width="8"/><clipPath id="itdome"><path d="${dome}"/></clipPath><g clip-path="url(#itdome)">`;
    for (let row = 0; row < 14; row++) { const y = -82 - row * 20; for (let c = -7; c <= 7; c++) { const x = c * 34 + (row % 2) * 17; const tone = ['#b8532f', '#c9653c', '#a9472a', '#d57247'][(row * 7 + c * 3 + 20) % 4];
      s += `<rect x="${x - 15}" y="${y - 8}" width="30" height="16" rx="3" fill="${tone}" stroke="#6b2c18" stroke-width="2"/><path d="M${x - 12} ${y - 5} h18" stroke="#f09a70" stroke-width="2" opacity="0.6"/>`; } }
    s += `<rect x="-120" y="-350" width="240" height="300" fill="url(#cylShade)"/><path d="M-40 -140 Q0 -200 40 -140 Q30 -230 0 -250 Q-30 -230 -40 -140 Z" fill="#1d120c" opacity="0.35"/></g>`;
    // stone arch + fire
    s += `<path d="M-66 -60 V-128 A66 66 0 0 1 66 -128 V-60 Z" fill="#1a0e08" stroke="${INKP}" stroke-width="6"/><ellipse cx="0" cy="-80" rx="58" ry="40" fill="url(#fireR)"/>`;
    s += `<path d="M-44 -64 Q-36 -104 -16 -92 Q-8 -126 8 -104 Q22 -130 30 -96 Q46 -100 44 -64 Z" fill="#ff8a1e" stroke="#b44a0a" stroke-width="2"/><path d="M-26 -64 Q-18 -92 -4 -84 Q6 -104 16 -84 Q28 -90 26 -64 Z" fill="#ffd34a"/><path d="M-10 -64 Q0 -82 10 -64 Z" fill="#fff6c8"/>`;
    s += `<rect x="-40" y="-70" width="80" height="10" rx="4" fill="#5a3418" stroke="${INKP}" stroke-width="2"/>`;
    for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8, x0 = Math.cos(a) * 66, y0 = -128 + Math.sin(a) * 66, x1 = Math.cos(a) * 86, y1 = -128 + Math.sin(a) * 86, a2 = a + Math.PI / 8, x2 = Math.cos(a2) * 86, y2 = -128 + Math.sin(a2) * 86, x3 = Math.cos(a2) * 66, y3 = -128 + Math.sin(a2) * 66;
      s += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${x3.toFixed(1)} ${y3.toFixed(1)} Z" fill="${i % 2 ? '#d8d1c2' : '#c4bcab'}" stroke="${INKP}" stroke-width="3"/>`; }
    s += `<path d="M-86 -60 V-128 M86 -60 V-128" stroke="${INKP}" stroke-width="3"/><rect x="-92" y="-128" width="20" height="68" fill="#cfc7b6" stroke="${INKP}" stroke-width="3"/><rect x="72" y="-128" width="20" height="68" fill="#bdb4a2" stroke="${INKP}" stroke-width="3"/>`;
    // tricolour band + chimney
    s += `<path d="M-116 -214 Q0 -202 116 -214 V-190 Q0 -178 -116 -190 Z" fill="#f7f5ef" stroke="${INKP}" stroke-width="4"/><path d="M-116 -214 Q-77 -210 -39 -208 V-184 Q-77 -186 -116 -190 Z" fill="#159a4e"/><path d="M39 -208 Q77 -210 116 -214 V-190 Q77 -186 39 -184 Z" fill="#d4303a"/><path d="M-116 -214 Q0 -202 116 -214 V-190 Q0 -178 -116 -190 Z" fill="none" stroke="${INKP}" stroke-width="4"/>`;
    s += `<rect x="38" y="-426" width="44" height="116" fill="url(#cylBrick)" stroke="${INKP}" stroke-width="7"/>` + [0, 1, 2, 3, 4].map(i => `<path d="M38 ${-406 + i * 22} H82" stroke="#6b2c18" stroke-width="2"/>`).join('') + `<rect x="28" y="-440" width="64" height="18" rx="3" fill="url(#cylM)" stroke="${INKP}" stroke-width="5"/>`;
    s += fins2('cylG', 224, -160) + nozzle(200);
    return s; },
  rocket_fr: () => { let s = `<path d="M-52 -60 V-470 Q-52 -540 0 -556 Q52 -540 52 -470 V-60 Z" fill="url(#cylBread)" stroke="${INKP}" stroke-width="8"/>`;   // baguette rocket
    for (let i = 0; i < 6; i++) s += scoring(0, -130 - i * 64, 30, -24);
    s += flour(90, -540, -80, 60, 11) + `<path d="M-40 -470 Q-44 -300 -40 -90" stroke="#fff3cf" stroke-width="8" opacity="0.45" fill="none" stroke-linecap="round"/>`;
    s += `<ellipse cx="0" cy="-546" rx="58" ry="20" fill="#24242c" stroke="${INKP}" stroke-width="5"/><ellipse cx="-12" cy="-552" rx="30" ry="7" fill="#4a4a56" opacity="0.7"/><path d="M0 -566 q2 -12 8 -14" stroke="${INKP}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    s += fins2('cylB', 104, -160) + nozzle(104);
    return s; },
  baguette_half: () => `<g transform="rotate(30)"><path d="M-52 0 V-220 Q-52 -280 0 -296 Q52 -280 52 -220 V0 Z" fill="url(#cylBread)" stroke="${INKP}" stroke-width="8"/>${[0, 1, 2].map(i => scoring(0, -70 - i * 64, 30, -24)).join('')}${flour(90, -280, -20, 26, 5)}` +
    `<path d="M-52 0 L-38 -16 L-24 4 L-8 -18 L8 2 L22 -16 L38 4 L52 -10 L52 6 Q0 18 -52 6 Z" fill="#f6e2b4" stroke="${INKP}" stroke-width="6" stroke-linejoin="round"/>` + [[-30, -2], [-6, -6], [16, -3], [34, -1]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.5" fill="#d9b66e"/>`).join('') + `</g>`,
  rocket_gb: () => { let s = '';   // porcelain teapot rocket with willow-blue decoration and gold trim
    const body = `M-124 -60 Q-168 -232 0 -284 Q168 -232 124 -60 Z`;
    s += `<path d="M118 -150 Q200 -168 222 -262 L244 -256 Q236 -150 128 -96 Z" fill="url(#cylW)" stroke="${INKP}" stroke-width="7" stroke-linejoin="round"/><ellipse cx="233" cy="-259" rx="12" ry="5" fill="#9aa6bf" stroke="${INKP}" stroke-width="3"/>`;
    s += `<path d="M-118 -120 Q-224 -150 -204 -222 Q-184 -274 -110 -232" fill="none" stroke="${INKP}" stroke-width="32" stroke-linecap="round"/><path d="M-118 -120 Q-224 -150 -204 -222 Q-184 -274 -110 -232" fill="none" stroke="#eef1f8" stroke-width="20" stroke-linecap="round"/><path d="M-130 -128 Q-210 -156 -196 -214" fill="none" stroke="#fff" stroke-width="5" opacity="0.8" stroke-linecap="round"/>`;
    s += `<path d="${body}" fill="url(#porc)" stroke="${INKP}" stroke-width="8"/><clipPath id="gbb"><path d="${body}"/></clipPath><g clip-path="url(#gbb)">`;
    s += `<path d="M-170 -176 Q0 -150 170 -176 V-140 Q0 -114 -170 -140 Z" fill="#23409a"/><path d="M-170 -166 Q0 -140 170 -166 V-150 Q0 -124 -170 -150 Z" fill="#d4303a"/><path d="M-170 -170 Q0 -144 170 -170" stroke="#fff" stroke-width="3" fill="none"/><path d="M-170 -146 Q0 -120 170 -146" stroke="#fff" stroke-width="3" fill="none"/>`;
    for (let i = 0; i < 7; i++) { const x = -105 + i * 35; s += `<path d="M${x} -218 q8 -16 16 0 q-8 16 -16 0 M${x + 8} -202 v10 M${x - 4} -196 q12 4 24 0" fill="none" stroke="#3d64b8" stroke-width="2.6" stroke-linecap="round"/>`; }
    for (let i = 0; i < 9; i++) s += `<circle cx="${-112 + i * 28}" cy="-96" r="4" fill="#3d64b8"/>`;
    s += `<path d="M-170 -238 Q0 -214 170 -238" stroke="#d9a62e" stroke-width="5" fill="none"/><path d="M-170 -82 Q0 -60 170 -82" stroke="#d9a62e" stroke-width="5" fill="none"/></g>`;
    s += `<path d="${body}" fill="none" stroke="${INKP}" stroke-width="8"/><path d="M-100 -230 Q-128 -170 -106 -90" stroke="#fff" stroke-width="12" opacity="0.7" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M-74 -278 Q0 -326 74 -278 Z" fill="url(#porc)" stroke="${INKP}" stroke-width="7"/><path d="M-74 -278 Q0 -266 74 -278" stroke="#d9a62e" stroke-width="4" fill="none"/><circle cx="0" cy="-322" r="17" fill="url(#goldR)" stroke="${INKP}" stroke-width="5"/><circle cx="-5" cy="-327" r="5" fill="#fff" opacity="0.7"/>`;
    s += nozzle(150);
    return s; },
  pizza: () => { let s = `<ellipse cx="0" cy="-14" rx="76" ry="25" fill="url(#crust)" stroke="${INKP}" stroke-width="6"/><ellipse cx="0" cy="-18" rx="62" ry="18" fill="#c8332c" stroke="#7a1a16" stroke-width="2.5"/>`;
    for (const [x, y, rx] of [[-30, -18, 14], [4, -24, 16], [30, -16, 12], [-8, -12, 12], [18, -26, 9], [-40, -22, 8]]) s += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.42}" fill="#ffe9a0" stroke="#d9a94a" stroke-width="1.6"/>`;
    for (const [x, y] of [[-24, -22], [18, -18], [-2, -28], [36, -24], [-42, -16], [6, -12]]) s += `<ellipse cx="${x}" cy="${y}" rx="8" ry="4.2" fill="#b0222c" stroke="${INKP}" stroke-width="1.8"/><ellipse cx="${x - 2}" cy="${y - 1.4}" rx="3" ry="1.3" fill="#ff8a8a" opacity="0.7"/>`;
    for (const [x, y, a] of [[-14, -20, 20], [26, -22, -30], [-34, -12, 60]]) s += `<path transform="translate(${x} ${y}) rotate(${a})" d="M-6 0 Q0 -5 6 0 Q0 5 -6 0 Z" fill="#2f8a3a" stroke="#14501d" stroke-width="1.2"/>`;
    s += `<path d="M-70 -8 Q0 14 70 -8" stroke="#8a4c16" stroke-width="3" fill="none" opacity="0.5"/><path d="M-30 -42 q6 -16 0 -32 q-6 -14 2 -26 M2 -46 q6 -16 0 -32 q-6 -14 2 -26 M32 -42 q6 -16 0 -32" stroke="#fff" stroke-width="5" fill="none" opacity="0.75" stroke-linecap="round"/>`;
    return s; },
  flagpole_us: () => `<rect x="-4" y="-260" width="8" height="260" fill="url(#cylM)" stroke="${INKP}" stroke-width="4"/><g transform="translate(4 -258)"><rect width="110" height="70" fill="#fff" stroke="${INKP}" stroke-width="4"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect y="${i * 10}" width="110" height="5" fill="#c8202e"/>`).join('')}<rect width="46" height="38" fill="#283f8f"/></g>`,
  cone: () => `<path d="M-26 -4 L-8 -72 Q0 -76 8 -72 L26 -4 Z" fill="url(#cylO)" stroke="${INKP}" stroke-width="5" stroke-linejoin="round"/><path d="M-19 -30 Q0 -26 19 -30 L15 -46 Q0 -43 -15 -46 Z" fill="#f4f4f0" stroke="${INKP}" stroke-width="2"/><path d="M-6 -68 L-14 -12" stroke="#fff" stroke-width="4" opacity="0.5" stroke-linecap="round"/><rect x="-36" y="-10" width="72" height="12" rx="3" fill="url(#cylO)" stroke="${INKP}" stroke-width="4"/>`,
  barrel: () => `<path d="M-36 -108 Q-42 -55 -36 -2 Q0 6 36 -2 Q42 -55 36 -108 Q0 -116 -36 -108 Z" fill="url(#cylB)" stroke="${INKP}" stroke-width="6"/><ellipse cx="0" cy="-108" rx="36" ry="8" fill="#5a86c8" stroke="${INKP}" stroke-width="4"/><circle cx="14" cy="-109" r="5" fill="url(#cylM)" stroke="${INKP}" stroke-width="2"/>` +
    `<path d="M-40 -78 Q0 -70 40 -78 M-40 -32 Q0 -24 40 -32" stroke="${INKP}" stroke-width="5" fill="none"/><path d="M-38 -74 Q0 -66 38 -74 M-38 -28 Q0 -20 38 -28" stroke="#9cc0ef" stroke-width="2" fill="none"/><rect x="-22" y="-66" width="44" height="26" rx="3" fill="#f6c32c" stroke="${INKP}" stroke-width="2.5"/><text x="0" y="-47" font-family="Arial Black, Arial" font-size="13" text-anchor="middle" fill="${INKP}">FUEL</text><path d="M-26 -104 Q-30 -55 -26 -8" stroke="#fff" stroke-width="5" opacity="0.4" fill="none" stroke-linecap="round"/>`,
  rock: () => `<path d="M-70 0 Q-82 -48 -34 -66 Q8 -92 50 -62 Q88 -36 72 0 Z" fill="#a7a0c0" stroke="${INKP}" stroke-width="6"/><path d="M8 -74 Q58 -52 66 -4 L26 -4 Q38 -40 8 -74 Z" fill="#6f6890" opacity="0.55"/><path d="M-34 -64 Q-10 -78 10 -70 L-6 -40 Q-30 -40 -34 -64 Z" fill="#c9c3dd" opacity="0.8"/><path d="M-10 -34 l12 10 l-4 14 M30 -46 l-8 18" stroke="#5f587f" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-50 -40 q16 -18 36 -18" stroke="#fff" stroke-width="4" opacity="0.55" fill="none" stroke-linecap="round"/>`,
};
export const ROCKETS = new Set(['rocket_us', 'rocket_it', 'rocket_fr', 'rocket_gb', 'rocket_jp']);

export const WORLDS = {
  ...ITALY_WORLDS,
  launchfield: { sky: skyPlate('launch_sky', '#2d7fdc', '#cfe9fb', '#7894c9'), wall: { z: -11, x0: 0, w: 38, h: 11, AW: 4400, AH: 1300, art: `<image href="${PLATE('launch_wall')}" width="4400" height="1300" preserveAspectRatio="none"/>` }, floor: floorGrass, light: { rim: '#ffe08a', dir: -1 },
    scenery: [{ kind: 'cone', x: -8.6, z: 2.6 }, { kind: 'cone', x: 8.4, z: 2.4 }, { kind: 'barrel', x: -10.2, z: -1.5 }, { kind: 'barrel', x: -9.4, z: -2.6 }, { kind: 'barrel', x: 9.8, z: -2.0 }, { kind: 'cone', x: 0, z: 3.6, s: 0.8 }] },
  moon: { sky: skyPlate('moon_sky', '#04061a', '#2a2f6e', '#8e87ad'), wall: { z: -20, x0: 0, w: 70, h: 15.4, AW: 5000, AH: 1100, art: `<image href="${PLATE('moon_wall')}" width="5000" height="1100" preserveAspectRatio="none"/>` }, floor: floorMoon, light: { rim: '#9fd8ff', dir: 1 },
    scenery: [{ kind: 'rock', x: -6.5, z: -3.5, s: 1.4 }, { kind: 'rock', x: 7.5, z: -5, s: 1.8 }, { kind: 'rock', x: -10, z: 1, s: 1.0 }, { kind: 'rock', x: 10, z: 1.5, s: 0.9 }, { kind: 'rock', x: 2.5, z: -10, s: 2.2 }] },
};
export const EXTRA_PATTERNS = `<defs><linearGradient id="cylW" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9bcc8"/><stop offset="0.16" stop-color="#ffffff"/><stop offset="0.42" stop-color="#f2f1ec"/><stop offset="0.78" stop-color="#cfccc6"/><stop offset="1" stop-color="#8f8c98"/></linearGradient><linearGradient id="cylR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7e161d"/><stop offset="0.18" stop-color="#ff6f63"/><stop offset="0.42" stop-color="#d8323b"/><stop offset="0.82" stop-color="#9c1f27"/><stop offset="1" stop-color="#651218"/></linearGradient><linearGradient id="cylB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#16295e"/><stop offset="0.18" stop-color="#5f86d8"/><stop offset="0.42" stop-color="#2f58a8"/><stop offset="0.82" stop-color="#1e3a7a"/><stop offset="1" stop-color="#132554"/></linearGradient><linearGradient id="cylG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0d5a2c"/><stop offset="0.18" stop-color="#4fcf7f"/><stop offset="0.42" stop-color="#1a9a50"/><stop offset="0.82" stop-color="#11703a"/><stop offset="1" stop-color="#0a4a24"/></linearGradient><linearGradient id="cylO" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8430e"/><stop offset="0.18" stop-color="#ffb070"/><stop offset="0.42" stop-color="#f2792b"/><stop offset="0.85" stop-color="#b8501a"/><stop offset="1" stop-color="#8a3a0e"/></linearGradient><linearGradient id="cylM" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2e36"/><stop offset="0.22" stop-color="#b6bec9"/><stop offset="0.45" stop-color="#6d7582"/><stop offset="0.8" stop-color="#3c424c"/><stop offset="1" stop-color="#22262d"/></linearGradient><linearGradient id="cylBread" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a5a1c"/><stop offset="0.2" stop-color="#f7cf86"/><stop offset="0.45" stop-color="#e3a44c"/><stop offset="0.82" stop-color="#b06a24"/><stop offset="1" stop-color="#7a4212"/></linearGradient><linearGradient id="cylBrick" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6e2c16"/><stop offset="0.22" stop-color="#e07c4f"/><stop offset="0.48" stop-color="#c3603a"/><stop offset="0.85" stop-color="#7c3218"/><stop offset="1" stop-color="#5a2410"/></linearGradient><linearGradient id="cylShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.25"/><stop offset="0.3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></linearGradient><radialGradient id="porc" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#eef1f8"/><stop offset="1" stop-color="#b8c0d4"/></radialGradient><radialGradient id="glassR" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#d8f3ff"/><stop offset="0.5" stop-color="#6fc0ec"/><stop offset="1" stop-color="#2a6aa8"/></radialGradient><radialGradient id="goldR" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#fff2b0"/><stop offset="0.5" stop-color="#f0b83a"/><stop offset="1" stop-color="#a8721a"/></radialGradient><radialGradient id="fireR" cx="0.5" cy="0.8" r="0.7"><stop offset="0" stop-color="#ffcf5a" stop-opacity="0.95"/><stop offset="0.6" stop-color="#ff6a1a" stop-opacity="0.5"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></radialGradient><radialGradient id="crust" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#f6cf7a"/><stop offset="0.7" stop-color="#e0a24a"/><stop offset="1" stop-color="#a8641f"/></radialGradient><linearGradient id="flameG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset="0.35" stop-color="#ffd34a"/><stop offset="0.75" stop-color="#ff7a1a"/><stop offset="1" stop-color="#e2401a" stop-opacity="0.2"/></linearGradient><radialGradient id="smokeG" cx="0.4" cy="0.3" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#e6e8ee"/><stop offset="1" stop-color="#a9adb9"/></radialGradient><pattern id="brickp" width="40" height="22" patternUnits="userSpaceOnUse"><rect width="40" height="22" fill="none"/><path d="M0 0 H40 M0 11 H40 M10 0 V11 M30 11 V22" stroke="#17100c" stroke-width="2.4" opacity="0.75"/></pattern></defs>`;
