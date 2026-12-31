// Drawings for the engine & aircraft systems course: induction (carburetor,
// fuel injection), ignition (dual magnetos), propeller (fixed-pitch,
// constant-speed), fuel system (gravity-feed, fuel-pump, vapor lock, primer)
// and the electrical system (battery, alternator, bus, ammeter). Own
// drawings, made live as SVG. Schematic only, not to scale.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const text = (x, y, s, { size = 10, fill = '#10263d', weight = 400, anchor = 'middle' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
export function lines(s, n) {
  const out = [];
  let cur = '';
  for (const w of String(s).split(' ')) {
    if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) out.push(cur);
  return out;
}
const box = (x, y, w, h, fill, stroke = '#555', sw = 1.2, rx = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const arrow = (x1, y1, x2, y2, color = '#1d5fb4') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2.2"/><path d="M${x2} ${y2} l-6 -3 l1 6 z" fill="${color}"/>`;
const snow = (x, y) => `<g stroke="#9bc3e8" stroke-width="1.4"><line x1="${x - 5}" y1="${y}" x2="${x + 5}" y2="${y}"/><line x1="${x}" y1="${y - 5}" x2="${x}" y2="${y + 5}"/><line x1="${x - 3.5}" y1="${y - 3.5}" x2="${x + 3.5}" y2="${y + 3.5}"/><line x1="${x - 3.5}" y1="${y + 3.5}" x2="${x + 3.5}" y2="${y - 3.5}"/></g>`;

const banner = (note) => {
  if (!note) return '';
  const nl = lines(note, 40);
  let s = box(0, 170 - 8 - nl.length * 12, 240, 8 + nl.length * 12, '#10263d', 'none', 0, 0) + '';
  s = `<rect x="0" y="${170 - 8 - nl.length * 12}" width="240" height="${8 + nl.length * 12}" fill="#10263d" opacity="0.85"/>`;
  nl.forEach((ln, k) => { s += text(120, 170 - 6 - (nl.length - 1 - k) * 12, ln, { size: 10, fill: '#fff', weight: 700 }); });
  return s;
};

/** A labeled flow of boxes left to right, one may be marked bad (red X). */
function flowSvg(nodes, { bad = null, bg = '#eef3f7' } = {}) {
  let s = `<rect width="240" height="170" fill="${bg}"/>`;
  const n = nodes.length, w = 64, gap = (240 - n * w) / (n + 1);
  nodes.forEach((node, i) => {
    const x = gap + i * (w + gap);
    const y = 46;
    const isBad = node.id === bad;
    s += box(x, y, w, 56, isBad ? '#f6d2cf' : '#fff', isBad ? '#c8102e' : '#555', isBad ? 2.4 : 1.2);
    lines(node.label, 10).forEach((ln, k) => { s += text(x + w / 2, y + 24 + k * 12, ln, { size: 9, weight: 700 }); });
    if (isBad) s += `<path d="M${x + 6} ${y + 6} L${x + w - 6} ${y + 50} M${x + w - 6} ${y + 6} L${x + 6} ${y + 50}" stroke="#c8102e" stroke-width="2.4"/>`;
    if (i < n - 1) s += arrow(x + w + 4, y + 28, x + w + gap - 4, y + 28);
  });
  return s;
}

/** Carburetor venturi schematic. icing: show ice crystals at the throat. */
function carbSvg({ icing = false, heat = false } = {}) {
  let s = `<rect width="240" height="170" fill="#eef3f7"/>`;
  s += box(16, 70, 60, 26, '#fff') + text(46, 86, 'Air in', { size: 9, weight: 700 });
  s += arrow(78, 83, 100, 83);
  // Venturi throat (narrow waist).
  s += `<path d="M100 66 L130 78 L160 66 L160 100 L130 88 L100 100 Z" fill="${icing ? '#dcebf7' : '#fff'}" stroke="#555" stroke-width="1.4"/>`;
  s += text(130, 110, 'Venturi', { size: 9, weight: 700 });
  if (icing) { [[122, 78], [130, 83], [138, 78], [130, 90]].forEach(([x, y]) => { s += snow(x, y); }); }
  s += arrow(162, 83, 182, 83);
  s += box(184, 70, 48, 26, '#fff') + text(208, 86, 'Cylinder', { size: 8.5, weight: 700 });
  if (heat) { s += `<path d="M96 120 Q130 104 164 120" fill="none" stroke="#f08a24" stroke-width="3"/>`; s += text(130, 132, 'Carb heat: hot, less dense air', { size: 9, fill: '#f08a24', weight: 700 }); }
  return s;
}

/** Fuel injection: fuel sprayed just ahead of each cylinder, no venturi. */
function injectSvg() {
  let s = `<rect width="240" height="170" fill="#eef3f7"/>`;
  s += box(16, 70, 60, 26, '#fff') + text(46, 86, 'Air in', { size: 9, weight: 700 });
  s += arrow(78, 83, 182, 83);
  s += box(80, 40, 60, 20, '#fff') + text(110, 54, 'Fuel pump', { size: 8.5, weight: 700 });
  s += arrow(110, 60, 110, 72);
  s += box(184, 70, 48, 26, '#fff') + text(208, 86, 'Cylinder', { size: 8.5, weight: 700 });
  s += arrow(140, 90, 180, 90);
  s += text(160, 108, 'Fuel sprayed right at the cylinder', { size: 8.5, weight: 700 });
  return s;
}

/** Dual magneto ignition: two independent magnetos, two plugs per cylinder. */
function magnetoSvg({ hl = null } = {}) {
  let s = `<rect width="240" height="170" fill="#eef3f7"/>`;
  ['LEFT', 'RIGHT'].forEach((side, i) => {
    const x = i === 0 ? 20 : 150;
    const on = hl === null || hl === side;
    s += box(x, 20, 70, 32, on ? '#fff' : '#dfe4e8', on ? '#1d5fb4' : '#aab2bb', 1.6);
    s += text(x + 35, 40, `${side} magneto`, { size: 9, weight: 700, fill: on ? '#10263d' : '#8a95a1' });
    s += arrow(x + 35, 54, x + 35, 76, on ? '#1d5fb4' : '#aab2bb');
  });
  s += box(60, 80, 120, 24, '#fff');
  s += text(120, 96, 'Cylinder: 2 spark plugs', { size: 9, weight: 700 });
  s += text(120, 120, 'Each magneto fires one plug', { size: 9, weight: 700 });
  s += text(120, 134, 'per cylinder, independent of', { size: 9, weight: 700 });
  s += text(120, 148, 'the aircraft electrical system', { size: 9, weight: 700 });
  return s;
}

/** Ignition switch dial: OFF, R, L, BOTH, START. hl marks the selected position. */
function switchSvg({ hl = 'BOTH' } = {}) {
  let s = `<rect width="240" height="170" fill="#eef3f7"/><circle cx="120" cy="90" r="58" fill="#fff" stroke="#555" stroke-width="1.6"/>`;
  const POS = ['OFF', 'R', 'L', 'BOTH', 'START'];
  POS.forEach((p, i) => {
    const a = (-110 + i * 55) * Math.PI / 180;
    const x = 120 + 42 * Math.cos(a), y = 90 + 42 * Math.sin(a);
    const on = p === hl;
    s += `<circle cx="${x}" cy="${y}" r="15" fill="${on ? '#ffd84a' : '#f4f1e6'}" stroke="${on ? '#c8102e' : '#555'}" stroke-width="${on ? 2.2 : 1}"/>`;
    s += text(x, y + 3.5, p, { size: 8, weight: 800 });
  });
  s += `<circle cx="120" cy="90" r="5" fill="#333"/>`;
  return s;
}

/** Propeller face-on: fixed vs constant-speed (governor box added for constant-speed). */
function propSvg({ kind = 'fixed' } = {}) {
  let s = `<rect width="240" height="170" fill="#e8eef4"/><ellipse cx="90" cy="85" rx="15" ry="15" fill="#555"/>`;
  s += `<path d="M90 85 L82 14 Q90 6 98 14 Z" fill="#33373d"/><path d="M90 85 L98 156 Q90 164 82 156 Z" fill="#33373d"/>`;
  if (kind === 'const') {
    s += box(140, 54, 84, 30, '#fff', '#1d5fb4', 1.6);
    s += text(182, 70, 'Governor', { size: 9, weight: 700 });
    s += text(182, 82, 'holds set RPM', { size: 8, weight: 700 });
    s += arrow(140, 68, 110, 68, '#1d5fb4');
    s += box(140, 96, 84, 30, '#fff');
    s += text(182, 112, 'Throttle sets', { size: 8.5, weight: 700 });
    s += text(182, 124, 'power (MAP)', { size: 8.5, weight: 700 });
  } else {
    s += box(140, 70, 84, 30, '#fff');
    s += text(182, 86, 'Blade angle fixed', { size: 8.5, weight: 700 });
    s += text(182, 98, 'RPM follows airspeed', { size: 8.5, weight: 700 });
  }
  return s;
}

/** Fuel system: gravity (high-wing tanks above the engine) or pump (low-wing, below). */
function fuelSvg({ kind = 'gravity' } = {}) {
  let s = `<rect width="240" height="170" fill="#eef3f7"/>`;
  if (kind === 'gravity') {
    s += box(50, 20, 50, 22, '#cfe3f5') + text(75, 35, 'L tank', { size: 8.5, weight: 700 });
    s += box(140, 20, 50, 22, '#cfe3f5') + text(165, 35, 'R tank', { size: 8.5, weight: 700 });
    s += arrow(75, 44, 110, 80, '#1d5fb4'); s += arrow(165, 44, 130, 80, '#1d5fb4');
    s += box(95, 84, 50, 24, '#fff') + text(120, 100, 'Carburetor', { size: 8.5, weight: 700 });
    s += text(120, 130, 'High wing: gravity feeds the fuel down', { size: 9, weight: 700 });
  } else {
    s += box(50, 110, 50, 22, '#cfe3f5') + text(75, 125, 'L tank', { size: 8.5, weight: 700 });
    s += box(140, 110, 50, 22, '#cfe3f5') + text(165, 125, 'R tank', { size: 8.5, weight: 700 });
    s += arrow(75, 108, 110, 70, '#1d5fb4'); s += arrow(165, 108, 130, 70, '#1d5fb4');
    s += box(95, 44, 50, 24, '#fff') + text(120, 60, 'Engine', { size: 9, weight: 700 });
    s += box(30, 70, 50, 20, '#fff6c9', '#c8902e') + text(55, 84, 'Engine pump', { size: 7.6, weight: 700 });
    s += box(160, 70, 50, 20, '#fff6c9', '#c8902e') + text(185, 84, 'Boost pump', { size: 7.6, weight: 700 });
    s += text(120, 150, 'Low wing: two pumps lift the fuel up', { size: 9, weight: 700 });
  }
  return s;
}

/** Vapor lock: bubbles of vaporized fuel block the line on a hot day. */
function vaporSvg() {
  let s = `<rect width="240" height="170" fill="#fdeee0" />`;
  s += box(20, 76, 50, 20, '#fff') + text(45, 90, 'Fuel tank', { size: 8.5, weight: 700 });
  s += `<line x1="70" y1="86" x2="190" y2="86" stroke="#555" stroke-width="4"/>`;
  [[110, 86], [130, 86], [150, 86]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="#f08a24" stroke-width="1.6"/>`; });
  s += text(130, 60, 'Hot fuel vaporizes in the line', { size: 9, weight: 700, fill: '#c8102e' });
  s += box(192, 76, 40, 20, '#fff') + text(212, 90, 'Engine', { size: 8.5, weight: 700 });
  s += text(130, 134, 'Bubbles block flow: hard to restart', { size: 9, weight: 700 });
  return s;
}

/** Fuel primer: a plunger drawing fuel straight to the cylinders for a cold start. */
function primerSvg() {
  let s = `<rect width="240" height="170" fill="#eef3f7"/>`;
  s += box(30, 60, 50, 50, '#fff');
  s += `<rect x="46" y="48" width="18" height="18" rx="3" fill="#aab2bb" stroke="#555"/>`;
  s += text(55, 128, 'Primer knob', { size: 8.5, weight: 700 });
  s += arrow(84, 80, 150, 80, '#1d5fb4');
  s += box(150, 64, 60, 32, '#fff') + text(180, 84, 'Cylinders', { size: 9, weight: 700 });
  s += text(120, 148, 'Draws fuel in to vaporize for a cold start', { size: 9, weight: 700 });
  return s;
}

/** Basic electrical system: battery, alternator, bus bar, loads, ammeter or loadmeter. */
function electricalSvg({ focus = 'overview' } = {}) {
  let s = `<rect width="240" height="170" fill="#eef3f7"/>`;
  if (focus === 'ammeter') {
    s += `<circle cx="120" cy="90" r="56" fill="#fff" stroke="#555" stroke-width="1.6"/>`;
    s += `<line x1="64" y1="90" x2="176" y2="90" stroke="#9aa7b4" stroke-width="1"/>`;
    s += text(64, 108, '−', { size: 16, weight: 800 }) + text(176, 108, '+', { size: 16, weight: 800 });
    s += text(120, 108, '0', { size: 11, weight: 800 });
    s += `<line x1="120" y1="90" x2="150" y2="70" stroke="#c8102e" stroke-width="3"/>`;
    s += text(120, 36, 'Ammeter: charge (+) or draw (−)', { size: 9.5, weight: 700 });
    return s;
  }
  s += box(20, 70, 44, 32, '#cfe3f5') + text(42, 90, 'Battery', { size: 9, weight: 700 });
  s += box(20, 20, 50, 24, '#fff6c9', '#c8902e') + text(45, 36, 'Alternator', { size: 8.5, weight: 700 });
  s += arrow(45, 44, 45, 68, '#1d5fb4');
  s += arrow(64, 86, 96, 86, '#1d5fb4');
  s += `<line x1="96" y1="40" x2="96" y2="140" stroke="#333" stroke-width="3"/>`;
  s += text(90, 30, 'Bus bar', { size: 8.5, weight: 700, anchor: 'end' });
  ['Lights', 'Radios', 'Fuel pump', 'Instruments'].forEach((lab, i) => {
    const y = 36 + i * 28;
    s += arrow(100, y + 4, 140, y + 4, '#1d5fb4');
    s += box(142, y - 8, 70, 22, '#fff') + text(177, y + 6, lab, { size: 8, weight: 700 });
  });
  return s;
}

/** Dispatch a scene object to its drawing. */
export function sceneHtml(scene, size = 280) {
  if (!scene) return '';
  let s;
  if (scene.flow) s = flowSvg(scene.nodes, scene);
  else if (scene.carb) s = carbSvg(scene);
  else if (scene.inject) s = injectSvg();
  else if (scene.magneto) s = magnetoSvg(scene);
  else if (scene.ignswitch) s = switchSvg(scene);
  else if (scene.prop) s = propSvg(scene);
  else if (scene.fuel) s = fuelSvg(scene);
  else if (scene.vapor) s = vaporSvg();
  else if (scene.primer) s = primerSvg();
  else if (scene.electrical) s = electricalSvg(scene);
  else return '';
  s += banner(scene.note);
  return wrap(s, scene.label || 'Diagram', size);
}
