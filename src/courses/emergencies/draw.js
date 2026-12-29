// Drawings for the emergencies course: a glide to a chosen field seen from
// above, takeoff straight ahead, an airplane with smoke (black or orange
// flames), an engine start, the radio and ELT, and a lost airplane over a
// fictional town. All drawn here from simple shapes; schematic. Question
// scenes carry no answer words (labels only on intro cards: `labels: true`).

import { projectPoint } from '../../lib/plane3d.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const INK = '#10263d';
const HL = '#e8a400';
const txt = (x, y, s, { size = 9, anchor = 'middle', weight = 700, fill = INK } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}">${esc(s)}</text>`;
const note = (s) => txt(6, 12, s, { size: 8, anchor: 'start', weight: 400, fill: '#20354d' });
// No hand-drawn airplanes. With WebGL the airplane is the shared 3D model (planeLayers below); the plain drawings
// (no WebGL, thumbnails) show a "you" marker instead.
const you = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#ffd84a" stroke="#111" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="2" fill="#111"/>` + txt(x, y - 11, 'you', { size: 8, fill: INK });

/** Seen from above: the airplane, its gliding range circle, fields of different kinds, and the wind. */
export function fieldsSvg({ labels = false, hl = null } = {}, size = 280, { plane = false } = {}) {
  let s = '<rect width="240" height="170" fill="#6f9a4a"/>';
  // fields (own layout): a long smooth field into the wind, a short one with wires, a plowed field, trees, a town
  const F = {
    good: [150, 92, 64, 22, '#c9c27a'], short: [40, 120, 30, 16, '#b7c46a'], plowed: [36, 40, 40, 26, '#8a6a43'], far: [196, 20, 30, 18, '#c9c27a']
  };
  s += `<circle cx="120" cy="80" r="66" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="5 4"/>`;
  for (const [k, [x, y, w, h, c]] of Object.entries(F)) {
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="${hl === k ? HL : '#4c6b30'}" stroke-width="${hl === k ? 3 : 0.8}"/>`;
    if (k === 'plowed') for (let i = 1; i < 6; i++) s += `<line x1="${x + 2}" y1="${y + i * 4.3}" x2="${x + w - 2}" y2="${y + i * 4.3}" stroke="#6b4e2c" stroke-width="0.8"/>`;
  }
  s += `<line x1="34" y1="117" x2="76" y2="117" stroke="#333" stroke-width="0.8"/>` + [36, 56, 74].map((x) => `<line x1="${x}" y1="113" x2="${x}" y2="121" stroke="#333"/>`).join('');
  for (let i = 0; i < 9; i++) s += `<circle cx="${92 + (i % 3) * 9}" cy="${132 + Math.floor(i / 3) * 9}" r="5" fill="#2f5a22"/>`;
  for (let i = 0; i < 6; i++) s += `<rect x="${178 + (i % 3) * 12}" y="${132 + Math.floor(i / 3) * 12}" width="9" height="9" fill="#d9d2c3" stroke="#7a6a5a" stroke-width="0.5"/>`;
  s += plane ? txt(120, 62, 'you', { size: 8, fill: '#fff' }) : you(120, 80);
  // wind arrow from the east (blowing west): into the wind = land toward the east on the long field
  s += `<path d="M232 66 L206 66" stroke="#fff" stroke-width="2"/><path d="M206 66 l7 -4 l0 8Z" fill="#fff"/>` + txt(219, 60, 'wind', { size: 8, fill: '#fff' });
  if (labels) s += txt(182, 122, 'long, smooth, into the wind', { size: 8, fill: '#fff' }) + txt(120, 160, 'dashed: gliding range from here', { size: 8, fill: '#fff' });
  s += note('seen from above, schematic').replace('#20354d', '#fff');
  return wrap(s, 'Seen from above: an airplane, a circle of gliding range and several fields', size);
}

/** Engine failure just after takeoff: the runway behind, open ground ahead. */
export function takeoffSvg({ labels = false } = {}, size = 280, { plane = false } = {}) {
  let s = '<rect width="240" height="170" fill="#6f9a4a"/>';
  s += '<rect x="104" y="96" width="32" height="74" fill="#4a4d52"/><line x1="120" y1="100" x2="120" y2="170" stroke="#fff" stroke-dasharray="8 6"/>';
  s += '<rect x="60" y="8" width="120" height="44" fill="#c9c27a" stroke="#4c6b30"/>';
  s += plane ? '' : you(120, 74);
  s += `<path d="M120 ${plane ? 58 : 62} L120 40" stroke="${labels ? HL : '#fff'}" stroke-width="2" stroke-dasharray="4 3"/><path d="M120 36 l-5 8 l10 0Z" fill="${labels ? HL : '#fff'}"/>`;
  s += `<path d="M132 78 Q170 80 168 120" fill="none" stroke="#c8102e" stroke-width="1.4" stroke-dasharray="3 3"/>`;
  if (labels) s += txt(120, 30, 'ahead, or a slight turn', { size: 9, fill: INK }) + txt(200, 118, 'turning back:', { size: 8, fill: '#fff' }) + txt(200, 128, 'only if trained', { size: 8, fill: '#fff' });
  s += txt(6, 164, 'seen from above, 300 ft after takeoff', { size: 8, anchor: 'start', weight: 400, fill: '#fff' });
  return wrap(s, 'An airplane just past the end of a runway with open ground ahead', size);
}

/** Side view with smoke or flames from the engine. kind: 'oil' (thick black smoke) | 'fuel' (bright orange flames) | 'cabin' | 'start'. */
export function smokeSvg(kind, { labels = false } = {}, size = 280) {
  let s = '<rect width="240" height="170" fill="#cfe3f5"/>';
  if (kind === 'start') s += '<rect y="130" width="240" height="40" fill="#8f9399"/>';
  // a schematic box, not an airplane: the engine compartment (or the cabin)
  const cabin = kind === 'cabin';
  s += `<rect x="${cabin ? 70 : 140}" y="62" width="${cabin ? 100 : 70}" height="50" rx="8" fill="#dfe5ea" stroke="#222" stroke-width="1.2"/>`;
  s += txt(cabin ? 120 : 175, 91, cabin ? 'cabin' : 'engine', { size: 10 });
  if (kind === 'start') s += '<rect x="196" y="100" width="18" height="10" fill="#555"/>' + txt(205, 124, 'intake', { size: 7, weight: 400 });
  const ex = 140, ey = 96;
  if (kind === 'oil') for (let i = 0; i < 6; i++) s += `<circle cx="${ex - 12 - i * 22}" cy="${ey - 6 - i * 4}" r="${7 + i * 2.5}" fill="#1b1b1b" opacity="${0.85 - i * 0.08}"/>`;
  if (kind === 'fuel') for (let i = 0; i < 5; i++) s += `<path d="M${ex - 4 - i * 18} ${ey} q-10 -${12 + i * 2} -${18 + i * 2} -4 q8 6 ${18 + i * 2} 10Z" fill="${i % 2 ? '#ff8c1a' : '#ffc21a'}" stroke="#d65a00" stroke-width="0.6"/>`;
  if (cabin) for (let i = 0; i < 5; i++) s += `<circle cx="${104 + i * 8}" cy="${84 - i * 4}" r="${5 + i}" fill="#9a9a9a" opacity="0.7"/>`;
  if (kind === 'start') for (let i = 0; i < 4; i++) s += `<path d="M${205 - i * 6} 100 q-6 -12 -12 -2 q6 4 12 6Z" fill="#ff8c1a" stroke="#d65a00" stroke-width="0.6"/>`;
  if (labels) s += txt(120, 152, { oil: 'thick black smoke: oil', fuel: 'bright orange flames: fuel', cabin: 'smoke in the cabin', start: 'fire at the intake while starting' }[kind], { size: 10 });
  s += note(kind === 'start' ? 'on the ramp, schematic' : 'in flight, schematic');
  return wrap(s, cabin ? 'Smoke in a cabin' : kind === 'start' ? 'Flames at an engine air intake on the ground' : 'Smoke or flames from an engine', size);
}

/** A radio panel showing a frequency (or dashes), and an ELT box. */
export function radioSvg({ freq = '---.--', elt = false, labels = false } = {}, size = 280) {
  let s = '<rect width="240" height="170" fill="#1d2733"/>';
  s += '<rect x="20" y="30" width="200" height="56" rx="6" fill="#0d1218" stroke="#59636e"/>';
  s += `<text x="120" y="70" font-size="30" text-anchor="middle" font-family="monospace" fill="#ffb347" font-weight="700">${esc(freq)}</text>`;
  s += txt(30, 44, 'COM', { size: 8, anchor: 'start', fill: '#9fb3c6' });
  if (elt) {
    s += '<rect x="70" y="104" width="100" height="44" rx="4" fill="#f28c28" stroke="#222"/><rect x="80" y="114" width="26" height="12" rx="2" fill="#222"/>';
    s += txt(146, 124, 'ELT', { size: 12, fill: '#222' }) + txt(120, 142, 'ARMED · ON · RESET', { size: 7, fill: '#222', weight: 400 });
  }
  if (labels) s += txt(120, 20, elt ? 'emergency locator transmitter' : 'emergency frequency', { size: 9, fill: '#fff' });
  return wrap(s, elt ? 'A radio and an emergency locator transmitter' : 'A radio showing a frequency', size);
}

/** Lost over a fictional town with a water tower; a chart beside. */
export function lostSvg({ labels = false } = {}, size = 280, { plane = false } = {}) {
  let s = '<rect width="240" height="170" fill="#cfe3f5"/><rect y="128" width="240" height="42" fill="#6f9a4a"/>';
  for (let i = 0; i < 8; i++) s += `<rect x="${20 + i * 18}" y="${118 - (i % 3) * 5}" width="12" height="${10 + (i % 3) * 5}" fill="#d9d2c3" stroke="#7a6a5a" stroke-width="0.5"/>`;
  s += '<line x1="178" y1="128" x2="178" y2="96" stroke="#555" stroke-width="2"/><line x1="192" y1="128" x2="192" y2="96" stroke="#555" stroke-width="2"/><ellipse cx="185" cy="90" rx="25" ry="10" fill="#b8c4cc" stroke="#555"/>';
  s += txt(185, 93, 'MAPLEFORD', { size: 6.5 });
  s += plane ? txt(70, 70, 'you', { size: 8 }) : you(70, 50);
  s += `<path d="M70 ${plane ? 34 : 40} L70 18" stroke="${labels ? HL : '#7d8a96'}" stroke-width="2" stroke-dasharray="3 3"/><path d="M70 14 l-4 7 l8 0Z" fill="${labels ? HL : '#7d8a96'}"/>`;
  if (labels) s += txt(120, 160, 'climb, call for help, look for landmarks', { size: 9 });
  s += note('fictional town, schematic');
  return wrap(s, 'An airplane above a small town with a named water tower', size);
}

/** Simple text cards. */
export function cardsSvg(cards, size = 280) {
  let s = '<rect width="240" height="170" fill="#1d2733"/>';
  const n = cards.length, w = n > 4 ? 40 : n > 3 ? 52 : 68, gap = (240 - n * w) / (n + 1);
  cards.forEach((c, i) => {
    const x = gap + i * (w + gap), y = 46;
    s += `<rect x="${x.toFixed(1)}" y="${y}" width="${w}" height="78" rx="5" fill="#f4f1e6" stroke="#555"/>`;
    s += `<text x="${(x + w / 2).toFixed(1)}" y="${y + 32}" font-size="${w < 50 ? (c.big.length > 4 ? 8.5 : c.big.length > 3 ? 10 : 13) : c.big.length > 4 ? 12 : c.big.length > 3 ? 14 : 18}" text-anchor="middle" font-weight="800" fill="${INK}">${esc(c.big)}</text>`;
    c.small.split('\n').forEach((ln, k) => { s += `<text x="${(x + w / 2).toFixed(1)}" y="${y + 52 + k * 10}" font-size="${w < 50 ? 5.5 : w < 60 ? 6.5 : 8}" text-anchor="middle" fill="#333">${esc(ln)}</text>`; });
  });
  return wrap(s, 'Rule cards', size);
}

// ------------------------------------------------------------------ the 3D trainer in these pictures
const SMOKE_LABEL = { oil: 'thick black smoke: oil', fuel: 'bright orange flames: fuel', cabin: 'smoke in the cabin', start: 'fire at the intake while starting' };
// Spindle (the course airplane) model points: the exhaust stack under the cowling, the air inlet beside the spinner,
// the cabin, and the engine cowling's left side (spinner z -3.6 to the firewall z -2.62, y 0.9 to 1.6).
const EXHAUST = [-0.2, 0.9, -2.9], INTAKE = [-0.25, 1.42, -3.58], CABIN = [0, 1.7, -1.4];
const COWL = [[-0.45, 1.05, -3.35], [-0.5, 1.15, -3.1], [-0.52, 1.1, -2.85], [-0.5, 1.3, -3.2], [-0.52, 1.35, -2.95], [-0.5, 1.25, -2.72]];
const box = (w, h, x, y) => [Math.round(x), Math.round(y), Math.round(w), Math.round(h)];
const svgPx = (inner, W, H) => `<svg xmlns="${SVGNS}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif" style="display:block">${inner}</svg>`;

/** Smoke, flames or fire drawn at projected points of the 3D model (pixels in a W x H picture). */
function smokeFg(kind, spec, W, H, labels) {
  const k = W / 322, P = (pt) => projectPoint(spec, W, H, pt);
  let s = '';
  if (kind === 'oil') { const e = P(EXHAUST); for (let i = 0; i < 7; i++) s += `<circle cx="${(e.x + i * 24 * k).toFixed(1)}" cy="${(e.y - i * 3 * k).toFixed(1)}" r="${((6 + i * 3) * k).toFixed(1)}" fill="#1b1b1b" opacity="${(0.88 - i * 0.08).toFixed(2)}"/>`; }
  // fuel fire: flames from the engine cowling itself (licking up and back over it in the airflow), never along the belly
  if (kind === 'fuel') COWL.forEach((pt, i) => { const e = P(pt), x = e.x, y = e.y, h = (15 + (i % 3) * 4) * k, l = (12 + (i % 2) * 5) * k; s += `<path d="M${(x - 5 * k).toFixed(1)} ${y.toFixed(1)} q${(l * 0.2).toFixed(1)} ${(-h * 0.8).toFixed(1)} ${l.toFixed(1)} ${(-h).toFixed(1)} q${(-l * 0.25).toFixed(1)} ${(h * 0.55).toFixed(1)} ${(-l * 0.1 + 10 * k).toFixed(1)} ${h.toFixed(1)}Z" fill="${i % 2 ? '#ff8c1a' : '#ffc21a'}" stroke="#d65a00" stroke-width="${(0.8 * k).toFixed(1)}" opacity="0.95"/>`; });
  if (kind === 'cabin') { const c = P(CABIN); for (let i = 0; i < 6; i++) s += `<circle cx="${(c.x - 18 * k + i * 8 * k).toFixed(1)}" cy="${(c.y + 4 * k - (i % 3) * 5 * k).toFixed(1)}" r="${((6 + (i % 3) * 2) * k).toFixed(1)}" fill="#8a8a8a" opacity="0.75"/>`; }
  if (kind === 'start') { const n = P(INTAKE); for (let i = 0; i < 5; i++) { const x = n.x - 2 * k - i * 5 * k, y = n.y + 4 * k; s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(-7 * k).toFixed(1)} ${(-16 * k).toFixed(1)} ${(-13 * k).toFixed(1)} ${(-3 * k).toFixed(1)} q${(6 * k).toFixed(1)} ${(4 * k).toFixed(1)} ${(13 * k).toFixed(1)} ${(3 * k).toFixed(1)}Z" fill="${i % 2 ? '#ff8c1a' : '#ffc21a'}" stroke="#d65a00" stroke-width="${(0.8 * k).toFixed(1)}"/>`; } }
  if (labels) s += `<text x="${W / 2}" y="${(H - 12 * k).toFixed(1)}" font-size="${(13 * k).toFixed(1)}" text-anchor="middle" font-weight="700" fill="${INK}">${esc(SMOKE_LABEL[kind])}</text>`;
  s += `<text x="${(8 * k).toFixed(1)}" y="${(16 * k).toFixed(1)}" font-size="${(10.5 * k).toFixed(1)}" fill="#20354d">${kind === 'start' ? 'on the ramp' : 'in flight'}</text>`;
  return svgPx(s, W, H);
}

/** The engine-out glide, seen from behind: fields ahead in perspective, the trainer gliding toward the long one. */
export function glideSvg({ labels = false } = {}, size = 280, { plane = false } = {}) {
  let s = '<rect width="240" height="170" fill="#cfe3f5"/><path d="M0 62 L240 62 L240 170 L0 170Z" fill="#6f9a4a"/>';
  // fields in perspective (own layout): the long smooth one straight ahead, others to the sides
  s += '<path d="M104 64 L136 64 L150 92 L90 92Z" fill="#c9c27a" stroke="' + (labels ? HL : '#4c6b30') + '" stroke-width="' + (labels ? 2 : 0.8) + '"/>';
  s += '<path d="M30 70 L80 70 L66 96 L4 96Z" fill="#8a6a43"/><path d="M168 68 L214 68 L238 90 L184 90Z" fill="#b7c46a"/>';
  for (let i = 0; i < 7; i++) s += `<circle cx="${24 + i * 9}" cy="${112 + (i % 2) * 6}" r="5" fill="#2f5a22"/>`;
  if (!plane) s += you(120, 130);
  s += `<path d="M120 ${plane ? 104 : 118} L120 96" stroke="${labels ? HL : '#fff'}" stroke-width="2" stroke-dasharray="3 3"/>`;
  if (labels) s += txt(120, 160, 'best glide speed, trimmed', { size: 9 });
  s += note('engine out, seen from behind, schematic');
  return wrap(s, 'Seen from behind: an airplane gliding toward a long field', size);
}

/** planeComposite layers for a scene at `size` px wide, or null when the scene has no airplane. */
export function planeLayers(scene, size) {
  const W = Math.round(size), H = Math.round(size * 0.7), u = W / 240, v = H / 170;
  const top = (cx, cy, wUnits, rpm) => { const w = wUnits * u, h = w * 0.7; return { spec: { view: 'top', flight: true, pose: { rpm }, transparent: true, alt: 'The trainer seen from above' }, rect: box(w, h, cx * u - w / 2, cy * v - h / 2) }; };
  switch (scene.d) {
    case 'fields': return { width: W, height: H, bg: fieldsSvg(scene, W, { plane: true }), planes: [top(120, 80, 40, 2400)], label: 'Seen from above: the trainer, a circle of gliding range and several fields' };
    case 'takeoff': return { width: W, height: H, bg: takeoffSvg(scene, W, { plane: true }), planes: [top(120, 76, 40, 2400)], label: 'The trainer just past the end of a runway with open ground ahead' };
    case 'lost': {
      const w = 84 * u, h = w * 0.7;
      return { width: W, height: H, bg: lostSvg(scene, W, { plane: true }), planes: [{ spec: { view: 'left', flight: true, attitude: { pitch: 6 }, transparent: true, alt: 'The trainer climbing' }, rect: box(w, h, 70 * u - w / 2, 50 * v - h / 2) }], label: 'The trainer above a small town with a named water tower' };
    }
    case 'glide': {
      const w = 120 * u, h = w * 0.7;
      return { width: W, height: H, bg: glideSvg(scene, W, { plane: true }), planes: [{ spec: { view: 'rear', flight: true, pose: { rpm: 0 }, attitude: { pitch: -3 }, transparent: true, alt: 'The trainer gliding, seen from behind' }, rect: box(w, h, 120 * u - w / 2, 128 * v - h / 2) }], label: 'Seen from behind: the trainer gliding toward a long field' };
    }
    case 'smoke': {
      const ground = scene.kind === 'start';
      const spec = { view: 'left', zoom: 0.92, ...(ground ? {} : { flight: true }), transparent: true, alt: ground ? 'The trainer on the ramp' : 'The trainer in flight' };
      const bg = `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${W}" height="${H}" style="display:block;border-radius:10px"><rect width="240" height="170" fill="#cfe3f5"/>${ground ? '<rect y="118" width="240" height="52" fill="#8f9399"/>' : ''}</svg>`;
      return { width: W, height: H, bg, planes: [{ spec, rect: [0, 0, W, H] }], fg: smokeFg(scene.kind, spec, W, H, !!scene.labels), label: scene.kind === 'cabin' ? 'Smoke in the cabin of the trainer' : ground ? 'Flames at the engine air intake of the trainer on the ground' : 'Smoke or flames from the engine of the trainer in flight' };
    }
    default: return null;
  }
}
