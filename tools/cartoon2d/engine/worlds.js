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
export const PLATE_URLS = ['launch_sky', 'launch_wall', 'moon_sky', 'moon_wall', 'grain'].map(PLATE);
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
const fins = (col, w, y) => `<path d="M${-w / 2} ${y} L${-w / 2 - 60} ${y + 70} L${-w / 2 - 60} ${y + 100} L${-w / 2} ${y + 80} Z M${w / 2} ${y} L${w / 2 + 60} ${y + 70} L${w / 2 + 60} ${y + 100} L${w / 2} ${y + 80} Z" fill="${col}" stroke="#17100c" stroke-width="7" stroke-linejoin="round"/>`;
const porthole = (y, r = 30) => `<circle cx="0" cy="${y}" r="${r + 8}" fill="#c9ccd6" stroke="#17100c" stroke-width="6"/><circle cx="0" cy="${y}" r="${r}" fill="#7cc8f0" stroke="#17100c" stroke-width="5"/><path d="M${-r * 0.5} ${y - r * 0.2} a${r * 0.6} ${r * 0.6} 0 0 1 ${r * 0.5} ${-r * 0.45}" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`;
const shadeR = (w, y0, y1) => `<path d="M${w * 0.12} ${y0} H${w / 2} V${y1} H${w * 0.12} Z" fill="#3a2c6a" opacity="0.18"/><path d="M${w * 0.12} ${y0} H${w / 2} V${y1} H${w * 0.12} Z" fill="url(#hatch)" opacity="0.3"/>`;
export const PROPS = {
  rocket_us: () => { const w = 120; let s = `<path d="M${-w / 2} -60 V-330 Q0 -470 ${w / 2} -330 V-60 Z" fill="#f4f2ec" stroke="#17100c" stroke-width="8"/>`;
    s += `<path d="M${-w / 2 + 4} -330 Q0 -470 ${w / 2 - 4} -330 Z" fill="#d4303a" stroke="#17100c" stroke-width="6"/>`;
    for (let i = 0; i < 3; i++) s += `<rect x="${-w / 2}" y="${-130 - i * 34}" width="${w}" height="16" fill="${i % 2 ? '#283f8f' : '#d4303a'}" stroke="#17100c" stroke-width="3"/>`;
    s += porthole(-260) + shadeR(w, -330, -60) + fins('#d4303a', w, -150) + `<path d="M-40 -60 L-50 0 H50 L40 -60 Z" fill="#5a6270" stroke="#17100c" stroke-width="7"/>`;
    for (let i = 0; i < 3; i++) s += `<path d="M${-30 + i * 30} -${205} l5 10 l11 1 l-8 7 l3 11 l-11 -6 l-10 6 l3 -11 l-8 -7 l11 -1 Z" fill="#fff" stroke="#17100c" stroke-width="2"/>`;
    return s; },
  rocket_it: () => { let s = '';   // brick pizza-oven rocket
    s += `<path d="M-110 -60 V-180 Q-110 -330 0 -340 Q110 -330 110 -180 V-60 Z" fill="#c8643c" stroke="#17100c" stroke-width="8"/><path d="M-110 -60 V-180 Q-110 -330 0 -340 Q110 -330 110 -180 V-60 Z" fill="url(#brickp)"/>`;
    s += `<path d="M-60 -60 V-130 A60 60 0 0 1 60 -130 V-60 Z" fill="#2a1408" stroke="#17100c" stroke-width="7"/><path d="M-40 -66 Q0 -110 40 -66 Z" fill="#ff9a2a"/><path d="M-24 -66 Q0 -96 24 -66 Z" fill="#ffe36a"/>`;
    s += `<rect x="40" y="-420" width="40" height="110" fill="#9a4a2c" stroke="#17100c" stroke-width="7"/><rect x="32" y="-430" width="56" height="16" fill="#5a6270" stroke="#17100c" stroke-width="5"/>`;
    s += `<path d="M-115 -200 H115 V-176 H-115 Z" fill="#f7f5ef" stroke="#17100c" stroke-width="4"/><rect x="-115" y="-200" width="76" height="24" fill="#159a4e" stroke="#17100c" stroke-width="4"/><rect x="39" y="-200" width="76" height="24" fill="#d4303a" stroke="#17100c" stroke-width="4"/>`;
    s += fins('#159a4e', 220, -150) + `<path d="M-70 -60 L-80 0 H80 L70 -60 Z" fill="#5a6270" stroke="#17100c" stroke-width="7"/>` + shadeR(220, -320, -60);
    return s; },
  rocket_fr: () => { let s = `<path d="M-50 -60 V-480 Q0 -560 50 -480 V-60 Z" fill="#e0a44a" stroke="#17100c" stroke-width="8"/>`;   // baguette rocket
    for (let i = 0; i < 6; i++) s += `<path d="M-34 ${-140 - i * 62} q34 -26 68 -6" fill="none" stroke="#9a5a1c" stroke-width="9" stroke-linecap="round"/><path d="M-30 ${-140 - i * 62} q30 -22 60 -6" fill="none" stroke="#f6d38a" stroke-width="4" stroke-linecap="round"/>`;
    s += shadeR(100, -480, -60) + fins('#23409a', 100, -150) + `<path d="M-40 -60 L-48 0 H48 L40 -60 Z" fill="#5a6270" stroke="#17100c" stroke-width="7"/>`;
    s += `<ellipse cx="0" cy="-528" rx="52" ry="18" fill="#1d1d24" stroke="#17100c" stroke-width="5"/><circle cx="0" cy="-548" r="8" fill="#1d1d24"/>`;   // beret
    return s; },
  baguette_half: () => `<g transform="rotate(30)"><path d="M-50 0 V-220 Q0 -290 50 -220 V0 L30 -14 L10 6 L-10 -14 L-30 6 Z" fill="#e0a44a" stroke="#17100c" stroke-width="8"/>${[0, 1, 2].map(i => `<path d="M-34 ${-60 - i * 60} q34 -26 68 -6" fill="none" stroke="#9a5a1c" stroke-width="9" stroke-linecap="round"/>`).join('')}</g>`,
  rocket_gb: () => { let s = '';   // teapot rocket
    s += `<path d="M-120 -60 Q-160 -230 0 -280 Q160 -230 120 -60 Z" fill="#f4f6fb" stroke="#17100c" stroke-width="8"/>`;
    s += `<path d="M-136 -160 H136" stroke="#23409a" stroke-width="30"/><path d="M-136 -160 H136" stroke="#d4303a" stroke-width="10"/>`;
    s += `<path d="M118 -150 Q200 -170 220 -260 L240 -255 Q230 -150 128 -100 Z" fill="#f4f6fb" stroke="#17100c" stroke-width="7"/>`;   // spout
    s += `<path d="M-118 -120 Q-220 -150 -200 -220 Q-180 -270 -110 -230" fill="none" stroke="#17100c" stroke-width="30"/><path d="M-118 -120 Q-220 -150 -200 -220 Q-180 -270 -110 -230" fill="none" stroke="#f4f6fb" stroke-width="18"/>`;
    s += `<path d="M-70 -275 Q0 -320 70 -275 Z" fill="#dfe6f2" stroke="#17100c" stroke-width="7"/><circle cx="0" cy="-318" r="16" fill="#f0b23a" stroke="#17100c" stroke-width="5"/>`;
    for (let i = 0; i < 5; i++) s += `<path d="M${-80 + i * 40} -230 q10 -14 20 0 q-10 14 -20 0" fill="#7d9bd6" stroke="#17100c" stroke-width="2"/>`;
    s += shadeR(240, -270, -60) + `<path d="M-60 -60 L-70 0 H70 L60 -60 Z" fill="#5a6270" stroke="#17100c" stroke-width="7"/>`;
    return s; },
  rocket_jp: () => { const w = 110; let s = `<path d="M${-w / 2} -60 V-300 Q${-w / 2} -460 0 -500 Q${w / 2} -460 ${w / 2} -300 V-60 Z" fill="#f7f7f4" stroke="#17100c" stroke-width="8"/>`;
    s += `<circle cx="0" cy="-200" r="34" fill="#c8202e" stroke="#17100c" stroke-width="6"/><path d="M${-w / 2} -330 H${w / 2}" stroke="#2a63b8" stroke-width="12"/><path d="M${-w / 2} -330 H${w / 2}" stroke="#17100c" stroke-width="2"/>`;
    s += porthole(-400, 24) + shadeR(w, -460, -60) + fins('#c8202e', w, -140) + `<path d="M-38 -60 L-46 0 H46 L38 -60 Z" fill="#5a6270" stroke="#17100c" stroke-width="7"/>`;
    return s; },
  pizza: () => `<ellipse cx="0" cy="-18" rx="70" ry="22" fill="#e9b25a" stroke="#17100c" stroke-width="6"/><ellipse cx="0" cy="-22" rx="56" ry="15" fill="#d9473f" stroke="#17100c" stroke-width="3"/>` +
    [[-24, -24], [18, -20], [-2, -30], [30, -28], [-36, -18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#b8252e" stroke="#17100c" stroke-width="2"/>`).join('') + `<path d="M-30 -34 q4 -16 0 -30 M0 -40 q4 -16 0 -30 M30 -34 q4 -16 0 -30" stroke="#fff" stroke-width="5" fill="none" opacity="0.8" stroke-linecap="round"/>`,
  flagpole_us: () => `<rect x="-4" y="-260" width="8" height="260" fill="#c9ccd6" stroke="#17100c" stroke-width="4"/><g transform="translate(4 -258)"><rect width="110" height="70" fill="#fff" stroke="#17100c" stroke-width="4"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect y="${i * 10}" width="110" height="5" fill="#c8202e"/>`).join('')}<rect width="46" height="38" fill="#283f8f"/></g>`,
  cone: () => `<path d="M-26 0 L-8 -70 H8 L26 0 Z" fill="#f2792b" stroke="#17100c" stroke-width="5"/><path d="M-18 -30 H18" stroke="#fff" stroke-width="10"/><rect x="-34" y="-8" width="68" height="10" rx="3" fill="#f2792b" stroke="#17100c" stroke-width="4"/>`,
  barrel: () => `<rect x="-36" y="-110" width="72" height="110" rx="10" fill="#2f6fbf" stroke="#17100c" stroke-width="6"/><path d="M-36 -78 H36 M-36 -34 H36" stroke="#17100c" stroke-width="5"/>` + shadeR(72, -110, 0) + `<text x="0" y="-48" font-family="Arial Black" font-size="22" text-anchor="middle" fill="#fff" stroke="#17100c" stroke-width="3" paint-order="stroke">FUEL</text>`,
  rock: () => `<path d="M-70 0 Q-80 -50 -30 -66 Q10 -90 50 -60 Q86 -36 70 0 Z" fill="#a7a0c0" stroke="#17100c" stroke-width="6"/><path d="M10 -70 Q60 -50 66 -4 L30 -4 Q40 -40 10 -70 Z" fill="#3a2c6a" opacity="0.2"/><path d="M-40 -50 q20 -14 40 -10" stroke="#fff" stroke-width="5" opacity="0.5" fill="none" stroke-linecap="round"/>`,
};
export const ROCKETS = new Set(['rocket_us', 'rocket_it', 'rocket_fr', 'rocket_gb', 'rocket_jp']);

export const WORLDS = {
  launchfield: { sky: skyPlate('launch_sky', '#2d7fdc', '#cfe9fb', '#7894c9'), wall: { z: -11, x0: 0, w: 38, h: 11, AW: 4400, AH: 1300, art: `<image href="${PLATE('launch_wall')}" width="4400" height="1300" preserveAspectRatio="none"/>` }, floor: floorGrass, light: { rim: '#ffe08a', dir: -1 },
    scenery: [{ kind: 'cone', x: -8.6, z: 2.6 }, { kind: 'cone', x: 8.4, z: 2.4 }, { kind: 'barrel', x: -10.2, z: -1.5 }, { kind: 'barrel', x: -9.4, z: -2.6 }, { kind: 'barrel', x: 9.8, z: -2.0 }, { kind: 'cone', x: 0, z: 3.6, s: 0.8 }] },
  moon: { sky: skyPlate('moon_sky', '#04061a', '#2a2f6e', '#8e87ad'), wall: { z: -20, x0: 0, w: 70, h: 15.4, AW: 5000, AH: 1100, art: `<image href="${PLATE('moon_wall')}" width="5000" height="1100" preserveAspectRatio="none"/>` }, floor: floorMoon, light: { rim: '#9fd8ff', dir: 1 },
    scenery: [{ kind: 'rock', x: -6.5, z: -3.5, s: 1.4 }, { kind: 'rock', x: 7.5, z: -5, s: 1.8 }, { kind: 'rock', x: -10, z: 1, s: 1.0 }, { kind: 'rock', x: 10, z: 1.5, s: 0.9 }, { kind: 'rock', x: 2.5, z: -10, s: 2.2 }] },
};
export const EXTRA_PATTERNS = `<defs><pattern id="brickp" width="40" height="22" patternUnits="userSpaceOnUse"><rect width="40" height="22" fill="none"/><path d="M0 0 H40 M0 11 H40 M10 0 V11 M30 11 V22" stroke="#17100c" stroke-width="2.4" opacity="0.75"/></pattern></defs>`;
