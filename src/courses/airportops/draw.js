// Drawings for the airport operations course: a traffic pattern diagram
// (reusing the schematic airplane triangle already used by the radio
// course's pattern diagram), the segmented circle with its wind and
// landing-direction indicators, a wake-turbulence side profile, and a
// taxi wind diagram. Own drawings, schematic, not to scale, no real
// airport. SVG strings, no DOM.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const frame = (inner, label, size, w = 240, h = 170) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 ${w} ${h}" width="${size}" height="${Math.round(size * h / w)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;

// Schematic airplane triangle, same shape as the radio course's pattern diagram.
const plane = (x, y, rot, color = '#ffd84a') =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 -10 L1.8 -3.5 L10 1 L10 3.6 L1.8 1.8 L1.3 7 L4 9.4 L4 10.8 L0 9.9 L-4 10.8 L-4 9.4 L-1.3 7 L-1.8 1.8 L-10 3.6 L-10 1 L-1.8 -3.5 Z" fill="${color}" stroke="#111" stroke-width="0.8"/></g>`;

const LEGS = {
  departure: { at: [196, 122], rot: 90 },
  crosswind: { at: [222, 82], rot: 0 },
  downwind: { at: [120, 40], rot: 270 },
  base: { at: [22, 82], rot: 180 },
  final: { at: [48, 122], rot: 90 },
  entry: { at: [150, 16], rot: 225 }
};

/** Traffic pattern diagram, optionally with the airplane on one leg and the entry path highlighted. */
export function patternSvg({ leg = null, showEntry = false, right = false, runway = '21', size = 280 } = {}) {
  let s = `<rect width="240" height="170" fill="#5d7f3c"/>`;
  s += `<rect x="78" y="114" width="84" height="16" fill="#4a4d52"/><line x1="84" y1="122" x2="156" y2="122" stroke="#fff" stroke-width="1" stroke-dasharray="5 4"/>`;
  s += `<text x="120" y="146" font-size="10" text-anchor="middle" fill="#fff" font-weight="700">RWY ${esc(runway)} →</text>`;
  const path = right
    ? `M162 122 L222 122 L222 40 L22 40 L22 122 L78 122`
    : `M78 122 L22 122 L22 40 L222 40 L222 122 L162 122`;
  s += `<path d="${path}" fill="none" stroke="#e8f0d8" stroke-width="1.4" stroke-dasharray="4 3"/>`;
  if (showEntry) s += `<path d="M${right ? 70 : 170} 0 L${right ? 108 : 132} 38" fill="none" stroke="#ffd84a" stroke-width="1.6"/><text x="${right ? 54 : 176}" y="14" font-size="9" fill="#ffd84a" font-weight="700">45°</text>`;
  if (leg && LEGS[leg]) {
    const at = right ? [240 - LEGS[leg].at[0], LEGS[leg].at[1]] : LEGS[leg].at;
    const rot = right ? -LEGS[leg].rot : LEGS[leg].rot;
    s += plane(at[0], at[1], rot);
  }
  s += `<text x="4" y="166" font-size="8" fill="#dfe8cf">${right ? 'right' : 'left'} traffic, schematic, not a map</text>`;
  return frame(s, 'Traffic pattern diagram', size);
}

// ---------------- segmented circle ----------------

const windTee = (cx, cy, angle, scale = 1) =>
  `<g transform="translate(${cx} ${cy}) rotate(${angle}) scale(${scale})"><rect x="-2" y="-22" width="4" height="22" fill="#d8dde2"/><rect x="-16" y="-24" width="32" height="5" fill="#d8dde2"/></g>`;
const windCone = (cx, cy, angle, scale = 1) =>
  `<g transform="translate(${cx} ${cy}) rotate(${angle}) scale(${scale})"><path d="M-14 -26 L14 -26 L4 2 L-4 2 Z" fill="#ff7a1a" stroke="#7a3c0a" stroke-width="0.8"/><line x1="0" y1="2" x2="0" y2="18" stroke="#8a8f94" stroke-width="2"/></g>`;
const tetra = (cx, cy, angle, scale = 1) =>
  `<g transform="translate(${cx} ${cy}) rotate(${angle}) scale(${scale})"><path d="M0 -24 L16 6 L0 2 Z" fill="#e8e8e8" stroke="#555" stroke-width="0.8"/><path d="M0 -24 L-16 6 L0 2 Z" fill="#b7b7b7" stroke="#555" stroke-width="0.8"/><line x1="0" y1="2" x2="0" y2="16" stroke="#8a8f94" stroke-width="2"/></g>`;

/** One indicator alone (for "which picture" questions), or the whole segmented circle. kind: 'tee'|'cone'|'tetrahedron'|'circle'. */
export function segmentedCircleSvg(kind, { angle = 40, right = false, size = 280 } = {}) {
  if (kind === 'tee') return frame(`<rect width="160" height="160" fill="#466a3a"/>${windTee(80, 90, angle, 1.6)}`, 'Wind tee', size, 160, 160);
  if (kind === 'cone') return frame(`<rect width="160" height="160" fill="#466a3a"/>${windCone(80, 90, angle, 1.6)}`, 'Wind sock', size, 160, 160);
  if (kind === 'tetrahedron') return frame(`<rect width="160" height="160" fill="#466a3a"/>${tetra(80, 90, angle, 1.8)}`, 'Tetrahedron', size, 160, 160);
  // Full segmented circle: the circle, a wind cone at center, a pair of landing strip
  // indicators (bars) aligned with the runway, and a pair of traffic pattern indicators
  // (small arms) showing the turn direction.
  let s = `<rect width="240" height="170" fill="#466a3a"/>`;
  s += `<ellipse cx="120" cy="88" rx="78" ry="60" fill="none" stroke="#f2efe4" stroke-width="3"/>`;
  s += `<rect x="52" y="82" width="40" height="10" fill="#f2efe4"/><rect x="148" y="82" width="40" height="10" fill="#f2efe4"/>`; // landing strip indicators
  const arm = right ? `<path d="M188 70 l20 -14 M188 106 l20 14" stroke="#f2efe4" stroke-width="3"/>` : `<path d="M52 70 l-20 -14 M52 106 l-20 14" stroke="#f2efe4" stroke-width="3"/>`;
  s += arm; // traffic pattern indicators
  s += windCone(120, 88, 25, 1.1);
  return frame(s, 'Segmented circle with wind cone, landing strip and traffic pattern indicators', size);
}

// ---------------- wake turbulence ----------------

const vortex = (x, y, scale = 1) =>
  `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#dfe8ff" stroke-width="1.3" fill="none" opacity="0.85">` +
  `<path d="M-14 0 a7 7 0 1 0 14 0 a5 5 0 1 1 -10 0"/><path d="M14 0 a7 7 0 1 1 -14 0 a5 5 0 1 0 10 0"/></g>`;

/** Side profile: a larger aircraft and a following/departing smaller one, with a flight path and vortices. kind: 'land-same'|'depart'. */
export function wakeSceneSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#7fa7cf"/><rect y="140" width="240" height="30" fill="#3f5a33"/>`;
  s += `<rect x="20" y="134" width="200" height="6" fill="#4a4d52"/><line x1="26" y1="137" x2="214" y2="137" stroke="#e8e8e8" stroke-dasharray="6 5" stroke-width="1"/>`;
  if (kind === 'land-same') {
    s += `<path d="M196 40 L104 140" stroke="#ffd84a" stroke-width="1.4" stroke-dasharray="5 4"/>`; // larger aircraft's approach path
    s += plane(196, 40, 150, '#d94c4c');
    s += `<circle cx="104" cy="140" r="3" fill="#ffd84a"/><text x="92" y="156" font-size="8" fill="#15202b">touchdown</text>`;
    s += vortex(130, 130, 0.9); s += vortex(150, 128, 0.8);
    s += plane(62, 72, 160, '#27f08e');
    s += `<path d="M62 72 L150 138" stroke="#27f08e" stroke-width="1.2" stroke-dasharray="2 3"/>`;
    s += `<text x="4" y="14" font-size="8" fill="#15202b">red: landing ahead of you (larger). green: you, staying above its path, landing beyond its touchdown point.</text>`;
  } else {
    s += `<circle cx="150" cy="138" r="3" fill="#ffd84a"/><text x="150" y="156" font-size="8" fill="#15202b" text-anchor="middle">rotation point</text>`;
    s += `<path d="M150 136 L210 56" stroke="#ffd84a" stroke-width="1.4" stroke-dasharray="5 4"/>`;
    s += plane(188, 78, -58, '#d94c4c');
    s += vortex(150, 110, 0.8); s += vortex(130, 104, 0.7);
    s += `<circle cx="104" cy="138" r="3" fill="#27f08e"/><path d="M104 136 L60 64" stroke="#27f08e" stroke-width="1.2" stroke-dasharray="2 3"/>`;
    s += plane(76, 100, -58, '#27f08e');
    s += `<text x="4" y="14" font-size="8" fill="#15202b">red: departing ahead (larger). green: you, rotating before its point, climbing above its path.</text>`;
  }
  return frame(s, 'Wake turbulence positioning diagram', size);
}

// ---------------- taxiing in wind ----------------

/** Top-down wind diagram: the airplane heading up the page, wind arrow from `angle` degrees (0 = headwind, 180 = tailwind, measured clockwise). */
export function taxiWindSvg(angle, size = 280) {
  const rad = (angle * Math.PI) / 180;
  const ax = 120 - 70 * Math.sin(rad), ay = 90 - 70 * Math.cos(rad);
  const bx = 120 - 30 * Math.sin(rad), by = 90 - 30 * Math.cos(rad);
  let s = `<rect width="240" height="170" fill="#5d7f3c"/>`;
  s += `<rect x="108" y="40" width="24" height="100" fill="#4a4d52"/><line x1="120" y1="44" x2="120" y2="136" stroke="#e8e8e8" stroke-dasharray="6 5" stroke-width="1"/>`;
  s += plane(120, 90, 180, '#ffd84a');
  s += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#27f08e" stroke-width="2.4" marker-end="url(#ta-arrow)"/>`;
  s = `<defs><marker id="ta-arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#27f08e"/></marker></defs>` + s;
  s += `<text x="4" y="166" font-size="8" fill="#dfe8cf">green arrow: wind direction. nose points up the page.</text>`;
  return frame(s, 'Wind direction relative to the airplane while taxiing', size);
}
